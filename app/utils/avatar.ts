/**
 * Drawn avatars for the demo accounts. A picture is built from the user id alone, so one person looks the same
 * on every page and nothing is stored or fetched. The features are random on purpose: names do not choose them.
 */
const BACKGROUNDS = ['#dbe7f6', '#e3efd9', '#f9e4cf', '#f3dbe6', '#e6def5', '#d6eeee', '#f7edc4', '#e4e7ec']
const SKINS = ['#f6d3b3', '#eec19c', '#d9a279', '#b97f56', '#8d5a3b', '#f2c9a5']
const HAIR = ['#2b2118', '#4a2f1d', '#7a4a24', '#b5782f', '#d9b36c', '#8b8d92', '#a8432a', '#1d2430']
const SHIRTS = ['#496b9e', '#4f8a6e', '#b4684f', '#7b5ea7', '#c28a2c', '#3f7f91', '#a64d6b', '#56606d']

/** Hair is drawn in two layers: what falls behind the head and what sits on top of it. */
const HAIR_STYLES: { back?: string; front?: string }[] = [
  { front: 'M18 27c0-11 6-16 14-16s14 5 14 16c-3-6-8-8-14-8s-11 2-14 8z' },
  { front: 'M18 29c-1-12 6-18 15-18 8 0 14 6 13 17-3-5-5-9-8-10-5 4-12 5-18 5z' },
  {
    back: 'M16 46V27c0-11 7-17 16-17s16 6 16 17v19z',
    front: 'M19 26c3-8 8-9 13-9s10 1 13 9c-6-2-9-4-13-8-3 4-7 7-13 8z',
  },
  {
    back: 'M32 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14z',
    front: 'M18 28c0-11 6-16 14-16s14 5 14 16c-4-7-8-9-14-9s-10 2-14 9z',
  },
  {
    front:
      'M18 29a6 6 0 0 1-1-10 7 7 0 0 1 7-8 8 8 0 0 1 12-2 8 8 0 0 1 9 6 6 6 0 0 1 1 13c0-6-3-9-7-9-6 2-12 2-17 0-3 2-4 6-4 10z',
  },
  {
    back: 'M17 38c-2-17 3-28 15-28s17 11 15 28l-7 2H24z',
    front: 'M19 27c1-9 6-12 13-12 8 0 13 4 13 12-10 0-18-2-21-6-1 3-3 5-5 6z',
  },
  { front: 'M19 24c2-8 7-11 13-11s11 3 13 11c-4-3-8-4-13-4s-9 1-13 4z' },
  {},
]
const MOUTHS = [
  '<path d="M26 36q6 5 12 0" fill="none" stroke="#5b2e2e" stroke-width="2" stroke-linecap="round"/>',
  '<path d="M26 35q6 8 12 0z" fill="#5b2e2e"/>',
  '<path d="M27 37q5 2 10 0" fill="none" stroke="#5b2e2e" stroke-width="2" stroke-linecap="round"/>',
]
const GLASSES =
  '<g fill="none" stroke="#202a35" stroke-width="1.4"><circle cx="26" cy="29" r="4.6"/><circle cx="38" cy="29" r="4.6"/><path d="M30.6 29h2.8"/></g>'

/** A small seeded generator (mulberry32), so neighbouring ids still look unrelated. */
function randomFrom(seed: number) {
  let state = Math.imul(seed + 1, 0x9e3779b1) >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let value = Math.imul(state ^ (state >>> 15), state | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

export function avatarSvg(userId: number): string {
  const random = randomFrom(userId)
  const pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)]!
  const background = pick(BACKGROUNDS)
  const skin = pick(SKINS)
  const hair = pick(HAIR)
  const shirt = pick(SHIRTS)
  const style = pick(HAIR_STYLES)
  const mouth = pick(MOUTHS)
  const glasses = random() < 0.22 ? GLASSES : ''
  const layer = (path?: string) => (path ? `<path d="${path}" fill="${hair}"/>` : '')
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">' +
    `<rect width="64" height="64" fill="${background}"/>` +
    layer(style.back) +
    `<path d="M10 64c1-13 10-18 22-18s21 5 22 18z" fill="${shirt}"/>` +
    `<path d="M27 40h10v8q-5 4-10 0z" fill="${skin}"/>` +
    `<g fill="${skin}"><circle cx="19" cy="30" r="3.4"/><circle cx="45" cy="30" r="3.4"/><ellipse cx="32" cy="29" rx="13.5" ry="15"/></g>` +
    layer(style.front) +
    '<g fill="#202a35"><circle cx="26" cy="29" r="1.8"/><circle cx="38" cy="29" r="1.8"/></g>' +
    mouth +
    glasses +
    '</svg>'
  )
}

export const avatarSrc = (userId: number) => `data:image/svg+xml;utf8,${encodeURIComponent(avatarSvg(userId))}`
