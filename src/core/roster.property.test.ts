import { describe, it } from 'vitest'
import * as fc from 'fast-check'
import { parseCsv, serializeCsv, parseJson, serializeJson, validateRoster } from './roster.js'

// ---------------------------------------------------------------------------
// Arbitraries
// ---------------------------------------------------------------------------

/** Non-empty string that may contain commas, double-quotes, and non-ASCII chars */
const arbRichString = fc.oneof(
  fc.string({ minLength: 1, maxLength: 40 }),
  // Names with commas
  fc.tuple(fc.string({ minLength: 1, maxLength: 20 }), fc.string({ minLength: 1, maxLength: 20 }))
    .map(([a, b]) => `${a}, ${b}`),
  // Names with double-quotes
  fc.string({ minLength: 1, maxLength: 20 }).map(s => `${s} "nickname"`),
  // Non-ASCII
  fc.string({ unit: 'binary', minLength: 1, maxLength: 20 })
    .filter(s => s.trim().length > 0),
)

const arbMember = fc.record({
  id:      fc.uuid(),
  name:    arbRichString,
  phone:   fc.stringMatching(/^555-01\d{2}$/),
  canCall: fc.boolean(),
  note:    fc.option(fc.string({ minLength: 1, maxLength: 80 }), { nil: undefined }),
})

/** Valid roster: 1–80 members with unique ids */
const arbRoster = fc.array(arbMember, { minLength: 1, maxLength: 80 })
  .map(members => {
    // Deduplicate by id (keep last occurrence per id)
    const seen = new Map<string, typeof members[0]>()
    for (const m of members) seen.set(m.id, m)
    return [...seen.values()]
  })
  .filter(members => members.length >= 1)

// ---------------------------------------------------------------------------
// P8: CSV round-trip
// ---------------------------------------------------------------------------

describe('P8 – CSV round-trip', () => {
  it('parseCsv(serializeCsv(roster)) deep-equals roster for any valid roster', () => {
    fc.assert(
      fc.property(arbRoster, roster => {
        // Only test rosters that pass validation
        const valid = validateRoster(roster)
        if (!valid.ok) return

        const csv = serializeCsv(roster)
        const result = parseCsv(csv)

        if (!result.ok) {
          throw new Error(`parseCsv failed: ${JSON.stringify(result.error)}\nCSV:\n${csv}`)
        }

        const roundTripped = result.value
        if (roundTripped.length !== roster.length) {
          throw new Error(`Length mismatch: expected ${roster.length}, got ${roundTripped.length}`)
        }

        for (let i = 0; i < roster.length; i++) {
          const orig = roster[i]
          const rt   = roundTripped[i]
          if (rt.id !== orig.id || rt.name !== orig.name || rt.phone !== orig.phone || rt.canCall !== orig.canCall) {
            throw new Error(
              `Member[${i}] mismatch:\n  expected: ${JSON.stringify(orig)}\n  got:      ${JSON.stringify(rt)}`
            )
          }
          // note: only compare if either has it
          const origNote = orig.note ?? undefined
          const rtNote   = rt.note   ?? undefined
          if (origNote !== rtNote) {
            throw new Error(`Member[${i}].note mismatch: expected ${origNote}, got ${rtNote}`)
          }
        }
      }),
      { numRuns: 200 },
    )
  })
})

// ---------------------------------------------------------------------------
// P9: JSON round-trip
// ---------------------------------------------------------------------------

describe('P9 – JSON round-trip', () => {
  it('parseJson(serializeJson(roster)) deep-equals roster for any valid roster', () => {
    fc.assert(
      fc.property(arbRoster, roster => {
        const valid = validateRoster(roster)
        if (!valid.ok) return

        const json = serializeJson(roster)
        const result = parseJson(json)

        if (!result.ok) {
          throw new Error(`parseJson failed: ${JSON.stringify(result.error)}`)
        }

        const roundTripped = result.value
        if (roundTripped.length !== roster.length) {
          throw new Error(`Length mismatch: expected ${roster.length}, got ${roundTripped.length}`)
        }

        for (let i = 0; i < roster.length; i++) {
          const orig = roster[i]
          const rt   = roundTripped[i]
          if (JSON.stringify(orig) !== JSON.stringify(rt)) {
            throw new Error(
              `Member[${i}] mismatch:\n  expected: ${JSON.stringify(orig)}\n  got:      ${JSON.stringify(rt)}`
            )
          }
        }
      }),
      { numRuns: 200 },
    )
  })
})

// ---------------------------------------------------------------------------
// Validation property: injected duplicate always fails
// ---------------------------------------------------------------------------

describe('validateRoster property', () => {
  it('rejects any roster with an injected duplicate id', () => {
    fc.assert(
      fc.property(arbRoster, roster => {
        if (roster.length === 0) return
        const dup = { ...roster[0], name: 'Duplicate' }
        const withDup = [...roster, dup]
        const result = validateRoster(withDup)
        if (result.ok) {
          throw new Error('Should have failed with duplicate id')
        }
      }),
      { numRuns: 200 },
    )
  })

  it('rejects any roster with an injected empty name', () => {
    fc.assert(
      fc.property(arbRoster, roster => {
        const withEmpty = roster.map((m, i) => i === 0 ? { ...m, name: '' } : m)
        const result = validateRoster(withEmpty)
        if (result.ok) {
          throw new Error('Should have failed with empty name')
        }
      }),
      { numRuns: 100 },
    )
  })
})
