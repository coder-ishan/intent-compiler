# Intent Compiler

Open-source infrastructure for evaluating whether an evolving React or Next.js application still expresses its intended experience.

The hard problem is not checking whether code follows a rule. It is checking whether a user can still understand and complete an intended workflow after an agent or engineer changes the product. Intent Compiler makes that evaluable through executable scenarios, browser evidence, pairwise approval, and compact project memory.

The first product surface is the Intent Arena: a scenario runner for a Notion-like collaborative workspace. The included browser playground makes the idea tangible, but the repository’s long-term core is the scenario and evidence harness described in [PROJECT.md](./PROJECT.md) and [STAGES.md](./STAGES.md).

## Run the playground

```bash
npm install
npm run dev
```

Open `http://localhost:4173`.

## Stage 1 CLI

Generate a compact scenario from a brief using the deterministic fixture provider:

```bash
npm run intent -- scenario draft \
  --brief examples/create-project-brief.md \
  --id create-project-brief \
  --provider fixture

npm run intent -- scenario validate .intent/scenarios/create-project-brief.yaml
npm run intent -- scenario approve create-project-brief
npm run intent -- scenario show create-project-brief

npm run intent -- compile \
  --input examples/create-project-brief.semantic.json \
  --out .intent/compiled

npm run intent -- verify \
  --scenario .intent/scenarios/create-project-brief.yaml \
  --graph .intent/compiled/semantic-graph.json

npm run intent -- ast map --path src --out .intent/maps/current.json
```

To use the local Codex CLI as the scenario generator:

```bash
npm run intent -- scenario draft \
  --brief examples/create-project-brief.md \
  --id create-project-brief \
  --provider codex
```

The agent produces the scenario, assumptions, uncertainties, and evidence requests. The deterministic validator checks the shape, observability, implementation leakage, and token budget. A human approval is required before the scenario becomes eligible for later execution stages.

Stage 1 also includes a local semantic compiler and fast TypeScript AST map/diff. The compiler emits deterministic HTML fragments and a state/action graph. The proof engine verifies reachability, visibility, responsive contracts, and backend/frontend contract reuse without driving the UI or interpreting screenshots. See [EVALS.md](./EVALS.md) for the extensive evaluation catalog.

## Repository map

- [PROJECT.md](./PROJECT.md): product thesis, boundaries, and non-goals.
- [STAGES.md](./STAGES.md): staged evolution from scenario capture to an open-source ecosystem.
- [ARCHITECTURE.md](./ARCHITECTURE.md): proposed technical boundaries and artifact model.
- [CONTRIBUTING.md](./CONTRIBUTING.md): contribution workflow and design principles.
- `.agent-intent/`: the first compact intent artifacts and approval memory.
- `src/lib/codexAdapter.ts`: provider-neutral boundary for a future local agent worker.

## The first proof

Given two working implementations of the same workflow, can the harness explain which one better preserves the approved intent using replayable evidence?

That proof comes before autonomous code generation. Lint, accessibility, overflow, cache, and performance measurements are evidence collectors inside the larger experience evaluation loop, not the product itself.
