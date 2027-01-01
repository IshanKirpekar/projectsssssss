/**
 * Type Master — Monkeytype-inspired Real-Time Typing Test
 * Built with HTML, Tailwind CSS, and Vanilla JavaScript.
 *
 * Key DOM events practiced:
 *   - DOMContentLoaded : initializes preferences, renders initial words, binds listeners
 *   - input            : tracks text changes, re-evaluates .letter classes (handles Backspace safely)
 *   - keydown          : Space word submission, Backspace word backtrack, Tab+Enter / Esc quick restart, CapsLock
 *   - click            : reset button, mode/modifier toggles, theme dropdown, sound toggle, focus area
 *   - focus / blur     : highlights or dims/blurs the typing viewport
 */

(() => {
  "use strict";

  // ---------------------------------------------------------------------------
  // Word Bank & Sample Generators
  // ---------------------------------------------------------------------------
  const WORD_BANK = [
    "time", "year", "people", "way", "day", "man", "thing", "woman", "life", "child",
    "world", "school", "state", "family", "student", "group", "country", "problem",
    "hand", "part", "place", "case", "week", "company", "system", "program", "question",
    "work", "number", "night", "point", "home", "water", "room", "mother", "area",
    "money", "story", "fact", "month", "lot", "right", "study", "book", "eye", "job",
    "word", "business", "issue", "side", "kind", "head", "house", "service", "friend",
    "father", "power", "hour", "game", "line", "end", "member", "law", "car", "city",
    "name", "team", "minute", "idea", "body", "back", "parent", "face", "others",
    "level", "office", "door", "health", "person", "art", "war", "history", "party",
    "result", "change", "morning", "reason", "research", "girl", "guy", "moment",
    "air", "teacher", "force", "education", "about", "after", "again", "against",
    "all", "almost", "along", "already", "also", "always", "another", "answer",
    "around", "away", "because", "become", "before", "begin", "behind", "believe",
    "below", "between", "both", "bring", "build", "call", "carry", "clean", "clear",
    "close", "come", "common", "could", "course", "create", "design", "develop",
    "different", "down", "during", "each", "early", "easy", "either", "enough",
    "even", "ever", "every", "example", "feel", "find", "first", "follow", "form",
    "from", "full", "give", "good", "great", "grow", "happen", "have", "hear", "help",
    "here", "high", "hold", "however", "important", "include", "increase", "inside",
    "instead", "into", "just", "keep", "know", "large", "last", "late", "lead",
    "learn", "leave", "left", "less", "light", "like", "likely", "listen", "little",
    "live", "long", "look", "lose", "love", "make", "many", "mean", "might", "mind",
    "miss", "modern", "more", "most", "move", "much", "music", "must", "near", "need",
    "never", "next", "nothing", "often", "once", "only", "open", "order", "other",
    "over", "page", "pass", "plan", "play", "possible", "present", "pretty", "quick",
    "quiet", "quite", "read", "real", "remember", "return", "river", "road", "round",
    "rule", "run", "same", "save", "screen", "second", "seem", "send", "sense",
    "serve", "several", "should", "show", "simple", "since", "small", "sound", "space",
    "speak", "speed", "stand", "start", "still", "stop", "strong", "such", "sure",
    "table", "take", "talk", "tell", "than", "thank", "that", "their", "them", "then",
    "there", "these", "they", "think", "this", "those", "though", "thought", "three",
    "through", "today", "together", "toward", "turn", "type", "under", "until", "upon",
    "using", "very", "voice", "wait", "walk", "want", "watch", "well", "what", "when",
    "where", "which", "while", "white", "whole", "will", "window", "with", "within",
    "without", "wonder", "write", "wrong", "young", "focus", "rhythm", "flow", "craft",
    "sharp", "bright", "smooth", "steady", "silent", "gentle", "swift", "draft"
  ];

  const CONTRACTIONS = {
    dont: "don't",
    cant: "can't",
    wont: "won't",
    isnt: "isn't",
    arent: "aren't",
    didnt: "didn't",
    youre: "you're",
    its: "it's",
    thats: "that's",
    im: "I'm",
    weve: "we've"
  };

  const CONTRACTION_LIST = Object.values(CONTRACTIONS);

  const NUMBER_TOKENS = [
    "2", "7", "10", "12", "15", "24", "30", "42", "50", "64", "75", "88", "99",
    "100", "128", "256", "365", "404", "512", "1024", "1998", "2024", "2026", "2027",
    "3.14", "99%", "50%", "2.5"
  ];

  const THEME_LABELS = {
    "serika-dark": "Serika Dark",
    dracula: "Dracula",
    nord: "Nord",
    light: "Light"
  };

  const MODE_OPTIONS = {
    time: [15, 30, 60, 120],
    words: [10, 25, 50, 100]
  };

  const STORAGE_KEYS = {
    theme: "typemaster_theme_v1",
    sound: "typemaster_sound_v1",
    pb: "typemaster_pb_v1"
  };

  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------
  const state = {
    mode: "time",           // "time" | "words"
    modeValue: 30,          // seconds or word count
    punctuation: false,
    numbers: false,
    theme: "serika-dark",
    soundEnabled: true,

    // Test lifecycle
    status: "idle",         // "idle" | "running" | "finished"
    words: [],              // target word strings
    typedWords: [],         // submitted / active typed strings per word index
    wordElements: [],       // cached .word DOM nodes
    currentWordIndex: 0,
    sentenceStartNext: true,

    // Timing & telemetry
    timerId: null,
    startTime: 0,
    endTime: 0,
    elapsedSeconds: 0,
    remainingSeconds: 30,
    secondSamples: [],      // { second, netWpm, rawWpm, errors }
    errorsThisSecond: 0,

    // Accurate keystroke tracking (preserves honesty even after Backspace)
    totalKeystrokes: 0,
    correctKeystrokes: 0,

    // Caret & shortcut helpers
    caretIdleTimer: null,
    tabArmed: false,
    tabArmedTimer: null,
    scrollOffsetY: 0,
    lastResult: null,
    previousWordList: null
  };

  // Starter-code compatible live NodeList (re-selected via document.querySelectorAll('.letter'))
  let allLetters = [];

  // ---------------------------------------------------------------------------
  // DOM References
  // ---------------------------------------------------------------------------
  const dom = {
    root: document.documentElement,
    brandBtn: document.getElementById("brand-btn"),
    pbValue: document.getElementById("pb-value"),
    pbValueMobile: document.getElementById("pb-value-mobile"),
    soundToggleBtn: document.getElementById("sound-toggle-btn"),
    soundIconOn: document.getElementById("sound-icon-on"),
    soundIconOff: document.getElementById("sound-icon-off"),
    themeToggleBtn: document.getElementById("theme-toggle-btn"),
    themeLabel: document.getElementById("theme-label"),
    themeMenu: document.getElementById("theme-menu"),
    themeOptions: document.querySelectorAll("[data-theme-choice]"),

    modeBar: document.getElementById("mode-bar"),
    modPunctuation: document.getElementById("mod-punctuation"),
    modNumbers: document.getElementById("mod-numbers"),
    modeTimeBtn: document.getElementById("mode-time-btn"),
    modeWordsBtn: document.getElementById("mode-words-btn"),
    modeValuesContainer: document.getElementById("mode-values"),

    testSection: document.getElementById("test-section"),
    liveCounter: document.getElementById("live-counter"),
    liveStats: document.getElementById("live-stats"),
    liveWpm: document.getElementById("live-wpm"),
    liveAcc: document.getElementById("live-acc"),
    capsWarning: document.getElementById("caps-warning"),

    inputField: document.getElementById("input-field"),
    wordsViewport: document.getElementById("words-viewport"),
    wordsInner: document.getElementById("words-inner"),
    caret: document.getElementById("caret"),
    focusOverlay: document.getElementById("focus-overlay"),
    resetBtn: document.getElementById("reset-btn"),

    resultsSection: document.getElementById("results-section"),
    resultWpm: document.getElementById("result-wpm"),
    resultAcc: document.getElementById("result-acc"),
    resultMode: document.getElementById("result-mode"),
    resultRaw: document.getElementById("result-raw"),
    resultChars: document.getElementById("result-chars"),
    resultConsistency: document.getElementById("result-consistency"),
    resultTime: document.getElementById("result-time"),
    newPbBadge: document.getElementById("new-pb-badge"),
    wpmChart: document.getElementById("wpm-chart"),
    nextTestBtn: document.getElementById("next-test-btn"),
    repeatTestBtn: document.getElementById("repeat-test-btn")
  };

  // ---------------------------------------------------------------------------
  // Web Audio API Mechanical Keyboard Sound Engine
  // ---------------------------------------------------------------------------
  let audioCtx = null;

  function ensureAudioContext() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playKeySound(type = "click") {
    if (!state.soundEnabled) return;
    const ctx = ensureAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    if (type === "finish") {
      // Gentle two-note completion chime
      [523.25, 659.25].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.001, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.06, now + idx * 0.08 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.3);
      });
      return;
    }

    // Short tactile noise burst for mechanical switch click
    const duration = type === "error" ? 0.048 : 0.032;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.26));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    const jitter = (Math.random() - 0.5) * 280;
    filter.frequency.setValueAtTime(
      type === "error" ? 380 + jitter * 0.2 : type === "space" ? 950 + jitter * 0.4 : 1850 + jitter,
      now
    );
    filter.Q.setValueAtTime(type === "error" ? 1.8 : 1.1, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(type === "error" ? 0.14 : type === "space" ? 0.11 : 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);

    // Subtle keycap body thump
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = "sine";
    const baseFreq = type === "error" ? 120 : type === "space" ? 145 : 190 + (Math.random() - 0.5) * 30;
    bodyOsc.frequency.setValueAtTime(baseFreq, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(55, now + 0.025);
    bodyGain.gain.setValueAtTime(type === "error" ? 0.09 : 0.035, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    bodyOsc.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.03);
  }

  // ---------------------------------------------------------------------------
  // Local Storage Helpers (Theme, Sound, Personal Best per mode)
  // ---------------------------------------------------------------------------
  function loadPreferences() {
    try {
      const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
      if (savedTheme && THEME_LABELS[savedTheme]) {
        state.theme = savedTheme;
      }
      const savedSound = localStorage.getItem(STORAGE_KEYS.sound);
      if (savedSound !== null) {
        state.soundEnabled = savedSound === "true";
      }
    } catch {
      // Ignore storage access errors (e.g., strict private mode)
    }
    applyTheme(state.theme, false);
    updateSoundUI();
  }

  function getPbKey() {
    const mods = [];
    if (state.punctuation) mods.push("p");
    if (state.numbers) mods.push("n");
    return `${state.mode}_${state.modeValue}${mods.length ? "_" + mods.join("") : ""}`;
  }

  function readPbStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.pb);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function getPersonalBest(key = getPbKey()) {
    const store = readPbStore();
    return typeof store[key] === "number" ? store[key] : null;
  }

  function savePersonalBest(wpm) {
    const key = getPbKey();
    const store = readPbStore();
    const current = typeof store[key] === "number" ? store[key] : -1;
    if (wpm > current) {
      store[key] = wpm;
      try {
        localStorage.setItem(STORAGE_KEYS.pb, JSON.stringify(store));
      } catch {
        // Ignore storage quota errors
      }
      updatePbUI();
      return true;
    }
    return false;
  }

  function updatePbUI() {
    const pb = getPersonalBest();
    const text = pb !== null ? String(Math.round(pb)) : "--";
    dom.pbValue.textContent = text;
    if (dom.pbValueMobile) {
      dom.pbValueMobile.textContent = text;
    }
  }

  // ---------------------------------------------------------------------------
  // Theme & Sound UI
  // ---------------------------------------------------------------------------
  function applyTheme(themeId, persist = true) {
    if (!THEME_LABELS[themeId]) return;
    state.theme = themeId;
    dom.root.setAttribute("data-theme", themeId);
    dom.themeLabel.textContent = THEME_LABELS[themeId];
    dom.themeOptions.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.themeChoice === themeId);
    });
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEYS.theme, themeId);
      } catch {
        // Ignore
      }
    }
    // Redraw chart immediately when switching theme on results view
    if (state.status === "finished" && state.lastResult) {
      drawWpmChart(state.lastResult);
    }
  }

  function toggleThemeMenu(forceOpen) {
    const isHidden = dom.themeMenu.classList.contains("hidden");
    const open = typeof forceOpen === "boolean" ? forceOpen : isHidden;
    dom.themeMenu.classList.toggle("hidden", !open);
    dom.themeToggleBtn.setAttribute("aria-expanded", String(open));
  }

  function updateSoundUI() {
    dom.soundIconOn.classList.toggle("hidden", !state.soundEnabled);
    dom.soundIconOff.classList.toggle("hidden", state.soundEnabled);
    dom.soundToggleBtn.setAttribute("aria-pressed", String(state.soundEnabled));
  }

  // ---------------------------------------------------------------------------
  // Dynamic Word & Sentence Generator
  // ---------------------------------------------------------------------------
  function randomItem(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function generateWords(count, options = {}) {
    const { punctuation = state.punctuation, numbers = state.numbers } = options;
    const result = [];
    let lastWord = "";

    for (let i = 0; i < count; i++) {
      // Optional numbers modifier (~14% chance, never as first word of a sentence start)
      if (numbers && !state.sentenceStartNext && Math.random() < 0.14) {
        const num = randomItem(NUMBER_TOKENS);
        result.push(num);
        lastWord = num;
        continue;
      }

      // Optional contraction when punctuation is enabled
      let word;
      if (punctuation && Math.random() < 0.08) {
        word = randomItem(CONTRACTION_LIST);
      } else {
        let attempts = 0;
        do {
          word = randomItem(WORD_BANK);
          attempts++;
        } while (word === lastWord && attempts < 5);
      }

      if (punctuation) {
        if (state.sentenceStartNext) {
          word = word.charAt(0).toUpperCase() + word.slice(1);
          state.sentenceStartNext = false;
        }

        // Apply ending punctuation naturally (always cap off final word in Words mode)
        const isFinalWord = state.mode === "words" && i === count - 1;
        const roll = Math.random();
        if (isFinalWord) {
          word += roll < 0.7 ? "." : "!";
          state.sentenceStartNext = true;
        } else if (roll < 0.09) {
          word += ",";
        } else if (roll < 0.17) {
          word += ".";
          state.sentenceStartNext = true;
        } else if (roll < 0.2) {
          word += "?";
          state.sentenceStartNext = true;
        } else if (roll < 0.22) {
          word += ";";
        } else if (roll < 0.24 && word.length > 3) {
          word = `"${word}"`;
        }
      }

      result.push(word);
      lastWord = word;
    }

    return result;
  }

  /**
   * Dynamically builds a .word container containing <span class="letter"> nodes
   * using document.createElement (replaces hardcoded HTML from starter code).
   */
  function createWordElement(wordText) {
    const wordEl = document.createElement("div");
    wordEl.className = "word";

    for (let i = 0; i < wordText.length; i++) {
      const letterSpan = document.createElement("span");
      letterSpan.className = "letter";
      letterSpan.textContent = wordText[i];
      wordEl.appendChild(letterSpan);
    }

    return wordEl;
  }

  function renderWords(wordList) {
    dom.wordsInner.innerHTML = "";
    dom.wordsInner.style.transform = "translate3d(0, 0, 0)";
    state.scrollOffsetY = 0;
    state.wordElements = [];

    const fragment = document.createDocumentFragment();
    wordList.forEach((wordText) => {
      const wordEl = createWordElement(wordText);
      state.wordElements.push(wordEl);
      fragment.appendChild(wordEl);
    });

    dom.wordsInner.appendChild(fragment);

    // Re-select allLetters after dynamically rendering new words
    allLetters = document.querySelectorAll(".letter");

    // Mark the very first letter as .current (empty input edge case safe)
    if (allLetters.length > 0) {
      allLetters[0].classList.add("current");
    }
  }

  function appendMoreWords(count = 35) {
    const more = generateWords(count);
    const fragment = document.createDocumentFragment();
    more.forEach((wordText) => {
      state.words.push(wordText);
      state.typedWords.push("");
      const wordEl = createWordElement(wordText);
      state.wordElements.push(wordEl);
      fragment.appendChild(wordEl);
    });
    dom.wordsInner.appendChild(fragment);
    allLetters = document.querySelectorAll(".letter");
  }

  // ---------------------------------------------------------------------------
  // Core Letter State Logic (All Starter-Code Edge Cases Fixed)
  // ---------------------------------------------------------------------------
  function getBaseLetterSpans(wordEl) {
    return wordEl.querySelectorAll(".letter:not(.extra)");
  }

  function removeExtraSpans(wordEl) {
    const extras = wordEl.querySelectorAll(".letter.extra");
    extras.forEach((span) => span.remove());
  }

  function clearCurrentClassEverywhere() {
    const active = dom.wordsInner.querySelectorAll(".letter.current");
    active.forEach((el) => el.classList.remove("current"));
  }

  /**
   * Re-evaluates the active word's <span class="letter"> elements against `input`.
   * Fixes all 3 starter-code bugs:
   *   1. Backspace: clears .correct / .incorrect / .extra and re-applies strictly from `input`.
   *   2. Out-of-bounds: never accesses baseLetters[i] when i >= baseLetters.length.
   *   3. Empty input: never reads index -1 when input.length === 0.
   */
  function updateLetterDetails(input) {
    const wordIndex = state.currentWordIndex;
    const targetWord = state.words[wordIndex];
    const wordEl = state.wordElements[wordIndex];
    if (!wordEl || typeof targetWord !== "string") return;

    state.typedWords[wordIndex] = input;

    const baseLetters = getBaseLetterSpans(wordEl);
    removeExtraSpans(wordEl);
    clearCurrentClassEverywhere();

    // Reset and re-evaluate every target character cleanly (handles Backspace & multi-char edits)
    let wordHasError = false;
    for (let i = 0; i < baseLetters.length; i++) {
      const span = baseLetters[i];
      span.classList.remove("correct", "incorrect", "current");

      if (i < input.length) {
        if (input[i] === targetWord[i]) {
          span.classList.add("correct");
        } else {
          span.classList.add("incorrect");
          wordHasError = true;
        }
      }
    }

    // Handle extra typed characters beyond targetWord.length without throwing TypeError
    if (input.length > targetWord.length) {
      wordHasError = true;
      const maxExtras = 12; // cap visual overflow while preserving word tracking
      const extraText = input.slice(targetWord.length, targetWord.length + maxExtras);
      for (let i = 0; i < extraText.length; i++) {
        const extraSpan = document.createElement("span");
        extraSpan.className = "letter extra";
        extraSpan.textContent = extraText[i];
        wordEl.appendChild(extraSpan);
      }
    }

    // Empty input guard: index is strictly >= 0 and < baseLetters.length
    if (baseLetters.length > 0) {
      const safeCurrentIndex = Math.min(input.length, baseLetters.length - 1);
      if (input.length === 0 || input.length < baseLetters.length) {
        baseLetters[safeCurrentIndex].classList.add("current");
      }
    }

    // Keep live reference to all letters updated when extras are added/removed
    allLetters = document.querySelectorAll(".letter");

    // Highlight word bottom border only while actively past an error or after submission
    wordEl.classList.toggle("has-error", wordHasError && input.length > targetWord.length);

    updateScrollAndCaret();
  }

  function finalizeWordElement(wordIndex) {
    const wordEl = state.wordElements[wordIndex];
    const targetWord = state.words[wordIndex] || "";
    const typed = state.typedWords[wordIndex] || "";
    if (!wordEl) return;

    const baseLetters = getBaseLetterSpans(wordEl);
    let hasError = typed.length !== targetWord.length;

    for (let i = 0; i < baseLetters.length; i++) {
      if (typed[i] !== targetWord[i]) {
        hasError = true;
        break;
      }
    }

    wordEl.classList.toggle("has-error", hasError);
  }

  function isWordCorrect(wordIndex) {
    return (state.typedWords[wordIndex] || "") === (state.words[wordIndex] || "");
  }

  // ---------------------------------------------------------------------------
  // Smooth Blinking Sliding Caret & Auto-Scroll Lines
  // ---------------------------------------------------------------------------
  function updateScrollAndCaret() {
    const wordEl = state.wordElements[state.currentWordIndex];
    if (!wordEl) return;

    // Auto-scroll wordsInner so active line stays comfortably on row 1 (after row 0)
    const wordTopRelative = wordEl.offsetTop;
    const computedStyle = window.getComputedStyle(dom.wordsInner);
    const lineHeight = parseFloat(computedStyle.lineHeight) || 52;

    let targetScrollY = 0;
    if (wordTopRelative >= lineHeight * 1.4) {
      targetScrollY = wordTopRelative - lineHeight;
    }

    if (Math.abs(targetScrollY - state.scrollOffsetY) > 1) {
      state.scrollOffsetY = targetScrollY;
      dom.wordsInner.style.transform = `translate3d(0, -${targetScrollY}px, 0)`;
    }

    // Compute exact caret position relative to #words-viewport
    const viewportRect = dom.wordsViewport.getBoundingClientRect();
    const typed = state.typedWords[state.currentWordIndex] || "";
    const allWordLetters = wordEl.querySelectorAll(".letter");

    let x = 0;
    let y = 0;

    if (allWordLetters.length === 0) {
      x = wordEl.offsetLeft;
      y = wordEl.offsetTop - state.scrollOffsetY;
    } else if (typed.length < allWordLetters.length) {
      const targetSpan = allWordLetters[typed.length];
      x = targetSpan.offsetLeft + wordEl.offsetLeft;
      y = targetSpan.offsetTop + wordEl.offsetTop - state.scrollOffsetY;
    } else {
      const lastSpan = allWordLetters[allWordLetters.length - 1];
      x = lastSpan.offsetLeft + lastSpan.offsetWidth + wordEl.offsetLeft;
      y = lastSpan.offsetTop + wordEl.offsetTop - state.scrollOffsetY;
    }

    // Align caret vertically with letter glyph center
    const letterHeight = allWordLetters[0] ? allWordLetters[0].offsetHeight : lineHeight;
    const caretHeight = Math.max(24, Math.min(44, letterHeight * 0.72));
    const yOffset = (letterHeight - caretHeight) / 2;

    // Account for #words-viewport padding offset safely
    const paddingLeft = parseFloat(window.getComputedStyle(dom.wordsViewport).paddingLeft) || 0;
    const paddingTop = parseFloat(window.getComputedStyle(dom.wordsViewport).paddingTop) || 0;

    dom.caret.style.height = `${caretHeight}px`;
    dom.caret.style.transform = `translate3d(${x + paddingLeft - 1}px, ${y + paddingTop + yOffset}px, 0)`;

    // Keep caret inside viewport cleanly
    if (viewportRect.width === 0) return;
    dom.caret.classList.remove("hidden-caret");
  }

  function pulseCaretActive() {
    dom.caret.classList.remove("blinking");
    clearTimeout(state.caretIdleTimer);
    state.caretIdleTimer = setTimeout(() => {
      if (state.status !== "finished") {
        dom.caret.classList.add("blinking");
      }
    }, 480);
  }

  // ---------------------------------------------------------------------------
  // Statistics Calculation
  // ---------------------------------------------------------------------------
  function computeCharacterStats() {
    let correct = 0;
    let incorrect = 0;
    let extra = 0;
    let missed = 0;
    let correctSpaces = 0;

    for (let w = 0; w <= state.currentWordIndex && w < state.words.length; w++) {
      const target = state.words[w];
      const typed = state.typedWords[w] || "";

      const compareLen = Math.min(target.length, typed.length);
      for (let i = 0; i < compareLen; i++) {
        if (typed[i] === target[i]) {
          correct++;
        } else {
          incorrect++;
        }
      }

      if (typed.length > target.length) {
        extra += typed.length - target.length;
      } else if (typed.length < target.length) {
        // Count missed characters on submitted words (or a partially-typed word at test end)
        if (w < state.currentWordIndex || (state.status === "finished" && typed.length > 0)) {
          missed += target.length - typed.length;
        }
      }

      // Award space credit for completed accurate words
      if (w < state.currentWordIndex && typed === target) {
        correctSpaces++;
      }
    }

    return { correct, incorrect, extra, missed, correctSpaces };
  }

  function computeMetrics(durationSeconds) {
    const minutes = Math.max(durationSeconds, 0.25) / 60;
    const chars = computeCharacterStats();

    const netCorrect = chars.correct + chars.correctSpaces;
    const rawTotal = chars.correct + chars.incorrect + chars.extra + chars.correctSpaces;

    const netWpm = Math.max(0, Math.round(netCorrect / 5 / minutes));
    const rawWpm = Math.max(netWpm, Math.round(rawTotal / 5 / minutes));

    const accuracy =
      state.totalKeystrokes > 0
        ? Math.max(0, Math.min(100, Math.round((state.correctKeystrokes / state.totalKeystrokes) * 100)))
        : 100;

    return {
      netWpm,
      rawWpm,
      accuracy,
      chars,
      durationSeconds
    };
  }

  function computeConsistency(samples) {
    if (!samples || samples.length < 2) return 100;
    const values = samples.map((s) => s.rawWpm);
    const mean = values.reduce((acc, v) => acc + v, 0) / values.length;
    if (mean <= 0) return 0;
    const variance = values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length;
    const stdDev = Math.sqrt(variance);
    const cv = stdDev / mean;
    // Map coefficient of variation smoothly to 0..100%
    return Math.max(0, Math.min(100, Math.round(100 - cv * 100)));
  }

  function updateLiveHud() {
    if (state.mode === "time") {
      dom.liveCounter.textContent = String(Math.max(0, Math.ceil(state.remainingSeconds)));
    } else {
      dom.liveCounter.textContent = `${state.currentWordIndex}/${state.words.length}`;
    }

    if (state.status === "running") {
      const elapsed = (performance.now() - state.startTime) / 1000;
      const metrics = computeMetrics(elapsed);
      dom.liveWpm.textContent = String(metrics.netWpm);
      dom.liveAcc.textContent = String(metrics.accuracy);
      dom.liveStats.classList.remove("opacity-0");
    } else {
      dom.liveWpm.textContent = "0";
      dom.liveAcc.textContent = "100";
      dom.liveStats.classList.add("opacity-0");
    }
  }

  // ---------------------------------------------------------------------------
  // Timer & Test Lifecycle
  // ---------------------------------------------------------------------------
  function startTestIfNeeded() {
    if (state.status !== "idle") return;

    state.status = "running";
    state.startTime = performance.now();
    state.elapsedSeconds = 0;
    state.remainingSeconds = state.mode === "time" ? state.modeValue : 0;
    state.secondSamples = [];
    state.errorsThisSecond = 0;

    // Slightly soften mode bar so focus stays on the words
    dom.modeBar.classList.add("opacity-60");
    dom.liveStats.classList.remove("opacity-0");

    let lastWholeSecond = 0;
    state.timerId = setInterval(() => {
      if (state.status !== "running") return;

      const elapsed = (performance.now() - state.startTime) / 1000;
      state.elapsedSeconds = elapsed;

      const wholeSecond = Math.floor(elapsed);
      if (wholeSecond > lastWholeSecond) {
        lastWholeSecond = wholeSecond;
        const m = computeMetrics(elapsed);
        state.secondSamples.push({
          second: wholeSecond,
          netWpm: m.netWpm,
          rawWpm: m.rawWpm,
          errors: state.errorsThisSecond
        });
        state.errorsThisSecond = 0;
      }

      if (state.mode === "time") {
        state.remainingSeconds = Math.max(0, state.modeValue - elapsed);
        updateLiveHud();
        if (elapsed >= state.modeValue) {
          finishTest();
        }
      } else {
        updateLiveHud();
      }
    }, 100);
  }

  function finishTest() {
    if (state.status === "finished") return;

    clearInterval(state.timerId);
    state.timerId = null;
    state.status = "finished";
    state.endTime = performance.now();
    const duration =
      state.mode === "time"
        ? state.modeValue
        : Math.max(0.25, (state.endTime - state.startTime) / 1000);

    // Ensure final sample point is always plotted
    const finalMetrics = computeMetrics(duration);
    const finalSec = Math.max(1, Math.round(duration));
    const lastSample = state.secondSamples[state.secondSamples.length - 1];
    if (!lastSample || lastSample.second < finalSec) {
      state.secondSamples.push({
        second: finalSec,
        netWpm: finalMetrics.netWpm,
        rawWpm: finalMetrics.rawWpm,
        errors: state.errorsThisSecond
      });
    }

    const consistency = computeConsistency(state.secondSamples);
    const isNewPb = savePersonalBest(finalMetrics.netWpm);

    state.lastResult = {
      ...finalMetrics,
      consistency,
      isNewPb,
      samples: [...state.secondSamples]
    };

    // Populate results screen
    dom.resultWpm.textContent = String(finalMetrics.netWpm);
    dom.resultAcc.textContent = `${finalMetrics.accuracy}%`;
    dom.resultRaw.textContent = String(finalMetrics.rawWpm);
    dom.resultChars.textContent =
      `${finalMetrics.chars.correct}/${finalMetrics.chars.incorrect}/${finalMetrics.chars.extra}/${finalMetrics.chars.missed}`;
    dom.resultConsistency.textContent = `${consistency}%`;
    dom.resultTime.textContent = `${duration >= 10 ? Math.round(duration) : duration.toFixed(1)}s`;

    const modLabels = [];
    if (state.punctuation) modLabels.push("punct");
    if (state.numbers) modLabels.push("num");
    dom.resultMode.textContent = `${state.mode} ${state.modeValue}${modLabels.length ? " · " + modLabels.join("+") : ""}`;
    dom.newPbBadge.classList.toggle("hidden", !isNewPb);

    // Transition view
    dom.modeBar.classList.remove("opacity-60");
    dom.testSection.classList.add("hidden");
    dom.resultsSection.classList.remove("hidden");
    dom.caret.classList.add("hidden-caret");
    dom.inputField.blur();

    playKeySound("finish");

    // Draw WPM chart after layout settles
    requestAnimationFrame(() => drawWpmChart(state.lastResult));
  }

  function resetTest(reusePreviousWords = false) {
    clearInterval(state.timerId);
    state.timerId = null;
    clearTimeout(state.caretIdleTimer);
    disarmTabShortcut();

    state.status = "idle";
    state.startTime = 0;
    state.endTime = 0;
    state.elapsedSeconds = 0;
    state.remainingSeconds = state.mode === "time" ? state.modeValue : 0;
    state.secondSamples = [];
    state.errorsThisSecond = 0;
    state.totalKeystrokes = 0;
    state.correctKeystrokes = 0;
    state.currentWordIndex = 0;
    state.sentenceStartNext = true;

    if (reusePreviousWords && state.previousWordList && state.previousWordList.length > 0) {
      state.words = [...state.previousWordList];
    } else {
      const initialCount = state.mode === "time" ? 75 : state.modeValue;
      state.words = generateWords(initialCount);
      state.previousWordList = [...state.words];
    }

    state.typedWords = new Array(state.words.length).fill("");

    dom.inputField.value = "";
    dom.modeBar.classList.remove("opacity-60");
    dom.resultsSection.classList.add("hidden");
    dom.testSection.classList.remove("hidden");

    renderWords(state.words);
    updateLiveHud();
    updatePbUI();

    dom.caret.classList.add("blinking");
    dom.inputField.focus();

    requestAnimationFrame(() => {
      updateScrollAndCaret();
    });
  }

  // ---------------------------------------------------------------------------
  // WPM Over Time Canvas Chart (Responsive, HiDPI, Theme-aware)
  // ---------------------------------------------------------------------------
  function drawWpmChart(result) {
    const canvas = dom.wpmChart;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const width = Math.max(260, rect.width);
    const height = Math.max(140, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const styles = window.getComputedStyle(document.documentElement);
    const accentColor = styles.getPropertyValue("--accent").trim() || "#e2b714";
    const mutedColor = styles.getPropertyValue("--text-muted").trim() || "#646669";
    const subColor = styles.getPropertyValue("--text-sub").trim() || "#9a9c9e";
    const errorColor = styles.getPropertyValue("--incorrect").trim() || "#ca4754";
    const borderColor = styles.getPropertyValue("--border").trim() || "#3d4043";

    const samples =
      result.samples && result.samples.length > 0
        ? result.samples
        : [{ second: 1, netWpm: result.netWpm, rawWpm: result.rawWpm, errors: 0 }];

    const padLeft = 36;
    const padRight = 14;
    const padTop = 14;
    const padBottom = 24;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const maxWpmRaw = Math.max(
      20,
      ...samples.map((s) => Math.max(s.netWpm, s.rawWpm))
    );
    const yMax = Math.ceil(maxWpmRaw / 20) * 20;
    const xCount = Math.max(1, samples.length - 1);

    const xAt = (idx) => (samples.length === 1 ? padLeft + plotW / 2 : padLeft + (idx / xCount) * plotW);
    const yAt = (val) => padTop + plotH - (Math.max(0, Math.min(yMax, val)) / yMax) * plotH;

    // Horizontal grid lines + y labels
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    const steps = 4;
    for (let i = 0; i <= steps; i++) {
      const value = Math.round((yMax / steps) * i);
      const y = yAt(value);

      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(width - padRight, y);
      ctx.stroke();

      ctx.fillStyle = mutedColor;
      ctx.fillText(String(value), padLeft - 8, y);
    }

    // X-axis labels
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    const labelStep = Math.max(1, Math.ceil(samples.length / 8));
    samples.forEach((s, idx) => {
      if (idx === 0 || idx === samples.length - 1 || idx % labelStep === 0) {
        ctx.fillStyle = mutedColor;
        ctx.fillText(`${s.second}s`, xAt(idx), height - padBottom + 7);
      }
    });

    // Helper for smooth curve path
    function strokeSmoothLine(points, color, dashed = false, fillArea = false) {
      if (points.length === 0) return;
      ctx.save();
      ctx.beginPath();
      if (dashed) ctx.setLineDash([4, 4]);
      ctx.strokeStyle = color;
      ctx.lineWidth = dashed ? 1.5 : 2.25;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";

      ctx.moveTo(points[0].x, points[0].y);
      if (points.length === 1) {
        ctx.lineTo(points[0].x + 0.5, points[0].y);
      } else {
        for (let i = 1; i < points.length; i++) {
          const prev = points[i - 1];
          const curr = points[i];
          const midX = (prev.x + curr.x) / 2;
          ctx.bezierCurveTo(midX, prev.y, midX, curr.y, curr.x, curr.y);
        }
      }
      ctx.stroke();

      if (fillArea && points.length > 1) {
        ctx.lineTo(points[points.length - 1].x, padTop + plotH);
        ctx.lineTo(points[0].x, padTop + plotH);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, padTop, 0, padTop + plotH);
        grad.addColorStop(0, accentColor + "33");
        grad.addColorStop(1, accentColor + "00");
        ctx.fillStyle = grad;
        ctx.fill();
      }
      ctx.restore();
    }

    const rawPoints = samples.map((s, idx) => ({ x: xAt(idx), y: yAt(s.rawWpm) }));
    const netPoints = samples.map((s, idx) => ({ x: xAt(idx), y: yAt(s.netWpm) }));

    strokeSmoothLine(rawPoints, subColor, true, false);
    strokeSmoothLine(netPoints, accentColor, false, true);

    // Plot error markers where mistakes happened
    samples.forEach((s, idx) => {
      if (s.errors > 0) {
        const px = xAt(idx);
        const py = yAt(s.netWpm);
        ctx.beginPath();
        ctx.fillStyle = errorColor;
        ctx.arc(px, py, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Word Submission & Navigation
  // ---------------------------------------------------------------------------
  function submitCurrentWord() {
    const typed = dom.inputField.value.trimEnd();
    if (typed.length === 0) return;

    startTestIfNeeded();
    state.typedWords[state.currentWordIndex] = typed;
    finalizeWordElement(state.currentWordIndex);

    // Count space keystroke accuracy
    const targetWord = state.words[state.currentWordIndex] || "";
    state.totalKeystrokes++;
    if (typed === targetWord) {
      state.correctKeystrokes++;
    } else {
      state.errorsThisSecond++;
    }

    playKeySound("space");

    // Finish if last word in Words mode
    if (state.mode === "words" && state.currentWordIndex >= state.words.length - 1) {
      finishTest();
      return;
    }

    state.currentWordIndex++;

    // Endless word stream in Time mode
    if (state.mode === "time" && state.words.length - state.currentWordIndex < 25) {
      appendMoreWords(35);
    }

    dom.inputField.value = "";
    updateLetterDetails("");
    updateLiveHud();
  }

  function stepBackToPreviousWord() {
    if (state.currentWordIndex === 0) return;
    const prevIdx = state.currentWordIndex - 1;
    // Allow backtracking only if the previous word had an error (classic Monkeytype behavior)
    if (isWordCorrect(prevIdx)) return;

    clearCurrentClassEverywhere();
    state.currentWordIndex = prevIdx;
    const prevTyped = state.typedWords[prevIdx] || "";
    dom.inputField.value = prevTyped;
    updateLetterDetails(prevTyped);
    updateLiveHud();
  }

  // ---------------------------------------------------------------------------
  // Mode Selector Rendering & Switching
  // ---------------------------------------------------------------------------
  function renderModeValues() {
    const values = MODE_OPTIONS[state.mode];
    dom.modeValuesContainer.innerHTML = "";
    values.forEach((val) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.value = String(val);
      btn.className = `mode-btn value-btn px-2 py-1 rounded-md${val === state.modeValue ? " active" : ""}`;
      btn.textContent = String(val);
      btn.addEventListener("click", () => {
        state.modeValue = val;
        renderModeValues();
        resetTest(false);
      });
      dom.modeValuesContainer.appendChild(btn);
    });
  }

  function setMode(newMode) {
    if (state.mode === newMode) return;
    state.mode = newMode;
    state.modeValue = newMode === "time" ? 30 : 25;
    dom.modeTimeBtn.classList.toggle("active", newMode === "time");
    dom.modeWordsBtn.classList.toggle("active", newMode === "words");
    renderModeValues();
    resetTest(false);
  }

  // ---------------------------------------------------------------------------
  // Quick-Restart Shortcut (Tab + Enter) Helpers
  // ---------------------------------------------------------------------------
  function armTabShortcut() {
    state.tabArmed = true;
    dom.resetBtn.classList.add("tab-armed");
    dom.resetBtn.focus();
    clearTimeout(state.tabArmedTimer);
    state.tabArmedTimer = setTimeout(() => {
      disarmTabShortcut();
    }, 2200);
  }

  function disarmTabShortcut() {
    state.tabArmed = false;
    clearTimeout(state.tabArmedTimer);
    dom.resetBtn.classList.remove("tab-armed");
  }

  // ---------------------------------------------------------------------------
  // Event Binding
  // ---------------------------------------------------------------------------
  function bindEvents() {
    // 1. Focus / Blur events on #input-field highlight or dim the typing viewport
    dom.inputField.addEventListener("focus", () => {
      dom.wordsViewport.classList.remove("blurred");
      if (state.status !== "finished") {
        dom.caret.classList.remove("hidden-caret");
        updateScrollAndCaret();
      }
    });

    dom.inputField.addEventListener("blur", () => {
      if (state.status !== "finished") {
        dom.wordsViewport.classList.add("blurred");
      }
    });

    // Clicking anywhere inside the typing area focuses #input-field
    dom.wordsViewport.addEventListener("click", () => {
      if (state.status !== "finished") {
        dom.inputField.focus();
      }
    });

    dom.focusOverlay.addEventListener("click", () => {
      if (state.status !== "finished") {
        dom.inputField.focus();
      }
    });

    // 2. input event: handles typing, multi-character paste, and Backspace cleanly
    dom.inputField.addEventListener("input", (event) => {
      if (state.status === "finished") {
        dom.inputField.value = "";
        return;
      }

      let rawValue = dom.inputField.value;

      // Mobile / IME keyboards may insert a trailing space via `input` instead of `keydown`
      if (rawValue.includes(" ")) {
        const parts = rawValue.split(" ");
        dom.inputField.value = parts[0];
        if (parts[0].length > 0) {
          updateLetterDetails(parts[0]);
          submitCurrentWord();
        } else {
          dom.inputField.value = "";
        }
        return;
      }

      const prevValue = state.typedWords[state.currentWordIndex] || "";
      const isDeletion = rawValue.length < prevValue.length || event.inputType?.startsWith("delete");

      if (rawValue.length > 0 && state.status === "idle") {
        startTestIfNeeded();
      }

      // Track keystroke accuracy on added characters
      if (!isDeletion && rawValue.length > prevValue.length) {
        const targetWord = state.words[state.currentWordIndex] || "";
        let hadMistake = false;
        for (let i = prevValue.length; i < rawValue.length; i++) {
          state.totalKeystrokes++;
          if (i < targetWord.length && rawValue[i] === targetWord[i]) {
            state.correctKeystrokes++;
          } else {
            hadMistake = true;
            state.errorsThisSecond++;
          }
        }
        playKeySound(hadMistake ? "error" : "click");
      } else if (isDeletion) {
        playKeySound("click");
      }

      updateLetterDetails(rawValue);
      pulseCaretActive();
      updateLiveHud();

      // In Words mode, auto-finish when the very last word is typed accurately
      if (
        state.mode === "words" &&
        state.currentWordIndex === state.words.length - 1 &&
        rawValue === state.words[state.currentWordIndex]
      ) {
        finishTest();
      }
    });

    // 3. keydown event: Space, Backspace backtrack, Caps Lock, Tab+Enter, Esc
    dom.inputField.addEventListener("keydown", (event) => {
      // Update Caps Lock warning badge
      if (typeof event.getModifierState === "function") {
        const capsOn = event.getModifierState("CapsLock");
        dom.capsWarning.classList.toggle("hidden", !capsOn);
        dom.capsWarning.classList.toggle("inline-flex", capsOn);
      }

      if (state.status === "finished") return;

      if (event.key === " ") {
        event.preventDefault();
        submitCurrentWord();
        pulseCaretActive();
        return;
      }

      if (event.key === "Backspace" && dom.inputField.value.length === 0) {
        event.preventDefault();
        stepBackToPreviousWord();
        pulseCaretActive();
        return;
      }

      // Prevent arrow keys from moving cursor inside hidden input out of sync
      if (
        event.key === "ArrowLeft" ||
        event.key === "ArrowRight" ||
        event.key === "ArrowUp" ||
        event.key === "ArrowDown"
      ) {
        event.preventDefault();
      }
    });

    // Global shortcuts (Esc, Tab + Enter, auto-focus on printable key)
    document.addEventListener("keydown", (event) => {
      // Escape closes theme menu if open, otherwise performs quick restart
      if (event.key === "Escape") {
        if (!dom.themeMenu.classList.contains("hidden")) {
          toggleThemeMenu(false);
          return;
        }
        event.preventDefault();
        resetTest(false);
        return;
      }

      // Tab arms the restart button (Monkeytype classic shortcut)
      if (event.key === "Tab" && !event.shiftKey) {
        if (dom.themeMenu.classList.contains("hidden")) {
          event.preventDefault();
          armTabShortcut();
          return;
        }
      }

      // Enter while Tab is armed triggers instant restart
      if (event.key === "Enter" && state.tabArmed) {
        event.preventDefault();
        resetTest(false);
        return;
      }

      if (state.tabArmed && event.key !== "Tab") {
        disarmTabShortcut();
      }

      // Refocus input automatically if user starts typing while blurred during idle/running test
      if (
        state.status !== "finished" &&
        document.activeElement !== dom.inputField &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        event.key.length === 1 &&
        dom.themeMenu.classList.contains("hidden")
      ) {
        dom.inputField.focus();
      }

      if (typeof event.getModifierState === "function") {
        const capsOn = event.getModifierState("CapsLock");
        dom.capsWarning.classList.toggle("hidden", !capsOn);
        dom.capsWarning.classList.toggle("inline-flex", capsOn);
      }
    });

    // 4. click events: Reset, Mode buttons, Modifiers, Sound, Theme
    dom.resetBtn.addEventListener("click", () => resetTest(false));
    dom.brandBtn.addEventListener("click", () => resetTest(false));
    dom.nextTestBtn.addEventListener("click", () => resetTest(false));
    dom.repeatTestBtn.addEventListener("click", () => resetTest(true));

    dom.modeTimeBtn.addEventListener("click", () => setMode("time"));
    dom.modeWordsBtn.addEventListener("click", () => setMode("words"));

    dom.modPunctuation.addEventListener("click", () => {
      state.punctuation = !state.punctuation;
      dom.modPunctuation.classList.toggle("active", state.punctuation);
      dom.modPunctuation.setAttribute("aria-pressed", String(state.punctuation));
      resetTest(false);
    });

    dom.modNumbers.addEventListener("click", () => {
      state.numbers = !state.numbers;
      dom.modNumbers.classList.toggle("active", state.numbers);
      dom.modNumbers.setAttribute("aria-pressed", String(state.numbers));
      resetTest(false);
    });

    dom.soundToggleBtn.addEventListener("click", () => {
      state.soundEnabled = !state.soundEnabled;
      updateSoundUI();
      try {
        localStorage.setItem(STORAGE_KEYS.sound, String(state.soundEnabled));
      } catch {
        // Ignore
      }
      if (state.soundEnabled) playKeySound("click");
      if (state.status !== "finished") dom.inputField.focus();
    });

    dom.themeToggleBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      toggleThemeMenu();
    });

    dom.themeOptions.forEach((btn) => {
      btn.addEventListener("click", () => {
        applyTheme(btn.dataset.themeChoice, true);
        toggleThemeMenu(false);
        if (state.status !== "finished") dom.inputField.focus();
      });
    });

    // Close theme menu on outside click
    document.addEventListener("click", (event) => {
      if (
        !dom.themeMenu.classList.contains("hidden") &&
        !dom.themeMenu.contains(event.target) &&
        !dom.themeToggleBtn.contains(event.target)
      ) {
        toggleThemeMenu(false);
      }
    });

    // Keep caret and chart aligned on resize & font load
    window.addEventListener("resize", () => {
      if (state.status !== "finished") {
        updateScrollAndCaret();
      } else if (state.lastResult) {
        drawWpmChart(state.lastResult);
      }
    });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (state.status !== "finished") {
          updateScrollAndCaret();
        }
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 5. DOMContentLoaded Initialization
  // ---------------------------------------------------------------------------
  document.addEventListener("DOMContentLoaded", () => {
    loadPreferences();
    renderModeValues();
    bindEvents();
    resetTest(false);
  });
})();
