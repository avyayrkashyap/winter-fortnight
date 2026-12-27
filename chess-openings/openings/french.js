export default {
  id: 'french', name: 'French Defence', side: 'b', thumb: 4, view: 10,
  principle: {
    goal: 'Let White take space, then break it down. You want to prove that the big centre is a target.',
    target: 'The d4 pawn. It holds up the pawn on e5, so all your pieces attack it. The b2 pawn is the second target.',
    how: '...e6 supports ...d5. Then ...c5, ...Nc6 and ...Qb6 all pile up on d4.',
    price: 'Your c8 bishop is stuck behind the e6 pawn, and you have less space for a while.',
    they: 'White wants to keep the centre closed and use the extra space to attack on the kingside.',
  },
  history: 'It was already known to the first modern chess writers around 1500. The name comes from 1834, when Paris used it to beat London in a match played by letter.',
  plans: [
    'Attack the d4 pawn with ...c5, ...Nc6 and ...Qb6.',
    'Hit the e5 pawn later with ...f6.',
    'Find a job for the c8 bishop, usually through d7.',
  ],
  watch: 'In the Advance line, the d4 pawn can be poisoned. Before you take it, check whether Bb5+ would uncover an attack on your queen.',
  lines: [
    {
      name: 'Advance: White plays e5',
      moves: `
        e4 White takes the centre.
        e6 Prepares ...d5 with a pawn behind it.
          > d3 / d5 Keeps the centre closed and builds a slow attack on the king.
          @ French Defence: Named after a match played by letter between London and Paris in 1834. The Paris team chose it.
        d4 White takes more space.
        d5 Attacks e4 and asks White to decide.
          > Nd2 / c5 The Tarrasch Variation. It defends e4 and avoids the pin with ...Bb4.
          > Nc3 Defends e4 with the most natural move and keeps the tension.
        e5 White gains space and closes the centre.
          > Bd7 / Nf3 Plans ...Bb5 to trade the passive bishop.
          @ Advance Variation: Common in the early days of the French. Aron Nimzowitsch believed it was White’s best and filled it with new ideas.
        c5 Attack d4, the pawn that holds up e5.
          > Nf3 / Nc6 Develops and lets Black take on d4.
        c3 Supports d4.
          > Qb6 / Nf3 Attacks d4 and b2 straight away.
          > Bd7 / Nf3 Plans ...Bb5 to trade the passive bishop.
        Nc6 Another attacker on d4.
        Nf3 Another defender.
          > Bd7 / Be2 Develops and waits. Viktor Korchnoi made it popular in the 1970s.
          > Nge7 / Bd3 Heads for f5 at once.
        Qb6 Attacks d4 again and eyes b2.
          > a3 / Nh6 Prepares b4 to win space. The masters’ favourite.
        Be2 White gets ready to castle.
          > Nh6 / Bxh6 Goes to f5 by the other road. White can take on h6 and damage the pawns.
        cxd4 Trade now, so the pawn on d4 loses its pawn support.
        cxd4 White takes back.
          > Nh6 / Nc3 The other way to f5. White may take on h6.
        Nge7 This knight is going to f5 to attack d4 once more.
          > Na3 / Nf5 Heads for c2 to support d4.
          > Nc3 / Nf5 Develops and lets Black attack d4 and b2.`,
      end: 'Play ...Nf5 next, then ...Bd7 and ...Rc8. The d4 pawn is your target all game.',
    },
    {
      name: 'Trap: the poisoned d4 pawn',
      from: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6',
      moves: `
        Bd3 Now d4 looks free to take.
          > Bd7 / O-O Prepares to take on d4 for real.
          @ Milner-Barry Gambit: Named after Stuart Milner-Barry, an English master who also led codebreakers at Bletchley Park in the Second World War.
        cxd4 Trade first.
          > O-O / Bd7 Castles and offers the d4 pawn.
        cxd4 White takes back.
          > Nxd4? / Nxd4 Falls into the trap. After ...Qxd4 the check Bb5+ wins the queen.
        Bd7 Do not take d4 yet. After ...Nxd4, Nxd4 Qxd4, the check Bb5+ wins your queen. This move removes that check.
          > O-O / Nxd4 Offers the d4 pawn as a gambit.
          > Nc3 / Nxd4 Offers the same pawn in another order.`,
      end: 'Now you really do threaten to take on d4. White must defend it or give it up.',
    },
    {
      name: 'Classical: White plays Nc3',
      from: 'e4 e6 d4 d5',
      moves: `
        Nc3 Defends e4 and keeps the tension.
          > Bb4 / e5 The Winawer. It pins the knight and leads to sharp, unbalanced games.
          > dxe4 / Nxe4 The Rubinstein. It gives up the centre for a solid game.
        Nf6 Attack e4 a second time.
          > e5 / Nfd7 The Steinitz Variation. It pushes at once and plays f4 next.
          @ Classical French: Wilhelm Steinitz, the first world champion, thought the French was the dullest opening of all. A line in it still carries his name.
        Bg5 Pins your knight.
          > dxe4 / Nxe4 The Burn Variation. It trades first and stays solid.
          > Bb4 / e5 The McCutcheon. It answers a pin with a pin.
        Be7 Breaks the pin.
        e5 Pushes past and attacks the knight.
        Nfd7 Step back. From here the knight supports ...c5.
          > h4 / c5 The Alekhine-Chatard Attack. It offers a pawn to open the h-file.
        Bxe7 Trades bishops.
        Qxe7 Take back with the queen. From e7 it also supports ...c5.
          > f4 / O-O Supports e5 and prepares a kingside attack.
          > Nb5 / Nb6 Attacks the c7 pawn.`,
      end: 'Castle, then play ...c5 to attack the centre. Add ...f6 when you are ready.',
    },
    {
      name: 'Exchange: White takes on d5',
      from: 'e4 e6 d4 d5',
      moves: `
        exd5 White trades and heads for a simple game.
          > Qxd5 / Nc3 Takes with the queen, and loses time when Nc3 attacks it.
          @ Exchange Variation: Howard Staunton recommended it in the 1800s. Garry Kasparov tried it briefly in the early 1990s.
        exd5 Take back. Your c8 bishop is free now.
          > Bd3 / Bd6 Develops the bishop first.
          > c4 / Nf6 Breaks the symmetry and accepts a lone d-pawn.
        Nf3 A normal developing move.
          > Bd6 / c4 Develops the bishop first.
          > Bg4 / h3 Pins the knight at once.
        Nf6 Develop too.
          > Bg5 / Be7 Pins the knight. Black unpins at once.
        Bd3 Aims at h7.
          > Be7 / O-O More modest, but it avoids a pin on the knight.
          > c5 / O-O Unbalances the game.
        Bd6 Aims at h2.
          > Qe2+ / Qe7 Offers a queen trade with check.
        O-O White castles.
        O-O So do you. The position is symmetrical and level.
          > Bg5 / Bg4 Pins the knight. Black can do the same.
          > h3 / h6 Stops ...Bg4.`,
      end: 'Play ...Bg4, ...c6 and ...Nbd7. Even positions are won by the player with the better plan.',
    },
  ],
};
