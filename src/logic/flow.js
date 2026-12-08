// Study flow as a pure state machine (SPEC §2). No DOM, no timers.
//
// The whole session is a fixed list of steps built from the session plan.
// transition(state, event) returns a new state; events that do not fit the
// current screen are ignored (same state object returned).
import { meetsMinSize, physicalSize } from './display.js';
import { parseMinionAnswer } from './answers.js';
import { MIN_SCREEN_MS, PRACTICE_MAX_REPEATS } from '../config.js';

/**
 * Guarded screens only continue once they have been visible for
 * MIN_SCREEN_MS. Events carry elapsedMs = time since the screen was shown.
 */
const shownLongEnough = (e) => Number.isFinite(e.elapsedMs) && e.elapsedMs >= MIN_SCREEN_MS;
const guarded = (handler) => (s, e) => (shownLongEnough(e) ? handler(s, e) : s);

/**
 * Build the ordered list of steps for a session plan (from buildSessionPlan).
 *
 * Clip steps come in triples announce -> clip -> minion and carry:
 *   block, position, phase ('uebung' | 'trial'), trialNr (0 for practice,
 *   1..6), clip. Each block has two practice clips (plan.practices), each
 *   followed by a feedback screen (practice_feedback) that offers a repeat.
 *   Practice steps also carry practiceNr (1 or 2) and practiceCount.
 *   There is no practice clip in the introduction.
 */
export function buildSteps(plan) {
  const steps = [];
  const push = (s) => steps.push(Object.freeze(s));
  const clipTriple = (info) => {
    push({ screen: 'announce', ...info });
    push({ screen: 'clip', ...info });
    push({ screen: 'minion', ...info });
  };

  push({ screen: 'consent' });
  push({ screen: 'demographics' });
  push({ screen: 'intro' });
  push({ screen: 'fullscreen' });

  for (const b of plan.blocks) {
    const common = { block: b.block, position: b.position, satz: b.satz, seed: b.seed };
    push({ screen: 'loading', ...common });
    push({ screen: 'block_hint', ...common, positionChanged: b.block > 1 });
    b.practices.forEach((clip, i) => {
      const practice = {
        ...common, phase: 'uebung', trialNr: 0, practiceNr: i + 1, practiceCount: b.practices.length, clip,
      };
      clipTriple(practice);
      push({ screen: 'practice_feedback', ...practice });
    });
    b.trials.forEach((clip, i) => clipTriple({ ...common, phase: 'trial', trialNr: i + 1, clip }));
    push({ screen: 'tlx', block: b.block, position: b.position });
  }

  // Closing questions (23.11.): open question first, preference second. The
  // preference question names the minimap position and must not prime the open answer.
  push({ screen: 'open_question' });
  push({ screen: 'preference' });
  push({ screen: 'done' });
  return Object.freeze(steps);
}

/** Initial state. */
export function createFlow(plan) {
  const steps = buildSteps(plan);
  return Object.freeze({
    steps,
    index: 0,
    fullscreenIndex: steps.findIndex((s) => s.screen === 'fullscreen'),
    resumeIndex: null, // where to continue after re-entering fullscreen
    pendingFullscreen: false, // fullscreen lost during clip/loading
    terminal: null, // {screen: 'error', reason, ...}
    inputError: null, // e.g. 'minion_invalid'
    // Attempt of the current practice clip: 1, or up to 1 + PRACTICE_MAX_REPEATS.
    practiceAttempt: 1,
  });
}

/** Repeats of the current practice clip still allowed (SPEC §2). */
export const repeatsLeft = (state) => Math.max(0, PRACTICE_MAX_REPEATS - (state.practiceAttempt - 1));

/** The screen to show now (a step, or a terminal screen). */
export function currentStep(state) {
  return state.terminal ?? state.steps[state.index];
}

function update(state, changes) {
  return Object.freeze({ ...state, ...changes });
}

/** Screens after the fullscreen step and before 'done' must run in fullscreen. */
function requiresFullscreen(state, index) {
  return index > state.fullscreenIndex && state.steps[index].screen !== 'done';
}

function advance(state) {
  const next = state.index + 1;
  if (next >= state.steps.length) return state;
  if (state.pendingFullscreen && requiresFullscreen(state, next)) {
    return update(state, {
      index: state.fullscreenIndex, resumeIndex: next, pendingFullscreen: false, inputError: null,
    });
  }
  return update(state, { index: next, inputError: null });
}

function fail(state, reason, details = {}) {
  return update(state, { terminal: Object.freeze({ screen: 'error', reason, ...details }) });
}

// Event types accepted per screen and how they are handled.
const HANDLERS = {
  // Only an explicit tick continues. There is no "decline" state: whoever
  // does not want to take part closes the page (SPEC §2).
  consent: {
    CONSENT: (s, e) => (e.agreed === true ? advance(s) : s),
  },
  demographics: { NEXT: advance },
  intro: { NEXT: advance },
  fullscreen: {
    FULLSCREEN_ENTERED: (s, e) => {
      const { innerWidth, innerHeight, devicePixelRatio } = e;
      if (!meetsMinSize(innerWidth, innerHeight, devicePixelRatio)) {
        return fail(s, 'too_small', { physical: physicalSize(innerWidth, innerHeight, devicePixelRatio) });
      }
      if (s.resumeIndex !== null) {
        return update(s, { index: s.resumeIndex, resumeIndex: null, inputError: null });
      }
      return advance(s);
    },
  },
  loading: {
    LOADED: advance,
    LOAD_FAILED: (s, e) => fail(s, 'load_failed', { message: e.message ?? '' }),
  },
  block_hint: { NEXT: guarded(advance) },
  // The clip is loaded while the announcement is shown (SPEC §2), so loading can fail here.
  announce: {
    START: guarded(advance),
    CLIP_FAILED: (s, e) => fail(s, 'clip_failed', { message: e.message ?? '' }),
  },
  clip: {
    CLIP_ENDED: (s, e) => (e.missingPresentationTime ? fail(s, 'browser') : advance(s)),
    CLIP_FAILED: (s, e) => fail(s, 'clip_failed', { message: e.message ?? '' }),
  },
  minion: {
    MINION_ANSWER: (s, e) => {
      const parsed = parseMinionAnswer(e.value);
      if (!parsed.ok) return update(s, { inputError: 'minion_invalid' });
      return advance(s);
    },
  },
  practice_feedback: {
    // Repeat is the participant's choice (button), at most PRACTICE_MAX_REPEATS
    // times per practice clip: back to the announcement of the same clip (the
    // feedback is three steps after it). NEXT continues with the next clip.
    REPEAT: guarded((s) => (repeatsLeft(s) === 0
      ? s
      : update(s, { index: s.index - 3, practiceAttempt: s.practiceAttempt + 1, inputError: null }))),
    NEXT: guarded((s) => update(advance(s), { practiceAttempt: 1 })),
  },
  tlx: { NEXT: advance },
  open_question: { NEXT: advance },
  preference: { NEXT: advance },
  done: {},
};

/**
 * Apply an event. Returns the same state object if the event is ignored.
 * @param {object} state
 * @param {{type: string}} event
 */
export function transition(state, event) {
  if (state.terminal) return state;
  const step = state.steps[state.index];

  if (event?.type === 'FULLSCREEN_LOST') {
    if (!requiresFullscreen(state, state.index)) return state;
    if (step.screen === 'clip' || step.screen === 'loading') {
      // The clip is flagged by the player; ask for fullscreen once it is over.
      return state.pendingFullscreen ? state : update(state, { pendingFullscreen: true });
    }
    return update(state, {
      index: state.fullscreenIndex, resumeIndex: state.index, inputError: null,
    });
  }

  const handler = HANDLERS[step.screen]?.[event?.type];
  return handler ? handler(state, event) : state;
}
