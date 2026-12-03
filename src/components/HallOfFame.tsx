"use client";

import React from "react";
import { motion } from "framer-motion";
import { mockHallOfFame } from "@/lib/mock-data";
import { Trophy, Star, Medal } from "lucide-react";
import { GolfAvatar } from "@/components/GolfAvatar";
import { getPlayerTrophies } from "@/lib/avatar-trophies";

const CAREER_LEGENDS = [
  "David",
  "Matty V",
  "Gary Spilkin",
  "Steve",
  "Aidan",
  "Mark",
  "Jonti",
  "Alexa Baron",
  "Bobby",
  "Gaz",
];

export function HallOfFameView() {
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
          A historical record of legendary sweeps, heroic team victories, and infamous tragedies across the majors.
        </motion.p>
      </div>

      {/* Career Swingstakes Cup & Trophy Cabinets */}
      <div className="glass-panel p-5 rounded-2xl border border-[var(--border)] space-y-4">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <div>
            <h3 className="text-lg font-black uppercase tracking-wider text-[var(--primary)]">
              🏆 Swingstakes Cup — All-Time Trophy Cabinets (2024–2026)
            </h3>
            <p className="text-xs opacity-60">100 pts per Individual Major • 70 pts per Team Title • 40 pts per Runner-Up</p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {CAREER_LEGENDS.map((name) => {
            const trophies = getPlayerTrophies(name);
            const pts = trophies.reduce((sum, t) => sum + (t.type === "major" ? 100 : t.type === "team" ? 70 : 40), 0);
            return { name, trophies, pts };
          })
            .filter((x) => x.pts > 0)
            .sort((a, b) => b.pts - a.pts)
            .map((legend, i) => (
              <div key={legend.name} className="bg-black/30 border border-[var(--border)] rounded-xl p-3 flex flex-col items-center text-center gap-2">
                <GolfAvatar name={legend.name} size={76} showCabinet />
                <div>
                  <div className="text-xs font-black">#{i + 1} {legend.name}</div>
                  <div className="text-[11px] font-bold text-[var(--primary)]">{legend.pts} pts</div>
                  <div className="text-[10px] opacity-60">{legend.trophies.length} trophy{legend.trophies.length === 1 ? "" : "ies"}</div>
                </div>
              </div>
            ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
        {mockHallOfFame.map((entry, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 * index }}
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
                   <span className="opacity-60">Noteable</span>
                   <span className="font-medium italic text-right break-words w-48">{entry.noteable}</span>
                 </div>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
