-- Run only in Supabase SQL Editor after verifying the account.
-- Replace the placeholder with your own verified UUID from Authentication > Users.
do $$
declare target uuid := 'REPLACE_WITH_YOUR_VERIFIED_USER_UUID';
begin
 if exists (select 1 from hotel_private.access_roles where role='admin') then
  raise exception 'An administrator already exists';
 end if;
 if not exists (select 1 from auth.users where id=target and email_confirmed_at is not null) then
  raise exception 'Verified account required';
 end if;
 insert into hotel_private.access_roles(user_id,role) values(target,'admin')
 on conflict(user_id) do update set role='admin';
end $$;
