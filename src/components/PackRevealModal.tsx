"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Play, Sparkles, ChevronRight, Trophy, ExternalLink, RotateCcw } from "lucide-react";
import { getPlayerProfile } from "@/lib/player-profiles";

interface PackRevealProps {
  open: boolean;
  onClose: () => void;
  sweeperName: string;
  tiers: Array<{
    tierNum: 4 | 3 | 2 | 1;
    golferName: string;
    headshot?: string;
    flag?: string;
    score?: string;
    position?: string;
  }>;
  videoLinks: Record<string, string>;
}

const TIER_STYLES: Record<
  1 | 2 | 3 | 4,
  {
    title: string;
    subtitle: string;
    cardBg: string;
    border: string;
    glow: string;
    badge: string;
  }
> = {
  4: {
    title: "TIER 4 • BRONZE SLEEPER",
    subtitle: "Longshot dark horse",
    cardBg: "from-amber-950 via-stone-900 to-amber-900",
    border: "border-amber-600/70",
    glow: "shadow-amber-700/30",
    badge: "bg-amber-700 text-amber-100",
  },
  3: {
    title: "TIER 3 • SILVER CONTENDER",
    subtitle: "Electric mid-field threat",
    cardBg: "from-slate-800 via-cyan-950 to-slate-900",
    border: "border-cyan-400/70",
    glow: "shadow-cyan-500/40",
    badge: "bg-cyan-500 text-slate-950",
  },
  2: {
    title: "TIER 2 • GOLD RARE WALKOUT",
    subtitle: "Major-caliber firepower",
    cardBg: "from-yellow-900 via-amber-800 to-yellow-950",
    border: "border-yellow-400",
    glow: "shadow-yellow-400/50",
    badge: "bg-yellow-400 text-black",
  },
  1: {
    title: "TIER 1 • ICON MARQUEE WALKOUT",
    subtitle: "Franchise Captain",
    cardBg: "from-emerald-900 via-yellow-700/40 to-amber-950",
    border: "border-yellow-300",
    glow: "shadow-yellow-300/60",
    badge: "bg-gradient-to-r from-yellow-300 to-amber-400 text-black",
  },
};

function CartoonGolferWalkout() {
  return (
    <motion.div
      initial={{ x: -140, opacity: 0, scale: 0.8 }}
      animate={{ x: 0, opacity: 1, scale: 1 }}
      transition={{ duration: 0.7, type: "spring", bounce: 0.4 }}
      className="relative flex flex-col items-center justify-center my-2"
    >
      <svg viewBox="0 0 180 140" className="w-36 h-28 drop-shadow-[0_0_20px_rgba(250,204,21,0.6)]">
        {/* Stadium Spotlight */}
        <ellipse cx="90" cy="128" rx="58" ry="8" fill="rgba(250,204,21,0.28)" />
        {/* Legs */}
        <line x1="78" y1="88" x2="70" y2="124" stroke="#e2e8f0" strokeWidth="7" strokeLinecap="round" />
        <line x1="94" y1="88" x2="104" y2="124" stroke="#e2e8f0" strokeWidth="7" strokeLinecap="round" />
        {/* Torso / Polo */}
        <rect x="70" y="50" width="32" height="40" rx="10" fill="#10b981" stroke="#fde047" strokeWidth="2" />
        {/* Head */}
        <circle cx="86" cy="34" r="14" fill="#fed7aa" />
        {/* Cap */}
        <path d="M71 30 Q86 14 101 30 Z" fill="#047857" />
        <rect x="86" y="27" width="20" height="4" rx="2" fill="#fde047" />
        {/* Swinging Club */}
        <motion.g
          initial={{ rotate: -45 }}
          animate={{ rotate: [ -45, 35, 15 ] }}
          transition={{ duration: 0.8, delay: 0.3 }}
          style={{ transformOrigin: "96px 62px" }}
        >
          <line x1="96" y1="62" x2="142" y2="34" stroke="#cbd5e1" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="145" cy="32" rx="6" ry="4" fill="#facc15" />
        </motion.g>
        {/* Flying Golf Ball */}
        <motion.circle
          cx="120"
          cy="95"
          r="4"
          fill="#ffffff"
          initial={{ cx: 120, cy: 95, opacity: 0 }}
          animate={{ cx: [120, 170], cy: [95, 14], opacity: [0, 1, 0] }}
          transition={{ duration: 0.9, delay: 0.65 }}
        />
      </svg>
      <motion.span
        initial={{ opacity: 0, scale: 0.7 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.45 }}
        className="text-[10px] font-black uppercase tracking-[0.25em] text-yellow-300 bg-black/60 px-3 py-1 rounded-full border border-yellow-400/50"
      >
        ★ WALKOUT ★
      </motion.span>
    </motion.div>
  );
}

export function PackRevealModal({ open, onClose, sweeperName, tiers, videoLinks }: PackRevealProps) {
  const [mode, setMode] = useState<"menu" | "watch" | "pack">("menu");
  // Ordered T4 -> T3 -> T2 -> T1
  const ordered = [4, 3, 2, 1].map((num) => tiers.find((t) => t.tierNum === num)).filter(Boolean) as PackRevealProps["tiers"];
  const [stepIdx, setStepIdx] = useState(0);

  if (!open) return null;

  const currentCard = ordered[stepIdx];
  const style = currentCard ? TIER_STYLES[currentCard.tierNum] : TIER_STYLES[4];
  const hasAnyVideo = Object.values(videoLinks).some((v) => Boolean(v && v.trim()));

  const handleClose = () => {
    setMode("menu");
    setStepIdx(0);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="relative w-full max-w-lg glass-panel border border-[var(--border)] rounded-3xl p-6 md:p-8 shadow-2xl overflow-hidden">
        <button
          onClick={handleClose}
          className="absolute right-4 top-4 p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {mode === "menu" && (
          <div className="space-y-6 text-center">
            <div>
              <p className="text-xs uppercase tracking-widest text-[var(--primary)] font-bold">
                {sweeperName}&apos;s Draft Experience
              </p>
              <h2 className="text-2xl md:text-3xl font-black uppercase mt-1">Choose Your Reveal</h2>
              <p className="text-xs opacity-70 mt-1">
                Watch the Commissioner&apos;s live wheel videos or jump straight into an Ultimate Team pack opening!
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <button
                onClick={() => {
                  setStepIdx(0);
                  setMode("pack");
                }}
                className="p-5 rounded-2xl bg-gradient-to-r from-[var(--primary)] to-amber-300 text-black font-black uppercase tracking-wider flex items-center justify-between hover:scale-[1.02] transition-transform shadow-xl"
              >
                <div className="text-left">
                  <div className="flex items-center gap-2 text-base">
                    <Sparkles className="w-5 h-5" /> Skip to Pack Reveal (T4 → T1)
                  </div>
                  <div className="text-[11px] font-semibold opacity-80 normal-case">
                    Ultimate Team FC walkout cards for your 4 golfers
                  </div>
                </div>
                <ChevronRight className="w-6 h-6" />
              </button>

              <button
                onClick={() => setMode("watch")}
                className="p-5 rounded-2xl bg-black/40 border border-[var(--border)] hover:bg-white/5 font-bold flex items-center justify-between transition-colors"
              >
                <div className="text-left">
                  <div className="flex items-center gap-2 text-base">
                    <Play className="w-5 h-5 text-[var(--primary)]" /> Watch Draft Videos
                  </div>
                  <div className="text-[11px] opacity-60">
                    {hasAnyVideo ? "Commissioner wheel recordings available" : "Links appear here once Commissioner uploads"}
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 opacity-60" />
              </button>
            </div>
          </div>
        )}

        {mode === "watch" && (
          <div className="space-y-4">
            <h3 className="text-xl font-black uppercase">Commissioner Draft Videos</h3>
            <div className="space-y-2.5">
              {[4, 3, 2, 1].map((t) => {
                const url = videoLinks[`tier${t}`];
                return (
                  <div key={t} className="flex items-center justify-between p-3.5 rounded-xl bg-black/30 border border-[var(--border)]">
                    <span className="font-bold text-sm">Tier {t} Reveal Video</span>
                    {url ? (
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-[var(--primary)] text-black font-bold text-xs flex items-center gap-1"
                      >
                        Watch <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="text-xs opacity-40 italic">Pending upload</span>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setMode("menu")} className="flex-1 py-2.5 rounded-xl bg-white/10 text-sm font-bold">
                Back
              </button>
              <button
                onClick={() => {
                  setStepIdx(0);
                  setMode("pack");
                }}
                className="flex-1 py-2.5 rounded-xl bg-[var(--primary)] text-black text-sm font-black"
              >
                Open Pack Instead
              </button>
            </div>
          </div>
        )}

        {mode === "pack" && currentCard && (
          <div className="space-y-5 text-center">
            <div className="flex justify-between items-center text-xs uppercase tracking-widest opacity-60">
              <span>Card {stepIdx + 1} of {ordered.length}</span>
              <span>{sweeperName}</span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={currentCard.tierNum}
                initial={{ rotateY: 90, scale: 0.75, opacity: 0 }}
                animate={{ rotateY: 0, scale: 1, opacity: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: currentCard.tierNum === 1 ? 0.75 : 0.45, type: "spring" }}
                className={`bg-gradient-to-b ${style.cardBg} border-2 ${style.border} rounded-3xl p-6 shadow-2xl ${style.glow} relative overflow-hidden`}
              >
                <span className={`inline-block text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full ${style.badge}`}>
                  {style.title}
                </span>

                {currentCard.tierNum === 1 && <CartoonGolferWalkout />}

                <div className="my-4 flex flex-col items-center">
                  {currentCard.headshot ? (
                    <img
                      src={currentCard.headshot}
                      alt={currentCard.golferName}
                      className="w-24 h-24 rounded-full object-cover border-2 border-white/40 bg-black/30 shadow-lg"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-black/40 border border-white/20 flex items-center justify-center">
                      <Trophy className="w-9 h-9 text-yellow-300" />
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-center gap-2 mb-1">
                  {currentCard.flag && <img src={currentCard.flag} alt="" className="w-6 h-4 object-cover rounded-sm" />}
                  <span className="text-xs opacity-75">{style.subtitle}</span>
                </div>

                <h3 className="text-2xl md:text-3xl font-black tracking-tight text-white">
                  {currentCard.golferName || "Pending Draft"}
                </h3>

                {(() => {
                  const prof = getPlayerProfile(currentCard.golferName);
                  return (
                    <div className="mt-3 text-left bg-black/35 rounded-2xl p-3 border border-white/10 space-y-1.5 text-[11px]">
                      <div className="flex justify-between">
                        <span className="opacity-60">Age: <strong>{prof.age ?? "Tour Pro"}</strong></span>
                        <span className="text-yellow-300 font-bold truncate ml-2">{prof.proWins}</span>
                      </div>
                      <p className="opacity-85"><strong className="opacity-60">Major / Big Form:</strong> {prof.bigFinishes}</p>
                      <p className="italic text-amber-200/90">&ldquo;{prof.funFact}&rdquo;</p>
                    </div>
                  );
                })()}

                <div className="mt-4 pt-3 border-t border-white/15 flex justify-around text-xs">
                  <div>
                    <span className="opacity-60 block">Position</span>
                    <span className="font-black text-base">{currentCard.position || "-"}</span>
                  </div>
                  <div>
                    <span className="opacity-60 block">To Par</span>
                    <span className="font-black text-base text-yellow-300">{currentCard.score || "E"}</span>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="flex gap-3">
              {stepIdx < ordered.length - 1 ? (
                <button
                  onClick={() => setStepIdx((i) => i + 1)}
                  className="w-full py-3.5 rounded-xl bg-[var(--primary)] text-black font-black uppercase tracking-wider text-sm flex items-center justify-center gap-2 hover:opacity-90"
                >
                  Reveal Tier {ordered[stepIdx + 1]?.tierNum} <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <>
                  <button
                    onClick={() => setStepIdx(0)}
                    className="px-4 py-3 rounded-xl bg-white/10 font-bold text-xs flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-4 h-4" /> Replay
                  </button>
                  <button
                    onClick={handleClose}
                    className="flex-1 py-3 rounded-xl bg-green-500 text-black font-black uppercase tracking-wider text-sm"
                  >
                    Done — Let&apos;s Go!
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
