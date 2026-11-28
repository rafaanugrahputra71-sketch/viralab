// Satu sumber angka kuota: rail, KPI Overview, Billing, dan pemakaian job.
export const QUOTA_LIMIT = 2000
export const QUOTA_START = 1240
const QUOTA_KEY = 'viralab.dashboard.quota.v1'
export const QUOTA_EVENT = 'viralab:quota'

function clamp(value: number) {
  return Math.min(QUOTA_LIMIT, Math.max(0, Math.round(value)))
}

export function readQuotaUsed(): number {
  try {
    const raw = window.localStorage.getItem(QUOTA_KEY)
    if (raw === null) return QUOTA_START
    const value = Number(raw)
    if (!Number.isFinite(value)) return QUOTA_START
    return clamp(value)
  } catch {
    // localStorage diblokir atau data rusak: pakai angka awal.
    return QUOTA_START
  }
}

export function writeQuotaUsed(value: number): number {
  const next = clamp(value)
  try {
    window.localStorage.setItem(QUOTA_KEY, String(next))
  } catch {
    // localStorage penuh atau diblokir: state tetap berjalan di memori.
  }
  window.dispatchEvent(new CustomEvent<number>(QUOTA_EVENT, { detail: next }))
  return next
}

export function spendQuota(minutes: number): number {
  return writeQuotaUsed(readQuotaUsed() + minutes)
}

export function resetQuota(): number {
  return writeQuotaUsed(QUOTA_START)
}

export function subscribeQuota(listener: (used: number) => void): () => void {
  const onQuota = (event: Event) => {
    const detail = (event as CustomEvent<number>).detail
    listener(typeof detail === 'number' ? detail : readQuotaUsed())
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === QUOTA_KEY) listener(readQuotaUsed())
  }
  window.addEventListener(QUOTA_EVENT, onQuota)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(QUOTA_EVENT, onQuota)
    window.removeEventListener('storage', onStorage)
  }
}

export function quotaPct(used: number): number {
  return Math.round((used / QUOTA_LIMIT) * 100)
}
