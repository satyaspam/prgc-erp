import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FileSpreadsheet,
  LayoutDashboard,
} from 'lucide-react';
import { calculateGrade, ErpStore } from '../store/useErpStore';
import {
  AttendanceStatus,
  ErpState,
  JkcSession,
  MarkEntry,
  UserAccount,
} from '../types/erp';
import { ErpShell, NavItem } from './ErpShell';

interface TrainerPortalProps {
  user: UserAccount;
  state: ErpState;
  onLogout: () => void;
  onViewPublicSite: () => void;
  onChangePassword: () => void;
  store: ErpStore;
}

export function TrainerPortal({
  user,
  state,
  onLogout,
  onViewPublicSite,
  onChangePassword,
  store,
}: TrainerPortalProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const [feedback, setFeedback] = useState<string | null>(null);

  const mySubjects = useMemo(
    () => state.subjects.filter((s) => s.trainerId === user.id),
    [state.subjects, user.id]
  );

  const students = useMemo(() => state.users.filter((u) => u.role === 'student'), [state.users]);
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

  // A course's class list: students in the same program and semester.
  const rosterFor = (subjectId: string) => {
    const subject = mySubjects.find((s) => s.id === subjectId);
    if (!subject) return [];
    return students.filter((s) => s.program === subject.program && s.semester === subject.semester);
  };

  // Attendance state
  const [attSubjectIdChoice, setAttSubjectId] = useState('');
  const attSubjectId = mySubjects.some((s) => s.id === attSubjectIdChoice) ? attSubjectIdChoice : mySubjects[0]?.id ?? '';
  const [attDate, setAttDate] = useState(today);
  const [attDraft, setAttDraft] = useState<Record<string, AttendanceStatus>>({});

  const attRoster = useMemo(() => rosterFor(attSubjectId), [attSubjectId, students, mySubjects]);

  useEffect(() => {
    const draft: Record<string, AttendanceStatus> = {};
    attRoster.forEach((s) => {
      const existing = state.attendance.find(
        (r) => r.subjectId === attSubjectId && r.date === attDate && r.studentId === s.id
      );
      draft[s.id] = existing?.status ?? 'present';
    });
    setAttDraft(draft);
  }, [attSubjectId, attDate, attRoster, state.attendance]);

  // Marks state
  const [markSubjectIdChoice, setMarkSubjectId] = useState('');
  const markSubjectId = mySubjects.some((s) => s.id === markSubjectIdChoice) ? markSubjectIdChoice : mySubjects[0]?.id ?? '';
  const markRoster = rosterFor(markSubjectId);

  // Assignment form
  const [asgSubjectIdChoice, setAsgSubjectId] = useState('');
  const asgSubjectId = mySubjects.some((s) => s.id === asgSubjectIdChoice) ? asgSubjectIdChoice : mySubjects[0]?.id ?? '';
  const [asgTitle, setAsgTitle] = useState('');
  const [asgDue, setAsgDue] = useState(today);
  const [asgDesc, setAsgDesc] = useState('');

  // JKC Session form
  const [jkcTitle, setJkcTitle] = useState('');
  const [jkcTrack, setJkcTrack] = useState<JkcSession['track']>('Technical & Coding');
  const [jkcDate, setJkcDate] = useState(today);
  const [jkcTime, setJkcTime] = useState('02:00 PM – 04:00 PM');
  const [jkcVenue, setJkcVenue] = useState('JKC Digital Lab 1');
  const [jkcCap, setJkcCap] = useState(60);

  const flash = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const myNotices = useMemo(
    () => state.notices.filter((n) => n.audience === 'all' || n.audience === 'trainers'),
    [state.notices]
  );

  const mySlots = useMemo(
    () => state.timetable.filter((t) => t.trainerId === user.id),
    [state.timetable, user.id]
  );

  const myAssignments = useMemo(
    () => state.assignments.filter((a) => mySubjects.some((s) => s.id === a.subjectId)),
    [state.assignments, mySubjects]
  );

  const myJkcSessions = useMemo(
    () => state.jkcSessions.filter((j) => j.trainerId === user.id),
    [state.jkcSessions, user.id]
  );

  const handleSaveAttendance = async () => {
    if (!attSubjectId || attRoster.length === 0) return;
    if (!(await store.saveAttendanceBatch(attSubjectId, attDate, attDraft))) return;
    const subj = state.subjects.find((s) => s.id === attSubjectId);
    flash(`Saved attendance for ${subj?.code ?? 'course'} on ${attDate}. Student portals updated.`);
  };

  const handleMarkChange = (
    studentId: string,
    field: 'mid1' | 'mid2' | 'assignment' | 'practical',
    value: number
  ) => {
    const existing = state.marks.find(
      (m) => m.subjectId === markSubjectId && m.studentId === studentId
    ) ?? {
      mid1: 0,
      mid2: 0,
      assignment: 0,
      practical: 0,
      externalEst: 0,
    };
    const bounds: Record<typeof field, number> = {
      mid1: 20,
      mid2: 20,
      assignment: 10,
      practical: 50,
    };
    const clamped = Math.max(0, Math.min(bounds[field], Number.isFinite(value) ? value : 0));
    store.upsertMark(
      markSubjectId,
      studentId,
      {
        mid1: field === 'mid1' ? clamped : existing.mid1,
        mid2: field === 'mid2' ? clamped : existing.mid2,
        assignment: field === 'assignment' ? clamped : existing.assignment,
        practical: field === 'practical' ? clamped : existing.practical,
        externalEst: existing.externalEst,
      },
      user.id
    );
  };

  const handleCreateAssignment = async (e: FormEvent) => {
    e.preventDefault();
    if (!asgSubjectId || !asgTitle.trim() || !asgDesc.trim()) return;
    const ok = await store.createAssignment({
      subjectId: asgSubjectId,
      title: asgTitle.trim(),
      description: asgDesc.trim(),
      dueDate: asgDue,
    });
    if (!ok) return;
    setAsgTitle('');
    setAsgDesc('');
    flash('Assignment published to students.');
  };

  const handleCreateJkc = async (e: FormEvent) => {
    e.preventDefault();
    if (!jkcTitle.trim()) return;
    const ok = await store.createJkcSession({
      title: jkcTitle.trim(),
      track: jkcTrack,
      date: jkcDate,
      time: jkcTime,
      venue: jkcVenue,
      capacity: Number(jkcCap) || 50,
    });
    if (!ok) return;
    setJkcTitle('');
    flash('JKC training session scheduled.');
  };

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'attendance', label: 'Mark Attendance', icon: <ClipboardList className="h-4 w-4" /> },
    { id: 'marks', label: 'Internal Marks', icon: <FileSpreadsheet className="h-4 w-4" /> },
    { id: 'assignments', label: 'Assignments', icon: <BookOpen className="h-4 w-4" /> },
    { id: 'jkc', label: 'JKC Training', icon: <Briefcase className="h-4 w-4" /> },
    { id: 'timetable', label: 'Timetable', icon: <CalendarDays className="h-4 w-4" /> },
    { id: 'notices', label: 'Circulars', icon: <Bell className="h-4 w-4" /> },
  ];

  return (
    <ErpShell
      user={user}
      roleLabel="Trainer / Faculty"
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onLogout={onLogout}
      onViewPublicSite={onViewPublicSite}
      onChangePassword={onChangePassword}
      headerAction={
        <button
          type="button"
          onClick={() => setActiveTab('attendance')}
          className="hidden sm:inline-flex items-center px-3 py-1.5 text-xs font-medium text-white bg-[#1B365D] hover:bg-[#0F2342] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
        >
          Take Attendance
        </button>
      }
    >
      {feedback && (
        <div
          role="status"
          className="mb-6 px-4 py-3 bg-[#F2F8F4] border border-[#166534]/25 text-[#14532D] text-sm rounded-md flex items-center justify-between gap-4"
        >
          <span>{feedback}</span>
          <button onClick={() => setFeedback(null)} className="text-xs underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          <div>
            <p className="text-xs text-slate-500">
              {user.department} · {user.code}
            </p>
            <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-slate-900">
              Welcome, {user.name}
            </h2>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs text-slate-500">Assigned Subjects</div>
              <div className="mt-2 font-mono text-3xl font-semibold text-[#0F2342] tabular-nums">
                {mySubjects.length}
              </div>
              <div className="mt-1 text-xs text-slate-500">Semester IV (Autonomous)</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs text-slate-500">Active Batch Scholars</div>
              <div className="mt-2 font-mono text-3xl font-semibold text-[#0F2342] tabular-nums">
                {students.length}
              </div>
              <div className="mt-1 text-xs text-slate-500">Across UG sections</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs text-slate-500">Open Assignments</div>
              <div className="mt-2 font-mono text-3xl font-semibold text-[#1B365D] tabular-nums">
                {myAssignments.length}
              </div>
              <div className="mt-1 text-xs text-slate-500">Live submission tracking</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs text-slate-500">JKC Skill Sessions</div>
              <div className="mt-2 font-mono text-3xl font-semibold text-[#166534] tabular-nums">
                {myJkcSessions.filter((j) => !j.completed).length}
              </div>
              <div className="mt-1 text-xs text-slate-500">Upcoming cohorts</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
              <h3 className="text-base font-semibold text-slate-900 mb-4">My Courses &amp; Labs</h3>
              <div className="divide-y divide-slate-200">
                {mySubjects.map((sub) => (
                  <div key={sub.id} className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                    <div>
                      <div className="font-mono text-xs text-[#1B365D]">{sub.code} · {sub.credits} Credits</div>
                      <div className="text-sm font-semibold text-slate-900 mt-0.5">{sub.title}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{sub.schedule} · {sub.room}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAttSubjectId(sub.id);
                        setActiveTab('attendance');
                      }}
                      className="px-3 py-1.5 text-xs font-medium text-[#1B365D] border border-[#1B365D]/30 hover:bg-[#F0F4F9] rounded-md shrink-0 cursor-pointer"
                    >
                      Attendance
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6">
              <h3 className="text-base font-semibold text-slate-900 mb-4">Recent Circulars</h3>
              <div className="divide-y divide-slate-200">
                {myNotices.slice(0, 3).map((n) => (
                  <div key={n.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="text-xs text-slate-500">{n.category} · {n.date}</div>
                    <div className="text-sm font-medium text-slate-900 mt-0.5">{n.title}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MARK ATTENDANCE */}
      {activeTab === 'attendance' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-slate-900">
                Daily Class Attendance
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Changes saved here recalculate student percentages immediately across all portals.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const allPresent: Record<string, AttendanceStatus> = {};
                  attRoster.forEach((s) => (allPresent[s.id] = 'present'));
                  setAttDraft(allPresent);
                }}
                className="px-3 py-2 text-xs font-medium text-slate-700 border border-slate-300 bg-white hover:bg-slate-50 rounded-md cursor-pointer"
              >
                Mark All Present
              </button>
              <button
                type="button"
                onClick={handleSaveAttendance}
                className="px-4 py-2 text-xs font-medium text-white bg-[#1B365D] hover:bg-[#0F2342] rounded-md cursor-pointer"
              >
                Save Attendance
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-600 mb-1">Course / Subject</label>
              <select
                value={attSubjectId}
                onChange={(e) => setAttSubjectId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
              >
                {mySubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:w-52">
              <label className="block text-xs font-medium text-slate-600 mb-1">Session Date</label>
              <input
                type="date"
                max={today}
                value={attDate}
                onChange={(e) => setAttDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md font-mono"
              />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-[#F8F9FB] border-b border-slate-200 text-xs font-medium text-slate-600">
                  <th className="py-3 px-4">Roll No</th>
                  <th className="py-3 px-4">Student Name</th>
                  <th className="py-3 px-4">Program</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {attRoster.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-6 px-4 text-center text-sm text-slate-500">
                      {mySubjects.length === 0
                        ? 'No courses are assigned to you yet. Please ask the Principal.'
                        : 'No students are enrolled in this program and semester yet.'}
                    </td>
                  </tr>
                )}
                {attRoster.map((s) => {
                  const status = attDraft[s.id] ?? 'present';
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono text-xs text-[#1B365D] tabular-nums">{s.code}</td>
                      <td className="py-3 px-4 font-medium text-slate-900">{s.name}</td>
                      <td className="py-3 px-4 text-xs text-slate-500">{s.program ?? s.department}</td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md">
                          {(['present', 'late', 'absent'] as const).map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setAttDraft((prev) => ({ ...prev, [s.id]: opt }))}
                              className={`px-3 py-1 text-xs font-medium rounded capitalize transition-colors cursor-pointer ${
                                status === opt
                                  ? opt === 'present'
                                    ? 'bg-[#166534] text-white'
                                    : opt === 'absent'
                                    ? 'bg-[#8B1E24] text-white'
                                    : 'bg-[#B45309] text-white'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* INTERNAL MARKS */}
      {activeTab === 'marks' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-slate-900">
                Internal Assessment Marks
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Autonomous pattern: Mid-1 (20), Mid-2 (20), Assignment (10), Lab/Practical (50). Edits save automatically.
              </p>
            </div>
            <select
              value={markSubjectId}
              onChange={(e) => setMarkSubjectId(e.target.value)}
              aria-label="Select subject for internal marks"
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-md self-start sm:self-auto"
            >
              {mySubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.title}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="bg-[#F8F9FB] border-b border-slate-200 text-xs font-medium text-slate-600">
                  <th className="py-3 px-4">Roll No</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-3 text-right">Mid-1 (/20)</th>
                  <th className="py-3 px-3 text-right">Mid-2 (/20)</th>
                  <th className="py-3 px-3 text-right">Asg. (/10)</th>
                  <th className="py-3 px-3 text-right">Practical (/50)</th>
                  <th className="py-3 px-4 text-right">Internal (/50)</th>
                  <th className="py-3 px-4 text-right">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {markRoster.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-6 px-4 text-center text-sm text-slate-500">
                      {mySubjects.length === 0
                        ? 'No courses are assigned to you yet. Please ask the Principal.'
                        : 'No students are enrolled in this program and semester yet.'}
                    </td>
                  </tr>
                )}
                {markRoster.map((s) => {
                  const m = state.marks.find(
                    (row) => row.subjectId === markSubjectId && row.studentId === s.id
                  ) ?? { mid1: 0, mid2: 0, assignment: 0, practical: 0, externalEst: 0 };
                  const internalTotal = m.mid1 + m.mid2 + m.assignment;
                  const g = calculateGrade(internalTotal, 50);
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 font-mono text-xs text-[#1B365D] tabular-nums">{s.code}</td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">{s.name}</td>
                      <td className="py-2.5 px-3 text-right">
                        <input
                          type="number"
                          min={0}
                          max={20}
                          value={m.mid1}
                          onChange={(e) => handleMarkChange(s.id, 'mid1', Number(e.target.value))}
                          className="w-16 px-2 py-1 text-right font-mono text-xs border border-slate-300 rounded tabular-nums"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <input
                          type="number"
                          min={0}
                          max={20}
                          value={m.mid2}
                          onChange={(e) => handleMarkChange(s.id, 'mid2', Number(e.target.value))}
                          className="w-16 px-2 py-1 text-right font-mono text-xs border border-slate-300 rounded tabular-nums"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <input
                          type="number"
                          min={0}
                          max={10}
                          value={m.assignment}
                          onChange={(e) => handleMarkChange(s.id, 'assignment', Number(e.target.value))}
                          className="w-16 px-2 py-1 text-right font-mono text-xs border border-slate-300 rounded tabular-nums"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <input
                          type="number"
                          min={0}
                          max={50}
                          value={m.practical}
                          onChange={(e) => handleMarkChange(s.id, 'practical', Number(e.target.value))}
                          className="w-16 px-2 py-1 text-right font-mono text-xs border border-slate-300 rounded tabular-nums"
                        />
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {internalTotal} / 50
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold text-[#1B365D]">
                        {g.grade}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ASSIGNMENTS */}
      {activeTab === 'assignments' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleCreateAssignment} className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <h2 className="font-serif text-xl font-semibold text-slate-900">Post New Assignment</h2>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Course</label>
              <select
                value={asgSubjectId}
                onChange={(e) => setAsgSubjectId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              >
                {mySubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Title</label>
              <input
                type="text"
                required
                value={asgTitle}
                onChange={(e) => setAsgTitle(e.target.value)}
                placeholder="e.g. SQL Joins & Views Lab Worksheet"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Due Date</label>
              <input
                type="date"
                value={asgDue}
                onChange={(e) => setAsgDue(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Instructions</label>
              <textarea
                rows={4}
                required
                value={asgDesc}
                onChange={(e) => setAsgDesc(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 text-sm font-medium text-white bg-[#1B365D] hover:bg-[#0F2342] rounded-md cursor-pointer"
            >
              Publish Assignment
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            <div className="px-6 py-4 bg-[#F8F9FB] border-b border-slate-200 text-xs font-medium text-slate-600">
              Published Assignments ({myAssignments.length})
            </div>
            {myAssignments.map((a) => {
              const subj = state.subjects.find((s) => s.id === a.subjectId);
              return (
                <div key={a.id} className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-mono text-[#1B365D]">{subj?.code ?? 'COURSE'}</span>
                    <span className="font-mono tabular-nums">Due {a.dueDate}</span>
                  </div>
                  <h3 className="mt-1 text-sm font-semibold text-slate-900">{a.title}</h3>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">{a.description}</p>
                  <div className="mt-3 text-xs text-slate-500 font-mono tabular-nums">
                    Submissions: {a.submittedByIds.length} / {rosterFor(a.subjectId).length} students
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* JKC TRAINING */}
      {activeTab === 'jkc' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleCreateJkc} className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <h2 className="font-serif text-xl font-semibold text-slate-900">
              Schedule JKC Training Cohort
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Session Title</label>
              <input
                type="text"
                required
                value={jkcTitle}
                onChange={(e) => setJkcTitle(e.target.value)}
                placeholder="e.g. Resume Clinic & Technical HR Prep"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Skill Track</label>
              <select
                value={jkcTrack}
                onChange={(e) => setJkcTrack(e.target.value as JkcSession['track'])}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              >
                <option>Technical &amp; Coding</option>
                <option>Communication &amp; Soft Skills</option>
                <option>Analytical &amp; Aptitude</option>
                <option>Mock Interviews</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
                <input type="date" value={jkcDate} onChange={(e) => setJkcDate(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Capacity</label>
                <input type="number" min={10} max={200} value={jkcCap} onChange={(e) => setJkcCap(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Time Window</label>
                <input type="text" value={jkcTime} onChange={(e) => setJkcTime(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Venue</label>
                <input type="text" value={jkcVenue} onChange={(e) => setJkcVenue(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
              </div>
            </div>
            <button type="submit" className="w-full py-2.5 text-sm font-medium text-white bg-[#1B365D] hover:bg-[#0F2342] rounded-md cursor-pointer">
              Add JKC Session
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            <div className="px-6 py-4 bg-[#F8F9FB] border-b border-slate-200 text-xs font-medium text-slate-600">
              Jawahar Knowledge Centre Sessions ({myJkcSessions.length})
            </div>
            {myJkcSessions.map((j) => (
              <div key={j.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500">
                    {j.track} · <span className="font-mono">{j.date}</span> · {j.time}
                  </div>
                  <h3 className="mt-1 text-sm font-semibold text-slate-900">{j.title}</h3>
                  <div className="text-xs text-slate-600 mt-1 tabular-nums">
                    Venue: {j.venue} · Registered: {j.registeredCount} / {j.capacity}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void store.toggleJkcCompleted(j.id, j.completed)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border shrink-0 cursor-pointer ${
                    j.completed
                      ? 'text-[#166534] bg-[#F2F8F4] border-[#166534]/30'
                      : 'text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {j.completed ? 'Completed' : 'Mark Completed'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TIMETABLE */}
      {activeTab === 'timetable' && (
        <div className="space-y-6">
          <h2 className="font-serif text-2xl font-semibold text-slate-900">Weekly Teaching Schedule</h2>
          <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="bg-[#F8F9FB] border-b border-slate-200 text-xs font-medium text-slate-600">
                  <th className="py-3 px-4">Day</th>
                  <th className="py-3 px-4">Period</th>
                  <th className="py-3 px-4">Course</th>
                  <th className="py-3 px-4">Batch</th>
                  <th className="py-3 px-4">Room</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {(mySlots.length > 0 ? mySlots : state.timetable).map((slot) => (
                  <tr key={slot.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-medium text-slate-900">{slot.day}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">{slot.period}</td>
                    <td className="py-3 px-4 text-xs">
                      <span className="font-mono text-[#1B365D] mr-1.5">{slot.subjectCode}</span>
                      {slot.subjectTitle}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{slot.batch}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">{slot.room}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* NOTICES */}
      {activeTab === 'notices' && (
        <div className="space-y-6">
          <h2 className="font-serif text-2xl font-semibold text-slate-900">
            Institutional Circulars &amp; Memos
          </h2>
          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {myNotices.map((n) => (
              <article key={n.id} className="p-6">
                <div className="text-xs text-slate-500">
                  {n.category} · <span className="font-mono">{n.date}</span> · {n.authorName}
                </div>
                <h3 className="mt-1.5 text-base font-semibold text-slate-900">{n.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{n.content}</p>
              </article>
            ))}
          </div>
        </div>
      )}
    </ErpShell>
  );
}
