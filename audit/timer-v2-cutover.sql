-- Additive, dormant installation. No existing session is promoted by this migration.
-- The old UI remains active. Do not grant V2 execute until UI rollout.
ALTER TABLE public.garage_timer_sessions ADD COLUMN IF NOT EXISTS engine_version smallint NOT NULL DEFAULT 1 CHECK (engine_version IN (1,2));

CREATE OR REPLACE FUNCTION public.s06_timer_transition(p_id uuid, p_action text, p_expected_revision bigint, p_work_order_id text DEFAULT NULL::text)
 RETURNS garage_timer_sessions
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
 v_uid uuid := auth.uid();
 v_now timestamptz := clock_timestamp();
 v_garage_id uuid;
 v_rec public.garage_timer_sessions%ROWTYPE;
 v_stale public.garage_timer_sessions%ROWTYPE;
 v_delta bigint;
BEGIN
 IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentification requise' USING ERRCODE='42501'; END IF;
 IF p_action IS NULL OR p_action NOT IN ('create','start','heartbeat','pause','recover','reset') THEN
  RAISE EXCEPTION 'Action interdite' USING ERRCODE='22023';
 END IF;
 -- Evite deux appareils qui demarrent simultanement (ou creates concurrentes).
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_uid::text,606));

 IF p_action='create' THEN
  IF p_id IS NOT NULL OR p_expected_revision IS DISTINCT FROM 0
     OR p_work_order_id IS NULL OR length(btrim(p_work_order_id)) NOT BETWEEN 1 AND 120 THEN
   RAISE EXCEPTION 'Arguments invalides' USING ERRCODE='22023';
  END IF;
  -- Un seul garage par compte, conformement au contrat du logiciel actuel.
  SELECT (array_agg(gm.garage_id))[1] INTO v_garage_id
  FROM public.garage_members gm WHERE gm.user_id=v_uid
  HAVING count(DISTINCT gm.garage_id)=1;
  IF v_garage_id IS NULL OR NOT public.s06_timer_check_work_order(v_uid,v_garage_id,btrim(p_work_order_id)) THEN
   RAISE EXCEPTION 'BT non autorise ou non modifiable' USING ERRCODE='42501';
  END IF;
  INSERT INTO public.garage_timer_sessions(user_id,garage_id,work_order_id,updated_at,created_at)
  VALUES(v_uid,v_garage_id,btrim(p_work_order_id),v_now,v_now)
  RETURNING * INTO v_rec;
  RETURN v_rec;
 END IF;

 IF p_id IS NULL OR p_expected_revision IS NULL OR p_expected_revision<0 OR p_work_order_id IS NOT NULL THEN
  RAISE EXCEPTION 'ID, revision ou BT invalide' USING ERRCODE='22023';
 END IF;
 SELECT * INTO v_rec FROM public.garage_timer_sessions
 WHERE id=p_id AND user_id=v_uid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Session introuvable' USING ERRCODE='42501'; END IF;
 IF v_rec.engine_version <> 1 THEN RAISE EXCEPTION 'Minuterie V2 : actualise le site' USING ERRCODE='22023'; END IF;
 IF v_rec.revision<>p_expected_revision THEN
  RAISE EXCEPTION 'Version differente, recharger' USING ERRCODE='40001';
 END IF;
 IF v_rec.status='posted' THEN RAISE EXCEPTION 'Session deja transferee' USING ERRCODE='22023'; END IF;

 IF p_action='reset' THEN
  IF v_rec.status <> 'paused' OR v_rec.posted_labor_id IS NOT NULL OR NOT public.s06_timer_check_work_order(v_uid,v_rec.garage_id,v_rec.work_order_id) THEN RAISE EXCEPTION 'Session non modifiable' USING ERRCODE='42501'; END IF;
  v_rec.confirmed_ms:=0;
  v_rec.last_heartbeat_at:=NULL;
 ELSIF p_action='start' THEN
  IF v_rec.status<>'paused' THEN RAISE EXCEPTION 'Deja en cours' USING ERRCODE='22023'; END IF;
  IF NOT public.s06_timer_check_work_order(v_uid,v_rec.garage_id,v_rec.work_order_id) THEN
   RAISE EXCEPTION 'BT non modifiable' USING ERRCODE='42501';
  END IF;
  -- Une fermeture brutale peut laisser running. Pause seulement si >60 s sans heartbeat.
  SELECT * INTO v_stale FROM public.garage_timer_sessions AS x
   WHERE x.user_id=v_uid AND x.status='running' FOR UPDATE;
  IF FOUND THEN
   IF v_stale.engine_version <> 1 THEN RAISE EXCEPTION 'Une minuterie V2 fonctionne deja' USING ERRCODE='23505'; END IF;
   IF v_stale.last_heartbeat_at > v_now - interval '60 seconds' THEN
    RAISE EXCEPTION 'Une autre minuterie fonctionne deja' USING ERRCODE='23505';
   END IF;
   UPDATE public.garage_timer_sessions
      SET status='paused',last_heartbeat_at=NULL,revision=revision+1,updated_at=v_now
    WHERE id=v_stale.id AND user_id=v_uid AND status='running';
   -- N'ajoute jamais les minutes ecoulees depuis le dernier heartbeat.
  END IF;
  v_rec.status:='running';
  v_rec.last_heartbeat_at:=v_now;
 ELSIF p_action='heartbeat' OR p_action='pause' THEN
  IF v_rec.status<>'running' THEN RAISE EXCEPTION 'Session inactive' USING ERRCODE='22023'; END IF;
  -- Si le BT a ete termine/facture entretemps, mettre en pause sans rien facturer.
  IF NOT public.s06_timer_check_work_order(v_uid,v_rec.garage_id,v_rec.work_order_id) THEN
   v_rec.status:='paused';
   v_rec.last_heartbeat_at:=NULL;
  ELSE
   v_delta := floor(extract(epoch FROM (v_now-v_rec.last_heartbeat_at))*1000)::bigint;
   IF v_delta < 0 THEN RAISE EXCEPTION 'Horloge serveur invalide' USING ERRCODE='22023'; END IF;
   -- Seuil bref de reconnexion/veille, au-delà pause sans comptabiliser.
   IF v_delta>60000 THEN
    -- Ne PAS perdre le segment interrompu en le mettant en pause ici.
    -- Conserver running pour que le mécanicien puisse confirmer les minutes
    -- via s06_timer_recover_with_adjustment, sans double comptabilisation.
    RAISE EXCEPTION 'Interruption prolongée, utiliser Récupérer' USING ERRCODE='22023';
   ELSE
    v_rec.confirmed_ms:=v_rec.confirmed_ms+v_delta;
    IF p_action='pause' THEN
     v_rec.status:='paused';
     v_rec.last_heartbeat_at:=NULL;
    ELSE
     v_rec.last_heartbeat_at:=v_now;
    END IF;
   END IF;
  END IF;
 ELSIF p_action='recover' THEN
  IF v_rec.status<>'running' THEN RAISE EXCEPTION 'Session deja arretee' USING ERRCODE='22023'; END IF;
  IF v_rec.last_heartbeat_at > v_now - interval '60 seconds' THEN
   RAISE EXCEPTION 'Minuterie possiblement active sur un autre appareil' USING ERRCODE='22023';
  END IF;
  -- Recuperation explicite : ne compte aucun temps non confirme.
  v_rec.status:='paused';
  v_rec.last_heartbeat_at:=NULL;
 END IF;

 v_rec.updated_at:=v_now;
 v_rec.revision:=v_rec.revision+1;
 UPDATE public.garage_timer_sessions AS x
    SET status=v_rec.status, confirmed_ms=v_rec.confirmed_ms,
        last_heartbeat_at=v_rec.last_heartbeat_at,revision=v_rec.revision,updated_at=v_rec.updated_at
  WHERE x.id=v_rec.id AND x.user_id=v_uid AND x.revision=p_expected_revision
  RETURNING * INTO v_rec;
 IF NOT FOUND THEN RAISE EXCEPTION 'Conflit de version' USING ERRCODE='40001'; END IF;
 RETURN v_rec;
END;
$function$;

CREATE OR REPLACE FUNCTION public.s06_timer_recover_with_adjustment(p_session_id uuid, p_expected_revision bigint, p_extra_seconds integer)
 RETURNS garage_timer_sessions
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid();
  v_now timestamptz := clock_timestamp();
  v_row public.garage_timer_sessions%rowtype;
  v_gap_seconds bigint;
begin
  if v_uid is null then
    raise exception 'Authentification requise' using errcode='42501';
  end if;
  if p_session_id is null or p_expected_revision is null or p_expected_revision < 0
     or p_extra_seconds is null or p_extra_seconds < 1 or p_extra_seconds > 28800 then
    raise exception 'Paramètres invalides' using errcode='22023';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_uid::text,606));
  select * into v_row from public.garage_timer_sessions
    where id=p_session_id and user_id=v_uid for update;
  if not found then
    raise exception 'Session introuvable' using errcode='42501';
  end if;
  if v_row.engine_version <> 1 then raise exception 'Minuterie V2 : aucune recuperation necessaire' using errcode='22023'; end if;
  if v_row.revision <> p_expected_revision then
    raise exception 'Session modifiée, recharge puis revérifie' using errcode='40001';
  end if;
  if v_row.status <> 'running' or v_row.last_heartbeat_at is null then
    raise exception 'Session non récupérable ou déjà récupérée' using errcode='22023';
  end if;
  if not public.s06_timer_check_work_order(v_uid,v_row.garage_id,v_row.work_order_id) then
    raise exception 'BT non modifiable' using errcode='42501';
  end if;
  v_gap_seconds := floor(extract(epoch from (v_now-v_row.last_heartbeat_at)))::bigint;
  if v_gap_seconds < 60 or p_extra_seconds > v_gap_seconds then
    raise exception 'Durée déclarée supérieure à la période disponible ou session encore active' using errcode='22023';
  end if;
  update public.garage_timer_sessions
    set status='paused',
        confirmed_ms=v_row.confirmed_ms + p_extra_seconds::bigint*1000,
        manual_adjusted_ms=v_row.manual_adjusted_ms + p_extra_seconds::bigint*1000,
        last_heartbeat_at=null,
        revision=v_row.revision+1,
        updated_at=v_now
    where id=p_session_id and user_id=v_uid
      and revision=p_expected_revision and status='running'
    returning * into v_row;
  if not found then
    raise exception 'Conflit de session, recharge' using errcode='40001';
  end if;
  return v_row;
end;
$function$;

-- Candidate only. Do not deploy alongside the legacy UI.
-- Reuse existing session rows and transactional posting.
-- V2 running segments use last_heartbeat_at as immutable segment start.
-- Existing running sessions must be explicitly resolved before cutover.
CREATE OR REPLACE FUNCTION public.jl_timer_v2_transition(
 p_id uuid, p_action text, p_expected_revision bigint
) RETURNS public.garage_timer_sessions
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $fn$
DECLARE
 u uuid := auth.uid();
 r public.garage_timer_sessions%ROWTYPE;
 t timestamptz;
 delta bigint;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Authentification requise' USING ERRCODE='42501'; END IF;
 IF p_id IS NULL OR p_expected_revision IS NULL OR p_expected_revision<0
 OR p_action IS NULL OR p_action NOT IN ('start','pause','reset') THEN
 RAISE EXCEPTION 'Arguments invalides' USING ERRCODE='22023'; END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(u::text,606));
 SELECT * INTO r FROM public.garage_timer_sessions WHERE id=p_id AND user_id=u FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Session inconnue' USING ERRCODE='42501'; END IF;
 IF r.revision<>p_expected_revision THEN RAISE EXCEPTION 'Conflit de revision' USING ERRCODE='40001'; END IF;
 IF NOT public.s06_timer_check_work_order(u,r.garage_id,r.work_order_id) THEN
 RAISE EXCEPTION 'BT non modifiable' USING ERRCODE='42501'; END IF;
 IF r.posted_labor_id IS NOT NULL THEN RAISE EXCEPTION 'Session transferee' USING ERRCODE='22023'; END IF;
 t := pg_catalog.clock_timestamp();
 IF p_action='start' THEN
  IF r.status<>'paused' OR r.last_heartbeat_at IS NOT NULL THEN RAISE EXCEPTION 'Session non disponible'; END IF;
  IF EXISTS(SELECT 1 FROM public.garage_timer_sessions WHERE user_id=u AND status='running') THEN
   RAISE EXCEPTION 'Une minuterie est deja active' USING ERRCODE='23505'; END IF;
  r.engine_version:=2; r.status:='running'; r.last_heartbeat_at:=t;
 ELSIF p_action='reset' THEN
  IF r.engine_version<>2 OR r.status<>'paused' THEN RAISE EXCEPTION 'Session V2 en pause requise' USING ERRCODE='22023'; END IF;
  r.confirmed_ms:=0;
 ELSE
  IF r.engine_version<>2 THEN RAISE EXCEPTION 'Ancienne session : recuperation explicite requise' USING ERRCODE='22023'; END IF;
  IF r.status<>'running' OR r.last_heartbeat_at IS NULL THEN RAISE EXCEPTION 'Session inactive'; END IF;
  delta:=floor(extract(epoch FROM (t-r.last_heartbeat_at))*1000)::bigint;
  IF delta<0 THEN RAISE EXCEPTION 'Horloge serveur invalide'; END IF;
  r.confirmed_ms:=r.confirmed_ms+delta;
  r.status:='paused'; r.last_heartbeat_at:=NULL;
 END IF;
 UPDATE public.garage_timer_sessions SET engine_version=r.engine_version,status=r.status,confirmed_ms=r.confirmed_ms,
 last_heartbeat_at=r.last_heartbeat_at,revision=r.revision+1,updated_at=t
 WHERE id=p_id AND user_id=u AND revision=p_expected_revision RETURNING * INTO r;
 IF NOT FOUND THEN RAISE EXCEPTION 'Conflit de revision' USING ERRCODE='40001'; END IF;
 RETURN r;
END;
$fn$;
-- No browser access until cutover, legacy-write exclusion and tests are complete.
REVOKE ALL ON FUNCTION public.jl_timer_v2_transition(uuid,text,bigint) FROM PUBLIC, anon, authenticated;
