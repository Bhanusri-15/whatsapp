
-- Fix permissive INSERT policy on chats table
DROP POLICY "Authenticated users can create chats" ON public.chats;
CREATE POLICY "Authenticated users can create chats"
  ON public.chats FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = created_by);
