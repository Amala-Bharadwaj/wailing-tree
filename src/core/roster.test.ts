import { describe, it, expect } from 'vitest'
import { validateRoster, parseCsv, serializeCsv, parseJson, serializeJson } from './roster.js'
import type { Member } from './model.js'

// ---------------------------------------------------------------------------
// Test fixtures
// ---------------------------------------------------------------------------

function member(overrides: Partial<Member> & Pick<Member, 'id'>): Member {
  return { name: 'Alice', phone: '555-0101', canCall: true, ...overrides }
}

// ---------------------------------------------------------------------------
// validateRoster
// ---------------------------------------------------------------------------

describe('validateRoster', () => {
  it('accepts a valid roster', () => {
    const result = validateRoster([
      member({ id: 'a' }),
      member({ id: 'b', canCall: false }),
    ])
    expect(result.ok).toBe(true)
  })

  it('rejects a member with an empty id', () => {
    const result = validateRoster([member({ id: '' })])
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.kind).toBe('InvalidMemberError')
  })

  it('rejects a member with an empty name', () => {
    const result = validateRoster([{ id: 'x', name: '', phone: '555-0101', canCall: true }])
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error.kind).toBe('InvalidMemberError')
      expect((result.error as { kind: string; field: string }).field).toBe('name')
    }
  })

  it('rejects a member with an empty phone', () => {
    const result = validateRoster([{ id: 'x', name: 'Bob', phone: '', canCall: true }])
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error.kind).toBe('InvalidMemberError')
      expect((result.error as { kind: string; field: string }).field).toBe('phone')
    }
  })

  it('rejects duplicate ids', () => {
    const result = validateRoster([member({ id: 'dup' }), member({ id: 'dup' })])
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.kind).toBe('DuplicateIdError')
  })
})

// ---------------------------------------------------------------------------
// parseCsv / serializeCsv
// ---------------------------------------------------------------------------

describe('parseCsv', () => {
  it('parses a minimal valid CSV', () => {
    const csv = 'id,name,phone,canCall\r\na1,Alice,555-0101,true\r\n'
    const result = parseCsv(csv)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value).toHaveLength(1)
      expect(result.value[0]).toMatchObject({ id: 'a1', name: 'Alice', canCall: true })
    }
  })

  it('parses a name containing a comma when quoted', () => {
    const csv = 'id,name,phone,canCall\r\nb1,"Smith, Jr.",555-0102,false\r\n'
    const result = parseCsv(csv)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.value[0].name).toBe('Smith, Jr.')
  })

  it('parses a name containing a double-quote when escaped', () => {
    const csv = 'id,name,phone,canCall\r\nc1,"He said ""hi""",555-0103,true\r\n'
    const result = parseCsv(csv)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.value[0].name).toBe('He said "hi"')
  })

  it('parses a non-ASCII name', () => {
    const csv = 'id,name,phone,canCall\r\nd1,Björn Ångström,555-0104,yes\r\n'
    const result = parseCsv(csv)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.value[0].name).toBe('Björn Ångström')
  })

  it('parses canCall values: 1/0/yes/no', () => {
    const csv = 'id,name,phone,canCall\r\ne1,E,555-0105,1\r\ne2,F,555-0106,0\r\ne3,G,555-0107,yes\r\ne4,H,555-0108,no\r\n'
    const result = parseCsv(csv)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value.map(m => m.canCall)).toEqual([true, false, true, false])
    }
  })

  it('returns ParseError for missing required header column', () => {
    const csv = 'id,name,phone\r\nx1,X,555-0109\r\n'
    const result = parseCsv(csv)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.kind).toBe('ParseError')
  })

  it('returns ParseError for unparseable canCall value', () => {
    const csv = 'id,name,phone,canCall\r\nf1,F,555-0110,maybe\r\n'
    const result = parseCsv(csv)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error.kind).toBe('ParseError')
      expect((result.error as { field: string }).field).toBe('canCall')
    }
  })

  it('handles optional note column', () => {
    const csv = 'id,name,phone,canCall,note\r\ng1,G,555-0111,true,backup lead\r\n'
    const result = parseCsv(csv)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.value[0].note).toBe('backup lead')
  })

  it('returns empty roster for empty CSV', () => {
    const result = parseCsv('')
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.value).toHaveLength(0)
  })
})

describe('serializeCsv', () => {
  it('round-trips a simple roster', () => {
    const roster: Member[] = [
      { id: 'a', name: 'Alice', phone: '555-0101', canCall: true },
      { id: 'b', name: 'Bob',   phone: '555-0102', canCall: false },
    ]
    const csv = serializeCsv(roster)
    const result = parseCsv(csv)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.value).toEqual(roster)
  })

  it('round-trips a name with commas and quotes', () => {
    const roster: Member[] = [
      { id: 'x', name: 'O\'Brien, "The Boss"', phone: '555-0199', canCall: true },
    ]
    const result = parseCsv(serializeCsv(roster))
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.value[0].name).toBe(roster[0].name)
  })
})

// ---------------------------------------------------------------------------
// parseJson / serializeJson
// ---------------------------------------------------------------------------

describe('parseJson', () => {
  it('parses a valid JSON array', () => {
    const json = JSON.stringify([{ id: 'a', name: 'Alice', phone: '555-0101', canCall: true }])
    const result = parseJson(json)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.value[0].id).toBe('a')
  })

  it('returns ParseError for invalid JSON', () => {
    const result = parseJson('not json')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.kind).toBe('ParseError')
  })

  it('returns ParseError for non-array JSON', () => {
    const result = parseJson('{"id":"a"}')
    expect(result.ok).toBe(false)
  })

  it('returns ParseError for element missing required field', () => {
    const result = parseJson('[{"id":"a","name":"Alice","canCall":true}]')
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error.kind).toBe('ParseError')
      expect((result.error as { field: string }).field).toBe('phone')
    }
  })

  it('returns ParseError when canCall is not boolean', () => {
    const result = parseJson('[{"id":"a","name":"A","phone":"555-0101","canCall":"yes"}]')
    expect(result.ok).toBe(false)
  })
})

describe('serializeJson', () => {
  it('round-trips a roster', () => {
    const roster: Member[] = [
      { id: 'a', name: 'Alice', phone: '555-0101', canCall: true },
      { id: 'b', name: 'Björn', phone: '555-0102', canCall: false, note: 'Note' },
    ]
    const result = parseJson(serializeJson(roster))
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.value).toEqual(roster)
  })
})
