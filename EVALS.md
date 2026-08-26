# Evaluation catalog

The catalog is the contract for the verifiability loop. It is intentionally extensive, but entries are grouped by runner family so the project can implement one family at a time without losing coverage.

The current registry covers more than one hundred evaluation contracts across:

- product experience and UX heuristics;
- interaction reachability and focus behavior;
- loading, empty, error, success, offline, and optimistic states;
- responsive composition, overflow, clipping, offsets, and viewport behavior;
- accessibility semantics;
- agent mistakes such as overbuilding, hallucinated APIs, duplicate primitives, naming drift, and invented frontend enums;
- React and Next.js architecture;
- backend API fit, migrations, permissions, pagination, and idempotency;
- performance, rendering, request waterfalls, and cache correctness;
- collaboration and reconnect behavior;
- content, terminology, localization, and trust.

## Runner families

- `frontend-ast`: fast TypeScript/JSX source map and diff.
- `semantic-graph`: local compiled DOM and state graph.
- `layout-snapshot`: component bounds, offsets, overflow, and viewport measurements.
- `event-trace`: semantic action and state-transition replay.
- `api-contract`: frontend source compared with backend routes, schemas, generated types, and migrations.
- `performance-sample`: render, request, cache, long-task, and transition measurements.
- `model-judge`: evidence interpretation against approved intent, never an unsupported universal score.

## Evidence contract

Every eval declares the evidence it needs. A future runner may emit `proven`, `contradicted`, `unknown`, or `requires_human_choice`. The catalog itself does not claim that an eval is implemented. It prevents the project from adding an opinion without defining how that opinion can be verified.

## Canonical enum integrity

`agent-contract.invented-frontend-enum` and `agent-contract.enum-naming-drift` are intentionally separate:

1. detect whether the frontend duplicated a backend enum;
2. detect whether a deliberate UI mapping is explicit, centralized, and tested.

The desired implementation is generated type reuse where possible, or one named adapter at the boundary when product language genuinely differs.

## Fast map and diff

The first source evidence path is a TypeScript AST map. It records JSX hierarchy, component-like element names, props, source offsets, and text. A diff can identify changed nodes before any app startup or browser session. Runtime measurements are a separate artifact, keyed by component ID and viewport, so layout and performance changes can be compared without replaying a user journey.
