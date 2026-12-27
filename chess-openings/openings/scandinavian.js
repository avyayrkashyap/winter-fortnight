export default {
  id: 'scandinavian', name: 'Scandinavian', side: 'b', thumb: 2, view: 12,
  principle: {
    goal: 'Remove the e4 pawn on the first move and reach a simple, solid setup in nearly every game.',
    target: 'White’s centre. Your knight and bishop hold e4, so nothing can push there. Later you break with ...c5 against d4.',
    how: '...d5 forces matters. The queen takes back and goes to a5. Then ...c6 and ...Bf5 finish the setup.',
    price: 'Your queen comes out early, so White gains a move by attacking it.',
    they: 'White wants to use that extra move to develop fast and to harass your queen with Bd2 and knight jumps.',
  },
  history: 'It may be the oldest opening on record: it appears in a poem from Valencia, written around 1475. For a long time masters looked down on it. Magnus Carlsen has since used it against the best players in the world.',
  plans: [
    'Aim for the same setup: queen on a5, pawn on c6, bishop on f5, then ...e6.',
    'Bring the c8 bishop out before you play ...e6.',
    'Castle, then look for ...c5 or ...e5 to open the centre.',
  ],
  watch: 'Your queen comes out early, so watch for knight moves that uncover an attack on it. Playing ...c6 gives the queen a way home.',
  lines: [
    {
      name: 'Main line',
      moves: `
        e4 White takes the centre.
        d5 Attack it at once.
          > Nc3 / dxe4 Protects e4 and offers a trade. Black takes and has no problems.
          @ Scandinavian Defence: Perhaps the oldest opening on record. It appears in a game from a poem written in Valencia around 1475.
        exd5 White takes.
          > Nf6 / d4 Develops first and wins the pawn back with the knight.
          > c6 / dxc6 Offers a pawn for quick development.
        Qxd5 Take back with the queen.
          > Nf3 / Bg4 Develops and leaves the queen alone for now.
        Nc3 Develops by attacking your queen.
          > Qd6 / d4 The modern square. Central, but easier to attack.
          > Qd8 / d4 Safe, but it loses time.
          > Qe5+ / Be2 A tempting check. White blocks and soon gains time against the queen.
        Qa5 A safe and active square.
          > Bc4 / Nf6 Aims at f7 early.
          > Nf3 / Nf6 Develops first and plays d4 next.
          > b4 / Qxb4 A gambit that does not quite work.
          @ Main line with 3...Qa5: Viswanathan Anand played the Scandinavian against Garry Kasparov in their 1995 world championship match. He got an excellent position but lost the game.
        d4 White takes the centre.
          > c6 / Nf3 The same setup in another order.
        Nf6 Develop and watch e4 and d5.
          > Bc4 / c6 Develops the bishop first.
        Nf3 A normal developing move.
          > Bf5 / Bd2 Brings the bishop out before ...c6.
          > Bg4 / h3 Pins the knight, but h3 and g4 can chase the bishop.
        c6 Opens the way back for the queen and covers d5 and b5.
          > Ne5 / Be6 Stops ...Bg4 and plans Nc4 to chase the queen.
          > Bd2 / Bf5 Lines up against the queen.
        Bc4 Aims at f7.
          > Bg4 / h3 Pins the knight instead.
        Bf5 Bring the bishop out first, then play ...e6.
          > Bd2 / e6 Prepares a knight jump that uncovers an attack on the queen.
          > Ne5 / e6 Plans g4 to chase the bishop.`,
      end: 'Play ...e6 to blunt the c4 bishop, then ...Nbd7 and ...Be7, and castle.',
    },
    {
      name: 'White sets a discovered attack',
      from: 'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6',
      moves: `
        Bd2 A sly move. When the c3 knight moves, this bishop attacks your queen.
          > Bg4 / Be2 Attacks the white queen first.
        c6 The answer. The queen can now go home to d8.
          > Nf3 / Bf5 Develops first.
        Bc4 White develops and prepares the jump.
          > Qc7 / Nf3 Moves the queen out of danger early.
        Bf5 Keep developing.
          > Nf3 / e6 Develops and keeps the jump for later.
          > Qe2 / e6 Prepares to castle queenside.
        Nd5 There it is. The bishop on d2 attacks your queen.
          > cxd5? / Bxa5 Wins a knight and loses the queen.
        Qd8 Go home. Nothing is lost.
        Nxf6+ White trades with check.
          > gxf6 / Nf3 Keeps the e-pawn and opens the g-file for a rook.
        exf6 Take with the e-pawn. Your kingside stays in one piece and the f8 bishop can come out.
          > Qe2+ / Be7 Gives check. Black blocks and castles next.
          > c3 / Bd6 Supports d4 first.`,
      end: 'Block Qe2+ with ...Be7. If Qf3 attacks your bishop, take the c2 pawn. Then develop and castle kingside.',
    },
    {
      name: 'White pushes past with e5',
      from: 'e4 d5',
      moves: `
        e5 White avoids the trade.
          > c5 / Nf3 Takes space and makes d4 harder. The most popular answer.
        Bf5 The bishop comes out before ...e6. French Defence players would love this.
        d4 Supports e5.
        e6 Solid, and it opens your other bishop.
          > Bd3 / Bxd3 Trades bishops at once.
        Nf3 A normal developing move.
        c5 Attack d4, the pawn that holds up e5.
          > Be2 / Nc6 Develops and castles next.
          > Bb5+ / Nc6 Gives check. Black blocks with a developing move.
        c3 Supports d4.
        Nc6 Another attacker on d4.
          > Be2 / cxd4 Develops and castles next.
          > Bb5 / Qb6 Pins the knight. Black attacks the bishop at once.`,
      end: 'Play ...Qb6 and ...Nge7. This is a Caro-Kann Advance where you have saved a move.',
    },
  ],
};
