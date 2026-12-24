import { describe, expect, test } from 'bun:test'
import { avatarSrc, avatarSvg } from '../app/utils/avatar'

const ids = Array.from({ length: 2000 }, (_, index) => index + 1)

describe('avatars', () => {
  test('one user always gets the same picture', () => {
    expect(avatarSvg(42)).toBe(avatarSvg(42))
    expect(avatarSrc(42).startsWith('data:image/svg+xml;utf8,')).toBe(true)
  })

  test('the demo accounts look different from each other', () => {
    expect(new Set(ids.map(avatarSvg)).size).toBeGreaterThan(1950)
  })

  test('every picture is complete', () => {
    for (const id of ids) {
      const svg = avatarSvg(id)
      expect(svg.startsWith('<svg')).toBe(true)
      expect(svg.endsWith('</svg>')).toBe(true)
      expect(svg).not.toContain('undefined')
    }
  })
})
