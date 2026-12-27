export default {
  id: 'sicilian', name: 'Sicilian Defence', side: 'b', thumb: 2, view: 14,
  principle: {
    goal: 'Stop White from getting a perfect pawn centre, and reach an unbalanced game that Black can play to win.',
    target: 'The d4 square and the c-file. The g7 bishop looks at d4 and, once the f6 knight moves, all the way to b2.',
    how: '...c5 covers d4. When White plays d4 you trade the c-pawn for it, so you have two centre pawns against one.',
    price: 'White develops faster and often attacks first. One careless move can be costly.',
    they: 'White wants to use the lead in development: castle queenside, push the h-pawn and go for your king.',
  },
  history: 'Italian writers analysed it from 1594 on. It got its English name in 1813. In the second half of the 1900s Fischer, Tal and Kasparov turned it into the most popular answer to 1.e4, and it still is.',
  plans: [
    'Put a rook on c8 and press down the c-file.',
    'When the kings castle on opposite sides, attack on the queenside and be quick.',
    'Look after the g7 bishop. It attacks along the long diagonal and guards your king.',
  ],
  watch: 'In the Dragon, do not jump to g4 as soon as the bishop reaches e3. After 6.Be3 Ng4 7.Bb5+ you lose material whatever you do.',
  lines: [
    {
      name: 'Open Sicilian: Dragon',
      moves: `
        e4 White takes the centre.
        c5 The Sicilian. You fight for d4 without copying White.
          > Nc3 / Nc6 The Closed Sicilian. White keeps the centre shut and attacks on the kingside.
          > d4 / cxd4 The Smith-Morra Gambit. White gives a pawn with c3 next, to open lines.
          @ Sicilian Defence: Giulio Polerio analysed it in 1594. The English name comes from Jacob Sarratt, who took it from an old Italian manuscript in 1813.
        Nf3 Prepares d4.
          > Nc6 / d4 Develops and watches d4.
          > e6 / d4 Opens the f8 bishop and stays flexible.
          > g6 / d4 Hurries the bishop to g7.
        d6 Covers e5, so White cannot push there.
          > Bb5+ / Bd7 The Moscow Variation. It trades a bishop and avoids the sharpest lines.
        d4 Opens the centre.
          > Nf6 / Nc3 Attacks e4 first. Usually the same position follows.
          @ Open Sicilian: The critical test of the Sicilian. Fischer, Tal and Kasparov played and studied these positions for years.
        cxd4 Trade your c-pawn for a centre pawn. That is the point of the opening.
          > Qxd4 / Nc6 Takes with the queen. Black gains time by attacking it.
        Nxd4 White takes back.
        Nf6 Attacks e4 and makes White defend it.
          > f3 / e5 Protects e4 with a pawn, so that c4 stays possible.
        Nc3 Defends e4.
          > a6 / Be3 The Najdorf, the most popular Sicilian of all. It keeps pieces off b5 and prepares ...e5.
          > Nc6 / Bg5 The Classical Sicilian. It develops and questions the d4 knight.
          > e6 / Be3 The Scheveningen. A small and flexible pawn centre.
        g6 The Dragon. Your bishop is heading for g7.
          > Be2 / Bg7 The Classical Dragon. White castles short and plays in the centre.
          > Bc4 / Bg7 Aims at f7 before Black has castled.
          @ Dragon Variation: Fyodor Dus-Chotimirsky said he named it in 1901, because Black’s pawns reminded him of the constellation Draco.
        Be3 White prepares Qd2 and castling queenside.
          > Ng4? / Bb5+ Attacks the bishop but loses material. White checks first and then wins the knight or more.
        Bg7 The bishop takes the long diagonal.
          > Be2 / O-O Also stops ...Ng4, and castles short.
        f3 Supports e4 and stops ...Ng4.
          > Nc6 / Qd2 Develops first. It usually comes to the same thing.
        O-O Your king is safe for now.
          > Qd2 / Nc6 Prepares to castle queenside and trade the g7 bishop with Bh6.
          > Bc4 / Nc6 Stops ...d5 and aims at f7.`,
      end: 'Play ...Nc6, ...Bd7 and ...Rc8. White often castles queenside and pushes the h-pawn, so do not waste time.',
    },
    {
      name: 'Alapin: White plays c3',
      from: 'e4 c5',
      moves: `
        c3 White wants to build a centre with d4.
          > d5 / exd5 Attacks e4 at once. After ...Qxd5 White has no Nc3 to chase the queen.
          > e6 / d4 Prepares ...d5. It can turn into an Advance French.
          @ Alapin Variation: Named after Semyon Alapin (1856 to 1923). For years nobody took it seriously. Then world champions picked it up, and the computer Deep Blue used it against Garry Kasparov in 1996.
        Nf6 Attack e4 now. White’s own pawn on c3 stops Nc3 from defending it.
        e5 Chases the knight.
        Nd5 A good square. White cannot kick it with Nc3.
          > Nf3 / Nc6 Develops first and keeps d4 for later.
          > Bc4 / Nb6 Attacks the knight.
        d4 Builds the centre.
        cxd4 Trade before the centre gets too strong.
          > cxd4 / d6 Takes back at once.
          > Qxd4 / e6 Takes with the queen and attacks the d5 knight.
        Nf3 White develops and will take back next move.
          > e6 / cxd4 Supports the knight first.
        Nc6 Develop and press on d4 and e5.
          > Bc4 / Nb6 Attacks the knight before taking on d4.
        cxd4 White has the centre pawns.
        d6 Attack the e5 pawn straight away.
          > Bc4 / Nb6 Attacks the knight and aims at f7.
          > exd6 / Qxd6 Trades pawns. White keeps a lone pawn on d4.`,
      end: 'If Bc4 attacks your knight, play ...Nb6. Trade on e5 and your bishops get room.',
    },
    {
      name: 'Early Bc4',
      from: 'e4 c5',
      moves: `
        Bc4 Common in casual games. White aims at f7.
          > Nc6 / Nf3 Develops first. The pawn goes to e6 soon.
          @ Bowdler Attack: It used to be played at the highest level. Today it is seen mostly in club games, by players hoping to attack f7.
        e6 Shuts that diagonal and prepares ...d5.
          > Qe2 / Nc6 Makes ...d5 harder, because the e-file could open against the king.
          > Nc3 / a6 Covers d5. Black prepares ...b5 instead.
        Nf3 White develops.
          > Nc6 / O-O Develops and keeps ...d5 for later.
          > a6 / a4 Prepares ...b5 to chase the bishop.
        d5 Attacks the bishop and takes the centre.
          > Bb5+ / Bd7 Checks before trading.
        exd5 White trades.
        exd5 Take back with the pawn. The bishop has to move again.
          > Bb3 / Nf6 Steps back instead of checking.
        Bb5+ Check.
          > Bd7 / Bxd7+ Blocks with the bishop and trades it off.
        Nc6 Block with a developing move.
        O-O White castles.
          > Bd6 / d4 Develops the bishop first. Black meets a check on e1 with ...Nge7.
        Nf6 Develop and prepare to castle.
          > d4 / Be7 Opens the centre before Black has castled.
          > Re1+ / Be7 Gives check. Black simply blocks.`,
      end: 'Meet Re1+ with ...Be7, then castle. You have free development and a fair share of the centre.',
    },
  ],
};
