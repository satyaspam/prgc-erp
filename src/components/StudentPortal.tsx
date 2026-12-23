import { FormEvent, useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileText,
  LayoutDashboard,
  Printer,
  Send,
} from 'lucide-react';
import { COLLEGE_INFO } from '../data/collegeData';
import { calculateAttendancePercentage, calculateGrade } from '../store/useErpStore';
import { ApprovalRequest, ErpState, UserAccount } from '../types/erp';
import { ErpShell, NavItem } from './ErpShell';

interface StudentPortalProps {
  user: UserAccount;
  state: ErpState;
  onLogout: () => void;
  onViewPublicSite: () => void;
  onResetDemo: () => void;
  onToggleAssignment: (assignmentId: string, studentId: string) => void;
  onToggleJkcReg: (sessionId: string, studentId: string) => void;
  onPayFee: (feeId: string) => string;
  onSubmitRequest: (req: Omit<ApprovalRequest, 'id' | 'status' | 'createdAt'>) => void;
}

export function StudentPortal({
  user,
  state,
  onLogout,
  onViewPublicSite,
  onResetDemo,
  onToggleAssignment,
  onToggleJkcReg,
  onPayFee,
  onSubmitRequest,
}: StudentPortalProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Request Form
  const [reqType, setReqType] = useState<ApprovalRequest['type']>('Leave Application');
  const [reqSubject, setReqSubject] = useState('');
  const [reqReason, setReqReason] = useState('');
  const [reqFrom, setReqFrom] = useState('2026-12-26');
  const [reqTo, setReqTo] = useState('2026-12-27');

  const flash = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  const myAttendance = useMemo(
    () => state.attendance.filter((a) => a.studentId === user.id),
    [state.attendance, user.id]
  );
  const overallAtt = useMemo(() => calculateAttendancePercentage(myAttendance), [myAttendance]);

  const subjectAttendance = useMemo(() => {
    return state.subjects.map((subj) => {
      const records = myAttendance.filter((a) => a.subjectId === subj.id);
      return { subj, stats: calculateAttendancePercentage(records) };
    });
  }, [state.subjects, myAttendance]);

  const myMarks = useMemo(() => {
    return state.subjects.map((subj) => {
      const entry = state.marks.find((m) => m.subjectId === subj.id && m.studentId === user.id);
      const internalTotal = entry ? entry.mid1 + entry.mid2 + entry.assignment : 0;
      const grade = calculateGrade(internalTotal, 50);
      return { subj, entry, internalTotal, grade };
    });
  }, [state.subjects, state.marks, user.id]);

  const sgpa = useMemo(() => {
    const scored = myMarks.filter((m) => m.entry);
    if (scored.length === 0) return '0.00';
    const weighted = scored.reduce((sum, m) => sum + m.grade.points * m.subj.credits, 0);
    const credits = scored.reduce((sum, m) => sum + m.subj.credits, 0);
    return credits > 0 ? (weighted / credits).toFixed(2) : '0.00';
  }, [myMarks]);

  const myFees = useMemo(
    () => state.fees.filter((f) => f.studentId === user.id),
    [state.fees, user.id]
  );
  const feeBalance = useMemo(
    () => myFees.reduce((sum, f) => sum + (f.amount - f.paidAmount), 0),
    [myFees]
  );

  const myRequests = useMemo(
    () => state.requests.filter((r) => r.applicantId === user.id),
    [state.requests, user.id]
  );

  const pendingAssignments = useMemo(
    () => state.assignments.filter((a) => !a.submittedByIds.includes(user.id)),
    [state.assignments, user.id]
  );

  const myNotices = useMemo(
    () => state.notices.filter((n) => n.audience === 'all' || n.audience === 'students'),
    [state.notices]
  );

  const handleSubmitRequest = (e: FormEvent) => {
    e.preventDefault();
    if (!reqSubject.trim() || !reqReason.trim()) return;
    onSubmitRequest({
      type: reqType,
      applicantId: user.id,
      applicantName: user.name,
      applicantRole: 'student',
      department: user.department,
      subject: reqSubject.trim(),
      reason: reqReason.trim(),
      fromDate: reqFrom,
      toDate: reqType === 'Leave Application' ? reqTo : undefined,
    });
    setReqSubject('');
    setReqReason('');
    flash('Request submitted directly to the Principal’s approvals queue.');
  };

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'attendance', label: 'My Attendance', icon: <ClipboardList className="h-4 w-4" /> },
    { id: 'results', label: 'Marks & Results', icon: <FileText className="h-4 w-4" /> },
    { id: 'assignments', label: 'Assignments', icon: <BookOpen className="h-4 w-4" />, badgeCount: pendingAssignments.length },
    { id: 'jkc', label: 'JKC Sessions', icon: <Briefcase className="h-4 w-4" /> },
    { id: 'timetable', label: 'Timetable', icon: <CalendarDays className="h-4 w-4" /> },
    { id: 'fees', label: 'Fee Ledger', icon: <CreditCard className="h-4 w-4" /> },
    { id: 'requests', label: 'Requests & Leave', icon: <Send className="h-4 w-4" /> },
    { id: 'notices', label: 'Notices', icon: <Bell className="h-4 w-4" /> },
  ];

  const daysOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

  return (
    <ErpShell
      user={user}
      roleLabel="Student"
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onLogout={onLogout}
      onViewPublicSite={onViewPublicSite}
      onResetDemo={onResetDemo}
      headerAction={
        feeBalance > 0 ? (
          <button
            type="button"
            onClick={() => setActiveTab('fees')}
            className="hidden sm:inline-flex items-center px-3 py-1.5 text-xs font-medium text-white bg-[#1B365D] hover:bg-[#0F2342] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            Pay Fee (₹{feeBalance.toLocaleString('en-IN')})
          </button>
        ) : undefined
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
              {user.program ?? user.department} · Semester {user.semester ?? 4} · Roll {user.code}
            </p>
            <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-slate-900">
              Welcome back, {user.name}
            </h2>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs text-slate-500">Overall Attendance</div>
              <div
                className={`mt-2 font-mono text-3xl font-semibold tabular-nums ${
                  overallAtt.percentage < 75 ? 'text-[#8B1E24]' : 'text-[#166534]'
                }`}
              >
                {overallAtt.percentage}%
              </div>
              <div className="mt-1 text-xs text-slate-500 tabular-nums">
                {overallAtt.percentage < 75 ? 'Below 75% threshold' : 'Eligible for semester exams'}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs text-slate-500">Projected SGPA</div>
              <div className="mt-2 font-mono text-3xl font-semibold text-[#0F2342] tabular-nums">
                {sgpa}
              </div>
              <div className="mt-1 text-xs text-slate-500">Based on published internals</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs text-slate-500">Pending Assignments</div>
              <div className="mt-2 font-mono text-3xl font-semibold text-[#1B365D] tabular-nums">
                {pendingAssignments.length}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                of {state.assignments.length} assigned tasks
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs text-slate-500">Fee Balance</div>
              <div
                className={`mt-2 font-mono text-3xl font-semibold tabular-nums ${
                  feeBalance > 0 ? 'text-[#8B1E24]' : 'text-[#166534]'
                }`}
              >
                ₹{feeBalance.toLocaleString('en-IN')}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {feeBalance > 0 ? 'Payment due before 10 Jan' : 'All dues cleared'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h3 className="text-base font-semibold text-slate-900">Subject Attendance Standing</h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('attendance')}
                  className="text-xs font-medium text-[#1B365D] hover:underline cursor-pointer"
                >
                  Full log
                </button>
              </div>
              <div className="space-y-4">
                {subjectAttendance.map(({ subj, stats }) => (
                  <div key={subj.id}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-slate-800 truncate pr-2">
                        {subj.code} · {subj.title}
                      </span>
                      <span
                        className={`font-mono tabular-nums shrink-0 ${
                          stats.total > 0 && stats.percentage < 75
                            ? 'text-[#8B1E24] font-semibold'
                            : 'text-slate-600'
                        }`}
                      >
                        {stats.total > 0 ? `${stats.percentage}% (${stats.present}/${stats.total})` : 'No logs'}
                        {stats.total > 0 && stats.percentage < 75 ? ' · Shortage' : ''}
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-sm overflow-hidden">
                      <div
                        className={`h-full rounded-sm ${
                          stats.total > 0 && stats.percentage < 75 ? 'bg-[#8B1E24]' : 'bg-[#1B365D]'
                        }`}
                        style={{ width: `${Math.min(100, stats.percentage)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h3 className="text-base font-semibold text-slate-900">Latest College Notices</h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('notices')}
                  className="text-xs font-medium text-[#1B365D] hover:underline cursor-pointer"
                >
                  All notices
                </button>
              </div>
              <div className="divide-y divide-slate-200">
                {myNotices.slice(0, 3).map((n) => (
                  <div key={n.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="text-xs text-slate-500">
                      {n.category} · <span className="font-mono">{n.date}</span>
                    </div>
                    <div className="mt-0.5 text-sm font-medium text-slate-900">{n.title}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MY ATTENDANCE */}
      {activeTab === 'attendance' && (
        <div className="space-y-6">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-slate-900">My Attendance Record</h2>
            <p className="text-sm text-slate-600 mt-1">
              Autonomous norm requires a minimum of 75% attendance per course to appear for end-semester exams.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="bg-[#F8F9FB] border-b border-slate-200 text-xs font-medium text-slate-600">
                  <th className="py-3 px-4">Course</th>
                  <th className="py-3 px-4">Faculty</th>
                  <th className="py-3 px-3 text-right">Present</th>
                  <th className="py-3 px-3 text-right">Late</th>
                  <th className="py-3 px-3 text-right">Absent</th>
                  <th className="py-3 px-4 text-right">Percentage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {subjectAttendance.map(({ subj, stats }) => (
                  <tr key={subj.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <span className="font-mono text-xs text-[#1B365D] mr-1.5">{subj.code}</span>
                      <span className="font-medium text-slate-900">{subj.title}</span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{subj.trainerName}</td>
                    <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">{stats.present}</td>
                    <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">{stats.late}</td>
                    <td className="py-3 px-3 text-right font-mono text-xs tabular-nums">{stats.absent}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                      {stats.total === 0 ? (
                        '—'
                      ) : (
                        <span className={stats.percentage < 75 ? 'text-[#8B1E24] font-semibold' : 'text-[#166534] font-semibold'}>
                          {stats.percentage}% {stats.percentage < 75 ? '(Shortage)' : '(OK)'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
            <div className="px-4 py-3 bg-[#F8F9FB] border-b border-slate-200 text-xs font-medium text-slate-600">
              Recent Class-wise Log ({myAttendance.length})
            </div>
            <table className="w-full text-left border-collapse min-w-[520px]">
              <tbody className="divide-y divide-slate-100 text-xs">
                {[...myAttendance]
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .slice(0, 15)
                  .map((rec) => {
                    const subj = state.subjects.find((s) => s.id === rec.subjectId);
                    return (
                      <tr key={rec.id}>
                        <td className="py-2.5 px-4 font-mono text-slate-600 tabular-nums">{rec.date}</td>
                        <td className="py-2.5 px-4 font-medium text-slate-900">
                          {subj?.code} · {subj?.title}
                        </td>
                        <td className="py-2.5 px-4 text-right capitalize font-medium">
                          <span
                            className={
                              rec.status === 'present'
                                ? 'text-[#166534]'
                                : rec.status === 'absent'
                                ? 'text-[#8B1E24]'
                                : 'text-[#B45309]'
                            }
                          >
                            {rec.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MARKS & RESULTS */}
      {activeTab === 'results' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-slate-900">
                Internal Marks &amp; Provisional Memo
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Updated live whenever your faculty enters or modifies mid-term scores.
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#1B365D] border border-slate-300 bg-white hover:bg-slate-50 rounded-md self-start cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              Print Provisional Memo
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#F8F9FB]">
              <div>
                <div className="font-serif text-lg font-bold text-[#1B365D]">
                  {COLLEGE_INFO.name} (Autonomous)
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  Provisional Continuous Internal Assessment Statement · Semester {user.semester ?? 4}
                </div>
              </div>
              <div className="text-xs sm:text-right text-slate-700 font-mono tabular-nums">
                <div>{user.name}</div>
                <div>Roll: {user.code}</div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-600">
                    <th className="py-3 px-5">Course</th>
                    <th className="py-3 px-3 text-right">Credits</th>
                    <th className="py-3 px-3 text-right">Mid-1 (/20)</th>
                    <th className="py-3 px-3 text-right">Mid-2 (/20)</th>
                    <th className="py-3 px-3 text-right">Asg. (/10)</th>
                    <th className="py-3 px-3 text-right">Practical (/50)</th>
                    <th className="py-3 px-4 text-right">Internal (/50)</th>
                    <th className="py-3 px-5 text-right">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {myMarks.map(({ subj, entry, internalTotal, grade }) => (
                    <tr key={subj.id}>
                      <td className="py-3.5 px-5">
                        <span className="font-mono text-xs text-[#1B365D] mr-1.5">{subj.code}</span>
                        <span className="font-medium text-slate-900">{subj.title}</span>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums">{subj.credits}</td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums">{entry ? entry.mid1 : '—'}</td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums">{entry ? entry.mid2 : '—'}</td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums">{entry ? entry.assignment : '—'}</td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums">{entry ? entry.practical : '—'}</td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {entry ? `${internalTotal} / 50` : 'Pending'}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono text-xs font-semibold text-[#1B365D]">
                        {entry ? `${grade.grade} (${grade.label})` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-[#F8F9FB] flex items-center justify-between text-xs">
              <span className="text-slate-500">Affiliated to {COLLEGE_INFO.affiliation}</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                Projected SGPA: {sgpa} / 10.00
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ASSIGNMENTS */}
      {activeTab === 'assignments' && (
        <div className="space-y-6">
          <h2 className="font-serif text-2xl font-semibold text-slate-900">Course Assignments</h2>
          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {state.assignments.map((a) => {
              const subj = state.subjects.find((s) => s.id === a.subjectId);
              const submitted = a.submittedByIds.includes(user.id);
              return (
                <div key={a.id} className="p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="max-w-2xl">
                    <div className="text-xs text-slate-500">
                      <span className="font-mono text-[#1B365D]">{subj?.code}</span> · Due{' '}
                      <span className="font-mono tabular-nums">{a.dueDate}</span> ·{' '}
                      <span className={submitted ? 'text-[#166534] font-medium' : 'text-[#B45309] font-medium'}>
                        {submitted ? 'Submitted' : 'Pending'}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-slate-900">{a.title}</h3>
                    <p className="mt-1 text-sm text-slate-600 leading-relaxed">{a.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleAssignment(a.id, user.id);
                      flash(submitted ? 'Submission withdrawn.' : `Marked "${a.title}" as submitted.`);
                    }}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md border shrink-0 cursor-pointer ${
                      submitted
                        ? 'text-[#166534] bg-[#F2F8F4] border-[#166534]/30'
                        : 'text-white bg-[#1B365D] border-[#1B365D] hover:bg-[#0F2342]'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {submitted ? 'Submitted' : 'Mark Submitted'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* JKC SESSIONS */}
      {activeTab === 'jkc' && (
        <div className="space-y-6">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-slate-900">
              JKC Skill &amp; Placement Training
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Register for upcoming Jawahar Knowledge Centre workshops and mock placement drives.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {state.jkcSessions.map((j) => {
              const registered = j.registeredIds.includes(user.id);
              return (
                <div key={j.id} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-xs text-slate-500">
                      {j.track} · <span className="font-mono">{j.date}</span> · {j.time}
                    </div>
                    <h3 className="mt-1 text-base font-semibold text-slate-900">{j.title}</h3>
                    <div className="mt-1 text-xs text-slate-600 tabular-nums">
                      Trainer: {j.trainerName} · Venue: {j.venue} · Seats: {j.registeredIds.length} / {j.capacity}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={j.completed}
                    onClick={() => {
                      onToggleJkcReg(j.id, user.id);
                      flash(registered ? 'Cancelled registration.' : `Registered for "${j.title}".`);
                    }}
                    className={`px-4 py-2 text-xs font-medium rounded-md border shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                      j.completed
                        ? 'text-slate-500 bg-slate-100 border-slate-200'
                        : registered
                        ? 'text-[#166534] bg-[#F2F8F4] border-[#166534]/30'
                        : 'text-white bg-[#1B365D] border-[#1B365D] hover:bg-[#0F2342]'
                    }`}
                  >
                    {j.completed ? 'Session Ended' : registered ? 'Registered' : 'Register Seat'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TIMETABLE */}
      {activeTab === 'timetable' && (
        <div className="space-y-6">
          <h2 className="font-serif text-2xl font-semibold text-slate-900">Weekly Class Timetable</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {daysOrder.map((day) => {
              const slots = state.timetable.filter((s) => s.day === day);
              return (
                <div key={day} className="bg-white border border-slate-200 rounded-lg p-5">
                  <h3 className="text-sm font-semibold text-[#1B365D] pb-2.5 border-b border-slate-100">
                    {day}
                  </h3>
                  <div className="mt-3 space-y-3">
                    {slots.map((slot) => (
                      <div key={slot.id} className="text-xs">
                        <div className="font-mono text-slate-500 tabular-nums">
                          {slot.period} · {slot.room}
                        </div>
                        <div className="font-semibold text-slate-900 mt-0.5">
                          {slot.subjectCode} — {slot.subjectTitle}
                        </div>
                        <div className="text-slate-500">{slot.trainerName}</div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* FEE LEDGER */}
      {activeTab === 'fees' && (
        <div className="space-y-6">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-slate-900">Fee Ledger &amp; Receipts</h2>
            <p className="text-sm text-slate-600 mt-1">
              Simulated payment checkout updates receipt status immediately in this prototype.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="bg-[#F8F9FB] border-b border-slate-200 text-xs font-medium text-slate-600">
                  <th className="py-3 px-4">Fee Particulars</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Status / Receipt</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {myFees.map((f) => (
                  <tr key={f.id}>
                    <td className="py-3.5 px-4 font-medium text-slate-900">{f.category}</td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-600 tabular-nums">{f.dueDate}</td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                      ₹{f.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {f.status === 'paid' ? (
                        <span className="text-[#166534] font-medium">
                          Paid · <span className="font-mono">{f.receiptId}</span>
                        </span>
                      ) : (
                        <span className="text-[#8B1E24] font-medium">Pending</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {f.status !== 'paid' ? (
                        <button
                          type="button"
                          onClick={() => {
                            const receipt = onPayFee(f.id);
                            flash(`Simulated payment successful! Receipt ID: ${receipt}`);
                          }}
                          className="px-3 py-1.5 text-xs font-medium text-white bg-[#1B365D] hover:bg-[#0F2342] rounded-md cursor-pointer"
                        >
                          Pay Now (Demo)
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400 font-mono">{f.paidOn}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REQUESTS & LEAVE */}
      {activeTab === 'requests' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleSubmitRequest} className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <h2 className="font-serif text-xl font-semibold text-slate-900">
              Submit Certificate or Leave Request
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Request Type</label>
              <select
                value={reqType}
                onChange={(e) => setReqType(e.target.value as ApprovalRequest['type'])}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              >
                <option>Leave Application</option>
                <option>Bonafide Certificate</option>
                <option>Study Certificate</option>
                <option>Fee Concession</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Subject</label>
              <input
                type="text"
                required
                value={reqSubject}
                onChange={(e) => setReqSubject(e.target.value)}
                placeholder="Concise title for office review"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">From Date</label>
                <input type="date" value={reqFrom} onChange={(e) => setReqFrom(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono" />
              </div>
              {reqType === 'Leave Application' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">To Date</label>
                  <input type="date" value={reqTo} onChange={(e) => setReqTo(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono" />
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Reason / Details</label>
              <textarea
                rows={4}
                required
                value={reqReason}
                onChange={(e) => setReqReason(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <button type="submit" className="w-full py-2.5 text-sm font-medium text-white bg-[#1B365D] hover:bg-[#0F2342] rounded-md cursor-pointer">
              Submit Request
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            <div className="px-6 py-4 bg-[#F8F9FB] border-b border-slate-200 text-xs font-medium text-slate-600">
              My Requests ({myRequests.length})
            </div>
            {myRequests.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No requests submitted yet.
              </div>
            ) : (
              myRequests.map((r) => (
                <div key={r.id} className="p-5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500">
                      {r.type} · <span className="font-mono">{r.createdAt}</span>
                    </span>
                    <span
                      className={`font-medium capitalize ${
                        r.status === 'approved'
                          ? 'text-[#166534]'
                          : r.status === 'rejected'
                          ? 'text-[#8B1E24]'
                          : 'text-[#B45309]'
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                  <h3 className="mt-1 text-sm font-semibold text-slate-900">{r.subject}</h3>
                  <p className="mt-1 text-xs text-slate-600">{r.reason}</p>
                  {r.remarks && (
                    <div className="mt-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
                      Office Remark: {r.remarks}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* NOTICES */}
      {activeTab === 'notices' && (
        <div className="space-y-6">
          <h2 className="font-serif text-2xl font-semibold text-slate-900">College Circulars &amp; Notices</h2>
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
