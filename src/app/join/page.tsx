"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Phone,
  Mail,
  UserPlus,
  Trophy,
  Share2,
  AlertCircle,
  Sparkles,
  Info,
  X,
} from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { PackRevealModal } from "@/components/PackRevealModal";
import { GolfAvatar } from "@/components/GolfAvatar";
import { AvatarCustomizer } from "@/components/AvatarCustomizer";
import { AvatarConfig, DEFAULT_AVATAR, getDeterministicAvatar } from "@/lib/avatar-trophies";

interface Sweeper {
  id: string;
  name: string;
  mobile: string;
  email: string;
  predictedScore?: string;
  division?: number;
  avatarConfig?: Partial<AvatarConfig> | null;
  tier1: string;
  tier2: string;
  tier3: string;
  tier4: string;
  paid: boolean;
}

interface Golfer {
  id: string;
  name: string;
  headshot?: string;
  flag?: string;
  score: string;
  isCut: boolean;
  thru: string;
  position: string;
}

const TOURNAMENT_LABELS: Record<string, string> = {
  ausopen: "Australian Open 2026",
  masters: "The Masters 2026",
  pga: "PGA Championship 2026",
  usopen: "US Open 2026",
  open: "The Open 2026",
};

function JoinPortalContent() {
  const { theme, setTheme } = useTheme();
  const searchParams = useSearchParams();
  const paidParam = searchParams.get("paid");
  const sweeperParam = searchParams.get("sweeper");
  const tournamentParam = searchParams.get("tournament");

  const [sweepers, setSweepers] = useState<Sweeper[]>([]);
  const [golfers, setGolfers] = useState<Golfer[]>([]);
  const [selectedName, setSelectedName] = useState<string>(sweeperParam || "");
  const [loading, setLoading] = useState(true);

  // Registration form state
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [predictedScore, setPredictedScore] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [paying, setPaying] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [copiedCard, setCopiedCard] = useState(false);
  const [revealOpen, setRevealOpen] = useState(false);
  const [videoLinks, setVideoLinks] = useState<Record<string, string>>({});
  const [bundleCount, setBundleCount] = useState<1 | 2 | 4>(1);
  const [includeSidePot, setIncludeSidePot] = useState(false);
  const [wdInfo, setWdInfo] = useState<{ affected: any[]; availableBackups: string[] }>({ affected: [], availableBackups: [] });
  const [customBackup, setCustomBackup] = useState("");
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>(DEFAULT_AVATAR);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);

  useEffect(() => {
    if (!selectedName) {
      try {
        const saved = localStorage.getItem("swingstakes_my_sweeper");
        if (saved) setSelectedName(saved);
      } catch {}
    }
  }, []);

  useEffect(() => {
    if (selectedName) {
      try {
        localStorage.setItem("swingstakes_my_sweeper", selectedName);
      } catch {}
    }
  }, [selectedName]);

  useEffect(() => {
    if (
      tournamentParam &&
      (tournamentParam === "ausopen" ||
        tournamentParam === "masters" ||
        tournamentParam === "pga" ||
        tournamentParam === "usopen" ||
        tournamentParam === "open")
    ) {
      setTheme(tournamentParam);
    }
  }, [tournamentParam, setTheme]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [sRes, gRes, vRes, wdRes] = await Promise.all([
        fetch(`/api/sweepers?tournament=${theme}`),
        fetch(`/api/golf-data?tournament=${theme}`),
        fetch(`/api/admin/draft-videos?tournament=${theme}`),
        fetch(`/api/wd-replacement?tournament=${theme}`),
      ]);
      const sData = await sRes.json();
      const gData = await gRes.json();
      const vData = await vRes.json();
      const wdData = await wdRes.json();
      if (sData.sweepers) setSweepers(sData.sweepers);
      if (gData.leaderboard) setGolfers(gData.leaderboard);
      if (vData.videos) setVideoLinks(vData.videos);
      if (wdData.affected) setWdInfo({ affected: wdData.affected, availableBackups: wdData.availableBackups || [] });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [theme]);

  const activeSweeper = useMemo(() => {
    if (!selectedName) return null;
    return sweepers.find((s) => s.name.toLowerCase() === selectedName.toLowerCase()) || null;
  }, [sweepers, selectedName]);

  useEffect(() => {
    if (activeSweeper) {
      setAvatarConfig({ ...getDeterministicAvatar(activeSweeper.name), ...(activeSweeper.avatarConfig || {}) });
    }
  }, [activeSweeper]);

  const handleSaveAvatar = async () => {
    if (!activeSweeper) return;
    setSavingAvatar(true);
    try {
      const res = await fetch("/api/sweepers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentSlug: theme,
          name: activeSweeper.name,
          mobile: activeSweeper.mobile,
          email: activeSweeper.email,
          avatarConfig,
        }),
      });
      if (!res.ok) throw new Error("Could not save avatar");
      setFeedback({ type: "success", text: "Golf Avatar saved to your profile!" });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/sweepers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentSlug: theme,
          name: name.trim(),
          mobile: mobile.trim(),
          email: email.trim(),
          predictedScore: predictedScore.trim(),
          avatarConfig,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Registration failed");
      await loadData();
      setSelectedName(data.sweeper.name);
      setName("");
      setMobile("");
      setEmail("");
      setFeedback({
        type: "success",
        text: `You're in, ${data.sweeper.name}! Complete your $30 entry below via Stripe.`,
      });
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleStripePay = async (sweeper: Sweeper) => {
    setPaying(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentSlug: theme,
          sweeperNo: sweeper.id,
          sweeperName: sweeper.name,
          email: sweeper.email,
          bundleCount,
          includeSidePot,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not start Stripe Checkout");
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message });
      setPaying(false);
    }
  };

  const getGolferLive = (golferName: string) => {
    if (!golferName) return null;
    return golfers.find((g) => g.name.toLowerCase() === golferName.trim().toLowerCase()) || null;
  };

  const handleReplaceWD = async (tierKey: string, newGolfer: string) => {
    if (!activeSweeper || !newGolfer) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/wd-replacement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentSlug: theme,
          sweeperId: activeSweeper.id,
          tierKey,
          newGolfer,
        }),
      });
      if (!res.ok) throw new Error("Replacement failed");
      setFeedback({ type: "success", text: `Updated ${tierKey.toUpperCase()} to ${newGolfer}!` });
      await loadData();
    } catch (err: any) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const myWdAlerts = useMemo(() => {
    if (!activeSweeper) return [];
    return wdInfo.affected.filter((a) => a.sweeperId === activeSweeper.id);
  }, [wdInfo, activeSweeper]);

  const copyMyTeam = () => {
    if (!activeSweeper) return;
    const tiers = [activeSweeper.tier1, activeSweeper.tier2, activeSweeper.tier3, activeSweeper.tier4].filter(Boolean);
    const lines = tiers.map((t, i) => {
      const live = getGolferLive(t);
      return `T${i + 1}: ${t}${live ? ` (${live.score}${live.isCut ? " CUT" : ""})` : ""}`;
    });
    const text = `⛳ *${activeSweeper.name}'s ${TOURNAMENT_LABELS[theme] || theme} Sweep Squad*\n${lines.join("\n")}\n\nTrack live on Swingstakes!`;
    navigator.clipboard.writeText(text);
    setCopiedCard(true);
    setTimeout(() => setCopiedCard(false), 2000);
  };

  return (
    <div className="min-h-screen relative overflow-hidden p-4 md:p-8 max-w-5xl mx-auto space-y-8 pb-20">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-widest opacity-60 hover:opacity-100 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Leaderboard
          </Link>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-black uppercase tracking-wider text-[var(--primary)] flex items-center gap-3">
            <Sparkles className="w-6 h-6 sm:w-7 sm:h-7" /> Player Sweep Hub
          </h1>
          <p className="text-sm opacity-70 mt-1">
            {TOURNAMENT_LABELS[theme] || theme} — Register, pay your entry via Stripe, or track your live squad.
          </p>
        </div>
      </div>

      {paidParam === "success" && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-xl bg-green-500/15 border border-green-500/40 flex items-center gap-3 text-green-300"
        >
          <CheckCircle2 className="w-6 h-6 shrink-0" />
          <div>
            <p className="font-bold">Payment Received! Welcome to the sweep{sweeperParam ? `, ${sweeperParam}` : ""}.</p>
            <p className="text-xs opacity-80">Your Paid badge updates automatically via Stripe.</p>
          </div>
        </motion.div>
      )}

      {paidParam === "cancelled" && (
        <div className="p-4 rounded-xl bg-yellow-500/15 border border-yellow-500/40 flex items-center gap-3 text-yellow-200 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>Stripe checkout was cancelled. You can complete payment anytime below.</span>
        </div>
      )}

      {feedback && (
        <div
          className={`p-4 rounded-xl border text-sm flex items-center gap-3 ${
            feedback.type === "success"
              ? "bg-green-500/15 border-green-500/40 text-green-300"
              : "bg-red-500/15 border-red-500/40 text-red-300"
          }`}
        >
          {feedback.type === "success" ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* User Registration Form */}
        <section className="glass-panel p-6 rounded-2xl border border-[var(--border)] space-y-5">
          <div className="border-b border-[var(--border)] pb-4">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-[var(--primary)]" /> Join the Sweep
            </h2>
            <p className="text-xs opacity-60 mt-1">
              Enter your details once. Your mobile number is used for WhatsApp sweep updates.
            </p>
          </div>

          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="text-xs uppercase tracking-wider opacity-60 block mb-1">Full Name / Nickname *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ryan"
                className="w-full bg-black/20 border border-[var(--border)] rounded-lg px-4 py-2.5 text-sm outline-none focus:border-[var(--primary)]"
              />
            </div>

            <div>
              <label className="text-xs uppercase tracking-wider opacity-60 block mb-1 flex items-center gap-1">
                <Phone className="w-3 h-3" /> Mobile Number (WhatsApp)
              </label>
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="e.g. 0412 345 678"
                className="w-full bg-black/20 border border-[var(--border)] rounded-lg px-4 py-2.5 text-sm outline-none focus:border-[var(--primary)]"
              />
            </div>

            <div>
              <label className="text-xs uppercase tracking-wider opacity-60 block mb-1 flex items-center gap-1">
                <Mail className="w-3 h-3" /> Email (for Stripe receipt)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-black/20 border border-[var(--border)] rounded-lg px-4 py-2.5 text-sm outline-none focus:border-[var(--primary)]"
              />
            </div>

            <div>
              <label className="text-xs uppercase tracking-wider opacity-60 block mb-1">
                🔮 Free Tiebreaker Prop Pick: Winning Score?
              </label>
              <input
                type="text"
                value={predictedScore}
                onChange={(e) => setPredictedScore(e.target.value)}
                placeholder="e.g. -14 (Closest wins Crystal Ball Badge)"
                className="w-full bg-black/20 border border-[var(--border)] rounded-lg px-4 py-2.5 text-sm outline-none focus:border-[var(--primary)]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[var(--primary)] text-[var(--primary-foreground)] font-bold uppercase tracking-wider text-sm py-3 rounded-xl hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {submitting ? "Registering..." : "Enter Sweep"}
            </button>
          </form>
        </section>

        {/* Personal Sweeper Card + Stripe Pay */}
        <section className="glass-panel p-6 rounded-2xl border border-[var(--border)] space-y-5 flex flex-col">
          <div className="border-b border-[var(--border)] pb-4">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[var(--primary)]" /> My Sweeper Card
            </h2>
            <p className="text-xs opacity-60 mt-1">Select your name to pay your $30 entry or track your drafted golfers.</p>
          </div>

          <div>
            <label className="text-xs uppercase tracking-wider opacity-60 block mb-1">Select Sweeper</label>
            <select
              value={selectedName}
              onChange={(e) => setSelectedName(e.target.value)}
              className="w-full bg-[var(--card)] border border-[var(--border)] rounded-lg px-4 py-2.5 text-sm outline-none focus:border-[var(--primary)] cursor-pointer"
            >
              <option value="">-- Choose your name ({sweepers.length} entered) --</option>
              {sweepers.map((s) => (
                <option key={s.id} value={s.name}>
                  #{s.id} {s.name} {s.paid ? "(Paid ✓)" : "(Unpaid)"}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="text-sm opacity-50 py-8 text-center animate-pulse">Loading sweepers...</div>
          ) : activeSweeper ? (
            <div className="space-y-4 flex-1 flex flex-col justify-between">
              <div className="bg-black/20 border border-[var(--border)] rounded-xl p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <GolfAvatar name={activeSweeper.name} config={avatarConfig} size={52} showCabinet />
                    <div>
                      <span className="text-xs opacity-50 uppercase tracking-wider">
                        Div {activeSweeper.division || 1} • Sweeper #{activeSweeper.id}
                      </span>
                      <h3 className="text-xl font-black">{activeSweeper.name}</h3>
                      {activeSweeper.predictedScore && (
                        <span className="text-[10px] text-[var(--primary)] font-bold">🔮 Prop Pick: {activeSweeper.predictedScore}</span>
                      )}
                    </div>
                  </div>
                  {activeSweeper.paid ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-500/20 text-green-400 text-xs font-bold">
                      <CheckCircle2 className="w-4 h-4" /> Paid
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-500/20 text-yellow-300 text-xs font-bold">
                      Unpaid ($30)
                    </span>
                  )}
                </div>

                <div className="space-y-2 pt-2 border-t border-[var(--border)]">
                  {[
                    { label: "Tier 1", golfer: activeSweeper.tier1 },
                    { label: "Tier 2", golfer: activeSweeper.tier2 },
                    { label: "Tier 3", golfer: activeSweeper.tier3 },
                    { label: "Tier 4", golfer: activeSweeper.tier4 },
                  ].map((slot) => {
                    const live = getGolferLive(slot.golfer);
                    return (
                      <div key={slot.label} className="flex justify-between items-center text-sm">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/10 opacity-70">
                            {slot.label}
                          </span>
                          <span className={live?.isCut ? "line-through opacity-50 text-red-400" : "font-medium"}>
                            {slot.golfer || "Pending Draft"}
                          </span>
                        </div>
                        <span className="font-mono font-bold text-xs">
                          {live ? `${live.score} (${live.position})` : "-"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {myWdAlerts.length > 0 && myWdAlerts.map((wd) => (
                <div key={wd.tierKey} className="bg-red-500/15 border border-red-400/50 rounded-xl p-4 space-y-3">
                  <div className="text-xs font-bold text-red-300 uppercase tracking-wider">
                    ⚠️ Golfer Pulled Out ({wd.tierKey.toUpperCase()}): {wd.withdrawnGolfer}
                  </div>
                  <p className="text-xs opacity-80">
                    Pick one of the top 3 available replacements (or choose from the full list). If undecided 1hr before tee-off, the best-odds player is auto-assigned.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {wd.top3Backups.map((b: string) => (
                      <button
                        key={b}
                        onClick={() => handleReplaceWD(wd.tierKey, b)}
                        className="px-3 py-2 rounded-lg bg-black/40 border border-[var(--primary)]/50 hover:bg-[var(--primary)] hover:text-black font-bold text-xs transition-colors"
                      >
                        Pick {b}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={customBackup}
                      onChange={(e) => setCustomBackup(e.target.value)}
                      className="flex-1 bg-black/40 border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-xs"
                    >
                      <option value="">-- Or pick any available golfer --</option>
                      {wdInfo.availableBackups.map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                    <button
                      onClick={() => customBackup && handleReplaceWD(wd.tierKey, customBackup)}
                      disabled={!customBackup}
                      className="px-3 py-1.5 rounded-lg bg-[var(--primary)] text-black font-bold text-xs disabled:opacity-40"
                    >
                      Confirm
                    </button>
                  </div>
                </div>
              ))}

              {!activeSweeper.paid && (
                <div className="bg-black/25 border border-[var(--border)] rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] uppercase tracking-wider opacity-60 font-bold">Choose Tournament Pass (Includes Stripe Fee)</p>
                    <button
                      type="button"
                      onClick={() => setInfoOpen(true)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--primary)] hover:underline"
                    >
                      <Info className="w-3.5 h-3.5" /> Prize & Daily Info
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { count: 1 as const, label: "This Event", price: "$32" },
                      { count: 2 as const, label: "2 Majors", price: "$64" },
                      { count: 4 as const, label: "2027 All 4 Majors", price: "$128" },
                    ].map((opt) => (
                      <button
                        key={opt.count}
                        type="button"
                        onClick={() => setBundleCount(opt.count)}
                        className={`p-2 rounded-lg border text-center transition-all ${
                          bundleCount === opt.count
                            ? "bg-[var(--primary)]/20 border-[var(--primary)] text-[var(--primary)]"
                            : "bg-black/20 border-[var(--border)] opacity-70 hover:opacity-100"
                        }`}
                      >
                        <div className="text-xs font-black">{opt.price}</div>
                        <div className="text-[10px] leading-tight">{opt.label}</div>
                      </button>
                    ))}
                  </div>
                  <label className="flex items-center gap-2 pt-1 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeSidePot}
                      onChange={(e) => setIncludeSidePot(e.target.checked)}
                      className="accent-[var(--primary)] w-4 h-4"
                    />
                    <span>Add <strong>+$5/event Daily Low Round Side-Pot</strong> (Optional)</span>
                  </label>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => setRevealOpen(true)}
                  className="flex-1 flex items-center justify-center gap-2 bg-[var(--primary)] text-[var(--primary-foreground)] font-black py-3 px-4 rounded-xl text-sm hover:opacity-90"
                >
                  <Sparkles className="w-4 h-4" /> Pack Reveal / Draft Video
                </button>
                {!activeSweeper.paid && (
                  <button
                    onClick={() => handleStripePay(activeSweeper)}
                    disabled={paying}
                    className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 px-4 rounded-xl text-sm transition-colors disabled:opacity-50"
                  >
                    <CreditCard className="w-4 h-4" />
                    {paying ? "Redirecting..." : `Pay $${bundleCount * (32 + (includeSidePot ? 5 : 0))} via Stripe`}
                  </button>
                )}
                <button
                  onClick={copyMyTeam}
                  className="flex-1 flex items-center justify-center gap-2 bg-black/30 hover:bg-white/10 border border-[var(--border)] font-bold py-3 px-4 rounded-xl text-sm transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                  {copiedCard ? "Copied!" : "Share Squad"}
                </button>
              </div>
            </div>
          ) : (
            <div className="text-sm opacity-50 py-8 text-center">
              Select your name above or register on the left to view your card.
            </div>
          )}
        </section>
      </div>

      {/* Golf Avatar Customizer + Trophy Cabinet */}
      <AvatarCustomizer
        name={activeSweeper?.name || name || "New Golfer"}
        config={avatarConfig}
        onChange={setAvatarConfig}
        onSave={activeSweeper ? handleSaveAvatar : undefined}
        saving={savingAvatar}
      />

      {activeSweeper && (
        <PackRevealModal
          open={revealOpen}
          onClose={() => setRevealOpen(false)}
          sweeperName={activeSweeper.name}
          videoLinks={videoLinks}
          tiers={[
            { tierNum: 4, golferName: activeSweeper.tier4, ...(() => { const g = getGolferLive(activeSweeper.tier4); return { headshot: g?.headshot, flag: g?.flag, score: g?.score, position: g?.position }; })() },
            { tierNum: 3, golferName: activeSweeper.tier3, ...(() => { const g = getGolferLive(activeSweeper.tier3); return { headshot: g?.headshot, flag: g?.flag, score: g?.score, position: g?.position }; })() },
            { tierNum: 2, golferName: activeSweeper.tier2, ...(() => { const g = getGolferLive(activeSweeper.tier2); return { headshot: g?.headshot, flag: g?.flag, score: g?.score, position: g?.position }; })() },
            { tierNum: 1, golferName: activeSweeper.tier1, ...(() => { const g = getGolferLive(activeSweeper.tier1); return { headshot: g?.headshot, flag: g?.flag, score: g?.score, position: g?.position }; })() },
          ]}
        />
      )}

      {infoOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel border border-[var(--border)] rounded-2xl max-w-lg w-full p-6 space-y-4 relative">
            <button onClick={() => setInfoOpen(false)} className="absolute right-4 top-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20">
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-xl font-black uppercase text-[var(--primary)] flex items-center gap-2">
              <Info className="w-5 h-5" /> Entry Passes & Daily Events
            </h3>
            <div className="space-y-2 text-xs">
              <div className="bg-black/30 p-3 rounded-xl border border-white/10">
                <strong className="text-sm text-[var(--primary)]">$32 — Single Event</strong>
                <p className="opacity-80 mt-0.5">$30 goes into the $600+ Prize Pool ($250 Indi 1st + up to $100 HIO rollover, $100 Runner-Up, $150 Team 1st, $70/$30 HIO) + $2 Stripe & platform fee.</p>
              </div>
              <div className="bg-black/30 p-3 rounded-xl border border-white/10">
                <strong className="text-sm text-[var(--primary)]">$64 — 2 Majors Bundle</strong>
                <p className="opacity-80 mt-0.5">Locks your spot in 2 consecutive Majors ($1,200+ combined prize pools).</p>
              </div>
              <div className="bg-black/30 p-3 rounded-xl border border-white/10">
                <strong className="text-sm text-[var(--primary)]">$128 — 2027 All 4 Majors Season Pass</strong>
                <p className="opacity-80 mt-0.5">Locks in Masters, PGA, US Open & The Open 2027 ($2,400+ combined pools) + full 2027 Swingstakes Cup eligibility.</p>
              </div>
            </div>
            <div className="border-t border-[var(--border)] pt-3 space-y-1.5 text-xs">
              <h4 className="font-bold uppercase tracking-wider text-[var(--primary)]">Daily Events & Side-Pot</h4>
              <p><strong>⚡ R1 Fast Starter:</strong> Lowest single golfer score in Round 1.</p>
              <p><strong>📈 Moving Day Charger:</strong> Biggest leaderboard climb (↑) on Saturday.</p>
              <p><strong>✂️ Cut Survivor:</strong> Best team with all 4 golfers surviving Friday&apos;s cut.</p>
              <p><strong>🥄 Wooden Spoon:</strong> Worst team score (bragging-rights shame badge!).</p>
              <p><strong>+$5 Daily Side-Pot (Optional):</strong> Winner-take-all daily low round pool among opted-in players.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function JoinPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center animate-pulse">Loading Sweep Hub...</div>}>
      <JoinPortalContent />
    </Suspense>
  );
}
