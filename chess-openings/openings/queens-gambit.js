export default {
  id: 'queens-gambit', name: 'Queen’s Gambit', side: 'w', thumb: 3, view: 7,
  principle: {
    goal: 'Win the centre. When the d5 pawn moves or gets traded, you are ready to push e4.',
    target: 'The d5 pawn. You attack it from c4 and c3, and the pin on g5 ties down one of its defenders.',
    how: 'c4 attacks from the side, the knight and bishop add pressure, and e3 holds it all together.',
    price: 'Hardly anything. You can nearly always win the c4 pawn back. The game is slower, though, and needs a plan.',
    they: 'Black wants to hold d5, find a job for the c8 bishop and free the game with ...c5.',
  },
  history: 'It is mentioned in a manuscript from about 1490. It became common only after the Vienna tournament of 1873, and it ruled the 1920s and 1930s. In 2020 a television series made its name known far outside chess.',
  plans: [
    'Against ...e6, bring the c1 bishop out to g5 before you play e3.',
    'Castle kingside, put a rook on c1 and press down the c-file.',
    'Push e4 when enough pieces support it.',
  ],
  watch: 'In the declined line, Black can leave d5 looking loose with 4...Nbd7. After 5.cxd5 exd5, do not take on d5 with the knight. 6.Nxd5 Nxd5 7.Bxd8 Bb4+ costs you a piece.',
  lines: [
    {
      name: 'Declined',
      moves: `
        d4 Takes the centre with a pawn your queen already protects.
          > d5 Mirrors White and stops e4.
          > Nf6 Stops e4 with a piece and keeps Black’s plans hidden.
          > e6 / c4 Flexible. It can turn into a French or a Queen’s Gambit.
          > f5 / g3 The Dutch Defence. It grabs e4 and plays for a kingside attack, at the cost of a weaker king.
          @ Queen’s Pawn: Out of fashion in the early centuries of chess. It caught on after the 1870s and ruled the top tournaments of the 1920s and 1930s.
        d5 Black does the same and stops e4.
          > c4 The Queen’s Gambit. It attacks d5 from the side.
          > Bf4 The London System. The same solid setup against almost anything.
          > Nf3 / Nf6 Develops first. It can still become a Queen’s Gambit or a London.
        c4 The gambit. It attacks d5 from the side.
          > c6 / Nf3 The Slav Defence. It holds d5 and keeps the c8 bishop free.
          > Nf6 / cxd5 Natural but not best. White trades, and Black’s centre pawn is gone.
          > e5 / dxe5 The Albin Countergambit. A tricky pawn offer.
          @ Queen’s Gambit: Mentioned in a manuscript from about 1490, so it is one of the oldest openings. It became common only after the Vienna tournament of 1873.
        e6 Holds d5 with a pawn, but shuts in the c8 bishop.
          > Nf3 / Nf6 Develops the other knight first.
          > cxd5 / exd5 Trades early and fixes the pawns.
          @ Queen’s Gambit Declined: In the 1927 world championship, Alekhine and Capablanca played it in 32 of their 34 games.
        Nc3 Attacks d5 again.
          > c6 / Nf3 A very solid triangle of pawns.
          > Be7 / cxd5 A clever waiting move that stops Bg5.
          > c5 / cxd5 The Tarrasch Defence. Black accepts a lone d-pawn and gets active pieces.
        Nf6 Defends d5 again.
          > cxd5 / exd5 The Exchange Variation. It leads to a slow squeeze on the queenside.
          > Nf3 / Be7 Keeps both Bf4 and Bg5 possible.
        Bg5 Pins the knight that guards d5.
          > Nbd7 / e3 Sets the Elephant Trap. Taking twice on d5 would cost White a piece.
          > c6 / e3 Props up d5 again and may take on c4 next.
        Be7 Breaks the pin.
          > Nf3 / h6 Develops first. It nearly always comes to the same position.
          > cxd5 / Nxd5 Trades to simplify the centre first.
        e3 Supports d4 and opens the f1 bishop. The other bishop is already out.
          > h6 / Bh4 Asks the bishop where it wants to go.
          > Nbd7 / Nf3 Develops and prepares ...c5.
        O-O Black’s king is safe.
          > Rc1 / h6 Puts the rook on the c-file early.
          > Qc2 / c5 Points at h7 and supports e4.
        Nf3 Develops and gets ready to castle.
          > h6 / Bh4 Asks the bishop a question. White usually keeps the pin.
          > Nbd7 / Rc1 The Orthodox Defence. Solid and slightly passive.
          > b6 / cxd5 Plans to put the c8 bishop on b7.`,
      end: 'Play Rc1 and Bd3, then castle. Black will look for ...c5 to free the position.',
    },
    {
      name: 'Accepted',
      from: 'd4 d5 c4',
      moves: `
        dxc4 Black takes the pawn and gives up the centre for now.
          > Nf3 / Nf6 Stops ...e5 first, then takes c4 back.
          > e4 / e5 Grabs the whole centre. Black hits back at once with ...e5.
          @ Queen’s Gambit Accepted: Known since the 1400s. For centuries Black tried to keep the pawn. Better ideas arrived with the 1886 match between Steinitz and Zukertort.
        e3 Opens the bishop so it can take on c4. There is no hurry.
          > e5 / Bxc4 Strikes back in the centre. White simply takes c4.
          > e6 / Bxc4 Quiet, and it usually leads back to the main line.
        Nf6 Black develops instead of clinging to the pawn.
          > Nf3 / e6 Develops first. The pawn on c4 is not going anywhere.
        Bxc4 The pawn is back, and the bishop is on a good diagonal.
          > a6 / Nf3 Prepares ...b5 to win time against the bishop.
          > c5 / Nf3 Attacks d4 before playing ...e6.
        e6 Blunts your bishop and opens Black’s own.
        Nf3 Develops and gets ready to castle.
          > a6 / O-O Prepares ...b5 first.
        c5 Attacks your d4 pawn.
          > Qe2 / a6 Supports e4 before castling.
        O-O King first. The centre can wait a move.
          > Nc6 / Qe2 Develops and adds pressure on d4.
          > cxd4 / exd4 Gives White a lone d-pawn. White gets active pieces, Black gets a target.
        a6 Prepares ...b5 to chase your bishop.
          > dxc5 / Bxc5 Heads for an early queen trade and a calm endgame.
          > Bb3 / Nc6 Steps back before ...b5 comes.
          > a4 / Nc6 Stops ...b5, but weakens the b4 square.`,
      end: 'Meet ...b5 by dropping the bishop to b3 or d3. Then Qe2 and Rd1 support the centre.',
    },
    {
      name: 'Trap: Black clings to the pawn',
      from: 'd4 d5 c4 dxc4 e3',
      moves: `
        b5? Tries to keep the extra pawn. It cannot be held.
          @ The trap from 1604: Alessandro Salvio pointed this trap out in 1604. People still fall for it.
        a4 Attacks the pawn that holds everything together.
          > b4 / Bxc4 Gives the pawn back. The best Black can do now.
        c6? Supports b5, but it opens the long diagonal to a8.
        axb5 Open it up.
          > Bb7 / bxc6 Accepts the loss of a pawn instead of a piece.
        cxb5? Black takes back, and the long diagonal is now empty.
        Qf3 The queen looks straight at the rook on a8.
          > Nc6 / Qxc6+ Gives up the knight to save the rook.`,
      end: 'Black must lose a piece. The best try is ...Nc6, and you simply take the knight with check.',
    },
  ],
};
