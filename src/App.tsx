import { useState } from 'react';
import { ChangePassword } from './components/ChangePassword';
import { LoginModal } from './components/LoginModal';
import { PrincipalPortal } from './components/PrincipalPortal';
import { PublicPortal } from './components/PublicPortal';
import { StudentPortal } from './components/StudentPortal';
import { TrainerPortal } from './components/TrainerPortal';
import { useErpStore } from './store/useErpStore';

export default function App() {
  const store = useErpStore();
  const { state, currentUser, loading, error } = store;

  const [viewPublicOverlay, setViewPublicOverlay] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);

  const handleLogin = async (email: string, password: string) => {
    const failure = await store.login(email, password);
    if (!failure) setViewPublicOverlay(false);
    return failure;
  };

  const handleLogout = () => {
    setViewPublicOverlay(false);
    setPasswordOpen(false);
    void store.logout();
  };

  const portalProps = {
    state,
    store,
    onLogout: handleLogout,
    onViewPublicSite: () => setViewPublicOverlay(true),
    onChangePassword: () => setPasswordOpen(true),
  };

  return (
    <>
      {currentUser?.mustChangePassword ? (
        <ChangePassword required onSave={store.changePassword} onClose={() => {}} onLogout={handleLogout} />
      ) : !currentUser || viewPublicOverlay ? (
        <PublicPortal
          notices={state.notices}
          onOpenLogin={() => (currentUser ? setViewPublicOverlay(false) : setLoginOpen(true))}
        />
      ) : currentUser.role === 'principal' ? (
        <PrincipalPortal key={currentUser.id} user={currentUser} {...portalProps} />
      ) : currentUser.role === 'trainer' ? (
        <TrainerPortal key={currentUser.id} user={currentUser} {...portalProps} />
      ) : (
        <StudentPortal key={currentUser.id} user={currentUser} {...portalProps} />
      )}

      {passwordOpen && currentUser && !currentUser.mustChangePassword && (
        <ChangePassword
          required={false}
          onSave={store.changePassword}
          onClose={() => setPasswordOpen(false)}
          onLogout={handleLogout}
        />
      )}

      {loginOpen && <LoginModal onClose={() => setLoginOpen(false)} onLogin={handleLogin} />}

      {loading && !currentUser && (
        <div role="status" className="fixed bottom-4 left-4 z-50 px-4 py-2 text-xs text-white bg-[#1B365D] rounded-md">
          Loading…
        </div>
      )}

      {error && (
        <div role="alert" className="fixed bottom-4 inset-x-4 z-50 mx-auto max-w-xl px-4 py-3 text-sm text-[#8B1E24] bg-[#FDF3F3] border border-[#8B1E24]/30 rounded-md flex justify-between gap-4">
          <span>{error}</span>
          <button type="button" onClick={store.dismissError} className="text-xs underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}
    </>
  );
}
