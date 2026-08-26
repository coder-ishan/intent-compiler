#!/usr/bin/env node
import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { promisify } from 'node:util'
import { join } from 'node:path'
import { EVIDENCE_KINDS, ScenarioStore, formatIssues, makeFixtureScenario, makeIntentQuestions, normalizeScenario, parseScenario, serializeScenario, validateScenario, type ScenarioDraftInput } from '../../scenario-core/src/index.ts'
import { findEvals, type EvalKind } from '../../evals/src/catalog.ts'
import { compileSemanticDocument, verifyProofs } from '../../semantic-compiler/src/index.ts'
import { diffFrontendMaps, diffRuntimeEvidence, mapFrontendPath, type FrontendMap, type RuntimeEvidence } from '../../semantic-compiler/src/frontend-map.ts'
const execFileAsync = promisify(execFile)
const args = process.argv.slice(2)
process.stdout.on('error', (error) => { if ((error as NodeJS.ErrnoException).code === 'EPIPE') process.exit(0) })

async function main() {
  const [namespace, command] = args
  if (namespace === 'evals' && command === 'list') return listEvals()
  if (namespace === 'compile') return compile()
  if (namespace === 'verify') return verify()
  if (namespace === 'ast' && command === 'map') return mapAst()
  if (namespace === 'ast' && command === 'diff') return diffAst()
  if (namespace === 'runtime' && command === 'diff') return diffRuntime()
  if (namespace !== 'scenario') return help()
  if (command === 'draft') return draft()
  if (command === 'validate') return validate()
  if (command === 'approve') return approve()
  if (command === 'show') return show()
  if (command === 'questions') return questions()
  return help()
}
async function listEvals() { const evals = findEvals({ category: flag('--category'), kind: flag('--kind') as EvalKind | undefined }); if (flag('--json') !== undefined) return console.log(JSON.stringify(evals, null, 2)); console.log(`${evals.length} evaluation contracts`); for (const definition of evals) console.log(`${definition.id}\t${definition.kind}\t${definition.severity}\t${definition.name}`) }
async function compile() {
  const inputPath = flag('--input'); if (!inputPath) throw new Error('Missing --input semantic document.')
  const out = flag('--out') ?? '.intent/compiled'; const document = JSON.parse(await readFile(inputPath, 'utf8')) as Parameters<typeof compileSemanticDocument>[0]; const compiled = compileSemanticDocument(document)
  await (await import('node:fs/promises')).mkdir(out, { recursive: true }); await writeFile(join(out, 'semantic-graph.json'), `${JSON.stringify(compiled, null, 2)}\n`)
  const initial = compiled.states.find((state) => state.id === compiled.initialState); if (initial) await writeFile(join(out, 'compiled.html'), initial.html)
  await writeFile(join(out, 'compile-report.json'), `${JSON.stringify({ issues: compiled.issues, states: compiled.states.map((state) => ({ id: state.id, nodes: Object.keys(state.nodeIndex).length, transitions: state.transitions.length })) }, null, 2)}\n`)
  console.log(`Compiled ${compiled.states.length} semantic state(s) into ${out}.`); if (compiled.issues.length) { console.log(compiled.issues.join('\n')); process.exitCode = 1 }
}
async function verify() {
  const graphPath = flag('--graph'); const scenarioPath = flag('--scenario'); if (!graphPath || !scenarioPath) throw new Error('Usage: intent verify --scenario scenario.yaml --graph semantic-graph.json')
  const graph = JSON.parse(await readFile(graphPath, 'utf8')) as Parameters<typeof verifyProofs>[0]; const scenario = parseScenario(await readFile(scenarioPath, 'utf8')); const results = verifyProofs(graph, scenario.proofs)
  const report = { scenario: scenario.id, revision: scenario.revision, results, summary: { proven: results.filter((result) => result.status === 'proven').length, contradicted: results.filter((result) => result.status === 'contradicted').length, unknown: results.filter((result) => result.status === 'unknown').length } }
  console.log(JSON.stringify(report, null, 2)); if (report.summary.contradicted > 0) process.exitCode = 1
}
async function mapAst() {
  const inputPath = flag('--path') ?? 'src'; const map = await mapFrontendPath(inputPath); const out = flag('--out'); if (out) await writeFile(out, `${JSON.stringify(map, null, 2)}\n`); else console.log(JSON.stringify(map, null, 2)); console.error(`Mapped ${map.files.length} frontend file(s).`)
}
async function diffAst() {
  const beforePath = flag('--before'); const afterPath = flag('--after'); if (!beforePath || !afterPath) throw new Error('Usage: intent ast diff --before before.json --after after.json')
  const before = JSON.parse(await readFile(beforePath, 'utf8')) as FrontendMap; const after = JSON.parse(await readFile(afterPath, 'utf8')); const diff = diffFrontendMaps(before, after); if (flag('--json') !== undefined) console.log(JSON.stringify(diff, null, 2)); else console.log(`Added: ${diff.added.length}\nRemoved: ${diff.removed.length}\nChanged: ${diff.changed.length}`)
}
async function diffRuntime() {
  const beforePath = flag('--before'); const afterPath = flag('--after'); if (!beforePath || !afterPath) throw new Error('Usage: intent runtime diff --before before.json --after after.json')
  const before = JSON.parse(await readFile(beforePath, 'utf8')) as RuntimeEvidence; const after = JSON.parse(await readFile(afterPath, 'utf8')) as RuntimeEvidence; console.log(JSON.stringify(diffRuntimeEvidence(before, after), null, 2))
}
async function draft() {
  const briefPath = flag('--brief'); if (!briefPath) throw new Error('Missing --brief path.')
  const brief = await readFile(briefPath, 'utf8'); const provider = flag('--provider') ?? 'fixture'; const id = flag('--id'); const input: ScenarioDraftInput = { brief, ...(id ? { id } : {}) }
  const raw = provider === 'codex' ? await draftWithCodex(input) : makeFixtureScenario(input); const scenario = normalizeScenario({ ...raw, id: id ?? raw.id }); const result = validateScenario(scenario)
  const saved = await new ScenarioStore(flag('--root') ?? process.cwd()).saveDraft(scenario, provider)
  console.log(`Drafted ${saved.id}@${saved.revision} using ${provider}.`); console.log(`Saved .intent/scenarios/${saved.id}.yaml`); printIssues(result); if (!result.valid) process.exitCode = 1
}
async function validate() { const filePath = args[2]; if (!filePath) throw new Error('Missing scenario file path.'); const scenario = parseScenario(await readFile(filePath, 'utf8')); const result = validateScenario(scenario); if (flag('--json') !== undefined) console.log(JSON.stringify(result, null, 2)); else { console.log(`${result.valid ? 'VALID' : 'INVALID'} ${scenario.id}@${scenario.revision}`); printIssues(result) }; if (!result.valid) process.exitCode = 1 }
async function approve() { const id = args[2]; if (!id) throw new Error('Missing scenario ID.'); const approved = await new ScenarioStore(flag('--root') ?? process.cwd()).approve(id, flag('--by') ?? 'human'); console.log(`Approved ${approved.id}@${approved.revision}.`) }
async function show() { const id = args[2]; if (!id) throw new Error('Missing scenario ID.'); console.log(serializeScenario(await new ScenarioStore(flag('--root') ?? process.cwd()).load(id))) }
async function questions() { const id = args[2]; if (!id) throw new Error('Missing scenario ID.'); const scenario = await new ScenarioStore(flag('--root') ?? process.cwd()).load(id); const questions = makeIntentQuestions(scenario); const output = join(flag('--root') ?? process.cwd(), '.intent', 'scenarios', `${scenario.id}.questions.json`); await writeFile(output, `${JSON.stringify({ scenario: scenario.id, revision: scenario.revision, questions }, null, 2)}\n`); if (flag('--json') !== undefined) console.log(JSON.stringify(questions, null, 2)); else console.log(`Generated ${questions.length} intent questions for ${scenario.id}.\nSaved ${output}`) }
async function draftWithCodex(input: ScenarioDraftInput) {
  const tempDir = await mkdtemp(join('/tmp', 'intent-compiler-schema-')); const schemaPath = join(tempDir, 'scenario.schema.json'); await writeFile(schemaPath, JSON.stringify({ type: 'object', required: ['scenario', 'actor', 'goal', 'context', 'intent', 'avoid', 'evidence', 'uncertainties', 'assumptions', 'risk'] }))
  const prompt = `You are the Scenario Generator for Intent Compiler. Convert the brief below into exactly one compact product-level scenario. Do not write code or invent implementation details. Return JSON only with scenario, actor, goal, context, intent (objects with id, statement, observable), avoid, evidence, uncertainties, assumptions, and risk. Supported evidence values: ${EVIDENCE_KINDS.join(', ')}. Keep the scenario body under 600 tokens.\n\nBRIEF:\n${input.brief}`
  try { const { stdout } = await execFileAsync('codex', ['exec', '--sandbox', 'read-only', '--output-schema', schemaPath, prompt], { maxBuffer: 1024 * 1024 }); return normalizeScenario(extractJson(stdout)) } catch (error) { throw new Error(`Codex scenario generation failed: ${error instanceof Error ? error.message : String(error)}`) } finally { await rm(tempDir, { recursive: true, force: true }) }
}
function extractJson(stdout: string): Record<string, unknown> { const trimmed = stdout.trim().replace(/^```json\s*/i, '').replace(/\s*```$/i, ''); try { return JSON.parse(trimmed) as Record<string, unknown> } catch { const start = trimmed.indexOf('{'); const end = trimmed.lastIndexOf('}'); if (start === -1 || end <= start) throw new Error('Codex returned no JSON scenario.'); try { return JSON.parse(trimmed.slice(start, end + 1)) as Record<string, unknown> } catch { throw new Error('Codex returned malformed scenario JSON.') } } }
function flag(name: string): string | undefined { const index = args.indexOf(name); return index >= 0 ? args[index + 1] : undefined }
function printIssues(result: ReturnType<typeof validateScenario>) { if (result.issues.length === 0) return console.log('No validation issues.'); console.log(formatIssues(result)) }
function help() { console.log(`Intent Compiler Stage 1\n\nCommands:\n  intent scenario draft --brief brief.md [--provider fixture|codex] [--id scenario-id]\n  intent scenario validate .intent/scenarios/scenario-id.yaml [--json]\n  intent scenario approve scenario-id [--by human]\n  intent scenario questions scenario-id [--json]\n  intent scenario show scenario-id\n  intent compile --input semantic.json --out .intent/compiled\n  intent verify --scenario scenario.yaml --graph .intent/compiled/semantic-graph.json\n  intent ast map --path src --out .intent/maps/current.json\n  intent ast diff --before before.json --after after.json [--json]\n  intent runtime diff --before before.json --after after.json\n  intent evals list [--category experience] [--kind hybrid] [--json]`) }
main().catch((error) => { console.error(`Error: ${error instanceof Error ? error.message : String(error)}`); process.exitCode = 1 })
