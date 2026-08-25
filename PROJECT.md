# Intent Compiler project brief

## One sentence

Intent Compiler is an open-source experience evaluation harness that helps humans and coding agents determine whether a changing React or Next.js implementation still preserves the intended product experience.

## The problem

Agents can produce code that compiles, passes tests, and satisfies a literal prompt while still being wrong in ways that are difficult to verify programmatically:

- the primary action is technically available but hard to discover;
- the information hierarchy communicates the wrong priority;
- a workflow feels heavier than the brief intended;
- an empty or loading state changes the user’s mental model;
- a visual direction drifts from a previously approved product decision;
- a feature is overbuilt, underbuilt, or shaped like a generic category example;
- the interface remains functional but no longer feels like the same product.

These are not reliably captured by lint rules or unit tests. They require context, behavior, visual evidence, and comparison against intent.

## The product idea

Intent Compiler converts a short intent capsule into executable scenarios. A scenario is run against a real application and produces an evidence packet containing browser actions, screenshots, DOM and accessibility snapshots, timing, backtracking, state transitions, and the agent’s explanation of what it did.

The system then supports pairwise questions instead of pretending to produce an objective “UX score”:

> Which implementation better preserves this specific intent?

Human approvals become compact preference memory. Future agents and evaluations use those decisions without replaying an entire conversation or requiring a detailed specification.

## Agent-generated scenarios

The intended workflow begins with a short brief, not a manually authored test plan. An agent drafts a compact scenario, calls out assumptions and unknowns, and proposes observable evidence. A human approves or edits that draft. The approved scenario is then compiled into a graph of reusable programmatic probes.

This creates a useful separation:

```text
agent: interpret the brief
human: approve the interpretation
compiler: choose and schedule probes
tools: collect evidence
evaluator: explain evidence against intent
human: approve the experience decision
```

The project may eventually have hundreds of probes, but they should be parameterized and composable. Browser replay, screenshots, DOM snapshots, state transitions, network traces, performance samples, and semantic comparisons are tool families. The scenario compiler assembles the smallest useful set and caches shared evidence.

## First reference product

The initial reference application is a Notion-like collaborative workspace:

- workspace sidebar and page tree;
- block-based document editor;
- headings, paragraphs, checklists, quotes, and code blocks;
- keyboard and slash-command interactions;
- responsive mobile behavior;
- sharing and collaboration presence;
- loading, empty, offline, and reconnect states.

The first three scenarios are:

1. Create and organize a brief.
2. Invite a collaborator and understand the sharing state.
3. Recover from an empty, loading, or offline state.

## Core loop

```text
short brief
  -> intent capsule
  -> executable scenario
  -> browser evidence
  -> pairwise comparison
  -> approved experience memory
  -> agent implementation
  -> replay and drift explanation
```

## Product principles

1. Make subjective intent executable without pretending it is objective.
2. Prefer pairwise decisions over absolute UX scores.
3. Preserve decisions as small, inspectable artifacts.
4. Keep evidence replayable and separate from model opinion.
5. Make agents consume only the context relevant to the scenario.
6. Keep every promotion reversible and verifiable.

## Open-source boundary

The open-source core owns:

- scenario format and runner;
- browser evidence collection;
- artifact storage and replay;
- pairwise approval protocol;
- deterministic evidence collectors;
- provider-neutral agent adapters;
- CLI, MCP, CI, and reporter integrations.

Possible future hosted services may provide collaboration, large-scale evaluation, or shared preference registries, but the core workflow must remain usable locally with no credentials.

## Non-goals

- replacing Figma or a full visual design tool;
- building a general autonomous coding agent;
- claiming that an LLM can objectively judge product quality;
- becoming a generic lint suite;
- inventing a browser automation engine;
- requiring a hosted service to run a scenario.

## First proof of value

The project is valuable when it can take two working implementations of the same workflow and produce a useful, replayable explanation of which one better preserves the approved intent. If it cannot do that on the Notion-like reference app, more generation features should not be added.
