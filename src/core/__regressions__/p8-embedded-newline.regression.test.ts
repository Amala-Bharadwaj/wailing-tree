/**
 * Regression tests pinned from shrunk property-test counterexamples.
 * Never delete these.
 *
 * P8 counterexample: name containing embedded newline (\n) caused parseCsv
 * to split the CSV row mid-field, then read the remainder as a new row
 * with the canCall column missing (reading "undefined" as the value).
 *
 * Seed: -2102814548
 * Path: 35:1:2:2:2:2:4:7:8:7:7:7:7:7:7:7:7:6:6:6:7:6:6:6:6:7:7:7:7:7:7:7:7
 */

import { describe, it, expect } from 'vitest'
import { parseCsv, serializeCsv } from '../roster.js'
import type { Member } from '../model.js'

describe('regression: P8 shrunk counterexample - embedded newline in name', () => {
  it('round-trips a roster where a member name contains a newline character', () => {
    const roster: Member[] = [
      {
        id:      '00000000-0000-1000-8000-000000000000',
        name:    '\n\u0000',
        phone:   '555-0100',
        canCall: false,
      },
      {
        id:      '00000000-0000-1000-8000-000000000001',
        name:    ' ,  ',
        phone:   '555-0100',
        canCall: false,
      },
    ]

    const csv = serializeCsv(roster)
    const result = parseCsv(csv)
    expect(result.ok).toBe(true)
    if (!result.ok) return

    expect(result.value).toHaveLength(2)
    expect(result.value[0].name).toBe('\n\u0000')
    expect(result.value[1].name).toBe(' ,  ')
    expect(result.value[0].canCall).toBe(false)
    expect(result.value[1].canCall).toBe(false)
  })
})
