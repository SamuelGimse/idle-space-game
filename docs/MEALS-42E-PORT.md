# 42e typed meal candidate (#8)

Draft implementation, not release acceptance. Use `?meals=1` on the modular Vue or offline candidate to opt in. The normal edition remains 42d. The experimental database, journal and writer lock use distinct names; exported experimental checkpoints are rejected by normal 42d. No published HTML or art is modified.

Reference: immutable recovery `b4b6d39b8fcf6405b69130b47c94646b3599dcac`. Timings and bonuses are unchanged. The model uses actual Journey destinations, Ellie-first reservations, physical collection and seat arrival, held capacity, single consumption and cancellation/refund. Family, sleep, transport, cargo and prioritized external work are protected. Source and adapters share one meal model.

Verification: Node 24/npm ci/verify and actual browser/IndexedDB/lock runs are required. Local checkout and Node 24 unavailable in the isolated environment. Original named rule documents missing; actual configs were read. No draft art integration or stable publication. Real route interruption, every-phase reload, bonus expiry and browser acceptance remain required before release.

## Acceptance follow-up

The typed candidate keeps the opt-in flag and existing provisional timing and balance. Meal readouts now expose actual consumption progress and non-stacking bonus percentages. Restore validates meal ownership, canonical destinations and consumption/bonus history on the detached session; an invalid save cannot partially replace the active game. New real-session scenarios cover each collection/carry/eating phase, physical chair and stool approaches, tomato-first fallback, return capacity, blocked routes, family/manual-flight interruption, suspended manual work, repeated debug clock, bonus replacement/expiry and corrupt snapshots. New HTTP tests exercise actual opt-in Vue and standalone saves, including simultaneous stable and meal writer locks, two-tab denial and stable rejection of a meal export. Synthetic stock-boundary inputs are explicitly labelled. No draft graphics have been approved or integrated; visual sitting/eating art remains gated by #4/#19. The published 42d and 42e HTML stay unchanged.

The meal scheduler now lets Callum reach his dining chair before Ellie enters the narrow stool aisle. This prevents the galley route deadlock found by the mixed-portion regression; both actors must reach their actual seats before eating progresses.
