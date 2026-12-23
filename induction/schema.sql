-- Run once in the Supabase SQL Editor. Stores only email, username and per-submission
-- SHA-256, time and [accuracy, macro F1] for the public and private splits.
begin;
create table if not exists public.induction_users (
    email text primary key,
    username text not null,
    revision bigint not null default 0,
    state jsonb not null default '{"results":[]}'::jsonb
);
create unique index if not exists induction_username_ci on public.induction_users (lower(username));
create table if not exists public.induction_controls (
    id boolean primary key default true check (id),
    paused boolean not null default false,
    frozen boolean not null default false,
    revealed boolean not null default false,
    board jsonb not null default '[]'::jsonb
);
insert into public.induction_controls (id) values (true) on conflict do nothing;
alter table public.induction_users enable row level security;
alter table public.induction_controls enable row level security;
revoke all on public.induction_users, public.induction_controls from public, anon, authenticated;
grant select, insert, update on public.induction_users, public.induction_controls to service_role;

create or replace function public.induction_leaderboard(use_private boolean)
returns jsonb language sql stable security invoker set search_path = '' as $$
    with attempts as (
        select u.username, r.value->(case when use_private then 'private' else 'public' end) as metrics,
               (r.value->>'time')::bigint as submitted
        from public.induction_users u
        cross join lateral jsonb_array_elements(u.state->'results') r
    ), best as (
        select distinct on (username) username, (metrics->>0)::double precision as accuracy,
               (metrics->>1)::double precision as f1, submitted
        from attempts where metrics is not null
        order by username, accuracy desc, f1 desc, submitted
    ), ranked as (
        select username as name, row_number() over (order by accuracy desc, f1 desc, submitted, username) as rank,
               accuracy * 100 as score, f1 * 100 as f1
        from best
    )
    select coalesce(jsonb_agg(to_jsonb(ranked) order by rank), '[]'::jsonb) from ranked;
$$;
drop function if exists public.induction_counts(double precision);
create or replace function public.induction_counts()
returns jsonb language sql stable security invoker set search_path = '' as $$
    select jsonb_build_object('users', count(*)) from public.induction_users;
$$;
-- The one thing anyone may read without signing in: names and best scores.
create or replace function public.induction_public_leaderboard()
returns jsonb language sql stable security definer set search_path = '' as $$
    select jsonb_build_object('frozen', c.frozen, 'revealed', c.revealed,
        'board', case when c.frozen then c.board else public.induction_leaderboard(c.revealed) end)
    from public.induction_controls c where c.id;
$$;
revoke all on function public.induction_leaderboard(boolean), public.induction_counts(), public.induction_public_leaderboard() from public, anon, authenticated;
grant execute on function public.induction_leaderboard(boolean), public.induction_counts() to service_role;
grant execute on function public.induction_public_leaderboard() to anon, authenticated, service_role;
commit;
