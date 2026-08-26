import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { diffFrontendMaps, mapFrontendPath } from '../src/frontend-map.ts'

test('maps JSX hierarchy, props, and source offsets', async () => {
  const root = await mkdtemp(join(tmpdir(), 'intent-map-'))
  await writeFile(join(root, 'App.tsx'), 'export function App(){ return <main><button aria-label="Invite">Invite</button></main> }')
  const map = await mapFrontendPath(root)
  assert.equal(map.files[0]?.roots[0]?.name, 'main')
  assert.equal(map.files[0]?.roots[0]?.children[0]?.props['aria-label'], '"Invite"')
  assert.ok(map.files[0]?.roots[0]?.sourceOffset.end)
})

test('diffs changed JSX props without rendering a browser', async () => {
  const root = await mkdtemp(join(tmpdir(), 'intent-diff-'))
  const file = join(root, 'App.tsx')
  await writeFile(file, 'export function App(){ return <button>Invite</button> }')
  const before = await mapFrontendPath(root)
  await writeFile(file, 'export function App(){ return <button aria-label="Invite collaborator">Invite</button> }')
  const after = await mapFrontendPath(root)
  const diff = diffFrontendMaps(before, after)
  assert.equal(diff.changed.length, 1)
  assert.deepEqual(diff.changed[0]?.changes, ['props'])
})
