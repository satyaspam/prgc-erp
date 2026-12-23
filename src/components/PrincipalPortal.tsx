import { FormEvent, useMemo, useState } from 'react';
import {
  Bell,
  Building2,
  Check,
  CreditCard,
  ClipboardCheck,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { COLLEGE_INFO, DEPARTMENTS } from '../data/collegeData';
import { calculateAttendancePercentage, ErpStore } from '../store/useErpStore';
import {
  ErpState,
  NoticeAudience,
  NoticeItem,
  RequestStatus,
  UserAccount,
} from '../types/erp';
import { ErpShell, NavItem } from './ErpShell';
import { FeesPanel } from './FeesPanel';

interface PrincipalPortalProps {
  user: UserAccount;
  state: ErpState;
  onLogout: () => void;
  onViewPublicSite: () => void;
  onChangePassword: () => void;
  store: ErpStore;
}

export function PrincipalPortal({
  user,
  state,
  onLogout,
  onViewPublicSite,
  onChangePassword,
  store,
}: PrincipalPortalProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Filters
  const [studentQuery, setStudentQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [reqFilter, setReqFilter] = useState<'all' | RequestStatus>('pending');
  const [remarkDrafts, setRemarkDrafts] = useState<Record<string, string>>({});

  // Add User Form
  const [showAddUser, setShowAddUser] = useState<'student' | 'trainer' | null>(null);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newDept, setNewDept] = useState(DEPARTMENTS[0].name);
  const [newProgram, setNewProgram] = useState('B.Sc. Computer Science');
  const [newSemester, setNewSemester] = useState(1);
  const [newTitle, setNewTitle] = useState('Assistant Professor');
  const [saving, setSaving] = useState(false);
  const [issued, setIssued] = useState<{ name: string; email: string; password: string } | null>(null);

  const departmentPrograms = DEPARTMENTS.find((d) => d.name === newDept)?.programs ?? [];
  const chosenProgram = departmentPrograms.includes(newProgram) ? newProgram : departmentPrograms[0] ?? '';

  // Notice Form
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeCategory, setNoticeCategory] = useState<NoticeItem['category']>('Circular');
  const [noticeAudience, setNoticeAudience] = useState<NoticeAudience>('all');
  const [noticeContent, setNoticeContent] = useState('');
  const [noticePinned, setNoticePinned] = useState(false);

  const students = useMemo(() => state.users.filter((u) => u.role === 'student'), [state.users]);
  const trainers = useMemo(() => state.users.filter((u) => u.role === 'trainer'), [state.users]);
  const pendingRequests = useMemo(
    () => state.requests.filter((r) => r.status === 'pending'),
    [state.requests]
  );

  const overallAttendance = useMemo(
    () => calculateAttendancePercentage(state.attendance),
    [state.attendance]
  );

  const totalFeesExpected = useMemo(
    () => state.fees.reduce((acc, f) => acc + f.amount, 0),
    [state.fees]
  );
  const totalFeesCollected = useMemo(
    () => state.fees.reduce((acc, f) => acc + f.paidAmount, 0),
    [state.fees]
  );

  const filteredStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    return students.filter((s) => {
      const matchDept = deptFilter === 'ALL' || s.department === deptFilter;
      const matchQ =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q);
      return matchDept && matchQ;
    });
  }, [students, studentQuery, deptFilter]);

  const filteredRequests = useMemo(
    () =>
      reqFilter === 'all'
        ? state.requests
        : state.requests.filter((r) => r.status === reqFilter),
    [state.requests, reqFilter]
  );

  const flash = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    if (saving || !showAddUser || !newName.trim() || !newEmail.trim() || !newCode.trim()) return;
    setSaving(true);
    const name = newName.trim();
    const email = newEmail.trim().toLowerCase();
    const password = await store.addUser({
      role: showAddUser,
      name,
      email,
      code: newCode.trim(),
      department: newDept,
      title: showAddUser === 'trainer' ? newTitle.trim() : undefined,
      program: showAddUser === 'student' ? chosenProgram : undefined,
      semester: showAddUser === 'student' ? newSemester : undefined,
    });
    setSaving(false);
    if (!password) return;
    setIssued({ name, email, password });
    setNewName('');
    setNewEmail('');
    setNewCode('');
    setShowAddUser(null);
  };

  const handleResetPassword = async (u: UserAccount) => {
    if (!window.confirm(`Reset the password for ${u.name}? Their current password will stop working.`)) return;
    const password = await store.resetPassword(u.id);
    if (password) setIssued({ name: u.name, email: u.email, password });
  };

  const handleRemoveUser = async (u: UserAccount) => {
    if (!window.confirm(`Remove access for ${u.name}? Their academic records are kept.`)) return;
    if (await store.removeUser(u.id)) flash(`Removed access for ${u.name}.`);
  };

  const review = async (id: string, status: RequestStatus, remarks: string, message: string) => {
    if (await store.reviewRequest(id, status, remarks)) flash(message);
  };

  const handlePublishNotice = async (e: FormEvent) => {
    e.preventDefault();
    if (saving || !noticeTitle.trim() || !noticeContent.trim()) return;
    setSaving(true);
    const ok = await store.publishNotice({
      title: noticeTitle.trim(),
      category: noticeCategory,
      audience: noticeAudience,
      content: noticeContent.trim(),
      pinned: noticePinned,
    });
    setSaving(false);
    if (!ok) return;
    setNoticeTitle('');
    setNoticeContent('');
    setNoticePinned(false);
    flash('Circular published live to portal & ERP dashboards.');
  };

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'approvals', label: 'Approvals Queue', icon: <ClipboardCheck className="h-4 w-4" />, badgeCount: pendingRequests.length },
    { id: 'students', label: 'Students', icon: <GraduationCap className="h-4 w-4" /> },
    { id: 'trainers', label: 'Faculty & Trainers', icon: <Users className="h-4 w-4" /> },
    { id: 'fees', label: 'Fees', icon: <CreditCard className="h-4 w-4" /> },
    { id: 'departments', label: 'Departments', icon: <Building2 className="h-4 w-4" /> },
    { id: 'notices', label: 'Circulars & Notices', icon: <Bell className="h-4 w-4" /> },
  ];

  const streamStats = useMemo(() => {
    const totalIntake = DEPARTMENTS.reduce((sum, d) => sum + d.studentCount, 0);
    return DEPARTMENTS.map((dept) => {
      const deptStudents = students.filter((s) => s.department === dept.name);
      const deptRecords = state.attendance.filter((a) =>
        deptStudents.some((s) => s.id === a.studentId)
      );
      const attPct = deptRecords.length
        ? calculateAttendancePercentage(deptRecords).percentage
        : null;
      return {
        ...dept,
        sharePct: Math.round((dept.studentCount / totalIntake) * 100),
        attPct,
      };
    });
  }, [students, state.attendance]);

  return (
    <ErpShell
      user={user}
      roleLabel="Principal"
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onLogout={onLogout}
      onViewPublicSite={onViewPublicSite}
      onChangePassword={onChangePassword}
      headerAction={
        <button
          type="button"
          onClick={() => setActiveTab('notices')}
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#1B365D] hover:bg-[#0F2342] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Publish Circular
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
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs text-slate-500">
                {COLLEGE_INFO.name} (Autonomous) · {COLLEGE_INFO.naacGrade}
              </p>
              <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-slate-900">
                Executive Governance Overview
              </h2>
            </div>
            <div className="text-xs text-slate-500 font-mono tabular-nums">
              Academic Session 2026–27
            </div>
          </div>

          {/* Flat KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs text-slate-500">Enrolled Scholars (Total)</div>
              <div className="mt-2 font-mono text-3xl font-semibold text-[#0F2342] tabular-nums">
                2,434
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {students.length} with ERP accounts
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs text-slate-500">Live Cohort Attendance</div>
              <div className="mt-2 font-mono text-3xl font-semibold text-[#166534] tabular-nums">
                {overallAttendance.percentage}%
              </div>
              <div className="mt-1 text-xs text-slate-500 tabular-nums">
                {overallAttendance.total} logged class entries
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs text-slate-500">Pending Approvals</div>
              <div className="mt-2 font-mono text-3xl font-semibold text-[#8B1E24] tabular-nums">
                {pendingRequests.length}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Certificates, leave &amp; proposals
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs text-slate-500">Fee Collection (Cohort)</div>
              <div className="mt-2 font-mono text-3xl font-semibold text-[#0F2342] tabular-nums">
                ₹{totalFeesCollected.toLocaleString('en-IN')}
              </div>
              <div className="mt-1 text-xs text-slate-500 tabular-nums">
                of ₹{totalFeesExpected.toLocaleString('en-IN')} assessed
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Department Strength & Attendance Bars */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6">
              <div className="flex items-center justify-between gap-4 mb-5">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Department Attendance &amp; Strength
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Live ERP attendance merged with institutional department counts
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {streamStats.map((d) => (
                  <div key={d.id}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-slate-800 truncate pr-3">{d.name}</span>
                      <span className="font-mono text-slate-600 tabular-nums shrink-0">
                        {d.attPct === null ? 'No data yet' : `${d.attPct}%`} · {d.studentCount} students
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-sm overflow-hidden">
                      <div
                        className={`h-full rounded-sm ${
                          (d.attPct ?? 0) >= 75 ? 'bg-[#1B365D]' : 'bg-[#8B1E24]'
                        }`}
                        style={{ width: `${Math.min(100, d.attPct ?? 0)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Actionable Approvals Snapshot */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 flex flex-col">
              <div className="flex items-center justify-between gap-3 mb-4">
                <h3 className="text-base font-semibold text-slate-900">Pending Actions</h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('approvals')}
                  className="text-xs font-medium text-[#1B365D] hover:underline cursor-pointer"
                >
                  View all
                </button>
              </div>
              {pendingRequests.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  All certificate and proposal requests have been reviewed.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {pendingRequests.slice(0, 4).map((req) => (
                    <div key={req.id} className="py-3.5 first:pt-0 last:pb-0">
                      <div className="text-xs text-slate-500">
                        {req.type} · {req.applicantName} ({req.applicantRole})
                      </div>
                      <div className="mt-0.5 text-sm font-medium text-slate-900">
                        {req.subject}
                      </div>
                      <div className="mt-2.5 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            void review(req.id, 'approved', 'Approved by Principal.', `Approved: ${req.subject}`);
                          }}
                          className="px-2.5 py-1 text-xs font-medium text-[#14532D] bg-[#F2F8F4] border border-[#166534]/30 hover:bg-[#E2F0E6] rounded cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void review(req.id, 'rejected', 'Please meet the office for clarification.', `Rejected: ${req.subject}`);
                          }}
                          className="px-2.5 py-1 text-xs font-medium text-[#8B1E24] bg-[#FDF3F3] border border-[#8B1E24]/30 hover:bg-[#F9E3E3] rounded cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* APPROVALS QUEUE */}
      {activeTab === 'approvals' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-slate-900">
                Approvals &amp; Certificate Queue
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Review bonafide requests, student leaves, and faculty event proposals in real time.
              </p>
            </div>
            <div className="inline-flex gap-1 p-1 bg-slate-200/70 rounded-md self-start">
              {(['pending', 'approved', 'rejected', 'all'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setReqFilter(status)}
                  className={`px-3 py-1.5 text-xs font-medium rounded capitalize cursor-pointer ${
                    reqFilter === status
                      ? 'bg-white text-[#1B365D] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {filteredRequests.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No requests match this filter.
              </div>
            ) : (
              filteredRequests.map((req) => (
                <div key={req.id} className="p-6 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="text-xs text-slate-500">
                        {req.type} · Submitted {req.createdAt} · {req.department}
                      </div>
                      <h3 className="mt-1 text-base font-semibold text-slate-900">{req.subject}</h3>
                      <div className="mt-1 text-xs text-slate-600">
                        Applicant: <strong className="text-slate-900">{req.applicantName}</strong> ({req.applicantRole}) · Effective Date:{' '}
                        <span className="font-mono">{req.fromDate}{req.toDate ? ` to ${req.toDate}` : ''}</span>
                      </div>
                    </div>
                    <span
                      className={`text-xs font-medium capitalize ${
                        req.status === 'approved'
                          ? 'text-[#166534]'
                          : req.status === 'rejected'
                          ? 'text-[#8B1E24]'
                          : 'text-[#B45309]'
                      }`}
                    >
                      Status: {req.status}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600">{req.reason}</p>

                  {req.status === 'pending' ? (
                    <div className="pt-2 flex flex-col sm:flex-row gap-3">
                      <input
                        type="text"
                        placeholder="Optional office remark for applicant..."
                        value={remarkDrafts[req.id] ?? ''}
                        onChange={(e) =>
                          setRemarkDrafts((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B365D]/30"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            void review(req.id, 'approved', remarkDrafts[req.id] || 'Approved by Principal.', `Approved request from ${req.applicantName}.`);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#166534] hover:bg-[#14532D] rounded-md cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void review(req.id, 'rejected', remarkDrafts[req.id] || 'Declined.', `Rejected request from ${req.applicantName}.`);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#8B1E24] border border-[#8B1E24]/40 hover:bg-[#FDF3F3] rounded-md cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                          Reject
                        </button>
                      </div>
                    </div>
                  ) : (
                    req.remarks && (
                      <div className="text-xs text-slate-600 pt-2 border-t border-slate-100">
                        Remark ({req.reviewedBy ?? user.name}): {req.remarks}
                      </div>
                    )
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* STUDENTS DIRECTORY */}
      {activeTab === 'students' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-slate-900">Student Directory</h2>
              <p className="text-sm text-slate-600 mt-1">
                Live roll directory showing attendance standing and fee status.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddUser('student')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1B365D] hover:bg-[#0F2342] rounded-md self-start cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Enroll Student
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={studentQuery}
                onChange={(e) => setStudentQuery(e.target.value)}
                placeholder="Search by name, roll number, or email..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B365D]/30"
              />
            </div>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              aria-label="Filter students by department"
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B365D]/30"
            >
              <option value="ALL">All Departments</option>
              {DEPARTMENTS.map((d) => (
                <option key={d.id} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead>
                <tr className="bg-[#F8F9FB] border-b border-slate-200 text-xs font-medium text-slate-600">
                  <th className="py-3 px-4">Roll No</th>
                  <th className="py-3 px-4">Student Name</th>
                  <th className="py-3 px-4">Program</th>
                  <th className="py-3 px-4 text-right">Attendance</th>
                  <th className="py-3 px-4 text-right">Fee Balance</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredStudents.map((s) => {
                  const sRecords = state.attendance.filter((a) => a.studentId === s.id);
                  const att = calculateAttendancePercentage(sRecords);
                  const due = state.fees
                    .filter((f) => f.studentId === s.id)
                    .reduce((sum, f) => sum + (f.amount - f.paidAmount), 0);
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono text-xs text-[#1B365D] tabular-nums">{s.code}</td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{s.name}</div>
                        <div className="text-xs text-slate-500">{s.email}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700">
                        {s.program ?? s.department} · Sem {s.semester ?? 4}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                        {sRecords.length === 0 ? (
                          <span className="text-slate-400">No logs</span>
                        ) : (
                          <span className={att.percentage < 75 ? 'text-[#8B1E24] font-medium' : 'text-[#166534]'}>
                            {att.percentage}% {att.percentage < 75 ? '(Shortage)' : ''}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                        {due > 0 ? (
                          <span className="text-[#8B1E24]">₹{due.toLocaleString('en-IN')} due</span>
                        ) : (
                          <span className="text-[#166534]">Cleared</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => void handleResetPassword(s)}
                          aria-label={`Reset password for ${s.name}`}
                          title="Reset password"
                          className="p-1.5 text-slate-400 hover:text-[#1B365D] cursor-pointer"
                        >
                          <KeyRound className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void handleRemoveUser(s);
                          }}
                          aria-label={`Remove ${s.name}`}
                          className="p-1.5 text-slate-400 hover:text-[#8B1E24] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* FACULTY & TRAINERS */}
      {activeTab === 'trainers' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-slate-900">
                Faculty &amp; JKC Trainers
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Manage teaching staff, HOD assignments, and JKC employability mentors.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddUser('trainer')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1B365D] hover:bg-[#0F2342] rounded-md self-start cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add Faculty / Trainer
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {trainers.map((t) => {
              const assignedCourses = state.subjects.filter((s) => s.trainerId === t.id);
              const jkcCount = state.jkcSessions.filter((j) => j.trainerId === t.id).length;
              return (
                <div key={t.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="text-xs text-slate-500 font-mono">
                      {t.code} · {t.department}
                    </div>
                    <div className="mt-1 text-base font-semibold text-slate-900">{t.name}</div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      {t.title} · {t.email}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-6 text-xs text-slate-600">
                    <div>
                      <span className="text-slate-400 block">Courses</span>
                      <span className="font-mono font-medium text-slate-900 tabular-nums">
                        {assignedCourses.length} subjects
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">JKC Sessions</span>
                      <span className="font-mono font-medium text-slate-900 tabular-nums">
                        {jkcCount} cohorts
                      </span>
                    </div>
                        <button
                          type="button"
                          onClick={() => void handleResetPassword(t)}
                          aria-label={`Reset password for ${t.name}`}
                          title="Reset password"
                          className="p-1.5 text-slate-400 hover:text-[#1B365D] cursor-pointer"
                        >
                          <KeyRound className="h-4 w-4" />
                        </button>
                    <button
                      type="button"
                      onClick={() => {
                        void handleRemoveUser(t);
                      }}
                      className="p-1.5 text-slate-400 hover:text-[#8B1E24] cursor-pointer"
                      aria-label={`Remove ${t.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* COURSE ALLOCATION */}
      {activeTab === 'trainers' && (
        <div className="mt-8 bg-white border border-slate-200 rounded-lg">
          <div className="px-6 py-4 border-b border-slate-200">
            <h3 className="text-base font-semibold text-slate-900">Course Allocation</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Only the assigned trainer can mark attendance, marks and assignments for a course.
            </p>
          </div>
          <div className="divide-y divide-slate-200">
            {state.subjects.map((subject) => (
              <div key={subject.id} className="px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-sm text-slate-900">
                  <span className="font-mono text-xs text-[#1B365D] mr-2">{subject.code}</span>
                  {subject.title}
                  <span className="block text-xs text-slate-500">
                    {subject.program} · Semester {subject.semester}
                  </span>
                </div>
                <select
                  value={subject.trainerId}
                  aria-label={`Trainer for ${subject.title}`}
                  onChange={async (e) => {
                    if (await store.assignTrainer(subject.id, e.target.value)) flash(`Updated trainer for ${subject.code}.`);
                  }}
                  className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                >
                  <option value="">To be assigned</option>
                  {trainers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FEES */}
      {activeTab === 'fees' && <FeesPanel students={students} fees={state.fees} store={store} onDone={flash} />}

      {/* DEPARTMENTS */}
      {activeTab === 'departments' && (
        <div className="space-y-6">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-slate-900">
              Departments &amp; IQAC Snapshot
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Academic units affiliated with {COLLEGE_INFO.affiliation}.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {DEPARTMENTS.map((d) => (
              <div key={d.id} className="bg-white border border-slate-200 rounded-lg p-6">
                <div className="text-xs text-slate-500">
                  {d.stream} · Estd. {d.established}
                </div>
                <h3 className="mt-1.5 text-lg font-semibold text-slate-900">{d.name}</h3>
                <p className="mt-2 text-sm text-slate-600">{d.description}</p>
                <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap justify-between gap-3 text-xs">
                  <span className="text-slate-600">HOD: <strong className="text-slate-900">{d.hod}</strong></span>
                  <span className="font-mono text-slate-700 tabular-nums">
                    {d.facultyCount} Faculty · {d.studentCount} Scholars
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CIRCULARS & NOTICES */}
      {activeTab === 'notices' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handlePublishNotice}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 space-y-4"
          >
            <h2 className="font-serif text-xl font-semibold text-slate-900">
              Publish Official Circular
            </h2>
            <p className="text-xs text-slate-500">
              Published notices immediately update the public college website and role portals.
            </p>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Circular Title</label>
              <input
                type="text"
                required
                value={noticeTitle}
                onChange={(e) => setNoticeTitle(e.target.value)}
                placeholder="e.g. Revised Semester IV Practical Timetable"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B365D]/30"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                <select
                  value={noticeCategory}
                  onChange={(e) => setNoticeCategory(e.target.value as NoticeItem['category'])}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                >
                  <option>Circular</option>
                  <option>Academic</option>
                  <option>Examination</option>
                  <option>Placements</option>
                  <option>NAAC / IQAC</option>
                  <option>Events</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Audience</label>
                <select
                  value={noticeAudience}
                  onChange={(e) => setNoticeAudience(e.target.value as NoticeAudience)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                >
                  <option value="all">All (Public + ERP)</option>
                  <option value="students">Students Only</option>
                  <option value="trainers">Trainers Only</option>
                  <option value="public">Public Site Only</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Details</label>
              <textarea
                rows={4}
                required
                value={noticeContent}
                onChange={(e) => setNoticeContent(e.target.value)}
                placeholder="Enter official circular instructions, deadlines, and contact office..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1B365D]/30"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={noticePinned}
                onChange={(e) => setNoticePinned(e.target.checked)}
                className="rounded border-slate-300"
              />
              Pin announcement at the top of notice boards
            </label>

            <button
              type="submit"
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#1B365D] hover:bg-[#0F2342] rounded-md transition-colors cursor-pointer"
            >
              Publish Circular
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            <div className="px-6 py-4 bg-[#F8F9FB] border-b border-slate-200 text-xs font-medium text-slate-600">
              Active Circulars ({state.notices.length})
            </div>
            {state.notices.map((n) => (
              <div key={n.id} className="p-5 flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500">
                    {n.category} · Audience: {n.audience} · <span className="font-mono">{n.date}</span>
                    {n.pinned && <span className="text-[#8B1E24] font-medium"> · Pinned</span>}
                  </div>
                  <h3 className="mt-1 text-sm font-semibold text-slate-900">{n.title}</h3>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">{n.content}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!window.confirm(`Delete the circular "${n.title}"?`)) return;
                    if (await store.deleteNotice(n.id)) flash('Circular deleted.');
                  }}
                  aria-label="Delete circular"
                  className="p-1.5 text-slate-400 hover:text-[#8B1E24] cursor-pointer shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ADD USER MODAL */}
      {showAddUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true">
          <form
            onSubmit={handleCreateUser}
            className="w-full max-w-md bg-white border border-slate-200 rounded-lg p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-semibold text-slate-900">
                {showAddUser === 'trainer' ? 'Add Faculty / Trainer' : 'Enroll New Student'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddUser(null)}
                className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {showAddUser === 'trainer' ? 'Employee ID' : 'Roll Number'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={showAddUser === 'trainer' ? 'PRGC-FAC-125' : '23PRGC110'}
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
              <select
                value={newDept}
                onChange={(e) => setNewDept(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            {showAddUser === 'trainer' ? (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Designation</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
            ) : (
              <div>
                <label htmlFor="new-program" className="block text-xs font-medium text-slate-700 mb-1">Program</label>
                <select
                  id="new-program"
                  value={chosenProgram}
                  onChange={(e) => setNewProgram(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                >
                  {departmentPrograms.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <label htmlFor="new-semester" className="block text-xs font-medium text-slate-700 mt-3 mb-1">Semester</label>
                <input
                  id="new-semester"
                  type="number"
                  min={1}
                  max={10}
                  required
                  value={newSemester}
                  onChange={(e) => setNewSemester(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
                />
              </div>
            )}
            <p className="text-xs text-slate-500">
              A temporary password is shown once after saving. They choose their own at first sign-in.
            </p>
            {store.error && (
              <p role="alert" className="text-xs text-[#8B1E24]">{store.error}</p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddUser(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-xs font-medium text-white bg-[#1B365D] hover:bg-[#0F2342] rounded-md cursor-pointer"
              >
                {saving ? 'Saving…' : 'Save Account'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TEMPORARY PASSWORD, SHOWN ONCE */}
      {issued && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-labelledby="issued-heading">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <h3 id="issued-heading" className="font-serif text-xl font-semibold text-slate-900">
              Login ready for {issued.name}
            </h3>
            <p className="text-sm text-slate-600">
              Give these to them privately. This password will not be shown again.
            </p>
            <dl className="p-4 bg-[#F8F9FB] border border-slate-200 rounded-md text-sm space-y-1">
              <div>Email: <span className="font-mono">{issued.email}</span></div>
              <div>Temporary password: <span className="font-mono font-semibold" data-testid="issued-password">{issued.password}</span></div>
            </dl>
            <button
              type="button"
              onClick={() => setIssued(null)}
              className="w-full py-2.5 text-sm font-medium text-white bg-[#1B365D] hover:bg-[#0F2342] rounded-md cursor-pointer"
            >
              I have noted it
            </button>
          </div>
        </div>
      )}
    </ErpShell>
  );
}
