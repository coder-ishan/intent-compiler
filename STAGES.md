# Product stages

This roadmap is intentionally staged around proof, not feature volume. Each stage has a stopping condition. The next stage should not begin because the previous one merely exists; it should begin because its claim has evidence.

## Stage 0: Reference world and benchmark

Timeline: 1–2 weeks.

Build one difficult but bounded reference app: the Notion-like collaborative workspace described in [PROJECT.md](./PROJECT.md). Seed it with real ambiguity and known experience failures.

Create 20–30 cases involving:

- discoverability;
- hierarchy;
- mobile reachability;
- loading, empty, error, and offline states;
- collaboration understanding;
- overbuilt and underbuilt interpretations;
- visual drift after a change.

Exit evidence:

- every case has a scenario and expected evidence;
- a human can replay each case;
- at least three distinct implementations can be compared;
- the team agrees on what “better preserves intent” means for the first scenarios.

## Stage 1: Intent capture, local compilation, and proof contract

Timeline: 2–4 weeks.

The first stage is not browser automation. An agent drafts a compact intent scenario, asks high-information multiple-choice questions in a development-only intent panel or CLI, and turns approved answers into proof predicates. A local semantic compiler renders representative DOM fragments and a state/action graph. A fast TypeScript AST mapper supplies React-tree-like source evidence.

Ship the first useful CLI:

```bash
intent scenario draft --brief brief.md --provider codex
intent scenario approve create-brief
intent compile --input semantic.json --out .intent/compiled
intent verify --scenario .intent/scenarios/create-brief.yaml --graph .intent/compiled/semantic-graph.json
intent ast map --path src --out .intent/maps/current.json
```

Capture:

- approved intent decisions and uncertainties;
- deterministic semantic HTML fragments;
- state and action reachability;
- JSX hierarchy, props, text, and source offsets;
- component measurements keyed by viewport;
- API, enum, cache, and network contracts;
- proof results with evidence and uncertainty.

Exit evidence:

- the same semantic input produces deterministic HTML and graph artifacts;
- a reviewer can inspect a proof without reading the whole source tree;
- AST diffs identify changed frontend structure before app startup;
- evidence and evaluator opinion are stored separately;
- no model or browser automation is required to run the basic proof loop.

## Stage 2: Intent capsules and project memory

Timeline: 3–5 weeks.

Add compact intent artifacts:

```text
.intent/
  capsule.yaml
  scenarios/
  decisions.jsonl
  preferences.jsonl
  evidence/
  baselines/
```

Support:

```bash
intent capture
intent explain
intent decisions
intent approve
```

Exit evidence:

- a 300–600 token capsule is enough to guide a scenario;
- settled choices survive a new agent session;
- agents receive less context than a full project transcript;
- a reviewer can inspect why a preference exists and undo it.

## Stage 3: Pairwise experience evaluation

Timeline: 4–6 weeks.

Compare:

- implementation versus approved baseline;
- generated variant A versus generated variant B;
- old release versus pull request;
- agent implementation versus reference experience.

Commands:

```bash
intent compare --scenario create-brief
intent approve A
intent reject B --reason "too much chrome before writing"
intent explain-drift
```

Exit evidence:

- reviewers prefer pairwise comparison to an absolute score;
- decisions can be represented in a compact, diffable format;
- the system can explain changed behavior without claiming certainty;
- repeated decisions improve future comparisons.

## Stage 4: Agent implementation loop

Timeline: 4–6 weeks.

Add provider-neutral agent workers. The first adapter can call a local Codex CLI, while the product remains independent of one model provider.

```bash
intent build --from create-brief
intent verify --scenario create-brief
intent explain-drift
```

The agent receives only:

1. the capsule;
2. the relevant repository map;
3. approved experience memory;
4. the scenario;
5. the required evidence contract.

Exit evidence:

- the agent makes smaller changes because the context is scoped;
- generated tests are derived from scenarios and decisions;
- implementation promotion is separate from mockup approval;
- rejected directions are not regenerated without a reason.

## Stage 5: Experience drift and optimization evidence

Timeline: 6–8 weeks.

Add collectors for issues that affect the experience but are not the product’s main abstraction:

- overflow and clipping;
- focus and keyboard reachability;
- hydration instability;
- duplicate requests;
- cache invalidation behavior;
- long tasks and layout shift;
- React render and route transition costs.

These are evidence attached to a scenario, for example:

```text
Scenario: invite collaborator
Result: user found invite in 11 seconds
Evidence: invite action became visible after opening settings
Evidence: three requests occurred during one navigation
Conclusion: workflow is slower and less obvious than approved baseline
```

Exit evidence:

- collectors explain likely impact instead of emitting isolated warnings;
- performance advice is measured against a baseline;
- cache suggestions include invalidation and correctness evidence;
- the system catches meaningful experience regressions in the reference app.

## Stage 6: Open-source ecosystem

Timeline: ongoing.

Open plugin interfaces for:

- Next.js;
- Vite React;
- Remix;
- design systems;
- accessibility collectors;
- Playwright and browser providers;
- agent providers;
- CI reporters;
- MCP servers;
- domain scenario packs.

Community contributions should primarily add scenario packs, evidence collectors, and adapters, not arbitrary product UI.

Exit evidence:

- external contributors can add a scenario pack without understanding the core runner;
- a third-party React/Next app can run the CLI without modifying its source;
- the project has a stable artifact format and versioning policy.

## What not to build yet

- a full visual editor;
- autonomous “make it good” mode;
- absolute UX scores presented as truth;
- hosted dashboards before local replay works;
- large rule catalogs before scenario evidence is reliable;
- database and migration evaluation before the frontend experience loop is proven.
