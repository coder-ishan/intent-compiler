# Architecture direction

## System boundary

```text
CLI / MCP
  -> scenario model
  -> runner
  -> browser adapter
  -> evidence collectors
  -> artifact store
  -> evaluator
  -> approval memory
  -> agent adapter
```

The runner and artifact format are the center of gravity. Browser automation, model providers, and reporters are replaceable edges.

## Artifact model

Every run should be inspectable without a model:

```text
run.json
  scenario
  app
  commit
  environment
  steps
  evidence_refs
  evaluator_refs
  approval
```

Evidence is immutable. Evaluations can be rerun with a new evaluator version. Approvals are append-only decisions with an explicit undo or supersede relationship.

## Scenario model

```ts
type Scenario = {
  id: string
  actor: string
  goal: string
  context: string[]
  intent: string[]
  avoid?: string[]
  steps: ScenarioStep[]
  evidence: EvidenceRequest[]
}
```

Scenarios describe a user goal and what must be observed. They should not prescribe the exact DOM structure or implementation path.

## Evaluator model

The evaluator combines:

1. deterministic evidence;
2. structured comparisons;
3. optional model interpretation;
4. human approval.

Model output is always an opinion attached to evidence. It must not silently become a pass/fail gate.

```ts
type Evaluation = {
  claim: string
  evidence: string[]
  confidence: number
  uncertainty: string[]
  recommendation: 'approve' | 'compare' | 'revise'
}
```

## Provider-neutral agent boundary

```ts
type AgentWorker = {
  mapRepository(input: RepoContext): Promise<RepoMap>
  generateBlueprint(input: IntentContext): Promise<Blueprint>
  implement(input: ImplementationContext): Promise<ChangeSet>
  generateTests(input: VerificationContext): Promise<TestPlan>
}
```

The first implementation may invoke a local Codex CLI. The core must not import a provider SDK or assume a hosted API.

## React and Next.js strategy

The first adapters should understand:

- App Router and Pages Router;
- server and client component boundaries;
- route loading and error states;
- browser navigation and transitions;
- common data-fetching and cache paths;
- React component identity and render evidence.

The system should use existing browser and accessibility tooling where possible. New code should focus on connecting evidence to intent and decisions.
