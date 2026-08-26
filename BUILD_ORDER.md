# One-by-one build order

We will build one scenario end to end before building a platform around it. The first scenario is:

```yaml
scenario: create a project brief
actor: first-time product manager
goal: create a brief and invite one collaborator
context:
  - desktop
  - empty workspace
  - no prior knowledge
intent:
  - the document should feel like the primary object
  - collaboration should be discoverable
  - setup should feel lightweight
avoid:
  - modal-heavy onboarding
  - assistant chat as the main interface
  - exposing implementation details
evidence:
  - screenshot_sequence
  - action_trace
  - user_path
  - explanation_of_choices
```

## Step 1: Scenario generator

Input:

```text
Build a Notion-like workspace where a first-time product manager can create a brief and invite a collaborator. The document should remain primary, collaboration should be discoverable, and setup should feel lightweight.
```

Output:

- compact scenario YAML;
- assumptions made by the agent;
- ambiguities that need human input;
- suggested evidence requests;
- risk level;
- scenario IDs for the first run.

The agent may generate the scenario, but it cannot silently approve its own interpretation. The human confirms or edits the scenario before execution.

Proposed command:

```bash
intent scenario draft --brief brief.md
intent scenario approve create-project-brief
```

## Step 2: Scenario validator

Before running, validate that the scenario has:

- one actor;
- one primary goal;
- bounded context;
- at least one observable intent;
- explicit avoidances;
- evidence requests;
- no implementation-specific requirements unless intentionally supplied.

The validator should reject vague goals such as `make the UX good` and suggest a narrower workflow.

## Step 3: Scenario compiler

Compile the scenario into an evaluation graph:

```text
scenario
  -> setup workspace
  -> open empty state
  -> perform create brief path
  -> inspect hierarchy evidence
  -> perform invite path
  -> inspect collaboration evidence
  -> run responsive and recovery branches
  -> aggregate evidence
```

The agent chooses tools from a registry. It does not write a bespoke test file for every question.

Proposed command:

```bash
intent scenario compile create-project-brief
```

## Step 4: Local semantic compiler

Compile a semantic DOM and state graph locally before using any browser session:

```bash
intent compile --input semantic.json --out .intent/compiled
intent verify --scenario .intent/scenarios/create-project-brief.yaml --graph .intent/compiled/semantic-graph.json
```

The compiler emits deterministic HTML fragments, node indexes, actions, transitions, and proof results. It can prove reachability, visibility, viewport contracts, and explicit backend/frontend value mappings.

## Step 5: Fast frontend map and diff

Map the React/Next.js source with TypeScript AST traversal:

```bash
intent ast map --path src --out .intent/maps/current.json
intent ast diff --before .intent/maps/base.json --after .intent/maps/current.json
```

The map records JSX hierarchy, props, text, and source offsets. Runtime evidence later adds component bounds, offsets, viewport states, load states, request traces, cache events, and performance samples keyed to these nodes.

## Step 6: First evidence runner

Implement only five probes first:

1. `browser.replay-action-path`
2. `visual.capture-sequence`
3. `visual.primary-object`
4. `interaction.discoverability-path`
5. `state.invite-persistence`

Run them in parallel where possible and store their evidence in an immutable run directory.

```bash
intent scenario run create-project-brief
intent evidence show latest
```

The initial success criterion is not “the tool understands UX.” It is that a reviewer can inspect the same evidence and reach a useful decision quickly.

## Step 7: Tool registry and fast execution

Hundreds of tools should come from a small number of composable probe families, not hundreds of unrelated one-off scripts.

Each tool has a descriptor:

```ts
type Probe = {
  id: string
  version: string
  category: 'browser' | 'visual' | 'interaction' | 'state' | 'performance' | 'semantic'
  cost: 'instant' | 'fast' | 'browser' | 'expensive'
  requires: string[]
  produces: string[]
  run: (input: ProbeInput) => Promise<Evidence>
  cacheKey: (input: ProbeInput) => string
}
```

The runner should:

- construct a DAG from probe requirements;
- deduplicate identical browser captures;
- reuse screenshots and DOM snapshots;
- run independent probes concurrently;
- cache by commit, scenario, viewport, route, and tool version;
- invalidate only affected evidence after a code change;
- report cost and cache-hit rate.

## Step 8: Pairwise evaluator

Only after evidence is reliable should we ask an evaluator to interpret it.

The evaluator receives evidence and intent, not raw repository context:

```json
{
  "claim": "Collaboration is discoverable",
  "evidence": ["run-001/step-07.png", "run-001/actions.json"],
  "comparison": "baseline-vs-pr-184",
  "uncertainty": ["No first-time user study was run"],
  "recommendation": "compare"
}
```

The primary question is pairwise:

```text
Which implementation better preserves the approved intent?
```

Never present a model-generated UX score as ground truth.

## Step 9: Agent implementation loop

Once the first scenario can detect experience drift:

```bash
intent build --from create-project-brief
intent verify --scenario create-project-brief
intent explain-drift
```

The agent gets the scenario, relevant repository map, approved decisions, and failed evidence. It does not get the entire project transcript.

## Step 10: Scale to hundreds of probes

Expand by adding parameterized families:

| Family | Examples |
| --- | --- |
| Browser | action replay, route reachability, backtracking, keyboard path |
| Visual | hierarchy, clipping, density, emphasis, responsive composition |
| Interaction | discoverability, focus, disabled state, undo, escape, persistence |
| State | loading, empty, error, offline, optimistic update, reconnect |
| React/Next | server/client boundary, hydration, route transitions, render evidence |
| Performance | long task, layout shift, duplicate request, cache reuse |
| Collaboration | presence, concurrent edit, convergence, conflict recovery |
| Semantic | copy intent, terminology consistency, explanation quality |

Each family contributes reusable probes with different inputs and evidence contracts. The registry, not the CLI, becomes the extension point.

## Human gates

There are only three mandatory human decisions:

1. approve or edit the generated scenario;
2. choose between competing experiences;
3. approve promotion into the product baseline.

Everything else should be automated, replayable, and undoable.

## Definition of “fast”

For one scenario run on a local app:

- cached rerun: under 5 seconds;
- browser-only rerun: under 30 seconds;
- full evidence run: under 2 minutes;
- report opens without rerunning the application;
- unchanged probes are never repeated.

These targets make the harness usable inside an agent loop instead of becoming a separate QA ceremony.
