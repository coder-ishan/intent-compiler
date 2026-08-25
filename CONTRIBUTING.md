# Contributing

Thanks for helping build Intent Compiler.

## Contribution order

Before opening a large pull request, start with an issue or discussion that identifies:

- the user scenario;
- the intent being evaluated;
- the evidence that would make the result useful;
- how a reviewer can replay it;
- what is intentionally out of scope.

The project prefers a small scenario pack or evidence collector over a broad framework abstraction.

## Local development

```bash
npm install
npm run dev
npm run build
```

The current playground is deterministic and local-first. Do not add credentials, remote telemetry, or provider-specific API calls to the default path.

## Design rules

- Keep evidence separate from evaluator opinion.
- Do not turn subjective judgments into fake precision.
- Prefer pairwise comparison to universal scoring.
- Keep artifacts diffable and human-readable.
- Make decisions reversible.
- Keep the core usable without an agent provider.

## Pull requests

Every pull request should explain:

1. the scenario or workflow it affects;
2. the evidence added or changed;
3. how the behavior was verified;
4. any uncertainty that remains.

## Code of conduct

Be specific, patient, and respectful. Review the evidence and reasoning, not the person.
