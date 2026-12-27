export default {
  id: 'kings-gambit', name: 'King’s Gambit', side: 'w', thumb: 3, view: 11,
  principle: {
    goal: 'Swap a wing pawn for control of the centre and a fast attack on the king.',
    target: 'First the pawn on f4, then the f7 square behind it. Once you castle, the f-file leads your rook straight there.',
    how: 'f4 pulls the e5 pawn out of the centre. Nf3 keeps you safe from a check on h4. Then d4 takes the centre.',
    price: 'A pawn, and some safety. Your own king has lost the pawn on f2.',
    they: 'Black wants to keep the extra pawn with ...g5, or give it back with ...d5 to catch up in development.',
  },
  history: 'This was the great attacking opening of the 1800s. Howard Staunton’s handbook of 1847 gave it 109 pages. It faded as players learned to defend, but Spassky, Tal and even Fischer still used it.',
  plans: [
    'Take the centre with d4 while Black spends time on the f4 pawn.',
    'Point the bishop at f7 from c4.',
    'Castle kingside so the rook works on the f-file.',
  ],
  watch: 'Your own king is loose too. Always ask whether ...Qh4+ is coming. An early Nf3 stops it.',
  lines: [
    {
      name: 'Accepted: Black holds the pawn',
      moves: `
        e4 Takes space in the centre and opens the way for your queen and bishop.
        e5 Black claims an equal share of the centre.
        f4 The gambit. You offer a pawn to remove Black’s hold on the centre.
          > Nc6 / Nf3 Develops and leaves f4 for later.
          > d6 / Nf3 Solid, but it shuts in the f8 bishop.
          @ King’s Gambit: The favourite attacking opening of the 1800s. The Immortal Game, won by Adolf Anderssen in 1851, was a King’s Gambit.
        exf4 Black accepts.
          > Bc4 / Nf6 The Bishop’s Gambit. It allows ...Qh4+ and trusts the king to survive on f1. The Immortal Game went this way.
        Nf3 Develops and stops ...Qh4+.
          > d6 / d4 Fischer’s Defence. It stops Ne5 and keeps ...g5 for the next move.
          > d5 / exd5 Gives the pawn back for quick and easy development.
          > Nf6 / e5 Attacks e4. After e5 the knight goes to h5 and guards f4.
        g5 Protects f4 and plans ...g4 to kick your knight.
          > Bc4 / g4 Aims at f7 and lets the pawns come. After ...g4 White can even give up the knight.
          > Nc3 / Nc6 Develops first and keeps h4 for later.
        h4 Attacks the pawns now, before ...h6 makes them solid.
          > h6? / hxg5 Tries to hold the chain, but the h-pawn is pinned to the rook on h8. White just wins the pawn on g5.
        g4 Pushes past and attacks your knight.
          > Ng5? / h6 The Allgaier Gambit. After ...h6 the knight must take on f7 and is lost. Exciting, but unsound.
        Ne5 Jumps to the centre and attacks g4.
          > d6 / Nxg4 Kicks the knight at once and gives the g4 pawn back.
          > Qe7 / d4 Attacks the knight and lines up against e4.
          @ Kieseritzky Gambit: Lionel Kieseritzky made it popular in the 1840s. He is also remembered as the player who lost the Immortal Game.
        Nf6 Protects g4 and attacks e4.
          > Bc4 / d5 Attacks f7. Black blocks with ...d5.
          > Nxg4 / Nxe4 Takes a pawn back at once.
        d4 Takes the centre and opens the c1 bishop towards f4.
        d6 Chases your knight.
        Nd3 Steps back and attacks f4 a second time.
          > Nxe4 / Bxf4 Takes the centre pawn. White takes f4 in return.
          > Nc6 / c3 Develops and attacks d4.
          @ Spassky against Fischer, 1960: Boris Spassky beat Bobby Fischer from this position in Mar del Plata. Fischer then wrote an article called “A Bust to the King’s Gambit” and claimed the opening loses by force.`,
      end: 'If Black takes on e4, you take on f4. The game is wide open, so develop quickly and do not chase pawns.',
    },
    {
      name: 'Black hits back with ...d5',
      from: 'e4 e5 f4',
      moves: `
        d5 Black strikes in the centre instead of holding a pawn.
          > fxe5? / Qh4+ Greedy. The check wins White’s rook in the corner or gives mate.
          @ Falkbeer Countergambit: Named after the Austrian master Ernst Falkbeer, who played it against Anderssen in 1851.
        exd5 Take it.
          > e4 / d3 The original idea. Black grabs space and cramps White’s knight.
          > c6 / Nc3 Offers another pawn to open lines.
        exf4 Black takes too.
        Nf3 The same rule as always: stop ...Qh4+.
          > Bd6 / Nc3 Develops and holds on to f4.
        Nf6 Attacks your d5 pawn.
          > Bb5+ / c6 Gives check to slow down Black’s castling.
          > c4 / c6 Holds d5 with a pawn.
        Bc4 Develops and protects d5.
          > Bd6 / O-O Develops, protects f4 and gets ready to castle.
        Nxd5 Wins the pawn back.
          > Bxd5 / Qxd5 Trades, so that Nc3 can attack the queen.
        O-O Your king is safe and the rook now looks down the f-file.
          > Be6 / Bb3 Protects the knight on d5.
          > Be7 / d4 Gets ready to castle.`,
      end: 'Play d4 next and go after the f4 pawn. Your pieces come out easily.',
    },
    {
      name: 'Declined with ...Bc5',
      from: 'e4 e5 f4',
      moves: `
        Bc5 Declines the pawn. The bishop covers g1, so you cannot castle yet.
          > fxe5? / Qh4+ The mistake Black is hoping for. The queen wins a rook or gives mate.
          > Nc3 / d6 Develops first. Nf3 usually follows.
        Nf3 Do not take on e5. After fxe5 Qh4+ you lose a rook or get mated.
          > exf4? / d4 Too late to take now. White builds a huge centre and attacks the bishop.
        d6 Protects e5.
          > Nc3 / Nf6 Develops simply instead of preparing d4.
          > Bc4 / Nf6 Aims at f7 before anything else.
        c3 Prepares d4 to push the bishop back.
          > Bb6 / d4 Steps back before d4 arrives.
          > Bg4 / fxe5 Pins the knight that supports d4.
        Nf6 Attacks e4.
          > fxe5 / dxe5 Trades pawns first.
        d4 Gains time by attacking the bishop.
          > Bb6 / fxe5 Keeps the tension and the bishop.
        exd4 Black trades.
        cxd4 Now you have two pawns side by side in the centre.
          > Bb6 / Nc3 Steps back and aims at d4.
          > Bb4+ / Bd2 Gives check to trade bishops.`,
      end: 'If the bishop checks on b4, block with Bd2. If it drops to b6, play Nc3 to hold e4.',
    },
  ],
};
