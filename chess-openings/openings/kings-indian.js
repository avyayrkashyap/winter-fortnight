export default {
  id: 'kings-indian', name: 'King’s Indian Defence', side: 'b', thumb: 6, view: 16,
  principle: {
    goal: 'Give White the centre, then strike it with ...e5 and turn the game into a race against the king.',
    target: 'White’s king on g1. Once the centre is closed your pawns go to f5 and f4, and your pieces follow them.',
    how: 'The g7 bishop and quick castling make you safe. ...d6 and ...e5 claim your share, and after d5 your pieces swing to the kingside.',
    price: 'White gets more space and a strong attack on the queenside. If your attack fails, you can end up worse.',
    they: 'White wants to push c5 and break through on the queenside before your attack arrives.',
  },
  history: 'Until the mid 1930s most masters thought it was bad for Black. Boleslavsky, Bronstein and Konstantinopolsky changed that. Later it became a main weapon of Bobby Fischer and Garry Kasparov.',
  plans: [
    'When White closes the centre with d5, move the f6 knight and push ...f5.',
    'Attack on the kingside while White attacks on the queenside.',
    'Keep the g7 bishop. It guards your king and wakes up when the centre opens.',
  ],
  watch: 'Do not worry when White takes on e5 and trades queens. The e5 pawn is protected by a tactic: ...Nxe4 wins it back.',
  lines: [
    {
      name: 'Classical',
      moves: `
        d4 White takes the centre.
        Nf6 Develops and stops e4 for now.
        c4 White takes more space.
          > e6 / Nc3 The road to the Nimzo-Indian and the Queen’s Indian.
          > c5 / d5 The Benoni. It attacks d4 and invites White to push.
        g6 Prepares the bishop’s home on g7.
          > Nf3 / Bg7 Develops first.
          > g3 / Bg7 The Fianchetto. A calm bishop that faces Black’s along the diagonal.
        Nc3 Prepares e4.
          > d5 / cxd5 The Grünfeld. It lets White build a centre, then attacks it.
        Bg7 The bishop takes the long diagonal.
          > Nf3 / O-O Develops and keeps e4 for later.
          @ King’s Indian Defence: Until the mid 1930s it was thought to be bad. Three Soviet players, Boleslavsky, Bronstein and Konstantinopolsky, showed how strong it is. Fischer and Kasparov made it famous.
        e4 White has a big centre. That is fine.
          > O-O / Nf3 Castles first and dares White to push e5.
        d6 Stops e5 and prepares your own ...e5.
          > Be2 / O-O Keeps the knight flexible and can play Bg5 next.
          > f4 / O-O The Four Pawns Attack. A huge centre, but it can collapse.
        Nf3 A normal developing move.
        O-O King first, then the counterattack.
          > h3 / e5 Stops ...Bg4 and ...Ng4.
        Be2 White gets ready to castle.
          > Nbd7 / O-O Prepares ...e5 with a piece.
          > Bg4 / Be3 Trades the bishop for the knight that guards d4.
        e5 Now hit the centre.
          > d5 / a5 Closes the centre at once. The system of Tigran Petrosian, world champion in the 1960s.
          > Be3 / Ng4 Keeps the tension in the centre.
        O-O White castles.
          > exd4 / Nxd4 Opens the diagonal for the g7 bishop.
          > Na6 / Be3 Heads for c5.
        Nc6 Adds pressure on d4 and asks White to decide.
          > Be3 / Ng4 Keeps the centre open.
          > dxe5 / dxe5 Trades and simplifies.
        d5 White closes the centre and chases the knight.
        Ne7 The knight heads for the kingside, where you will attack.
          > b4 / Nh5 The Bayonet Attack, introduced by Viktor Korchnoi in the 1970s. White races on the queenside.
          > Ne1 / Nd7 Heads for d3 to support c5.
          > Nd2 / a5 Supports c4 and prepares c5.
          @ Mar del Plata Variation: Named after the Argentine city where Najdorf and Gligorić played it in 1953.`,
      end: 'Move the f6 knight to d7, then push ...f5. White will come on the other side with c5.',
    },
    {
      name: 'White grabs the e5 pawn',
      from: 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5',
      moves: `
        dxe5 White thinks this wins a pawn.
        dxe5 Take back.
        Qxd8 Trades queens to remove a defender.
        Rxd8 Your rook lands on the open file.
          > Bg5 / Re8 The better choice. It pins the knight to the rook.
          > Nd5 / Nxd5 Attacks c7.
        Nxe5 White takes the pawn.
        Nxe4 The point. Your knight moves away and the g7 bishop attacks the knight on e5.
          > Nxe4 / Bxe5 Takes the knight, and Black takes the other one.`,
      end: 'After Nxe4 Bxe5, material is level and your pieces are active.',
    },
    {
      name: 'Sämisch: White plays f3',
      from: 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6',
      moves: `
        f3 Builds a wall behind e4. White may attack on the kingside.
          @ Sämisch Variation: Friedrich Sämisch developed it in the 1920s.
        O-O Castle as usual.
          > Bg5 / c5 Pins the knight, which makes ...e5 harder.
        Be3 White prepares Qd2.
          > c5 / Nge2 Offers a pawn to open the long diagonal.
          > Nc6 / Nge2 Prepares ...a6 and ...b5.
        e5 The same strike in the centre.
          > d5 / Nh5 Closes the centre.
          > Nge2 / c6 Keeps the tension in the centre.`,
      end: 'If White plays d5, go ...Nh5 and ...f5. If White trades on e5 and then queens, you are comfortable.',
    },
    {
      name: 'Against the London',
      from: 'd4 Nf6',
      moves: `
        Bf4 White plays the London setup.
        g6 Your setup does not change.
        e3 Supports d4.
        Bg7 The bishop takes the long diagonal.
        Nf3 Watches e5.
        O-O Castle.
        Be2 White gets ready to castle.
        d6 Covers e5 and prepares your own ...e5.
        O-O White castles.
          > Nh5 / Bg5 Hunts the London bishop at once.
          > c5 / c3 Attacks d4 from the side.
        Nbd7 Supports ...e5. That push will attack White’s bishop.
          > h3 / b6 Makes a home on h2 for the bishop.`,
      end: 'Prepare ...e5 with ...Qe8. When it lands, it gains time on the f4 bishop.',
    },
  ],
};
