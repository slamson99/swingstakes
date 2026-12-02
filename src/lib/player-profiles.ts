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
    bigFinishes: "2013 Australian Open Winner; 3x FedEx Cup Champion",
    funFact: "Once chipped a golf ball into a washing machine on TV as a 9-year-old — and stirred Melbourne up by ranking Kingston Heath ahead of Royal Melbourne.",
  },
  "adam scott": {
    age: 46,
    proWins: "32 Pro Wins (14 PGA Tour, 2013 Masters Champion)",
    bigFinishes: "2009 Australian Open Winner; 9 straight Top-16 finishes coming into this week",
    funFact: "His broomstick putter has its own frequent flyer miles, and he still dresses like a GQ cover shoot at 6am in Melbourne wind.",
  },
  "cameron smith": {
    age: 33,
    proWins: "12 Pro Wins (2022 Open Championship, Players Championship)",
    bigFinishes: "2022 Open Winner at St Andrews; Runner-up at 2025 Australian Open",
    funFact: "Swore he'd never cut his mullet until he won a major — then kept it anyway because it's practically an Australian heritage monument.",
  },
  "cam smith": {
    age: 33,
    proWins: "12 Pro Wins (2022 Open Championship, Players Championship)",
    bigFinishes: "2022 Open Winner at St Andrews; Runner-up at 2025 Australian Open",
    funFact: "Swore he'd never cut his mullet until he won a major — then kept it anyway because it's practically an Australian heritage monument.",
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
    bigFinishes: "Top-10s in Majors & Olympic contender",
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
  "jason day": {
    age: 39,
    proWins: "16 Pro Wins (2015 PGA Championship, Players, 2x WGC Match Play)",
    bigFinishes: "Former World No. 1; 2015 PGA Champion",
    funFact: "Closes his eyes before every shot to visualize the ball flight — which is also how his sweep owners watch him putt.",
  },
  "elvis smylie": {
    age: 24,
    proWins: "2 Pro Wins (2024 Australian PGA Championship)",
    bigFinishes: "Australian PGA Champion at Royal Queensland",
    funFact: "Lefty bomber who beat Cam Smith at the Aus PGA — and yes, he's actually named after Elvis.",
  },
  "daniel hillier": {
    age: 28,
    proWins: "2 DP World Tour / Challenge Tour Wins (2023 British Masters)",
    bigFinishes: "British Masters Champion; Top Kiwi contender",
    funFact: "Made eagle-birdie-eagle to win the British Masters — basically plays golf like a cheat code when hot.",
  },
  "cameron davis": {
    age: 31,
    proWins: "3 Pro Wins (2x Rocket Mortgage Classic, 2017 Australian Open)",
    bigFinishes: "2017 Australian Open Champion; T4 PGA Championship",
    funFact: "Won the 2017 Australian Open at 22 and still looks like he'd politely ask permission before tapping in a 6-incher.",
  },
  "geoff ogilvy": {
    age: 49,
    proWins: "12 Pro Wins (2006 US Open, 3x WGC, 2010 Australian Open)",
    bigFinishes: "2006 US Open Champion; 2010 Australian Open Winner",
    funFact: "Part-time Sandbelt golf architect who probably knows every blade of grass at Kingston Heath by first name.",
  },
  "wade ormsby": {
    age: 46,
    proWins: "4 Asian Tour Wins (2x Hong Kong Open)",
    bigFinishes: "Multiple Asian Tour victories & Aussie Tour veteran",
    funFact: "Has survived more Monday qualifiers and crosswinds than most airline pilots.",
  },
  "matt jones": {
    age: 46,
    proWins: "5 Pro Wins (2x Australian Open, Honda Classic, Shell Houston Open)",
    bigFinishes: "2x Australian Open Champion (2015, 2019)",
    funFact: "Plays faster than a bloke late for last drinks — blinks and he's already walked to his next shot.",
  },
  "aaron rai": {
    age: 31,
    proWins: "4 Pro Wins (Wyndham Championship, Scottish Open, Hong Kong Open)",
    bigFinishes: "2024 Wyndham Champ; 2026 PGA Championship Winner (for David Sellers!)",
    funFact: "Wears TWO golf gloves and still uses iron headcovers — and somehow wins huge tournaments anyway.",
  },
};

function hashName(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

const ROAST_TEMPLATES = [
  (n: string) => `I'm sorry, ${n} is simply not good enough to have any stats, wins, or anything nice written about him.`,
  (n: string) => `${n}'s Wikipedia page is currently just a blank sticky note and a prayer.`,
  (n: string) => `Rumour has it ${n} only entered Kingston Heath for the free sausage rolls in the clubhouse.`,
  (n: string) => `Our scouting department searched high and low for ${n}'s highlights and found a 2019 club-championship 4-putt.`,
  (n: string) => `If ${n} wins this week, we're checking the tournament drug-testing tent and the simulator cables.`,
  (n: string) => `${n}'s caddie reportedly asked if he could take the weekend off — before Round 1 even started.`,
  (n: string) => `Fun fact: ${n} has never lost a green jacket... mainly because he's never been invited to Augusta.`,
  (n: string) => `${n} brings strong 'bloke who shoots 84 on Saturday and blames the wind' energy to the Sandbelt.`,
  (n: string) => `Even ${n}'s own mum only put $2 on him each-way this week.`,
  (n: string) => `We tried to load ${n}'s career earnings and the server returned '404: Lunch Money Not Found'.`,
  (n: string) => `${n} is 100% immune to pressure because nobody expects him to make the Friday cut.`,
  (n: string) => `Sources confirm ${n} packed 18 spare Titleists in his bag for Kingston Heath's front nine alone.`,
];

const WIN_ROASTS = [
  "0 PGA Wins (Won his local Thursday Night Ambrose in 2021)",
  "Still chasing his first big cheque",
  "1x Club Championship Runner-Up",
  "Tour Journeyman / Qualifying Survivor",
  "0 Majors (1x Nearest-to-Pin at a Charity Day)",
  "Mostly famous for making the pre-cut field",
];

const FINISH_ROASTS = [
  "Best finish: Finished his round before dark",
  "Career highlight: Beat the cut line once in 2023",
  "Top finish: Tied 47th at a rain-shortened event",
  "Notable: Survived Q-School without crying",
  "Big comp form: Currently just happy to be here",
  "Best major stat: Watched The Masters from his couch",
];

export function getPlayerProfile(name: string): PlayerProfile {
  const displayName = (name || "This Golfer").trim();
  const clean = displayName.toLowerCase();
  if (PROFILES[clean]) return PROFILES[clean];

  const parts = clean.split(/\s+/);
  const last = parts[parts.length - 1];
  if (last && last.length > 3) {
    const matchKey = Object.keys(PROFILES).find((k) => k.endsWith(" " + last));
    if (matchKey) return PROFILES[matchKey];
  }

  const h = hashName(clean);
  return {
    proWins: WIN_ROASTS[(h >>> 0) % WIN_ROASTS.length],
    bigFinishes: FINISH_ROASTS[(h >>> 3) % FINISH_ROASTS.length],
    funFact: ROAST_TEMPLATES[(h >>> 5) % ROAST_TEMPLATES.length](displayName),
  };
}
