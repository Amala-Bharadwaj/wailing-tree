/**
 * Regression tests pinned from shrunk property-test counterexamples.
 * Never delete these.
 *
 * P1 counterexample: a roster with 1 root caller and 12 non-callers, k=2.
 * With only 1 caller having capacity k=2, the tree can hold max 3 members
 * (root + 2 non-caller leaves). buildTree correctly returns
 * InsufficientCapacityError when non-callers exceed remaining caller slots.
 *
 * Seed: 988260771
 * Path: 6:421:0:0:...(shortened)
 */

import { describe, it, expect } from 'vitest'
import { buildTree } from '../tree.js'
import type { Member } from '../model.js'

describe('regression: P1 shrunk counterexample — insufficient capacity', () => {
  it('buildTree returns InsufficientCapacityError when 1 caller cannot accommodate all non-callers', () => {
    const members: Member[] = [
      { id: 'ca6409f3-8575-53a4-8000-00041a90e8b0', name: ' ', phone: '555-0100', canCall: true },
      { id: 'd834fd1a-eb68-4411-8000-001cffffffee', name: ' ', phone: '555-0100', canCall: false },
      { id: '00000000-001d-1000-8000-001dfffffff7', name: ' ', phone: '555-0100', canCall: false },
      { id: '0000001f-9649-5022-97e6-d939fffffff1', name: ' ', phone: '555-0100', canCall: false },
      { id: '0000001d-d6d9-20dc-8000-000800000019', name: ' ', phone: '555-0100', canCall: false },
      { id: '0000000c-ab66-51be-8000-000200000017', name: ' ', phone: '555-0100', canCall: false },
    ]

    const result = buildTree(members, 2, 'ca6409f3-8575-53a4-8000-00041a90e8b0')
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error.kind).toBe('InsufficientCapacityError')
    }
  })
})
