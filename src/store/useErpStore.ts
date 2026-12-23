import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import {
  ApprovalRequest,
  AssignmentItem,
  AttendanceRecord,
  AttendanceStatus,
  ErpState,
  JkcSession,
  MarkEntry,
  NewAccount,
  NewFee,
  NoticeItem,
  RequestStatus,
  UserAccount,
} from '../types/erp';

const EMPTY: ErpState = {
  users: [], subjects: [], attendance: [], marks: [], assignments: [],
  jkcSessions: [], notices: [], requests: [], fees: [], timetable: [],
};

const NOT_CONFIGURED = 'The portal is not connected to its database yet.';

// Database rows arrive as snake_case JSON.
type Row = Record<string, any>;

// Supabase returns at most 1000 rows per call, so read in pages.
async function readAll(table: string, order: string[], ascending = true): Promise<Row[]> {
  const size = 1000;
  const rows: Row[] = [];
  for (let from = 0; ; from += size) {
    let query = supabase!.from(table).select('*');
    for (const column of order) query = query.order(column, { ascending });
    const { data, error } = await query.range(from, from + size - 1);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < size) return rows;
  }
}

const day = (value: string) => value.slice(0, 10);
const opt = <T,>(value: T | null): T | undefined => value ?? undefined;

const toUser = (r: Row): UserAccount => ({
  id: r.id, code: r.code, name: r.name, email: r.email, role: r.role, title: r.title,
  department: r.department, program: opt(r.program), semester: opt(r.semester),
  phone: opt(r.phone), mentorId: opt(r.mentor_id), mustChangePassword: r.must_change_password,
});

const toNotice = (r: Row): NoticeItem => ({
  id: r.id, title: r.title, category: r.category, content: r.content, audience: r.audience,
  authorName: r.author_name, authorRole: r.author_role, date: r.date, pinned: r.pinned,
});

async function readNotices(): Promise<NoticeItem[]> {
  const notices = (await readAll('notices', ['date', 'id'], false)).map(toNotice);
  return notices.sort((a, b) => Number(b.pinned) - Number(a.pinned));
}

async function readEverything(): Promise<ErpState> {
  const [profiles, subjects, timetable, attendance, marks, assignments, submissions, sessions, registrations, notices, requests, fees] =
    await Promise.all([
      readAll('profiles', ['code']),
      readAll('subjects', ['code']),
      readAll('timetable', ['sort_order', 'id']),
      readAll('attendance', ['date', 'id'], false),
      readAll('marks', ['id']),
      readAll('assignments', ['created_at', 'id'], false),
      readAll('assignment_submissions', ['assignment_id', 'student_id']),
      readAll('jkc_sessions', ['date', 'id'], false),
      readAll('jkc_registrations', ['session_id', 'student_id']),
      readNotices(),
      readAll('requests', ['created_at', 'id'], false),
      readAll('fees', ['due_date', 'id'], false),
    ]);

  const subjectById = new Map(subjects.map((s) => [s.id, s]));
  const group = (rows: Row[], key: string) => {
    const map = new Map<string, string[]>();
    for (const r of rows) map.set(r[key], [...(map.get(r[key]) ?? []), r.student_id]);
    return map;
  };
  const submitted = group(submissions, 'assignment_id');
  const registered = group(registrations, 'session_id');

  return {
    users: profiles.filter((p) => p.active).map(toUser),
    subjects: subjects.map((s) => ({
      id: s.id, code: s.code, title: s.title, department: s.department, program: s.program,
      semester: s.semester, credits: s.credits, trainerId: s.trainer_id ?? '',
      trainerName: s.trainer_name, schedule: s.schedule, room: s.room,
    })),
    timetable: timetable.map((t) => {
      const s = subjectById.get(t.subject_id);
      return {
        id: t.id, day: t.day, period: t.period, subjectId: t.subject_id, subjectCode: s?.code ?? '',
        subjectTitle: s?.title ?? '', trainerId: s?.trainer_id ?? '', trainerName: s?.trainer_name ?? '',
        room: t.room, batch: t.batch,
      };
    }),
    attendance: attendance.map((a) => ({
      id: a.id, date: a.date, subjectId: a.subject_id, studentId: a.student_id,
      status: a.status, markedBy: a.marked_by ?? '',
    })),
    marks: marks.map((m) => ({
      id: m.id, subjectId: m.subject_id, studentId: m.student_id, mid1: Number(m.mid1), mid2: Number(m.mid2),
      assignment: Number(m.assignment), practical: Number(m.practical), externalEst: Number(m.external_est),
      updatedBy: m.updated_by ?? '', updatedAt: m.updated_at,
    })),
    assignments: assignments.map((a) => ({
      id: a.id, subjectId: a.subject_id, title: a.title, description: a.description, dueDate: a.due_date,
      createdBy: a.created_by ?? '', createdAt: day(a.created_at), submittedByIds: submitted.get(a.id) ?? [],
    })),
    jkcSessions: sessions.map((j) => ({
      id: j.id, title: j.title, track: j.track, trainerId: j.trainer_id ?? '', trainerName: j.trainer_name,
      date: j.date, time: j.time, venue: j.venue, capacity: j.capacity, registeredCount: j.registered_count,
      registeredIds: registered.get(j.id) ?? [], completed: j.completed,
    })),
    notices,
    requests: requests.map((r) => ({
      id: r.id, type: r.type, applicantId: r.applicant_id, applicantName: r.applicant_name,
      applicantRole: r.applicant_role, department: r.department, subject: r.subject, reason: r.reason,
      fromDate: r.from_date, toDate: opt(r.to_date), status: r.status, remarks: opt(r.remarks),
      reviewedBy: opt(r.reviewed_by), createdAt: day(r.created_at),
    })),
    fees: fees.map((f) => ({
      id: f.id, studentId: f.student_id, semester: f.semester, category: f.category, amount: Number(f.amount),
      paidAmount: Number(f.paid_amount), dueDate: f.due_date, status: f.status,
      receiptId: opt(f.receipt_id), paidOn: opt(f.paid_on),
    })),
  };
}

type MarkPatch = Pick<MarkEntry, 'mid1' | 'mid2' | 'assignment' | 'practical' | 'externalEst'>;

export function useErpStore() {
  const [state, setState] = useState<ErpState>(EMPTY);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(supabase ? null : NOT_CONFIGURED);
  const userId = useRef<string | null>(null);
  const loadNumber = useRef(0);
  const pendingMarks = useRef(new Map<string, { timer: number; save: () => Promise<void> }>());

  // Loads whatever the signed-in person is allowed to see.
  const refresh = useCallback(async () => {
    if (!supabase) return setLoading(false);
    const turn = ++loadNumber.current;
    const id = userId.current;
    try {
      if (!id) {
        const notices = await readNotices();
        if (turn === loadNumber.current) {
          setCurrentUser(null);
          setState({ ...EMPTY, notices });
        }
        return;
      }
      const next = await readEverything();
      if (turn !== loadNumber.current) return;
      const me = next.users.find((u) => u.id === id);
      if (!me) {
        setError('This login has no active ERP account. Please contact the college office.');
        await supabase.auth.signOut();
        return;
      }
      setState(next);
      setCurrentUser(me);
    } catch {
      if (turn === loadNumber.current) setError('Could not load the latest records. Check your connection and try again.');
    } finally {
      if (turn === loadNumber.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!supabase) return setLoading(false);
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const next = session?.user.id ?? null;
      if (next === userId.current && _event !== 'INITIAL_SESSION') return;
      userId.current = next;
      setLoading(true);
      if (!next) {
        setCurrentUser(null);
        setState(EMPTY);
      }
      // Supabase calls must not run inside this callback, so defer them.
      setTimeout(() => void refresh(), 0);
    });
    const onFocus = () => {
      if (userId.current && pendingMarks.current.size === 0) void refresh();
    };
    window.addEventListener('focus', onFocus);
    return () => {
      data.subscription.unsubscribe();
      window.removeEventListener('focus', onFocus);
    };
  }, [refresh]);

  const flushMarks = useCallback(async () => {
    const waiting = [...pendingMarks.current.values()];
    waiting.forEach((p) => clearTimeout(p.timer));
    await Promise.all(waiting.map((p) => p.save()));
  }, []);

  // Runs one change, reports a failure, then reloads what the database now holds.
  const change = useCallback(
    async (run: () => PromiseLike<{ error: { message: string } | null }>): Promise<boolean> => {
      if (!supabase) return false;
      await flushMarks();
      let message: string | null = null;
      try {
        const { error: failure } = await run();
        if (failure) message = failure.message;
      } catch {
        message = 'no connection';
      }
      setError(message ? `Not saved: ${message}` : null);
      await refresh();
      return !message;
    },
    [refresh, flushMarks]
  );

  // Warn before closing the page while a mark is still being saved.
  useEffect(() => {
    const onLeave = (e: BeforeUnloadEvent) => {
      if (pendingMarks.current.size === 0) return;
      void flushMarks();
      e.preventDefault();
    };
    window.addEventListener('beforeunload', onLeave);
    return () => window.removeEventListener('beforeunload', onLeave);
  }, [flushMarks]);

  const login = useCallback(async (email: string, password: string): Promise<string | null> => {
    if (!supabase) return NOT_CONFIGURED;
    setError(null);
    const { error: failure } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(), password,
    });
    if (!failure) return null;
    if (failure.status === 429) return 'Too many attempts. Please wait a few minutes and try again.';
    if (failure.status === 400) return 'Incorrect email or password.';
    return 'Could not sign in. Please check your connection and try again.';
  }, []);

  const logout = useCallback(async () => {
    await flushMarks();
    await supabase?.auth.signOut({ scope: 'local' });
  }, [flushMarks]);

  const changePassword = useCallback(async (password: string): Promise<string | null> => {
    if (!supabase) return NOT_CONFIGURED;
    const { error: failure } = await supabase.auth.updateUser({ password });
    if (failure) return failure.message;
    const { error: flagFailure } = await supabase.rpc('complete_password_change');
    if (flagFailure) return flagFailure.message;
    await refresh();
    return null;
  }, [refresh]);

  // Account changes need the secret key, so they go through the server function.
  const accounts = useCallback(
    async (body: Record<string, unknown>): Promise<{ password?: string } | null> => {
      if (!supabase) return null;
      try {
        const { data } = await supabase.auth.getSession();
        const response = await fetch('/api/users', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${data.session?.access_token ?? ''}`,
          },
          body: JSON.stringify(body),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error);
        setError(null);
        await refresh();
        return result;
      } catch (e) {
        setError(e instanceof Error && e.message ? e.message : 'Could not update the account.');
        return null;
      }
    },
    [refresh]
  );

  const upsertMark = useCallback(
    (subjectId: string, studentId: string, patch: MarkPatch, updatedBy: string) => {
      const updatedAt = new Date().toISOString().slice(0, 10);
      setState((prev) => {
        const old = prev.marks.find((m) => m.subjectId === subjectId && m.studentId === studentId);
        const entry: MarkEntry = {
          id: old?.id ?? `new-${subjectId}-${studentId}`, subjectId, studentId, ...patch, updatedBy, updatedAt,
        };
        return { ...prev, marks: old ? prev.marks.map((m) => (m === old ? entry : m)) : [entry, ...prev.marks] };
      });
      // Save once typing pauses instead of on every keystroke.
      const key = `${subjectId}:${studentId}`;
      clearTimeout(pendingMarks.current.get(key)?.timer);
      const save = async () => {
        let failed = true;
        try {
          const { error: failure } = await supabase!.from('marks').upsert(
            {
              subject_id: subjectId, student_id: studentId, mid1: patch.mid1, mid2: patch.mid2,
              assignment: patch.assignment, practical: patch.practical, external_est: patch.externalEst,
            },
            { onConflict: 'subject_id,student_id' }
          );
          failed = Boolean(failure);
        } catch {
          failed = true;
        }
        if (pendingMarks.current.get(key)?.save === save) pendingMarks.current.delete(key);
        if (failed) {
          setError('Marks were not saved. The last saved values are shown again.');
          await refresh();
        }
      };
      pendingMarks.current.set(key, { timer: window.setTimeout(() => void save(), 700), save });
    },
    [refresh]
  );

  return {
    state,
    currentUser,
    loading,
    error,
    dismissError: () => setError(null),
    login,
    logout,
    changePassword,
    upsertMark,

    addUser: async (user: NewAccount) => (await accounts({ action: 'create', ...user }))?.password ?? null,
    resetPassword: async (id: string) => (await accounts({ action: 'reset', id }))?.password ?? null,
    removeUser: async (id: string) => Boolean(await accounts({ action: 'deactivate', id })),

    assignTrainer: (subjectId: string, trainerId: string) =>
      change(() => supabase!.from('subjects').update({ trainer_id: trainerId || null }).eq('id', subjectId)),

    addFees: (studentIds: string[], fee: NewFee) =>
      change(() =>
        supabase!.from('fees').insert(
          studentIds.map((id) => ({
            student_id: id, semester: fee.semester, category: fee.category, amount: fee.amount, due_date: fee.dueDate,
          }))
        )
      ),
    recordPayment: (feeId: string, paidAmount: number) =>
      change(() => supabase!.from('fees').update({ paid_amount: paidAmount }).eq('id', feeId)),
    deleteFee: (feeId: string) => change(() => supabase!.from('fees').delete().eq('id', feeId)),

    publishNotice: (n: Pick<NoticeItem, 'title' | 'category' | 'audience' | 'content' | 'pinned'>) =>
      change(() =>
        supabase!.from('notices').insert({
          title: n.title, category: n.category, audience: n.audience, content: n.content, pinned: Boolean(n.pinned),
        })
      ),
    deleteNotice: (id: string) => change(() => supabase!.from('notices').delete().eq('id', id)),

    saveAttendanceBatch: (subjectId: string, date: string, entries: Record<string, AttendanceStatus>) =>
      change(() =>
        supabase!.from('attendance').upsert(
          Object.entries(entries).map(([studentId, status]) => ({
            subject_id: subjectId, date, student_id: studentId, status,
          })),
          { onConflict: 'subject_id,date,student_id' }
        )
      ),

    createAssignment: (a: Pick<AssignmentItem, 'subjectId' | 'title' | 'description' | 'dueDate'>) =>
      change(() =>
        supabase!.from('assignments').insert({
          subject_id: a.subjectId, title: a.title, description: a.description, due_date: a.dueDate,
        })
      ),
    toggleAssignmentSubmission: (assignmentId: string, studentId: string, submitted: boolean) =>
      change(() =>
        submitted
          ? supabase!.from('assignment_submissions').delete().eq('assignment_id', assignmentId).eq('student_id', studentId)
          : supabase!.from('assignment_submissions').insert({ assignment_id: assignmentId, student_id: studentId })
      ),

    createJkcSession: (
      s: Pick<JkcSession, 'title' | 'track' | 'date' | 'time' | 'venue' | 'capacity'>
    ) =>
      change(() =>
        supabase!.from('jkc_sessions').insert({
          title: s.title, track: s.track, date: s.date, time: s.time, venue: s.venue, capacity: s.capacity,
        })
      ),
    toggleJkcRegistration: (sessionId: string, studentId: string, registered: boolean) =>
      change(() =>
        registered
          ? supabase!.from('jkc_registrations').delete().eq('session_id', sessionId).eq('student_id', studentId)
          : supabase!.from('jkc_registrations').insert({ session_id: sessionId, student_id: studentId })
      ),
    toggleJkcCompleted: (sessionId: string, completed: boolean) =>
      change(() => supabase!.from('jkc_sessions').update({ completed: !completed }).eq('id', sessionId)),

    submitRequest: (r: Pick<ApprovalRequest, 'type' | 'subject' | 'reason' | 'fromDate' | 'toDate'>) =>
      change(() =>
        supabase!.from('requests').insert({
          type: r.type, subject: r.subject, reason: r.reason, from_date: r.fromDate, to_date: r.toDate ?? null,
        })
      ),
    reviewRequest: (id: string, status: RequestStatus, remarks?: string) =>
      change(() => supabase!.from('requests').update({ status, remarks: remarks ?? null }).eq('id', id)),
  };
}

export type ErpStore = ReturnType<typeof useErpStore>;

export function calculateAttendancePercentage(records: AttendanceRecord[]): {
  present: number;
  late: number;
  absent: number;
  total: number;
  percentage: number;
} {
  const total = records.length;
  if (total === 0) return { present: 0, late: 0, absent: 0, total: 0, percentage: 0 };
  const present = records.filter((r) => r.status === 'present').length;
  const late = records.filter((r) => r.status === 'late').length;
  const absent = records.filter((r) => r.status === 'absent').length;
  const percentage = Math.round(((present + late * 0.5) / total) * 100);
  return { present, late, absent, total, percentage };
}

export function calculateGrade(internalTotal: number, maxInternal = 50): {
  grade: string;
  points: number;
  label: string;
} {
  const pct = maxInternal > 0 ? (internalTotal / maxInternal) * 100 : 0;
  if (pct >= 90) return { grade: 'O', points: 10, label: 'Outstanding' };
  if (pct >= 80) return { grade: 'A+', points: 9, label: 'Excellent' };
  if (pct >= 70) return { grade: 'A', points: 8, label: 'Very Good' };
  if (pct >= 60) return { grade: 'B+', points: 7, label: 'Good' };
  if (pct >= 50) return { grade: 'B', points: 6, label: 'Above Average' };
  if (pct >= 40) return { grade: 'C', points: 5, label: 'Pass' };
  return { grade: 'F', points: 0, label: 'Re-appear' };
}
