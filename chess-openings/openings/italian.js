export default {
  id: 'italian', name: 'Italian Game', side: 'w', thumb: 5, view: 11,
  principle: {
    goal: 'Finish developing before Black does, then open the centre with d4 while your king is already safe.',
    target: 'The f7 pawn. Only the king protects it, and your bishop looks straight at it. Your knight can join in later.',
    how: 'The knight attacks e5, the bishop aims at f7, and c3 prepares d4. Every move does one of those jobs.',
    price: 'Not much, but if you play slowly Black gets an equal and solid game.',
    they: 'Black wants to castle, hold the e5 pawn and break with ...d5 at the right moment.',
  },
  history: 'The Italian Game was the main opening of the first modern masters, from Damiano around 1512 to Greco around 1620. The Ruy Lopez pushed it aside around 1900. It came back after the year 2000, when the Berlin Defence made the Ruy Lopez harder to win with and top players went looking for something else.',
  plans: [
    'Castle, then play Re1 to support the e4 pawn.',
    'Build with c3 and d3, and push d4 when your pieces are ready.',
    'Bring the b1 knight round to g3 through d2 and f1. It eyes the black king from there.',
  ],
  watch: 'If Black plays 3...Nd4, the e5 pawn is bait. After 4.Nxe5 Qg5 the queen hits your knight and g2. Play 4.Nxd4 instead.',
  lines: [
    {
      name: 'Quiet main line',
      moves: `
        e4 Takes space in the centre and opens the way for your queen and bishop.
          > c5 The Sicilian Defence. It fights for d4 from the side and leads to unbalanced games.
          > e6 The French Defence. It prepares ...d5 with a pawn behind it.
          > c6 The Caro-Kann. It also prepares ...d5, but keeps the c8 bishop free.
          > d5 The Scandinavian. It attacks the e4 pawn at once.
          > e5 The classical answer. Black claims an equal share of the centre.
          @ King’s Pawn: The oldest and most popular first move. The earliest known book on modern chess, from about 1490, already opens this way, and Bobby Fischer swore by it.
        e5 Black claims an equal share of the centre.
          > Nf3 Develops and attacks e5. The most popular move by far.
          > f4 The King’s Gambit. It offers a pawn to pull the e5 pawn away.
          > Nc3 / Nf6 The Vienna Game. It protects e4 first and often plays f4 next.
          > Bc4 / Nf6 The Bishop’s Opening. It aims at f7 before the knight comes out.
          @ Open Game: The name for games where both king’s pawns meet in the middle. Most of the famous attacking games of the 1800s started here.
        Nf3 Develops a knight and attacks the e5 pawn at the same time.
          > Nf6 / Nxe5 Petrov’s Defence. It attacks e4 instead of defending e5.
          > d6 / d4 The Philidor Defence. Solid, but it shuts in the f8 bishop.
          > f6? / Nxe5 It looks natural, but it opens the king up. After Nxe5 fxe5 the check Qh5+ is crushing.
          @ King’s Knight Opening: The priest Ruy Lopez argued in 1561 that Black should answer with 2...d6, just to avoid the bishop coming to b5.
        Nc6 Defends e5 with a developing move.
          > Bc4 The Italian Game. It aims at f7.
          > Bb5 The Ruy Lopez. It leans on the knight that defends e5.
          > d4 / exd4 The Scotch Game. It opens the centre at once.
          > Nc3 / Nf6 The Three Knights. Calm development with no early fight.
        Bc4 The Italian bishop. It aims at f7, which only the king protects.
          > Be7 / d4 The Hungarian Defence. Passive, but it takes the sting out of Ng5.
          > d6 / c3 Holds e5 firmly before anything else.
          > Nd4? / Nxd4 A trap called the Blackburne Shilling. It hopes for Nxe5, when ...Qg5 wins material. Simply taking the knight is good for White.
          @ Italian Game: One of the oldest openings on record. It is in a manuscript from about 1490, and Gioachino Greco was winning with it around 1620.
        Bc5 Black copies you and aims at f2.
          > O-O / Nf6 Castles first and keeps every plan open.
          > d3 / Nf6 Goes for the quiet setup straight away.
          > b4 / Bxb4 The Evans Gambit. It gives a pawn to play c3 and d4 with gain of time.
          @ Giuoco Piano: Italian for “quiet game”. In the 1830s the exciting way to play it was the Evans Gambit, 4.b4.
        c3 Prepares d4, and gives the bishop a way back to c2.
          > d6 / d4 Holds e5, but lets White build a big centre.
          > Qe7 / d4 Protects e5 a second time, so the bishop can stay on its diagonal.
          @ Greco’s 4.c3: Around 1620 most players simply castled here. Gioachino Greco kept choosing c3 and worked out the sharp lines that follow it.
        Nf6 Develops and attacks your e4 pawn.
          > d4 / exd4 The old main line. It opens the centre at once and leads to sharp play after cxd4 Bb4+.
        d3 Protects e4 and opens the c1 bishop. You keep d4 for later.
          > a6 / O-O Makes a home on a7 for the bishop.
          > O-O / O-O Castles first. The pawn can come to d6 a move later.
          @ Giuoco Pianissimo: The name means “very quiet game”. Anatoly Karpov used this slow setup in the 1981 world championship match, and top players still rely on it.
        d6 Protects e5 and frees the other bishop.
          > Bb3 / O-O Steps back before Black can attack it with ...Na5.
          > Nbd2 / O-O Starts the knight’s trip to g3 before castling.
          > Bg5 / h6 Pins the knight, but Black can chase the bishop.
        O-O Your king is safe and the rook is closer to the centre.
          > a6 / a4 Gives the bishop a home on a7.
          > h6 / Re1 Stops Bg5 and Ng5 for good.
          > a5 / Re1 Stops b4 and gains space on the queenside.
        O-O Black does the same.
          > Re1 / a6 Supports e4 and clears f1 for the knight.
          > h3 / a6 Stops ...Bg4 before it can happen.
          > Nbd2 / a6 Starts the knight’s walk to g3.`,
      end: 'Play Re1, then walk the b1 knight to g3 through d2 and f1. Push d4 once everything is in place.',
    },
    {
      name: 'Fried Liver Attack',
      from: 'e4 e5 Nf3 Nc6 Bc4',
      moves: `
        Nf6 Black attacks e4 instead of copying your bishop.
          > d3 / Bc5 The modern choice. It protects e4 and keeps the game slow.
          > d4 / exd4 Opens the centre while Black’s king is still at home.
          > Nc3 / Nxe4 Natural, but Black has a neat trick. After ...Nxe4 Nxe4 d5 the pawn forks bishop and knight.
          @ Two Knights Defence: Giulio Polerio wrote it down around 1580. Black allows an attack on f7 and plays for activity in return.
        Ng5 Moves the knight twice for a good reason: knight and bishop now both hit f7.
          > h6? / Nxf7 The most common beginner’s answer, and too slow. The knight takes f7 and forks queen and rook.
          > Bc5? / Bxf7+ The Traxler Counterattack. It ignores the threat and aims at f2. Great fun, but Bxf7+ is a strong reply.
          > Nxe4? / Bxf7+ Grabs a pawn, but the check on f7 leaves the king stuck in the middle.
          @ The 4.Ng5 attack: Siegbert Tarrasch, a leading German master around 1900, called this a duffer’s move because it attacks before developing. People have been winning with it for 400 years anyway.
        d5 Blocks the bishop. This is the usual way to cover f7.
          > Bxd5? / Nxd5 Loses a piece. After ...Nxd5 and exd5 the black queen takes the knight on g5.
        exd5 Take the pawn and ask how Black will win it back.
          > b5 / Bf1 The Ulvestad Variation. A tricky sideline, and the odd-looking retreat Bf1 is the best answer.
          > Nd4 / c3 The Fritz Variation. It puts a knight in the middle and looks for a messy fight.
        Nxd5? The natural move, and the mistake.
          > d4 The Lolli Attack. It opens the centre first and is just as strong as taking on f7.
        Nxf7 A fork. The knight hits queen and rook, so the king has to take it.
          @ Fried Liver Attack: In Italian it is the Fegatello, named after a liver dish. The oldest known example was played by Giulio Polerio before 1606.
        Kxf7 The king is pulled out of its shelter.
        Qf3+ Check, and the queen also attacks the knight on d5.
          > Kg8? / Bxd5+ Looks safe, but it runs into Bxd5+ and mate soon after.
        Ke6 The king has to walk into the centre to hold the knight.
        Nc3 A third attacker on d5. The knight there is pinned to the king.
          > Nb4 / O-O Holds d5 and threatens ...Nxc2+, a fork of king and rook. Castling steps out of the fork, and then ...Nxc2 loses to Bxd5+.
          > Ne7? / d4 Also holds d5, but it blocks Black’s own bishop and queen.`,
      end: 'You gave a knight for a pawn, but Black’s king is stuck in the open. If ...Nb4 comes, castle. Taking on c2 then loses to Bxd5+. Next, open more lines with d4.',
    },
    {
      name: 'When Black avoids the Fried Liver',
      from: 'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5',
      moves: `
        Na5 The better reply. The knight attacks your bishop.
          > d3 / h6 Keeps the extra pawn and lets Black take the bishop.
          @ Chigorin’s defence of the Two Knights: In the late 1800s Mikhail Chigorin showed how much play Black gets here for one pawn. It has been the main line ever since.
        Bb5+ Give check first, so Black has to spend a move on it.
          > Bd7 / Qe2 Blocks with the bishop. Safe, and it keeps Black’s pawns tidy.
        c6 Blocks the check and offers a pawn.
        dxc6 Take it. You are a pawn up.
        bxc6 Takes back and hits the bishop again.
          > Bd3 / Nd5 The modern choice. It looks clumsy, but it guards e4.
          > Qf3 / Rb8 Attacks c6 and ignores the threat to the bishop.
        Be2 Step back to safety. You keep the pawn, and Black gets quicker development.
          > h6 / Nf3 Chases the knight before doing anything else.`,
      end: 'Expect ...h6. Drop the knight to f3, and if ...e4 chases it, jump to e5. Castle and hold on to the extra pawn.',
    },
  ],
};
