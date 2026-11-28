import { useCallback, useEffect, useRef, useState } from 'react'

export type Toast = { id: number; message: string }

/**
 * Satu timer untuk semua toast: klik cepat mengganti isi toast dan mengulang
 * hitungan mundur, bukan dibiarkan dipotong timer pesan sebelumnya.
 */
export function useToast(durationMs: number) {
  const [toast, setToast] = useState<Toast | null>(null)
  const timer = useRef<number | null>(null)
  const seq = useRef(0)

  const clear = useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current)
      timer.current = null
    }
  }, [])

  const notify = useCallback(
    (message: string) => {
      clear()
      seq.current += 1
      setToast({ id: seq.current, message })
      timer.current = window.setTimeout(() => {
        timer.current = null
        setToast(null)
      }, durationMs)
    },
    [clear, durationMs],
  )

  useEffect(() => clear, [clear])

  return { toast, notify }
}
