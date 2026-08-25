export type IntentArtifact = {
  kind: 'repo-map' | 'blueprint' | 'test-plan'
  content: string
  confidence: number
}

export type CodexWorker = {
  generate: (request: { prompt: string; context: string }) => Promise<IntentArtifact>
}

/**
 * Provider-neutral boundary for the future local Codex worker.
 *
 * The browser prototype uses the deterministic worker below. A CLI bridge can
 * implement this same interface by invoking `codex exec --json` and returning
 * validated artifacts, without coupling the product UI to a model SDK.
 */
export const localWorker: CodexWorker = {
  async generate({ prompt }) {
    return {
      kind: prompt.includes('test') ? 'test-plan' : 'blueprint',
      content: 'Deterministic preview artifact. Connect a Codex CLI adapter for repository-aware generation.',
      confidence: 0.72,
    }
  },
}
