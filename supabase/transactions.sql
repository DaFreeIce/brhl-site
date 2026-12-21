create table public.transactions (
    id bigint generated always as identity primary key,
    created_at timestamptz not null default now(),
    season text not null,
    date date not null,
    type text not null,
    moves jsonb not null,
    details text not null default '',
    posted_by text not null default ''
);

-- No public policies: only the website's server (secret key) can use this table.
alter table public.transactions enable row level security;
