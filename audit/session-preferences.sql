CREATE TABLE public.garage_session_preferences (
 garage_id uuid NOT NULL,user_id uuid NOT NULL,
 timeout_minutes integer NOT NULL DEFAULT 15 CHECK(timeout_minutes IN (5,10,15,30,60,120)),
 PRIMARY KEY(garage_id,user_id),
 FOREIGN KEY(garage_id,user_id) REFERENCES public.garage_members(garage_id,user_id) ON DELETE CASCADE
);
ALTER TABLE public.garage_session_preferences ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.garage_session_preferences FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE ON public.garage_session_preferences TO authenticated;
CREATE POLICY session_pref_select ON public.garage_session_preferences FOR SELECT TO authenticated USING (user_id=(SELECT auth.uid()) AND EXISTS(SELECT 1 FROM public.garage_members m WHERE m.user_id=(SELECT auth.uid()) AND m.garage_id=garage_session_preferences.garage_id));
CREATE POLICY session_pref_insert ON public.garage_session_preferences FOR INSERT TO authenticated WITH CHECK (user_id=(SELECT auth.uid()) AND EXISTS(SELECT 1 FROM public.garage_members m WHERE m.user_id=(SELECT auth.uid()) AND m.garage_id=garage_session_preferences.garage_id));
CREATE POLICY session_pref_update ON public.garage_session_preferences FOR UPDATE TO authenticated USING (user_id=(SELECT auth.uid()) AND EXISTS(SELECT 1 FROM public.garage_members m WHERE m.user_id=(SELECT auth.uid()) AND m.garage_id=garage_session_preferences.garage_id)) WITH CHECK (user_id=(SELECT auth.uid()) AND EXISTS(SELECT 1 FROM public.garage_members m WHERE m.user_id=(SELECT auth.uid()) AND m.garage_id=garage_session_preferences.garage_id));
NOTIFY pgrst,'reload schema';