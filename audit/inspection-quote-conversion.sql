CREATE OR REPLACE FUNCTION public.s08_convert_quote_to_workorder(p_quote_id uuid, p_expected_quote_version bigint, p_expected_garage_version bigint, p_dry_run boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
 v_user uuid := auth.uid(); q public.garage_quotes%rowtype;
 g public.garage_data%rowtype;
 c jsonb; v jsonb; item jsonb;
 parts jsonb := '[]'::jsonb; labor jsonb := '[]'::jsonb;
 client_name text; vehicle_label text; initial_letters text; today_label text; prefix text;
 next_no integer := 1; candidate text; wo_id text; wo jsonb;
 total_cents numeric := 0; qty numeric; unit_cents numeric; row_cents numeric; calculated numeric;
 task jsonb; task_id text; inspections jsonb := '[]'::jsonb;
 q_content jsonb; mismatch boolean; linked_client text; linked_vehicle text;
 cleaned_name text; cleaned_vehicle text; display_vehicle text;
begin
 if v_user is null then raise exception 'Authentication required'; end if;
 if p_expected_quote_version is null or p_expected_garage_version is null then
   raise exception 'Expected versions required';
 end if;
 select * into q from public.garage_quotes
 where id=p_quote_id and user_id=v_user for update;
 if not found then raise exception 'Quote not accessible'; end if;
 if q.status='converted' then raise exception 'Quote already converted: %', q.converted_bt_id; end if;
 if q.status not in ('draft','sent') or q.version<>p_expected_quote_version then
   raise exception 'Quote not eligible or version mismatch';
 end if;
 if not exists(select 1 from public.garage_members
   where garage_id=q.garage_id and user_id=v_user) then
   raise exception 'Garage membership missing';
 end if;
 select * into g from public.garage_data
 where garage_id=q.garage_id for update;
 if not found or g.version<>p_expected_garage_version then
   raise exception 'Garage version mismatch: reload and retry';
 end if;
 if jsonb_typeof(g.data->'clients')<>'array' or
    jsonb_typeof(g.data->'workorders')<>'array' then
   raise exception 'Garage data malformed';
 end if;
 q_content:=q.content;
 if nullif(trim(coalesce(q_content->>'approvalConfirmedAt','')),'') is null then
   raise exception 'Client approval required before conversion';
 end if;
 linked_client:=q_content->>'linkedClientId';
 linked_vehicle:=q_content->>'linkedVehicleId';
 if linked_client is null or linked_vehicle is null or
    q_content->>'linkConfirmedAt' is null then
   raise exception 'Client/vehicle link not confirmed';
 end if;
 select value into c from jsonb_array_elements(g.data->'clients')
 where value->>'id'=linked_client limit 1;
 if c is null then raise exception 'Linked client no longer exists'; end if;
 if jsonb_typeof(c->'vehicles')<>'array' then raise exception 'Client vehicles invalid'; end if;
 select value into v from jsonb_array_elements(c->'vehicles')
 where value->>'id'=linked_vehicle limit 1;
 if v is null then raise exception 'Linked vehicle not owned by client'; end if;
 client_name:=trim(coalesce(nullif(c->>'name',''),concat_ws(' ',c->>'firstName',c->>'lastName')));
 if client_name='' or length(regexp_replace(coalesce(c->>'phone',''),'\D','','g'))<10
 then raise exception 'Linked client incomplete'; end if;
 if coalesce(v->>'year','') !~ '^\d{4}$' or (v->>'year')::int <1886
 or trim(coalesce(v->>'make',''))='' or trim(coalesce(v->>'model',''))=''
 or (trim(coalesce(v->>'vin',''))='' and trim(coalesce(v->>'plate',''))='')
 or (trim(coalesce(v->>'km',''))<>'' and trim(v->>'km') !~ '^[0-9]+$') then
   raise exception 'Linked vehicle incomplete';
 end if;
 cleaned_name:=lower(regexp_replace(client_name,'\s+',' ','g'));
 cleaned_vehicle:=lower(regexp_replace(coalesce(q_content->>'vehicleLabel',''),'\s+',' ','g'));
 display_vehicle:=concat_ws(' ',v->>'year',v->>'make',v->>'model');
 mismatch:=cleaned_name<>lower(regexp_replace(coalesce(q_content->>'clientName',''),'\s+',' ','g'))
   or cleaned_vehicle<>lower(regexp_replace(display_vehicle,'\s+',' ','g'));
 if mismatch and coalesce(q_content->>'linkAcknowledgedDifferences','false')<>'true'
 then raise exception 'Unacknowledged client or vehicle mismatch'; end if;
 if jsonb_typeof(q_content->'lines')<>'array' or jsonb_array_length(q_content->'lines')=0
 then raise exception 'Quote must contain lines'; end if;
 for item in select value from jsonb_array_elements(q_content->'lines') loop
   if item->>'type' not in ('part','labor','other') or
      trim(coalesce(item->>'description',''))='' then
      raise exception 'Invalid quote line';
   end if;
   begin
     qty:=(item->>'qty')::numeric;
     unit_cents:=(item->>'priceCents')::numeric;
     row_cents:=(item->>'amountCents')::numeric;
   exception when invalid_text_representation or numeric_value_out_of_range then
     raise exception 'Invalid line numbers';
   end;
   if qty<=0 or unit_cents<0 or row_cents<0 or
      unit_cents<>trunc(unit_cents) or row_cents<>trunc(row_cents)
      or round(qty*unit_cents)<>row_cents then
      raise exception 'Quote line arithmetic mismatch';
   end if;
   if item ? 'costCents' and (item->>'type'<>'part' or coalesce(item->>'costCents','') !~ '^[0-9]{1,12}$') then raise exception 'Invalid purchase cost in quote line'; end if;
   total_cents:=total_cents+row_cents;
   if item->>'type'='labor' then
      labor:=labor||jsonb_build_array(jsonb_build_object(
        'description',item->>'description','hours',qty,
        'rate',unit_cents/100,'total',row_cents/100));
   else
      parts:=parts||jsonb_build_array(jsonb_build_object(
        'name',item->>'description','number',case when item->>'type'='part' then left(coalesce(item->>'number',''),100) else '' end,'qty',qty,'cost',case when item->>'type'='part' and item ? 'costCents' then (item->>'costCents')::numeric / 100 else 0 end,
        'rate',unit_cents/100,'total',row_cents/100,
        'supplier',case when item->>'type'='part' then left(coalesce(item->>'supplier',''),80) else '' end));
   end if;
 end loop;
 if total_cents<>(q_content->>'totalCents')::numeric then
   raise exception 'Total mismatch';
 end if;
 if q.quote_number ~ '^SO-[A-Z0-9]{1,12}-[0-9]{4}-[0-9]{2}-[0-9]{2}-[0-9]{4,}$' then
   candidate:='BT-'||substring(q.quote_number from 4);
   if exists (select 1 from jsonb_array_elements(g.data->'workorders') x
              where x->>'number'=candidate) then
     raise exception 'Work order number already exists';
   end if;
 else
   -- Legacy quote numbers retain the existing work-order numbering rules.
   initial_letters:=upper(regexp_replace(client_name,'(?:^|\s)(\S)\S*','\1','g'));
   initial_letters:=regexp_replace(initial_letters,'[^A-Z0-9]','','g');
   if initial_letters='' then raise exception 'Invalid initials'; end if;
   today_label:=to_char(now() at time zone 'America/Toronto','YYYY-MM-DD');
   prefix:='BT-'||initial_letters||'-'||today_label||'-';
   select coalesce(max(substring(x->>'number' from length(prefix)+1)::int),0)+1 into next_no
   from jsonb_array_elements(g.data->'workorders') x
   where x->>'number' like prefix||'%' and
     substring(x->>'number' from length(prefix)+1) ~ '^\d+$';
   candidate:=prefix||next_no;
 end if;
 wo_id:=(floor(extract(epoch from clock_timestamp())*1000)::bigint)::text;
 while exists(select 1 from jsonb_array_elements(g.data->'workorders') x
              where x->>'id'=wo_id) loop
   wo_id:=(wo_id::bigint+1)::text;
 end loop;
 vehicle_label:=display_vehicle;
 for item in select value from jsonb_array_elements(q_content->'lines') loop
   if not (item ? 'workTask') then continue; end if;
   task:=item->'workTask'; task_id:=task->>'id';
   if jsonb_typeof(task) is distinct from 'object' or coalesce(task_id,'') !~ '^[0-9a-fA-F-]{36}$' or coalesce(task->>'schema','')<>'1' or coalesce(task->>'status','')<>'draft' or length(coalesce(task->>'title','')) not between 1 and 200 or jsonb_typeof(task->'groups') is distinct from 'array' then raise exception 'Invalid work task'; end if;
   if jsonb_array_length(task->'groups') not between 1 and 13 or octet_length(task::text)>300000 then raise exception 'Invalid work task size'; end if;
   if exists(select 1 from jsonb_array_elements(task->'groups') gg where jsonb_typeof(gg->'items') is distinct from 'array') then raise exception 'Invalid task groups'; end if;
   if exists(select 1 from jsonb_array_elements(inspections) x where x->>'id'=task_id) then continue; end if;
   if jsonb_array_length(inspections)>=30 then raise exception 'Too many work tasks'; end if;
   inspections:=inspections||jsonb_build_array(jsonb_build_object('schema',1,'id',task_id,'templateId',task->>'templateId','title',task->>'title','woId',wo_id,'clientId',c->>'id','vehicleId',v->>'id','vehicleLabel',vehicle_label,'km',coalesce(v->>'km',''),'author',jsonb_build_object('id',v_user::text,'name',''),'createdAt',now(),'updatedAt',now(),'status','draft','notes','','groups',task->'groups','sourcePackageId',task->>'sourcePackageId','sourcePackageName',task->>'sourcePackageName','sourceQuoteId',q.id::text));
 end loop;
 wo:=jsonb_build_object(
   'id',wo_id,'number',candidate,'date',to_char(now() at time zone 'America/Toronto','YYYY-MM-DD HH24:MI:SS'),
   'clientId',c->'id','clientName',client_name,'vehicleId',v->'id',
   'vehicleLabel',vehicle_label,'vehicleSnapshot',jsonb_build_object(
     'year',v->>'year','make',v->>'make','model',v->>'model','trim',coalesce(v->>'trim',''),
     'color',coalesce(v->>'color',''),'engine',coalesce(v->>'engine',''),
     'transmission',coalesce(v->>'transmission',''),'drivetrain',coalesce(v->>'drivetrain',''),
     'fuel',coalesce(v->>'fuel',''),'tireSize',coalesce(v->>'tireSize',''),
     'plate',coalesce(v->>'plate',''),'vin',coalesce(v->>'vin','')),
   'vehicleKm',nullif(trim(coalesce(v->>'km','')),'')::numeric,'description',coalesce(q_content->>'description',''),
   'notes','','attachments','[]'::jsonb,'status','en_cours',
   'parts',parts,'labor',labor,'estimateTotal',total_cents/100,'inspections',inspections,
   'sourceQuoteNumber',q.quote_number,'sourceQuoteId',q.id::text,
   'scheduledAppointment',q_content->'appointment');
 if p_dry_run then
   return jsonb_build_object('dryRun',true,'quoteNumber',q.quote_number,
     'candidateWorkOrderNumber',candidate,'totalCents',total_cents,
     'garageVersion',g.version,'quoteVersion',q.version,'taskCount',jsonb_array_length(inspections));
 end if;
 update public.garage_data set
   data=jsonb_set(g.data,'{workorders}',(g.data->'workorders')||jsonb_build_array(wo)),
   version=g.version+1,updated_at=now()
 where garage_id=g.garage_id and user_id=g.user_id and version=g.version;
 if not found then raise exception 'Garage concurrent modification'; end if;
 update public.garage_quotes set status='converted',converted_bt_id=candidate,
   content=q.content||jsonb_build_object('convertedWorkOrderId',wo_id,'convertedAt',now()),
   version=q.version+1,updated_at=now()
 where id=q.id and version=q.version and status in ('draft','sent');
 if not found then raise exception 'Quote concurrent modification'; end if;
 return jsonb_build_object('dryRun',false,'quoteNumber',q.quote_number,
   'workOrderNumber',candidate,'workOrderId',wo_id,
   'garageVersion',g.version+1,'quoteVersion',q.version+1);
end $function$
