-- 每日脑力路线：云端同步所需的表和函数
-- 在 Supabase 项目的 SQL Editor 里整段粘贴运行一次即可，可重复运行。
-- 设计：不用邮箱登录。每个人持有一串随机“同步码”，库里只存同步码的 SHA-256 摘要。
-- 网页只能通过下面两个函数读写自己的数据，不能直接访问表。

create table if not exists public.brain_days (
  owner      text        not null,               -- 同步码的 SHA-256 摘要
  k          text        not null,               -- 日期 YYYY-MM-DD，或 'settings'
  data       jsonb       not null,
  updated_at timestamptz not null default now(),
  primary key (owner, k)
);
alter table public.brain_days enable row level security;
revoke all on public.brain_days from anon, authenticated;

-- 合并同一天的两份记录：成绩按 id 去重取并集，计划和挑战保留已有的
create or replace function public.brain_merge(a jsonb, b jsonb)
returns jsonb language sql immutable set search_path = public as $$
  select b || jsonb_build_object(
    'plan', coalesce(nullif(b->'plan', 'null'::jsonb), a->'plan', 'null'::jsonb),
    'ch',   coalesce(nullif(b->'ch',   'null'::jsonb), a->'ch',   'null'::jsonb),
    'wp',   coalesce(nullif(b->'wp',   'null'::jsonb), a->'wp',   'null'::jsonb),
    'r', coalesce((
      select jsonb_agg(x order by (x->>'t')::bigint)
      from (
        select distinct on (x->>'id') x
        from (
          select x from jsonb_array_elements(coalesce(b->'r', '[]'::jsonb)) x
          union all
          select x from jsonb_array_elements(coalesce(a->'r', '[]'::jsonb)) x
        ) s
        order by x->>'id', (x ? 'ai') desc
      ) d
    ), '[]'::jsonb),
    'w', coalesce((
      select jsonb_agg(x order by (x->>'t')::bigint)
      from (
        select distinct on (x->>'id') x
        from (
          select x from jsonb_array_elements(coalesce(b->'w', '[]'::jsonb)) x
          union all
          select x from jsonb_array_elements(coalesce(a->'w', '[]'::jsonb)) x
        ) s
        order by x->>'id', (x ? 'fu') desc
      ) d
    ), '[]'::jsonb)
  )
$$;

create or replace function public.brain_pull(p_code text)
returns table (k text, data jsonb, updated_at timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  if p_code is null or length(p_code) < 24 then
    raise exception 'bad code';
  end if;
  return query
    select d.k, d.data, d.updated_at
    from public.brain_days d
    where d.owner = encode(sha256(convert_to(p_code, 'UTF8')), 'hex');
end $$;

create or replace function public.brain_push(p_code text, p_k text, p_data jsonb)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_code is null or length(p_code) < 24
     or p_k !~ '^([0-9]{4}-[0-9]{2}-[0-9]{2}|settings)$'
     or octet_length(p_data::text) > 300000 then
    raise exception 'bad input';
  end if;
  insert into public.brain_days as d (owner, k, data, updated_at)
  values (encode(sha256(convert_to(p_code, 'UTF8')), 'hex'), p_k, p_data, now())
  on conflict (owner, k) do update
    set data = public.brain_merge(d.data, excluded.data), updated_at = now();
end $$;

revoke all on function public.brain_merge(jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.brain_pull(text) from public;
revoke all on function public.brain_push(text, text, jsonb) from public;
grant execute on function public.brain_pull(text) to anon, authenticated;
grant execute on function public.brain_push(text, text, jsonb) to anon, authenticated;
