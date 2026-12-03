"use client";

import React from "react";
import { AvatarConfig, getDeterministicAvatar, getPlayerTrophies } from "@/lib/avatar-trophies";

interface GolfAvatarProps {
  name: string;
  config?: Partial<AvatarConfig> | null;
  size?: number;
  showCabinet?: boolean;
  className?: string;
}

const SHIRT_COLORS: Record<AvatarConfig["shirt"], { main: string; collar: string; accent: string }> = {
  augusta: { main: "#065f46", collar: "#fef08a", accent: "#fbbf24" },
  yellow: { main: "#eab308", collar: "#064e3b", accent: "#065f46" },
  navyZip: { main: "#1e3a8a", collar: "#e2e8f0", accent: "#60a5fa" },
  argyle: { main: "#334155", collar: "#f8fafc", accent: "#f43f5e" },
  hawaiian: { main: "#0d9488", collar: "#fde047", accent: "#fb7185" },
  pink: { main: "#db2777", collar: "#ffffff", accent: "#fbcfe8" },
  whiteTour: { main: "#f8fafc", collar: "#0f172a", accent: "#10b981" },
};

const GLOVE_COLORS: Record<AvatarConfig["glove"], string> = {
  white: "#ffffff",
  black: "#1e293b",
  gold: "#facc15",
  none: "transparent",
};

export function GolfAvatar({ name, config, size = 64, showCabinet = false, className = "" }: GolfAvatarProps) {
  const base = getDeterministicAvatar(name);
  const cfg: AvatarConfig = { ...base, ...(config || {}) };
  const shirt = SHIRT_COLORS[cfg.shirt] || SHIRT_COLORS.augusta;
  const trophies = showCabinet ? getPlayerTrophies(name) : [];

  return (
    <svg
      viewBox="0 0 140 140"
      width={size}
      height={size}
      className={`rounded-2xl shrink-0 overflow-hidden border border-[var(--border)] bg-slate-950 ${className}`}
      aria-label={`${name} Golf Avatar`}
    >
      {/* Background: Clubhouse Wall + Trophy Cabinet */}
      <defs>
        <linearGradient id={`av-bg-${name.replace(/\W/g, "")}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f2920" />
          <stop offset="100%" stopColor="#04120d" />
        </linearGradient>
      </defs>
      <rect width="140" height="140" fill={`url(#av-bg-${name.replace(/\W/g, "")})`} />

      {showCabinet && (
        <g>
          {/* Wooden Trophy Cabinet */}
          <rect x="8" y="10" width="124" height="54" rx="4" fill="#2c1810" stroke="#78350f" strokeWidth="2" />
          <line x1="10" y1="38" x2="130" y2="38" stroke="#92400e" strokeWidth="2.5" />
          <line x1="10" y1="62" x2="130" y2="62" stroke="#92400e" strokeWidth="2.5" />
          {trophies.length > 0 ? (
            trophies.slice(0, 6).map((t, i) => {
              const x = 20 + i * 20;
              const y = i < 3 ? 28 : 53;
              const col = t.type === "major" ? "#facc15" : t.type === "team" ? "#38bdf8" : "#cbd5e1";
              return (
                <g key={i} transform={`translate(${x - (i >= 3 ? 60 : 0)}, ${y})`}>
                  <path d="M-5,-10 L5,-10 L3,-2 L-3,-2 Z" fill={col} />
                  <rect x="-1.5" y="-2" width="3" height="5" fill={col} />
                  <rect x="-4" y="3" width="8" height="2.5" rx="1" fill="#78350f" />
                </g>
              );
            })
          ) : (
            <text x="70" y="31" textAnchor="middle" fill="#a8a29e" fontSize="6.5" fontStyle="italic">
              Empty Trophy Shelf
            </text>
          )}
        </g>
      )}

      {/* Shoulders & Golf Outfit */}
      <path
        d={cfg.gender === "female" ? "M34 140 Q42 98 70 96 Q98 98 106 140 Z" : "M24 140 Q34 94 70 94 Q106 94 116 140 Z"}
        fill={shirt.main}
      />
      {/* Outfit Patterns */}
      {cfg.shirt === "argyle" && (
        <g opacity="0.7">
          <polygon points="70,104 82,118 70,132 58,118" fill={shirt.accent} />
          <polygon points="48,116 58,128 48,140 38,128" fill="#fbbf24" />
          <polygon points="92,116 102,128 92,140 82,128" fill="#fbbf24" />
        </g>
      )}
      {cfg.shirt === "hawaiian" && (
        <g fill={shirt.accent} opacity="0.8">
          <circle cx="52" cy="116" r="4" />
          <circle cx="88" cy="118" r="4.5" />
          <circle cx="70" cy="128" r="3.5" />
          <circle cx="44" cy="132" r="3" />
        </g>
      )}
      {cfg.shirt === "navyZip" && <line x1="70" y1="98" x2="70" y2="124" stroke={shirt.collar} strokeWidth="3" />}
      {/* Polo Collar */}
      <polygon points="58,95 70,110 82,95" fill={shirt.collar} />

      {/* Golf Glove (raised hand wave) */}
      {cfg.glove !== "none" && (
        <g transform="translate(106, 108)">
          <circle cx="0" cy="0" r="9" fill={GLOVE_COLORS[cfg.glove]} stroke="#94a3b8" strokeWidth="1" />
          <line x1="-3" y1="-8" x2="-3" y2="-13" stroke={GLOVE_COLORS[cfg.glove]} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="1" y1="-8" x2="1" y2="-14" stroke={GLOVE_COLORS[cfg.glove]} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="5" y1="-7" x2="5" y2="-12" stroke={GLOVE_COLORS[cfg.glove]} strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}

      {/* Neck & Head */}
      <rect x="61" y="82" width="18" height="16" rx="6" fill={cfg.skin} />
      {cfg.hair === "ponytail" && <ellipse cx="96" cy="68" rx="10" ry="18" fill="#3b2314" />}
      {cfg.hair === "bob" && <path d="M40 60 Q40 94 52 92 L88 92 Q100 94 100 60 Z" fill="#3b2314" />}
      {cfg.hair === "mullet" && <path d="M42 66 Q40 96 52 94 L88 94 Q100 96 98 66 Z" fill="#b45309" />}

      <ellipse cx="70" cy="64" rx={cfg.gender === "female" ? 23 : 25} ry="27" fill={cfg.skin} />

      {/* Eyes */}
      {cfg.eyes === "wink" ? (
        <g>
          <circle cx="60" cy="62" r="2.8" fill="#0f172a" />
          <path d="M76 62 Q80 59 84 62" stroke="#0f172a" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </g>
      ) : cfg.eyes === "focused" ? (
        <g>
          <line x1="55" y1="58" x2="64" y2="60" stroke="#0f172a" strokeWidth="2" />
          <line x1="85" y1="58" x2="76" y2="60" stroke="#0f172a" strokeWidth="2" />
          <circle cx="60" cy="63" r="2.5" fill="#0f172a" />
          <circle cx="80" cy="63" r="2.5" fill="#0f172a" />
        </g>
      ) : (
        <g>
          <circle cx="60" cy="62" r="2.8" fill="#0f172a" />
          <circle cx="80" cy="62" r="2.8" fill="#0f172a" />
          {cfg.gender === "female" && (
            <>
              <line x1="56" y1="59" x2="54" y2="57" stroke="#0f172a" strokeWidth="1.3" />
              <line x1="84" y1="59" x2="86" y2="57" stroke="#0f172a" strokeWidth="1.3" />
            </>
          )}
        </g>
      )}

      {/* Glasses */}
      {cfg.glasses === "aviators" && (
        <g stroke="#fbbf24" strokeWidth="1.6" fill="rgba(15,23,42,0.75)">
          <ellipse cx="59" cy="63" rx="8" ry="6" />
          <ellipse cx="81" cy="63" rx="8" ry="6" />
          <line x1="67" y1="61" x2="73" y2="61" />
        </g>
      )}
      {cfg.glasses === "sport" && (
        <path d="M47 59 Q70 55 93 59 L90 67 Q70 69 50 67 Z" fill="rgba(14,165,233,0.78)" stroke="#f8fafc" strokeWidth="1.4" />
      )}
      {cfg.glasses === "round" && (
        <g stroke="#e2e8f0" strokeWidth="1.5" fill="rgba(255,255,255,0.12)">
          <circle cx="60" cy="62" r="7" />
          <circle cx="80" cy="62" r="7" />
          <line x1="67" y1="62" x2="73" y2="62" />
        </g>
      )}

      {/* Facial Hair (Men) */}
      {cfg.gender === "male" && cfg.facialHair === "beard" && (
        <path d="M47 68 Q48 92 70 93 Q92 92 93 68 Q84 78 70 78 Q56 78 47 68 Z" fill="#451a03" opacity="0.85" />
      )}
      {cfg.gender === "male" && cfg.facialHair === "stubble" && (
        <path d="M49 71 Q52 90 70 91 Q88 90 91 71 Q82 80 70 80 Q58 80 49 71 Z" fill="#451a03" opacity="0.3" />
      )}
      {cfg.gender === "male" && cfg.facialHair === "moustache" && (
        <path d="M58 74 Q70 69 82 74 Q70 76 58 74 Z" fill="#451a03" />
      )}
      {cfg.gender === "male" && cfg.facialHair === "goatee" && (
        <path d="M62 79 Q70 91 78 79 Z" fill="#451a03" />
      )}

      {/* Expression / Mouth */}
      {cfg.expression === "smile" && <path d="M61 75 Q70 82 79 75" stroke="#7f1d1d" strokeWidth="2.4" fill="none" strokeLinecap="round" />}
      {cfg.expression === "smirk" && <path d="M63 76 Q73 78 80 73" stroke="#7f1d1d" strokeWidth="2.4" fill="none" strokeLinecap="round" />}
      {cfg.expression === "grin" && <path d="M60 74 Q70 85 80 74 Z" fill="#ffffff" stroke="#7f1d1d" strokeWidth="1.5" />}
      {cfg.expression === "focused" && <line x1="63" y1="76" x2="77" y2="76" stroke="#7f1d1d" strokeWidth="2.4" strokeLinecap="round" />}
      {cfg.expression === "shocked" && <circle cx="70" cy="77" r="4.5" fill="#7f1d1d" />}

      {/* Hair / Hats */}
      {cfg.hair === "cap" && (
        <g>
          <path d="M44 54 Q70 28 96 54 Z" fill={shirt.main} stroke={shirt.accent} strokeWidth="1.5" />
          <rect x="68" y="49" width="32" height="5.5" rx="2.5" fill={shirt.accent} />
        </g>
      )}
      {cfg.hair === "visor" && (
        <g>
          <path d="M46 50 Q70 36 94 50" fill="none" stroke="#3b2314" strokeWidth="9" strokeLinecap="round" />
          <rect x="44" y="47" width="52" height="6" rx="3" fill="#f8fafc" />
          <rect x="66" y="49" width="32" height="4.5" rx="2" fill={shirt.accent} />
        </g>
      )}
      {cfg.hair === "bucket" && (
        <g>
          <path d="M46 50 L52 34 L88 34 L94 50 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
          <ellipse cx="70" cy="50" rx="34" ry="5.5" fill="#e2e8f0" />
        </g>
      )}
      {cfg.hair === "short" && <path d="M45 55 Q48 34 70 34 Q92 34 95 55 Q82 44 70 44 Q58 44 45 55 Z" fill="#3b2314" />}
      {cfg.hair === "curly" && (
        <g fill="#3b2314">
          <circle cx="52" cy="45" r="8" />
          <circle cx="62" cy="39" r="9" />
          <circle cx="75" cy="39" r="9" />
          <circle cx="87" cy="45" r="8" />
        </g>
      )}
      {cfg.hair === "mullet" && <path d="M45 55 Q48 34 70 34 Q92 34 95 55 Q82 45 70 45 Q58 45 45 55 Z" fill="#b45309" />}
      {cfg.hair === "ponytail" && <path d="M45 55 Q48 34 70 34 Q92 34 95 55 Q82 45 70 45 Q58 45 45 55 Z" fill="#3b2314" />}
      {cfg.hair === "bob" && <path d="M44 56 Q48 34 70 34 Q92 34 96 56 Q82 44 70 44 Q58 44 44 56 Z" fill="#3b2314" />}
    </svg>
  );
}
