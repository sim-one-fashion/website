-- The operator queues a role for one verified inbox. Auth consumes it once.
create table private.pending_staff_members (
  email text primary key check (email = lower(btrim(email))),
  role text not null check (role in ('owner', 'editor'))
);

revoke all on private.pending_staff_members from public, anon, authenticated;

create function private.activate_staff_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  pending_role text;
begin
  if new.email_confirmed_at is null or new.email is null then
    return new;
  end if;

  delete from private.pending_staff_members
  where email = lower(btrim(new.email))
  returning role into pending_role;

  if pending_role is not null then
    insert into public.staff_members (user_id, role)
    values (new.id, pending_role)
    on conflict (user_id) do update set role = excluded.role;
  end if;
  return new;
end;
$$;

revoke all on function private.activate_staff_member() from public, anon, authenticated;

create trigger activate_verified_staff_member
after insert or update of email_confirmed_at on auth.users
for each row execute function private.activate_staff_member();
