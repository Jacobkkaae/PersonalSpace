import { useState } from 'react';
import { NavLink, Outlet } from 'react-router';

import './AppLayout.css';

type AppLayoutProps = {
  onLogout: () => Promise<void>;
};

export function AppLayout({ onLogout }: AppLayoutProps) {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  async function handleLogout() {
    setLogoutError(null);
    setIsLoggingOut(true);

    try {
      await onLogout();
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Logout failed.');
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>PersonalSpace</h1>
        <nav aria-label="Main">
          <NavLink to="/recipes">Recipes</NavLink>
        </nav>
        <button
          type="button"
          className="secondary-button"
          disabled={isLoggingOut}
          onClick={handleLogout}
        >
          {isLoggingOut ? 'Logging out…' : 'Log out'}
        </button>
      </header>
      {logoutError && (
        <p className="error-message" role="alert">
          {logoutError}
        </p>
      )}
      <main>
        <Outlet />
      </main>
    </div>
  );
}
