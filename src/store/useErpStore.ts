import { useCallback, useEffect, useState } from 'react';
import { INITIAL_ERP_STATE } from '../data/collegeData';
import {
  ApprovalRequest,
  AssignmentItem,
  AttendanceRecord,
  AttendanceStatus,
  ErpState,
  JkcSession,
  MarkEntry,
  NoticeItem,
  RequestStatus,
  UserAccount,
} from '../types/erp';

const STORAGE_KEY = 'prgc_erp_prototype_state_v1';
const SESSION_KEY = 'prgc_erp_prototype_session_v1';

function loadInitialState(): ErpState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_ERP_STATE;
    const parsed = JSON.parse(raw) as ErpState;
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.notices)) {
      return INITIAL_ERP_STATE;
    }
    return parsed;
  } catch {
    return INITIAL_ERP_STATE;
  }
}

function loadInitialSession(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function useErpStore() {
  const [state, setState] = useState<ErpState>(loadInitialState);
  const [currentUserId, setCurrentUserId] = useState<string | null>(loadInitialSession);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues in restricted preview environments
    }
  }, [state]);

  useEffect(() => {
    try {
      if (currentUserId) {
        localStorage.setItem(SESSION_KEY, currentUserId);
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [currentUserId]);

  const currentUser = state.users.find((u) => u.id === currentUserId) ?? null;

  const login = useCallback(
    (identifier: string, password: string): { ok: boolean; error?: string; user?: UserAccount } => {
      const normalized = identifier.trim().toLowerCase();
      const pass = password.trim();
      if (!normalized || !pass) {
        return { ok: false, error: 'Please enter both your email/ID and password.' };
      }
      const match = state.users.find(
        (u) =>
          (u.email.toLowerCase() === normalized || u.code.toLowerCase() === normalized) &&
          u.password === pass
      );
      if (!match) {
        return { ok: false, error: 'Invalid credentials. Check the demo login table below.' };
      }
      setCurrentUserId(match.id);
      return { ok: true, user: match };
    },
    [state.users]
  );

  const logout = useCallback(() => {
    setCurrentUserId(null);
  }, []);

  const resetDemoData = useCallback(() => {
    setState(INITIAL_ERP_STATE);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_ERP_STATE));
    } catch {
      // Ignore
    }
  }, []);

  const addUser = useCallback((user: Omit<UserAccount, 'id'>) => {
    const newUser: UserAccount = {
      ...user,
      id: `u-${user.role}-${Date.now()}`,
    };
    setState((prev) => ({ ...prev, users: [newUser, ...prev.users] }));
    return newUser;
  }, []);

  const removeUser = useCallback((userId: string) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.filter((u) => u.id !== userId),
    }));
  }, []);

  const publishNotice = useCallback((notice: Omit<NoticeItem, 'id' | 'date'>) => {
    const newNotice: NoticeItem = {
      ...notice,
      id: `not-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
    };
    setState((prev) => ({ ...prev, notices: [newNotice, ...prev.notices] }));
  }, []);

  const deleteNotice = useCallback((noticeId: string) => {
    setState((prev) => ({
      ...prev,
      notices: prev.notices.filter((n) => n.id !== noticeId),
    }));
  }, []);

  const saveAttendanceBatch = useCallback(
    (subjectId: string, date: string, entries: Record<string, AttendanceStatus>, markedBy: string) => {
      setState((prev) => {
        const remaining = prev.attendance.filter(
          (r) => !(r.subjectId === subjectId && r.date === date && entries[r.studentId] !== undefined)
        );
        const added: AttendanceRecord[] = Object.entries(entries).map(([studentId, status]) => ({
          id: `att-${subjectId}-${date}-${studentId}`,
          date,
          subjectId,
          studentId,
          status,
          markedBy,
        }));
        return { ...prev, attendance: [...added, ...remaining] };
      });
    },
    []
  );

  const upsertMark = useCallback(
    (
      subjectId: string,
      studentId: string,
      patch: Pick<MarkEntry, 'mid1' | 'mid2' | 'assignment' | 'practical' | 'externalEst'>,
      updatedBy: string
    ) => {
      setState((prev) => {
        const exists = prev.marks.find(
          (m) => m.subjectId === subjectId && m.studentId === studentId
        );
        const today = new Date().toISOString().slice(0, 10);
        if (exists) {
          return {
            ...prev,
            marks: prev.marks.map((m) =>
              m.id === exists.id ? { ...m, ...patch, updatedBy, updatedAt: today } : m
            ),
          };
        }
        const created: MarkEntry = {
          id: `m-${subjectId}-${studentId}-${Date.now()}`,
          subjectId,
          studentId,
          ...patch,
          updatedBy,
          updatedAt: today,
        };
        return { ...prev, marks: [created, ...prev.marks] };
      });
    },
    []
  );

  const createAssignment = useCallback((item: Omit<AssignmentItem, 'id' | 'createdAt' | 'submittedByIds'>) => {
    const newItem: AssignmentItem = {
      ...item,
      id: `asg-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
      submittedByIds: [],
    };
    setState((prev) => ({ ...prev, assignments: [newItem, ...prev.assignments] }));
  }, []);

  const toggleAssignmentSubmission = useCallback((assignmentId: string, studentId: string) => {
    setState((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) => {
        if (a.id !== assignmentId) return a;
        const already = a.submittedByIds.includes(studentId);
        return {
          ...a,
          submittedByIds: already
            ? a.submittedByIds.filter((id) => id !== studentId)
            : [...a.submittedByIds, studentId],
        };
      }),
    }));
  }, []);

  const createJkcSession = useCallback((session: Omit<JkcSession, 'id' | 'registeredIds' | 'completed'>) => {
    const newSession: JkcSession = {
      ...session,
      id: `jkc-${Date.now()}`,
      registeredIds: [],
      completed: false,
    };
    setState((prev) => ({ ...prev, jkcSessions: [newSession, ...prev.jkcSessions] }));
  }, []);

  const toggleJkcRegistration = useCallback((sessionId: string, studentId: string) => {
    setState((prev) => ({
      ...prev,
      jkcSessions: prev.jkcSessions.map((s) => {
        if (s.id !== sessionId) return s;
        const exists = s.registeredIds.includes(studentId);
        return {
          ...s,
          registeredIds: exists
            ? s.registeredIds.filter((id) => id !== studentId)
            : [...s.registeredIds, studentId],
        };
      }),
    }));
  }, []);

  const toggleJkcCompleted = useCallback((sessionId: string) => {
    setState((prev) => ({
      ...prev,
      jkcSessions: prev.jkcSessions.map((s) =>
        s.id === sessionId ? { ...s, completed: !s.completed } : s
      ),
    }));
  }, []);

  const submitRequest = useCallback(
    (req: Omit<ApprovalRequest, 'id' | 'status' | 'createdAt'>) => {
      const created: ApprovalRequest = {
        ...req,
        id: `req-${Date.now()}`,
        status: 'pending',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setState((prev) => ({ ...prev, requests: [created, ...prev.requests] }));
    },
    []
  );

  const reviewRequest = useCallback(
    (requestId: string, status: RequestStatus, reviewedBy: string, remarks?: string) => {
      setState((prev) => ({
        ...prev,
        requests: prev.requests.map((r) =>
          r.id === requestId ? { ...r, status, reviewedBy, remarks: remarks || r.remarks } : r
        ),
      }));
    },
    []
  );

  const payFee = useCallback((feeId: string) => {
    const today = new Date().toISOString().slice(0, 10);
    const receiptId = `PRGC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    setState((prev) => ({
      ...prev,
      fees: prev.fees.map((f) =>
        f.id === feeId
          ? { ...f, paidAmount: f.amount, status: 'paid', receiptId, paidOn: today }
          : f
      ),
    }));
    return receiptId;
  }, []);

  return {
    state,
    currentUser,
    login,
    logout,
    resetDemoData,
    addUser,
    removeUser,
    publishNotice,
    deleteNotice,
    saveAttendanceBatch,
    upsertMark,
    createAssignment,
    toggleAssignmentSubmission,
    createJkcSession,
    toggleJkcRegistration,
    toggleJkcCompleted,
    submitRequest,
    reviewRequest,
    payFee,
  };
}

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
