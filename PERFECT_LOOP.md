# The high-confidence verifiability loop

The tool should optimize for a small, fast, trustworthy feedback packet that an agent can consume immediately. “Perfect” means strong evidence and explicit uncertainty, not a magical universal UX score.

## 1. Intent ambiguity budget

The scenario agent should measure unresolved ambiguity before implementation:

```text
ambiguity: 7 decisions
high-impact: 3
low-impact: 4
recommended questions: 3
```

Ask only questions whose answers would change architecture, workflow, naming, state, or verification. Do not waste a question on a settled spacing preference.

## 2. Proof slicing

For each changed line, calculate the smallest set of scenarios and proofs it can affect. An agent should see:

```text
changed file: InviteButton.tsx
affected proofs:
  - collaboration-discoverable
  - permission-feedback
  - mobile-primary-action
affected API contracts:
  - POST /workspaces/:id/invitations
```

Unrelated scenarios should not rerun.

## 3. Evidence provenance

Every claim needs:

- source artifact;
- commit and environment;
- tool and version;
- exact input;
- timestamp;
- cache key;
- confidence and uncertainty.

The model must never be able to cite an untraceable observation.

## 4. Counterexamples, not only failures

When a proof is contradicted, return the smallest counterexample:

```text
Proof: invite reachable within 2 transitions
Counterexample:
  workspace.empty
    -> settings
    -> permissions
    -> share
Observed minimum: 3 transitions
Expected maximum: 2
```

Counterexamples make agent fixes more precise than prose feedback.

## 5. Independent verifier passes

Separate the agent that proposes a change from the verifier that judges it. A third reducer should remove redundant evidence and find the smallest failing proof. This avoids an agent declaring its own work correct.

## 6. Mutation testing for the eval catalog

Every important eval should have seeded mutations:

- remove a route link;
- change a backend enum value;
- hide the mobile action;
- invalidate the wrong cache key;
- remove the error state;
- add an unnecessary client boundary;
- duplicate a request;
- move a destructive action into the primary position.

The catalog is trusted only when it catches the mutation it claims to catch.

## 7. Baselines and intent drift

Keep three separate baselines:

```text
source baseline       what the repository looked like
experience baseline   what humans approved
performance baseline  measured runtime behavior
```

A change may be technically valid but intentionally experience-breaking. The report must distinguish approved change, drift, and unknown.

## 8. Backend capability suggestions

When frontend intent cannot be satisfied by existing APIs, the tool should propose a backend capability packet instead of encouraging fake local state:

```text
missing capability: invite collaborator
suggested API: POST /workspaces/:id/invitations
request shape: { email, role }
response shape: { invitationId, status }
permission: workspace.invite
idempotency: invitation key required
cache effects: invalidate workspace.members
migration: none
frontend impact: replace local invitation state
```

Suggestions remain proposals until a human approves the contract.

## 9. Runtime snapshot without user automation

Use one controlled local render pass to collect:

- semantic DOM;
- component identity;
- bounding rectangles and offsets;
- viewport visibility;
- load state;
- render and interaction timings;
- request and cache events.

Do not simulate a human clicking through every path when a semantic state graph can answer the question directly. Use browser layout only where geometry is impossible to prove statically.

## 10. Configuration profiles

Projects need named profiles:

```text
workspace-editor
mobile-web
admin-console
public-marketing
collaborative-realtime
```

Each profile selects scenarios, viewports, backend adapters, performance budgets, language sets, and required proof families.

## 11. Resource and cache budgets

Every run should expose:

- cold and warm duration;
- cache hit rate;
- reused evidence count;
- tokens sent to the agent;
- browser or compiler work avoided;
- proof coverage gained.

The loop is successful only if verification gets faster as the repository grows.

## 12. Environment matrix

Proofs should declare environment dimensions rather than relying on one laptop:

- viewport and device scale;
- reduced motion;
- locale and text expansion;
- timezone;
- color scheme;
- network quality;
- permission role;
- feature flags;
- cold or warm cache.

The runner should execute only dimensions relevant to the scenario.

## 13. Privacy and redaction

Evidence must support configurable redaction for:

- tokens and cookies;
- user names and email addresses;
- document contents;
- network payloads;
- source paths;
- proprietary API schemas.

Local-first must be a real property, not a marketing phrase.

## 14. Failure taxonomy

Every failure should be classified as one of:

```text
implementation_error
contract_mismatch
experience_drift
missing_backend_capability
performance_regression
environment_gap
insufficient_evidence
human_decision_required
```

This gives agents a useful next action instead of one undifferentiated red result.

## 15. Agent handoff packet

The agent should receive a compact packet:

```json
{
  "scenario": "create-project-brief",
  "decision_changes": 2,
  "proven": 19,
  "failed": 1,
  "unknown": 2,
  "counterexamples": ["..."],
  "affected_files": ["InviteButton.tsx", "workspace-api.ts"],
  "suggested_backend_contracts": ["..."],
  "next_action": "fix contract mismatch"
}
```

This is the core optimization: agents receive actionable evidence, not another large conversation.
