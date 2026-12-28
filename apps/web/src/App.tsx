import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';

import { AppLayout } from './AppLayout';
import { getCurrentUser, login, logout } from './auth';
import { LoginPage } from './auth/LoginPage';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { RecipePage } from './recipes/RecipePage';

type User = {
  id: string;
  email: string;
};

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [sessionError, setSessionError] = useState(false);

  const location = useLocation();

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
    setUser(result.user);
  }

  async function handleLogout() {
    await logout();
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

  return (
    <Routes>
      <Route path="/" element={<Navigate to={user ? '/recipes' : '/login'} replace />} />

      <Route
        path="/login"
        element={user ? <Navigate to={returnTo} replace /> : <LoginPage onLogin={handleLogin} />}
      />

      <Route element={<ProtectedRoute isAuthenticated={user !== null} />}>
        <Route element={<AppLayout onLogout={handleLogout} />}>
          <Route path="/recipes">
            <Route index element={<RecipePage />} />
            <Route path="new" element={<RecipePage />} />
            <Route path=":id" element={<RecipePage />} />
            <Route path=":id/edit" element={<RecipePage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<h1>404 — Page not found</h1>} />
    </Routes>
  );
}
