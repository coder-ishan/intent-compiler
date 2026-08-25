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
