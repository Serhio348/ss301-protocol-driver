const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001";

type ApiEnvelope<T> = {
  ok: boolean;
  snapshot?: T;
  error?: string;
};

export async function fetchSnapshot<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`);
  const payload = (await response.json()) as ApiEnvelope<T>;
  if (!response.ok || !payload.ok || !payload.snapshot) {
    throw new Error(payload.error ?? `Request failed: ${response.status}`);
  }
  return payload.snapshot;
}
