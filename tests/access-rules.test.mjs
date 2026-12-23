import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';
import { createDb, runAs } from './db.mjs';

let db;
const id = {};
const as = (who, sql, params) => runAs(db, 'authenticated', id[who], sql, params);
const anon = (sql) => runAs(db, 'anon', null, sql);
const count = async (promise) => (await promise).rows.length;
const denied = (promise) => assert.rejects(promise, /permission denied|row-level security/);
// Row rules hide other people's rows, so a blocked update simply changes nothing.
const untouched = async (promise) => assert.equal((await promise).affectedRows, 0);

before(async () => {
  db = await createDb();
  const people = [
    ['principal', 'principal'], ['trainerA', 'trainer'], ['trainerB', 'trainer'],
    ['studentA', 'student'], ['studentB', 'student'], ['removed', 'trainer'], ['stranger', null],
  ];
  for (const [who, role] of people) {
    id[who] = (await db.query(`insert into auth.users (email) values ($1) returning id`, [`${who}@test`])).rows[0].id;
    if (role) {
      await db.query(
        `insert into profiles (id, code, name, email, role, program, semester, active)
         values ($1, $2, $2, $3, $4, 'B.Sc. Computer Science', 4, $5)`,
        [id[who], who, `${who}@test`, role, who !== 'removed']);
    }
  }
  await as('principal', `update subjects set trainer_id = $1 where id = 'sub-dbms'`, [id.trainerA]);
  await as('principal', `update subjects set trainer_id = $1 where id = 'sub-oop'`, [id.trainerB]);
  for (const s of ['studentA', 'studentB']) {
    await as('trainerA', `insert into attendance (subject_id, date, student_id, status) values ('sub-dbms', '2026-12-01', $1, 'present')`, [id[s]]);
    await as('trainerA', `insert into marks (subject_id, student_id, mid1) values ('sub-dbms', $1, 15)`, [id[s]]);
    await as('principal', `insert into fees (student_id, semester, category, amount, due_date) values ($1, 4, 'Exam', 1000, '2027-01-10')`, [id[s]]);
    await as(s, `insert into requests (type, subject, reason, from_date) values ('Leave Application', 'x', 'y', '2026-12-24')`);
  }
});

const TABLES = ['profiles', 'subjects', 'timetable', 'attendance', 'marks', 'assignments', 'assignment_submissions',
  'jkc_sessions', 'jkc_registrations', 'requests', 'fees'];

describe('visitors and people without an active account', () => {
  it('visitors only read public notices', async () => {
    const { rows } = await anon('select audience from notices');
    assert.ok(rows.length > 0 && rows.every((r) => ['all', 'public'].includes(r.audience)));
    for (const t of TABLES) await denied(anon(`select * from ${t}`));
    await denied(anon(`insert into notices (title, category, content, audience) values ('x','x','x','all')`));
  });
  it('a self-registered login sees and changes nothing', async () => {
    for (const t of TABLES) assert.equal(await count(as('stranger', `select * from ${t}`)), 0, t);
    await denied(as('stranger', `insert into profiles (id, code, name, email, role) values ($1,'z','z','z','principal')`, [id.stranger]));
    await denied(as('stranger', `insert into notices (title, category, content, audience) values ('x','x','x','all')`));
  });
  it('a removed trainer loses access immediately', async () => {
    for (const t of TABLES.slice(1)) assert.equal(await count(as('removed', `select * from ${t}`)), 0, t);
  });
});

describe('students', () => {
  it('see only their own records', async () => {
    for (const [table, column] of [['profiles', 'id'], ['attendance', 'student_id'], ['marks', 'student_id'], ['fees', 'student_id'], ['requests', 'applicant_id']]) {
      const { rows } = await as('studentA', `select ${column} as owner from ${table}`);
      assert.ok(rows.length > 0 && rows.every((r) => r.owner === id.studentA), table);
    }
  });
  it('cannot change marks, attendance, fees or their role', async () => {
    await untouched(as('studentA', `update marks set mid1 = 20`));
    await untouched(as('studentA', `update attendance set status = 'present'`));
    await untouched(as('studentA', `update fees set paid_amount = amount`));
    await denied(as('studentA', `update profiles set role = 'principal'`));
    await denied(as('studentA', `insert into marks (subject_id, student_id, mid1) values ('sub-oop', $1, 20)`, [id.studentA]));
  });
  it('cannot approve, forge or impersonate requests', async () => {
    await untouched(as('studentA', `update requests set status = 'approved'`));
    await denied(as('studentA', `delete from requests`));
    const { rows } = await as('studentA',
      `insert into requests (type, subject, reason, from_date, applicant_id, applicant_name, status, remarks)
       values ('Fee Concession','s','r','2026-12-24',$1,'Someone else','approved','ok') returning *`, [id.studentB]);
    assert.deepEqual([rows[0].applicant_id, rows[0].applicant_name, rows[0].status, rows[0].remarks], [id.studentA, 'studentA', 'pending', null]);
  });
  it('do not see staff notices', async () => {
    assert.equal(await count(as('studentA', `select * from notices where audience = 'trainers'`)), 0);
  });
});

describe('trainers', () => {
  it('see records only for their own courses, and no fees or other people’s requests', async () => {
    assert.equal(await count(as('trainerA', 'select * from marks')), 2);
    assert.equal(await count(as('trainerB', 'select * from marks')), 0);
    assert.equal(await count(as('trainerB', 'select * from attendance')), 0);
    assert.equal(await count(as('trainerA', 'select * from fees')), 0);
    assert.equal(await count(as('trainerA', 'select * from requests')), 0);
  });
  it('cannot write to another trainer’s course', async () => {
    await untouched(as('trainerB', `update marks set mid1 = 1`));
    await denied(as('trainerB', `insert into marks (subject_id, student_id, mid1) values ('sub-dbms', $1, 1)`, [id.studentA]));
    await denied(as('trainerB', `insert into attendance (subject_id, date, student_id, status) values ('sub-dbms','2026-12-02',$1,'absent')`, [id.studentA]));
    await denied(as('trainerB', `insert into assignments (subject_id, title, description, due_date) values ('sub-dbms','a','b','2027-01-01')`));
    await untouched(as('trainerB', `update subjects set trainer_id = $1`, [id.trainerB]));
    await denied(as('trainerB', `insert into notices (title, category, content, audience) values ('x','x','x','all')`));
  });
  it('cannot enter impossible marks or future attendance', async () => {
    await assert.rejects(as('trainerA', `update marks set mid1 = 21`), /check constraint/);
    await assert.rejects(as('trainerA', `insert into attendance (subject_id, date, student_id, status) values ('sub-dbms','2999-01-01',$1,'present')`, [id.studentA]), /future date/);
  });
  it('are recorded as the author even if they claim otherwise', async () => {
    const { rows } = await as('trainerA', `insert into attendance (subject_id, date, student_id, status, marked_by) values ('sub-dbms','2026-12-03',$1,'late',$2) returning marked_by`, [id.studentA, id.trainerB]);
    assert.equal(rows[0].marked_by, id.trainerA);
  });
});

describe('the principal', () => {
  it('sees everything and reviews requests', async () => {
    assert.equal(await count(as('principal', 'select * from fees')), 2);
    const { rows } = await as('principal', `update requests set status = 'approved' where applicant_id = $1 and type = 'Leave Application' returning reviewed_by`, [id.studentB]);
    assert.equal(rows[0].reviewed_by, 'principal');
    await denied(as('principal', `update requests set reason = 'edited'`));
  });
  it('gets one receipt per fully paid fee and cannot delete paid fees', async () => {
    const pay = (n) => as('principal', `update fees set paid_amount = $1 where student_id = $2 returning *`, [n, id.studentB]);
    const part = (await pay(400)).rows[0];
    assert.deepEqual([part.status, part.receipt_id], ['partial', null]);
    const full = (await pay(1000)).rows[0];
    assert.equal(full.status, 'paid');
    assert.match(full.receipt_id, /^PRGC-\d{4}-\d+$/);
    assert.equal((await pay(1000)).rows[0].receipt_id, full.receipt_id);
    await assert.rejects(pay(1001), /check constraint/);
    await untouched(as('principal', `delete from fees where student_id = $1`, [id.studentB]));
  });
});

describe('JKC seats', () => {
  it('count correctly and stop at capacity', async () => {
    const { rows: [s] } = await as('trainerA', `insert into jkc_sessions (title, track, date, time, venue, capacity) values ('t','x','2027-01-05','2 PM','Lab',1) returning *`);
    assert.equal(s.trainer_id, id.trainerA);
    const book = (who, whose = who) => as(who, `insert into jkc_registrations values ($1, $2)`, [s.id, id[whose]]);
    await denied(book('studentA', 'studentB'));
    await book('studentA');
    await assert.rejects(book('studentB'), /full/);
    const seats = async () => (await as('studentB', `select registered_count from jkc_sessions where id = $1`, [s.id])).rows[0].registered_count;
    assert.equal(await seats(), 1);
    await as('studentA', `delete from jkc_registrations where session_id = $1`, [s.id]);
    assert.equal(await seats(), 0);
  });
});
