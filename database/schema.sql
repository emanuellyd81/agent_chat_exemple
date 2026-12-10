-- Study Assistant: schema acadêmico.
-- Migração não destrutiva: mantém as tabelas e os dados da demonstração anterior.
create extension if not exists pgcrypto;

create table if not exists public.conversations (
  id uuid primary key,
  created_at timestamptz not null default now()
);
create table if not exists public.messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  created_at timestamptz not null default now()
);
create index if not exists messages_conversation_idx on public.messages(conversation_id, created_at desc);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text,
  teacher text,
  created_at timestamptz not null default now()
);
create unique index if not exists subjects_name_unique on public.subjects(lower(name));

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid references public.subjects(id) on delete set null,
  title text not null,
  description text,
  type text not null default 'outro' check (type in ('prova','trabalho','exercicio','leitura','outro')),
  due_date date not null,
  status text not null default 'pending' check (status in ('pending','completed')),
  created_at timestamptz not null default now()
);
create index if not exists activities_due_date_idx on public.activities(due_date);
create index if not exists activities_subject_idx on public.activities(subject_id);

alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.subjects enable row level security;
alter table public.activities enable row level security;

-- O backend usa a service_role somente no servidor. Não conceda acesso público.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.conversations, public.messages, public.subjects, public.activities to service_role;
