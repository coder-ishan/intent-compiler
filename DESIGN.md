# Intent Compiler Design

## Direction

Quiet indigo instrumentation: a focused engineering workspace under a dark, ink-blue shell, with an almost-white editor surface where the product work feels tangible. The contrast between the command surface and the document surface makes the compiler feel like a tool around the work, not a chat box replacing it.

## Color system

All colors use OKLCH tokens. Primary is seed-211 cobalt indigo. The editor surface is pure white; the app shell is near-black with a blue hue. Status colors are semantic and never the only carrier of meaning.

```css
--shell: oklch(0.16 0.035 268);
--shell-raised: oklch(0.205 0.042 268);
--shell-line: oklch(0.31 0.055 268);
--editor: oklch(1 0 0);
--editor-soft: oklch(0.975 0.006 260);
--ink: oklch(0.19 0.024 260);
--muted: oklch(0.47 0.025 260);
--primary: oklch(0.42 0.161 260);
--primary-bright: oklch(0.68 0.13 258);
--accent: oklch(0.72 0.14 56);
--success: oklch(0.64 0.14 150);
--danger: oklch(0.62 0.17 25);
```

## Typography

Use Inter/system-ui for the product UI and ui-monospace for code and artifact identifiers. Product UI uses a compact fixed scale. The editor uses a larger reading scale with a 68ch measure.

## Layout

Three zones: project rail, document surface, and compiler inspector. The document is always the visual anchor. On smaller screens, the rail and inspector become drawers; the editor keeps its reading measure.

## Interaction

Use 150–220ms state transitions, visible keyboard focus, and direct verbs. Pairwise decisions are deliberately one-click and reversible. Promotion and verification are always separate actions.
