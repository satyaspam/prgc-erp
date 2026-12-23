-- PRGC ERP: tables, access rules and starting content.
-- Safe to read top to bottom; run once in the Supabase SQL editor.
begin;

create schema if not exists private;

-- ---------------------------------------------------------------- tables
create table public.profiles (
  id uuid primary key references auth.users (id),
  code text not null unique,
  name text not null,
  email text not null unique,
  role text not null check (role in ('principal', 'trainer', 'student')),
  title text not null default '',
  department text not null default '',
  program text,
  semester int check (semester between 1 and 10),
  phone text,
  mentor_id uuid references public.profiles (id) on delete set null,
  active boolean not null default true,
  must_change_password boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.subjects (
  id text primary key default gen_random_uuid()::text,
  code text not null unique,
  title text not null,
  department text not null,
  program text not null,
  semester int not null check (semester between 1 and 10),
  credits int not null check (credits between 0 and 20),
  trainer_id uuid references public.profiles (id) on delete set null,
  trainer_name text not null default 'To be assigned',
  schedule text not null default '',
  room text not null default ''
);

create table public.timetable (
  id text primary key default gen_random_uuid()::text,
  day text not null check (day in ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday')),
  period text not null,
  subject_id text not null references public.subjects (id) on delete cascade,
  room text not null default '',
  batch text not null default '',
  sort_order int not null default 0
);

create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  subject_id text not null references public.subjects (id),
  student_id uuid not null references public.profiles (id),
  status text not null check (status in ('present', 'absent', 'late')),
  marked_by uuid references public.profiles (id),
  unique (subject_id, date, student_id)
);
create index attendance_student_idx on public.attendance (student_id);

create table public.marks (
  id uuid primary key default gen_random_uuid(),
  subject_id text not null references public.subjects (id),
  student_id uuid not null references public.profiles (id),
  mid1 numeric not null default 0 check (mid1 between 0 and 20),
  mid2 numeric not null default 0 check (mid2 between 0 and 20),
  assignment numeric not null default 0 check (assignment between 0 and 10),
  practical numeric not null default 0 check (practical between 0 and 50),
  external_est numeric not null default 0 check (external_est between 0 and 50),
  updated_by uuid references public.profiles (id),
  updated_at date not null default current_date,
  unique (subject_id, student_id)
);
create index marks_student_idx on public.marks (student_id);

create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  subject_id text not null references public.subjects (id),
  title text not null check (length(title) between 1 and 200),
  description text not null check (length(description) <= 4000),
  due_date date not null,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.assignment_submissions (
  assignment_id uuid not null references public.assignments (id) on delete cascade,
  student_id uuid not null references public.profiles (id),
  submitted_at timestamptz not null default now(),
  primary key (assignment_id, student_id)
);

create table public.jkc_sessions (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 200),
  track text not null,
  trainer_id uuid references public.profiles (id),
  trainer_name text not null default '',
  date date not null,
  time text not null,
  venue text not null,
  capacity int not null check (capacity between 1 and 1000),
  registered_count int not null default 0,
  completed boolean not null default false
);

create table public.jkc_registrations (
  session_id uuid not null references public.jkc_sessions (id) on delete cascade,
  student_id uuid not null references public.profiles (id),
  primary key (session_id, student_id)
);

create table public.notices (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 300),
  category text not null,
  content text not null check (length(content) <= 8000),
  audience text not null check (audience in ('all', 'students', 'trainers', 'public')),
  author_name text not null default '',
  author_role text not null default 'principal',
  date date not null default current_date,
  pinned boolean not null default false
);

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('Leave Application','Bonafide Certificate','Study Certificate','Event Proposal','Fee Concession')),
  applicant_id uuid not null default auth.uid() references public.profiles (id),
  applicant_name text not null default '',
  applicant_role text not null default 'student',
  department text not null default '',
  subject text not null check (length(subject) between 1 and 300),
  reason text not null check (length(reason) <= 4000),
  from_date date not null,
  to_date date,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  remarks text,
  reviewed_by text,
  created_at timestamptz not null default now()
);
create index requests_applicant_idx on public.requests (applicant_id);

create sequence private.receipt_seq start 1001;

create table public.fees (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id),
  semester int not null check (semester between 1 and 10),
  category text not null check (length(category) between 1 and 200),
  amount numeric not null check (amount > 0),
  paid_amount numeric not null default 0 check (paid_amount >= 0),
  due_date date not null,
  status text not null default 'pending' check (status in ('paid', 'pending', 'partial')),
  receipt_id text unique,
  paid_on date,
  check (paid_amount <= amount)
);
create index fees_student_idx on public.fees (student_id);

-- ---------------------------------------------------------------- helpers
-- Role of the signed-in person, or null if they have no active ERP profile.
create function private.my_role() returns text
language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = auth.uid() and active
$$;

create function private.teaches(subject text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.subjects s
    where s.id = subject and s.trainer_id = auth.uid()
  )
$$;

create function private.owns_assignment(assignment uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.assignments a
    join public.subjects s on s.id = a.subject_id
    where a.id = assignment and s.trainer_id = auth.uid()
  )
$$;

-- ---------------------------------------------------------------- triggers
create function private.fill_subject() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.trainer_id is null then
    new.trainer_name := 'To be assigned';
  else
    select name into new.trainer_name from public.profiles
      where id = new.trainer_id and role = 'trainer' and active;
    if not found then raise exception 'That person is not an active trainer'; end if;
  end if;
  return new;
end $$;
create trigger fill_subject before insert or update on public.subjects
  for each row execute function private.fill_subject();

create function private.stamp_attendance() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null then new.marked_by := auth.uid(); end if;
  if new.date > (now() at time zone 'Asia/Kolkata')::date then
    raise exception 'Attendance cannot be marked for a future date';
  end if;
  return new;
end $$;
create trigger stamp_attendance before insert or update on public.attendance
  for each row execute function private.stamp_attendance();

create function private.stamp_marks() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null then new.updated_by := auth.uid(); end if;
  new.updated_at := (now() at time zone 'Asia/Kolkata')::date;
  return new;
end $$;
create trigger stamp_marks before insert or update on public.marks
  for each row execute function private.stamp_marks();

create function private.stamp_assignment() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null then new.created_by := auth.uid(); end if;
  return new;
end $$;
create trigger stamp_assignment before insert on public.assignments
  for each row execute function private.stamp_assignment();

create function private.stamp_session() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null then
    new.trainer_id := auth.uid();
    new.registered_count := 0;
    select name into new.trainer_name from public.profiles where id = auth.uid();
  end if;
  return new;
end $$;
create trigger stamp_session before insert on public.jkc_sessions
  for each row execute function private.stamp_session();

create function private.stamp_notice() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null then
    select name, role into new.author_name, new.author_role
      from public.profiles where id = auth.uid();
    new.date := (now() at time zone 'Asia/Kolkata')::date;
  end if;
  return new;
end $$;
create trigger stamp_notice before insert on public.notices
  for each row execute function private.stamp_notice();

-- Applicants cannot choose their own name, status or remarks.
create function private.stamp_request() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null then
    if tg_op = 'INSERT' then
      select id, name, role, department
        into new.applicant_id, new.applicant_name, new.applicant_role, new.department
        from public.profiles where id = auth.uid();
      new.status := 'pending';
      new.remarks := null;
      new.reviewed_by := null;
    else
      select name into new.reviewed_by from public.profiles where id = auth.uid();
    end if;
  end if;
  return new;
end $$;
create trigger stamp_request before insert or update on public.requests
  for each row execute function private.stamp_request();

-- Status, receipt number and payment date always follow the amount paid.
create function private.settle_fee() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.paid_amount >= new.amount then
    new.status := 'paid';
    if tg_op = 'UPDATE' and old.receipt_id is not null then
      new.receipt_id := old.receipt_id;
      new.paid_on := old.paid_on;
    else
      new.paid_on := (now() at time zone 'Asia/Kolkata')::date;
      new.receipt_id := 'PRGC-' || to_char(new.paid_on, 'YYYY') || '-' || nextval('private.receipt_seq');
    end if;
  else
    new.status := case when new.paid_amount > 0 then 'partial' else 'pending' end;
    new.receipt_id := null;
    new.paid_on := null;
  end if;
  return new;
end $$;
create trigger settle_fee before insert or update on public.fees
  for each row execute function private.settle_fee();

-- Keeps the public seat count right and refuses bookings over capacity.
create function private.count_registration() returns trigger
language plpgsql security definer set search_path = '' as $$
declare s public.jkc_sessions;
begin
  if tg_op = 'DELETE' then
    update public.jkc_sessions set registered_count = greatest(registered_count - 1, 0)
      where id = old.session_id;
    return old;
  end if;
  select * into s from public.jkc_sessions where id = new.session_id for update;
  if s.completed then raise exception 'This session is already completed'; end if;
  if s.registered_count >= s.capacity then raise exception 'This session is full'; end if;
  update public.jkc_sessions set registered_count = registered_count + 1 where id = new.session_id;
  return new;
end $$;
create trigger count_registration before insert or delete on public.jkc_registrations
  for each row execute function private.count_registration();

-- Called by the app after someone replaces their temporary password.
create function public.complete_password_change() returns void
language sql security definer set search_path = '' as $$
  update public.profiles set must_change_password = false where id = auth.uid()
$$;

-- ---------------------------------------------------------------- privileges
revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema private from public;
revoke all on function public.complete_password_change() from public, anon;
grant usage on schema public to anon, authenticated, service_role;
grant usage on schema private to authenticated;
grant execute on function private.my_role(), private.teaches(text), private.owns_assignment(uuid) to authenticated;
grant execute on function public.complete_password_change() to authenticated;
grant all on all tables in schema public to service_role;

grant select on public.notices to anon;
grant select on all tables in schema public to authenticated;
grant insert, update, delete on public.subjects, public.timetable to authenticated;
grant insert, update on public.attendance, public.marks to authenticated;
grant insert, update, delete on public.assignments to authenticated;
grant insert, delete on public.assignment_submissions, public.jkc_registrations to authenticated;
grant insert, delete on public.jkc_sessions to authenticated;
grant update (completed) on public.jkc_sessions to authenticated;
grant insert, delete on public.notices to authenticated;
grant insert, update (status, remarks) on public.requests to authenticated;
grant insert (student_id, semester, category, amount, due_date), update (paid_amount), delete on public.fees to authenticated;

-- ---------------------------------------------------------------- access rules
alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.timetable enable row level security;
alter table public.attendance enable row level security;
alter table public.marks enable row level security;
alter table public.assignments enable row level security;
alter table public.assignment_submissions enable row level security;
alter table public.jkc_sessions enable row level security;
alter table public.jkc_registrations enable row level security;
alter table public.notices enable row level security;
alter table public.requests enable row level security;
alter table public.fees enable row level security;

-- Accounts are only created or changed by the server function in api/users.ts.
create policy "read own, principal all, trainers students" on public.profiles for select to authenticated
  using (id = (select auth.uid())
    or (select private.my_role()) = 'principal'
    or ((select private.my_role()) = 'trainer' and role = 'student'));

create policy "members read" on public.subjects for select to authenticated using ((select private.my_role()) is not null);
create policy "principal writes" on public.subjects for all to authenticated
  using ((select private.my_role()) = 'principal') with check ((select private.my_role()) = 'principal');

create policy "members read" on public.timetable for select to authenticated using ((select private.my_role()) is not null);
create policy "principal writes" on public.timetable for all to authenticated
  using ((select private.my_role()) = 'principal') with check ((select private.my_role()) = 'principal');

create policy "read" on public.attendance for select to authenticated
  using ((select private.my_role()) = 'principal'
    or ((select private.my_role()) = 'student' and student_id = (select auth.uid()))
    or ((select private.my_role()) = 'trainer' and private.teaches(subject_id)));
create policy "trainer adds" on public.attendance for insert to authenticated
  with check ((select private.my_role()) = 'trainer' and private.teaches(subject_id));
create policy "trainer edits" on public.attendance for update to authenticated
  using ((select private.my_role()) = 'trainer' and private.teaches(subject_id))
  with check ((select private.my_role()) = 'trainer' and private.teaches(subject_id));

create policy "read" on public.marks for select to authenticated
  using ((select private.my_role()) = 'principal'
    or ((select private.my_role()) = 'student' and student_id = (select auth.uid()))
    or ((select private.my_role()) = 'trainer' and private.teaches(subject_id)));
create policy "trainer adds" on public.marks for insert to authenticated
  with check ((select private.my_role()) = 'trainer' and private.teaches(subject_id));
create policy "trainer edits" on public.marks for update to authenticated
  using ((select private.my_role()) = 'trainer' and private.teaches(subject_id))
  with check ((select private.my_role()) = 'trainer' and private.teaches(subject_id));

create policy "members read" on public.assignments for select to authenticated using ((select private.my_role()) is not null);
create policy "trainer writes own subjects" on public.assignments for all to authenticated
  using ((select private.my_role()) = 'trainer' and private.teaches(subject_id))
  with check ((select private.my_role()) = 'trainer' and private.teaches(subject_id));

create policy "read" on public.assignment_submissions for select to authenticated
  using ((select private.my_role()) = 'principal'
    or ((select private.my_role()) = 'student' and student_id = (select auth.uid()))
    or ((select private.my_role()) = 'trainer' and private.owns_assignment(assignment_id)));
create policy "student submits own" on public.assignment_submissions for insert to authenticated
  with check ((select private.my_role()) = 'student' and student_id = (select auth.uid()));
create policy "student withdraws own" on public.assignment_submissions for delete to authenticated
  using ((select private.my_role()) = 'student' and student_id = (select auth.uid()));

create policy "members read" on public.jkc_sessions for select to authenticated using ((select private.my_role()) is not null);
create policy "trainer adds" on public.jkc_sessions for insert to authenticated
  with check ((select private.my_role()) = 'trainer' and trainer_id = (select auth.uid()));
create policy "trainer edits own" on public.jkc_sessions for update to authenticated
  using ((select private.my_role()) = 'trainer' and trainer_id = (select auth.uid()))
  with check ((select private.my_role()) = 'trainer' and trainer_id = (select auth.uid()));
create policy "trainer deletes own" on public.jkc_sessions for delete to authenticated
  using ((select private.my_role()) = 'trainer' and trainer_id = (select auth.uid()));

create policy "read" on public.jkc_registrations for select to authenticated
  using ((select private.my_role()) in ('principal', 'trainer')
    or ((select private.my_role()) = 'student' and student_id = (select auth.uid())));
create policy "student registers self" on public.jkc_registrations for insert to authenticated
  with check ((select private.my_role()) = 'student' and student_id = (select auth.uid()));
create policy "student cancels self" on public.jkc_registrations for delete to authenticated
  using ((select private.my_role()) = 'student' and student_id = (select auth.uid()));

create policy "public notices" on public.notices for select to anon using (audience in ('all', 'public'));
create policy "member notices" on public.notices for select to authenticated
  using (audience in ('all', 'public')
    or (select private.my_role()) = 'principal'
    or (audience = 'students' and (select private.my_role()) = 'student')
    or (audience = 'trainers' and (select private.my_role()) = 'trainer'));
create policy "principal publishes" on public.notices for insert to authenticated
  with check ((select private.my_role()) = 'principal');
create policy "principal deletes" on public.notices for delete to authenticated
  using ((select private.my_role()) = 'principal');

create policy "read own or principal" on public.requests for select to authenticated
  using ((select private.my_role()) = 'principal'
    or ((select private.my_role()) is not null and applicant_id = (select auth.uid())));
create policy "apply as self" on public.requests for insert to authenticated
  with check ((select private.my_role()) in ('student', 'trainer') and applicant_id = (select auth.uid()));
create policy "principal reviews" on public.requests for update to authenticated
  using ((select private.my_role()) = 'principal') with check ((select private.my_role()) = 'principal');

create policy "read own or principal" on public.fees for select to authenticated
  using ((select private.my_role()) = 'principal'
    or ((select private.my_role()) = 'student' and student_id = (select auth.uid())));
create policy "principal adds" on public.fees for insert to authenticated
  with check ((select private.my_role()) = 'principal');
create policy "principal records payment" on public.fees for update to authenticated
  using ((select private.my_role()) = 'principal') with check ((select private.my_role()) = 'principal');
create policy "principal removes unpaid" on public.fees for delete to authenticated
  using ((select private.my_role()) = 'principal' and paid_amount = 0);

-- ---------------------------------------------------------------- starting content
insert into public.subjects (id, code, title, department, program, semester, credits, schedule, room) values
  ('sub-dbms','CS401','Database Management Systems','Computer Science & Data Science','B.Sc. Computer Science',4,4,'Mon, Wed, Fri · 09:30 AM','Science Block · Lab 2'),
  ('sub-oop','CS402','Object Oriented Programming with Java','Computer Science & Data Science','B.Sc. Computer Science',4,4,'Tue, Thu, Sat · 10:30 AM','Science Block · CS-104'),
  ('sub-web','CS403','Modern Web Technologies','Computer Science & Data Science','B.Sc. Computer Science',4,3,'Mon, Thu · 02:00 PM','JKC Digital Lab'),
  ('sub-stats','DS404','Analytical Methods & Probability','Commerce & Management','B.Sc. Computer Science',4,3,'Tue, Fri · 11:30 AM','Main Heritage Block · R-12'),
  ('sub-jkc','SK405','JKC Communication & Aptitude','Vocational & JKC Skill Centre','B.Sc. Computer Science',4,2,'Wed, Sat · 02:00 PM','JKC Seminar Hall');

insert into public.timetable (sort_order, day, period, subject_id, room, batch) values
  (1,'Monday','09:30 – 10:30','sub-dbms','Lab 2','B.Sc CS IV'),
  (2,'Monday','11:30 – 12:30','sub-stats','R-12','B.Sc CS IV'),
  (3,'Monday','02:00 – 03:30','sub-web','JKC Lab','B.Sc CS IV'),
  (4,'Tuesday','10:30 – 11:30','sub-oop','CS-104','B.Sc CS IV'),
  (5,'Tuesday','11:30 – 12:30','sub-stats','R-12','B.Sc CS IV'),
  (6,'Wednesday','09:30 – 10:30','sub-dbms','Lab 2','B.Sc CS IV'),
  (7,'Wednesday','02:00 – 04:00','sub-jkc','JKC Hall','B.Sc CS IV'),
  (8,'Thursday','10:30 – 11:30','sub-oop','CS-104','B.Sc CS IV'),
  (9,'Thursday','02:00 – 03:30','sub-web','JKC Lab','B.Sc CS IV'),
  (10,'Friday','09:30 – 10:30','sub-dbms','Lab 2','B.Sc CS IV'),
  (11,'Friday','11:30 – 12:30','sub-stats','R-12','B.Sc CS IV'),
  (12,'Saturday','10:30 – 11:30','sub-oop','CS-104','B.Sc CS IV'),
  (13,'Saturday','02:00 – 03:30','sub-jkc','JKC Hall','B.Sc CS IV');

insert into public.notices (title, category, content, audience, author_name, author_role, date, pinned) values
  ('Autonomous Semester IV End-Exam Fee Notification (2026–27)', 'Examination', 'All UG Semester II, IV, and VI regular and supplementary candidates are informed to complete autonomous examination fee payment through the student portal before 10 January 2027 without late fee.', 'all', 'Dr. K. Anjaneyulu', 'principal', '2026-12-20', true),
  ('JKC Campus Recruitment Drive — TCS & Infosys BPM Readiness', 'Placements', 'Final-year and pre-final-year students registered with the Jawahar Knowledge Centre are invited to attend the mandatory technical and mock interview bootcamps starting 26 December 2026.', 'all', 'Dr. S. Padmavathi', 'trainer', '2026-12-19', true),
  ('IQAC 4th Cycle NAAC Post-Accreditation Quality Review Meeting', 'NAAC / IQAC', 'All Heads of Departments, NIRF coordinators, and JKC mentors are requested to submit updated academic outcome metrics and CO–PO attainment sheets in the Conference Hall by 30 December 2026.', 'trainers', 'Dr. K. Anjaneyulu', 'principal', '2026-12-17', false),
  ('NSS Winter Special Camp & Green Campus Drive Registration', 'Events', 'Students enrolled in NSS Units I–IV and NCC Sub-Units may register for the 7-day community outreach, digital literacy, and coastal mangrove conservation camp scheduled in January 2027.', 'all', 'Dr. K. Anjaneyulu', 'principal', '2026-12-14', false),
  ('OAMDC Spot Admission & AP PGCET Document Verification Desk', 'Academic', 'Newly allotted UG and PG candidates may report to the Administrative Wing with original transfer certificates, intermediate/degree memoranda, and income verification between 10:00 AM and 04:00 PM.', 'public', 'Dr. K. Anjaneyulu', 'principal', '2026-12-10', false);

commit;
