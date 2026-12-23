# PRGC ERP

College website and ERP for Pithapur Rajah's Government College (Autonomous), Kakinada, with separate workspaces for the principal, trainers and students.

- **Site:** React + Vite, hosted on Vercel. Pushing to `main` deploys it.
- **Data and logins:** Supabase. Access rules live in the database, so each person can only read and change what their role allows.
- **Accounts:** created by the principal inside the app. `api/users.ts` runs on the server and is the only code that uses the Supabase secret key.

## Who can do what

| Role | Can do |
| --- | --- |
| Principal | Create, reset and remove accounts, assign courses, bill fees and record payments, review requests, publish circulars |
| Trainer | Attendance, marks and assignments for their assigned courses only, and their own JKC sessions |
| Student | See their own records, submit assignments, register for JKC sessions, send requests |
| Visitor | See the public website and public notices |

## Work on it locally

```
npm install
npm run dev:local   # whole app with a throwaway local database, http://127.0.0.1:3100
npm test            # access-rule tests
npm run lint        # type-check
```

The local test login is in `tests/local-supabase.mjs`. It does not exist in the real system.

## Set up a new database

1. Run `supabase/migrations/20261223000000_erp_schema.sql` in the Supabase SQL editor.
2. In Supabase, open **Authentication → Users → Add user** and create the principal's login.
3. Give that login the principal role in the SQL editor:

```sql
insert into public.profiles (id, code, name, email, role, title, department, must_change_password)
select id, 'PRGC-ADM-001', 'Principal name', email, 'principal', 'Principal', 'Administration', false
from auth.users where email = 'principal@example.com';
```

The Supabase link in Vercel supplies all the settings the site needs. Never put the secret key in a variable starting with `NEXT_PUBLIC_` or `VITE_`, because those are sent to every visitor.
