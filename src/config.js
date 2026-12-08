// Central study configuration. Values that affect measurement are fixed
// before the first data collection (SPEC §5) and must not change afterwards.

// Bump by hand on every release so each CSV shows which app build measured it.
// Equals the git tag when tagging (v0.1.0 = pilot, v1.0.0 = study), "-dev" in between.
export const APP_VERSION = '0.1.0-dev';

// Version of the consent text the participant agreed to (fragebogen.csv,
// einwilligung_version). Change it whenever the consent text changes.
// v2 (22.11.): "zwei Übungsclips", the neutral icon description and the countdown
// before each clip in the text (one version for all three changes, no data under v1).
// v3 (23.11.): vision aid, colour vision and handedness are collected (possibly health
// data, voluntary, explicitly covered by the consent); closing questions in the text.
// v4 (1.12.): new checkbox wording, "Sicht" instead of "Sehhilfe", one result file
// ("eine Datei" instead of "zwei Dateien" in the consent text).
export const CONSENT_VERSION = '2026-12-v4';

// Results are returned as a Discord direct message (main way) or by e-mail
// (alternative) (SPEC §2, §7).
export const STUDY_DISCORD = 'drummerkingthomas';
// THM address of the study (not a private address).
export const STUDY_EMAIL = 'thomas.petritchenko@mni.thm.de';

// Valid response window after event_time_s, in milliseconds (SPEC §5).
export const RT_WINDOW_MIN_MS = 150;
export const RT_WINDOW_MAX_MS = 3000;

// The TP icon must not appear earlier than this after clip start (SPEC §4).
export const EVENT_TIME_MIN_S = 4;

// Minimum display time before Enter/button can continue on the colour
// announcement, the block hint and the practice feedback (SPEC §2), so a
// quick second key press cannot slip through.
export const MIN_SCREEN_MS = 1000;

// Countdown before every clip, in seconds (SPEC §2). The first frame of the clip
// is shown paused meanwhile; the clip plays afterwards.
export const COUNTDOWN_S = 3;

// Minimum size in physical pixels (SPEC §2, Darstellung).
export const MIN_PHYSICAL_WIDTH = 1280;
export const MIN_PHYSICAL_HEIGHT = 720;

// All clips are constant 60 fps (SPEC §4).
export const FPS = 60;

// Which reaction time drives gueltig/fehlalarm/verpasst (SPEC §5):
// 'frame' = rt_ms, 'interp' = rt_interp_ms.
// Decided 29.11. after the measurement validation (all 3 runs passed, rt_ms
// error median -10 ms, max 16.4 ms): stays 'frame'. rt_interp_ms is kept as a
// sensitivity column only.
export const RT_BASIS = 'frame';

// Valid participant IDs (SPEC §2). Inclusive ranges.
export const ID_RANGES = Object.freeze([
  Object.freeze({ min: 1, max: 99, kind: 'echt' }),
  Object.freeze({ min: 900, max: 999, kind: 'test' }),
]);

// Still image in the introduction (minimap with circled TP symbol), supplied
// by Thomas. Loaded like the clips (same origin, as blob), never stretched.
export const TP_EXAMPLE_URL = 'assets/icon-beispiel.png';

// Each practice clip may be repeated on request, at most this many extra
// attempts (so up to 3 attempts per practice clip, SPEC §2).
export const PRACTICE_MAX_REPEATS = 2;

// Relative URLs so the app also works under a sub-path.
export const CLIPS_DIR = 'clips/';
export const CLIPS_CSV_URL = `${CLIPS_DIR}clips.csv`;
