create table if not exists public.player_profiles (
    player_key text primary key,
    updated_at timestamptz not null default now(),
    roblox_username text,
    discord_username text,
    discord_id text
);

-- No public policies: only the website's server (secret key) can use this table.
alter table public.player_profiles enable row level security;

grant select, insert, update, delete on public.player_profiles to service_role;
