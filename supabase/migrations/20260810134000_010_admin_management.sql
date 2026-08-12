-- Admin users full management policies
-- Allow admins to manage other admins

CREATE POLICY "admins_insert" ON admin_users FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid())
);

CREATE POLICY "admins_update" ON admin_users FOR UPDATE TO authenticated USING (
  EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid())
);

CREATE POLICY "admins_delete" ON admin_users FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM admin_users WHERE admin_users.user_id = auth.uid())
);