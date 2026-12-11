# Idle Space Game — Sound Audit and Near-Silence Mix v0.2

**Audit:** 11 December 2026. **Source:** the uploaded `Idle_Space_Sound_Design_v0.1.zip`, `Idle_Space_Sound_Web_v0.1.zip`, its `manifest.json`, `soundboard.html`, the 43 WAV and 43 OGG files, and the 78-second preview. This is an audit of the audio deliverables, not a claim about the current game's runtime audio.

## Decision

**Quiet, eerie, almost silent.** Silence is the normal state. A tiny, worn hull hum is present only if the camera is inside a matching room. No standard music bed. No regular pinging, robot-status chorus, continuous notification stream or loud industrial soundscape. The player should be able to watch Callum and Ellie for minutes with nearly no audible events. Strangeness comes from the contrast between that quiet and very rare unexplained signals.

## First-pass findings in v0.1

| Severity | File/system | Evidence | Resolution in v0.2 |
|---|---|---|---|
| Critical | `soundboard.html` | Its slider starts at 70% and applies only that overall volume. It never reads `suggestedGainDb`. Files therefore play much louder in the preview than the documented per-file mix. | Apply attenuation directly to all WAV/OGG deliverables; no hidden gains required. New soundboard plays the actual quiet mix. |
| High | Both music tracks | `manifest.json` sets `loop: true` for both pieces. | Set `loop: false`, mark as rare story-only, no background music. |
| High | Simultaneous rooms and machines | v0.1 describes caps but has no enforceable playback policy. Multiple ambient, machine, motor and robot loops can create a constant soundtrack. | One room tone, one machinery loop and one robot loop at most; keep only locally relevant audio. |
| High | Routine notifications | `furnace_batch_complete`, `robot_task_done`, `robot_battery_empty`, `robot_full_charge`, `robot_sleep` are all present as cues and could repeat throughout idle play. | Muted by default; completion is visible in UI rather than audible. |
| Medium | Loud transients | Raw `furnace_ignite` peaks at about -0.7 dBFS, doors at about -3.4 dBFS and outer airlock at about -2.7 dBFS. | Bake reductions into samples to peaks around -32 to -34 dBFS. |
| Medium | Repeated pings, steps, charging loops | Short cues and automatic loops can accumulate as player fleet grows. | Manual radar ping only; low footsteps; a single charger sound for the whole nearby Robot Bay. |
| Correct | EVA sound perspective | v0.1 correctly excludes sound transmission through exterior vacuum and limits EVA sound to inside helmet, radio and physical contact. | Retained, with even quieter mix. |
| Correct | Existing WAV/OGG completeness | All 43 manifest assets have valid stereo 32 kHz WAV and OGG counterparts. | Retained all 43 IDs and file paths. |

**Important:** v0.1's documented bus volumes are not already embedded in the original samples. For example, the raw cabin ambience has ~-27 dBFS RMS, whereas its original suggested -12 dB mix would have been ~-39 dBFS RMS. The old soundboard at 70% playback yields about -30 dBFS RMS. In v0.2, the baked cabin ambience is approximately -55 dBFS RMS.

## New measured levels

These are measured digital sample levels, not verified subjective loudness or LUFS. All results depend on playback hardware and volume.

| Sound | v0.1 raw peak | v0.2 rendered peak | Policy |
|---|---:|---:|---|
| Furnace ignition | -0.7 dBFS | -32.0 dBFS | Only on transition to work, nearby |
| Door open | -3.4 dBFS | -32.0 dBFS | Actual door movement, near camera |
| Airlock outer door | -2.7 dBFS | -34.0 dBFS | From inside / helmet contact only |
| Radar ping | -10.5 dBFS | -45.0 dBFS | Manual scan, never rhythmic automatic ping |
| Robot dock | -9.1 dBFS | -37.0 dBFS | Only near Robot Bay, at most once per 12 s |
| Soft critical warning | -20.7 dBFS | -33.0 dBFS | One quiet event on a new critical fault |

| Loop | New average RMS | Allowed when |
|---|---:|---|
| Cabin ambience | -55.0 dBFS | Camera in living area |
| Cockpit ambience | -56.0 dBFS | Camera in cockpit |
| Engine-room ambience | -53.5 dBFS | Camera in engine room |
| EVA helmet ambience | -59.0 dBFS | Player following suit perspective |
| Furnace loop | -60.4 dBFS | Nearby furnace actively processing |
| Engine loop | -57.0 dBFS | Camera in engine room, engine working |
| Robot rolling | -60.7 dBFS | One nearest moving robot |
| Robot charging | -63.0 dBFS | At most one charger loop per nearby bay |

The remaster is deliberately not normalized. The full soundscape preview is also not normalized or artificially boosted.

## Sound rules for implementation

1. **Silence first:** no audio autoplay, no music loop, no periodic notification timers. A silent game mode remains fully playable.
2. **One room tone:** crossfade one nearby interior ambience over 3 seconds as the camera changes rooms. Never run all four ambient tracks together. Exterior camera view has no ambient sound.
3. **Rare story music:** use `music_home_in_the_dark_60s` or `music_unidentified_signal_32s` once for a hand-authored meaningful discovery or family moment, never simply because the player is idle. Minimum spacing target 30 minutes. No loops.
4. **Robot sounds:** battery hits 0 → robot returns to assigned charging port → charges to 100% → goes back to work. Routine completion/full-charge/depleted noises OFF by default. Charging ambience is one barely audible bay-level sound, not one per robot.
5. **No constant status beeps:** radar is normally silent. Manual scan ping can be played softly. New important findings receive one rare cue, not repeated reminders. Warning sounds only when a *new critical* repairable fault first occurs.
6. **Foley:** only the nearest footsteps or mechanical contacts may be heard and only when physically triggered. No SFX per game tick, frame, UI refresh, or replayed load events.
7. **EVA:** airlock venting is audible from inside. Outside the hull: silence in vacuum, except Callum's suit air, radio and direct/tether-transmitted vibration. No external whooshes, explosions or ambient space wind.
8. **Performance and control:** at most one ambient loop, one machinery loop, one robot loop, two short SFX voices, and one rare music track. Drop low-priority distant sounds rather than summing hundreds. Mute sounds when tab is hidden; do not replay missed one-shots.
9. **Default UI:** Sound on but near-silent, a master mute plus ambience / effects / music controls optional. No demand that the player turn the sound down manually to get the intended result.
10. **Game state:** no animation waits on audio. Stopping/muting should never affect jobs, robot charging, EVA safety or saved progress.

## Acceptance test checklist

- 10 minutes watching an idle ship with no active work: no music, pings, robot notifications or repeating event sounds. Only faint single-room ambience may remain.
- 20 busy machines and 30 robots: audibly at most one selected machinery loop and one nearby robot loop; no chorus of completion pings.
- Manual flight and autopilot: low engine tone only when relevant; camera viewing remote stars is silent.
- Robot goes empty and recharges: no battery beep; one quiet dock sound may occur if close enough; charge loop vanishes at 100%.
- EVA across damaged solar panel: no air-propagated exterior audio; helmet and contact cues only; pressure changes audible inside the airlock.
- A rare unique contact: one restrained signal and optional one-shot score; returning to location does not re-trigger automatically.
- Loading a save, changing camera zoom, opening panels or switching tabs: no sound bursts; volume changes immediate.
- Listen on headphones, speakers and low-volume laptop. Check for intermittent clicks and audible loop seams; the numeric audit cannot replace this listening test.

## Deliverables and limits

- `wav/`, `ogg/`: 43 rebalanced stereo files. Original IDs and durations preserved.
- `manifest.json`: exact usage, measured levels, baked gains, distance and cooldown hints.
- `runtime-policy.json`: default near-silent rules without the individual asset list.
- `soundboard.html`: preview at actual quiet level, with an optional +14 dB audition mode.
- `Idle_Space_Soundscape_v0.2.mp3`: 72-second example at the intended quiet playback level.

**Not yet integrated into the current game.** This package cannot guarantee the released game remains silent until the audio manager enforces `runtime-policy.json` and the scenes are tested in context. The original v0.1 sound pack is preserved separately.
