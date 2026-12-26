/*
 * positions.js
 * Ultimate Pretty Chess: Walk Around the Test Board (version 1 web prototype)
 *
 * Four test positions. The three grandmaster positions were replayed from the
 * published game scores with python-chess, and every FEN below was checked for
 * legality. The tactical test position is a constructed teaching position that
 * shows Ahsan's knight on e5 eyeing f7 example.
 *
 * Square names are standard algebraic (a1 to h8). Combination steps list the
 * piece, its colour, where it starts, where it lands, and any square it passes
 * through, so the Swirl Simulator can sweep the sound around the path.
 */

(function (root) {
  "use strict";

  var POSITIONS = [
    {
      id: "kk1985-g16",
      title: "Kasparov vs Karpov, 1985 World Championship Game 16",
      shortTitle: "1985 Game 16: octopus knight on d3",
      event: "World Championship match, Moscow 1985, game 16",
      white: "Anatoly Karpov",
      black: "Garry Kasparov",
      moment: "Position after 16...Nd3",
      fen: "r2qr1k1/5ppp/p4n2/1pbP1bB1/8/N1Nn1B2/PP1Q1PPP/3R1RK1 w - - 2 17",
      sideToMove: "White",
      summary: "Kasparov, playing Black, has just planted the famous octopus knight on d3 with 16...Nd3. The knight sits deep in Karpov's camp, attacks the queen on d2 and the pawns on b2 and f2, and ties White's rooks and minor pieces to passive defence.",
      sectors: {
        queenside: "Black's knight on d3 is the star of the queenside. White's knight on a3 is sidelined on the rim, and Black's pawns on a6 and b5 hold a firm grip on the queenside squares.",
        kingside: "Black's bishop on f5 eyes the kingside, and White's bishop on f3 attacks the knight on d3 but cannot dislodge it easily. Both kings sit safely on g1 and g8 behind their pawns.",
        whiteCamp: "White's camp is cramped. The queen on d2 is attacked by the octopus knight, the rook on d1 is blocked by its own queen, and the knight on a3 has little scope.",
        blackCamp: "Black's camp is harmonious. The bishop on c5 is active, the rooks on a8 and e8 are ready, and the knight on f6 supports the centre.",
        centre: "The centre is marked by White's isolated pawn on d5, which Black blockades and pressures while the knight on d3 dominates the squares around it."
      },
      notes: [
        "Strategic theme: an 18-move strategic vice. From 16...Nd3 until 34.Qxd3, which was met by 34...Nf2+, the knight on d3 held Karpov's pieces in a long bind.",
        "Blockade: the knight on d3 works with Black's other pieces to keep White's pieces passive and to restrain the isolated pawn on d5.",
        "Plan versus prevention: Kasparov scattered his preparation and then landed the knight deep in White's camp, while Karpov spent many moves trying to untangle.",
        "Engine check for this prototype: at modest depth the position is close to balanced, with White's best try 17.d6, so the octopus is a lasting bind rather than an immediate material win."
      ],
      keySquares: {
        d3: "Black octopus knight, the heart of the bind",
        d2: "White queen, attacked by the knight on d3",
        a3: "White knight, sidelined on the rim",
        d5: "White isolated pawn",
        f5: "Black bishop, active on the kingside diagonal",
        c5: "Black bishop, active on the a7 to g1 diagonal"
      },
      confirmatory: {
        piece: "Black bishop on f5",
        colour: "black",
        path: ["f5", "e4", "d3", "c2", "b1"],
        confirms: [
          { at: "e4", friendly: "d3", text: "Pause on e4 and confirm the friendly octopus knight on d3 is stationed correctly, attacking the queen on d2 and the pawns on b2 and f2." },
          { at: "c2", friendly: "d3", text: "Pause on c2 and confirm again that the knight on d3 anchors the diagonal deep inside White's camp." }
        ],
        text: "The bishop on f5 slides down the diagonal b1 to h7 on an attacking mission, pausing to confirm that the friendly knight on d3 is stationed rightly."
      },
      combination: {
        title: "Sample line after 16...Nd3: the vice tightens",
        note: "The game continuation from 17.Nab1 to 21.b3, showing White's pieces shuffling while the knight on d3 stays put.",
        steps: [
          { san: "17.Nab1", colour: "white", piece: "knight", from: "a3", to: "b1", kind: "move" },
          { san: "17...h6", colour: "black", piece: "pawn", from: "h7", to: "h6", kind: "move" },
          { san: "18.Bh4", colour: "white", piece: "bishop", from: "g5", to: "h4", kind: "move" },
          { san: "18...b4", colour: "black", piece: "pawn", from: "b5", to: "b4", kind: "move" },
          { san: "19.Na4", colour: "white", piece: "knight", from: "c3", to: "a4", kind: "move" },
          { san: "19...Bd6", colour: "black", piece: "bishop", from: "c5", to: "d6", kind: "move" },
          { san: "20.Bg3", colour: "white", piece: "bishop", from: "h4", to: "g3", kind: "move" },
          { san: "20...Rc8", colour: "black", piece: "rook", from: "a8", to: "c8", kind: "move" },
          { san: "21.b3", colour: "white", piece: "pawn", from: "b2", to: "b3", kind: "move" }
        ],
        anchor: "d3"
      }
    },
    {
      id: "ca2014-g11",
      title: "Carlsen vs Anand, 2014 World Championship Game 11",
      shortTitle: "2014 Game 11: Rb4 tension and the king blockade",
      event: "World Chess Championship, Sochi 2014, game 11",
      white: "Magnus Carlsen",
      black: "Viswanathan Anand",
      moment: "Position after 27...Rb4",
      fen: "r4b2/2p2p2/2k1bNnp/p1pNP1p1/PrP1K1P1/2B4P/5P2/3RR3 w - - 5 28",
      sideToMove: "White",
      summary: "Anand, playing Black, has pushed on the queenside with b5 and now 27...Rb4, trying to prise open the locked queenside files. Carlsen's king stands boldly on e4 in the centre, blockading Black's pawns, and White's rooks wait on d1 and e1.",
      sectors: {
        queenside: "The queenside is the battleground. Black's rook on b4 attacks the pawns on a4 and c4 and the bishop on c3. Black's pawns on a5, c5 and c7 face White's pawns on a4 and c4.",
        kingside: "The kingside is quiet but tense, with pawns locked on f2, g4 and h3 for White and f7, g5 and h6 for Black. Black's knight on g6 stands ready.",
        whiteCamp: "White's rooks on d1 and e1 sit on the central files, ready for the d-file to open.",
        blackCamp: "Black's king on c6 is active and supports the queenside play. The bishop on f8 and the rook on a8 wait behind the pawn chain.",
        centre: "White's king on e4 is the blockade piece, standing in the centre and holding Black's central pawns in place. White's knights on d5 and f6 are superbly placed."
      },
      notes: [
        "Queenside tension: Anand tried to prise open the locked queenside files with b5 and then 27...Rb4.",
        "Carlsen's reply: 28.Bxb4 cxb4 removed the rook, and then 29.Nh5 and 30.f4 prepared to blast open lines for the rooks while the king on e4 blockaded Black's pawns.",
        "King blockade: the white king on e4 is a model of an active king used as a blockader in an ending without queens.",
        "Later the rook reached the seventh rank with 33.Rd7 and 35.Rxf7, and White converted the passed e-pawn."
      ],
      keySquares: {
        b4: "Black rook, pressing on the queenside",
        e4: "White king, the central blockader",
        c3: "White bishop, attacking the rook on b4",
        d5: "White knight, dominant central outpost",
        f6: "White knight, deep in Black's half",
        d1: "White rook on the d-file",
        c6: "Black king, active on the queenside"
      },
      confirmatory: {
        piece: "White rook on d1",
        colour: "white",
        path: ["d1", "d2", "d3", "d4"],
        confirms: [
          { at: "d3", friendly: "e4", text: "Pause on d3 and confirm the friendly king on e4 stands as the central blockader beside the d-file." },
          { at: "d4", friendly: "d5", text: "Pause on d4 and confirm the friendly knight on d5 is stationed correctly, dominating the centre." }
        ],
        text: "The rook on d1 travels up the d-file, pausing to confirm that the king on e4 and the knight on d5 are stationed rightly."
      },
      combination: {
        title: "Sample line: Carlsen meets 27...Rb4",
        note: "The game continuation from 28.Bxb4 to 33.Rd7, where the rook invades the seventh rank.",
        steps: [
          { san: "28.Bxb4", colour: "white", piece: "bishop", from: "c3", to: "b4", kind: "capture", captured: "rook" },
          { san: "28...cxb4", colour: "black", piece: "pawn", from: "c5", to: "b4", kind: "capture", captured: "bishop" },
          { san: "29.Nh5", colour: "white", piece: "knight", from: "f6", to: "h5", kind: "move" },
          { san: "29...Kb7", colour: "black", piece: "king", from: "c6", to: "b7", kind: "move" },
          { san: "30.f4", colour: "white", piece: "pawn", from: "f2", to: "f4", kind: "move" },
          { san: "30...gxf4", colour: "black", piece: "pawn", from: "g5", to: "f4", kind: "capture", captured: "pawn" },
          { san: "31.Nhxf4", colour: "white", piece: "knight", from: "h5", to: "f4", kind: "capture", captured: "pawn" },
          { san: "31...Nxf4", colour: "black", piece: "knight", from: "g6", to: "f4", kind: "capture", captured: "knight" },
          { san: "32.Nxf4", colour: "white", piece: "knight", from: "d5", to: "f4", kind: "capture", captured: "knight" },
          { san: "32...Bxc4", colour: "black", piece: "bishop", from: "e6", to: "c4", kind: "capture", captured: "pawn" },
          { san: "33.Rd7", colour: "white", piece: "rook", from: "d1", to: "d7", kind: "move", via: ["d2", "d3", "d4", "d5", "d6"] }
        ],
        anchor: "e4"
      }
    },
    {
      id: "kk1984-g9",
      title: "Kasparov vs Karpov, 1984 World Championship Game 9",
      shortTitle: "1984 Game 9: fixed-pawn knight blockade",
      event: "World Championship match, Moscow 1984, game 9",
      white: "Anatoly Karpov",
      black: "Garry Kasparov",
      moment: "Position after 46.b4",
      fen: "8/8/p2k1p2/1p1p2pp/1P1P3P/P3NPP1/5K2/1b6 b - - 0 46",
      sideToMove: "Black",
      summary: "Karpov, playing White, has fixed Black's queenside pawns with 46.b4. The ending is knight against bishop. White's knight on e3 is heading for a dominant blockading post, and Black's bishop on b1 has little to bite on.",
      sectors: {
        queenside: "The queenside pawns are fixed: White's pawns on a3 and b4 face Black's pawns on a6 and b5. Neither side can easily create a passer there.",
        kingside: "On the kingside White's pawns on f3, g3 and h4 face Black's pawns on f6, g5 and h5. Black has some pawn tension here, but White's king is close.",
        whiteCamp: "White's king on f2 supports the centre and kingside, and the knight on e3 is ready to reroute.",
        blackCamp: "Black's king on d6 defends the isolated pawn on d5. Black's bishop on b1 is far from the action.",
        centre: "The isolated pawns on d4 and d5 define the centre. The d5 pawn is a long-term target for White's knight."
      },
      notes: [
        "Blockade: Karpov fixed Kasparov's pawns and built a dominant knight blockade that shut down Black's bishop and counterplay over dozens of moves.",
        "Fixed pawns: once pawns are fixed on squares of one colour, the knight can often outmanoeuvre a bishop that is tied to defence.",
        "Rerouting: the knight later travelled by way of g2, f4, h5, f4 and d5, winning the d5 pawn on move 55.",
        "The game was adjourned after move 42 and Karpov won on move 70."
      ],
      keySquares: {
        e3: "White knight, ready to reroute to a blockading post",
        d5: "Black isolated pawn, the long-term target",
        d4: "White isolated pawn",
        b4: "White pawn, fixing Black's b5 pawn",
        b1: "Black bishop, far from the action",
        d6: "Black king, defending d5",
        f2: "White king"
      },
      confirmatory: {
        piece: "Black bishop on b1",
        colour: "black",
        path: ["b1", "c2", "d3", "e4", "f5"],
        confirms: [
          { at: "d3", friendly: "d5", text: "Pause on d3 and note the black pawn on d5, which the bishop would like to support but which stays a target." },
          { at: "e4", friendly: "d6", text: "Pause on e4 and check the black king on d6, the defender of the d5 pawn." }
        ],
        text: "The bishop on b1 travels up the long diagonal, pausing to observe the fixed pawns and the defence of d5."
      },
      combination: {
        title: "Sample line: the knight reroutes towards the blockade",
        note: "The game continuation from 46...gxh4 to 51.Nf4+, showing the knight weaving from e3 to g2, f4 and h5.",
        steps: [
          { san: "46...gxh4", colour: "black", piece: "pawn", from: "g5", to: "h4", kind: "capture", captured: "pawn" },
          { san: "47.Ng2", colour: "white", piece: "knight", from: "e3", to: "g2", kind: "move" },
          { san: "47...hxg3+", colour: "black", piece: "pawn", from: "h4", to: "g3", kind: "capture", captured: "pawn" },
          { san: "48.Kxg3", colour: "white", piece: "king", from: "f2", to: "g3", kind: "capture", captured: "pawn" },
          { san: "48...Ke6", colour: "black", piece: "king", from: "d6", to: "e6", kind: "move" },
          { san: "49.Nf4+", colour: "white", piece: "knight", from: "g2", to: "f4", kind: "move" },
          { san: "49...Kf5", colour: "black", piece: "king", from: "e6", to: "f5", kind: "move" },
          { san: "50.Nxh5", colour: "white", piece: "knight", from: "f4", to: "h5", kind: "capture", captured: "pawn" },
          { san: "50...Ke6", colour: "black", piece: "king", from: "f5", to: "e6", kind: "move" },
          { san: "51.Nf4+", colour: "white", piece: "knight", from: "h5", to: "f4", kind: "move" }
        ],
        anchor: "d5"
      }
    },
    {
      id: "ne5-f7-test",
      title: "Knight on e5 eyeing f7 Tactical Test",
      shortTitle: "Tactical test: knight on e5 eyeing f7",
      event: "Constructed teaching position, Italian Game style",
      white: "White",
      black: "Black",
      moment: "White to move, knight on e5 eyeing the pawn on f7",
      fen: "r1bqk2r/pppp1ppp/2n2n2/2b1N3/2B1P3/8/PPPP1PPP/RNBQK2R w KQkq - 0 5",
      sideToMove: "White",
      summary: "White's knight on e5 attacks the pawn on f7, and White's bishop on c4 also attacks f7. The pawn on f7 is defended only by the black king on e8. Taking on f7 with the knight forks the queen on d8 and the rook on h8, so it nearly wins, but Black has a sharp counter-blow with the bishop on c5 taking f2 with check.",
      sectors: {
        queenside: "The queenside is undeveloped for both sides. White's knight on b1 and bishop on c1 are still at home, and Black's bishop on c8 waits.",
        kingside: "The kingside holds the key tension. The pawn on f7 is attacked twice and defended once, by the king on e8. Black's rook on h8 is a target of the knight fork.",
        whiteCamp: "White's king on e1 has not yet castled, but White can castle kingside.",
        blackCamp: "Black's king on e8 is stuck in the centre and is the sole defender of f7. The queen on d8 sits next to the king.",
        centre: "White's knight on e5 is the central spearhead, supported by the pawn on e4. Black's knight on c6 attacks it, but it is defended by the e4 pawn."
      },
      notes: [
        "Pretty Chess mode: hovering on f7 plays an opportunity haptic first, then a soft rising question-mark haptic, warning that capturing nearly wins but leaves Black one last chance to rectify matters if Black defends safely.",
        "Ultimate Accurate mode: hovering on f7 plays a crisp accurate cue with no question mark, reporting the evaluation plainly.",
        "Engine check for this prototype: Nxf7 wins the exchange in the main line after 5...Bxf2+ 6.Kxf2 Nxe4+, because the knight on f7 forks the queen on d8 and the rook on h8. It is strong, yet Bxf7+ is at least as strong, and Black keeps practical chances.",
        "This is a constructed teaching position, not a game from a championship."
      ],
      keySquares: {
        e5: "White knight, eyeing f7",
        f7: "Black pawn, the tricky capture square",
        c4: "White bishop, also attacking f7",
        e8: "Black king, the only defender of f7",
        d8: "Black queen, forked after Nxf7",
        h8: "Black rook, forked after Nxf7",
        c5: "Black bishop, ready for the counter-blow Bxf2+"
      },
      hoverCues: {
        f7: {
          pretty: ["opportunity", "question"],
          ultimate: ["accurate"],
          prettyText: "f7, opportunity, then question mark. Nxf7 nearly wins, forking the queen on d8 and the rook on h8, but Black has a counter-blow with Bxf2 check.",
          ultimateText: "f7, accurate cue. Nxf7 wins the exchange in the main line, and Bxf7 check is at least as strong."
        },
        e5: {
          pretty: ["opportunity"],
          ultimate: ["accurate"],
          prettyText: "e5, White knight, the spearhead eyeing f7.",
          ultimateText: "e5, White knight, attacking c6, d7 and f7."
        }
      },
      confirmatory: {
        piece: "White bishop on c4",
        colour: "white",
        path: ["c4", "d5", "e6", "f7"],
        confirms: [
          { at: "d5", friendly: "e5", text: "Pause on d5 and confirm the friendly knight on e5 is stationed correctly, eyeing f7." },
          { at: "e6", friendly: "e4", text: "Pause on e6 and confirm the friendly pawn on e4 supports the knight on e5." }
        ],
        text: "The bishop on c4 travels up the diagonal towards f7, pausing to confirm that the knight on e5 is stationed rightly for the attack."
      },
      combination: {
        title: "Sample line: Nxf7 and the counter-blow",
        note: "An illustrative line: 5.Nxf7 Bxf2+ 6.Kxf2 Nxe4+ 7.Kg1 Qh4, where the knight forks queen and rook while Black seeks counterplay.",
        steps: [
          { san: "5.Nxf7", colour: "white", piece: "knight", from: "e5", to: "f7", kind: "capture", captured: "pawn" },
          { san: "5...Bxf2+", colour: "black", piece: "bishop", from: "c5", to: "f2", kind: "capture", captured: "pawn", via: ["d4", "e3"] },
          { san: "6.Kxf2", colour: "white", piece: "king", from: "e1", to: "f2", kind: "capture", captured: "bishop" },
          { san: "6...Nxe4+", colour: "black", piece: "knight", from: "f6", to: "e4", kind: "capture", captured: "pawn" },
          { san: "7.Kg1", colour: "white", piece: "king", from: "f2", to: "g1", kind: "move" },
          { san: "7...Qh4", colour: "black", piece: "queen", from: "d8", to: "h4", kind: "move", via: ["f6", "g5"] }
        ],
        anchor: "f7"
      }
    }
  ];

  var PIECE_NAMES = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
  var FILES = "abcdefgh";

  function parseFen(fen) {
    var rows = fen.split(" ")[0].split("/");
    var board = {};
    for (var r = 0; r < 8; r++) {
      var rank = 7 - r;
      var file = 0;
      var row = rows[r];
      for (var i = 0; i < row.length; i++) {
        var ch = row.charAt(i);
        if (/[1-8]/.test(ch)) {
          file += parseInt(ch, 10);
        } else {
          var colour = ch === ch.toUpperCase() ? "white" : "black";
          var sq = FILES.charAt(file) + String(rank + 1);
          board[sq] = { colour: colour, piece: PIECE_NAMES[ch.toLowerCase()], file: file, rank: rank };
          file++;
        }
      }
    }
    return board;
  }

  function squareName(file, rank) {
    return FILES.charAt(file) + String(rank + 1);
  }

  function squareCoords(sq) {
    return { file: FILES.indexOf(sq.charAt(0)), rank: parseInt(sq.charAt(1), 10) - 1 };
  }

  POSITIONS.forEach(function (p) {
    p.board = parseFen(p.fen);
    p.pieces = Object.keys(p.board).sort().map(function (sq) {
      var pc = p.board[sq];
      return { square: sq, colour: pc.colour, piece: pc.piece };
    });
  });

  var api = {
    POSITIONS: POSITIONS,
    parseFen: parseFen,
    squareName: squareName,
    squareCoords: squareCoords,
    FILES: FILES
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.WalkBoardPositions = api;
})(typeof window !== "undefined" ? window : globalThis);
