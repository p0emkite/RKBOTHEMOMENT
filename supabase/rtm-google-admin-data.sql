-- RTM Google-only admin authorization + versioned dynamic publication.
-- Existing Google-linked rkbo_pack_admins is the single source of administrator membership.
begin;
create schema if not exists rtm_private;
revoke all on schema rtm_private from public,anon,authenticated;
grant usage on schema rtm_private to authenticated;
create or replace function public.rkbo_is_rtm_admin() returns boolean
language sql stable security invoker set search_path=''
as $$ select coalesce((auth.jwt()->'app_metadata'->>'provider')='google' and public.rkbo_is_pack_admin(),false) $$;
revoke all on function public.rkbo_is_rtm_admin() from public,anon;
grant execute on function public.rkbo_is_rtm_admin() to authenticated;

create table if not exists public.rkbo_dynamic_files (
 path text primary key check (length(path) between 1 and 400),
 content text,
 storage_key text,
 revision uuid not null default gen_random_uuid(),
 updated_at timestamptz not null default now(),
 check ((content is null) <> (storage_key is null))
);
alter table public.rkbo_dynamic_files enable row level security;
revoke all on public.rkbo_dynamic_files from anon,authenticated;
grant select(path,content,storage_key,revision,updated_at) on public.rkbo_dynamic_files to anon,authenticated;
create policy rtm_public_data_read on public.rkbo_dynamic_files for select to anon,authenticated
 using (path like 'data/%' and path <> 'data/imports.json' and storage_key is null);
create policy rtm_admin_data_read on public.rkbo_dynamic_files for select to authenticated
 using ((select public.rkbo_is_rtm_admin()));

create table if not exists public.rkbo_dynamic_stage (
 owner_id uuid not null default auth.uid(),
 batch_id uuid not null,
 path text not null check (length(path) between 1 and 400),
 content text,
 storage_key text,
 expected_revision uuid,
 created_at timestamptz not null default now(),
 primary key(owner_id,batch_id,path),
 check ((content is null) <> (storage_key is null)),
 check (content is null or octet_length(content)<=8388608)
);
alter table public.rkbo_dynamic_stage enable row level security;
revoke all on public.rkbo_dynamic_stage from anon,authenticated;
grant select,insert,delete on public.rkbo_dynamic_stage to authenticated;
create policy rtm_admin_stage_select on public.rkbo_dynamic_stage for select to authenticated using (owner_id=(select auth.uid()) and (select public.rkbo_is_rtm_admin()));
create policy rtm_admin_stage_insert on public.rkbo_dynamic_stage for insert to authenticated with check (owner_id=(select auth.uid()) and (select public.rkbo_is_rtm_admin()));
create policy rtm_admin_stage_delete on public.rkbo_dynamic_stage for delete to authenticated using (owner_id=(select auth.uid()) and (select public.rkbo_is_rtm_admin()));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('rtm-public-art','rtm-public-art',true,3145728,array['image/webp']),
 ('rtm-private-archives','rtm-private-archives',false,52428800,array['text/plain','application/octet-stream'])
 on conflict(id) do nothing;
-- Immutable revision-prefixed objects; never grant arbitrary overwrite/delete.
create policy rtm_art_admin_insert on storage.objects for insert to authenticated
 with check (bucket_id='rtm-public-art' and (select public.rkbo_is_rtm_admin()) and name ~ '^[0-9a-f-]{36}/assets/(cards|team-backgrounds|special-backgrounds|special-emblems)/[^/]+\.webp$' and position('..' in name)=0);
create policy rtm_private_admin_insert on storage.objects for insert to authenticated
 with check (bucket_id='rtm-private-archives' and (select public.rkbo_is_rtm_admin()) and name ~ '^[0-9a-f-]{36}/imports/[a-zA-Z0-9가-힣_./() -]+\.b64$' and position('..' in name)=0);
create policy rtm_private_admin_read on storage.objects for select to authenticated
 using (bucket_id='rtm-private-archives' and (select public.rkbo_is_rtm_admin()));

create table if not exists rtm_private.autochess60_players(id text primary key, team text not null, cost integer not null check(cost between 1 and 5));
revoke all on rtm_private.autochess60_players from public,anon,authenticated;
insert into rtm_private.autochess60_players(id,team,cost) values ('60-DOO-타-001','DOO',5),('60-DOO-타-002','DOO',1),('60-DOO-타-003','DOO',2),('60-DOO-타-005','DOO',2),('60-DOO-타-007','DOO',3),('60-DOO-타-009','DOO',2),('60-DOO-타-010','DOO',2),('60-DOO-타-011','DOO',1),('60-DOO-타-012','DOO',1),('60-DOO-타-013','DOO',1),('60-DOO-타-014','DOO',3),('60-DOO-투-001','DOO',3),('60-DOO-투-002','DOO',2),('60-DOO-투-004','DOO',3),('60-DOO-투-005','DOO',2),('60-DOO-투-006','DOO',3),('60-DOO-투-007','DOO',1),('60-DOO-투-008','DOO',2),('60-DOO-투-009','DOO',1),('60-DOO-투-010','DOO',2),('60-DOO-투-013','DOO',2),('60-DOO-투-014','DOO',3),('60-DOO-투-015','DOO',1),('60-HAN-타-001','HAN',1),('60-HAN-타-002','HAN',1),('60-HAN-타-003','HAN',3),('60-HAN-타-006','HAN',4),('60-HAN-타-007','HAN',3),('60-HAN-타-008','HAN',5),('60-HAN-타-009','HAN',2),('60-HAN-타-010','HAN',3),('60-HAN-타-011','HAN',2),('60-HAN-타-012','HAN',4),('60-HAN-타-013','HAN',1),('60-HAN-투-001','HAN',4),('60-HAN-투-002','HAN',3),('60-HAN-투-003','HAN',3),('60-HAN-투-004','HAN',3),('60-HAN-투-005','HAN',4),('60-HAN-투-006','HAN',4),('60-HAN-투-007','HAN',5),('60-HAN-투-008','HAN',4),('60-HAN-투-009','HAN',4),('60-HAN-투-010','HAN',1),('60-HAN-투-011','HAN',3),('60-KIA-타-001','KIA',3),('60-KIA-타-003','KIA',4),('60-KIA-타-004','KIA',2),('60-KIA-타-005','KIA',1),('60-KIA-타-006','KIA',5),('60-KIA-타-007','KIA',4),('60-KIA-타-008','KIA',5),('60-KIA-타-009','KIA',1),('60-KIA-타-010','KIA',4),('60-KIA-타-011','KIA',5),('60-KIA-투-001','KIA',2),('60-KIA-투-002','KIA',3),('60-KIA-투-003','KIA',5),('60-KIA-투-006','KIA',5),('60-KIA-투-007','KIA',4),('60-KIA-투-009','KIA',3),('60-KIA-투-010','KIA',5),('60-KIA-투-011','KIA',5),('60-KIA-투-012','KIA',5),('60-KIA-투-013','KIA',2),('60-LG-타-001','LG',1),('60-LG-타-002','LG',1),('60-LG-타-003','LG',1),('60-LG-타-004','LG',3),('60-LG-타-006','LG',2),('60-LG-타-007','LG',2),('60-LG-타-009','LG',1),('60-LG-타-010','LG',2),('60-LG-타-011','LG',2),('60-LG-타-012','LG',3),('60-LG-타-013','LG',2),('60-LG-타-014','LG',2),('60-LG-투-001','LG',1),('60-LG-투-002','LG',1),('60-LG-투-003','LG',5),('60-LG-투-004','LG',2),('60-LG-투-005','LG',2),('60-LG-투-006','LG',2),('60-LG-투-007','LG',2),('60-LG-투-008','LG',3),('60-LG-투-009','LG',3),('60-LG-투-010','LG',3),('60-LG-투-011','LG',3),('60-LG-투-012','LG',1),('60-LG-투-013','LG',1),('60-LOT-타-001','LOT',2),('60-LOT-타-002','LOT',1),('60-LOT-타-003','LOT',2),('60-LOT-타-006','LOT',2),('60-LOT-타-008','LOT',5),('60-LOT-타-009','LOT',4),('60-LOT-타-010','LOT',3),('60-LOT-타-011','LOT',2),('60-LOT-타-012','LOT',2),('60-LOT-타-013','LOT',3),('60-LOT-투-001','LOT',2),('60-LOT-투-002','LOT',5),('60-LOT-투-003','LOT',1),('60-LOT-투-004','LOT',2),('60-LOT-투-005','LOT',2),('60-LOT-투-006','LOT',2),('60-LOT-투-007','LOT',5),('60-LOT-투-009','LOT',2),('60-LOT-투-010','LOT',5),('60-LOT-투-011','LOT',1),('60-LOT-투-013','LOT',1),('60-LOT-투-014','LOT',3),('60-NC-타-001','NC',3),('60-NC-타-003','NC',3),('60-NC-타-004','NC',1),('60-NC-타-005','NC',5),('60-NC-타-006','NC',4),('60-NC-타-007','NC',2),('60-NC-타-008','NC',2),('60-NC-타-009','NC',1),('60-NC-타-010','NC',1),('60-NC-타-012','NC',1),('60-NC-타-013','NC',4),('60-NC-투-002','NC',2),('60-NC-투-003','NC',4),('60-NC-투-004','NC',2),('60-NC-투-005','NC',4),('60-NC-투-006','NC',2),('60-NC-투-007','NC',3),('60-NC-투-008','NC',1),('60-NC-투-009','NC',3),('60-NC-투-010','NC',2),('60-NC-투-011','NC',2),('60-NC-투-012','NC',3),('60-NC-투-013','NC',3),('60-SAM-타-001','SAM',3),('60-SAM-타-002','SAM',4),('60-SAM-타-004','SAM',5),('60-SAM-타-005','SAM',1),('60-SAM-타-006','SAM',3),('60-SAM-타-008','SAM',4),('60-SAM-타-009','SAM',4),('60-SAM-타-011','SAM',5),('60-SAM-타-012','SAM',3),('60-SAM-타-013','SAM',4),('60-SAM-투-001','SAM',5),('60-SAM-투-002','SAM',4),('60-SAM-투-003','SAM',3),('60-SAM-투-004','SAM',4),('60-SAM-투-005','SAM',3),('60-SAM-투-006','SAM',4),('60-SAM-투-007','SAM',4),('60-SAM-투-009','SAM',5),('60-SAM-투-010','SAM',2),('60-SAM-투-011','SAM',5),('60-SAM-투-012','SAM',4),('60-SAM-투-013','SAM',4),('60-SSG-타-001','SSG',1),('60-SSG-타-002','SSG',1),('60-SSG-타-003','SSG',1),('60-SSG-타-004','SSG',1),('60-SSG-타-005','SSG',3),('60-SSG-타-006','SSG',2),('60-SSG-타-007','SSG',2),('60-SSG-타-008','SSG',1),('60-SSG-타-009','SSG',3),('60-SSG-타-010','SSG',2),('60-SSG-타-011','SSG',2),('60-SSG-타-012','SSG',1),('60-SSG-투-001','SSG',1),('60-SSG-투-002','SSG',1),('60-SSG-투-003','SSG',3),('60-SSG-투-004','SSG',1),('60-SSG-투-005','SSG',2),('60-SSG-투-006','SSG',2),('60-SSG-투-007','SSG',1),('60-SSG-투-008','SSG',1),('60-SSG-투-009','SSG',2),('60-SSG-투-010','SSG',4),('60-SSG-투-011','SSG',2),('60-SSG-투-012','SSG',1) on conflict(id) do nothing;

create or replace function rtm_private.validate_roster(v jsonb) returns void
language plpgsql set search_path='' as $$
declare n integer; distinct_n integer; c integer; t text; goal integer; picked text[];
begin
 if v->>'version' is distinct from '1' or v->>'season' is distinct from '60'
    or jsonb_typeof(v->'selectedIds') is distinct from 'array' then raise exception 'Invalid Auto Chess roster'; end if;
 if v->>'mode'='random' then
  if jsonb_array_length(v->'selectedIds')<>0 then raise exception 'Random mode requires no fixed players'; end if; return;
 end if;
 if v->>'mode' is distinct from 'fixed' or jsonb_array_length(v->'selectedIds')<>80 then raise exception 'Fixed mode requires 80 players'; end if;
 select array_agg(x) into picked from jsonb_array_elements_text(v->'selectedIds') x;
 select count(*), count(distinct p.id) into n,distinct_n from unnest(picked) ids join rtm_private.autochess60_players p on p.id=ids;
 if n<>80 or distinct_n<>80 then raise exception 'Unknown or duplicate player'; end if;
 for t in select distinct team from rtm_private.autochess60_players loop
  if (select count(*) from rtm_private.autochess60_players where team=t and id=any(picked))<>10 then raise exception 'Each club requires 10 players'; end if;
  for c in 1..5 loop
   select count(*) into n from rtm_private.autochess60_players where team=t and cost=c and id=any(picked);
   if n>(case when c=5 then 3 else 4 end) or (n=0 and exists(select 1 from rtm_private.autochess60_players where team=t and cost=c)) then raise exception 'Team cost bounds violated'; end if;
  end loop;
 end loop;
 for c in 1..5 loop
  goal:=case when c=5 then 12 else 17 end;
  if (select count(*) from rtm_private.autochess60_players where cost=c and id=any(picked))<>goal then raise exception 'Cost quota violated'; end if;
 end loop;
end $$;
revoke all on function rtm_private.validate_roster(jsonb) from public,anon,authenticated;

-- A private definer is necessary because clients have read-only access to the public publication table.
-- All writes flow through a checked, serialized transaction. Public wrapper retains invoker rights.
create or replace function rtm_private.publish_dynamic(p_batch uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare st public.rkbo_dynamic_stage%rowtype; n integer; uid uuid:=auth.uid(); version uuid:=gen_random_uuid(); val jsonb; existing uuid;
begin
 if uid is null or not public.rkbo_is_rtm_admin() then raise exception 'Administrator required' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended('rtm_dynamic_publish_v1',0));
 select count(*) into n from public.rkbo_dynamic_stage where owner_id=uid and batch_id=p_batch;
 if n<1 or n>240 then raise exception 'Invalid publish batch size'; end if;
 for st in select * from public.rkbo_dynamic_stage where owner_id=uid and batch_id=p_batch order by path loop
  if position('..' in st.path)>0 then raise exception 'Invalid path'; end if;
  if st.path like 'imports/%' then
   if st.path !~ '^imports/[a-zA-Z0-9가-힣_./() -]+\.b64$' or st.content is not null or st.storage_key is distinct from p_batch::text||'/'||st.path
      or not exists(select 1 from storage.objects where bucket_id='rtm-private-archives' and name=st.storage_key) then raise exception 'Invalid archived file'; end if;
  elsif st.path ~ '^data/(card-images|team-backgrounds|special-cards|seasons|imports|autochess-60|season60-defense-audit)\.json$'
     or st.path ~ '^data/seasons/[1-9][0-9]{0,2}\.json$'
     or st.path ~ '^data/season-supplements/[1-9][0-9]{0,2}-audit\.json$'
     or st.path ~ '^data/season-fielding/[1-9][0-9]{0,2}\.tsv$'
     or st.path in ('data/season60-fielding.tsv','data/season60-defense-changes.csv') then
   if st.content is null or st.storage_key is not null then raise exception 'Invalid text file'; end if;
   if st.path like '%.json' then
    val:=st.content::jsonb;
    if jsonb_typeof(val)<>'object' then raise exception 'JSON object required'; end if;
    if st.path='data/autochess-60.json' then perform rtm_private.validate_roster(val); end if;
    if st.path ~ '^data/seasons/' and (jsonb_typeof(val->'players') is distinct from 'array' or val->>'season' is distinct from substring(st.path from '[0-9]+')) then raise exception 'Season payload mismatch'; end if;
   end if;
  else raise exception 'Path not permitted: %',st.path; end if;
  select d.revision into existing from public.rkbo_dynamic_files d where d.path=st.path;
  if existing is distinct from st.expected_revision then raise exception 'Published data changed: %',st.path using errcode='40001'; end if;
 end loop;
 insert into public.rkbo_dynamic_files(path,content,storage_key,revision,updated_at)
 select path,content,storage_key,version,now() from public.rkbo_dynamic_stage where owner_id=uid and batch_id=p_batch
 on conflict(path) do update set content=excluded.content,storage_key=excluded.storage_key,revision=excluded.revision,updated_at=excluded.updated_at;
 delete from public.rkbo_dynamic_stage where owner_id=uid and batch_id=p_batch;
 return version;
end $$;
revoke all on function rtm_private.publish_dynamic(uuid) from public,anon,authenticated;
grant execute on function rtm_private.publish_dynamic(uuid) to authenticated;
create or replace function public.rkbo_publish_dynamic(p_batch uuid) returns uuid
language sql security invoker set search_path='' as $$ select rtm_private.publish_dynamic(p_batch) $$;
revoke all on function public.rkbo_publish_dynamic(uuid) from public,anon;
grant execute on function public.rkbo_publish_dynamic(uuid) to authenticated;
commit;
