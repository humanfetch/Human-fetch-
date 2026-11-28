alter policy hf_exercise_metadata on public.hf_exercises using (hf_private.is_self((select auth.uid())));
