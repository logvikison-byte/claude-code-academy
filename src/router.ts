import { useSyncExternalStore } from 'react'
/** Pages live in the #hash, using only letters, digits and dashes, so links work on any host. */
const read = () => window.location.hash.replace(/^#/, '') || 'home'
const sub = (f: () => void) => { window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }
export const useRoute = () => useSyncExternalStore(sub, read)
export const go = (r: string) => { window.location.hash = r }
