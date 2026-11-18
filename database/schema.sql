-- Execute no SQL Editor do Supabase. Dados de demonstração, sem informações médicas reais.
create extension if not exists pgcrypto;
create table if not exists specialties (id uuid primary key default gen_random_uuid(), name text not null unique, description text);
create table if not exists doctors (id uuid primary key default gen_random_uuid(), name text not null, specialty_id uuid not null references specialties(id), active boolean not null default true);
create table if not exists doctor_schedules (id uuid primary key default gen_random_uuid(), doctor_id uuid not null references doctors(id), starts_at timestamptz not null, ends_at timestamptz not null, constraint valid_interval check (ends_at > starts_at), unique (doctor_id, starts_at));
create table if not exists patients (id uuid primary key default gen_random_uuid(), full_name text not null, email text not null unique, phone text not null, created_at timestamptz not null default now());
create table if not exists conversations (id uuid primary key, created_at timestamptz not null default now());
create table if not exists messages (id bigint generated always as identity primary key, conversation_id uuid not null references conversations(id), role text not null check (role in ('user','assistant')), content text not null, created_at timestamptz not null default now());
create table if not exists pending_actions (conversation_id uuid primary key references conversations(id), action_name text not null check (action_name in ('criar_agendamento','cancelar_agendamento')), arguments jsonb not null, created_at timestamptz not null default now());
create index if not exists messages_conversation_idx on messages(conversation_id, created_at desc);
create table if not exists appointments (id uuid primary key default gen_random_uuid(), patient_id uuid not null references patients(id), slot_id uuid not null references doctor_schedules(id), conversation_id uuid not null references conversations(id), status text not null default 'confirmed' check (status in ('confirmed','cancelled')), created_at timestamptz not null default now(), cancelled_at timestamptz);
create unique index if not exists one_active_appointment_per_slot on appointments(slot_id) where status = 'confirmed';
create index if not exists appointments_conversation_idx on appointments(conversation_id, patient_id);

create or replace view available_slots as
select s.id, s.doctor_id, d.name as doctor_name, d.specialty_id, sp.name as specialty_name, s.starts_at, s.ends_at
from doctor_schedules s join doctors d on d.id=s.doctor_id join specialties sp on sp.id=d.specialty_id
where d.active and s.starts_at > now() and not exists (select 1 from appointments a where a.slot_id=s.id and a.status='confirmed');

create or replace function book_appointment(p_patient_id uuid, p_slot_id uuid, p_conversation_id uuid)
returns jsonb language plpgsql security invoker as $$
declare slot doctor_schedules%rowtype; result appointments%rowtype;
begin
  select * into slot from doctor_schedules where id=p_slot_id and starts_at > now() for update;
  if not found then raise exception 'Horário inexistente ou passado'; end if;
  if not exists (select 1 from patients where id=p_patient_id) then raise exception 'Paciente inexistente'; end if;
  insert into appointments(patient_id,slot_id,conversation_id) values(p_patient_id,p_slot_id,p_conversation_id) returning * into result;
  return jsonb_build_object('id',result.id,'status',result.status,'starts_at',slot.starts_at,'ends_at',slot.ends_at);
exception when unique_violation then raise exception 'Horário já reservado';
end $$;

create or replace function cancel_appointment(p_appointment_id uuid, p_conversation_id uuid)
returns jsonb language plpgsql security invoker as $$
declare result appointments%rowtype;
begin
  update appointments set status='cancelled', cancelled_at=now() where id=p_appointment_id and conversation_id=p_conversation_id and status='confirmed' returning * into result;
  if not found then raise exception 'Agendamento não encontrado nesta conversa'; end if;
  return jsonb_build_object('id',result.id,'status',result.status,'cancelled_at',result.cancelled_at);
end $$;

insert into specialties(name,description) values
('Cardiologia','Saúde do coração'),('Dermatologia','Cuidados com a pele'),('Pediatria','Saúde infantil'),('Ortopedia','Ossos e articulações') on conflict(name) do nothing;
insert into doctors(name,specialty_id)
select seed.name, s.id from (values ('Dra. Ana Lima','Cardiologia'),('Dr. Bruno Costa','Dermatologia'),('Dra. Clara Mendes','Pediatria'),('Dr. Daniel Rocha','Ortopedia')) seed(name,specialty) join specialties s on s.name=seed.specialty
where not exists (select 1 from doctors d where d.name=seed.name);
insert into doctor_schedules(doctor_id,starts_at,ends_at)
select d.id, (current_date + day.n + time_slot.h) at time zone 'America/Sao_Paulo', (current_date + day.n + time_slot.h + interval '30 minutes') at time zone 'America/Sao_Paulo'
from doctors d cross join generate_series(1,21) day(n) cross join (values (time '09:00'),(time '10:00'),(time '14:00'),(time '15:00')) time_slot(h)
where extract(isodow from current_date + day.n) between 1 and 5
on conflict(doctor_id,starts_at) do nothing;

alter table patients enable row level security;
alter table appointments enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;
alter table pending_actions enable row level security;
alter table doctors enable row level security;
alter table specialties enable row level security;
alter table doctor_schedules enable row level security;
revoke all on function book_appointment(uuid,uuid,uuid) from public, anon, authenticated;
revoke all on function cancel_appointment(uuid,uuid) from public, anon, authenticated;
grant execute on function book_appointment(uuid,uuid,uuid) to service_role;
grant execute on function cancel_appointment(uuid,uuid) to service_role;
