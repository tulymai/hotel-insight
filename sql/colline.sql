begin;
create schema if not exists hotel_private;
revoke all on schema hotel_private from public;
create table if not exists hotel_private.datasets (
 id bigint generated always as identity primary key,
 hotel_id text not null check (hotel_id='DL001'),
 created_at timestamptz not null default clock_timestamp(),
 digest text unique not null,
 files jsonb not null check(jsonb_typeof(files)='object'),
 review_count integer not null check(review_count>0),
 mention_count integer not null check(mention_count>0)
);
revoke all on hotel_private.datasets from public;
alter table hotel_private.datasets enable row level security;
commit;
