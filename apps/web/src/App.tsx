import { useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';

import { AppLayout } from './AppLayout';
import { getCurrentUser, login, logout } from './auth';
import { LoginPage } from './auth/LoginPage';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { RecipePage } from './recipes/RecipePage';
import type { RecipeDraft } from './recipes/recipeDraft';

type User = {
  id: string;
  email: string;
};

type InterruptedSession = {
  userId: string;
  pathname: string;
  draft?: RecipeDraft;
};

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [interrupted, setInterrupted] = useState<InterruptedSession | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [sessionError, setSessionError] = useState(false);

  const location = useLocation();

  const handleSessionExpired = useCallback(
    (draft?: RecipeDraft) => {
      if (!user) return;
      setInterrupted({ userId: user.id, pathname: location.pathname, draft });
      setUser(null);
    },
    [user, location.pathname],
  );

  // Keep the draft only through reauthentication and the resumed form.
  useEffect(() => {
    if (user && location.pathname !== '/login' && location.pathname !== interrupted?.pathname) {
      setInterrupted(null);
    }
  }, [user, location.pathname, interrupted]);

  useEffect(() => {
    let active = true;

    getCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch(() => {
        if (active) setSessionError(true);
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleLogin(email: string, password: string) {
    const result = await login(email, password);
    if (interrupted?.userId !== result.user.id) setInterrupted(null);
    setUser(result.user);
  }

  async function handleLogout() {
    await logout();
    setInterrupted(null);
    setUser(null);
  }

  if (checkingSession) {
    return <p>Checking login session...</p>;
  }

  if (sessionError) {
    return (
      <main>
        <h1>PersonalSpace</h1>
        <p role="alert">Could not check the current login session.</p>
        <button onClick={() => window.location.reload()}>Try again</button>
      </main>
    );
  }

  const from = location.state?.from;
  const returnTo =
    from?.pathname === '/recipes' || from?.pathname?.startsWith('/recipes/') ? from : '/recipes';

  const recipePage = (
    <RecipePage
      onSessionExpired={handleSessionExpired}
      restoredDraft={
        interrupted && interrupted.userId === user?.id && interrupted.pathname === location.pathname
          ? interrupted.draft
          : undefined
      }
    />
  );

  return (
    <Routes>
      <Route path="/" element={<Navigate to={user ? '/recipes' : '/login'} replace />} />

      <Route
        path="/login"
        element={
          user ? (
            <Navigate to={returnTo} replace />
          ) : (
            <LoginPage onLogin={handleLogin} sessionExpired={!!interrupted} />
          )
        }
      />

      <Route element={<ProtectedRoute isAuthenticated={user !== null} />}>
        <Route element={<AppLayout onLogout={handleLogout} />}>
          <Route path="/recipes">
            <Route index element={recipePage} />
            <Route path="new" element={recipePage} />
            <Route path=":id" element={recipePage} />
            <Route path=":id/edit" element={recipePage} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<h1>404 — Page not found</h1>} />
    </Routes>
  );
}
