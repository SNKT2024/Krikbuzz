import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const LIVE_MATCH_1_ID = "11111111-1111-4111-8111-111111111111";
const LIVE_MATCH_2_ID = "22222222-2222-4222-8222-222222222222";

async function seed() {
  await prisma.match.upsert({
    where: { id: LIVE_MATCH_1_ID },
    update: {},
    create: {
      id: LIVE_MATCH_1_ID,
      title: "IND vs AUS — 1st T20I",
      teamA: "India",
      teamB: "Australia",
      battingTeam: "India",
      venue: "Wankhede Stadium, Mumbai",
      format: "T20",
      status: "live",
    },
  });

  const match1Balls = [
    { seq: 1, runsOffBat: 1, extras: 0, extraType: null, isWicket: false, commentary: "Worked into the gap at mid-wicket for a single." },
    { seq: 2, runsOffBat: 4, extras: 0, extraType: null, isWicket: false, commentary: "Crisp cover drive racing away to the boundary!" },
    { seq: 3, runsOffBat: 0, extras: 1, extraType: "wide", isWicket: false, commentary: "Drifts down the leg side, called wide." },
    { seq: 4, runsOffBat: 0, extras: 0, extraType: null, isWicket: true, commentary: "OUT! Edged behind to the keeper!" },
    { seq: 5, runsOffBat: 2, extras: 0, extraType: null, isWicket: false, commentary: "Driven through extra cover for a brace." },
    { seq: 6, runsOffBat: 6, extras: 0, extraType: null, isWicket: false, commentary: "Launched over deep mid-wicket for SIX!" },
    { seq: 7, runsOffBat: 0, extras: 0, extraType: null, isWicket: false, commentary: "Good length delivery, defended solidly." },
    { seq: 8, runsOffBat: 4, extras: 1, extraType: "no_ball", isWicket: false, commentary: "No ball for overstepping, and hammered past point for four!" },
    { seq: 9, runsOffBat: 1, extras: 0, extraType: null, isWicket: false, commentary: "Free hit tapped to long-on for a single." },
  ];

  for (const ball of match1Balls) {
    await prisma.ball.upsert({
      where: {
        matchId_seq: {
          matchId: LIVE_MATCH_1_ID,
          seq: ball.seq,
        },
      },
      update: {},
      create: {
        matchId: LIVE_MATCH_1_ID,
        seq: ball.seq,
        innings: 1,
        runsOffBat: ball.runsOffBat,
        extras: ball.extras,
        extraType: ball.extraType,
        isWicket: ball.isWicket,
        commentary: ball.commentary,
      },
    });
  }

  await prisma.match.upsert({
    where: { id: LIVE_MATCH_2_ID },
    update: {},
    create: {
      id: LIVE_MATCH_2_ID,
      title: "ENG vs SA — 2nd ODI",
      teamA: "England",
      teamB: "South Africa",
      battingTeam: "England",
      venue: "Lord's, London",
      format: "ODI",
      status: "live",
    },
  });

  const match2Balls = [
    { seq: 1, runsOffBat: 0, extras: 0, extraType: null, isWicket: false, commentary: "Starts with a dot outside off." },
    { seq: 2, runsOffBat: 0, extras: 1, extraType: "leg_bye", isWicket: false, commentary: "Deflects off the pad for a leg bye." },
    { seq: 3, runsOffBat: 4, extras: 0, extraType: null, isWicket: false, commentary: "Pulled cleanly to square leg for four." },
    { seq: 4, runsOffBat: 2, extras: 0, extraType: null, isWicket: false, commentary: "Tucked away behind square for two." },
  ];

  for (const ball of match2Balls) {
    await prisma.ball.upsert({
      where: {
        matchId_seq: {
          matchId: LIVE_MATCH_2_ID,
          seq: ball.seq,
        },
      },
      update: {},
      create: {
        matchId: LIVE_MATCH_2_ID,
        seq: ball.seq,
        innings: 1,
        runsOffBat: ball.runsOffBat,
        extras: ball.extras,
        extraType: ball.extraType,
        isWicket: ball.isWicket,
        commentary: ball.commentary,
      },
    });
  }

  console.log("[seed] Seeded 2 live matches with ball-by-ball deliveries.");
}

seed()
  .catch((error) => {
    console.error("[seed] Error:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
