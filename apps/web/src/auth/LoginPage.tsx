import { type SubmitEvent, useState } from 'react';

type LoginPageProps = {
  onLogin: (email: string, password: string) => Promise<void>;
  sessionExpired: boolean;
};

export function LoginPage({ onLogin, sessionExpired }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await onLogin(email, password);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Login failed.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main>
      <h1>PersonalSpace</h1>
      <p>Your personal space for recipes and more.</p>

      <section>
        <h2>Log in</h2>
        {sessionExpired && <p role="status">Your session expired. Log in again to continue.</p>}

        <form onSubmit={handleSubmit}>
          <label>
            Email
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Logging in...' : 'Log in'}
          </button>
        </form>

        {error && <p role="alert">{error}</p>}
      </section>
    </main>
  );
}
