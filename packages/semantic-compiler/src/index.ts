export type Viewport = { name: string; width: number; height: number }
export type ResponsiveState = { viewport: string; visible?: boolean; reachable?: boolean }
export type SemanticNode = {
  id: string
  kind: 'page' | 'region' | 'heading' | 'paragraph' | 'button' | 'link' | 'textbox' | 'dialog' | 'list' | 'listitem' | 'status' | 'generic'
  name?: string
  text?: string
  role?: string
  visible?: boolean
  states?: string[]
  target?: string
  responsive?: ResponsiveState[]
  children?: SemanticNode[]
}
export type SemanticTransition = { from: string; action: string; to: string; label?: string }
export type SemanticState = { id: string; nodes: SemanticNode[]; transitions: SemanticTransition[] }
export type SemanticContract = { name: string; backend: string[]; frontend: string[]; mapping?: Record<string, string> }
export type SemanticRoute = { path: string; entry: string; reachable: boolean; excluded?: boolean; state?: string }
export type SemanticDocument = { version: 1; initialState: string; states: SemanticState[]; contracts?: SemanticContract[]; routes?: SemanticRoute[] }
export type CompiledState = SemanticState & { html: string; nodeIndex: Record<string, SemanticNode> }
export type CompiledDocument = { version: 1; initialState: string; states: CompiledState[]; contracts: SemanticContract[]; routes: SemanticRoute[]; issues: string[] }
export type ProofResult = { id: string; kind: string; status: 'proven' | 'contradicted' | 'unknown'; evidence: string[]; reason: string }

export function compileSemanticDocument(document: SemanticDocument): CompiledDocument {
  const issues: string[] = []
  const stateIds = new Set<string>()
  const compiledStates = document.states.map((state) => {
    if (stateIds.has(state.id)) issues.push(`Duplicate state ID: ${state.id}`)
    stateIds.add(state.id)
    const nodeIndex: Record<string, SemanticNode> = {}
    const html = state.nodes.map((node) => renderNode(node, nodeIndex, issues)).join('')
    return { ...state, html, nodeIndex }
  })
  if (!stateIds.has(document.initialState)) issues.push(`Initial state does not exist: ${document.initialState}`)
  for (const state of compiledStates) {
    for (const transition of state.transitions) {
      if (!stateIds.has(transition.to)) issues.push(`Transition ${transition.action} points to missing state ${transition.to}`)
      if (transition.from !== state.id) issues.push(`Transition ${transition.action} is stored under ${state.id} but declares ${transition.from}`)
    }
  }
  const routes = document.routes ?? []
  const routePaths = new Set<string>()
  for (const route of routes) {
    if (routePaths.has(route.path)) issues.push(`Duplicate route: ${route.path}`)
    routePaths.add(route.path)
    if (!route.entry) issues.push(`Route ${route.path} has no entry.`)
    if (route.state && !stateIds.has(route.state)) issues.push(`Route ${route.path} points to missing state ${route.state}`)
  }
  return { version: 1, initialState: document.initialState, states: compiledStates, contracts: document.contracts ?? [], routes, issues }
}

export function verifyProofs(document: CompiledDocument, proofs: Record<string, unknown>[]): ProofResult[] {
  return proofs.map((proof) => {
    const id = stringValue(proof.id) || 'unnamed-proof'
    const kind = stringValue(proof.kind)
    if (kind === 'visible') return verifyVisible(document, proof, id, kind)
    if (kind === 'reachable') return verifyReachable(document, proof, id, kind)
    if (kind === 'responsive') return verifyResponsive(document, proof, id, kind)
    if (kind === 'contract') return verifyContract(document, proof, id, kind)
    if (kind === 'route-reachable') return verifyRoute(document, proof, id, kind)
    return { id, kind, status: 'unknown', evidence: [], reason: `No deterministic verifier is registered for proof kind “${kind}”.` }
  })
}

function verifyRoute(document: CompiledDocument, proof: Record<string, unknown>, id: string, kind: string): ProofResult {
  const path = stringValue(proof.path)
  const route = document.routes.find((item) => item.path === path)
  if (!route) return { id, kind, status: 'contradicted', evidence: [], reason: `Route ${path} is not present in the compiled route graph.` }
  if (route.excluded || !route.reachable) return { id, kind, status: 'contradicted', evidence: [`route:${path}`, `entry:${route.entry}`], reason: 'The route exists but is excluded or not reachable from the configured application surface.' }
  return { id, kind, status: 'proven', evidence: [`route:${path}`, `entry:${route.entry}`, ...(route.state ? [`state:${route.state}`] : [])], reason: 'The route is present, included, and reachable in the compiled route graph.' }
}

function verifyVisible(document: CompiledDocument, proof: Record<string, unknown>, id: string, kind: string): ProofResult {
  const state = document.states.find((item) => item.id === proof.state)
  const node = state?.nodeIndex[stringValue(proof.node)]
  if (!state) return { id, kind, status: 'contradicted', evidence: [], reason: `State ${String(proof.state)} does not exist.` }
  if (!node) return { id, kind, status: 'contradicted', evidence: [`state:${state.id}`], reason: `Node ${String(proof.node)} is not present in the state.` }
  if (node.visible === false) return { id, kind, status: 'contradicted', evidence: [`node:${node.id}`], reason: 'Node exists but is explicitly hidden.' }
  return { id, kind, status: 'proven', evidence: [`state:${state.id}`, `node:${node.id}`, `html:${state.html.length} bytes`], reason: 'The semantic node is present and visible in the compiled state.' }
}

function verifyReachable(document: CompiledDocument, proof: Record<string, unknown>, id: string, kind: string): ProofResult {
  const from = stringValue(proof.from)
  const action = stringValue(proof.action)
  const limit = typeof proof.maxTransitions === 'number' ? proof.maxTransitions : 3
  const queue: Array<{ state: string; path: string[] }> = [{ state: from, path: [] }]
  const visited = new Set<string>([from])
  while (queue.length) {
    const current = queue.shift()!
    const state = document.states.find((item) => item.id === current.state)
    if (!state) return { id, kind, status: 'contradicted', evidence: [], reason: `Start state ${from} does not exist.` }
    const transition = state.transitions.find((item) => item.action === action)
    if (transition) {
      const path = [...current.path, `${state.id} --${action}--> ${transition.to}`]
      if (path.length <= limit) return { id, kind, status: 'proven', evidence: path, reason: `Action is reachable within ${path.length} transition(s).` }
    }
    if (current.path.length >= limit) continue
    for (const next of state.transitions) {
      const key = `${next.to}:${current.path.length + 1}`
      if (!visited.has(key)) { visited.add(key); queue.push({ state: next.to, path: [...current.path, `${state.id} --${next.action}--> ${next.to}`] }) }
    }
  }
  return { id, kind, status: 'contradicted', evidence: [`state:${from}`], reason: `Action ${action} is not reachable within ${limit} transition(s).` }
}

function verifyResponsive(document: CompiledDocument, proof: Record<string, unknown>, id: string, kind: string): ProofResult {
  const node = document.states.flatMap((state) => Object.values(state.nodeIndex)).find((item) => item.id === proof.node)
  const viewport = stringValue(proof.viewport)
  const response = node?.responsive?.find((item) => item.viewport === viewport)
  if (!node) return { id, kind, status: 'contradicted', evidence: [], reason: `Node ${String(proof.node)} does not exist.` }
  if (!response) return { id, kind, status: 'unknown', evidence: [`node:${node.id}`], reason: `No responsive contract exists for viewport ${viewport}.` }
  if (response.visible === false || response.reachable === false) return { id, kind, status: 'contradicted', evidence: [`node:${node.id}`, `viewport:${viewport}`], reason: 'The node is not visible or reachable at the requested viewport.' }
  return { id, kind, status: 'proven', evidence: [`node:${node.id}`, `viewport:${viewport}`], reason: 'The responsive contract marks the node as visible and reachable.' }
}

function verifyContract(document: CompiledDocument, proof: Record<string, unknown>, id: string, kind: string): ProofResult {
  const contract = document.contracts.find((item) => item.name === proof.contract)
  if (!contract) return { id, kind, status: 'contradicted', evidence: [], reason: `Contract ${String(proof.contract)} does not exist.` }
  const backend = new Set(contract.backend)
  const frontend = new Set(contract.frontend)
  const missing = [...backend].filter((value) => !frontend.has(value) && !Object.values(contract.mapping ?? {}).includes(value))
  if (missing.length) return { id, kind, status: 'contradicted', evidence: [`contract:${contract.name}`], reason: `Frontend contract is missing canonical values: ${missing.join(', ')}.` }
  return { id, kind, status: 'proven', evidence: [`contract:${contract.name}`, `values:${backend.size}`], reason: 'Frontend values reuse or explicitly map every canonical backend value.' }
}

function renderNode(node: SemanticNode, index: Record<string, SemanticNode>, issues: string[]): string {
  if (index[node.id]) issues.push(`Duplicate node ID in state: ${node.id}`)
  index[node.id] = node
  const tag = tagFor(node.kind)
  const role = node.role ? ` role="${escapeHtml(node.role)}"` : ''
  const name = node.name ? ` aria-label="${escapeHtml(node.name)}"` : ''
  const hidden = node.visible === false ? ' hidden' : ''
  const intentId = ` data-intent-id="${escapeHtml(node.id)}"`
  const body = `${node.text ? escapeHtml(node.text) : ''}${(node.children ?? []).map((child) => renderNode(child, index, issues)).join('')}`
  return `<${tag}${intentId}${role}${name}${hidden}>${body}</${tag}>`
}

function tagFor(kind: SemanticNode['kind']): string { return ({ page: 'main', region: 'section', heading: 'h2', paragraph: 'p', button: 'button', link: 'a', textbox: 'input', dialog: 'dialog', list: 'ul', listitem: 'li', status: 'output', generic: 'div' })[kind] }
function stringValue(value: unknown): string { return typeof value === 'string' ? value : '' }
function escapeHtml(value: string): string { return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;') }
