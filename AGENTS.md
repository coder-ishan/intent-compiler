# Agent guidance

Intent Compiler is an experience evaluation harness, not a lint suite.

## Repository ownership

- Intended GitHub owner: `coder-ishan`
- Intended repository namespace: `coder-ishan/intent-compiler`
- Do not store GitHub tokens or credentials in this repository.

Before changing code:

1. Read [PROJECT.md](./PROJECT.md) for the product thesis.
2. Read [STAGES.md](./STAGES.md) and identify the current proof stage.
3. Keep the scenario runner and artifact model ahead of mockup generation.
4. Preserve local-first operation and provider-neutral boundaries.

When implementing a feature, name the scenario it serves and the evidence it produces. Do not add a rule that only emits a warning without showing how it informs an experience decision.

Build order matters. Start with one scenario, one runner, and five probes. Do not add a large rule catalog or autonomous generation layer until the first scenario produces replayable evidence and a reviewer can make a decision quickly.
