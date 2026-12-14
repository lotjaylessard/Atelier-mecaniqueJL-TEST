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
 OR p_action IS NULL OR p_action NOT IN ('start','pause') THEN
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
  r.status:='running'; r.last_heartbeat_at:=t;
 ELSE
  IF r.status<>'running' OR r.last_heartbeat_at IS NULL THEN RAISE EXCEPTION 'Session inactive'; END IF;
  delta:=floor(extract(epoch FROM (t-r.last_heartbeat_at))*1000)::bigint;
  IF delta<0 THEN RAISE EXCEPTION 'Horloge serveur invalide'; END IF;
  r.confirmed_ms:=r.confirmed_ms+delta;
  r.status:='paused'; r.last_heartbeat_at:=NULL;
 END IF;
 UPDATE public.garage_timer_sessions SET status=r.status,confirmed_ms=r.confirmed_ms,
 last_heartbeat_at=r.last_heartbeat_at,revision=r.revision+1,updated_at=t
 WHERE id=p_id AND user_id=u AND revision=p_expected_revision RETURNING * INTO r;
 IF NOT FOUND THEN RAISE EXCEPTION 'Conflit de revision' USING ERRCODE='40001'; END IF;
 RETURN r;
END;
$fn$;
-- No browser access until cutover, legacy-write exclusion and tests are complete.
REVOKE ALL ON FUNCTION public.jl_timer_v2_transition(uuid,text,bigint) FROM PUBLIC, anon, authenticated;
