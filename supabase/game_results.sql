create table if not exists public.game_results (
    game_id text primary key,
    created_at timestamptz not null default now(),
    season text not null,
    home_score integer not null,
    away_score integer not null,
    ending text not null,
    lines jsonb not null default '[]',
    details jsonb not null default '{}',
    submitted_by text not null default ''
);

-- No public policies: only the website's server (secret key) can use this table.
alter table public.game_results enable row level security;

grant select, insert, update, delete on public.game_results to service_role;
