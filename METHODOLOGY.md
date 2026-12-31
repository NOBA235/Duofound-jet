# Why this teammate?

Each recording defends the same core against the same 27 shots. Two recordings earn one point for every distinct shot either shield blocks. The score measures shared coverage on this course. It makes no claim about personality, identity or esports skill.

## Course and replay

The host saves the seed, event ID, rules version and generated manifest. The nine 200-tick waves share a 60 Hz simulation. Each single crosses at offset 75 and each pair at 169. A pair is separated by at least 100°. A 52° shield can block just one member. The solo maximum is 18. The duo maximum is 27. Curves change the approach and settle on the marked bearing.

The circular turn has 65,536 positions. The half-width is rounded to 4,733 units with an inclusive edge. Pointer tracking uses the shortest path, capped at 2,184 units per tick. Keys turn about 300° per second. A center dead zone holds the previous direction. Input timestamps determine the tick. A long frame over 650 ms interrupts play. Leaving the tab or walking away discards the partial trace.

Each tick saves exactly the unsigned 16-bit position used to resolve every crossing on that tick. The 1,800 positions occupy 3,600 bytes before metadata. A 27-bit mask and 27 angular errors support matching. Replays index those positions by elapsed playback time. A slowdown changes which frames are displayed. It cannot rescore a crossing. The host validates lengths, continuity, version, event, course, errors and mask when reading a trace. A changed manifest must use a new version and separate board.

## Pair ranking

For a new run, scan previous eligible booth metadata once. Prefer more set bits in the union, then a larger contribution by the player with fewer unique saves. If still tied, minimize summed angular error over covered shots. When both shielded the same shot, take the smaller error. Finally compare sorted run IDs in lexical order. Completion dates have no role. The solo comparison uses the highest previous eligible solo score with ties resolved by ID.

The host retains ten unordered pairs and the current visitor’s best match. Only pairs involving a new run need to be considered. Cost grows linearly per new visitor, with no table of paired traces. Metadata and traces are stored separately. The latest real pair is available to the wall. A labeled house fallback, guest challenge and sample are excluded from the event table. Repeated visits by one person are indistinguishable from different visitors.

## Worked example

In each wave a 1 represents the single, 2 the first split shot and 4 the second. Sum the flags, shift each wave left by three times its zero-based index and combine them.

| Run | Wave masks | Solo | With YOU |
| --- | --- | --- | --- |
| YOU | 3 5 2 3 5 5 2 5 3 | 16/18 | — |
| ACE | 3 3 3 5 5 5 5 5 3 | 18/18 | 21/27 |
| KAI | 4 3 5 5 2 3 5 2 5 | 15/18 | 27/27 |

YOU saved 12 shots alone, KAI saved 11 alone and both saved four. ACE covered five of the eleven YOU missed. KAI wins. The sample feeds targets through the same turn cap and crossing rules as the player. The highlight prefers a complementary split, weighting late waves and near-edge catches. Without a split it falls back to a unique save or skips to the recap.

## Evidence and limits

**Simulation.** Run `npm.cmd run simulate` on Node 24. Seed 20261230 drives the course and a separate seeded choice stream. Each virtual run independently attempts 80% of singles and 75% of splits, choosing either side evenly. One aiming offset is drawn per run from −4,500 through 4,500 units. Intended misses steer clear. These assumptions do not model real fan behavior.

Across 1,000 generated runs, 939 of 999 arrivals with a prior partner strictly improved coverage versus the strongest prior solo run. Three selected pairs were perfect. Zero masks disagreed with the planned waves, zero duplicate submissions were accepted and 100 simulation resets included 50 abandoned turns with no stale initial state. The simulator uses no storage.

A fixed shield at north scored 5/18. A bot alternating between the split targets every tick scored 10/18. Two bots covering all singles and opposite sides scored 27/27. Memorization or coordination can make a fixed course easy. The board is local and unsuited for tamper-resistant competition. Start a fresh event for a new course.

**Browser checks.** Automated Chrome inputs and controlled time demonstrated the house round, two complementary booth traces, wall, offline reload, guest exclusion, interruptions and resets. The small ranking test exhaustively sorts every unordered pair for each prefix of 36 seeded runs. See BUILD_LOG.md for the measured environment. Real visitor behavior and sustained performance on the 4 GB booth machine remain unmeasured.
