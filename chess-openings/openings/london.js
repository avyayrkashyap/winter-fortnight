export default {
  id: 'london', name: 'London System', side: 'w', thumb: 3, view: 13,
  principle: {
    goal: 'Reach a solid position you know well in almost every game, then build an attack on the king from it.',
    target: 'First the e5 square. A knight there, backed by your bishop on g3, ties Black down. Then h7, once your other bishop reaches d3.',
    how: 'The bishop comes out before e3 closes it in. Pawns on c3, d4 and e3 form a wall, and the knights go to d2 and f3.',
    price: 'You do not test Black early. With good moves Black gets an equal game.',
    they: 'Black wants to hit d4 with ...c5, attack b2 with ...Qb6 and trade off your strong bishop.',
  },
  history: 'James Mason was the first master to play it regularly, in the 1880s. It got its name from the London tournament of 1922. For decades it was seen as a bit dull. Now it is a club favourite, and it has won a game in a world championship match.',
  plans: [
    'Aim for Bf4, e3, c3, Nd2, Ngf3 and Bd3 in most games.',
    'Put a knight on e5 and support it with f4.',
    'Castle kingside and point the bishop and queen at h7.',
  ],
  watch: 'An early ...Qb6 attacks b2. Answer with Qb3. Also keep a retreat square for the f4 bishop, because ...Nh5 or ...Bd6 will come.',
  lines: [
    {
      name: 'Standard setup',
      moves: `
        d4 Takes the centre with a pawn your queen already protects.
        d5 Black does the same and stops e4.
        Bf4 The London bishop. Get it out before e3 locks it in.
          > e6 / e3 Solid, but it shuts in the c8 bishop.
          > Bf5 / e3 Copies White’s bishop.
          @ London System: Named after the London tournament of 1922, where it was played seven times. James Mason had been using it since the 1880s.
        Nf6 A normal developing move.
          > Nf3 / c5 Develops first and plays e3 next.
        e3 Supports d4 and opens the f1 bishop.
          > e6 / Nf3 Solid and quiet. Black plans ...Bd6 to trade bishops.
          > Bf5 / c4 Mirrors White’s bishop. White tests it with c4 and Qb3, because b7 is loose.
          > g6 / Nf3 Puts the bishop on g7 instead.
        c5 Attacks d4.
          > Nf3 / Nc6 Develops first. The c-pawn can move later.
          > dxc5 / e6 Takes the pawn and makes Black spend time winning it back.
        c3 Finishes the pawn triangle. If Black takes on d4, a pawn takes back.
          > Qb6 / Qb3 Attacks b2 at once.
          > e6 / Nd2 Develops the other bishop first.
        Nc6 Adds pressure on d4.
          > Nf3 / Qb6 Develops the king’s knight first. Black can use the moment to attack b2.
        Nd2 This knight goes here so the other one can use f3.
          > Bf5 / Ngf3 The masters’ favourite. The bishop comes out before ...e6 closes the door.
          > cxd4 / exd4 Trades first. White looks at e5, Black at the queenside.
        e6 Opens Black’s dark-squared bishop.
          > Bd3 / Bd6 Points at h7 and lets the other knight wait.
        Ngf3 Now both knights watch e5.
          > cxd4 / exd4 Opens the position before castling.
          > Be7 / Bd3 Avoids the bishop trade.
          > Nh5 / Bg5 Hunts the bishop.
        Bd6 Offers to trade your best bishop.
          > dxc5 / Bxc5 Takes the pawn and prepares e4.
        Bg3 Let Black do the trading. If they take, hxg3 opens the h-file for your rook.
          > O-O / Bd3 Castles and waits for White to commit.
          > Bxg3 / hxg3 Trades, and opens the h-file for White’s rook.
          @ The London at the top: Ding Liren won the sixth game of the 2023 world championship with the London. Magnus Carlsen has used it often.`,
      end: 'Play Bd3, castle, and put a knight on e5. Then look for an attack on h7.',
    },
    {
      name: 'Against an early ...Qb6',
      from: 'd4 d5 Bf4',
      moves: `
        c5 Attacks d4 at once.
        e3 Supports d4 and opens the f1 bishop.
          > cxd4 / exd4 Trades at once to fix the centre.
          > Nf6 / c3 Develops and leads back to the standard setup.
        Nc6 Adds pressure on d4.
          > Nf3 / Nf6 Develops first and leaves d4 to the pieces.
        c3 Finishes the pawn triangle.
          > Nf6 / Nd2 Leads back to the standard setup.
          > Bf5 / Qb3 Copies White’s bishop. Then Qb3 hits both b7 and d5.
        Qb6 Attacks b2, which your bishop left behind.
          > Qc2 / Nf6 Protects b2 and avoids the queen trade.
        Qb3 Protects b2 and offers a queen trade.
          > Bf5 / dxc5 Develops and leaves the queens facing each other.
          > Qxb3 / axb3 Trades queens and opens the a-file for White’s rook.
        c4 Takes space by attacking your queen.
          > Qxb6 / axb6 Trades queens, but gives Black the open a-file.
        Qc2 A good square. It protects b2 and supports e4 later.
          > e5 / Bxe5 A clever pawn offer. After Bxe5 Black plays ...Bf5 and gains time against the queen.
          > Bf5? / Qxf5 Often played, because it seems to win a move. But White can take: after Qxf5 Qxb2 Qxd5 the black queen wins the rook on a1 and then struggles to get out.`,
      end: 'If ...Bf5 attacks the queen, step back to c1. Then chip at c4 with b3 and prepare e4 with Nd2.',
    },
    {
      name: 'Against ...g6 setups',
      from: 'd4',
      moves: `
        Nf6 Black waits to see your plan.
          > c4 The main move. It takes space before Black can play ...d5.
          > Bf4 The London System. The same solid setup against almost anything.
          > Nf3 / d5 Develops and keeps c4 or Bf4 for later.
          @ Indian Defence: Named after the openings of Moheschunder Bannerjee, an Indian master who played John Cochrane in the mid 1800s. The name first appeared in print in 1884.
        Bf4 The same bishop move works here too.
          > d5 / e3 Leads to the standard London.
          > e6 / e3 Flexible. Black decides later between ...d5 and ...b6.
          > c5 / e3 Attacks d4 at once.
        g6 Black will put the bishop on g7.
          > Nc3 / d5 Threatens e4. Black should answer with ...d5.
          > Nf3 / Bg7 Develops first and plays e3 next.
        e3 Supports d4 and opens the f1 bishop.
        Bg7 The bishop takes the long diagonal.
          > h3 / O-O Makes a home on h2 for the bishop first.
        Nf3 Develops and watches e5.
          > d6 / Be2 Prepares ...e5 before castling.
        O-O Black’s king is safe.
          > h3 / d6 Makes a home on h2 for the bishop first.
          > Nbd2 / d6 Prepares e4.
        Be2 A modest square. On d3 the bishop would run into the g6 pawn.
          > c5 / c3 Attacks d4 from the side.
          > d5 / O-O Stops c4 and e4, but the g7 bishop then has less to do.
        d6 Prepares ...e5.
          > O-O / Nbd7 Castles first. Black can also hunt the bishop with ...Nh5.
          > h3 / c5 Makes a home on h2 for the bishop.
        h3 Makes a home on h2, so ...Nh5 cannot trap your bishop.
          > c5 / c3 Attacks d4 from the side.
          > Nbd7 / O-O Prepares ...e5.
          > b6 / O-O Puts the other bishop on b7.`,
      end: 'Castle, then play c4 or c3 and Nbd2. Black wants ...e5, so keep pieces watching that square.',
    },
  ],
};
