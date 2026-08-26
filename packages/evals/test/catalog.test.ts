import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EVAL_CATALOG } from '../src/catalog.ts'

test('catalog has extensive unique evidence-backed definitions', () => {
  const ids = new Set(EVAL_CATALOG.map((definition) => definition.id))
  assert.equal(ids.size, EVAL_CATALOG.length)
  assert.ok(EVAL_CATALOG.length >= 100)
  for (const definition of EVAL_CATALOG) {
    assert.ok(definition.evidence.length > 0, definition.id)
    assert.ok(definition.runner, definition.id)
    assert.ok(definition.agentFailure.length > 0, definition.id)
    assert.ok(definition.guidance.length > 0, definition.id)
  }
})

test('catalog includes experience, layout, contract, and backend coverage', () => {
  for (const id of ['experience.cognitive-load', 'responsive.horizontal-overflow', 'agent-contract.invented-frontend-enum', 'backend-api.backend-gap', 'performance-cache.cache-invalidation']) assert.ok(EVAL_CATALOG.some((definition) => definition.id === id), id)
})
