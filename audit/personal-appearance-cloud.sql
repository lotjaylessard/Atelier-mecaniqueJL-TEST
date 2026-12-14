CREATE TABLE public.garage_personal_appearance (
 garage_id uuid NOT NULL, user_id uuid NOT NULL,
 logo text NOT NULL DEFAULT '', wallpaper text NOT NULL DEFAULT '',
 strength integer NOT NULL DEFAULT 15 CHECK (strength BETWEEN 5 AND 25),
 revision bigint NOT NULL DEFAULT 0 CHECK(revision>=0),
 PRIMARY KEY(garage_id,user_id),
 FOREIGN KEY(garage_id,user_id) REFERENCES public.garage_members(garage_id,user_id) ON DELETE CASCADE,
 CHECK(length(logo)<=180000 AND (logo='' OR logo ~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$')),
 CHECK(length(wallpaper)<=480000 AND (wallpaper='' OR wallpaper ~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$'))
);
ALTER TABLE public.garage_personal_appearance ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.garage_personal_appearance FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE ON public.garage_personal_appearance TO authenticated;
CREATE POLICY appearance_read ON public.garage_personal_appearance FOR SELECT TO authenticated USING (user_id=(SELECT auth.uid()) AND EXISTS(SELECT 1 FROM public.garage_members m WHERE m.user_id=(SELECT auth.uid()) AND m.garage_id=garage_personal_appearance.garage_id));
CREATE POLICY appearance_insert ON public.garage_personal_appearance FOR INSERT TO authenticated WITH CHECK (user_id=(SELECT auth.uid()) AND EXISTS(SELECT 1 FROM public.garage_members m WHERE m.user_id=(SELECT auth.uid()) AND m.garage_id=garage_personal_appearance.garage_id));
CREATE POLICY appearance_update ON public.garage_personal_appearance FOR UPDATE TO authenticated USING (user_id=(SELECT auth.uid()) AND EXISTS(SELECT 1 FROM public.garage_members m WHERE m.user_id=(SELECT auth.uid()) AND m.garage_id=garage_personal_appearance.garage_id)) WITH CHECK (user_id=(SELECT auth.uid()) AND EXISTS(SELECT 1 FROM public.garage_members m WHERE m.user_id=(SELECT auth.uid()) AND m.garage_id=garage_personal_appearance.garage_id));
NOTIFY pgrst,'reload schema';