"use client";

import React, { useState } from "react";
import { useTheme } from "@/context/ThemeContext";
import { Settings, BarChart2, Award, DollarSign, MessageCircle, User } from "lucide-react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { SwingstakesLogo } from "@/components/ui/Logo";
import { AccountDrawer } from "@/components/AccountDrawer";

const ACTIVE_EVENT_LABELS: Record<string, string> = {
  ausopen: "🇦🇺 Australian Open 2026",
  open: "🇬🇧 The Open 2026",
  usopen: "🇺🇸 US Open 2026",
  pga: "🏆 PGA Championship 2026",
  masters: "🌺 The Masters 2026",
};

export function StandardLayout({ children, currentTab, setCurrentTab }: { children: React.ReactNode, currentTab: string, setCurrentTab: (t: string) => void }) {
  const { theme } = useTheme();
  const [accountOpen, setAccountOpen] = useState(false);

  return (
    <div className="min-h-screen relative overflow-x-hidden flex flex-col w-full max-w-full">
      {/* Dynamic Background Elements */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0 flex items-center justify-center opacity-10">
        <div className="w-[80vw] h-[80vw] bg-[var(--primary)] rounded-full blur-[120px] mix-blend-screen" />
      </div>

      <nav className="relative z-10 glass-panel border-b px-3 sm:px-6 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 sticky top-0 w-full">
        <div className="flex items-center justify-between gap-2 w-full md:w-auto">
          <div className="flex items-center gap-2.5 min-w-0">
            <SwingstakesLogo size={32} />
            <h1 className="text-lg sm:text-2xl font-black tracking-tight uppercase shrink-0" style={{ color: "var(--primary)" }}>
              Swingstakes
            </h1>
            <span className="px-2.5 py-1 rounded-full bg-black/30 border border-[var(--border)] text-[11px] sm:text-xs font-bold truncate">
              {ACTIVE_EVENT_LABELS[theme] || "Australian Open 2026"}
            </span>
          </div>

          <div className="flex items-center gap-2 md:hidden shrink-0">
            <Link href="/join" className="px-2.5 py-1.5 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] text-xs font-bold">
              Join / Pay
            </Link>
            <button onClick={() => setAccountOpen(true)} className="p-1.5 rounded-lg bg-black/30 border border-[var(--border)]" title="Account & FAQ">
              <User className="w-4 h-4 text-[var(--primary)]" />
            </button>
            <Link href="/admin" className="p-1.5 rounded-lg bg-black/30 border border-[var(--border)] opacity-75">
              <Settings className="w-4 h-4" />
            </Link>
          </div>
        </div>
        
        <div className="flex items-center justify-between md:justify-end gap-2 sm:gap-5 text-xs sm:text-sm font-medium w-full md:w-auto overflow-x-auto no-scrollbar">
          <button 
            onClick={() => setCurrentTab("leaderboard")}
            className={`flex items-center gap-1.5 px-2 py-1 rounded-lg whitespace-nowrap transition-all ${currentTab === "leaderboard" ? "text-[var(--primary)] bg-[var(--primary)]/10" : "opacity-65 hover:opacity-100"}`}
          >
            <BarChart2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Leaderboard
          </button>
          <button 
            onClick={() => setCurrentTab("payouts")}
            className={`flex items-center gap-1.5 px-2 py-1 rounded-lg whitespace-nowrap transition-all ${currentTab === "payouts" ? "text-[var(--primary)] bg-[var(--primary)]/10" : "opacity-65 hover:opacity-100"}`}
          >
            <DollarSign className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Payouts
          </button>
          <button 
            onClick={() => setCurrentTab("banter")}
            className={`flex items-center gap-1.5 px-2 py-1 rounded-lg whitespace-nowrap transition-all ${currentTab === "banter" ? "text-[var(--primary)] bg-[var(--primary)]/10" : "opacity-65 hover:opacity-100"}`}
          >
            <MessageCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Clubhouse
          </button>
          <button 
            onClick={() => setCurrentTab("halloffame")}
            className={`flex items-center gap-1.5 px-2 py-1 rounded-lg whitespace-nowrap transition-all ${currentTab === "halloffame" ? "text-[var(--primary)] bg-[var(--primary)]/10" : "opacity-65 hover:opacity-100"}`}
          >
            <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Hall of Fame
          </button>

          <Link href="/join" className="hidden md:inline-flex px-3 py-1.5 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] font-bold hover:opacity-90 transition-opacity whitespace-nowrap">
            Join / Pay
          </Link>

          <button
            onClick={() => setAccountOpen(true)}
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-black/30 border border-[var(--border)] hover:border-[var(--primary)] transition-all whitespace-nowrap"
          >
            <User className="w-4 h-4 text-[var(--primary)]" /> Account / FAQ
          </button>
          
          <Link href="/admin" className="hidden md:flex items-center gap-1.5 opacity-60 hover:opacity-100 transition-all whitespace-nowrap">
            <Settings className="w-4 h-4" /> Admin
          </Link>
        </div>
      </nav>

      <AccountDrawer open={accountOpen} onClose={() => setAccountOpen(false)} />

      <main className="relative z-10 flex-1 p-2 sm:p-4 md:p-6 lg:p-8 max-w-7xl mx-auto w-full overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
