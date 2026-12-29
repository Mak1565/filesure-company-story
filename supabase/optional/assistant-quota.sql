-- Optional, separately provisioned in development only. Never run during a request.
-- No filing privileges. Provision the login password separately over verified TLS.
begin;
create role filesure_meter login noinherit;
create schema filesure_usage;
revoke all on schema filesure_usage from public;
create table filesure_usage.counter (
  singleton boolean primary key check (singleton),
  day date not null,
  minute timestamptz not null,
  used integer not null,
  clients jsonb not null
);
alter table filesure_usage.counter enable row level security;
revoke all on filesure_usage.counter from public, filesure_meter;
insert into filesure_usage.counter values (true, date '2000-01-01', '-infinity', 0, '{}');

create function filesure_usage.reserve(client_key text, daily_limit integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  bucket filesure_usage.counter%rowtype;
  instant timestamptz;
  hits integer;
begin
  if client_key is null or client_key !~ '^[a-f0-9]{64}$'
     or daily_limit is null or daily_limit not between 1 and 20 then return false; end if;
  select * into strict bucket from filesure_usage.counter where singleton for update;
  instant := clock_timestamp();
  if bucket.day <> (instant at time zone 'UTC')::date then
    bucket.day := (instant at time zone 'UTC')::date;
    bucket.used := 0;
  end if;
  if bucket.minute <> date_trunc('minute', instant) then
    bucket.minute := date_trunc('minute', instant);
    bucket.clients := '{}';
  end if;
  hits := coalesce((bucket.clients ->> client_key)::integer, 0);
  if hits >= 3 or bucket.used >= daily_limit then return false; end if;
  update filesure_usage.counter set day=bucket.day, minute=bucket.minute,
    used=bucket.used+1, clients=bucket.clients || jsonb_build_object(client_key,hits+1)
    where singleton;
  return true;
end;
$$;
revoke all on function filesure_usage.reserve(text,integer) from public;
grant usage on schema filesure_usage to filesure_meter;
grant execute on function filesure_usage.reserve(text,integer) to filesure_meter;
commit;
