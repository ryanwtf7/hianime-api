export const API_BASE = (
  process.env.NEXT_PUBLIC_API_BASE || 'https://hinime-kappa.vercel.app'
).replace(/\/$/, '');

const ENDPOINT = `${API_BASE}/api/v2`;

interface Envelope<T> {
  success: boolean;
  data?: T;
  message?: string;
}

// Server-side helper: the upstream is occasionally flaky, so a failed request
// resolves to null and the page renders its empty/error state instead of crashing.
export async function apiGet<T>(path: string, revalidate = 300): Promise<T | null> {
  try {
    const res = await fetch(`${ENDPOINT}${path}`, { next: { revalidate } });
    if (!res.ok) return null;
    const json = (await res.json()) as Envelope<T>;
    return json.success && json.data !== undefined ? json.data : null;
  } catch {
    return null;
  }
}

export async function apiGetClient<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${ENDPOINT}${path}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const json = (await res.json()) as Envelope<T>;
    return json.success && json.data !== undefined ? json.data : null;
  } catch {
    return null;
  }
}
