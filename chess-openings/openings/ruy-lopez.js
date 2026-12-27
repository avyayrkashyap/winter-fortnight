export default {
  id: 'ruy-lopez', name: 'Ruy Lopez', side: 'w', thumb: 5, view: 5,
  principle: {
    goal: 'Build a strong centre with c3 and d4, and keep Black under pressure for a long time.',
    target: 'The e5 pawn. You attack it with the f3 knight, and you lean on c6, where the knight that defends it stands.',
    how: 'Bb5 puts pressure on c6. Castling and Re1 make e4 safe, and then c3 and d4 can follow.',
    price: 'It takes patience. The bishop moves several times, and Black has many solid setups to choose from.',
    they: 'Black wants to chase the bishop with ...a6 and ...b5, castle, and hold on to e5.',
  },
  history: 'Ruy López de Segura, a Spanish priest, argued for this move in his book of 1561. Few listened for 300 years. It caught on in the mid 1800s and is still the most common choice of masters after 2...Nc6.',
  plans: [
    'Play c3 and then d4, so a pawn can take back and you keep two centre pawns.',
    'Play h3 before d4 to stop the annoying ...Bg4.',
    'Bring the b1 knight round to g3 through d2 and f1.',
  ],
  watch: 'Black’s queenside pawns can trap your bishop on b3. Before you take anything on d4, check whether ...c5 and ...c4 shuts the bishop in.',
  lines: [
    {
      name: 'Closed main line',
      moves: `
        e4 Takes space in the centre and opens the way for your queen and bishop.
        e5 Black claims an equal share of the centre.
        Nf3 Develops a knight and attacks the e5 pawn.
        Nc6 Defends e5 with a developing move.
        Bb5 The Spanish bishop. It leans on the knight that guards e5.
          > d6 / d4 The old Steinitz Defence. Solid but cramped.
          > Bc5 / c3 The Classical Defence. It develops and ignores the pressure.
          > f5 / d3 The Schliemann Gambit. Sharp and risky.
          @ Ruy Lopez: Named after a Spanish priest who studied it in his book of 1561. The move is older than he was: it is in a manuscript from about 1490. It became popular only in the mid 1800s.
        a6 Asks the bishop to decide: trade or retreat.
          > Bxc6 / dxc6 The Exchange Variation. It damages Black’s pawns but gives up a bishop. White cannot win e5 next, because ...Qd4 hits both the knight and e4.
          @ Morphy Defence: Paul Morphy used it in his famous 1858 match against Adolf Anderssen. It has been Black’s main answer ever since.
        Ba4 Keeps the pressure on the knight.
          > b5 / Bb3 Chases the bishop at once. It often leads back to the main line.
        Nf6 Develops and attacks e4.
          > d3 / b5 Protects e4 and avoids a lot of theory.
        O-O Castle and let e4 hang. If Black takes it, you win a pawn back in the centre.
          > b5 / Bb3 Kicks the bishop first and leaves the f8 bishop free to choose its square.
          > Nxe4 / d4 The Open Ruy Lopez. Black takes the pawn, and White opens the centre to win it back.
        Be7 Black gets ready to castle.
          > d3 / b5 Protects e4 quietly.
        Re1 Protects e4, so Bxc6 followed by Nxe5 is now a real threat.
          > d6 / c3 Protects e5 instead of chasing the bishop.
        b5 Chases the bishop to stop that threat.
        Bb3 The bishop lands on the diagonal that points at f7.
          > d6 / c3 The classical setup. Black protects e5 and castles next.
          > O-O / c3 Castles first. It keeps the Marshall Attack in reserve, a gambit with ...d5.
          @ Closed Ruy Lopez: In 1918 Frank Marshall sprang a prepared gambit on José Raúl Capablanca from this position. Capablanca survived the attack and won, but the Marshall Attack is still feared today.`,
      end: 'Black usually plays ...d6 and castles. Play c3 next, then h3 and d4.',
    },
    {
      name: 'Berlin Defence',
      from: 'e4 e5 Nf3 Nc6 Bb5',
      moves: `
        Nf6 The Berlin. Black ignores the bishop and attacks e4.
          > d3 / Bc5 Protects e4 and avoids the famous Berlin endgame.
          @ Berlin Defence: Vladimir Kramnik used it in the 2000 world championship match to draw four times with Black against Garry Kasparov. He won the title.
        O-O Castle first. The e4 pawn will come back to you.
          > Bc5 / c3 Develops and leaves e4 alone.
        Nxe4 Black takes it.
          > d4 / Nd6 The main road. It often leads to an early queen trade and the Berlin endgame.
        Re1 Attacks the knight and lines the rook up with Black’s king.
        Nd6 Retreats and attacks your bishop.
          > a4 / Be7 Leaves the bishop to be taken. After ...Nxb5 axb5 the a-file opens and the other knight is hit, so calm development is better.
        Nxe5 Takes the pawn back. If Black grabs the bishop, Nxc6 is a discovered check that also hits the queen.
          > Nxe5 / Rxe5+ Trades first. White’s rook takes back with check.
          > Nxb5? / Nxc6+ Takes the bishop and loses the queen to a discovered check.
        Be7 Blocks the e-file before that can happen.
          > Bd3 / Nxe5 Keeps the bishop pointed at h7, but it blocks White’s own d-pawn.
        Bf1 The bishop goes home, out of the knight’s reach. It will come out again later.
          > Nxe5 / Rxe5 Trades and heads for a calm game.
          > Nf5 / Nf3 Keeps more pieces on the board and eyes d4.`,
      end: 'Material is level and the game is calm. Play d4 and develop. Your rook already owns the open file.',
    },
    {
      name: 'Trap: Noah’s Ark',
      from: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4',
      moves: `
        d6 A quieter defence of e5.
          > O-O / Bd7 Castles first. Simple and safe.
          > c3 / Bd7 Prepares d4 so that a pawn can take back. It also gives the bishop a way out on c2.
          > Bxc6+ / bxc6 Damages Black’s pawns first, then plays d4.
          @ Modern Steinitz Defence: Named after Wilhelm Steinitz, the first world champion, who liked solid and slightly cramped positions.
        d4 Strikes in the centre straight away.
          > Bd7 / O-O Breaks the pin quietly. No trap and no risk.
          > exd4 / O-O Gives up the centre for simpler play.
        b5 Chases the bishop.
        Bb3 The only comfortable square.
        Nxd4 Black starts trading.
        Nxd4 Take back with the knight.
        exd4 Now Black hopes to see your queen take back.
          > c3 / dxc3 Offers a pawn for quick development. Also a good way out of the trap.
          > Qxd4? / c5 The mistake the trap is waiting for. After ...c5 and ...c4 the bishop is lost.
          @ Noah’s Ark Trap: Nobody knows for sure where the name comes from. Masters fall for it too: Endre Steiner did against Capablanca in Budapest in 1929.
        Bd5 Do not play Qxd4. Then ...c5 hits the queen and ...c4 traps the bishop. Attack the rook on a8 instead.
          > Rb8 / Bc6+ Saves the rook.`,
      end: 'After ...Rb8, play Bc6+ to trade bishops. Then Qxd4 wins the pawn back safely.',
    },
  ],
};
