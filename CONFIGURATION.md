# Configuration surface

The configuration should make the verifier adaptable to a real project without forcing the project to rewrite its architecture.

Proposed file: `intent.config.ts`.

```ts
export default {
  framework: 'next',
  sourceRoots: ['src', 'app', 'components'],
  backendRoots: ['server', 'api', 'packages/db'],
  schemaSources: ['openapi.json', 'packages/contracts/src'],
  routeSources: ['app', 'src/pages', 'next.config.ts'],
  generatedSources: ['src/generated'],
  designSystem: {
    components: ['Button', 'Dialog', 'Toast', 'TextField'],
    tokens: ['src/styles/tokens.css'],
  },
  viewports: [
    { name: 'desktop', width: 1440, height: 900 },
    { name: 'mobile', width: 390, height: 844 },
  ],
  profiles: {
    editor: {
      scenarios: ['create-project-brief', 'invite-collaborator'],
      requiredEvals: ['navigation', 'states', 'agent-contract', 'performance-cache'],
    },
  },
  performance: {
    maxInitialRequests: 30,
    maxLongTaskMs: 200,
    maxInteractionMs: 100,
    maxDuplicateRequests: 0,
  },
  cache: {
    directory: '.intent/cache',
    reuseAcrossCommits: true,
    redact: ['cookie', 'authorization', 'email'],
  },
} satisfies IntentConfig
```

## Configuration rules

- Local project configuration overrides generic detection.
- Generated code and vendored code are excluded by default.
- A profile may require an eval family but may not silently lower its severity.
- Performance budgets can be stricter per route or scenario.
- Backend adapters must declare how schemas, routes, migrations, and generated types are discovered.
- Cache keys include commit, configuration hash, scenario, environment, and tool version.
- Redaction runs before evidence is written to disk.

## Adapters

The first adapters should target:

1. Next.js App Router;
2. Next.js Pages Router;
3. Vite React;
4. common OpenAPI and generated TypeScript contracts;
5. PostgreSQL migration folders;
6. Playwright-compatible runtime snapshots.

An adapter should return facts and locations. It should not decide whether the product experience is good.
