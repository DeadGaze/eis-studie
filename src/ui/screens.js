// One render function per flow screen. Screens only build DOM and report
// user actions through ctx callbacks; all decisions live in src/logic/flow.js.
import { TEXTS } from '../texts.de.js';
import { h } from './dom.js';
import { parseMarkup, emphasize } from './markup.js';
import { repeatsLeft } from '../logic/flow.js';
import { orderPreferenceOptions } from '../logic/preference.js';
import { mailtoHref } from '../logic/mailto.js';

/** Index in TEXTS.intro right after task 1 (picture and "Wichtig" line follow it). */
export const INTRO_TASK1_END = 2;
/** Index in TEXTS.intro right after task 2 ("2. Zählen Sie ..."); the counting rule follows it. */
export const INTRO_TASKS_END = 3;

/** Render parseMarkup blocks as DOM (text via textContent only). */
function markupBlocks(text) {
  return parseMarkup(text).map((b) => {
    if (b.type === 'ul') return h('ul', {}, b.items.map((i) => h('li', {}, i)));
    if (b.type === 'ol') return h('ol', { start: b.start }, b.items.map((i) => h('li', {}, i)));
    return h(b.type, {}, b.text);
  });
}

const nextButton = (onclick, label = TEXTS.next) => h('button', { type: 'button', class: 'primary', onclick }, label);

/** Keep a button disabled for the minimum display time (the flow also ignores early events). */
function enableAfter(button, ms) {
  button.disabled = true;
  setTimeout(() => { button.disabled = false; }, ms);
  return button;
}

function textBlock(text) {
  return String(text).split(/\n{2,}/).map((p) => h('p', {}, p));
}

/** Download, copy and e-mail buttons for the current session's result file. */
function resultActions(ctx, downloadLabel = TEXTS.downloadFiles) {
  const status = h('p', { class: 'muted', role: 'status' });
  return h('div', {},
    h('div', { class: 'actions' },
      h('button', { type: 'button', onclick: () => ctx.downloadResults() }, downloadLabel),
      // mailto link: address and subject only, no data; the file is attached by hand (SPEC §7).
      h('a', { class: 'button', id: 'email-link', href: mailtoHref(ctx.studyEmail, ctx.participantId) }, TEXTS.prepareEmail),
      h('button', {
        type: 'button',
        class: 'primary',
        onclick: async () => {
          status.textContent = (await ctx.copyResults()) ? TEXTS.copied : TEXTS.copyFailed;
        },
      }, TEXTS.copyResult)),
    status);
}

function recoveryNotice(ctx) {
  if (!ctx.unfinished.length) return null;
  return h('div', { class: 'notice' },
    h('p', {}, TEXTS.recoveryNotice),
    ctx.unfinished.map((s) => h('button', {
      type: 'button', onclick: () => ctx.downloadSession(s),
    }, TEXTS.recoveryButton(s.startedAt))));
}

/** Warning and "Trotzdem neu starten" when this ID has an aborted session (SPEC §2). */
function restartNotice(ctx, check) {
  if (!ctx.restartRequired()) return null;
  check.disabled = true;
  const button = h('button', {
    type: 'button',
    class: 'danger',
    id: 'restart-button',
    onclick: () => {
      ctx.onRestart();
      button.disabled = true;
      check.disabled = false;
    },
  }, TEXTS.restartButton);
  return h('div', { class: 'notice restart-warning' },
    h('p', { class: 'warning' }, TEXTS.restartWarning),
    button);
}

function consent(_step, ctx) {
  // Not pre-checked; "Weiter" stays disabled until the box is ticked. With an
  // aborted session the box itself stays disabled until "Trotzdem neu starten".
  const check = h('input', { type: 'checkbox', id: 'consent-check' });
  const next = h('button', {
    type: 'button',
    class: 'primary',
    disabled: true,
    onclick: () => {
      if (!check.checked || !ctx.onConsent()) return;
      ctx.dispatch({ type: 'CONSENT', agreed: true });
    },
  }, TEXTS.next);
  check.addEventListener('change', () => { next.disabled = !check.checked; });
  // Start page (SPEC §2, 1.12.): everything fits the viewport without page scrolling.
  // Notices, title, flow, then the scroll window (only the information text, takes the
  // remaining space), then the tick box and "Weiter". Notices shrink the scroll window.
  return h('section', { class: 'screen consent-screen' },
    ctx.touchWarning ? h('p', { class: 'warning' }, TEXTS.screenRequirements) : null,
    recoveryNotice(ctx),
    restartNotice(ctx, check),
    h('div', { class: 'consent-head' },
      h('h1', {}, TEXTS.consentTitle),
      h('span', { class: 'participant-id' }, TEXTS.participantId(ctx.participantId))),
    h('ul', { class: 'consent-flow' }, TEXTS.consentFlow.map((line) => h('li', {},
      emphasize(line, TEXTS.consentFlowEmphasis).map((p) => (p.strong ? h('strong', {}, p.text) : p.text))))),
    h('div', {
      class: 'consent-scroll consent-text', tabindex: 0, role: 'region', 'aria-label': TEXTS.consentScrollLabel,
    }, markupBlocks(TEXTS.consentText)),
    h('p', { class: 'consent-check' }, check, ' ', h('label', { for: 'consent-check' }, TEXTS.consentCheckbox)),
    h('div', { class: 'consent-foot' },
      h('p', { class: 'muted' }, TEXTS.consentNoParticipation),
      h('div', { class: 'actions' }, next)));
}

function field(def) {
  const id = `f_${def.key}`;
  let input;
  if (def.type === 'select') {
    input = h('select', { id, name: def.key, required: true },
      h('option', { value: '' }, '–'),
      def.options.map((o) => h('option', { value: o }, o)));
  } else if (def.type === 'number_or_unknown') {
    // A number, or the box "weiß ich nicht"; one of the two is required.
    const number = h('input', {
      id, name: def.key, required: true, type: 'number', min: def.min, max: def.max, step: def.step, autocomplete: 'off',
    });
    const unknownId = `${id}_unknown`;
    const unknown = h('input', { type: 'checkbox', id: unknownId, name: `${def.key}__unknown` });
    unknown.addEventListener('change', () => {
      number.disabled = unknown.checked;
      number.required = !unknown.checked;
      if (unknown.checked) number.value = '';
    });
    input = h('span', { class: 'number-or-unknown' },
      number, ' ', unknown, ' ', h('label', { for: unknownId }, TEXTS.unknownAnswer));
  } else {
    input = h('input', {
      id,
      name: def.key,
      required: true,
      type: def.type === 'number' ? 'number' : 'text',
      min: def.min,
      max: def.max,
      step: def.step,
      autocomplete: 'off',
    });
  }
  return h('div', { class: 'field' }, h('label', { for: id }, def.label), input);
}

function demographics(_step, ctx) {
  const form = h('form', { class: 'form' },
    TEXTS.demographics.map(field),
    h('div', { class: 'actions' }, h('button', { type: 'submit', class: 'primary' }, TEXTS.next)));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = {};
    for (const def of TEXTS.demographics) {
      const unknown = def.type === 'number_or_unknown' && form.elements[`${def.key}__unknown`].checked;
      data[def.key] = unknown ? TEXTS.unknownAnswer : form.elements[def.key].value;
    }
    ctx.onDemographics(data);
    ctx.dispatch({ type: 'NEXT' });
  });
  return h('section', { class: 'screen' }, h('h1', {}, TEXTS.demographicsTitle), form);
}

function intro(_step, ctx) {
  const lines = (list) => list.map((line) => h('p', {}, line));
  // Order (SPEC §2, 1.12.): task list heading and task 1, then the still image with its
  // text and the "Wichtig" line, then task 2, the counting rule, then the rest.
  // Grouping (8.12.): one block per task, the rest as a list.
  return h('section', { class: 'screen intro-screen' },
    h('h1', {}, TEXTS.introTitle),
    lines(TEXTS.intro.slice(0, INTRO_TASK1_END - 1)),
    h('div', { class: 'task' },
      h('p', { class: 'task-title' }, TEXTS.intro[INTRO_TASK1_END - 1]),
      h('div', { class: 'tp-row' },
        ctx.tpExampleUrl
          ? h('img', { class: 'tp-example', src: ctx.tpExampleUrl, alt: TEXTS.tpExampleAlt })
          : h('p', { class: 'warning tp-example-missing', role: 'img', 'aria-label': TEXTS.tpExampleAlt }, TEXTS.tpExampleMissing),
        h('p', {}, TEXTS.tpExampleText)),
      h('p', { class: 'tp-important' }, TEXTS.tpImportant)),
    h('div', { class: 'task' },
      h('p', { class: 'task-title' }, TEXTS.intro[INTRO_TASKS_END - 1]),
      lines(TEXTS.countingRule)),
    h('ul', { class: 'intro-notes' }, TEXTS.intro.slice(INTRO_TASKS_END).map((line) => h('li', {}, line))),
    h('div', { class: 'actions' }, nextButton(() => ctx.dispatch({ type: 'NEXT' }))));
}

function fullscreen(_step, ctx) {
  const msg = h('p', { class: 'warning', hidden: true }, TEXTS.fullscreenFailed);
  return h('section', { class: 'screen' },
    h('p', {}, TEXTS.fullscreenText),
    msg,
    h('div', { class: 'actions' },
      h('button', {
        type: 'button',
        class: 'primary',
        onclick: async () => {
          msg.hidden = true;
          if (!(await ctx.enterFullscreen())) msg.hidden = false;
        },
      }, TEXTS.fullscreenButton)));
}

function loading(_step, ctx) {
  const bar = h('progress', { max: 1, value: 0 });
  ctx.onProgress((fraction) => { bar.value = fraction; });
  return h('section', { class: 'screen center' }, h('p', {}, TEXTS.loading), bar);
}

function blockHint(step, ctx) {
  const side = TEXTS.positionSide(step.position);
  const text = step.positionChanged ? TEXTS.blockHintSwitch(side) : TEXTS.blockHintFirst(side);
  return h('section', { class: 'screen' },
    textBlock(text),
    h('div', { class: 'actions' }, enableAfter(nextButton(() => ctx.dispatch({ type: 'NEXT' })), ctx.minScreenMs)));
}

function practiceFeedback(step, ctx) {
  const fb = ctx.lastPracticeFeedback();
  const left = repeatsLeft(ctx.state);
  const isLast = step.practiceNr >= step.practiceCount;
  // Repeat is optional ("Übungsclip wiederholen"), "Weiter" continues. Both
  // wait for MIN_SCREEN_MS like the other guarded screens.
  const buttons = h('div', { class: 'actions center' },
    left > 0
      ? enableAfter(h('button', {
        type: 'button', onclick: () => ctx.dispatch({ type: 'REPEAT' }),
      }, TEXTS.practiceRetryButton), ctx.minScreenMs)
      : null,
    enableAfter(nextButton(() => ctx.dispatch({ type: 'NEXT' })), ctx.minScreenMs));
  return h('section', { class: 'screen center' },
    fb ? h('p', { class: 'announce-small' }, TEXTS.practiceFeedback(fb.minionFarbe, fb.minionSoll, fb.iconErkannt)) : null,
    left > 0 ? h('p', {}, TEXTS.practiceRepeatHint(left)) : null,
    h('p', {}, isLast ? TEXTS.practiceFeedbackNext : TEXTS.practiceFeedbackNextPractice),
    buttons);
}

/**
 * Announcement (SPEC §2): a box at the top centre over the paused first frame of the
 * clip (the stage lives in main.js). The box stays hidden until the first frame is
 * on screen (ctx.onAnnounceReady); the minimum display time starts then.
 */
function announce(step, ctx) {
  const button = h('button', {
    type: 'button', class: 'primary', disabled: true, onclick: () => ctx.dispatch({ type: 'START' }),
  }, TEXTS.startButton);
  const box = h('section', { class: 'announce-box center', hidden: true },
    step.trialNr === 0 ? h('p', { class: 'muted' }, TEXTS.practiceLabel) : null,
    // Short focus hint before each practice clip (SPEC §2): clip 1 icon, clip 2 counting.
    step.trialNr === 0 ? h('p', { class: 'practice-hint' }, TEXTS.practiceHint(step.practiceNr)) : null,
    h('p', { class: 'announce' },
      `${TEXTS.announceBefore} `,
      h('strong', { class: `color-${step.clip.minion_farbe}` }, TEXTS.announceColor(step.clip.minion_farbe)),
      ` ${TEXTS.announceAfter}`),
    h('p', { class: 'announce-hint' }, TEXTS.announceTpHint),
    h('p', { class: 'muted announce-start' }, TEXTS.announceStart),
    h('div', { class: 'actions center' }, button));
  ctx.onAnnounceReady(() => {
    box.hidden = false;
    setTimeout(() => { button.disabled = false; }, ctx.minScreenMs);
    ctx.focus(button);
  });
  return box;
}

/** The video itself lives on the persistent stage (main.js); nothing to draw here. */
function clip() {
  return h('div', { class: 'clip-screen' });
}

function minion(step, ctx) {
  const input = h('input', {
    id: 'minion', type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: 3, class: 'number',
  });
  const form = h('form', { class: 'form center' },
    h('label', { for: 'minion' }, TEXTS.minionQuestion(step.clip.minion_farbe)),
    input,
    ctx.state.inputError ? h('p', { class: 'warning' }, TEXTS.minionInvalid) : null,
    h('div', { class: 'actions center' }, h('button', { type: 'submit', class: 'primary' }, TEXTS.next)));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    ctx.onMinionAnswer(input.value);
  });
  ctx.focus(input);
  return h('section', { class: 'screen center' }, form);
}

function tlx(step, ctx) {
  const t = TEXTS.tlx;
  const touched = new Set();
  const warning = h('p', { class: 'warning', hidden: true }, t.incomplete);
  const rows = t.scales.map((scale) => {
    const id = `tlx_${scale.key}`;
    // No visible default position: the thumb appears after the first interaction.
    const range = h('input', {
      id, name: scale.key, type: 'range', min: 0, max: 100, step: 5, value: 50, class: 'untouched',
    });
    const mark = () => { touched.add(scale.key); range.classList.remove('untouched'); };
    range.addEventListener('input', mark);
    range.addEventListener('pointerdown', mark);
    return h('div', { class: 'tlx-row' },
      h('label', { for: id }, scale.label),
      h('p', { class: 'muted tlx-description' }, scale.description),
      scale.note ? h('p', { class: 'warning tlx-note' }, scale.note) : null,
      h('div', { class: 'tlx-scale' },
        h('span', { class: 'muted' }, scale.low), range, h('span', { class: 'muted' }, scale.high)));
  });
  const form = h('form', { class: 'form' }, textBlock(t.instruction), rows, warning,
    h('p', { class: 'muted source' }, t.source),
    h('div', { class: 'actions' }, h('button', { type: 'submit', class: 'primary' }, TEXTS.next)));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (touched.size < t.scales.length) {
      warning.hidden = false;
      return;
    }
    const values = Object.fromEntries(t.scales.map((s) => [s.key, Number(form.elements[s.key].value)]));
    ctx.onTlx(step.block, values);
    ctx.dispatch({ type: 'NEXT' });
  });
  return h('section', { class: 'screen' }, h('h1', {}, TEXTS.tlxTitle(step.block)), form);
}

function openQuestion(_step, ctx) {
  const area = h('textarea', { id: 'open', rows: 6 });
  const form = h('form', { class: 'form' },
    h('label', { for: 'open' }, TEXTS.openQuestion), area,
    h('div', { class: 'actions' }, h('button', { type: 'submit', class: 'primary' }, TEXTS.next)));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    ctx.onOpenAnswer(area.value);
    ctx.dispatch({ type: 'NEXT' });
  });
  return h('section', { class: 'screen' }, form);
}

/** Required single choice; the option order is fixed (TEXTS.preferenceOptions). */
function preference(_step, ctx) {
  // Per-ID order of the first two options, "kein Unterschied" last (src/logic/preference.js).
  const options = orderPreferenceOptions(TEXTS.preferenceOptions, ctx.preferenceOrder);
  const radios = options.map((o, i) => h('label', { class: 'choice' },
    h('input', {
      type: 'radio', name: 'praef_position', value: o.value, required: i === 0 ? true : null,
    }),
    ' ', o.label));
  const warning = h('p', { class: 'warning', hidden: true }, TEXTS.preferenceMissing);
  const form = h('form', { class: 'form' },
    h('fieldset', { class: 'choices' }, h('legend', {}, TEXTS.preferenceQuestion), radios),
    warning,
    h('div', { class: 'actions' }, h('button', { type: 'submit', class: 'primary' }, TEXTS.next)));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const value = form.elements.praef_position.value;
    if (!TEXTS.preferenceOptions.some((o) => o.value === value)) {
      warning.hidden = false;
      return;
    }
    ctx.onPreference(value);
    ctx.dispatch({ type: 'NEXT' });
  });
  return h('section', { class: 'screen' }, form);
}

function done(_step, ctx) {
  const deleteStatus = h('p', { class: 'muted', role: 'status' });
  const deleteButton = h('button', {
    type: 'button',
    class: 'danger',
    onclick: () => {
      const ok = ctx.deleteLocal();
      deleteStatus.textContent = ok ? TEXTS.deletedLocal : TEXTS.deleteLocalFailed;
      if (ok) deleteButton.disabled = true;
    },
  }, TEXTS.deleteLocal);
  // One end screen (23.11.): debriefing, how to send the files (with the file buttons),
  // withdrawal and contact. The buttons stay right under the sending instructions.
  const text = TEXTS.doneText(ctx.participantId, ctx.studyEmail, ctx.studyDiscord);
  const paragraphs = (list) => list.map((p) => h('p', {}, p));
  return h('section', { class: 'screen' },
    paragraphs(text.debrief),
    paragraphs(text.send),
    resultActions(ctx),
    h('div', { class: 'actions' }, deleteButton),
    deleteStatus,
    paragraphs(text.withdrawal),
    h('p', {}, text.contact));
}

function error(step, ctx) {
  const messages = {
    browser: TEXTS.errorBrowser,
    too_small: TEXTS.screenRequirements,
    load_failed: TEXTS.errorLoadFailed,
    clip_failed: TEXTS.errorClipFailed,
  };
  return h('section', { class: 'screen' },
    h('h1', { class: 'error' }, TEXTS.errorStoppedTitle),
    h('p', {}, messages[step.reason] ?? step.reason),
    step.physical ? h('p', { class: 'muted' }, TEXTS.measuredSize(step.physical.width, step.physical.height)) : null,
    step.message ? h('p', { class: 'muted' }, step.message) : null,
    h('p', {}, TEXTS.errorContact(ctx.studyEmail, ctx.studyDiscord)),
    ctx.hasData() ? resultActions(ctx, TEXTS.downloadFilesFirst) : null);
}

const SCREENS = {
  consent,
  demographics,
  intro,
  fullscreen,
  loading,
  block_hint: blockHint,
  practice_feedback: practiceFeedback,
  announce,
  clip,
  minion,
  tlx,
  open_question: openQuestion,
  preference,
  done,
  error,
};

/** Build the DOM for a step. */
export function renderScreen(step, ctx) {
  const render = SCREENS[step.screen];
  if (!render) throw new Error(`no screen for ${step.screen}`);
  return render(step, ctx);
}
