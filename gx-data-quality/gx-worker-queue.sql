-- Technical validation queue only. No business-table, account, or RLS changes.
create table public.gx_validation_jobs (
  id uuid primary key default gen_random_uuid(),
  requester_id text not null,
  system text not null check(system in ('ecommerce','crm')),
  status text not null default 'queued' check(status in ('queued','running','completed','failed')),
  payload jsonb not null default '{}'::jsonb,
  reports jsonb,
  error_code text,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  lease_token uuid,
  lease_until timestamptz,
  attempts integer not null default 0
);
create index gx_validation_jobs_pending on public.gx_validation_jobs(status,created_at);
create index gx_validation_jobs_owner on public.gx_validation_jobs(requester_id,system,created_at);
alter table public.gx_validation_jobs enable row level security;
revoke all on public.gx_validation_jobs from public,anon,authenticated;
grant all on public.gx_validation_jobs to service_role;

create function public.gx_enqueue_job(p_actor text,p_system text,p_payload jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
  if p_system not in ('ecommerce','crm') or length(p_actor)>100 then raise exception 'Invalid GX request';end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('gx:'||p_system||':'||p_actor));
  select id into v_id from public.gx_validation_jobs
    where requester_id=p_actor and system=p_system and status in ('queued','running')
    and created_at>now()-interval '3 minutes' order by created_at desc limit 1;
  if v_id is null then
    insert into public.gx_validation_jobs(requester_id,system,payload)
      values(p_actor,p_system,p_payload) returning id into v_id;
  end if;
  return v_id;
end $$;

create function public.gx_claim_job()
returns setof public.gx_validation_jobs language plpgsql security definer set search_path='' as $$
begin
  -- Source snapshots are transient. Reports are a private seven-day cache.
  delete from public.gx_validation_jobs where created_at<now()-interval '7 days';
  update public.gx_validation_jobs set status='failed',payload='{}'::jsonb,
    error_code='WORKER_LEASE_EXPIRED',completed_at=now()
    where status='running' and lease_until<now() and attempts>=3;
  return query update public.gx_validation_jobs j set status='running',
    lease_token=pg_catalog.gen_random_uuid(),lease_until=now()+interval '90 seconds',attempts=j.attempts+1
    where j.id=(select q.id from public.gx_validation_jobs q
      where (q.status='queued' or (q.status='running' and q.lease_until<now())) and q.attempts<3
      order by q.created_at for update skip locked limit 1)
    returning j.*;
end $$;

create function public.gx_complete_job(p_job uuid,p_lease uuid,p_reports jsonb,p_error text default null)
returns boolean language plpgsql security definer set search_path='' as $$
declare v_count integer;
begin
  update public.gx_validation_jobs set status=case when p_error is null then 'completed' else 'failed' end,
    reports=p_reports,payload='{}'::jsonb,error_code=p_error,completed_at=now(),lease_token=null,lease_until=null
    where id=p_job and status='running' and lease_token=p_lease and lease_until>now();
  get diagnostics v_count=row_count;
  return v_count=1;
end $$;
revoke all on function public.gx_enqueue_job(text,text,jsonb) from public,anon,authenticated;
revoke all on function public.gx_claim_job() from public,anon,authenticated;
revoke all on function public.gx_complete_job(uuid,uuid,jsonb,text) from public,anon,authenticated;
grant execute on function public.gx_enqueue_job(text,text,jsonb) to service_role;
grant execute on function public.gx_claim_job() to service_role;
grant execute on function public.gx_complete_job(uuid,uuid,jsonb,text) to service_role;
