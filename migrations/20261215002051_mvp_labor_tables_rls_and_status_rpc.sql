-- mvp labor tables rls and status rpc
-- Migration 001: MVP laboral (E2.6.2 checkpoint B — propuesta pendiente de aprobación, NO aplicada).
-- Padres antes que hijos. Sin COMMIT: Amplify ejecuta el archivo en su propia transacción.

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id           text primary key,
  display_name text,
  created_at   timestamptz not null default now(),
  constraint profiles_user_fk
    foreign key (id) references auth."user"(id) on delete cascade
);
alter table public.profiles enable row level security;
create policy "profiles_select_own" on public.profiles for select
  to authenticated using (id = (select auth.uid()));
create policy "profiles_insert_own" on public.profiles for insert
  to authenticated with check (id = (select auth.uid()));
create policy "profiles_update_own" on public.profiles for update
  to authenticated using (id = (select auth.uid()))
  with check (id = (select auth.uid()));
create policy "profiles_delete_own" on public.profiles for delete
  to authenticated using (id = (select auth.uid()));
grant select, insert, update, delete on public.profiles to authenticated;

-- ---------------------------------------------------------------- objectives
create table public.objectives (
  id          bigint generated always as identity primary key,
  owner_id    text not null default auth.uid()
              references auth."user"(id) on delete cascade,
  key         text not null,
  title       text not null,
  description text,
  sort_order  integer not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint objectives_key_owner_unique unique (owner_id, key),
  constraint objectives_owner_id_unique unique (owner_id, id),
  constraint objectives_sort_order_check check (sort_order >= 0)
);
create index objectives_owner_idx on public.objectives (owner_id);
create index objectives_owner_active_idx on public.objectives (owner_id, is_active, sort_order);
alter table public.objectives enable row level security;
create policy "objectives_select_own" on public.objectives for select
  to authenticated using (owner_id = (select auth.uid()));
create policy "objectives_insert_own" on public.objectives for insert
  to authenticated with check (owner_id = (select auth.uid()));
create policy "objectives_update_own" on public.objectives for update
  to authenticated using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
create policy "objectives_delete_own" on public.objectives for delete
  to authenticated using (owner_id = (select auth.uid()));
grant select, insert, update, delete on public.objectives to authenticated;

-- ---------------------------------------------------------------- task_categories
create table public.task_categories (
  id         bigint generated always as identity primary key,
  owner_id   text not null default auth.uid()
             references auth."user"(id) on delete cascade,
  name       text not null,
  color      text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint task_categories_owner_id_unique unique (owner_id, id)
);
create index task_categories_owner_idx on public.task_categories (owner_id);
-- unicidad insensible a mayúsculas: índice único funcional
-- (UNIQUE no admite expresiones en la definición de la tabla)
create unique index task_categories_owner_name_unique
  on public.task_categories (owner_id, lower(name));
alter table public.task_categories enable row level security;
create policy "task_categories_select_own" on public.task_categories for select
  to authenticated using (owner_id = (select auth.uid()));
create policy "task_categories_insert_own" on public.task_categories for insert
  to authenticated with check (owner_id = (select auth.uid()));
create policy "task_categories_update_own" on public.task_categories for update
  to authenticated using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
create policy "task_categories_delete_own" on public.task_categories for delete
  to authenticated using (owner_id = (select auth.uid()));
grant select, insert, update, delete on public.task_categories to authenticated;

-- ---------------------------------------------------------------- companies
create table public.companies (
  id         bigint generated always as identity primary key,
  owner_id   text not null default auth.uid()
             references auth."user"(id) on delete cascade,
  name       text not null,
  website    text,
  notes      text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint companies_owner_id_unique unique (owner_id, id)
);
create index companies_owner_idx on public.companies (owner_id);
-- unicidad insensible a mayúsculas: índice único funcional
-- (UNIQUE no admite expresiones en la definición de la tabla)
create unique index companies_owner_name_unique
  on public.companies (owner_id, lower(name));
alter table public.companies enable row level security;
create policy "companies_select_own" on public.companies for select
  to authenticated using (owner_id = (select auth.uid()));
create policy "companies_insert_own" on public.companies for insert
  to authenticated with check (owner_id = (select auth.uid()));
create policy "companies_update_own" on public.companies for update
  to authenticated using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
create policy "companies_delete_own" on public.companies for delete
  to authenticated using (owner_id = (select auth.uid()));
grant select, insert, update, delete on public.companies to authenticated;

-- ---------------------------------------------------------------- tasks
create table public.tasks (
  id          bigint generated always as identity primary key,
  owner_id    text not null default auth.uid()
              references auth."user"(id) on delete cascade,
  objective_id bigint,
  category_id  bigint,
  title       text not null,
  notes       text,
  status      text not null default 'todo',
  priority    text not null default 'med',
  due_on      date,
  completed_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint tasks_owner_id_unique unique (owner_id, id),
  constraint tasks_objective_fk
    foreign key (owner_id, objective_id)
    references public.objectives (owner_id, id) on delete restrict,
  constraint tasks_category_fk
    foreign key (owner_id, category_id)
    references public.task_categories (owner_id, id) on delete restrict,
  constraint tasks_status_check
    check (status in ('todo', 'doing', 'done', 'cancelled')),
  constraint tasks_priority_check
    check (priority in ('low', 'med', 'high')),
  constraint tasks_completed_at_check
    check (
      (status = 'done' and completed_at is not null)
      or (status <> 'done' and completed_at is null)
    )
);
create index tasks_owner_idx on public.tasks (owner_id);
create index tasks_owner_status_idx on public.tasks (owner_id, status);
create index tasks_owner_due_idx on public.tasks (owner_id, due_on);
alter table public.tasks enable row level security;
create policy "tasks_select_own" on public.tasks for select
  to authenticated using (owner_id = (select auth.uid()));
create policy "tasks_insert_own" on public.tasks for insert
  to authenticated with check (owner_id = (select auth.uid()));
create policy "tasks_update_own" on public.tasks for update
  to authenticated using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
create policy "tasks_delete_own" on public.tasks for delete
  to authenticated using (owner_id = (select auth.uid()));
grant select, insert, update, delete on public.tasks to authenticated;

-- ---------------------------------------------------------------- time_entries
create table public.time_entries (
  id           bigint generated always as identity primary key,
  owner_id     text not null default auth.uid()
               references auth."user"(id) on delete cascade,
  task_id      bigint,
  objective_id bigint,
  entry_on     date not null,
  minutes      integer not null,
  note         text,
  created_at   timestamptz not null default now(),
  constraint time_entries_task_fk
    foreign key (owner_id, task_id)
    references public.tasks (owner_id, id) on delete restrict,
  constraint time_entries_objective_fk
    foreign key (owner_id, objective_id)
    references public.objectives (owner_id, id) on delete restrict,
  constraint time_entries_minutes_check check (minutes > 0),
  constraint time_entries_parent_check
    check (task_id is not null or objective_id is not null)
);
create index time_entries_owner_idx on public.time_entries (owner_id);
create index time_entries_owner_date_idx on public.time_entries (owner_id, entry_on desc);
alter table public.time_entries enable row level security;
create policy "time_entries_select_own" on public.time_entries for select
  to authenticated using (owner_id = (select auth.uid()));
create policy "time_entries_insert_own" on public.time_entries for insert
  to authenticated with check (owner_id = (select auth.uid()));
create policy "time_entries_update_own" on public.time_entries for update
  to authenticated using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
create policy "time_entries_delete_own" on public.time_entries for delete
  to authenticated using (owner_id = (select auth.uid()));
grant select, insert, update, delete on public.time_entries to authenticated;

-- ---------------------------------------------------------------- applications
create table public.applications (
  id              bigint generated always as identity primary key,
  owner_id        text not null default auth.uid()
                  references auth."user"(id) on delete cascade,
  company_id      bigint not null,
  job_title       text not null,
  job_url         text,
  source          text,
  location        text,
  work_mode       text,
  status          text not null default 'wishlist',
  applied_on      date,
  next_action     text,
  next_action_due date,
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint applications_owner_id_unique unique (owner_id, id),
  constraint applications_company_fk
    foreign key (owner_id, company_id)
    references public.companies (owner_id, id) on delete restrict,
  constraint applications_status_check
    check (status in ('wishlist', 'applied', 'screening', 'interview',
                      'offer', 'rejected', 'withdrawn', 'accepted'))
);
create index applications_owner_idx on public.applications (owner_id);
create index applications_owner_status_idx on public.applications (owner_id, status);
create index applications_owner_next_idx on public.applications (owner_id, next_action_due);
alter table public.applications enable row level security;
create policy "applications_select_own" on public.applications for select
  to authenticated using (owner_id = (select auth.uid()));
create policy "applications_insert_own" on public.applications for insert
  to authenticated with check (owner_id = (select auth.uid()));
create policy "applications_update_own" on public.applications for update
  to authenticated using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
create policy "applications_delete_own" on public.applications for delete
  to authenticated using (owner_id = (select auth.uid()));
grant select, insert, delete on public.applications to authenticated;
grant update (company_id, job_title, job_url, source, location, work_mode,
              applied_on, next_action, next_action_due, notes, updated_at)
  on public.applications to authenticated;

-- ---------------------------------------------------------------- application_events (append-only)
create table public.application_events (
  id             bigint generated always as identity primary key,
  owner_id       text not null default auth.uid()
                 references auth."user"(id) on delete cascade,
  application_id bigint not null,
  request_id     uuid,
  event_type     text not null,
  from_status    text,
  to_status      text,
  occurred_on    timestamptz not null default now(),
  summary        text not null,
  details        text,
  created_at     timestamptz not null default now(),
  constraint application_events_application_fk
    foreign key (owner_id, application_id)
    references public.applications (owner_id, id) on delete cascade,
  constraint application_events_type_check
    check (event_type in ('status_change', 'note', 'contact',
                          'interview', 'followup', 'other'))
);
create unique index application_events_owner_request_idx
  on public.application_events (owner_id, request_id)
  where request_id is not null;
create index application_events_app_date_idx
  on public.application_events (application_id, occurred_on desc);
alter table public.application_events enable row level security;
create policy "application_events_select_own" on public.application_events for select
  to authenticated using (owner_id = (select auth.uid()));
create policy "application_events_insert_own" on public.application_events for insert
  to authenticated with check (
    owner_id = (select auth.uid()) and event_type <> 'status_change'
  );
-- Nota: los eventos 'status_change' solo los inserta change_application_status.
-- La función es SECURITY DEFINER y se ejecuta como el propietario de la tabla,
-- que no está sujeto a RLS; los INSERT directos de 'status_change' fallan
-- en este WITH CHECK sin abrir ningún permiso adicional a authenticated.
grant select, insert on public.application_events to authenticated;

-- ---------------------------------------------------------------- job_interviews
create table public.job_interviews (
  id            bigint generated always as identity primary key,
  owner_id      text not null default auth.uid()
                references auth."user"(id) on delete cascade,
  application_id bigint not null,
  scheduled_at  timestamptz not null,
  kind          text not null,
  interviewer   text,
  link_or_place text,
  result        text,
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint job_interviews_application_fk
    foreign key (owner_id, application_id)
    references public.applications (owner_id, id) on delete cascade,
  constraint job_interviews_kind_check
    check (kind in ('screening', 'tech', 'behavioral', 'final', 'other'))
);
create index job_interviews_app_sched_idx
  on public.job_interviews (application_id, scheduled_at);
alter table public.job_interviews enable row level security;
create policy "job_interviews_select_own" on public.job_interviews for select
  to authenticated using (owner_id = (select auth.uid()));
create policy "job_interviews_insert_own" on public.job_interviews for insert
  to authenticated with check (owner_id = (select auth.uid()));
create policy "job_interviews_update_own" on public.job_interviews for update
  to authenticated using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
create policy "job_interviews_delete_own" on public.job_interviews for delete
  to authenticated using (owner_id = (select auth.uid()));
grant select, insert, update, delete on public.job_interviews to authenticated;

-- ---------------------------------------------------------------- rpc: cambio de estado atómico e idempotente
create or replace function public.change_application_status(
  p_application_id bigint,
  p_to_status text,
  p_summary text,
  p_details text,
  p_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid text := (select auth.uid());
  v_app public.applications%ROWTYPE;
  v_existing public.application_events%ROWTYPE;
  v_allowed boolean := false;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if p_request_id is null or p_to_status is null or p_summary is null then
    raise exception 'request_id, to_status and summary are required'
      using errcode = '22004';
  end if;

  -- idempotencia: la key ya existe -> devolver estado actual sin modificar
  select * into v_existing from public.application_events
    where owner_id = v_uid and request_id = p_request_id;
  if found then
    if v_existing.application_id <> p_application_id then
      raise exception 'request_id already used for another application'
        using errcode = 'P0001';
    end if;
    select * into v_app from public.applications
      where id = p_application_id and owner_id = v_uid;
    return jsonb_build_object('application', row_to_json(v_app), 'deduplicated', true);
  end if;

  -- bloqueo de la fila propietaria
  select * into v_app from public.applications
    where id = p_application_id and owner_id = v_uid for update;
  if not found then
    raise exception 'application not found' using errcode = 'P0001';
  end if;

  -- revalidación tras el lock (carrera entre dos llamadas con la misma key)
  select * into v_existing from public.application_events
    where owner_id = v_uid and request_id = p_request_id;
  if found then
    if v_existing.application_id <> p_application_id then
      raise exception 'request_id already used for another application'
        using errcode = 'P0001';
    end if;
    return jsonb_build_object('application', row_to_json(v_app), 'deduplicated', true);
  end if;

  -- transiciones permitidas (incluye auto-transición; terminal: accepted)
  case v_app.status
    when 'wishlist' then
      v_allowed := p_to_status = any (array['wishlist', 'applied', 'withdrawn']);
    when 'applied' then
      v_allowed := p_to_status = any (array['applied', 'screening', 'interview', 'offer', 'rejected', 'withdrawn']);
    when 'screening' then
      v_allowed := p_to_status = any (array['screening', 'interview', 'offer', 'rejected', 'withdrawn']);
    when 'interview' then
      v_allowed := p_to_status = any (array['interview', 'offer', 'rejected', 'withdrawn']);
    when 'offer' then
      v_allowed := p_to_status = any (array['offer', 'accepted', 'rejected', 'withdrawn']);
    when 'rejected' then
      v_allowed := p_to_status = any (array['rejected', 'applied']);
    when 'withdrawn' then
      v_allowed := p_to_status = any (array['withdrawn', 'applied']);
    when 'accepted' then
      v_allowed := p_to_status = 'accepted';
  end case;
  if not v_allowed then
    raise exception 'invalid transition from % to %', v_app.status, p_to_status
      using errcode = '23514';
  end if;

  update public.applications
    set status = p_to_status, updated_at = now()
    where id = p_application_id and owner_id = v_uid;
  insert into public.application_events
    (owner_id, application_id, request_id, event_type,
     from_status, to_status, occurred_on, summary, details)
    values (v_uid, p_application_id, p_request_id, 'status_change',
            v_app.status, p_to_status, now(), p_summary, p_details);
  select * into v_app from public.applications
    where id = p_application_id and owner_id = v_uid;
  return jsonb_build_object('application', row_to_json(v_app), 'deduplicated', false);
end;
$function$;

revoke all on function public.change_application_status(bigint, text, text, text, uuid) from public;
grant execute on function public.change_application_status(bigint, text, text, text, uuid) to authenticated;
