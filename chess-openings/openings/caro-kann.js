export default {
  id: 'caro-kann', name: 'Caro-Kann', side: 'b', thumb: 4, view: 14,
  principle: {
    goal: 'Challenge e4 without making any weakness, and get the c8 bishop into the game before the door closes.',
    target: 'The d4 pawn. You will attack it with ...c5, and your knight on d7 already supports that push and guards e5.',
    how: '...c6 supports ...d5. After the trade on e4 the bishop comes to f5, and only then do you play ...e6.',
    price: '...c6 takes the best square away from your b8 knight, and you start a little slower than White.',
    they: 'White wants to chase your bishop with h4 and h5, and to use the extra space.',
  },
  history: 'Horatio Caro of England and Marcus Kann of Austria analysed it together in 1886. Capablanca, Botvinnik, Petrosian and Karpov, all world champions, trusted it with Black.',
  plans: [
    'Bring the c8 bishop to f5 or g4 before you play ...e6.',
    'Attack White’s centre with ...c5 later on.',
    'Trade pieces without fear. Your pawn structure holds up well in endgames.',
  ],
  watch: 'If you ever choose 4...Nd7 in the Classical line, look out for 5.Qe2. Then 5...Ngf6 allows 6.Nd6, which is checkmate.',
  lines: [
    {
      name: 'Classical',
      moves: `
        e4 White takes the centre.
        c6 Prepares ...d5 and leaves the c8 bishop’s path open.
          > Nc3 / d5 The Two Knights setup. White develops first and holds d4 back.
          > Nf3 / d5 Also develops first.
          @ Caro-Kann: Named after Horatio Caro and Marcus Kann, who analysed it in 1886. A year earlier Kann had beaten Jacques Mieses with it in 24 moves.
        d4 White takes more space.
        d5 Attacks e4.
          > Nd2 / dxe4 Comes to the same position as Nc3 after the trade on e4.
          > f3 / e6 The Fantasy Variation. It holds the centre with a pawn.
          > Nc3 Defends e4 with the most natural move.
        Nc3 Defends e4.
          > g6 / Nf3 Prepares ...Bg7 and keeps the tension.
        dxe4 Take. White’s knight will have to come and get the pawn.
        Nxe4 White takes back.
          > Nd7 / Nf3 Prepares ...Ngf6, so that a knight can take back. Long linked with Anatoly Karpov.
          > Nf6 / Nxf6+ Offers a trade and accepts doubled pawns.
          @ Classical Variation: Also called the Capablanca Variation, after the Cuban world champion.
        Bf5 The bishop comes out and attacks the knight.
          > Nc5 / b6 Attacks b7. Black kicks the knight away.
        Ng3 The knight attacks your bishop back.
        Bg6 Step back and stay on the diagonal.
          > Nf3 / Nd7 Develops and plans Ne5.
          > Bc4 / e6 Aims at e6 and f7.
        h4 Threatens h5, which would trouble your bishop.
          > h5 / Nh3 Stops the pawn, but gives White the g5 square.
        h6 Makes a hole on h7 for the bishop. Do not skip this.
          > h5 / Bh7 Pushes at once. The black bishop drops to h7.
        Nf3 Plans Ne5 to attack the bishop again.
          > e6 / Ne5 Allows Ne5. Playable, but it needs care.
        Nd7 Covers e5 and stops that plan.
          > h5 / Bh7 Gains space on the kingside.
          > Bd3 / Bxd3 Trades bishops at once.`,
      end: 'When h5 comes, drop the bishop to h7. Then play ...e6 and ...Ngf6, and castle.',
    },
    {
      name: 'Advance: White plays e5',
      from: 'e4 c6 d4 d5',
      moves: `
        e5 White gains space.
          > c5 / dxc5 Hits the centre at once. Botvinnik tried it in his 1961 match with Tal.
          @ Advance Variation: It had a poor name after Capablanca crushed Nimzowitsch in it in New York in 1927. New attacking ideas for White brought it back.
        Bf5 Bring the bishop out before you close the door with ...e6.
          > h4 / h5 Made popular by Mikhail Tal. It threatens g4, which would trap the bishop.
          > Nc3 / e6 Prepares g4 and a quick attack.
        Nf3 A calm developing move.
        e6 Now the pawn can move, because the bishop is outside.
        Be2 White gets ready to castle.
          > Nd7 / O-O Develops first and keeps ...c5 for later.
          > Ne7 / O-O Brings the knight out behind the pawns.
          @ Short Variation: The English grandmaster Nigel Short made this calm setup popular in the 1990s.
        c5 Attack d4. It costs a second pawn move, and it is worth it.
          > Be3 / cxd4 The main move. It covers d4 and dares Black to go after b2.
          > c3 / Nc6 Supports d4 with a pawn.
        O-O White castles.
        Nc6 Another attacker on d4.
          > c3 / Bg4 Supports d4 with a pawn.
          > Be3 / cxd4 Covers d4 with a piece.`,
      end: 'Keep up the pressure on d4 with ...Bg4, and bring the g8 knight out through e7.',
    },
    {
      name: 'Exchange: White takes on d5',
      from: 'e4 c6 d4 d5',
      moves: `
        exd5 White trades.
        cxd5 Take back towards the centre.
          > c4 / Nf6 The Panov Attack. It opens the game and accepts a lone d-pawn.
        Bd3 Stops your bishop from using f5.
          > Nf6 / c3 Develops the other knight first.
          @ Fischer’s choice: Bobby Fischer used this quiet setup against Tigran Petrosian in Belgrade in 1970, in the match between the Soviet Union and the rest of the world, and won.
        Nc6 Develops and attacks d4.
        c3 Supports d4.
          > Qc7 / Ne2 Stops Bf4.
          > g6 / Nf3 Prepares ...Bf5 to trade bishops.
        Nf6 Develops and covers e4.
          > h3 / e5 Stops ...Bg4, but gives Black time for ...e5.
          > Nf3 / Bg4 Develops and allows the pin.
        Bf4 White’s bishop takes a good diagonal.
          > g6 / Nf3 Prepares ...Bf5 instead.
        Bg4 Since f5 is covered, use g4. The bishop is out before ...e6.
          > Qb3 / Qd7 Attacks b7 and d5.
          > Nf3 / e6 Develops and accepts the pin.`,
      end: 'If Qb3 attacks b7, answer with ...Qd7. Then play ...e6 and ...Bd6 to trade bishops.',
    },
  ],
};
