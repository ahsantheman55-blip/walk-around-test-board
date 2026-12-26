/*
 * spatial-haptics.js
 * Ultimate Pretty Chess: Walk Around the Test Board (version 1 web prototype)
 *
 * Three engines:
 *   1. Two-axis binaural HRTF spatial audio (Web Audio PannerNode, HRTF), with
 *      distance and brightness roll-off and a subtle stereo room reflection.
 *   2. Analyst vantage geometry: maps any square into observer-relative
 *      left/right (x) and near/far (forward) coordinates for eight vantage
 *      points around the board.
 *   3. Synchronous haptic engine (navigator.vibrate) with a graceful no-op and
 *      status reporting where vibration is not available.
 * Plus the Temporary Swirl Simulator stage definitions.
 */

(function (root) {
  "use strict";

  var FILES = "abcdefgh";
  var SQRT1_2 = Math.SQRT1_2;

  /* ---------------------------------------------------------------------
   * Vantage points. "facing" is the direction the analyst looks, in board
   * coordinates where +x points to the kingside (file h) and +y points to
   * Black's side (rank 8). The analyst's right hand is (facing.y, -facing.x).
   * ------------------------------------------------------------------- */
  var VANTAGES = [
    { id: "white-camp", name: "White's Camp (South)", short: "White's Camp", facing: [0, 1], sector: "whiteCamp" },
    { id: "white-queenside", name: "White Queenside Corner (South West)", short: "White Queenside Corner", facing: [SQRT1_2, SQRT1_2], sector: "whiteQueenside" },
    { id: "queenside", name: "Queenside (West)", short: "Queenside", facing: [1, 0], sector: "queenside" },
    { id: "black-queenside", name: "Black Queenside Corner (North West)", short: "Black Queenside Corner", facing: [SQRT1_2, -SQRT1_2], sector: "blackQueenside" },
    { id: "black-camp", name: "Black's Camp (North)", short: "Black's Camp", facing: [0, -1], sector: "blackCamp" },
    { id: "black-kingside", name: "Black Kingside Corner (North East)", short: "Black Kingside Corner", facing: [-SQRT1_2, -SQRT1_2], sector: "blackKingside" },
    { id: "kingside", name: "Kingside (East)", short: "Kingside", facing: [-1, 0], sector: "kingside" },
    { id: "white-kingside", name: "White Kingside Corner (South East)", short: "White Kingside Corner", facing: [-SQRT1_2, SQRT1_2], sector: "whiteKingside" }
  ];
  /* The list above runs clockwise as seen from above
   * (South, South West, West, North West, North, ...). */

  var SECTOR_NAMES = {
    whiteCamp: "White's camp, ranks 1 to 4",
    blackCamp: "Black's camp, ranks 5 to 8",
    kingside: "Kingside, files e to h",
    queenside: "Queenside, files a to d",
    whiteKingside: "White kingside quadrant, files e to h and ranks 1 to 4",
    whiteQueenside: "White queenside quadrant, files a to d and ranks 1 to 4",
    blackKingside: "Black kingside quadrant, files e to h and ranks 5 to 8",
    blackQueenside: "Black queenside quadrant, files a to d and ranks 5 to 8",
    centre: "Centre, files c to f and ranks 3 to 6"
  };

  function vantageById(id) {
    for (var i = 0; i < VANTAGES.length; i++) if (VANTAGES[i].id === id) return VANTAGES[i];
    return VANTAGES[0];
  }

  function vantageIndex(id) {
    for (var i = 0; i < VANTAGES.length; i++) if (VANTAGES[i].id === id) return i;
    return 0;
  }

  function stepVantage(id, clockwise) {
    var i = vantageIndex(id);
    var n = VANTAGES.length;
    var j = clockwise ? (i + 1) % n : (i - 1 + n) % n;
    return VANTAGES[j].id;
  }

  function oppositeVantage(id) {
    var i = vantageIndex(id);
    return VANTAGES[(i + 4) % VANTAGES.length].id;
  }

  function inSector(sector, file, rank) {
    switch (sector) {
      case "whiteCamp": return rank <= 3;
      case "blackCamp": return rank >= 4;
      case "kingside": return file >= 4;
      case "queenside": return file <= 3;
      case "whiteKingside": return file >= 4 && rank <= 3;
      case "whiteQueenside": return file <= 3 && rank <= 3;
      case "blackKingside": return file >= 4 && rank >= 4;
      case "blackQueenside": return file <= 3 && rank >= 4;
      case "centre": return file >= 2 && file <= 5 && rank >= 2 && rank <= 5;
      default: return true;
    }
  }

  /* Observer-relative coordinates for a square.
   * x: negative is to the analyst's left, positive to the right, about -1..1.
   * forward: negative is behind or near the analyst, positive is far ahead. */
  function observerCoords(file, rank, vantageId) {
    var v = vantageById(vantageId);
    var bx = (file - 3.5) / 3.5;
    var by = (rank - 3.5) / 3.5;
    var fx = v.facing[0], fy = v.facing[1];
    var rx = fy, ry = -fx;
    return { x: bx * rx + by * ry, forward: bx * fx + by * fy };
  }

  function directionWords(x, forward) {
    var side;
    if (x < -0.55) side = "far left";
    else if (x < -0.15) side = "left";
    else if (x <= 0.15) side = "centre";
    else if (x <= 0.55) side = "right";
    else side = "far right";
    var depth;
    if (forward < -0.55) depth = "near";
    else if (forward < -0.15) depth = "front";
    else if (forward <= 0.15) depth = "middle";
    else if (forward <= 0.55) depth = "far";
    else depth = "far side";
    if (side === "centre" && depth === "middle") return "dead centre";
    if (side === "centre") return depth + ", centre";
    return depth + " " + side;
  }

  /* Order squares for a sweep: near row first, left to right within each row,
   * all from the analyst's point of view. */
  function sweepOrder(squares, vantageId) {
    return squares.slice().sort(function (a, b) {
      var ca = observerCoords(a.file, a.rank, vantageId);
      var cb = observerCoords(b.file, b.rank, vantageId);
      var da = Math.round(ca.forward * 20);
      var db = Math.round(cb.forward * 20);
      if (da !== db) return da - db;
      return ca.x - cb.x;
    });
  }

  /* ---------------------------------------------------------------------
   * Settings defaults
   * ------------------------------------------------------------------- */
  var DEFAULTS = {
    stereoWidth: 70,
    depthRollOff: 55,
    roomWarmth: 25,
    masterVolume: 70,
    hapticScale: 80,
    sweepSpeed: 50,
    speechRate: 100,
    voiceURI: ""
  };

  /* ---------------------------------------------------------------------
   * Spatial audio engine
   * ------------------------------------------------------------------- */
  function SpatialAudio(getSettings) {
    this.getSettings = getSettings;
    this.ctx = null;
    this.master = null;
    this.wet = null;
    this.lastError = null;
  }

  SpatialAudio.prototype.isSupported = function () {
    return typeof root.AudioContext !== "undefined" || typeof root.webkitAudioContext !== "undefined";
  };

  SpatialAudio.prototype.start = function () {
    if (!this.isSupported()) {
      this.lastError = "Web Audio is not supported in this browser.";
      return Promise.resolve(false);
    }
    if (!this.ctx) {
      var Ctx = root.AudioContext || root.webkitAudioContext;
      try {
        this.ctx = new Ctx();
      } catch (e) {
        this.lastError = "Could not create the audio engine: " + e.message;
        return Promise.resolve(false);
      }
      var ctx = this.ctx;
      this.master = ctx.createGain();
      this.master.connect(ctx.destination);

      /* Subtle stereo room reflection: a short feedback delay with gently
       * different delay times left and right, low-passed so it stays warm. */
      this.wet = ctx.createGain();
      var delayL = ctx.createDelay(0.5);
      var delayR = ctx.createDelay(0.5);
      delayL.delayTime.value = 0.071;
      delayR.delayTime.value = 0.097;
      var fbL = ctx.createGain();
      var fbR = ctx.createGain();
      fbL.gain.value = 0.28;
      fbR.gain.value = 0.24;
      var damp = ctx.createBiquadFilter();
      damp.type = "lowpass";
      damp.frequency.value = 2400;
      var merger = ctx.createChannelMerger(2);
      this.wet.connect(damp);
      damp.connect(delayL);
      damp.connect(delayR);
      delayL.connect(fbL);
      fbL.connect(delayR);
      delayR.connect(fbR);
      fbR.connect(delayL);
      delayL.connect(merger, 0, 0);
      delayR.connect(merger, 0, 1);
      merger.connect(this.master);

      if (ctx.listener) {
        try {
          if (ctx.listener.positionX) {
            ctx.listener.positionX.value = 0;
            ctx.listener.positionY.value = 0;
            ctx.listener.positionZ.value = 0;
            ctx.listener.forwardZ.value = -1;
            ctx.listener.upY.value = 1;
          } else if (ctx.listener.setPosition) {
            ctx.listener.setPosition(0, 0, 0);
            ctx.listener.setOrientation(0, 0, -1, 0, 1, 0);
          }
        } catch (e2) { /* older implementations keep defaults */ }
      }
    }
    this.applySettings();
    if (this.ctx.state === "suspended" && this.ctx.resume) {
      return this.ctx.resume().then(function () { return true; }, function () { return false; });
    }
    return Promise.resolve(true);
  };

  SpatialAudio.prototype.state = function () {
    return this.ctx ? this.ctx.state : "not started";
  };

  SpatialAudio.prototype.applySettings = function () {
    if (!this.ctx) return;
    var s = this.getSettings();
    var vol = Math.max(0, Math.min(100, s.masterVolume)) / 100;
    this.master.gain.setTargetAtTime(vol * vol, this.ctx.currentTime, 0.02);
    var warmth = Math.max(0, Math.min(100, s.roomWarmth)) / 100;
    this.wet.gain.setTargetAtTime(warmth * 0.6, this.ctx.currentTime, 0.02);
  };

  /* Place a source at observer-relative coordinates. Returns the input node. */
  SpatialAudio.prototype.place = function (x, forward, when) {
    var ctx = this.ctx;
    var s = this.getSettings();
    var width = Math.max(0, Math.min(100, s.stereoWidth)) / 100;
    var depth = Math.max(0, Math.min(100, s.depthRollOff)) / 100;

    var panner = ctx.createPanner();
    panner.panningModel = "HRTF";
    panner.distanceModel = "inverse";
    panner.refDistance = 1;
    panner.maxDistance = 20;
    panner.rolloffFactor = 0.6 * depth + 0.1;

    if (!Number.isFinite(x)) x = 0;
    if (!Number.isFinite(forward)) forward = 0;
    var px = x * (0.4 + 1.6 * width);
    var dist = 1.3 + (forward + 1) * 0.5 * (0.6 + 2.2 * depth);
    var t = when || ctx.currentTime;
    if (panner.positionX) {
      panner.positionX.setValueAtTime(px, t);
      panner.positionY.setValueAtTime(0, t);
      panner.positionZ.setValueAtTime(-dist, t);
    } else if (panner.setPosition) {
      panner.setPosition(px, 0, -dist);
    }

    /* Brightness roll-off: far squares lose their high frequencies. */
    var filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    var farness = (forward + 1) / 2;
    var cutoff = 9000 - farness * depth * 7000;
    filter.frequency.setValueAtTime(Math.max(700, cutoff), t);
    filter.Q.value = 0.7;

    filter.connect(panner);
    panner.connect(this.master);
    panner.connect(this.wet);
    return filter;
  };

  /* Play a short tone at a square. opts: freq, duration, type, gain, glide */
  SpatialAudio.prototype.toneAt = function (x, forward, opts, delay) {
    if (!this.ctx) return 0;
    opts = opts || {};
    var ctx = this.ctx;
    var t = ctx.currentTime + (delay || 0);
    var dur = opts.duration || 0.12;
    var input = this.place(x, forward, t);
    var osc = ctx.createOscillator();
    osc.type = opts.type || "sine";
    osc.frequency.setValueAtTime(opts.freq || 440, t);
    if (opts.glide) osc.frequency.exponentialRampToValueAtTime(opts.glide, t + dur);
    var g = ctx.createGain();
    var peak = opts.gain == null ? 0.35 : opts.gain;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(input);
    osc.start(t);
    osc.stop(t + dur + 0.05);
    return dur;
  };

  /* A soft noise tap, used for landings. */
  SpatialAudio.prototype.tapAt = function (x, forward, opts, delay) {
    if (!this.ctx) return;
    opts = opts || {};
    var ctx = this.ctx;
    var t = ctx.currentTime + (delay || 0);
    var dur = opts.duration || 0.05;
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource();
    src.buffer = buf;
    var bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = opts.freq || 1200;
    bp.Q.value = 1.2;
    var g = ctx.createGain();
    g.gain.value = opts.gain == null ? 0.5 : opts.gain;
    var input = this.place(x, forward, t);
    src.connect(bp);
    bp.connect(g);
    g.connect(input);
    src.start(t);
  };

  /* ---------------------------------------------------------------------
   * Piece voices: each piece type has its own pitch and timbre so the ear
   * can tell which piece is on a square.
   * ------------------------------------------------------------------- */
  var PIECE_VOICE = {
    pawn: { freq: 330, type: "triangle" },
    knight: { freq: 392, type: "square" },
    bishop: { freq: 494, type: "sine" },
    rook: { freq: 262, type: "sawtooth" },
    queen: { freq: 587, type: "triangle" },
    king: { freq: 196, type: "sine" }
  };

  /* ---------------------------------------------------------------------
   * Haptic engine
   * ------------------------------------------------------------------- */
  var HAPTICS = {
    flow: { pattern: [18], label: "Flow haptic: clean landing bump" },
    departPawn: { pattern: [10], label: "Departure: pawn, one tiny tick" },
    departKnight: { pattern: [10, 30, 10], label: "Departure: knight, two quick ticks like a hop" },
    departBishop: { pattern: [26], label: "Departure: bishop, one smooth glide" },
    departRook: { pattern: [14, 40, 14], label: "Departure: rook, two firm ticks" },
    departQueen: { pattern: [12, 25, 12, 25, 12], label: "Departure: queen, three ticks" },
    departKing: { pattern: [40], label: "Departure: king, one slow heavy pulse" },
    capture: { pattern: [22, 30, 45], label: "Capture: one lands and one leaves" },
    confirmatory: { pattern: [12, 60, 24], label: "Confirmatory observer haptic: pause and confirm" },
    opportunity: { pattern: [16, 40, 30], label: "Opportunity haptic" },
    question: { pattern: [8, 50, 12, 45, 18, 40, 30], label: "Soft rising question-mark haptic" },
    accurate: { pattern: [30, 30, 30], label: "Accurate evaluation cue" },
    blockade: { pattern: [70, 40, 70, 40, 70], label: "Blockade hum" },
    bracket: { pattern: [35, 60, 35], label: "Closing bracket cue" },
    reorient: { pattern: [15, 35, 15, 35, 40], label: "Reorientation cue" },
    swirl1: { pattern: [6], label: "Swirl stage 1: faint whisper" },
    swirl2: { pattern: [14], label: "Swirl stage 2: muted confirmation" },
    swirl3: { pattern: [28, 30, 28], label: "Swirl stage 3: bold commit nudge" },
    swirl4: { pattern: [45, 50, 45, 50, 45], label: "Swirl stage 4: breakthrough burst, bang bang bang" }
  };

  function HapticEngine(getSettings) {
    this.getSettings = getSettings;
    this.supported = typeof root.navigator !== "undefined" && typeof root.navigator.vibrate === "function";
    this.lastCue = null;
    this.count = 0;
    this.log = [];
  }

  HapticEngine.prototype.statusText = function () {
    if (this.supported) return "Vibration is available in this browser. Haptic cues will play on the phone.";
    return "Vibration is not available in this browser, which is normal on desktop. Haptic cues are shown here and spoken instead, and will vibrate on Android.";
  };

  HapticEngine.prototype.play = function (name) {
    var cue = HAPTICS[name];
    if (!cue) return null;
    var scale = Math.max(0, Math.min(100, this.getSettings().hapticScale)) / 100;
    var pattern = cue.pattern.map(function (v, i) {
      if (i % 2 === 1) return v;
      return Math.max(1, Math.round(v * (0.3 + 0.7 * scale)));
    });
    var fired = false;
    /* Chrome logs an error if vibrate is called before the user has tapped the
     * page, so wait for a user gesture first. */
    var gesture = true;
    try {
      if (root.navigator && root.navigator.userActivation && root.navigator.userActivation.hasBeenActive === false) gesture = false;
    } catch (e0) { gesture = true; }
    if (this.supported && scale > 0 && gesture) {
      try { fired = root.navigator.vibrate(pattern) === true; } catch (e) { fired = false; }
    }
    this.lastCue = { name: name, label: cue.label, pattern: pattern, vibrated: fired, at: Date.now() };
    this.count++;
    this.log.push(name);
    if (this.log.length > 200) this.log.shift();
    return this.lastCue;
  };

  HapticEngine.prototype.departureName = function (piece) {
    var key = "depart" + piece.charAt(0).toUpperCase() + piece.slice(1);
    return HAPTICS[key] ? key : "departPawn";
  };

  /* ---------------------------------------------------------------------
   * Temporary Swirl Simulator stages
   * ------------------------------------------------------------------- */
  var SWIRL_STAGES = [
    { stage: 1, name: "Stage 1: faint whisper, a hint of an idea", gain: 0.08, swirl: 0.25, haptic: "swirl1", repeats: 1 },
    { stage: 2, name: "Stage 2: muted, steadying confirmation hint", gain: 0.18, swirl: 0.45, haptic: "swirl2", repeats: 1 },
    { stage: 3, name: "Stage 3: bold commit nudge", gain: 0.32, swirl: 0.7, haptic: "swirl3", repeats: 1 },
    { stage: 4, name: "Stage 4: decisive breakthrough burst, bang, bang, bang", gain: 0.5, swirl: 1.0, haptic: "swirl4", repeats: 3 }
  ];

  var api = {
    FILES: FILES,
    VANTAGES: VANTAGES,
    SECTOR_NAMES: SECTOR_NAMES,
    DEFAULTS: DEFAULTS,
    HAPTICS: HAPTICS,
    PIECE_VOICE: PIECE_VOICE,
    SWIRL_STAGES: SWIRL_STAGES,
    vantageById: vantageById,
    vantageIndex: vantageIndex,
    stepVantage: stepVantage,
    oppositeVantage: oppositeVantage,
    inSector: inSector,
    observerCoords: observerCoords,
    directionWords: directionWords,
    sweepOrder: sweepOrder,
    SpatialAudio: SpatialAudio,
    HapticEngine: HapticEngine
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.WalkBoardEngine = api;
})(typeof window !== "undefined" ? window : globalThis);
