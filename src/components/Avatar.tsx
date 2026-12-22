export const COLORS = [['#d9774f', '#b4532f', 'Clay'], ['#7fa467', '#5b7f4a', 'Moss'], ['#6ba3b5', '#3f6f86', 'Tide'], ['#e0b04c', '#b8862b', 'Honey'], ['#b58aa6', '#8a5a78', 'Plum'], ['#8f8f98', '#62626c', 'Slate']] as const
export const EYES = ['Bright', 'Sleepy', 'Glasses']
export const HATS: Record<string, string> = { none: 'No hat', cap: 'Village cap', helmet: 'Guard helmet', crown: 'Key keeper crown', leaf: 'Peace leaf', beret: 'Maker beret', wizard: 'Golem breaker hat', star: 'Week star', detective: 'Detective hat', hardhat: 'Hard hat' }
/** Pip, the learner's travelling companion. */
export function Avatar({ color, eyes, hat, size = 64 }: { color: number; eyes: number; hat: string; size?: number }) {
  const [a, b] = COLORS[color] ?? COLORS[0]
  return <svg viewBox="0 0 100 110" width={size} height={size * 1.1} aria-hidden>
    <ellipse cx="50" cy="104" rx="27" ry="4" fill="#000" opacity=".12" />
    <path d="M33 92v10M65 92v10" stroke={b} strokeWidth="9" strokeLinecap="round" />
    <path d="M50 28c25 0 33 18 33 38S72 98 50 98 17 86 17 66s8-38 33-38Z" fill={a} />
    <path d="M60 29c17 4 23 20 23 37 0 20-11 32-33 32-6 0-11-1-15-2.600 26 1 33-16 33-34 0-13-3-24-8-32Z" fill={b} opacity=".55" />
    <ellipse cx="46" cy="76" rx="17" ry="14" fill="#fff" opacity=".3" />
    <path d="M18 62c-8 3-10 10-7 15M82 62c8 3 10 10 7 15" stroke={b} strokeWidth="8" strokeLinecap="round" fill="none" />
    {eyes === 1 ? <path d="M33 56q5 5 10 0M55 56q5 5 10 0" stroke="#2a1a12" strokeWidth="3.500" fill="none" strokeLinecap="round" /> : <><circle cx="38" cy="54" r="5" fill="#2a1a12" /><circle cx="60" cy="54" r="5" fill="#2a1a12" /><circle cx="39.500" cy="52.500" r="1.600" fill="#fff" /><circle cx="61.500" cy="52.500" r="1.600" fill="#fff" /></>}
    {eyes === 2 && <g fill="none" stroke="#2a1a12" strokeWidth="2.500"><circle cx="38" cy="54" r="9.500" /><circle cx="60" cy="54" r="9.500" /><path d="M47.500 54h3" /></g>}
    <path d="M43 66q6 6 12 0" stroke="#2a1a12" strokeWidth="3" fill="none" strokeLinecap="round" />
    {hat === 'cap' && <><path d="M28 34q2-20 23-20t22 20Z" fill="#3f6f86" /><path d="M66 30q18 0 22 8-12 0-22-3Z" fill="#2f5568" /></>}
    {hat === 'helmet' && <><path d="M26 40q0-28 24-28t24 28Z" fill="#aab2b8" /><path d="M50 12q24 0 24 28H58Z" fill="#838d95" /><path d="M24 38h52v6H24z" fill="#6c767e" /><path d="M46 4h8v14h-8z" fill="#b4532f" /></>}
    {hat === 'crown' && <path d="M29 34 26 12l12 10L50 7l12 15 12-10-3 22Z" fill="#e0b04c" stroke="#a87112" strokeWidth="2" strokeLinejoin="round" />}
    {hat === 'leaf' && <><path d="M50 30Q46 10 66 4q6 18-16 26Z" fill="#7fa467" /><path d="M50 30Q55 16 63 8" stroke="#41672f" strokeWidth="2" fill="none" /></>}
    {hat === 'beret' && <><path d="M22 34q0-20 32-20t26 14q-2 8-58 6Z" fill="#8a5a78" /><path d="M55 15l3-7" stroke="#8a5a78" strokeWidth="4" strokeLinecap="round" /></>}
    {hat === 'wizard' && <><path d="M32 34 56 0l12 34Z" fill="#5a5f9c" /><path d="M56 0l12 34H56Z" fill="#454a80" /><ellipse cx="50" cy="35" rx="32" ry="6" fill="#454a80" /><circle cx="50" cy="22" r="2.500" fill="#e0b04c" /></>}
    {hat === 'detective' && <><path d="M26 36q0-26 24-26t24 26Z" fill="#a08560" /><path d="M50 10q24 0 24 26H60Z" fill="#7d6544" /><path d="M34 14v20M50 10v24M64 14v20M28 26h44" stroke="#6a5334" strokeWidth="1.500" opacity=".7" /><path d="M14 40q12-9 24-6L30 42ZM86 40q-12-9-24-6l8 8Z" fill="#8a6f49" /><path d="M44 8q6-7 12 0" stroke="#b4532f" strokeWidth="4" fill="none" strokeLinecap="round" /></>}
    {hat === 'hardhat' && <><path d="M26 34q0-24 24-24t24 24Z" fill="#e0b04c" /><path d="M50 10q24 0 24 24H60Z" fill="#b8862b" /><path d="M46 7h8v27h-8z" fill="#f0cc78" /><path d="M20 34h60q2 7-4 7H24q-6 0-4-7Z" fill="#c9962f" /></>}
    {hat === 'star' && <path d="m50 2 5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1Z" fill="#e0b04c" stroke="#a87112" strokeWidth="1.500" />}
  </svg>
}
