"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { mockHallOfFame } from "@/lib/mock-data";
import { Trophy, Star, Medal, X, Award } from "lucide-react";
import { GolfAvatar } from "@/components/GolfAvatar";
import { getPlayerTrophies, TrophyItem } from "@/lib/avatar-trophies";

const CAREER_LEGENDS = [
  "David S",
  "David P",
  "Matty V",
  "Gary Spilkin (Gaz)",
  "Steve",
  "Aidan",
  "Mark",
  "Jonti",
  "Alexa Baron",
  "Samson",
];

export function HallOfFameView() {
  const [selectedLegend, setSelectedLegend] = useState<{
    name: string;
    trophies: TrophyItem[];
    pts: number;
  } | null>(null);
  const [yearFilter, setYearFilter] = useState<string>("All");

  const legendStats = CAREER_LEGENDS.map((name) => {
    const trophies = getPlayerTrophies(name);
    const pts = trophies.reduce(
      (sum, t) => sum + (t.type === "major" ? 100 : t.type === "team" ? 70 : 40),
      0
    );
    return { name, trophies, pts };
  })
    .filter((x) => x.pts > 0)
    .sort((a, b) => b.pts - a.pts);

  const filteredMajors = mockHallOfFame.filter(
    (entry) => yearFilter === "All" || entry.year === yearFilter
  );

  return (
    <div className="space-y-8 pb-12">
      <div className="text-center space-y-4 pt-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="inline-flex bg-[var(--primary)] text-[var(--primary-foreground)] rounded-full p-4 mb-4 shadow-lg shadow-[var(--primary)]/20"
        >
          <Trophy size={48} />
        </motion.div>
        <motion.h2
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-4xl md:text-5xl font-black uppercase tracking-widest text-[var(--foreground)] drop-shadow-md"
        >
          Hall of Fame
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-lg opacity-80 max-w-2xl mx-auto"
        >
          Tap any Hall of Famer below to inspect their trophy cabinet and championship breakdown.
        </motion.p>
      </div>

      {/* Interactive Career Swingstakes Cup & Trophy Cabinets */}
      <div className="glass-panel p-5 rounded-2xl border border-[var(--border)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
          <div>
            <h3 className="text-lg font-black uppercase tracking-wider text-[var(--primary)]">
              🏆 Swingstakes Cup — All-Time Trophy Cabinets (2024–2026)
            </h3>
            <p className="text-xs opacity-60">
              100 pts per Individual Major • 70 pts per Team Title • 40 pts per Runner-Up • Tap a legend to inspect
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {legendStats.map((legend, i) => (
            <button
              key={legend.name}
              onClick={() => setSelectedLegend(legend)}
              className="bg-black/30 border border-[var(--border)] hover:border-[var(--primary)] hover:scale-[1.03] transition-all rounded-xl p-3 flex flex-col items-center text-center gap-2 cursor-pointer"
            >
              <GolfAvatar name={legend.name} size={76} showCabinet />
              <div>
                <div className="text-xs font-black">
                  #{i + 1} {legend.name}
                </div>
                <div className="text-[11px] font-bold text-[var(--primary)]">{legend.pts} pts</div>
                <div className="text-[10px] opacity-60">
                  {legend.trophies.length} {legend.trophies.length === 1 ? "trophy" : "trophies"}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Year Filter */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h3 className="text-xl font-black uppercase tracking-wider">Major History</h3>
        <div className="flex gap-2">
          {["All", "2026", "2025", "2024"].map((yr) => (
            <button
              key={yr}
              onClick={() => setYearFilter(yr)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                yearFilter === yr
                  ? "bg-[var(--primary)] text-black border-transparent"
                  : "bg-black/25 border-[var(--border)] opacity-70 hover:opacity-100"
              }`}
            >
              {yr}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredMajors.map((entry, index) => (
          <motion.div
            key={`${entry.year}-${entry.major}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 * index }}
            className="glass-panel p-6 rounded-2xl relative overflow-hidden group hover:scale-[1.02] transition-transform duration-300"
          >
            <div className="absolute -right-6 -top-6 text-[var(--primary)] opacity-10 group-hover:opacity-20 transition-opacity">
              <Medal size={120} />
            </div>

            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold">{entry.major}</h3>
              <span className="text-[var(--primary)] font-black text-xl">{entry.year}</span>
            </div>

            <div className="space-y-4 relative z-10">
              <div className="flex items-start gap-3">
                <Trophy className="w-5 h-5 mt-1 text-[var(--primary)]" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider opacity-60">Indi Winner</p>
                  <p className="font-semibold text-[1.1rem] leading-tight">{entry.indiWinner || "-"}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Star className="w-5 h-5 mt-1 text-[var(--primary)]" />
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider opacity-60">Team Winner</p>
                  <p className="font-semibold text-[1.1rem] leading-tight">{entry.teamWinner || "-"}</p>
                </div>
              </div>

              <div className="h-px bg-[var(--border)] my-4 w-full" />

              {entry.indiRunner && (
                <div className="flex justify-between items-center text-sm">
                  <span className="opacity-60">Runner Up</span>
                  <span className="font-medium text-right">{entry.indiRunner}</span>
                </div>
              )}

              {entry.noteable && (
                <div className="flex justify-between items-center text-sm">
                  <span className="opacity-60">Notable</span>
                  <span className="font-medium italic text-right break-words w-48">{entry.noteable}</span>
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Interactive Legend Breakdown Modal */}
      {selectedLegend && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel border-2 border-[var(--primary)] rounded-3xl max-w-md w-full p-6 space-y-5 relative">
            <button
              onClick={() => setSelectedLegend(null)}
              className="absolute right-4 top-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-4">
              <GolfAvatar name={selectedLegend.name} size={96} showCabinet />
              <div>
                <span className="text-[10px] uppercase tracking-widest text-[var(--primary)] font-bold">
                  Hall of Fame Legend
                </span>
                <h3 className="text-2xl font-black">{selectedLegend.name}</h3>
                <p className="text-sm font-bold text-[var(--primary)]">
                  {selectedLegend.pts} Career Pts • {selectedLegend.trophies.length}{" "}
                  {selectedLegend.trophies.length === 1 ? "Trophy" : "Trophies"}
                </p>
              </div>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {selectedLegend.trophies.map((t, idx) => (
                <div
                  key={idx}
                  className="bg-black/35 border border-[var(--border)] rounded-xl p-3 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {t.type === "major" ? (
                      <Trophy className="w-4 h-4 text-yellow-400 shrink-0" />
                    ) : t.type === "team" ? (
                      <Star className="w-4 h-4 text-sky-400 shrink-0" />
                    ) : (
                      <Award className="w-4 h-4 text-gray-300 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="font-bold">{t.label}</div>
                      <div className="opacity-70 truncate">{t.detail}</div>
                    </div>
                  </div>
                  <span className="font-black text-[var(--primary)] shrink-0">
                    +{t.type === "major" ? 100 : t.type === "team" ? 70 : 40}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
