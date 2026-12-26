/*
 * app.js
 * Ultimate Pretty Chess: Walk Around the Test Board (version 1 web prototype)
 * Wires the controls, board, keyboard, pointer drag, speech, settings and status.
 */

(function () {
  "use strict";

  var P = window.WalkBoardPositions;
  var E = window.WalkBoardEngine;
  var FILES = "abcdefgh";
  var STORE_KEY = "walkAroundTestBoard.settings.v1";
  var STATE_KEY = "walkAroundTestBoard.state.v1";

  var LETTER = { pawn: "P", knight: "N", bishop: "B", rook: "R", queen: "Q", king: "K" };

  var state = {
    positionId: P.POSITIONS[0].id,
    mode: "pretty",
    vantage: "white-camp",
    view: "part",
    sectorFocus: "follow",
    selected: null,
    cursor: { file: 4, rank: 0 }
  };

  var settings = loadSettings();
  loadState();

  var audio = new E.SpatialAudio(function () { return settings; });
  var haptics = new E.HapticEngine(function () { return settings; });
  var timers = [];
  var playToken = 0;

  /* ---------------- helpers ---------------- */

  function $(id) { return document.getElementById(id); }

  function position() {
    for (var i = 0; i < P.POSITIONS.length; i++) if (P.POSITIONS[i].id === state.positionId) return P.POSITIONS[i];
    return P.POSITIONS[0];
  }

  function sqName(file, rank) { return FILES.charAt(file) + String(rank + 1); }

  function announce(text) {
    $("status").textContent = text;
  }

  function clearTimers() {
    timers.forEach(function (t) { clearTimeout(t); });
    timers = [];
    playToken++;
    var playing = document.querySelectorAll(".square.playing");
    for (var i = 0; i < playing.length; i++) playing[i].classList.remove("playing");
  }

  function later(fn, ms) {
    var token = playToken;
    timers.push(setTimeout(function () { if (token === playToken) fn(); }, ms));
  }

  function stepMs() {
    var s = Math.max(0, Math.min(100, settings.sweepSpeed));
    return Math.round(900 - s * 7.5);
  }

  /* ---------------- settings persistence ---------------- */

  function loadSettings() {
    var s = {};
    Object.keys(E.DEFAULTS).forEach(function (k) { s[k] = E.DEFAULTS[k]; });
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        var saved = JSON.parse(raw);
        Object.keys(E.DEFAULTS).forEach(function (k) {
          if (saved[k] !== undefined && typeof saved[k] === typeof E.DEFAULTS[k]) s[k] = saved[k];
        });
      }
    } catch (e) { /* storage unavailable */ }
    return s;
  }

  function saveSettings() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(settings)); } catch (e) { /* ignore */ }
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STATE_KEY);
      if (!raw) return;
      var s = JSON.parse(raw);
      if (s.positionId && P.POSITIONS.some(function (p) { return p.id === s.positionId; })) state.positionId = s.positionId;
      if (s.mode === "pretty" || s.mode === "ultimate") state.mode = s.mode;
      if (s.vantage && E.VANTAGES.some(function (v) { return v.id === s.vantage; })) state.vantage = s.vantage;
      if (s.view === "part" || s.view === "whole") state.view = s.view;
      if (typeof s.sectorFocus === "string") state.sectorFocus = s.sectorFocus;
    } catch (e) { /* ignore */ }
  }

  function saveState() {
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify({
        positionId: state.positionId, mode: state.mode, vantage: state.vantage, view: state.view, sectorFocus: state.sectorFocus
      }));
    } catch (e) { /* ignore */ }
  }

  var SLIDERS = ["stereoWidth", "depthRollOff", "roomWarmth", "masterVolume", "hapticScale", "sweepSpeed", "speechRate"];

  function renderSettings() {
    SLIDERS.forEach(function (k) {
      $(k).value = String(settings[k]);
      $(k + "-out").textContent = String(settings[k]);
    });
    $("voice").value = settings.voiceURI || "";
  }

  /* ---------------- speech ---------------- */

  var voices = [];

  function refreshVoices() {
    if (!("speechSynthesis" in window)) return;
    voices = window.speechSynthesis.getVoices() || [];
    var sel = $("voice");
    var current = settings.voiceURI || "";
    while (sel.options.length > 1) sel.remove(1);
    voices.forEach(function (v) {
      var o = document.createElement("option");
      o.value = v.voiceURI;
      o.textContent = v.name + " (" + v.lang + ")";
      sel.appendChild(o);
    });
    sel.value = current;
    if (sel.selectedIndex < 0) sel.value = "";
  }

  function chosenVoice() {
    if (!voices.length) return null;
    if (settings.voiceURI) {
      for (var i = 0; i < voices.length; i++) if (voices[i].voiceURI === settings.voiceURI) return voices[i];
    }
    var gb = voices.filter(function (v) { return /^en[-_]GB/i.test(v.lang); });
    if (gb.length) return gb[0];
    var en = voices.filter(function (v) { return /^en/i.test(v.lang); });
    return en.length ? en[0] : null;
  }

  function speak(text) {
    if (!("speechSynthesis" in window) || !text) return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      var v = chosenVoice();
      if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = "en-GB"; }
      u.rate = Math.max(0.5, Math.min(2, settings.speechRate / 100));
      window.speechSynthesis.speak(u);
    } catch (e) { /* speech unavailable */ }
  }

  /* ---------------- audio helpers ---------------- */

  function ensureAudio() {
    return audio.start().then(function (ok) {
      updateAudioState();
      return ok;
    });
  }

  function updateAudioState() {
    var st = audio.state();
    $("audio-state").textContent = st === "running" ? "Sound is on (audio engine running)." : "Sound is off (" + st + "). Press Start Sound.";
  }

  function coordsOf(sq) {
    var c = P.squareCoords(sq);
    return E.observerCoords(c.file, c.rank, state.vantage);
  }

  function toneSquare(sq, opts, delay) {
    var c = coordsOf(sq);
    audio.toneAt(c.x, c.forward, opts, delay);
  }

  function pieceVoice(pc) {
    var v = pc ? E.PIECE_VOICE[pc.piece] : { freq: 520, type: "sine" };
    return { freq: v.freq * (pc && pc.colour === "black" ? 0.5 : 1), type: v.type };
  }

  function haptic(name) {
    var cue = haptics.play(name);
    if (cue) {
      $("last-haptic").textContent = "Last haptic cue: " + cue.label + ". Pattern " + cue.pattern.join(", ") + " milliseconds. " + (cue.vibrated ? "Vibrated." : "Not vibrated on this device.");
    }
    return cue;
  }

  /* ---------------- board model ---------------- */

  function currentSector() {
    if (state.sectorFocus && state.sectorFocus !== "follow") return state.sectorFocus;
    return E.vantageById(state.vantage).sector;
  }

  function isActive(file, rank) {
    if (state.view === "whole") return true;
    return E.inSector(currentSector(), file, rank);
  }

  function activeSquares() {
    var list = [];
    for (var rank = 0; rank < 8; rank++) {
      for (var file = 0; file < 8; file++) {
        if (isActive(file, rank)) list.push({ file: file, rank: rank, sq: sqName(file, rank) });
      }
    }
    return list;
  }

  /* Corner vantages look diagonally, so their squares fall on 15 diagonal
   * lines rather than 8 rows. The drawn grid then uses the nearest square-on
   * orientation (the neighbouring camp), while the sound and the spoken
   * directions keep the exact diagonal perspective. */
  function displayVantage() {
    var v = state.vantage;
    if (v === "white-queenside" || v === "white-kingside") return "white-camp";
    if (v === "black-queenside" || v === "black-kingside") return "black-camp";
    return v;
  }

  function observerVector() {
    /* Screen layout: rows from far to near, columns from left to right, as the analyst sees them. */
    var cells = [];
    for (var rank = 0; rank < 8; rank++) for (var file = 0; file < 8; file++) cells.push({ file: file, rank: rank });
    var withC = cells.map(function (c) {
      var o = E.observerCoords(c.file, c.rank, displayVantage());
      return { file: c.file, rank: c.rank, x: o.x, f: o.forward };
    });
    var rows = [];
    withC.forEach(function (c) {
      var key = Math.round(c.f * 10);
      var row = rows.filter(function (r) { return r.key === key; })[0];
      if (!row) { row = { key: key, cells: [] }; rows.push(row); }
      row.cells.push(c);
    });
    rows.sort(function (a, b) { return b.key - a.key; });
    rows.forEach(function (r) { r.cells.sort(function (a, b) { return a.x - b.x; }); });
    return rows;
  }

  function strategicRole(sq) {
    var p = position();
    var roles = [];
    if (p.keySquares && p.keySquares[sq]) roles.push(p.keySquares[sq]);
    var c = P.squareCoords(sq);
    if ((c.file === 3 || c.file === 4) && (c.rank === 3 || c.rank === 4)) roles.push("central square");
    if (c.file === 0 || c.file === 7 || c.rank === 0 || c.rank === 7) roles.push("edge of the board");
    return roles.join(", ");
  }

  function squareLabel(file, rank) {
    var sq = sqName(file, rank);
    var pc = position().board[sq];
    var o = E.observerCoords(file, rank, state.vantage);
    var parts = [sq];
    parts.push(pc ? pc.colour + " " + pc.piece : "empty");
    parts.push(E.directionWords(o.x, o.forward) + " from " + E.vantageById(state.vantage).short);
    var role = strategicRole(sq);
    if (role) parts.push(role);
    if (!isActive(file, rank)) parts.push("outside the current sector");
    return parts.join(", ");
  }

  var squareEls = {};

  function renderBoard() {
    var board = $("board");
    board.innerHTML = "";
    squareEls = {};
    var rows = observerVector();
    var pos = position();
    rows.forEach(function (row, ri) {
      var rowEl = document.createElement("div");
      rowEl.setAttribute("role", "row");
      rowEl.className = "board-row";
      rowEl.setAttribute("aria-rowindex", String(ri + 1));
      row.cells.forEach(function (c, ci) {
        var cell = document.createElement("div");
        cell.setAttribute("role", "gridcell");
        cell.setAttribute("aria-colindex", String(ci + 1));
        cell.style.display = "contents";
        var sq = sqName(c.file, c.rank);
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "square " + ((c.file + c.rank) % 2 === 1 ? "light" : "dark");
        btn.dataset.square = sq;
        btn.dataset.file = String(c.file);
        btn.dataset.rank = String(c.rank);
        var pc = pos.board[sq];
        if (pc) {
          btn.classList.add(pc.colour === "white" ? "white-piece" : "black-piece");
          var g = document.createElement("span");
          g.className = "glyph";
          g.setAttribute("aria-hidden", "true");
          g.textContent = pc.colour === "white" ? LETTER[pc.piece] : LETTER[pc.piece].toLowerCase();
          btn.appendChild(g);
        }
        var co = document.createElement("span");
        co.className = "coord";
        co.setAttribute("aria-hidden", "true");
        co.textContent = sq;
        btn.appendChild(co);
        if (pos.keySquares && pos.keySquares[sq]) btn.classList.add("key-square");
        cell.appendChild(btn);
        rowEl.appendChild(cell);
        squareEls[sq] = btn;
      });
      board.appendChild(rowEl);
    });
    updateSquareStates();
    renderEdgeLabels(rows);
    var cur = sqName(state.cursor.file, state.cursor.rank);
    setRoving(cur);
  }

  function renderEdgeLabels(rows) {
    var top = $("board-labels-top");
    var bottom = $("board-labels-bottom");
    top.innerHTML = "";
    bottom.innerHTML = "";
    var far = rows[0].cells;
    var near = rows[rows.length - 1].cells;
    far.forEach(function (c) {
      var s = document.createElement("span");
      s.textContent = sqName(c.file, c.rank);
      top.appendChild(s);
    });
    near.forEach(function (c) {
      var s = document.createElement("span");
      s.textContent = sqName(c.file, c.rank);
      bottom.appendChild(s);
    });
    $("orientation-note").textContent = "Board drawn as seen from " + E.vantageById(state.vantage).short + ". The far side is at the top and your left is on the left. Near side, closest to you: " + near.map(function (c) { return sqName(c.file, c.rank); }).join(", ") + ".";
  }

  function setRoving(sq) {
    Object.keys(squareEls).forEach(function (k) { squareEls[k].tabIndex = k === sq ? 0 : -1; });
  }

  function updateSquareStates() {
    var pos = position();
    Object.keys(squareEls).forEach(function (sq) {
      var el = squareEls[sq];
      var file = parseInt(el.dataset.file, 10);
      var rank = parseInt(el.dataset.rank, 10);
      var active = isActive(file, rank);
      el.classList.toggle("outside", !active);
      el.classList.toggle("selected", state.selected === sq);
      el.setAttribute("aria-label", squareLabel(file, rank));
      if (state.selected === sq) el.setAttribute("aria-current", "true"); else el.removeAttribute("aria-current");
    });
    void pos;
  }

  function flash(sq, ms) {
    var el = squareEls[sq];
    if (!el) return;
    el.classList.add("playing");
    later(function () { el.classList.remove("playing"); }, ms || 300);
  }

  /* ---------------- square interaction ---------------- */

  function describeSquare(file, rank) {
    return squareLabel(file, rank);
  }

  function touchSquare(file, rank, opts) {
    opts = opts || {};
    var sq = sqName(file, rank);
    var pos = position();
    var pc = pos.board[sq];
    state.selected = sq;
    state.cursor = { file: file, rank: rank };
    updateSquareStates();
    $("square-details").textContent = describeSquare(file, rank) + ".";

    var hover = pos.hoverCues && pos.hoverCues[sq];
    var c = E.observerCoords(file, rank, state.vantage);
    var voice = pieceVoice(pc);

    ensureAudio().then(function () {
      if (hover) {
        playHoverCue(sq, hover, c);
        return;
      }
      audio.toneAt(c.x, c.forward, { freq: voice.freq, type: voice.type, duration: pc ? 0.16 : 0.07, gain: pc ? 0.35 : 0.18 });
      if (pc) audio.tapAt(c.x, c.forward, { freq: 1400, gain: 0.35 });
      haptic("flow");
    });

    if (opts.speakIt) speak(describeSquare(file, rank));
    if (!opts.silent) announce(describeSquare(file, rank) + ".");
  }

  function playHoverCue(sq, hover, c) {
    if (state.mode === "pretty") {
      haptic("opportunity");
      audio.toneAt(c.x, c.forward, { freq: 660, type: "triangle", duration: 0.18, gain: 0.4 });
      if (hover.pretty.indexOf("question") >= 0) {
        later(function () {
          haptic("question");
          audio.toneAt(c.x, c.forward, { freq: 440, glide: 880, type: "sine", duration: 0.45, gain: 0.3 });
        }, 420);
      }
      announce(hover.prettyText + " Pretty Chess Mode.");
    } else {
      haptic("accurate");
      audio.toneAt(c.x, c.forward, { freq: 523, type: "square", duration: 0.09, gain: 0.35 });
      later(function () { audio.toneAt(c.x, c.forward, { freq: 523, type: "square", duration: 0.09, gain: 0.35 }); }, 150);
      announce(hover.ultimateText + " Ultimate Accurate Mode.");
    }
  }

  function departureCue() {
    var sq = state.selected || sqName(state.cursor.file, state.cursor.rank);
    var pc = position().board[sq];
    var c = coordsOf(sq);
    ensureAudio().then(function () {
      if (!pc) {
        announce(sq + " is empty, so no piece departs from it.");
        return;
      }
      var v = pieceVoice(pc);
      haptic(haptics.departureName(pc.piece));
      audio.toneAt(c.x, c.forward, { freq: v.freq, type: v.type, duration: 0.22, gain: 0.3, glide: v.freq * 0.8 });
      announce(sq + ": " + pc.colour + " " + pc.piece + " departure identity. " + E.HAPTICS[haptics.departureName(pc.piece)].label + ".");
    });
  }

  function captureCue() {
    var sq = state.selected || sqName(state.cursor.file, state.cursor.rank);
    var pc = position().board[sq];
    var c = coordsOf(sq);
    ensureAudio().then(function () {
      haptic("capture");
      audio.tapAt(c.x, c.forward, { freq: 900, gain: 0.6, duration: 0.06 });
      audio.toneAt(c.x, c.forward, { freq: 220, glide: 110, type: "sawtooth", duration: 0.3, gain: 0.3 }, 0.09);
      later(function () { audio.tapAt(c.x, c.forward, { freq: 2400, gain: 0.4, duration: 0.04 }); }, 120);
      announce("Capture cue on " + sq + (pc ? ", where a " + pc.colour + " " + pc.piece + " stands" : "") + ": one piece lands and one leaves, with the special capture sound.");
    });
  }

  function blockadeCue() {
    var sq = state.selected || sqName(state.cursor.file, state.cursor.rank);
    var c = coordsOf(sq);
    ensureAudio().then(function () {
      haptic("blockade");
      audio.toneAt(c.x, c.forward, { freq: 110, type: "sine", duration: 0.9, gain: 0.35 });
      later(function () {
        haptic("bracket");
        audio.toneAt(c.x, c.forward, { freq: 330, type: "triangle", duration: 0.12, gain: 0.35 });
        audio.toneAt(c.x, c.forward, { freq: 247, type: "triangle", duration: 0.18, gain: 0.35 }, 0.16);
        announce("Blockade hum on " + sq + ", then the closing bracket cue.");
      }, 1000);
      announce("Blockade hum on " + sq + ".");
    });
  }

  /* ---------------- position and mode rendering ---------------- */

  function renderPositionChoices() {
    var box = $("position-choices");
    box.innerHTML = "";
    P.POSITIONS.forEach(function (p) {
      var label = document.createElement("label");
      var input = document.createElement("input");
      input.type = "radio";
      input.name = "position";
      input.value = p.id;
      input.checked = p.id === state.positionId;
      input.addEventListener("change", function () {
        if (!input.checked) return;
        state.positionId = p.id;
        state.selected = null;
        saveState();
        clearTimers();
        renderPositionDetails();
        renderBoard();
        announce("Position loaded: " + p.title + ", " + p.moment + ".");
      });
      label.appendChild(input);
      label.appendChild(document.createTextNode(" " + p.title));
      box.appendChild(label);
    });
  }

  function addPara(parent, text, strong) {
    var p = document.createElement("p");
    if (strong) {
      var b = document.createElement("strong");
      b.textContent = strong + " ";
      p.appendChild(b);
    }
    p.appendChild(document.createTextNode(text));
    parent.appendChild(p);
  }

  function addList(parent, heading, items) {
    var h = document.createElement("h4");
    h.textContent = heading;
    parent.appendChild(h);
    var ul = document.createElement("ul");
    items.forEach(function (t) {
      var li = document.createElement("li");
      li.textContent = t;
      ul.appendChild(li);
    });
    parent.appendChild(ul);
  }

  function renderPositionDetails() {
    var p = position();
    $("position-title").textContent = p.title;
    var box = $("position-details");
    box.innerHTML = "";
    addPara(box, p.event + ". White: " + p.white + ". Black: " + p.black + ". " + p.moment + ". " + p.sideToMove + " to move.");
    addPara(box, p.fen, "FEN:");
    addPara(box, p.summary);
    var sectorItems = ["queenside", "kingside", "whiteCamp", "blackCamp", "centre"].map(function (k) {
      var names = { queenside: "Queenside", kingside: "Kingside", whiteCamp: "White's camp", blackCamp: "Black's camp", centre: "Centre" };
      return names[k] + ": " + p.sectors[k];
    });
    addList(box, "Sector annotations", sectorItems);
    addList(box, "Tactical and strategic notes", p.notes);
    var white = p.pieces.filter(function (x) { return x.colour === "white"; }).map(function (x) { return x.piece + " " + x.square; });
    var black = p.pieces.filter(function (x) { return x.colour === "black"; }).map(function (x) { return x.piece + " " + x.square; });
    addList(box, "Piece list", ["White (" + white.length + "): " + white.join(", "), "Black (" + black.length + "): " + black.join(", ")]);
    addPara(box, p.combination.title + ". " + p.combination.note + " Moves: " + p.combination.steps.map(function (s) { return s.san; }).join(" ") + ".", "Swirl combination:");
    $("combination-note").textContent = "Swirl combination for this position: " + p.combination.title + ". Moves: " + p.combination.steps.map(function (s) { return s.san; }).join(" ") + ".";
  }

  function renderVantages() {
    var box = $("vantage-buttons");
    box.innerHTML = "";
    E.VANTAGES.forEach(function (v) {
      var b = document.createElement("button");
      b.type = "button";
      b.dataset.vantage = v.id;
      b.textContent = v.name;
      b.addEventListener("click", function () { setVantage(v.id, "Vantage"); });
      box.appendChild(b);
    });
  }

  function updateVantageUI() {
    var v = E.vantageById(state.vantage);
    var btns = document.querySelectorAll("#vantage-buttons button");
    for (var i = 0; i < btns.length; i++) btns[i].setAttribute("aria-pressed", btns[i].dataset.vantage === state.vantage ? "true" : "false");
    var sector = currentSector();
    var count = activeSquares().length;
    var viewText = state.view === "part"
      ? "Part-of-Board Observer View, sector: " + E.SECTOR_NAMES[sector] + ", " + count + " active squares."
      : "Whole-Board-from-That-Part View, all 64 squares from " + v.short + ".";
    $("view-state").textContent = viewText;
    $("vantage-state").textContent = "Vantage: " + v.name + ". " + viewText;
    var modes = document.querySelectorAll("input[name='view-mode']");
    for (var j = 0; j < modes.length; j++) modes[j].checked = modes[j].value === state.view;
    $("sector-focus").value = state.sectorFocus;
    $("sector-focus").disabled = state.view !== "part";
    var ms = document.querySelectorAll("input[name='chess-mode']");
    for (var k = 0; k < ms.length; k++) ms[k].checked = ms[k].value === state.mode;
  }

  function orientationSentence() {
    var rows = observerVector();
    var near = rows[rows.length - 1].cells.map(function (c) { return sqName(c.file, c.rank); });
    var far = rows[0].cells.map(function (c) { return sqName(c.file, c.rank); });
    return "Nearest row, left to right: " + near.join(", ") + ". Farthest row, left to right: " + far.join(", ") + ".";
  }

  function setVantage(id, verb) {
    clearTimers();
    state.vantage = id;
    saveState();
    renderBoard();
    updateVantageUI();
    var v = E.vantageById(id);
    var msg = verb + ": " + v.name + ". " + orientationSentence() + " " + $("view-state").textContent;
    announce(msg);
    ensureAudio().then(function () {
      haptic("reorient");
      toneSquare(sqName(observerVector()[observerVector().length - 1].cells[0].file, observerVector()[observerVector().length - 1].cells[0].rank), { freq: 440, duration: 0.15, gain: 0.3 });
    });
  }

  /* ---------------- actions ---------------- */

  function sweepView() {
    clearTimers();
    var squares = E.sweepOrder(activeSquares(), state.vantage);
    var step = stepMs();
    var v = E.vantageById(state.vantage);
    ensureAudio().then(function () {
      announce("Sweeping " + squares.length + " squares from " + v.short + ", nearest row first, left to right. " + $("view-state").textContent);
      squares.forEach(function (s, i) {
        later(function () {
          var pc = position().board[s.sq];
          var c = E.observerCoords(s.file, s.rank, state.vantage);
          var voice = pieceVoice(pc);
          audio.toneAt(c.x, c.forward, { freq: voice.freq, type: voice.type, duration: Math.min(0.25, step / 1500), gain: pc ? 0.38 : 0.12 });
          if (pc) {
            audio.tapAt(c.x, c.forward, { freq: 1500, gain: 0.3 });
            haptic("flow");
          }
          flash(s.sq, Math.max(120, step - 40));
          if (i === squares.length - 1) {
            later(function () {
              haptic("bracket");
              announce("Sweep finished: " + squares.length + " squares from " + v.short + ". Closing bracket.");
            }, step);
          }
        }, i * step);
      });
    });
  }

  function expandPath(path) {
    /* Insert intermediate squares between consecutive path squares on a line. */
    var out = [path[0]];
    for (var i = 1; i < path.length; i++) {
      var a = P.squareCoords(path[i - 1]);
      var b = P.squareCoords(path[i]);
      var df = Math.sign(b.file - a.file);
      var dr = Math.sign(b.rank - a.rank);
      var adf = Math.abs(b.file - a.file);
      var adr = Math.abs(b.rank - a.rank);
      var straight = (adf === 0 || adr === 0 || adf === adr);
      if (!straight) {
        /* Knight jumps and other bent moves have no squares in between. */
        out.push(path[i]);
        continue;
      }
      var f = a.file + df, r = a.rank + dr;
      var guard = 0;
      while ((f !== b.file || r !== b.rank) && guard < 8) {
        out.push(sqName(f, r));
        f += df; r += dr; guard++;
      }
      out.push(path[i]);
    }
    return out;
  }

  function confirmatoryTraversal() {
    clearTimers();
    var p = position();
    var conf = p.confirmatory;
    var path = expandPath(conf.path);
    var step = Math.max(260, stepMs());
    ensureAudio().then(function () {
      announce("Confirmatory traversal. " + conf.text);
      path.forEach(function (sq, i) {
        later(function () {
          var c = coordsOf(sq);
          var confirm = conf.confirms.filter(function (x) { return x.at === sq; })[0];
          flash(sq, step - 30);
          if (confirm) {
            haptic("confirmatory");
            audio.toneAt(c.x, c.forward, { freq: 587, type: "sine", duration: 0.3, gain: 0.4 });
            var fc = coordsOf(confirm.friendly);
            later(function () {
              audio.toneAt(fc.x, fc.forward, { freq: 784, type: "triangle", duration: 0.2, gain: 0.3 });
              flash(confirm.friendly, 250);
            }, 160);
            announce(sq + ": " + confirm.text);
          } else {
            haptic("flow");
            audio.toneAt(c.x, c.forward, { freq: 494, type: "sine", duration: 0.12, gain: 0.22 });
          }
          if (i === path.length - 1) {
            later(function () {
              haptic("bracket");
              announce("Confirmatory traversal finished on " + sq + ". Closing bracket.");
            }, step);
          }
        }, i * step);
      });
    });
  }

  function combinationPath(p) {
    var pts = [];
    p.combination.steps.forEach(function (s) {
      var seq = [s.from].concat(s.via || []).concat([s.to]);
      seq = expandPath(seq);
      seq.forEach(function (sq, i) {
        pts.push({ sq: sq, step: s, landing: i === seq.length - 1, start: i === 0 });
      });
    });
    return pts;
  }

  function runSwirlStage(stageNumber, onDone) {
    var stage = E.SWIRL_STAGES[stageNumber - 1];
    var p = position();
    var pts = combinationPath(p);
    var step = Math.max(140, Math.round(stepMs() * (stageNumber === 4 ? 0.55 : 0.8)));
    var loops = stage.repeats;
    announce(stage.name + ". Temporary Swirl Simulator, " + p.combination.title + ".");
    var idx = 0;
    var total = pts.length * loops;
    function tick() {
      var pt = pts[idx % pts.length];
      var c = coordsOf(pt.sq);
      /* Extra swirl: a small circular offset that orbits around the path,
       * larger at higher stages, so combinations weave around each other. */
      var ang = (idx / 3) * Math.PI;
      var sx = c.x + Math.cos(ang) * 0.18 * stage.swirl;
      var sf = c.forward + Math.sin(ang) * 0.18 * stage.swirl;
      var voice = E.PIECE_VOICE[pt.step.piece] || { freq: 440, type: "sine" };
      var freq = voice.freq * (pt.step.colour === "black" ? 0.5 : 1);
      audio.toneAt(sx, sf, { freq: freq, type: voice.type, duration: Math.min(0.3, step / 1000), gain: stage.gain });
      if (stageNumber >= 3 && pt.landing) {
        haptic(pt.step.kind === "capture" ? "capture" : stage.haptic);
        if (pt.step.kind === "capture") audio.tapAt(c.x, c.forward, { freq: 1000, gain: 0.5 });
      } else {
        haptic(stage.haptic);
      }
      if (stageNumber === 4 && pt.landing && idx >= pts.length * (loops - 1)) {
        audio.tapAt(c.x, c.forward, { freq: 1800, gain: 0.7, duration: 0.05 });
      }
      flash(pt.sq, step);
      if (pt.landing && stageNumber >= 2) announce(stage.name + ". " + pt.step.san + ", " + pt.step.colour + " " + pt.step.piece + " from " + pt.step.from + " to " + pt.step.to + ".");
      idx++;
      if (idx < total) {
        later(tick, step);
      } else {
        later(function () {
          haptic(stageNumber === 4 ? "bracket" : stage.haptic);
          announce(stage.name + " finished." + (stageNumber === 4 ? " Closing bracket." : ""));
          if (onDone) onDone();
        }, step);
      }
    }
    tick();
  }

  function swirlStage(n) {
    clearTimers();
    ensureAudio().then(function () { runSwirlStage(n); });
  }

  function swirlFull() {
    clearTimers();
    ensureAudio().then(function () {
      var n = 1;
      (function next() {
        if (n > 4) {
          announce("Full 4-stage escalation finished. Temporary Swirl Simulator, until Pixel Buds Pro head tracking arrives.");
          return;
        }
        runSwirlStage(n, function () { later(next, 700); });
        n++;
      })();
    });
  }

  /* ---------------- keyboard and pointer ---------------- */

  function moveCursor(dx, dy) {
    /* dx and dy are in observer screen directions: right and up (away). */
    var v = E.vantageById(state.vantage);
    var fx = v.facing[0], fy = v.facing[1];
    var rx = fy, ry = -fx;
    var bx = rx * dx + fx * dy;
    var by = ry * dx + fy * dy;
    var nf = state.cursor.file + Math.round(bx);
    var nr = state.cursor.rank + Math.round(by);
    if (nf < 0 || nf > 7 || nr < 0 || nr > 7) {
      announce("Edge of the board.");
      haptic("flow");
      return;
    }
    state.cursor = { file: nf, rank: nr };
    var sq = sqName(nf, nr);
    setRoving(sq);
    squareEls[sq].focus();
    touchSquare(nf, nr, { silent: false });
  }

  function onBoardKey(ev) {
    var t = ev.target;
    if (!t.classList || !t.classList.contains("square")) return;
    state.cursor = { file: parseInt(t.dataset.file, 10), rank: parseInt(t.dataset.rank, 10) };
    var handled = true;
    switch (ev.key) {
      case "ArrowRight": moveCursor(1, 0); break;
      case "ArrowLeft": moveCursor(-1, 0); break;
      case "ArrowUp": moveCursor(0, 1); break;
      case "ArrowDown": moveCursor(0, -1); break;
      case "Enter": case " ": {
        lastActivationSquare = t.dataset.square;
        lastActivationTime = Date.now();
        var f = state.cursor.file, r = state.cursor.rank;
        touchSquare(f, r, { speakIt: true });
        break;
      }
      case "d": case "D": departureCue(); break;
      case "c": case "C": captureCue(); break;
      case "b": case "B": blockadeCue(); break;
      case "Home": {
        var near = observerVector();
        var cell = near[near.length - 1].cells[0];
        state.cursor = { file: cell.file, rank: cell.rank };
        setRoving(sqName(cell.file, cell.rank));
        squareEls[sqName(cell.file, cell.rank)].focus();
        touchSquare(cell.file, cell.rank, {});
        break;
      }
      default: handled = false;
    }
    if (handled) ev.preventDefault();
  }

  var lastActivationSquare = null;
  var lastActivationTime = 0;
  var pointerDown = false;
  var lastPointerSquare = null;

  function squareFromPoint(x, y) {
    var el = document.elementFromPoint(x, y);
    while (el && el !== document.body) {
      if (el.classList && el.classList.contains("square")) return el;
      el = el.parentNode;
    }
    return null;
  }

  function bindPointer() {
    var board = $("board");
    board.addEventListener("pointerdown", function (ev) {
      var sq = squareFromPoint(ev.clientX, ev.clientY);
      pointerDown = true;
      if (sq) {
        lastPointerSquare = sq.dataset.square;
        sq.focus({ preventScroll: true });
        setRoving(sq.dataset.square);
        touchSquare(parseInt(sq.dataset.file, 10), parseInt(sq.dataset.rank, 10), {});
      }
    });
    board.addEventListener("pointermove", function (ev) {
      if (!pointerDown) return;
      var sq = squareFromPoint(ev.clientX, ev.clientY);
      if (sq && sq.dataset.square !== lastPointerSquare) {
        lastPointerSquare = sq.dataset.square;
        setRoving(sq.dataset.square);
        touchSquare(parseInt(sq.dataset.file, 10), parseInt(sq.dataset.rank, 10), {});
      }
    });
    window.addEventListener("pointerup", function () { pointerDown = false; lastPointerSquare = null; });
    window.addEventListener("pointercancel", function () { pointerDown = false; lastPointerSquare = null; });
    board.addEventListener("click", function (ev) {
      /* Pointer presses are handled on pointerdown. Screen reader and keyboard
       * activation arrives as a click with detail 0, so handle that here. */
      if (ev.detail !== 0) return;
      var t = ev.target;
      while (t && t !== board && !(t.classList && t.classList.contains("square"))) t = t.parentNode;
      if (t && t !== board && t.classList && t.classList.contains("square")) {
        if (lastActivationSquare === t.dataset.square && Date.now() - lastActivationTime < 400) return;
        setRoving(t.dataset.square);
        touchSquare(parseInt(t.dataset.file, 10), parseInt(t.dataset.rank, 10), {});
      }
    });
    board.addEventListener("keydown", onBoardKey);
    board.addEventListener("focusin", function (ev) {
      var t = ev.target;
      if (t.classList && t.classList.contains("square")) {
        state.cursor = { file: parseInt(t.dataset.file, 10), rank: parseInt(t.dataset.rank, 10) };
        setRoving(t.dataset.square);
      }
    });
  }

  /* ---------------- global keyboard shortcuts ---------------- */

  function onGlobalKey(ev) {
    if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
    var tag = (ev.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "select" || tag === "textarea") return;
    if (ev.target.classList && ev.target.classList.contains("square") && /^[dcbDCB]$/.test(ev.key)) return;
    switch (ev.key) {
      case "[": setVantage(E.stepVantage(state.vantage, false), "Stepped anticlockwise"); break;
      case "]": setVantage(E.stepVantage(state.vantage, true), "Stepped clockwise"); break;
      case "x": case "X": crossCentre(); break;
      case "v": case "V":
        state.view = state.view === "part" ? "whole" : "part";
        saveState(); updateSquareStates(); updateVantageUI();
        announce($("view-state").textContent);
        break;
      case "s": case "S": sweepView(); break;
      case "m": case "M":
        state.mode = state.mode === "pretty" ? "ultimate" : "pretty";
        saveState(); updateVantageUI();
        announce(state.mode === "pretty" ? "Pretty Chess Mode." : "Ultimate Accurate Mode.");
        break;
      default: return;
    }
    ev.preventDefault();
  }

  function crossCentre() {
    var from = E.vantageById(state.vantage);
    var to = E.oppositeVantage(state.vantage);
    setVantage(to, "Crossed over the centre from " + from.short + " to " + E.vantageById(to).short + ". Reorientated");
  }

  /* ---------------- init ---------------- */

  function bindControls() {
    $("start-audio").addEventListener("click", function () {
      ensureAudio().then(function (ok) {
        announce(ok && audio.state() === "running" ? "Sound started. Audio engine running." : "Sound could not start in this browser.");
        if (ok) toneSquare("d4", { freq: 440, duration: 0.15, gain: 0.25 });
      });
    });

    $("step-clockwise").addEventListener("click", function () { setVantage(E.stepVantage(state.vantage, true), "Stepped clockwise"); });
    $("step-anticlockwise").addEventListener("click", function () { setVantage(E.stepVantage(state.vantage, false), "Stepped anticlockwise"); });
    $("cross-centre").addEventListener("click", crossCentre);

    var modes = document.querySelectorAll("input[name='view-mode']");
    for (var i = 0; i < modes.length; i++) {
      modes[i].addEventListener("change", function (ev) {
        if (!ev.target.checked) return;
        state.view = ev.target.value;
        saveState();
        updateSquareStates();
        updateVantageUI();
        announce($("view-state").textContent + " " + orientationSentence());
      });
    }
    $("sector-focus").addEventListener("change", function (ev) {
      state.sectorFocus = ev.target.value;
      saveState();
      updateSquareStates();
      updateVantageUI();
      announce($("view-state").textContent);
    });

    var cm = document.querySelectorAll("input[name='chess-mode']");
    for (var j = 0; j < cm.length; j++) {
      cm[j].addEventListener("change", function (ev) {
        if (!ev.target.checked) return;
        state.mode = ev.target.value;
        saveState();
        announce(state.mode === "pretty"
          ? "Pretty Chess Mode. Exploratory cues, with an opportunity haptic and a soft question-mark haptic on tricky capture squares."
          : "Ultimate Accurate Mode. Crisp accurate cues, with no question marks.");
      });
    }

    $("sweep-view").addEventListener("click", sweepView);
    $("confirmatory").addEventListener("click", confirmatoryTraversal);
    $("stop-play").addEventListener("click", function () {
      clearTimers();
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      if (haptics.supported) { try { navigator.vibrate(0); } catch (e) { /* ignore */ } }
      announce("Stopped.");
    });

    var sw = document.querySelectorAll("#swirl-buttons button[data-stage]");
    for (var k = 0; k < sw.length; k++) {
      sw[k].addEventListener("click", function (ev) { swirlStage(parseInt(ev.currentTarget.dataset.stage, 10)); });
    }
    $("swirl-full").addEventListener("click", swirlFull);

    var hb = document.querySelectorAll("button[data-haptic]");
    for (var h = 0; h < hb.length; h++) {
      hb[h].addEventListener("click", function (ev) {
        var kind = ev.currentTarget.dataset.haptic;
        var sq = state.selected || sqName(state.cursor.file, state.cursor.rank);
        if (kind === "flow") {
          ensureAudio().then(function () { haptic("flow"); toneSquare(sq, { freq: 440, duration: 0.1, gain: 0.3 }); announce("Flow haptic on " + sq + ": clean landing bump."); });
        } else if (kind === "departure") departureCue();
        else if (kind === "capture") captureCue();
        else if (kind === "confirmatory") confirmatoryTraversal();
        else if (kind === "question") {
          var c = coordsOf(sq);
          ensureAudio().then(function () {
            if (state.mode === "pretty") {
              playHoverCue(sq, { pretty: ["opportunity", "question"], prettyText: sq + ": opportunity haptic, then soft rising question-mark haptic.", ultimateText: "" }, c);
            } else {
              playHoverCue(sq, { pretty: [], ultimateText: sq + ": crisp accurate cue, no question mark." }, c);
            }
          });
        } else if (kind === "blockade") blockadeCue();
      });
    }

    SLIDERS.forEach(function (key) {
      $(key).addEventListener("input", function (ev) {
        settings[key] = parseInt(ev.target.value, 10);
        $(key + "-out").textContent = String(settings[key]);
        saveSettings();
        audio.applySettings();
      });
      $(key).addEventListener("change", function () {
        announce($(key).labels && $(key).labels[0] ? $(key).labels[0].textContent.trim() + " saved." : "Setting saved.");
      });
    });
    $("voice").addEventListener("change", function (ev) {
      settings.voiceURI = ev.target.value;
      saveSettings();
      speak("Tutor voice selected.");
    });
    $("reset-settings").addEventListener("click", function () {
      Object.keys(E.DEFAULTS).forEach(function (key) { settings[key] = E.DEFAULTS[key]; });
      saveSettings();
      renderSettings();
      audio.applySettings();
      announce("Settings reset to defaults.");
    });

    document.addEventListener("keydown", onGlobalKey);
    if ("speechSynthesis" in window) {
      refreshVoices();
      window.speechSynthesis.onvoiceschanged = refreshVoices;
    }
  }

  function init() {
    renderPositionChoices();
    renderVantages();
    renderPositionDetails();
    renderSettings();
    renderBoard();
    updateVantageUI();
    bindControls();
    bindPointer();
    $("haptic-status").textContent = haptics.statusText();
    updateAudioState();
    announce("Ready. " + position().title + ", " + position().moment + ". Vantage: " + E.vantageById(state.vantage).name + ". " + $("view-state").textContent);

    /* Expose a small inspection hook for automated verification. */
    window.WalkBoardApp = {
      state: state,
      settings: settings,
      audio: audio,
      haptics: haptics,
      activeSquares: activeSquares,
      currentSector: currentSector,
      observerVector: observerVector,
      coordsOf: coordsOf
    };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
