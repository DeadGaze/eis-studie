// Entry point: DOM, I/O and side effects only. Decisions live in src/logic/
// (flow.js decides what comes next, scoring.js scores, records.js builds rows).
import {
  CLIPS_CSV_URL, CLIPS_DIR, STUDY_EMAIL, STUDY_DISCORD, MIN_SCREEN_MS, CONSENT_VERSION, TP_EXAMPLE_URL, COUNTDOWN_S,
} from './config.js';
import { TEXTS } from './texts.de.js';
import { parseParticipantId } from './logic/participant.js';
import { parseCsv } from './logic/csv.js';
import { isExcludedBrowser } from './logic/browser.js';
import { validateClips } from './logic/clips.js';
import { buildSessionPlan } from './logic/plan.js';
import { createFlow, currentStep, transition } from './logic/flow.js';
import { parseMinionAnswer } from './logic/answers.js';
import { preferenceOrderFor } from './logic/preference.js';
import {
  meetsMinSize, physicalSize, videoContentSize, videoScale, estimateRefreshHz,
} from './logic/display.js';
import { trialRecord, practiceFeedback, isPracticeRow } from './logic/records.js';
import { fileNames, resultFileText } from './logic/export.js';
import {
  saveSession, findUnfinished, deleteSession, restartInfo, hasScoredTrial,
} from './logic/storage.js';
import { downloadText, copyText } from './ui/download.js';
import { hasVideoFrameCallback } from './player/capabilities.js';
import { playClip, showFirstFrame } from './player/play-clip.js';
import { loadAsBlobUrl } from './player/preload.js';
import { renderScreen } from './ui/screens.js';
import { h } from './ui/dom.js';
import { emphasize } from './ui/markup.js';

const app = document.getElementById('app');
const DEMOGRAPHIC_KEYS = TEXTS.demographics.map((f) => f.key);

function safeLocalStorage() {
  try {
    return window.localStorage;
  } catch {
    return null; // blocked (e.g. privacy settings)
  }
}

/** One result file per session (SPEC §7). */
function downloadSessionFiles(session) {
  downloadText(fileNames(session.id).result, resultFileText(session, DEMOGRAPHIC_KEYS));
}

function showError(message, details = []) {
  app.replaceChildren(
    h('section', { class: 'screen' },
      h('h1', { class: 'error' }, TEXTS.errorTitle),
      h('p', {}, message),
      details.length ? h('ul', {}, details.map((d) => h('li', {}, d))) : null),
  );
}

const nextFrame = () => new Promise((r) => requestAnimationFrame(r));

function isTouchOnly() {
  return matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches;
}

function isTextInput(target) {
  return target instanceof HTMLTextAreaElement
    || (target instanceof HTMLInputElement && ['text', 'number'].includes(target.type));
}

/** Median rAF interval over ~1 s, as a rough refresh-rate estimate. */
async function measureRefreshHz(frames = 61) {
  const ts = [];
  for (let i = 0; i < frames; i++) ts.push(await nextFrame());
  return estimateRefreshHz(ts);
}

function runStudy(participant, plan, tpExampleUrl) {
  const storage = safeLocalStorage();
  const session = {
    id: participant.id,
    kind: participant.kind,
    group: plan.group,
    status: 'laufend',
    einwilligung: null,
    einwilligungZeit: null,
    einwilligungVersion: null,
    // Restart after an aborted session (SPEC §2, §7); set below.
    neustart: 'nein',
    vorherigeSitzungen: 0,
    startedAt: new Date().toISOString(),
    updatedAt: null,
    finishedAt: null,
    blocks: plan.blocks.map(({
      block, position, satz, seed,
    }) => ({
      block, position, satz, seed,
    })),
    demographics: null,
    tlx: {},
    openAnswer: null,
    // Preference from the closing question: 'R' | 'L' | 'gleich' (praef_position).
    praefPosition: null,
    // Display order of the options, fixed per ID ('R-L' | 'L-R'), set when answered.
    praefReihenfolge: null,
    trials: [],
    display: {
      screen_width: screen.width,
      screen_height: screen.height,
      device_pixel_ratio: devicePixelRatio,
      inner_width: innerWidth,
      inner_height: innerHeight,
      ...Object.fromEntries(Object.entries(physicalSize(screen.width, screen.height, devicePixelRatio))
        .map(([k, v]) => [`physisch_screen_${k === 'width' ? 'breite' : 'hoehe'}`, v])),
      browser: navigator.userAgent,
    },
  };
  // Test/pilot IDs expose the session for automated checks.
  if (participant.kind === 'test') window.__studySession = session;

  // Earlier unfinished sessions of this ID (crash protection, SPEC §7).
  const unfinished = storage ? findUnfinished(storage, session.id, session.startedAt) : [];
  // Only aborted sessions with at least one scored clip trigger the restart warning (SPEC §2, §5).
  const restartSessions = unfinished.filter(hasScoredTrial);
  let restartConfirmed = false;
  function applyRestart() {
    const r = restartInfo(restartSessions.length, restartConfirmed);
    session.neustart = r.neustart;
    session.vorherigeSitzungen = r.vorherige_sitzungen;
  }
  applyRestart();

  const hasData = () => session.demographics !== null || session.trials.length > 0;

  /** Save the whole session to localStorage once there is data to protect. */
  function persist() {
    if (!hasData()) return;
    session.updatedAt = new Date().toISOString();
    if (storage && !saveSession(storage, session)) console.warn('localStorage: Speichern fehlgeschlagen');
  }

  const video = h('video', { class: 'study-video', muted: true, playsinline: true, preload: 'auto' });
  video.muted = true;

  // Clip stage (SPEC §2): one persistent layer for the announcement and the clip, so the
  // paused first frame stays put from the announcement to play(). The video is only
  // used by playClip. Overlays sit outside the video element and never take pointer events:
  //  - countdown number: small, top centre
  //  - task label ("Zählen Sie: ROTE Minions"): small, top left, from the countdown start to the clip end
  // Neither covers a minimap corner or the middle of the picture.
  const countdownNumber = h('span', { class: 'countdown-number' });
  const countdownEl = h('div', { class: 'countdown', hidden: true, 'aria-hidden': 'true' }, countdownNumber);
  const taskLabel = h('div', { class: 'clip-label', hidden: true, 'aria-hidden': 'true' });
  const stage = h('div', { class: 'stage', hidden: true }, video, countdownEl, taskLabel);
  document.body.append(stage);

  let state = createFlow(plan);
  let shownStep = null;
  let blobs = new Map();
  let pendingTrial = null;
  let progressListener = null;
  // Announcement: the first frame must be on screen before the box is shown (SPEC §2).
  let announceReadyListener = null;
  let announceReady = false;
  let announceToken = 0;
  let announceFirstFrame = null; // 'rvfc' | 'timeout' for the current clip
  let announcePresses = 0; // Space presses on the announcement, counted as countdown_press

  // Time the current screen has been visible; the flow uses it to ignore a
  // too-early Enter/click on guarded screens (MIN_SCREEN_MS).
  let shownAt = performance.now();

  function dispatch(event) {
    // The announcement counts as shown only once the first frame is visible.
    if (event.type === 'START' && currentStep(state).screen === 'announce' && !announceReady) return;
    const next = transition(state, { elapsedMs: performance.now() - shownAt, ...event });
    if (next === state) return;
    state = next;
    render();
  }

  async function enterFullscreen() {
    try {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    } catch {
      return false;
    }
    // The viewport reaches the screen size shortly after the promise resolves.
    // Wait for that (up to 1.5 s) before measuring, then measure what is there.
    const t0 = performance.now();
    while (performance.now() - t0 < 1500
      && (Math.abs(innerWidth - screen.width) > 2 || Math.abs(innerHeight - screen.height) > 2)) {
      await nextFrame();
    }
    await nextFrame();
    if (session.display.physisch_viewport_breite === undefined) {
      const p = physicalSize(innerWidth, innerHeight, devicePixelRatio);
      session.display.physisch_viewport_breite = p.width;
      session.display.physisch_viewport_hoehe = p.height;
    }
    dispatch({
      type: 'FULLSCREEN_ENTERED', innerWidth, innerHeight, devicePixelRatio,
    });
    return true;
  }

  async function loadBlock(blockNr) {
    const b = plan.blocks[blockNr - 1];
    const files = [...b.practices, ...b.trials].map((c) => c.datei);
    video.removeAttribute('src');
    for (const url of blobs.values()) URL.revokeObjectURL(url);
    blobs = new Map();
    try {
      if (blockNr === 1 && session.display.hz_geschaetzt === undefined) {
        session.display.hz_geschaetzt = await measureRefreshHz();
      }
      for (let i = 0; i < files.length; i++) {
        const url = await loadAsBlobUrl(`${CLIPS_DIR}${files[i]}`, (loaded, total) => {
          progressListener?.((i + (total ? loaded / total : 0)) / files.length);
        });
        blobs.set(files[i], url);
      }
      progressListener?.(1);
      dispatch({ type: 'LOADED' });
    } catch (e) {
      dispatch({ type: 'LOAD_FAILED', message: e.message });
    }
  }

  function measureVideo() {
    const rect = video.getBoundingClientRect();
    const content = videoContentSize(rect.width, rect.height);
    session.display.video_breite_px = Math.round(content.width);
    session.display.video_hoehe_px = Math.round(content.height);
    session.display.video_skalierung = Math.round(videoScale(content.width, devicePixelRatio) * 1000) / 1000;
  }

  /**
   * Announcement step: show frame 0 of the clip paused on the stage, wait until it is on
   * screen (loadeddata + first requestVideoFrameCallback, fallback 1.5 s), then reveal the box.
   */
  async function prepareAnnouncement(step) {
    const token = ++announceToken;
    announceReady = false;
    announceFirstFrame = null;
    announcePresses = 0;
    try {
      const how = await showFirstFrame(video, blobs.get(step.clip.datei));
      if (token !== announceToken) return; // the screen was left meanwhile
      announceFirstFrame = how;
    } catch (e) {
      if (token === announceToken) dispatch({ type: 'CLIP_FAILED', message: e.message });
      return;
    }
    announceReady = true;
    shownAt = performance.now(); // the minimum display time counts from the visible box
    announceReadyListener?.();
  }

  async function runClip(step) {
    // Only the colour word is tinted, like in the announcement.
    const farbe = step.clip.minion_farbe;
    taskLabel.replaceChildren(...emphasize(TEXTS.countdownTask(farbe), [TEXTS.countdownColor(farbe)])
      .map((p) => (p.strong ? h('strong', { class: `color-${farbe}` }, p.text) : p.text)));
    try {
      const { trial, raw } = await playClip(video, {
        src: blobs.get(step.clip.datei),
        clip: step.clip,
        // Frame 0 is already on screen behind the announcement.
        firstFrame: announceFirstFrame,
        earlyPresses: announcePresses,
        countdown: {
          seconds: COUNTDOWN_S,
          onTick: (n) => {
            countdownNumber.textContent = String(n);
            countdownEl.hidden = false;
            taskLabel.hidden = false; // stays until the clip is over
          },
          onDone: () => { countdownEl.hidden = true; },
        },
        onStart: () => {
          if (step.block === 1 && step.trialNr === 1) measureVideo();
        },
      });
      pendingTrial = { step, trial, raw };
      // Test/pilot IDs expose the raw clip data for automated checks.
      if (participant.kind === 'test') window.__lastClipRaw = raw;
      dispatch({ type: 'CLIP_ENDED', missingPresentationTime: raw.missingPresentationTime });
    } catch (e) {
      countdownEl.hidden = true;
      taskLabel.hidden = true;
      dispatch({ type: 'CLIP_FAILED', message: e.message });
    }
  }

  const ctx = {
    dispatch,
    onAnnounceReady: (fn) => { announceReadyListener = fn; },
    touchWarning: isTouchOnly(),
    get state() { return state; },
    enterFullscreen,
    focus: (el) => requestAnimationFrame(() => el.focus()),
    onProgress: (fn) => { progressListener = fn; },
    unfinished,
    hasData,
    downloadSession: downloadSessionFiles,
    downloadResults: () => downloadSessionFiles(session),
    participantId: session.id,
    studyEmail: STUDY_EMAIL,
    studyDiscord: STUDY_DISCORD,
    tpExampleUrl,
    minScreenMs: MIN_SCREEN_MS,
    // Feedback for the practice clip just answered (its row is the last one).
    lastPracticeFeedback: () => {
      const row = session.trials.at(-1);
      return row && isPracticeRow(row) ? practiceFeedback(row) : null;
    },
    // Consent is blocked until "Trotzdem neu starten" when an aborted session exists.
    restartRequired: () => restartSessions.length > 0 && !restartConfirmed,
    onRestart: () => { restartConfirmed = true; applyRestart(); },
    onConsent: () => {
      if (restartSessions.length > 0 && !restartConfirmed) return false;
      session.einwilligung = 'ja';
      session.einwilligungZeit = new Date().toISOString();
      session.einwilligungVersion = CONSENT_VERSION;
      return true;
    },
    // Deletes only this session's key (SPEC §7). Nothing is saved afterwards
    // because the session is finished.
    deleteLocal: () => Boolean(storage) && deleteSession(storage, session),
    copyResults: () => copyText(resultFileText(session, DEMOGRAPHIC_KEYS)),
    onDemographics: (data) => { session.demographics = data; persist(); },
    onTlx: (block, values) => { session.tlx[block] = values; persist(); },
    onOpenAnswer: (text) => { session.openAnswer = text; persist(); },
    preferenceOrder: preferenceOrderFor(session.id),
    onPreference: (value) => {
      session.praefPosition = value;
      session.praefReihenfolge = preferenceOrderFor(session.id);
      persist();
    },
    onMinionAnswer: (value) => {
      const parsed = parseMinionAnswer(value);
      if (parsed.ok && pendingTrial) {
        session.trials.push(trialRecord({
          id: session.id,
          sessionStart: session.startedAt,
          group: session.group,
          step: pendingTrial.step,
          trial: pendingTrial.trial,
          minionAnswer: parsed.value,
          // Attempt of the practice clip (1 to 3) before the flow moves on.
          practiceAttempt: state.practiceAttempt,
          countdown: { seconds: pendingTrial.raw.countdownS, presses: pendingTrial.raw.countdownPresses },
          quality: pendingTrial.raw.quality,
        }));
        pendingTrial = null;
        persist();
      }
      dispatch({ type: 'MINION_ANSWER', value });
    },
  };

  function onEnter(step) {
    if (step.screen === 'loading') loadBlock(step.block);
    else if (step.screen === 'announce') prepareAnnouncement(step);
    else if (step.screen === 'clip') runClip(step);
    else if (step.screen === 'done') {
      session.status = 'abgeschlossen';
      session.finishedAt = new Date().toISOString();
      persist();
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      // Still inside the click that finished the last questionnaire, so the
      // browser treats both downloads as user-initiated.
      downloadSessionFiles(session);
    } else if (step.screen === 'error') {
      session.status = `abgebrochen_${step.reason}`;
      persist();
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    }
  }

  function render() {
    const step = currentStep(state);
    const entering = step !== shownStep;
    // Re-render the same step only for input errors; never while a clip runs.
    if (!entering && step.screen !== 'minion') return;
    shownStep = step;
    if (entering) shownAt = performance.now();
    document.body.classList.toggle('playing', step.screen === 'clip');
    // The stage shows the announcement and the clip; the start page fits the viewport.
    const onStage = step.screen === 'announce' || step.screen === 'clip';
    stage.hidden = !onStage;
    if (!onStage) {
      // Task label gone before the minion question (SPEC §2); announceToken drops a pending first-frame wait.
      taskLabel.hidden = true;
      countdownEl.hidden = true;
      announceToken += 1;
      announceReady = false;
    }
    document.body.classList.toggle('fit', step.screen === 'consent');
    progressListener = null;
    announceReadyListener = null;
    app.replaceChildren(renderScreen(step, ctx));
    // Every new screen starts at the top (long screens like the TLX scroll).
    if (entering) window.scrollTo(0, 0);
    if (entering) onEnter(step);
  }

  // Space never scrolls or activates buttons. Enter starts a clip on the
  // announcement and acts as "Weiter" on the block hint and practice feedback
  // (their texts say "Weiter mit der Eingabetaste").
  const ENTER_EVENTS = { announce: 'START', block_hint: 'NEXT', practice_feedback: 'NEXT' };
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !isTextInput(e.target)) e.preventDefault();
    const step = currentStep(state);
    // Space on the announcement is ignored, only counted (countdown_press, SPEC §2, §5).
    if (e.code === 'Space' && !e.repeat && step.screen === 'announce') announcePresses += 1;
    const type = ENTER_EVENTS[step.screen];
    if ((e.code === 'Enter' || e.code === 'NumpadEnter') && type) {
      e.preventDefault();
      if (!e.repeat) dispatch({ type });
    }
  }, { capture: true });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' && !isTextInput(e.target)) e.preventDefault();
  }, { capture: true });

  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) dispatch({ type: 'FULLSCREEN_LOST' });
  });

  window.addEventListener('beforeunload', (e) => {
    const s = currentStep(state).screen;
    if (!['consent', 'done', 'error'].includes(s)) e.preventDefault();
  });

  render();
}

async function start() {
  document.title = TEXTS.pageTitle;
  // Footer of every page, error screens included (Riot Games notice, SPEC §2).
  document.body.append(h('footer', { class: 'riot-notice' },
    h('p', { lang: 'en' }, TEXTS.riotNotice), h('p', {}, TEXTS.riotNoticeDe)));
  // file:// is handled by the classic inline script in index.html,
  // because ES modules never load there.

  // presentationTime is checked on the first frame of the first practice clip
  // (flow.js); here only the API itself and browsers that failed the timing
  // validation.
  if (!hasVideoFrameCallback() || isExcludedBrowser(navigator.userAgent)) {
    showError(TEXTS.errorBrowser);
    return;
  }

  const parsed = parseParticipantId(location.hash);
  if (!parsed.ok) {
    showError(parsed.reason === 'missing' ? TEXTS.errorIdMissing : TEXTS.errorIdInvalid);
    return;
  }

  // First size check, before the start (SPEC §2). The second runs in fullscreen.
  if (!meetsMinSize(screen.width, screen.height, devicePixelRatio)) {
    const p = physicalSize(screen.width, screen.height, devicePixelRatio);
    showError(TEXTS.screenRequirements, [TEXTS.measuredSize(p.width, p.height)]);
    return;
  }

  let rows;
  try {
    const response = await fetch(CLIPS_CSV_URL, { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    rows = parseCsv(await response.text());
  } catch (e) {
    showError(TEXTS.errorClipsLoad, [String(e.message || e)]);
    return;
  }

  const result = validateClips(rows);
  for (const w of result.warnings) console.warn(w);
  if (result.errors.length > 0) {
    showError(TEXTS.errorClipsInvalid, result.errors);
    return;
  }

  // Still image of the introduction, preloaded like the clips (same origin).
  // If it is missing the introduction shows a visible hint instead.
  let tpExampleUrl = null;
  try {
    tpExampleUrl = await loadAsBlobUrl(TP_EXAMPLE_URL);
  } catch (e) {
    console.warn(`Standbild fehlt: ${TP_EXAMPLE_URL}`, e);
  }

  runStudy(parsed, buildSessionPlan(parsed.id, result.clips), tpExampleUrl);
}

start();
