import { useState } from 'react';
import { LoginModal } from './components/LoginModal';
import { PrincipalPortal } from './components/PrincipalPortal';
import { PublicPortal } from './components/PublicPortal';
import { StudentPortal } from './components/StudentPortal';
import { TrainerPortal } from './components/TrainerPortal';
import { useErpStore } from './store/useErpStore';
import { UserRole } from './types/erp';

export default function App() {
  const {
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
  } = useErpStore();

  const [viewPublicOverlay, setViewPublicOverlay] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginRole, setLoginRole] = useState<UserRole | undefined>(undefined);

  const openLogin = (role?: UserRole) => {
    setLoginRole(role);
    setLoginOpen(true);
  };

  const handleLogin = (identifier: string, password: string) => {
    const res = login(identifier, password);
    if (res.ok) {
      setViewPublicOverlay(false);
    }
    return res;
  };

  const handleLogout = () => {
    logout();
    setViewPublicOverlay(false);
  };

  const handleResetDemo = () => {
    resetDemoData();
  };

  const showPublic = !currentUser || viewPublicOverlay;

  return (
    <>
      {showPublic ? (
        <PublicPortal
          notices={state.notices}
          onOpenLogin={(role) => {
            if (currentUser && !role) {
              setViewPublicOverlay(false);
              return;
            }
            openLogin(role);
          }}
        />
      ) : currentUser.role === 'principal' ? (
        <PrincipalPortal
          user={currentUser}
          state={state}
          onLogout={handleLogout}
          onViewPublicSite={() => setViewPublicOverlay(true)}
          onResetDemo={handleResetDemo}
          onAddUser={addUser}
          onRemoveUser={removeUser}
          onPublishNotice={publishNotice}
          onDeleteNotice={deleteNotice}
          onReviewRequest={reviewRequest}
        />
      ) : currentUser.role === 'trainer' ? (
        <TrainerPortal
          user={currentUser}
          state={state}
          onLogout={handleLogout}
          onViewPublicSite={() => setViewPublicOverlay(true)}
          onResetDemo={handleResetDemo}
          onSaveAttendance={saveAttendanceBatch}
          onUpsertMark={upsertMark}
          onCreateAssignment={createAssignment}
          onCreateJkcSession={createJkcSession}
          onToggleJkcCompleted={toggleJkcCompleted}
        />
      ) : (
        <StudentPortal
          user={currentUser}
          state={state}
          onLogout={handleLogout}
          onViewPublicSite={() => setViewPublicOverlay(true)}
          onResetDemo={handleResetDemo}
          onToggleAssignment={toggleAssignmentSubmission}
          onToggleJkcReg={toggleJkcRegistration}
          onPayFee={payFee}
          onSubmitRequest={submitRequest}
        />
      )}

      <LoginModal
        key={loginOpen ? (loginRole ?? 'default') : 'closed'}
        open={loginOpen}
        initialRole={loginRole}
        onClose={() => setLoginOpen(false)}
        onLogin={handleLogin}
      />
    </>
  );
}
