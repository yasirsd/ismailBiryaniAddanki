import { createContext, useContext } from 'react'

// Stable getter. The function identity never changes, so effects that call
// useLenis() do not re-run when Lenis starts or stops.
export const LenisContext = createContext(() => null)

export function useLenis() {
  return useContext(LenisContext)
}
