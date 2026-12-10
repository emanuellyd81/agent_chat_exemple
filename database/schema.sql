-- Study Assistant: execute no SQL Editor do Supabase.
-- Mantém conversas e mensagens; substitui as tabelas específicas da clínica.
create extension if not exists pgcrypto;

drop view if exists available_slots cascade;
drop table if exists appointments cascade;
drop table if exists pending_actions cascade;
drop table if exists doctor_schedules cascade;
drop table if exists patients cascade;
drop table if exists doctors cascade;
drop table if exists specialties cascade;

create table if not exists conversations (
  id uuid primary key,
  created_at timestamptz not null default now()
);
create table if not exists messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references conversations(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  created_at timestamptz not null default now()
);
create index if not exists messages_conversation_idx on messages(conversation_id, created_at desc);

create table if not exists subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text,
  teacher text,
  created_at timestamptz not null default now()
);
create unique index if not exists subjects_name_unique on subjects(lower(name));

create table if not exists activities (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid references subjects(id) on delete set null,
  title text not null,
  description text,
  type text not null default 'outro' check (type in ('prova','trabalho','exercicio','leitura','outro')),
  due_date date not null,
  status text not null default 'pending' check (status in ('pending','completed')),
  created_at timestamptz not null default now()
);
create index if not exists activities_due_date_idx on activities(due_date);
create index if not exists activities_subject_idx on activities(subject_id);

alter table conversations enable row level security;
alter table messages enable row level security;
alter table subjects enable row level security;
alter table activities enable row level security;
-- O backend usa a chave service_role exclusivamente no servidor.
