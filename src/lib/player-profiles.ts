export interface PlayerProfile {
  age?: number;
  proWins: string;
  bigFinishes: string;
  funFact: string;
}

const PROFILES: Record<string, PlayerProfile> = {
  "rory mcilroy": {
    age: 37,
    proWins: "40+ Pro Wins (4 Majors, 26+ PGA Tour, 18+ DP World Tour)",
    bigFinishes: "2013 Australian Open Winner; Career Grand Slam contender; 3x FedEx Cup Champ",
    funFact: "Once chipped a golf ball into a washing machine on TV as a 9-year-old — and recently stirred Melbourne up by ranking Kingston Heath ahead of Royal Melbourne.",
  },
  "adam scott": {
    age: 46,
    proWins: "32 Pro Wins (14 PGA Tour, 2013 Masters Champion)",
    bigFinishes: "2009 Australian Open Winner; 9 straight Top-16 finishes coming into this week",
    funFact: "His broomstick putter has its own frequent flyer miles, and he still dresses like he's walking onto a GQ shoot even at 6am in Melbourne wind.",
  },
  "cameron smith": {
    age: 33,
    proWins: "12 Pro Wins (2022 Open Championship, Players Championship)",
    bigFinishes: "2022 Open Winner at St Andrews; Runner-up at 2025 Australian Open",
    funFact: "Famously swore he'd never cut his mullet until he won a major — then kept it anyway because it's practically an Australian heritage monument.",
  },
  "cam smith": {
    age: 33,
    proWins: "12 Pro Wins (2022 Open Championship, Players Championship)",
    bigFinishes: "2022 Open Winner at St Andrews; Runner-up at 2025 Australian Open",
    funFact: "Famously swore he'd never cut his mullet until he won a major — then kept it anyway because it's practically an Australian heritage monument.",
  },
  "min woo lee": {
    age: 28,
    proWins: "4 Pro Wins (Scottish Open, Australian PGA, Macao Open)",
    bigFinishes: "T5 US Open; 2023 Australian PGA Champion",
    funFact: "Coined 'Let Him Cook' 👨‍🍳 on Instagram and hits driver so hard his swing speed looks like a typo.",
  },
  "ryan fox": {
    age: 39,
    proWins: "16 Pro Wins (2026 Open Championship, BMW PGA Championship)",
    bigFinishes: "2026 Open Champion at Royal Birkdale; Multiple DP World Tour titles",
    funFact: "Son of All Blacks legend Grant Fox — swings like he's trying to tackle the golf ball over Cook Strait.",
  },
  "rasmus neergaard-petersen": {
    age: 27,
    proWins: "4 Pro Wins (2025 Australian Open, 3x Challenge Tour)",
    bigFinishes: "Defending Australian Open Champion (beat Cam Smith on 18 at Royal Melbourne)",
    funFact: "Embraced being the 'villain' to Aussie crowds this week after stealing the Stonehaven Cup on the 72nd hole last year.",
  },
  "joaquin niemann": {
    age: 28,
    proWins: "10+ Pro Wins (Genesis Invitational, multiple LIV titles)",
    bigFinishes: "Top-10s in Majors & Olympics contender",
    funFact: "Bends his spine angle so low at impact it looks like he's trying to read the serial number on the golf ball.",
  },
  "corey conners": {
    age: 34,
    proWins: "2 PGA Tour Wins (2x Valero Texas Open)",
    bigFinishes: "Three Top-10s at The Masters (T6, T8, T10)",
    funFact: "Strikes his irons so pure he makes driving ranges jealous, then treats 4-foot putts like a horror movie.",
  },
  "scottie scheffler": {
    age: 30,
    proWins: "18+ Pro Wins (2x Masters Champion, Players, Olympic Gold)",
    bigFinishes: "World No. 1; 2022 & 2024 Masters Champion",
    funFact: "His right foot slides backwards like he's moonwalking on ice during every swing — yet he still laps the field.",
  },
  "xander schauffele": {
    age: 33,
    proWins: "12+ Pro Wins (2024 PGA Championship, 2024 Open, Olympic Gold)",
    bigFinishes: "2x Major Champion in 2024; perennial Top-10 machine",
    funFact: "So calm under pressure his heart rate probably drops when he's standing over a 10-footer to win a major.",
  },
  "tommy fleetwood": {
    age: 35,
    proWins: "7 DP World Tour Wins, Olympic Silver",
    bigFinishes: "Multiple Major Runner-Ups (US Open, The Open)",
    funFact: "Has the most glorious hair on tour and refuses to wear a cap indoors even if it rains sideways.",
  },
  "shane lowry": {
    age: 39,
    proWins: "7 Pro Wins (2019 Open Championship, Zurich Classic)",
    bigFinishes: "2019 Open Champion; 2026 Masters Hole-in-One!",
    funFact: "Celebrated his 2019 Open win with enough Guinness to sink a small ferry — and drained an ace at Augusta in 2026.",
  },
  "jon rahm": {
    age: 32,
    proWins: "20+ Pro Wins (2023 Masters, 2021 US Open)",
    bigFinishes: "2x Major Champion; Former World No. 1",
    funFact: "Plays with a backswing shorter than a coffee break and still bombs it 320 yards.",
  },
  "lucas herbert": {
    age: 30,
    proWins: "4 Pro Wins (Bermuda Championship, Irish Open, Dubai Desert Classic)",
    bigFinishes: "DP World Tour & PGA Tour winner; Victorian Sandbelt specialist",
    funFact: "Grew up in Bendigo and knows Sandbelt bunkers better than most Melbourne locals know their coffee order.",
  },
  "marc leishman": {
    age: 43,
    proWins: "13 Pro Wins (6 PGA Tour incl. Arnold Palmer Invitational, BMW)",
    bigFinishes: "T2 Open Championship (2015); 2x Masters Top-5",
    funFact: "Brews his own beer ('Leishman Lager') and treats gusty Aussie wind like a gentle summer breeze.",
  },
  "karl vilips": {
    age: 25,
    proWins: "2 Pro Wins (Korn Ferry Tour, PGA Tour)",
    bigFinishes: "Stanford alum; Former World No. 1 Junior",
    funFact: "Used to post trick-shot YouTube videos as a kid before turning into one of Australia's brightest young guns.",
  },
};

export function getPlayerProfile(name: string): PlayerProfile {
  const clean = (name || "").trim().toLowerCase();
  if (PROFILES[clean]) return PROFILES[clean];

  // Try partial match on last name if unique
  const parts = clean.split(/\s+/);
  const last = parts[parts.length - 1];
  if (last && last.length > 3) {
    const matchKey = Object.keys(PROFILES).find((k) => k.endsWith(" " + last));
    if (matchKey) return PROFILES[matchKey];
  }

  return {
    proWins: "Tour Exempt / Qualifying Pro",
    bigFinishes: "Competing in 122nd Australian Open at Kingston Heath",
    funFact: "Dark-horse Sandbelt sleeper — one hot putter away from ruining everyone else's weekend.",
  };
}
