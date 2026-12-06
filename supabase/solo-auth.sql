-- Solo si todavía no existe la tabla de administradores. No toca Chanel Proyección.
begin;
create table if not exists public.browser_admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.browser_admins enable row level security;
revoke all on public.browser_admins from anon, authenticated;
grant select on public.browser_admins to authenticated;
drop policy if exists browser_admin_read_self on public.browser_admins;
create policy browser_admin_read_self on public.browser_admins for select to authenticated using (user_id = (select auth.uid()));
commit;
-- Si ya autorizaste tu cuenta en 0.3.x, no repitas la autorización.
-- Sustituye CORREO por el correo de tu cuenta Auth y ejecuta solo si falta el permiso.
-- insert into public.browser_admins(user_id) select id from auth.users where lower(email)=lower('CORREO') on conflict do nothing;
-- Opcional: recuperar la política previa para migrarla manualmente al JSON de GitHub.
-- select jsonb_build_object('revision',1,'config',config) from public.browser_policy where id=1;
