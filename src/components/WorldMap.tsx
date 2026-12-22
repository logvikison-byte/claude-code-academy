import { Check, Lock } from 'lucide-react'
import { REGIONS, regionState } from '../content/world'
import type { RegionState } from '../content/world'
import { useProgress } from '../store'
import { go } from '../router'
import { Avatar } from './Avatar'
import { Landmark, LANDS, TRAILS } from './Landmarks'

export const STATE_LABEL: Record<RegionState, string> = { locked: 'Locked', open: 'Ready to start', active: 'In progress', complete: 'Completed', planned: 'Not built yet' }
export function WorldMap({ here }: { here?: string }) {
  const p = useProgress()
  return <div className="relative overflow-hidden rounded-[22px]" style={{ background: 'var(--sea)' }}>
    <svg viewBox="0 0 1000 600" className="block w-full" aria-hidden>{LANDS}
      <g fill="none" stroke="#8a6a3c" strokeWidth="4" strokeLinecap="round" strokeDasharray="1 11">{TRAILS.open.map((d) => <path key={d} d={d} />)}</g><g fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 12" opacity=".5">{TRAILS.later.map((d) => <path key={d} d={d} />)}</g>
      {REGIONS.map((r) => { const s = regionState(p, r); return <g key={r.id} transform={`translate(${r.x * 10} ${r.y * 6})`} style={s === 'locked' || s === 'planned' ? { filter: 'grayscale(.75)', opacity: s === 'planned' ? .55 : .8 } : undefined}><Landmark id={r.id} /></g> })}</svg>
    {REGIONS.map((r) => { const s = regionState(p, r), n = r.stops.filter((x) => p.activities[x.id]).length
      return <button key={r.id} onClick={() => go('region-' + r.id)} className="group absolute -translate-x-1/2 -translate-y-full" style={{ left: `${r.x}%`, top: `${r.y + 1}%`, width: '12%', height: '15%' }} aria-label={`${r.name}. ${STATE_LABEL[s]}${r.stops.length ? `, ${n} of ${r.stops.length} done` : ''}`}>
        {here === r.id && <span className="bob absolute bottom-[78%] left-1/2 -ml-3 sm:-ml-5"><Avatar {...p.avatar} size={typeof window !== 'undefined' && window.innerWidth < 700 ? 24 : 40} /></span>}
        <span className="absolute top-full left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-card px-1.5 py-0.5 text-[13px] leading-tight font-semibold whitespace-nowrap shadow-sm transition-colors group-hover:bg-wash sm:px-2.5 sm:py-1" style={{ color: s === 'planned' ? 'var(--soft)' : 'var(--ink)' }}>
          {s === 'locked' && <Lock size={12} />}{s === 'complete' && <Check size={13} className="text-good" strokeWidth={3} />}<span className="lg:hidden">{r.short}</span><span className="hidden lg:inline">{r.name}</span>{s === 'active' && <span className="hidden text-clay sm:inline">{n}/{r.stops.length}</span>}</span></button> })}
  </div>
}
/** The welcome picture: the island filling its panel, with nothing to press. */
export const Vista = () => <svg viewBox="0 0 1000 600" preserveAspectRatio="xMinYMid slice" className="h-full w-full" aria-hidden><rect x="-500" y="-500" width="2000" height="1600" fill="var(--sea)" />{LANDS}<path d={TRAILS.open[0] + TRAILS.open[1] + TRAILS.open[2]} fill="none" stroke="#8a6a3c" strokeWidth="4" strokeLinecap="round" strokeDasharray="1 11" />{REGIONS.map((r) => <g key={r.id} transform={`translate(${r.x * 10} ${r.y * 6})`}><Landmark id={r.id} /></g>)}</svg>
