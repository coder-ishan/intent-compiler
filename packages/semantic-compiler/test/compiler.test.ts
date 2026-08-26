import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compileSemanticDocument, verifyProofs, type SemanticDocument } from '../src/index.ts'

const document: SemanticDocument = {
  version: 1,
  initialState: 'workspace.empty',
  routes: [{ path: '/workspace/northstar', entry: 'app/workspace/[slug]/page.tsx', reachable: true, state: 'workspace.empty' }],
  states: [
    { id: 'workspace.empty', nodes: [{ id: 'document-editor', kind: 'textbox', name: 'Start writing', responsive: [{ viewport: 'mobile', visible: true, reachable: true }] }], transitions: [{ from: 'workspace.empty', action: 'start-writing', to: 'workspace.editing' }] },
    { id: 'workspace.editing', nodes: [{ id: 'invite', kind: 'button', name: 'Invite collaborator' }], transitions: [{ from: 'workspace.editing', action: 'invite-collaborator', to: 'workspace.share' }] },
    { id: 'workspace.share', nodes: [{ id: 'share-dialog', kind: 'dialog', name: 'Share workspace' }], transitions: [] },
  ],
}

test('compiler emits local semantic HTML and graph', () => { const compiled = compileSemanticDocument(document); assert.equal(compiled.issues.length, 0); assert.match(compiled.states[0].html, /data-intent-id="document-editor"/); assert.match(compiled.states[0].html, /aria-label="Start writing"/) })
test('proof engine proves reachability, visibility, and responsive access', () => { const compiled = compileSemanticDocument(document); const results = verifyProofs(compiled, [{ id: 'write', kind: 'reachable', from: 'workspace.empty', action: 'start-writing', maxTransitions: 1 }, { id: 'editor', kind: 'visible', state: 'workspace.empty', node: 'document-editor' }, { id: 'mobile', kind: 'responsive', node: 'document-editor', viewport: 'mobile' }]); assert.deepEqual(results.map((result) => result.status), ['proven', 'proven', 'proven']) })
test('proof engine rejects a path that exceeds its intent boundary', () => { const compiled = compileSemanticDocument(document); const [result] = verifyProofs(compiled, [{ id: 'invite', kind: 'reachable', from: 'workspace.empty', action: 'invite-collaborator', maxTransitions: 1 }]); assert.equal(result.status, 'contradicted') })
test('proof engine detects routes excluded by configuration', () => { const compiled = compileSemanticDocument({ ...document, routes: [{ path: '/hidden', entry: 'app/hidden/page.tsx', reachable: false, excluded: true }] }); const [result] = verifyProofs(compiled, [{ id: 'hidden-route', kind: 'route-reachable', path: '/hidden' }]); assert.equal(result.status, 'contradicted') })
