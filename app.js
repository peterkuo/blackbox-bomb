'use strict';

// Blackbox Bomb — Dieter Rams hidden-fuse pass-the-phone party game.
// Zero external dependencies, pure WebAudio synthesis, 100% offline.

const STORAGE_KEYS = {
  lang: 'blackbox-bomb:lang',
  sound: 'blackbox-bomb:sound',
  prefs: 'blackbox-bomb:prefs',
  custom: 'blackbox-bomb:custom',
  best: 'blackbox-bomb:best'
};

const FUSE_RANGES = {
  fast: [15, 30],
  standard: [20, 45],
  torture: [30, 60]
};

const PASS_PENALTY_MS = 3000;
const NEXT_DEBOUNCE_MS = 220;
const PASS_DEBOUNCE_MS = 260;

let roundState = 'setup'; // 'setup' | 'armed' | 'boom'

const state = {
  lang: 'en',
  soundEnabled: true,
  packId: 'mix',
  fuseKey: 'standard',
  turnMode: 'perTurn', // 'perTurn' | 'samePrompt'
  customItems: [],
  bestStreak: 0,
  // Active round runtime
  fuseTotalMs: 0,
  fuseRemainingMs: 0,
  lastTickAt: 0,
  beatTimer: null,
  detonateTimer: null,
  beatToggle: false,
  beatVisualTimer: null,
  penaltyTimer: null,
  passes: 0,
  penalties: 0,
  deckSize: 0,
  currentPrompt: '',
  deckPool: [],
  lastActionAt: 0,
  lastPassAt: 0,
  pausedByHide: false,
  abortConfirmPending: false,
  abortConfirmTimer: null,
  wakeLock: null,
  toastTimer: null
};

// Safe storage helpers (incognito / quota / corrupt JSON safe).
function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or restricted mode failures.
  }
}

function removeStorage(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage failures.
  }
}

function safeParseJson(raw, fallback) {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

// ==================== Pure WebAudio Synthesizer ====================
const SoundEngine = {
  ctx: null,

  ensure() {
    if (!state.soundEnabled) return null;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      if (!this.ctx) this.ctx = new Ctx();
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    } catch {
      return null;
    }
  },

  suspendIdle() {
    if (this.ctx && this.ctx.state === 'running') {
      try { this.ctx.suspend().catch(() => {}); } catch { /* ignore */ }
    }
  },

  dispose() {
    if (this.ctx) {
      const ref = this.ctx;
      this.ctx = null;
      try { ref.close().catch(() => {}); } catch { /* ignore */ }
    }
  },

  playBeat(tension, isEven) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Crisp mechanical watch escapement tick
    const tickOsc = ctx.createOscillator();
    const tickGain = ctx.createGain();
    tickOsc.type = 'triangle';
    const baseFreq = isEven ? 1240 : 980;
    tickOsc.frequency.setValueAtTime(baseFreq + tension * 420, now);
    tickOsc.frequency.exponentialRampToValueAtTime(220, now + 0.028);
    tickGain.gain.setValueAtTime(0.08 + tension * 0.09, now);
    tickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
    tickOsc.connect(tickGain);
    tickGain.connect(ctx.destination);
    tickOsc.start(now);
    tickOsc.stop(now + 0.036);

    // 2. Sub heartbeat thump growing heavier as fuse closes in
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    const startHz = 86 + tension * 26;
    subOsc.frequency.setValueAtTime(startHz, now);
    subOsc.frequency.exponentialRampToValueAtTime(38, now + 0.11);
    const subLevel = 0.09 + tension * 0.24;
    subGain.gain.setValueAtTime(subLevel, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    subOsc.connect(subGain);
    subGain.connect(ctx.destination);
    subOsc.start(now);
    subOsc.stop(now + 0.14);
  },

  playRelayClick() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.045);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  },

  playPassAlarm() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [660, 440];
    freqs.forEach((hz, i) => {
      const start = now + i * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, start);
      osc.frequency.setValueAtTime(hz, start);
      osc.frequency.exponentialRampToValueAtTime(hz * 0.78, start + 0.07);
      gain.gain.setValueAtTime(0.13, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.085);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.09);
    });
  },

  playDetonate() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Sub-bass impact drop
    const boom = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(145, now);
    boom.frequency.exponentialRampToValueAtTime(26, now + 0.65);
    boomGain.gain.setValueAtTime(0.42, now);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    boom.connect(boomGain);
    boomGain.connect(ctx.destination);
    boom.start(now);
    boom.stop(now + 0.75);

    // 2. Filtered noise blast burst
    const len = Math.floor(ctx.sampleRate * 0.55);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = 'lowpass';
    nFilter.frequency.setValueAtTime(2200, now);
    nFilter.frequency.exponentialRampToValueAtTime(260, now + 0.55);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.32, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);

    // 3. Two-cycle klaxon siren sweep
    const siren = ctx.createOscillator();
    const sGain = ctx.createGain();
    const sFilter = ctx.createBiquadFilter();
    sFilter.type = 'lowpass';
    sFilter.frequency.setValueAtTime(2000, now);
    siren.type = 'sawtooth';
    siren.frequency.setValueAtTime(760, now + 0.04);
    siren.frequency.linearRampToValueAtTime(360, now + 0.34);
    siren.frequency.linearRampToValueAtTime(760, now + 0.64);
    siren.frequency.linearRampToValueAtTime(260, now + 0.98);
    sGain.gain.setValueAtTime(0.16, now + 0.04);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 1.02);
    siren.connect(sFilter);
    sFilter.connect(sGain);
    sGain.connect(ctx.destination);
    siren.start(now + 0.04);
    siren.stop(now + 1.04);
  }
};

// ==================== Helpers ====================
function t(key) {
  const dict = messages[state.lang] || messages.en;
  return dict[key] ?? messages.en[key] ?? key;
}

function randomUnit() {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] / 4294967296;
  }
  return Math.random();
}

function computeHiddenFuseMs(fuseKey) {
  const range = FUSE_RANGES[fuseKey] || FUSE_RANGES.standard;
  const seconds = range[0] + randomUnit() * (range[1] - range[0]);
  return Math.round(seconds * 1000);
}

function computeBeatIntervalMs(ratioRemaining) {
  // Ratio goes 1.0 -> 0.0. Interval compresses smoothly from ~1120ms to ~135ms with subtle jitter.
  const clamped = Math.max(0, Math.min(1, ratioRemaining));
  const curved = Math.pow(clamped, 1.45);
  const base = 135 + curved * 985;
  const jitter = 0.96 + randomUnit() * 0.08;
  return Math.max(120, Math.round(base * jitter));
}

function tensionBucket(ratioRemaining) {
  if (ratioRemaining <= 0.24) return 'high';
  if (ratioRemaining <= 0.52) return 'mid';
  return 'low';
}

function pad2(n) {
  return String(Math.max(0, n)).padStart(2, '0');
}

function vibrate(pattern) {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch {
    // Ignore devices without vibration permission.
  }
}

function shuffle(list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(randomUnit() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// ==================== Screen Wake Lock ====================
async function requestWakeLock() {
  try {
    if ('wakeLock' in navigator && document.visibilityState === 'visible') {
      state.wakeLock = await navigator.wakeLock.request('screen');
      state.wakeLock.addEventListener('release', () => { state.wakeLock = null; }, { once: true });
    }
  } catch {
    state.wakeLock = null;
  }
}

function releaseWakeLock() {
  if (state.wakeLock) {
    try { state.wakeLock.release().catch(() => {}); } catch { /* ignore */ }
    state.wakeLock = null;
  }
}

// ==================== UI Elements ====================
const els = {
  appTitle: document.getElementById('appTitle'),
  version: document.getElementById('version'),
  btnSound: document.getElementById('btnSound'),
  iconSoundOn: document.getElementById('iconSoundOn'),
  iconSoundOff: document.getElementById('iconSoundOff'),
  language: document.getElementById('language'),
  help: document.getElementById('help'),
  helpDialog: document.getElementById('helpDialog'),
  close: document.getElementById('close'),
  blastFlash: document.getElementById('blastFlash'),
  toast: document.getElementById('toast'),
  // Setup
  screenSetup: document.getElementById('screenSetup'),
  btnEditCustom: document.getElementById('btnEditCustom'),
  deckCountMeta: document.getElementById('deckCountMeta'),
  packGrid: document.getElementById('packGrid'),
  fuseGroup: document.getElementById('fuseGroup'),
  turnModeGroup: document.getElementById('turnModeGroup'),
  recordStrip: document.getElementById('recordStrip'),
  bestStreakValue: document.getElementById('bestStreakValue'),
  btnStart: document.getElementById('btnStart'),
  // Play
  screenPlay: document.getElementById('screenPlay'),
  armedBadge: document.getElementById('armedBadge'),
  pulseDot: document.getElementById('pulseDot'),
  playRangeBadge: document.getElementById('playRangeBadge'),
  muteAlertBadge: document.getElementById('muteAlertBadge'),
  playPasses: document.getElementById('playPasses'),
  btnAbort: document.getElementById('btnAbort'),
  dialHousing: document.getElementById('dialHousing'),
  dialTicks: document.getElementById('dialTicks'),
  promptCard: document.getElementById('promptCard'),
  playPackBadge: document.getElementById('playPackBadge'),
  passCounterBadge: document.getElementById('passCounterBadge'),
  promptText: document.getElementById('promptText'),
  penaltyBadge: document.getElementById('penaltyBadge'),
  btnPass: document.getElementById('btnPass'),
  btnNext: document.getElementById('btnNext'),
  nextSubLabel: document.getElementById('nextSubLabel'),
  // Boom
  screenBoom: document.getElementById('screenBoom'),
  newRecordPill: document.getElementById('newRecordPill'),
  boomPrompt: document.getElementById('boomPrompt'),
  boomPasses: document.getElementById('boomPasses'),
  boomPenalties: document.getElementById('boomPenalties'),
  boomDuration: document.getElementById('boomDuration'),
  boomBest: document.getElementById('boomBest'),
  btnPlayAgain: document.getElementById('btnPlayAgain'),
  btnBackSetup: document.getElementById('btnBackSetup'),
  btnShareBoom: document.getElementById('btnShareBoom'),
  // Custom deck in help
  customCountLabel: document.getElementById('customCountLabel'),
  customWordsInput: document.getElementById('customWordsInput'),
  btnSaveCustom: document.getElementById('btnSaveCustom'),
  btnClearCustom: document.getElementById('btnClearCustom'),
  customStatus: document.getElementById('customStatus')
};

function showToast(text) {
  if (!els.toast) return;
  clearTimeout(state.toastTimer);
  els.toast.textContent = text;
  els.toast.hidden = false;
  if (typeof els.toast.showPopover === 'function') {
    try { els.toast.showPopover(); } catch { /* fallback to hidden attr */ }
  }
  state.toastTimer = setTimeout(() => {
    if (typeof els.toast.hidePopover === 'function') {
      try { els.toast.hidePopover(); } catch { /* ignore */ }
    }
    els.toast.hidden = true;
  }, 2000);
}

function openCustomEditor() {
  if (els.customWordsInput) els.customWordsInput.value = state.customItems.join('\n');
  updateDeckCountMeta();
  if (els.customStatus) els.customStatus.textContent = '';
  if (els.helpDialog && !els.helpDialog.open) els.helpDialog.showModal();
  if (els.customWordsInput) {
    els.customWordsInput.focus({ preventScroll: false });
    if (typeof els.customWordsInput.scrollIntoView === 'function') {
      els.customWordsInput.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }
}

function buildDialTicks() {
  if (!els.dialTicks) return;
  const ns = 'http://www.w3.org/2000/svg';
  const frag = document.createDocumentFragment();
  for (let i = 0; i < 60; i++) {
    const angle = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const major = i % 5 === 0;
    const r0 = major ? 136 : 140;
    const r1 = 146;
    const line = document.createElementNS(ns, 'line');
    line.setAttribute('x1', (160 + Math.cos(angle) * r0).toFixed(2));
    line.setAttribute('y1', (160 + Math.sin(angle) * r0).toFixed(2));
    line.setAttribute('x2', (160 + Math.cos(angle) * r1).toFixed(2));
    line.setAttribute('y2', (160 + Math.sin(angle) * r1).toFixed(2));
    line.setAttribute('class', major ? 'dial-tick dial-tick-major' : 'dial-tick');
    frag.appendChild(line);
  }
  els.dialTicks.replaceChildren(frag);
}

// ==================== Localization ====================
function resolveInitialLanguage() {
  const param = new URLSearchParams(location.search).get('lang');
  const fromParam = matchLanguage(param);
  if (fromParam) return fromParam;
  const saved = readStorage(STORAGE_KEYS.lang);
  if (saved && Object.hasOwn(messages, saved)) return saved;
  return detectLanguage(navigator.languages, navigator.language);
}

function populateLanguageSelect() {
  const select = els.language;
  if (!select) return;
  select.replaceChildren();
  const autoOpt = document.createElement('option');
  autoOpt.value = 'auto';
  autoOpt.textContent = t('auto');
  select.appendChild(autoOpt);
  for (const [code, dict] of Object.entries(messages)) {
    const opt = document.createElement('option');
    opt.value = code;
    opt.textContent = dict.name;
    select.appendChild(opt);
  }
  const saved = readStorage(STORAGE_KEYS.lang);
  select.value = saved && Object.hasOwn(messages, saved) ? saved : 'auto';
}

function applyLanguage(lang) {
  state.lang = Object.hasOwn(messages, lang) ? lang : 'en';
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
  const title = t('appTitle');
  document.title = title;
  if (els.appTitle) els.appTitle.textContent = title;

  const appleTitle = document.querySelector('meta[name="apple-mobile-web-app-title"]');
  const appNameMeta = document.querySelector('meta[name="application-name"]');
  if (appleTitle) appleTitle.setAttribute('content', title);
  if (appNameMeta) appNameMeta.setAttribute('content', title);

  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    node.textContent = t(key);
  }
  for (const node of document.querySelectorAll('[data-placeholder]')) {
    node.setAttribute('placeholder', t(node.dataset.placeholder));
  }

  if (els.btnSound) els.btnSound.setAttribute('aria-label', t(state.soundEnabled ? 'soundOn' : 'soundOff'));
  if (els.help) els.help.setAttribute('aria-label', t('help'));
  if (els.close) els.close.setAttribute('aria-label', t('close'));
  if (els.language) els.language.setAttribute('aria-label', t('language'));
  if (els.btnAbort) {
    const abortLabel = state.abortConfirmPending ? t('abortConfirm') : t('abort');
    els.btnAbort.setAttribute('aria-label', abortLabel);
    const span = els.btnAbort.querySelector('span');
    if (span) span.textContent = abortLabel;
  }
  if (els.nextSubLabel) els.nextSubLabel.textContent = t(state.turnMode === 'samePrompt' ? 'nextSubSame' : 'nextSubNew');

  populateLanguageSelect();
  renderPackGrid();
  updateDeckCountMeta();
  updatePlayBadges();
}

// ==================== Setup Rendering ====================
const PACK_META = [
  { id: 'mix', labelKey: 'packMix' },
  { id: 'dinner', labelKey: 'packDinner' },
  { id: 'roadtrip', labelKey: 'packRoadtrip' },
  { id: 'family', labelKey: 'packFamily' },
  { id: 'speed', labelKey: 'packSpeed' },
  { id: 'custom', labelKey: 'packCustom' }
];

function getPackLabel(id) {
  const entry = PACK_META.find(p => p.id === id);
  return entry ? t(entry.labelKey) : id;
}

function renderPackGrid() {
  if (!els.packGrid) return;
  const frag = document.createDocumentFragment();
  for (const pack of PACK_META) {
    const count = getPackItems(pack.id, state.lang, state.customItems).length;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pack-btn' + (state.packId === pack.id ? ' active' : '');
    btn.dataset.pack = pack.id;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', state.packId === pack.id ? 'true' : 'false');

    const title = document.createElement('strong');
    title.textContent = t(pack.labelKey);
    const meta = document.createElement('span');
    meta.className = 'pack-meta';
    meta.textContent = `${count} ${t('cardsUnit')}`;
    btn.append(title, meta);
    btn.addEventListener('click', () => {
      state.packId = pack.id;
      savePrefs();
      renderPackGrid();
      updateDeckCountMeta();
      if (pack.id === 'custom' && state.customItems.length === 0) {
        openCustomEditor();
      }
    });
    frag.appendChild(btn);
  }
  els.packGrid.replaceChildren(frag);
  if (els.btnEditCustom) els.btnEditCustom.hidden = state.packId !== 'custom';
}

function updateDeckCountMeta() {
  const count = getPackItems(state.packId, state.lang, state.customItems).length;
  if (els.deckCountMeta) els.deckCountMeta.textContent = `${count} ${t('cardsUnit')}`;
  if (els.customCountLabel) els.customCountLabel.textContent = String(state.customItems.length);
}

function syncSetupSelections() {
  for (const btn of els.fuseGroup.querySelectorAll('[data-fuse]')) {
    const active = btn.dataset.fuse === state.fuseKey;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-checked', active ? 'true' : 'false');
  }
  for (const btn of els.turnModeGroup.querySelectorAll('[data-turn-mode]')) {
    const active = btn.dataset.turnMode === state.turnMode;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-checked', active ? 'true' : 'false');
  }
  if (els.recordStrip && els.bestStreakValue) {
    els.recordStrip.hidden = state.bestStreak <= 0;
    els.bestStreakValue.textContent = String(state.bestStreak);
  }
  if (els.nextSubLabel) {
    els.nextSubLabel.textContent = t(state.turnMode === 'samePrompt' ? 'nextSubSame' : 'nextSubNew');
  }
}

function updateSoundUi() {
  if (els.btnSound) {
    els.btnSound.setAttribute('aria-pressed', state.soundEnabled ? 'true' : 'false');
    els.btnSound.setAttribute('aria-label', t(state.soundEnabled ? 'soundOn' : 'soundOff'));
  }
  if (els.iconSoundOn) els.iconSoundOn.hidden = !state.soundEnabled;
  if (els.iconSoundOff) els.iconSoundOff.hidden = state.soundEnabled;
  if (els.muteAlertBadge) els.muteAlertBadge.hidden = state.soundEnabled;
}

function updatePlayBadges() {
  const range = FUSE_RANGES[state.fuseKey] || FUSE_RANGES.standard;
  if (els.playRangeBadge) els.playRangeBadge.textContent = `${range[0]}–${range[1]}s`;
  if (els.muteAlertBadge) els.muteAlertBadge.hidden = state.soundEnabled;
  if (els.playPackBadge) els.playPackBadge.textContent = getPackLabel(state.packId);
  if (els.passCounterBadge) {
    els.passCounterBadge.textContent = `−3s ×${state.penalties}`;
    els.passCounterBadge.classList.toggle('has-penalty', state.penalties > 0);
    els.passCounterBadge.setAttribute('aria-label', `${t('penaltiesLabel')}: ${state.penalties}`);
  }
  if (els.playPasses) els.playPasses.textContent = pad2(state.passes);
  if (els.btnPass) els.btnPass.disabled = state.deckSize <= 1;
}

// ==================== Persistence ====================
function loadState() {
  const soundRaw = readStorage(STORAGE_KEYS.sound);
  if (soundRaw === '0' || soundRaw === 'false') state.soundEnabled = false;

  const prefs = safeParseJson(readStorage(STORAGE_KEYS.prefs), null);
  if (prefs && typeof prefs === 'object') {
    if (PACK_META.some(p => p.id === prefs.packId)) state.packId = prefs.packId;
    if (Object.hasOwn(FUSE_RANGES, prefs.fuseKey)) state.fuseKey = prefs.fuseKey;
    if (prefs.turnMode === 'perTurn' || prefs.turnMode === 'samePrompt') state.turnMode = prefs.turnMode;
  }

  const custom = safeParseJson(readStorage(STORAGE_KEYS.custom), []);
  if (Array.isArray(custom)) {
    state.customItems = custom.filter(item => typeof item === 'string' && item.trim()).map(s => s.trim()).slice(0, 300);
  }
  if (els.customWordsInput) {
    els.customWordsInput.value = state.customItems.join('\n');
  }

  const best = Number(readStorage(STORAGE_KEYS.best));
  if (Number.isInteger(best) && best > 0 && best < 10000) state.bestStreak = best;
}

function savePrefs() {
  writeStorage(STORAGE_KEYS.prefs, JSON.stringify({
    packId: state.packId,
    fuseKey: state.fuseKey,
    turnMode: state.turnMode
  }));
}

// ==================== Round Engine ====================
function showScreen(name) {
  els.screenSetup.hidden = name !== 'setup';
  els.screenPlay.hidden = name !== 'play';
  els.screenBoom.hidden = name !== 'boom';
  const isPlaying = name === 'play';
  if (els.language) els.language.hidden = isPlaying;
  if (els.help) els.help.hidden = isPlaying;
}

function resetAbortConfirm() {
  clearTimeout(state.abortConfirmTimer);
  state.abortConfirmTimer = null;
  state.abortConfirmPending = false;
  if (els.btnAbort) {
    els.btnAbort.classList.remove('is-confirming');
    els.btnAbort.setAttribute('aria-label', t('abort'));
    const span = els.btnAbort.querySelector('span');
    if (span) span.textContent = t('abort');
  }
}

function requestAbortConfirm() {
  if (roundState !== 'armed') {
    abortRound();
    return;
  }
  if (state.abortConfirmPending) {
    abortRound();
    return;
  }
  state.abortConfirmPending = true;
  if (els.btnAbort) {
    els.btnAbort.classList.add('is-confirming');
    els.btnAbort.setAttribute('aria-label', t('abortConfirm'));
    const span = els.btnAbort.querySelector('span');
    if (span) span.textContent = t('abortConfirm');
  }
  clearTimeout(state.abortConfirmTimer);
  state.abortConfirmTimer = setTimeout(resetAbortConfirm, 3000);
}

function clearTimers() {
  clearTimeout(state.beatTimer);
  clearTimeout(state.detonateTimer);
  clearTimeout(state.beatVisualTimer);
  clearTimeout(state.penaltyTimer);
  state.beatTimer = null;
  state.detonateTimer = null;
  state.beatVisualTimer = null;
  state.penaltyTimer = null;
}

function refillDeck() {
  const source = getPackItems(state.packId, state.lang, state.customItems);
  state.deckPool = shuffle(source);
}

function drawNextPrompt(avoidCurrent) {
  if (!state.deckPool.length) refillDeck();
  if (!state.deckPool.length) return '';
  let next = state.deckPool.pop();
  if (avoidCurrent && state.deckPool.length > 0 && next === state.currentPrompt) {
    const swap = state.deckPool.pop();
    state.deckPool.unshift(next);
    next = swap;
  }
  state.currentPrompt = next;
  if (els.promptText) els.promptText.textContent = next;
  if (els.promptCard) {
    els.promptCard.classList.remove('is-swap');
    void els.promptCard.offsetWidth;
    els.promptCard.classList.add('is-swap');
    setTimeout(() => els.promptCard?.classList.remove('is-swap'), 160);
  }
  return next;
}

function updateRemainingFromClock() {
  const now = performance.now();
  const elapsed = Math.max(0, now - state.lastTickAt);
  state.lastTickAt = now;
  state.fuseRemainingMs = Math.max(0, state.fuseRemainingMs - elapsed);
  return state.fuseRemainingMs;
}

function applyTensionUi(ratio) {
  const level = tensionBucket(ratio);
  if (els.dialHousing) els.dialHousing.dataset.tension = level;
  if (els.armedBadge) els.armedBadge.dataset.tension = level;
}

function triggerBeatVisual(ratio) {
  if (els.dialHousing) {
    els.dialHousing.classList.add('is-beat');
  }
  if (els.pulseDot) {
    els.pulseDot.classList.add('beat');
  }
  clearTimeout(state.beatVisualTimer);
  state.beatVisualTimer = setTimeout(() => {
    els.dialHousing?.classList.remove('is-beat');
    els.pulseDot?.classList.remove('beat');
  }, Math.min(180, Math.round(computeBeatIntervalMs(ratio) * 0.45)));
}

function scheduleNextBeat() {
  if (roundState !== 'armed') return;
  const rem = updateRemainingFromClock();
  if (rem <= 0) {
    detonate();
    return;
  }
  const ratio = state.fuseTotalMs > 0 ? rem / state.fuseTotalMs : 0;
  applyTensionUi(ratio);
  const tension = 1 - Math.max(0, Math.min(1, ratio));
  state.beatToggle = !state.beatToggle;
  SoundEngine.playBeat(tension, state.beatToggle);
  triggerBeatVisual(ratio);
  if (ratio < 0.34) vibrate(ratio < 0.16 ? 26 : 14);

  const nextDelay = Math.min(rem, computeBeatIntervalMs(ratio));
  clearTimeout(state.beatTimer);
  state.beatTimer = setTimeout(scheduleNextBeat, nextDelay);
}

function scheduleDetonation() {
  clearTimeout(state.detonateTimer);
  const rem = Math.max(0, state.fuseRemainingMs);
  state.detonateTimer = setTimeout(() => {
    if (roundState !== 'armed') return;
    updateRemainingFromClock();
    detonate();
  }, rem);
}

function startRound() {
  const items = getPackItems(state.packId, state.lang, state.customItems);
  if (!items.length) {
    showToast(t('emptyCustom'));
    openCustomEditor();
    return;
  }

  SoundEngine.ensure();
  clearTimers();
  resetAbortConfirm();
  roundState = 'armed';
  state.passes = 0;
  state.penalties = 0;
  state.deckSize = items.length;
  state.pausedByHide = false;
  state.deckPool = shuffle(items);
  state.fuseTotalMs = computeHiddenFuseMs(state.fuseKey);
  state.fuseRemainingMs = state.fuseTotalMs;
  state.lastTickAt = performance.now();
  state.lastActionAt = 0;
  state.lastPassAt = 0;
  state.beatToggle = false;

  if (els.penaltyBadge) els.penaltyBadge.hidden = true;
  els.dialHousing?.classList.remove('is-penalized', 'is-beat');
  els.blastFlash?.classList.remove('is-flashing', 'is-penalty');
  applyTensionUi(1);
  updatePlayBadges();
  drawNextPrompt(false);
  showScreen('play');
  requestWakeLock();
  if (!state.soundEnabled) showToast(t('mutedToast'));

  scheduleDetonation();
  scheduleNextBeat();
}

function handleNextPlayer() {
  if (roundState !== 'armed') return;
  const now = performance.now();
  if (now - state.lastActionAt < NEXT_DEBOUNCE_MS) return;
  state.lastActionAt = now;

  updateRemainingFromClock();
  if (state.fuseRemainingMs <= 0) {
    detonate();
    return;
  }

  state.passes += 1;
  if (els.playPasses) els.playPasses.textContent = pad2(state.passes);
  SoundEngine.playRelayClick();
  vibrate(18);
  if (state.turnMode === 'perTurn') {
    drawNextPrompt(true);
  } else if (els.promptCard) {
    els.promptCard.classList.remove('is-swap');
    void els.promptCard.offsetWidth;
    els.promptCard.classList.add('is-swap');
    setTimeout(() => els.promptCard?.classList.remove('is-swap'), 140);
  }
}

function handlePassPenalty() {
  if (roundState !== 'armed') return;
  if (state.deckSize <= 1) {
    showToast(t('singlePromptPass'));
    return;
  }
  const now = performance.now();
  if (now - state.lastPassAt < PASS_DEBOUNCE_MS) return;
  state.lastPassAt = now;

  updateRemainingFromClock();
  state.penalties += 1;
  state.fuseRemainingMs = Math.max(0, state.fuseRemainingMs - PASS_PENALTY_MS);
  updatePlayBadges();
  SoundEngine.playPassAlarm();
  vibrate([55, 35, 55]);

  if (els.blastFlash) {
    els.blastFlash.classList.remove('is-flashing', 'is-penalty');
    void els.blastFlash.offsetWidth;
    els.blastFlash.classList.add('is-penalty');
  }
  if (els.dialHousing) {
    els.dialHousing.classList.add('is-penalized');
    clearTimeout(state.penaltyTimer);
    state.penaltyTimer = setTimeout(() => {
      els.dialHousing?.classList.remove('is-penalized');
      if (els.penaltyBadge) els.penaltyBadge.hidden = true;
    }, 680);
  }
  if (els.penaltyBadge) els.penaltyBadge.hidden = false;

  if (state.fuseRemainingMs <= 0) {
    detonate();
    return;
  }

  drawNextPrompt(true);
  const ratio = state.fuseTotalMs > 0 ? state.fuseRemainingMs / state.fuseTotalMs : 0;
  applyTensionUi(ratio);
  scheduleDetonation();
  clearTimeout(state.beatTimer);
  state.beatTimer = setTimeout(scheduleNextBeat, Math.min(state.fuseRemainingMs, computeBeatIntervalMs(ratio)));
}

function detonate() {
  if (roundState === 'boom') return;
  clearTimers();
  resetAbortConfirm();
  releaseWakeLock();
  state.pausedByHide = false;
  roundState = 'boom';

  SoundEngine.playDetonate();
  vibrate([450, 120, 450, 120, 680]);
  if (els.blastFlash) {
    els.blastFlash.classList.remove('is-penalty', 'is-flashing');
    void els.blastFlash.offsetWidth;
    els.blastFlash.classList.add('is-flashing');
  }

  const isNewRecord = state.passes > state.bestStreak;
  if (isNewRecord) {
    state.bestStreak = state.passes;
    writeStorage(STORAGE_KEYS.best, String(state.bestStreak));
  }

  if (els.newRecordPill) els.newRecordPill.hidden = !isNewRecord;
  if (els.boomPrompt) els.boomPrompt.textContent = state.currentPrompt || '—';
  if (els.boomPasses) els.boomPasses.textContent = String(state.passes);
  if (els.boomPenalties) els.boomPenalties.textContent = String(state.penalties);
  if (els.boomDuration) els.boomDuration.textContent = (state.fuseTotalMs / 1000).toFixed(1) + 's';
  if (els.boomBest) els.boomBest.textContent = String(state.bestStreak);

  syncSetupSelections();
  showScreen('boom');
}

function abortRound() {
  clearTimers();
  resetAbortConfirm();
  releaseWakeLock();
  SoundEngine.suspendIdle();
  state.pausedByHide = false;
  roundState = 'setup';
  els.blastFlash?.classList.remove('is-flashing', 'is-penalty');
  els.dialHousing?.classList.remove('is-beat', 'is-penalized');
  syncSetupSelections();
  showScreen('setup');
}

// ==================== Share (R053) ====================
async function shareText(text) {
  const shareUrl = location.protocol === 'https:' ? location.origin + location.pathname : 'https://peterkuo.github.io/blackbox-bomb/';
  if (navigator.share) {
    try {
      await navigator.share({ title: t('appTitle'), text, url: shareUrl });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  const combined = `${text} ${shareUrl}`;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(combined);
      showToast(t('copied'));
      return;
    }
  } catch {
    // Fall through to execCommand fallback.
  }
  try {
    const tmp = document.createElement('textarea');
    tmp.value = combined;
    tmp.setAttribute('readonly', '');
    tmp.style.position = 'fixed';
    tmp.style.opacity = '0';
    document.body.appendChild(tmp);
    tmp.select();
    document.execCommand('copy');
    tmp.remove();
    showToast(t('copied'));
  } catch {
    showToast(t('copied'));
  }
}

// ==================== Event Wiring ====================
function bindEvents() {
  els.btnSound.addEventListener('click', () => {
    state.soundEnabled = !state.soundEnabled;
    writeStorage(STORAGE_KEYS.sound, state.soundEnabled ? '1' : '0');
    updateSoundUi();
    if (!state.soundEnabled) SoundEngine.suspendIdle();
    else SoundEngine.playRelayClick();
  });

  if (els.btnEditCustom) {
    els.btnEditCustom.addEventListener('click', openCustomEditor);
  }

  els.language.addEventListener('change', () => {
    const value = els.language.value;
    if (value === 'auto') {
      removeStorage(STORAGE_KEYS.lang);
      applyLanguage(detectLanguage(navigator.languages, navigator.language));
    } else if (Object.hasOwn(messages, value)) {
      writeStorage(STORAGE_KEYS.lang, value);
      applyLanguage(value);
    }
  });

  els.help.addEventListener('click', () => {
    if (els.customWordsInput) els.customWordsInput.value = state.customItems.join('\n');
    updateDeckCountMeta();
    if (els.customStatus) els.customStatus.textContent = '';
    els.helpDialog.showModal();
  });

  for (const btn of els.fuseGroup.querySelectorAll('[data-fuse]')) {
    btn.addEventListener('click', () => {
      state.fuseKey = btn.dataset.fuse;
      savePrefs();
      syncSetupSelections();
    });
  }

  for (const btn of els.turnModeGroup.querySelectorAll('[data-turn-mode]')) {
    btn.addEventListener('click', () => {
      state.turnMode = btn.dataset.turnMode;
      savePrefs();
      syncSetupSelections();
    });
  }

  els.btnStart.addEventListener('click', startRound);
  els.btnNext.addEventListener('click', handleNextPlayer);
  els.btnPass.addEventListener('click', handlePassPenalty);
  els.btnAbort.addEventListener('click', requestAbortConfirm);
  els.btnPlayAgain.addEventListener('click', startRound);
  els.btnBackSetup.addEventListener('click', abortRound);

  els.btnShareBoom.addEventListener('click', () => {
    const range = FUSE_RANGES[state.fuseKey] || FUSE_RANGES.standard;
    const summary = `${t('appTitle')} · ${getPackLabel(state.packId)} (${range[0]}–${range[1]}s) · ${t('survivedLabel')}: ${state.passes} · ${t('penaltiesLabel')}: ${state.penalties} · ${t('bestStreakLabel')}: ${state.bestStreak}`;
    shareText(summary);
  });

  els.btnSaveCustom.addEventListener('click', () => {
    const lines = els.customWordsInput.value
      .split(/\r?\n/)
      .map(s => s.trim())
      .filter(Boolean)
      .slice(0, 300);
    state.customItems = lines;
    writeStorage(STORAGE_KEYS.custom, JSON.stringify(lines));
    els.customWordsInput.value = lines.join('\n');
    if (lines.length) state.packId = 'custom';
    savePrefs();
    renderPackGrid();
    updateDeckCountMeta();
    if (els.customStatus) els.customStatus.textContent = `${t('customSaved')} (${lines.length})`;
  });

  els.btnClearCustom.addEventListener('click', () => {
    state.customItems = [];
    removeStorage(STORAGE_KEYS.custom);
    els.customWordsInput.value = '';
    if (state.packId === 'custom') state.packId = 'mix';
    savePrefs();
    renderPackGrid();
    updateDeckCountMeta();
    if (els.customStatus) els.customStatus.textContent = t('customCleared');
  });

  document.addEventListener('keydown', event => {
    if (els.helpDialog?.open) return;
    if (event.target && /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
    if (roundState === 'setup') {
      if (event.key === 'Enter' && (!event.target || event.target.tagName !== 'BUTTON')) {
        event.preventDefault();
        startRound();
      }
    } else if (roundState === 'armed') {
      if (event.code === 'Space' || event.key === 'Enter') {
        if (event.target && event.target.tagName === 'BUTTON' && event.target.id === 'btnPass') return;
        if (event.target && event.target.tagName === 'BUTTON' && event.target.id === 'btnAbort') return;
        event.preventDefault();
        handleNextPlayer();
      } else if (event.key.toLowerCase() === 'p') {
        event.preventDefault();
        handlePassPenalty();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        abortRound();
      }
    } else if (roundState === 'boom') {
      if (event.key === 'Escape') {
        event.preventDefault();
        abortRound();
      } else if (event.code === 'Space' || event.key === 'Enter') {
        if (event.target && event.target.tagName === 'BUTTON' && (event.target.id === 'btnBackSetup' || event.target.id === 'btnShareBoom')) return;
        event.preventDefault();
        startRound();
      }
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      if (roundState === 'armed') {
        updateRemainingFromClock();
        clearTimers();
        state.pausedByHide = true;
      }
      SoundEngine.suspendIdle();
      releaseWakeLock();
    } else if (roundState === 'armed') {
      requestWakeLock();
      if (state.pausedByHide) {
        state.pausedByHide = false;
        state.lastTickAt = performance.now();
        if (state.fuseRemainingMs <= 0) {
          detonate();
        } else {
          scheduleDetonation();
          scheduleNextBeat();
          showToast(t('resumedNotice'));
        }
      }
    }
  });

  window.addEventListener('pagehide', () => {
    clearTimers();
    releaseWakeLock();
    SoundEngine.dispose();
  });
}

// ==================== Boot ====================
function init() {
  if (els.version && typeof RELEASE !== 'undefined') els.version.textContent = RELEASE;
  buildDialTicks();
  loadState();
  applyLanguage(resolveInitialLanguage());
  updateSoundUi();
  syncSetupSelections();
  bindEvents();
  showScreen('setup');
}

init();
