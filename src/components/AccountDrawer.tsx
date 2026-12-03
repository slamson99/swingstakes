"use client";

import React, { useEffect, useState } from "react";
import { X, User, Receipt, HelpCircle, Sparkles, LogOut, ChevronDown, Save, ShieldCheck, CheckCircle2 } from "lucide-react";
import { GolfAvatar } from "@/components/GolfAvatar";
import { AvatarCustomizer } from "@/components/AvatarCustomizer";
import { AvatarConfig, DEFAULT_AVATAR, getDeterministicAvatar } from "@/lib/avatar-trophies";

interface UserAccount {
  name: string;
  mobile: string;
  email: string;
  bsb: string;
  accountNumber: string;
  avatarConfig?: Partial<AvatarConfig> | null;
}

interface TransactionItem {
  id: number;
  tournamentSlug: string;
  type: string;
  description: string;
  amountCents: number;
  status: string;
  stripeRef: string;
  createdAt: string;
}

const FAQS = [
  {
    q: "How does the 4-Tier Draft work?",
    a: "Every division has 20 sweepers. The golf field is split into 4 tiers by betting odds (Tier 1 = favourites, Tier 4 = longshots). The Commissioner spins the wheel live so each sweeper gets exactly one golfer from Tier 1, 2, 3, and 4.",
  },
  {
    q: "How are Individual & Team scores calculated (including Missed Cuts)?",
    a: "Individual prizes go to the lowest 72-hole total among owned golfers who make the cut. Team score sums all 4 of your golfers' scores to par. If any of your golfers misses the Friday cut (CUT), their score to par is doubled (2x penalty) in the Team standings.",
  },
  {
    q: "How do Payouts & Dead-Heat tie splits work?",
    a: "Standard 20-player pool ($600): Individual 1st = $250 (+ up to $100 HIO rollover), Runner-Up = $100, Lowest Team = $150, Hole-in-One 1st = $70, 2nd = $30. If players tie, the tied positions' prize money is combined and split evenly.",
  },
  {
    q: "What are the $32, $64, and $128 Tournament Passes?",
    a: "$32 enters one event ($30 prize pool + $2 Stripe/platform fee). $64 locks in 2 Majors. $128 is the 2027 All 4 Majors Season Pass ($120 in prize pools + $8 fees) with full 2027 Swingstakes Cup eligibility.",
  },
  {
    q: "How do Clubhouse H2H 'Hold Bets' work? What if my mate declines?",
    a: "When you propose a Head-to-Head bet, Stripe only places a temporary authorization HOLD on your card. Your card is ONLY charged if your opponent accepts & pays. If they decline (or you cancel), the hold is released immediately with $0 fee.",
  },
  {
    q: "Why are some H2H bets blocked by the 'Fair Swing' check?",
    a: "To keep bets sporting, H2H matchups are blocked if the stroke gap is too wide for the current round (e.g., max 10 strokes Indi / 18 Team in R1–R2, tightening to 4 / 8 in R4) or if a golfer has missed the cut.",
  },
  {
    q: "What happens if one of my golfers withdraws (WD) before Round 1?",
    a: "You'll get a WhatsApp alert with the Top 3 best-odds unowned replacements and a link to pick one (or any available golfer) on your card. If you haven't chosen 1 hour before tee-off, the #1 best-odds available golfer is auto-assigned.",
  },
  {
    q: "What are Daily Micro-Prizes & the Wooden Spoon?",
    a: "Every round has live trackers for R1 Fast Starter, Moving Day Charger (biggest ↑ climb), Cut Survivor, and the Wooden Spoon (worst team total). Opting into the optional +$5 Daily Side-Pot puts you in a winner-take-all low-round pool.",
  },
  {
    q: "Is my credit card or bank info stored on Swingstakes?",
    a: "Never. All card payments, Apple Pay, and Google Pay are processed 100% by Stripe. Swingstakes only stores your non-sensitive transaction ledger (status, amount, and Stripe reference ID). Winners can optionally add a BSB/Account # for NAB Multi-Payment payouts.",
  },
];

export function AccountDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<"profile" | "avatar" | "transactions" | "faq">("profile");
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<UserAccount | null>(null);
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);

  // Passwordless login state
  const [identifier, setIdentifier] = useState("");
  const [challengeToken, setChallengeToken] = useState("");
  const [demoCode, setDemoCode] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [authMsg, setAuthMsg] = useState("");

  // Profile edit state
  const [form, setForm] = useState<UserAccount>({ name: "", mobile: "", email: "", bsb: "", accountNumber: "" });
  const [avatarCfg, setAvatarCfg] = useState<AvatarConfig>(DEFAULT_AVATAR);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const loadAccount = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/account/me");
      const data = await res.json();
      if (data.authenticated && data.user) {
        setUser(data.user);
        setForm(data.user);
        setAvatarCfg({ ...getDeterministicAvatar(data.user.name), ...(data.user.avatarConfig || {}) });
        setTransactions(data.transactions || []);
        try {
          localStorage.setItem("swingstakes_my_sweeper", data.user.name);
        } catch {}
      } else {
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) loadAccount();
  }, [open]);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthMsg("");
    const res = await fetch("/api/account/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "request-otp", identifier }),
    });
    const d = await res.json();
    if (!res.ok) return setAuthMsg(d.error || "Could not send code");
    setChallengeToken(d.challengeToken);
    setDemoCode(d.demoCode || "");
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthMsg("");
    const res = await fetch("/api/account/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "verify-otp", challengeToken, code: otpInput }),
    });
    const d = await res.json();
    if (!res.ok) return setAuthMsg(d.error || "Invalid code");
    setChallengeToken("");
    setOtpInput("");
    setDemoCode("");
    await loadAccount();
  };

  const handleSaveProfile = async (newAvatar?: AvatarConfig) => {
    setSaving(true);
    setSavedBanner(false);
    try {
      const res = await fetch("/api/account/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, avatarConfig: newAvatar || avatarCfg }),
      });
      if (res.ok) {
        setSavedBanner(true);
        await loadAccount();
        setTimeout(() => setSavedBanner(false), 2500);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/account/auth", { method: "DELETE" });
    setUser(null);
    setTransactions([]);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-end">
      <div className="w-full max-w-md bg-[var(--background)] border-l border-[var(--border)] h-full flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="p-4 border-b border-[var(--border)] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {user ? (
              <GolfAvatar name={user.name} config={avatarCfg} size={36} />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-[var(--primary)]/20 flex items-center justify-center">
                <User className="w-5 h-5 text-[var(--primary)]" />
              </div>
            )}
            <div>
              <h2 className="font-black uppercase text-sm tracking-wider">{user ? user.name : "Player Account"}</h2>
              <p className="text-[11px] opacity-60">{user ? "Signed in • 90-day session" : "Sign in or read FAQ"}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-full bg-white/10 hover:bg-white/20">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-4 border-b border-[var(--border)] text-xs font-bold bg-black/20">
          {[
            { id: "profile" as const, label: "Profile", icon: User },
            { id: "avatar" as const, label: "Avatar", icon: Sparkles },
            { id: "transactions" as const, label: "Ledger", icon: Receipt },
            { id: "faq" as const, label: "FAQ", icon: HelpCircle },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`py-2.5 flex items-center justify-center gap-1 border-b-2 transition-colors ${
                tab === t.id ? "border-[var(--primary)] text-[var(--primary)]" : "border-transparent opacity-60 hover:opacity-100"
              }`}
            >
              <t.icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          ))}
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {tab === "faq" ? (
            <div className="space-y-2.5">
              <p className="text-xs opacity-70">Everything you need to know about Swingstakes rules, payouts, H2H bets & security.</p>
              {FAQS.map((item, idx) => (
                <div key={idx} className="bg-black/25 border border-[var(--border)] rounded-xl overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    className="w-full p-3 text-left flex items-center justify-between gap-2 text-xs font-bold"
                  >
                    <span>{item.q}</span>
                    <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${openFaq === idx ? "rotate-180" : ""}`} />
                  </button>
                  {openFaq === idx && (
                    <div className="px-3 pb-3 text-xs opacity-80 leading-relaxed border-t border-white/5 pt-2">
                      {item.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : loading ? (
            <div className="text-center py-12 text-sm opacity-50 animate-pulse">Loading account...</div>
          ) : !user ? (
            <div className="glass-panel p-5 rounded-2xl border border-[var(--border)] space-y-4">
              <div className="flex items-center gap-2 text-[var(--primary)] font-bold text-sm">
                <ShieldCheck className="w-5 h-5" /> Passwordless Sign-In
              </div>
              <p className="text-xs opacity-70">
                Enter your Name, Mobile, or Email to access your profile, custom avatar, and Stripe transaction history.
              </p>

              {!challengeToken ? (
                <form onSubmit={handleRequestOtp} className="space-y-3">
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Name, Mobile (04...), or Email"
                    className="w-full bg-black/30 border border-[var(--border)] rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[var(--primary)]"
                  />
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-[var(--primary)] text-black font-black text-sm">
                    Get 6-Digit Sign-In Code
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-3">
                  {demoCode && (
                    <div className="p-2.5 rounded-lg bg-[var(--primary)]/15 border border-[var(--primary)]/40 text-xs text-center">
                      Your 6-digit code: <strong className="text-base tracking-widest text-[var(--primary)]">{demoCode}</strong>
                    </div>
                  )}
                  <input
                    type="text"
                    required
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                    placeholder="Enter 6-digit code"
                    className="w-full bg-black/30 border border-[var(--border)] rounded-xl px-3 py-2.5 text-center font-mono text-base tracking-widest outline-none focus:border-[var(--primary)]"
                  />
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-green-500 text-black font-black text-sm">
                    Verify & Sign In
                  </button>
                </form>
              )}

              {authMsg && <p className="text-xs text-red-400">{authMsg}</p>}
            </div>
          ) : tab === "profile" ? (
            <div className="space-y-4">
              {savedBanner && (
                <div className="p-2.5 rounded-xl bg-green-500/20 border border-green-500/40 text-green-300 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" /> Profile updated!
                </div>
              )}
              <div className="space-y-3 text-xs">
                <div>
                  <label className="opacity-60 uppercase block mb-1">Display Name</label>
                  <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full bg-black/30 border border-[var(--border)] rounded-lg px-3 py-2" />
                </div>
                <div>
                  <label className="opacity-60 uppercase block mb-1">Mobile (WhatsApp Alerts)</label>
                  <input value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} placeholder="04..." className="w-full bg-black/30 border border-[var(--border)] rounded-lg px-3 py-2" />
                </div>
                <div>
                  <label className="opacity-60 uppercase block mb-1">Email (Stripe Receipts)</label>
                  <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" className="w-full bg-black/30 border border-[var(--border)] rounded-lg px-3 py-2" />
                </div>
                <div className="pt-2 border-t border-[var(--border)]">
                  <p className="font-bold text-[var(--primary)] mb-2">Winnings Payout Details (NAB Multi-Pay)</p>
                  <div className="grid grid-cols-2 gap-2">
                    <input value={form.bsb} onChange={(e) => setForm({ ...form, bsb: e.target.value })} placeholder="BSB (e.g. 083-004)" className="bg-black/30 border border-[var(--border)] rounded-lg px-3 py-2" />
                    <input value={form.accountNumber} onChange={(e) => setForm({ ...form, accountNumber: e.target.value })} placeholder="Account #" className="bg-black/30 border border-[var(--border)] rounded-lg px-3 py-2" />
                  </div>
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button onClick={() => handleSaveProfile()} disabled={saving} className="flex-1 py-2.5 rounded-xl bg-[var(--primary)] text-black font-black text-xs flex items-center justify-center gap-1.5">
                  <Save className="w-4 h-4" /> {saving ? "Saving..." : "Save Profile"}
                </button>
                <button onClick={handleLogout} className="px-4 py-2.5 rounded-xl bg-red-500/15 text-red-300 font-bold text-xs flex items-center gap-1">
                  <LogOut className="w-4 h-4" /> Sign Out
                </button>
              </div>
            </div>
          ) : tab === "avatar" ? (
            <AvatarCustomizer
              name={user.name}
              config={avatarCfg}
              onChange={setAvatarCfg}
              onSave={() => handleSaveProfile(avatarCfg)}
              saving={saving}
            />
          ) : (
            <div className="space-y-3">
              <p className="text-xs opacity-60">Non-sensitive payment & H2H ledger. Card details are secured exclusively by Stripe.</p>
              {transactions.length === 0 ? (
                <div className="text-center py-8 text-xs opacity-50 border border-dashed border-[var(--border)] rounded-xl">
                  No Stripe transactions recorded for {user.name} yet.
                </div>
              ) : (
                transactions.map((tx) => (
                  <div key={tx.id} className="bg-black/30 border border-[var(--border)] rounded-xl p-3 text-xs space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="font-bold">{tx.description}</span>
                      <span className="font-black text-[var(--primary)]">${(tx.amountCents / 100).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-center text-[10px] opacity-60">
                      <span className="uppercase font-bold">{tx.status} • {tx.tournamentSlug}</span>
                      <span>{new Date(tx.createdAt).toLocaleDateString()}</span>
                    </div>
                    {tx.stripeRef && <div className="text-[10px] font-mono opacity-40 truncate">Ref: {tx.stripeRef}</div>}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
