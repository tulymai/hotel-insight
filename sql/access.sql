begin;
create table if not exists hotel_private.access_roles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 hotel_id text not null default 'DL001' check(hotel_id='DL001'),
 role text not null check(role in ('manager','admin'))
);
alter table hotel_private.access_roles enable row level security;
revoke all on schema hotel_private from public,anon,authenticated;
revoke all on hotel_private.access_roles,hotel_private.datasets from public,anon,authenticated;
commit;
