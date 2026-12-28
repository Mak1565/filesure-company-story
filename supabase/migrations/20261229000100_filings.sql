-- Apply once as the database owner. Provision login passwords separately.
begin;
create role filesure_reader login noinherit;
create role filesure_publisher login noinherit;
create schema filesure;
revoke all on schema filesure from public;
grant usage on schema filesure to filesure_reader, filesure_publisher;

-- UTF-8 text preserves original formatting, duplicate evidence and number tokens.
create table filesure.revisions (
  revision integer primary key check (revision > 0),
  published_at timestamptz not null default clock_timestamp(),
  source text not null check (octet_length(source) between 1 and 2097152),
  digest text not null check (digest = encode(sha256(convert_to(source, 'UTF8')), 'hex')),
  check (revision <> 1 or digest = 'ba2e47f2f4185975d3f34483f1397baf8e0a6db06c57d84d1baddd862dadff1c'),
  check (json_typeof(source::json -> 'company') = 'string'
    and coalesce(btrim(source::json ->> 'company'), '') <> ''
    and coalesce(json_array_length(source::json -> 'filings'), 0) between 1 and 100000)
);
alter table filesure.revisions enable row level security;
revoke all on filesure.revisions from public, filesure_reader, filesure_publisher;

-- Only the latest committed snapshot is visible to the function's login.
create view filesure.current_publication as
  select revision, published_at, source, digest from filesure.revisions
  order by revision desc limit 1;
revoke all on filesure.current_publication from public;
grant select on filesure.current_publication to filesure_reader;

create function filesure.publish(expected integer, candidate text) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  prior filesure.revisions%rowtype;
begin
  -- Serialize publishers while ordinary reads continue on the committed row.
  lock table filesure.revisions in exclusive mode;
  select * into prior from filesure.revisions order by revision desc limit 1;
  if expected is distinct from coalesce(prior.revision, 0) then
    raise exception 'Stale publication' using errcode = '40001';
  end if;
  if prior.revision is not null then
    if candidate::json ->> 'company' is distinct from prior.source::json ->> 'company' then
      raise exception 'Company changed' using errcode = '22023';
    end if;
    if candidate = prior.source then return prior.revision; end if;
  end if;
  insert into filesure.revisions (revision, source, digest)
    values (expected + 1, candidate, encode(sha256(convert_to(candidate, 'UTF8')), 'hex'));
  return expected + 1;
end;
$$;
revoke all on function filesure.publish(integer, text) from public;
grant execute on function filesure.publish(integer, text) to filesure_publisher;
commit;
