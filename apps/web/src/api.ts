export const apiUrl = import.meta.env.VITE_API_URL || '/api';

export class SessionExpiredError extends Error {
  constructor() {
    super('Your session expired. Log in again to continue.');
  }
}

export async function getApiHealth(): Promise<{ status: string }> {
  const response = await fetch(`${apiUrl}/health`);

  if (!response.ok) {
    throw new Error(`API request failed with status ${response.status}`);
  }

  return response.json() as Promise<{ status: string }>;
}
