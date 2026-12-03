const BASE: string = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('token')
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  })
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    const message =
      body?.erreur?.message ||
      (Array.isArray(body?.detail) ? body.detail.map((d: any) => d.msg).join(', ') : body?.detail) ||
      body?.message ||
      `Erreur HTTP ${res.status}`
    const err = new Error(message) as Error & { code?: string; status: number; details?: any }
    err.code = body?.erreur?.code || 'ERREUR'
    err.status = res.status
    err.details = body?.erreur?.details
    throw err
  }
  return res.status === 204 ? (undefined as T) : res.json()
}
