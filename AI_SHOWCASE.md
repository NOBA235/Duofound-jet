# JetBrains workflow case study · pending

This is a proposed investigation. No JetBrains IDE, Air or Junie session has been evidenced in this build. Codex implemented the game and ran the checks described in BUILD_LOG.md. Do not submit this file for the workflow bonus until a real JetBrains session is documented.

## Investigation to run in Junie

Open the repository in a supported IDE and give Junie the following proposed prompt. Preserve the actual prompt and tool version when you run it.

> Audit src/match.ts and src/recorder.ts for a case where an incremental top-ten ranking differs from an independent brute-force implementation. The existing test reuses the production pair and rank functions. Write an independent oracle using sets of shot IDs and per-shot angle errors. Include tied IDs with common prefixes, overlaps, event boundaries, duplicate submissions and shuffled insertion orders. Use physically valid traces. Run the smallest reproducible case before changing the matcher. If no counterexample exists, keep a useful regression test and report the search limits.

## Evidence to add

- Tool, version, date, actual prompt and link to the relevant commit — pending.
- Proposed change and smallest failing input, or documented negative result — pending.
- Developer review of the assumptions, rejected suggestions and accepted diff — pending.
- Before and after test output, measured result and remaining limitations — pending.

Run `npm.cmd run typecheck`, `npm.cmd test`, `npm.cmd run simulate` and `npm.cmd run build` in the JetBrains workflow. Compare results with the current baseline and explain any changes. Remove private IDE settings and secrets from any evidence. Link the finished file directly from Devpost if entering the bonus.
