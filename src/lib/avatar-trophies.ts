import { mockHallOfFame } from "@/lib/mock-data";

export interface AvatarConfig {
  gender: "male" | "female";
  skin: string;
  eyes: "normal" | "focused" | "wink" | "happy";
  hair: "cap" | "visor" | "bucket" | "short" | "mullet" | "curly" | "ponytail" | "bob" | "bald";
  facialHair: "none" | "stubble" | "moustache" | "beard" | "goatee";
  glasses: "none" | "aviators" | "sport" | "round";
  expression: "smile" | "smirk" | "grin" | "focused" | "shocked";
  shirt: "augusta" | "yellow" | "navyZip" | "argyle" | "hawaiian" | "pink" | "whiteTour";
  glove: "white" | "black" | "gold" | "none";
}

export const SKIN_TONES = ["#fde2c4", "#f3c397", "#d89c6b", "#b67847", "#854f2b", "#54311b"];
export const EYE_OPTIONS: AvatarConfig["eyes"][] = ["normal", "focused", "wink", "happy"];
export const HAIR_OPTIONS: AvatarConfig["hair"][] = ["cap", "visor", "bucket", "short", "mullet", "curly", "ponytail", "bob", "bald"];
export const FACIAL_HAIR_OPTIONS: AvatarConfig["facialHair"][] = ["none", "stubble", "moustache", "beard", "goatee"];
export const GLASSES_OPTIONS: AvatarConfig["glasses"][] = ["none", "aviators", "sport", "round"];
export const EXPRESSION_OPTIONS: AvatarConfig["expression"][] = ["smile", "smirk", "grin", "focused", "shocked"];
export const SHIRT_OPTIONS: AvatarConfig["shirt"][] = ["augusta", "yellow", "navyZip", "argyle", "hawaiian", "pink", "whiteTour"];
export const GLOVE_OPTIONS: AvatarConfig["glove"][] = ["white", "black", "gold", "none"];

export const DEFAULT_AVATAR: AvatarConfig = {
  gender: "male",
  skin: "#f3c397",
  eyes: "normal",
  hair: "cap",
  facialHair: "none",
  glasses: "none",
  expression: "smile",
  shirt: "augusta",
  glove: "white",
};

export function randomizeAvatar(gender?: "male" | "female"): AvatarConfig {
  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  const g = gender || (Math.random() > 0.35 ? "male" : "female");
  return {
    gender: g,
    skin: pick(SKIN_TONES),
    eyes: pick(EYE_OPTIONS),
    hair: pick(g === "female" ? ["visor", "ponytail", "bob", "cap", "curly", "bucket"] : HAIR_OPTIONS),
    facialHair: g === "male" ? pick(FACIAL_HAIR_OPTIONS) : "none",
    glasses: pick(GLASSES_OPTIONS),
    expression: pick(EXPRESSION_OPTIONS),
    shirt: pick(SHIRT_OPTIONS),
    glove: pick(GLOVE_OPTIONS),
  };
}

export function getDeterministicAvatar(name: string): AvatarConfig {
  let h = 0;
  const s = (name || "player").toLowerCase();
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  const isFemale = ["alexa", "nikki", "rose", "sarah", "emma", "claire", "kate"].some((fn) => s.includes(fn));
  const gender: "male" | "female" = isFemale ? "female" : "male";
  return {
    gender,
    skin: SKIN_TONES[(h >>> 0) % SKIN_TONES.length],
    eyes: EYE_OPTIONS[(h >>> 2) % EYE_OPTIONS.length],
    hair: HAIR_OPTIONS[(h >>> 4) % HAIR_OPTIONS.length],
    facialHair: gender === "male" ? FACIAL_HAIR_OPTIONS[(h >>> 6) % FACIAL_HAIR_OPTIONS.length] : "none",
    glasses: GLASSES_OPTIONS[(h >>> 8) % GLASSES_OPTIONS.length],
    expression: EXPRESSION_OPTIONS[(h >>> 10) % EXPRESSION_OPTIONS.length],
    shirt: SHIRT_OPTIONS[(h >>> 12) % SHIRT_OPTIONS.length],
    glove: GLOVE_OPTIONS[(h >>> 14) % GLOVE_OPTIONS.length],
  };
}

export interface TrophyItem {
  type: "major" | "team" | "runner";
  label: string;
  year: string;
  major: string;
  detail: string;
}

const IDENTITY_ALIASES: Record<string, string[]> = {
  "david s": ["david (scottie)", "sellers", "david s", "sellers squad"],
  "david p": ["david no parrs", "david no-parrs", "david p"],
  "samson": ["bobby", "samson"],
  "gary spilkin": ["gary spilkin", "gaz", "spaun spilkin"],
  "matty v": ["matty v", "money matt", "matty money"],
  "steve": ["steve"],
  "aidan": ["aidan", "aidos"],
  "mark": ["mark"],
  "jonti": ["jonti"],
  "alexa baron": ["alexa baron"],
};

function matchesPerson(fieldVal: string, personName: string): boolean {
  const f = (fieldVal || "").trim().toLowerCase();
  const p = (personName || "").trim().toLowerCase();
  if (!f || !p) return false;

  // Find canonical alias list if person matches a known key
  for (const [canon, aliases] of Object.entries(IDENTITY_ALIASES)) {
    if (p.includes(canon) || aliases.some((a) => p.includes(a))) {
      return aliases.some((a) => f.includes(a));
    }
  }

  const firstWord = p.split(/\s+/)[0];
  return firstWord.length >= 3 && f.includes(firstWord);
}

export function getPlayerTrophies(name: string): TrophyItem[] {
  const clean = (name || "").trim();
  if (!clean || clean.length < 2) return [];

  const trophies: TrophyItem[] = [];
  for (const hof of mockHallOfFame) {
    if (matchesPerson(hof.indiWinner || "", clean)) {
      trophies.push({
        type: "major",
        label: `${hof.year} ${hof.major} Indi Champ`,
        year: hof.year,
        major: hof.major,
        detail: hof.indiWinner,
      });
    }
    if (matchesPerson(hof.teamWinner || "", clean)) {
      trophies.push({
        type: "team",
        label: `${hof.year} ${hof.major} Team Champ`,
        year: hof.year,
        major: hof.major,
        detail: hof.teamWinner,
      });
    }
    if (matchesPerson(hof.indiRunner || "", clean)) {
      trophies.push({
        type: "runner",
        label: `${hof.year} ${hof.major} Runner-Up`,
        year: hof.year,
        major: hof.major,
        detail: hof.indiRunner,
      });
    }
  }
  return trophies;
}
