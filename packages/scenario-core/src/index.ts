import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml'

export const EVIDENCE_KINDS = ['screenshot_sequence', 'action_trace', 'user_path', 'explanation_of_choices', 'dom_snapshot', 'accessibility_snapshot', 'network_trace'] as const
export type EvidenceKind = (typeof EVIDENCE_KINDS)[number]
export type ScenarioStatus = 'draft' | 'validated' | 'needs_review' | 'approved' | 'superseded'
export type ScenarioRisk = 'low' | 'medium' | 'high'
export type IntentStatement = { id: string; statement: string; observable: string }
export type IntentProof = { id: string; kind: string; [key: string]: unknown }
export type Scenario = {
  schema_version: 1
  id: string
  status: ScenarioStatus
  revision: number
  scenario: string
  actor: string
  goal: string
  context: string[]
  intent: IntentStatement[]
  avoid: string[]
  evidence: EvidenceKind[]
  uncertainties: string[]
  assumptions: string[]
  risk: ScenarioRisk
  proofs: IntentProof[]
}
export type ScenarioMeta = { scenario_id: string; revision: number; status: ScenarioStatus; generated_by: string; approved_by?: string; created_at: string; updated_at: string }
export type ValidationIssue = { level: 'error' | 'warning'; path: string; message: string }
export type ValidationResult = { valid: boolean; issues: ValidationIssue[] }
export type ScenarioDraftInput = { brief: string; id?: string; projectContext?: string; preferences?: string[] }
export type IntentQuestion = { id: string; question: string; options: Array<{ id: string; label: string; resolves: string }>; source: string; answer?: string }

const implementationPattern = /(?:className|data-testid|useState|useEffect|useMemo|src\/|components\/|api\/|SELECT\s|INSERT\s)/i
const vaguePattern = /\b(make (?:it|the (?:ui|ux|experience)) (?:good|great|beautiful|intuitive|easy)|improve the ux|best experience)\b/i

export function slugify(value: string): string { return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 64) || 'untitled-scenario' }

export function normalizeScenario(input: Partial<Scenario> & Record<string, unknown>): Scenario {
  const rawIntent = Array.isArray(input.intent) ? input.intent : []
  const intent = rawIntent.map((value, index) => {
    if (typeof value === 'string') return { id: slugify(value).slice(0, 40) || `intent-${index + 1}`, statement: value, observable: '' }
    const item = value as Partial<IntentStatement>
    return { id: typeof item.id === 'string' ? item.id : `intent-${index + 1}`, statement: typeof item.statement === 'string' ? item.statement : '', observable: typeof item.observable === 'string' ? item.observable : '' }
  })
  return {
    schema_version: 1,
    id: typeof input.id === 'string' ? slugify(input.id) : 'untitled-scenario',
    status: isScenarioStatus(input.status) ? input.status : 'draft',
    revision: typeof input.revision === 'number' && input.revision > 0 ? input.revision : 1,
    scenario: stringValue(input.scenario), actor: stringValue(input.actor), goal: stringValue(input.goal),
    context: stringArray(input.context), intent, avoid: stringArray(input.avoid), evidence: evidenceArray(input.evidence),
    uncertainties: stringArray(input.uncertainties), assumptions: stringArray(input.assumptions),
    risk: input.risk === 'low' || input.risk === 'high' ? input.risk : 'medium',
    proofs: proofArray(input.proofs),
  }
}

export function parseScenario(text: string): Scenario {
  const input = parseYaml(text) as Partial<Scenario> & Record<string, unknown>
  if (!input || typeof input !== 'object') throw new Error('Scenario file must contain a YAML object.')
  return normalizeScenario(input)
}

export function serializeScenario(scenario: Scenario): string { return stringifyYaml(scenario, { lineWidth: 100 }) }

export function validateScenario(scenario: Scenario): ValidationResult {
  const issues: ValidationIssue[] = []
  const error = (path: string, message: string) => issues.push({ level: 'error', path, message })
  const warning = (path: string, message: string) => issues.push({ level: 'warning', path, message })
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(scenario.id)) error('id', 'Use lowercase kebab-case.')
  if (!scenario.scenario) error('scenario', 'Add a short name for the workflow.')
  if (!scenario.actor) error('actor', 'Every scenario needs one primary actor.')
  if (!scenario.goal) error('goal', 'Every scenario needs one primary goal.')
  if (scenario.context.length < 1 || scenario.context.length > 6) error('context', 'Use 1–6 bounded context items.')
  if (scenario.intent.length < 2 || scenario.intent.length > 5) error('intent', 'Use 2–5 intent statements.')
  if (scenario.evidence.length < 2 || scenario.evidence.length > 6) error('evidence', 'Request 2–6 evidence kinds.')
  if (scenario.proofs.length === 0) warning('proofs', 'Add at least one machine-checkable proof after intent decisions are approved.')
  if (scenario.uncertainties.length === 0) warning('uncertainties', 'Call out at least one unknown.')
  if (scenario.assumptions.length === 0) warning('assumptions', 'Record what the agent assumed from the brief.')
  const ids = new Set<string>()
  scenario.intent.forEach((item, index) => {
    if (!item.id) error(`intent[${index}].id`, 'Intent statements need stable IDs.')
    if (ids.has(item.id)) error(`intent[${index}].id`, `Duplicate intent ID: ${item.id}.`)
    ids.add(item.id)
    if (!item.statement) error(`intent[${index}].statement`, 'Add the intended experience statement.')
    if (!item.observable) warning(`intent[${index}].observable`, 'Add an observable description for later probes.')
    if (vaguePattern.test(item.statement)) warning(`intent[${index}].statement`, 'Replace vague product language with a user-observable outcome.')
  })
  const textFields = [['scenario', scenario.scenario], ['actor', scenario.actor], ['goal', scenario.goal], ...scenario.context.map((v, i) => [`context[${i}]`, v] as const), ...scenario.avoid.map((v, i) => [`avoid[${i}]`, v] as const)] as const
  textFields.forEach(([path, value]) => { if (implementationPattern.test(value)) warning(path, 'This looks implementation-specific. Keep the scenario at product level.') })
  const tokenEstimate = serializeScenario(scenario).split(/\s+/).filter(Boolean).length
  if (tokenEstimate > 600) warning('scenario', `Estimated size is ${tokenEstimate} tokens. Keep the capsule under 600 tokens.`)
  return { valid: !issues.some((issue) => issue.level === 'error'), issues }
}

export function makeFixtureScenario(input: ScenarioDraftInput): Partial<Scenario> {
  return { id: input.id ?? slugify(input.brief.split(/[.!?]/)[0]), scenario: 'create a project brief', actor: 'first-time product manager', goal: input.brief.trim(), context: ['desktop', 'empty workspace', 'no prior knowledge'], intent: [
    { id: 'document-primary', statement: 'The document feels like the primary object.', observable: 'The user notices where to start writing before secondary controls.' },
    { id: 'collaboration-discoverable', statement: 'Collaboration is discoverable.', observable: 'The user can find how to invite someone without exploring settings.' },
    { id: 'setup-lightweight', statement: 'Setup feels lightweight.', observable: 'The user can begin writing without completing configuration first.' },
  ], avoid: ['modal-heavy onboarding', 'assistant chat as the main interface', 'exposing implementation details'], evidence: ['screenshot_sequence', 'action_trace', 'user_path', 'explanation_of_choices'], uncertainties: ['Should inviting a collaborator happen before or after the first paragraph?'], assumptions: ['The user has permission to invite collaborators.', 'The application starts on an empty workspace.'], risk: 'medium', proofs: [
    { id: 'document-primary', kind: 'visible', state: 'workspace.empty', node: 'document-editor' },
    { id: 'collaboration-discoverable', kind: 'reachable', from: 'workspace.empty', action: 'invite-collaborator', maxTransitions: 2 },
    { id: 'setup-lightweight', kind: 'reachable', from: 'workspace.empty', action: 'start-writing', maxTransitions: 1 },
  ] }
}

export function makeIntentQuestions(scenario: Scenario): IntentQuestion[] {
  return [
    { id: 'primary-surface', question: 'What should feel ready first when the user arrives?', options: [{ id: 'A', label: 'The primary document or task', resolves: 'Keep the core work surface in the first semantic focus.' }, { id: 'B', label: 'A setup or configuration step', resolves: 'Make setup the first required state.' }, { id: 'C', label: 'A template or choice gallery', resolves: 'Make selection precede the core task.' }], source: scenario.intent[0]?.statement ?? 'Primary surface intent' },
    { id: 'collaboration-timing', question: 'When should collaboration become discoverable?', options: [{ id: 'A', label: 'Immediately in the primary header', resolves: 'Expose collaboration in the initial state.' }, { id: 'B', label: 'After the first meaningful action', resolves: 'Introduce collaboration after task orientation.' }, { id: 'C', label: 'Only inside a command or settings surface', resolves: 'Keep collaboration secondary and hidden until requested.' }], source: scenario.intent[1]?.statement ?? 'Collaboration intent' },
    { id: 'mobile-priority', question: 'What should happen to secondary actions on narrow screens?', options: [{ id: 'A', label: 'Move them into an overflow surface', resolves: 'Keep primary action visible and defer secondary actions.' }, { id: 'B', label: 'Keep them in a scrollable toolbar', resolves: 'Preserve action order through horizontal space.' }, { id: 'C', label: 'Stack them below the primary content', resolves: 'Preserve all actions in a vertical sequence.' }], source: scenario.intent[2]?.statement ?? 'Responsive intent' },
  ]
}

export class ScenarioStore {
  private readonly intentRoot: string
  constructor(private readonly projectRoot: string = process.cwd()) { this.intentRoot = join(projectRoot, '.intent') }
  async saveDraft(input: Partial<Scenario>, generatedBy: string): Promise<Scenario> {
    await this.ensureDirectories()
    const current = await this.tryLoad(input.id as string | undefined)
    const scenario = normalizeScenario({ ...input, revision: current ? current.revision + 1 : 1, status: 'draft' })
    const yaml = serializeScenario(scenario)
    await writeFile(join(this.intentRoot, 'scenarios', `${scenario.id}.yaml`), yaml)
    await writeFile(join(this.intentRoot, 'revisions', `${scenario.id}@${scenario.revision}.yaml`), yaml)
    await this.writeMeta(scenario, generatedBy)
    return scenario
  }
  async load(id: string): Promise<Scenario> { return parseScenario(await readFile(join(this.intentRoot, 'scenarios', `${slugify(id)}.yaml`), 'utf8')) }
  async approve(id: string, approvedBy: string): Promise<Scenario> {
    const scenario = await this.load(id)
    const result = validateScenario(scenario)
    if (!result.valid) throw new Error(formatIssues(result))
    if (scenario.status === 'approved') return scenario
    const approved = { ...scenario, status: 'approved' as const }
    await writeFile(join(this.intentRoot, 'scenarios', `${approved.id}.yaml`), serializeScenario(approved))
    await writeFile(join(this.intentRoot, 'approved', `${approved.id}@${approved.revision}.yaml`), serializeScenario(approved))
    await this.writeMeta(approved, 'approved', approvedBy)
    return approved
  }
  private async tryLoad(id: string | undefined): Promise<Scenario | undefined> { if (!id) return undefined; try { return await this.load(id) } catch { return undefined } }
  private async ensureDirectories() { await Promise.all([mkdir(join(this.intentRoot, 'scenarios'), { recursive: true }), mkdir(join(this.intentRoot, 'revisions'), { recursive: true }), mkdir(join(this.intentRoot, 'approved'), { recursive: true })]) }
  private async writeMeta(scenario: Scenario, generatedBy: string, approvedBy?: string) {
    const now = new Date().toISOString()
    const meta: ScenarioMeta = { scenario_id: scenario.id, revision: scenario.revision, status: scenario.status, generated_by: generatedBy, ...(approvedBy ? { approved_by: approvedBy } : {}), created_at: now, updated_at: now }
    await writeFile(join(this.intentRoot, 'scenarios', `${scenario.id}.meta.json`), `${JSON.stringify(meta, null, 2)}\n`)
  }
}

export function formatIssues(result: ValidationResult): string { return result.issues.map((issue) => `${issue.level.toUpperCase()} ${issue.path}: ${issue.message}`).join('\n') }
function stringValue(value: unknown): string { return typeof value === 'string' ? value.trim() : '' }
function stringArray(value: unknown): string[] { return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string').map((item) => item.trim()).filter(Boolean) : [] }
function evidenceArray(value: unknown): EvidenceKind[] { return stringArray(value).filter((item): item is EvidenceKind => (EVIDENCE_KINDS as readonly string[]).includes(item)) }
function proofArray(value: unknown): IntentProof[] { return Array.isArray(value) ? value.filter((item): item is IntentProof => Boolean(item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string' && typeof (item as { kind?: unknown }).kind === 'string')) : [] }
function isScenarioStatus(value: unknown): value is ScenarioStatus { return ['draft', 'validated', 'needs_review', 'approved', 'superseded'].includes(value as string) }
