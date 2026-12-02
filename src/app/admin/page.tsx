"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useTheme } from "@/context/ThemeContext";
import {
  Settings,
  Lock,
  ArrowLeft,
  Shuffle,
  RefreshCw,
  UserPlus,
  MessageSquare,
  Copy,
  Check,
  Trash2,
  Edit3,
  Save,
  X,
  Phone,
  LogOut,
  CheckCircle2,
  Circle,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";
import { forceRefresh } from "@/app/actions/revalidate";
import { motion } from "framer-motion";
import { generateNabAbaFile } from "@/lib/nab-aba";

interface Sweeper {
  id: string;
  name: string;
  mobile: string;
  email: string;
  bsb?: string;
  accountNumber?: string;
  tier1: string;
  tier2: string;
  tier3: string;
  tier4: string;
  paid: boolean;
}

interface Golfer {
  id: string;
  name: string;
  position: string;
  score: string;
  movement: number;
  isCut: boolean;
  thru: string;
}

type WhatsAppTemplate = "live" | "cut" | "unpaid" | "final";

function parseScoreNum(raw: string): number {
  const s = String(raw || "E").trim();
  if (!s || s === "E") return 0;
  if (s.startsWith("+")) return parseInt(s.slice(1), 10) || 0;
  return parseInt(s, 10) || 0;
}

function formatPar(n: number): string {
  if (n === 0) return "E";
  return n > 0 ? `+${n}` : `${n}`;
}

export default function AdminPage() {
  const { theme, setTheme } = useTheme();
  const [password, setPassword] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [sweepers, setSweepers] = useState<Sweeper[]>([]);
  const [golfers, setGolfers] = useState<Golfer[]>([]);
  const [tournamentName, setTournamentName] = useState("Golf Major");
  const [dbSource, setDbSource] = useState<string>("");

  // Add user state
  const [newName, setNewName] = useState("");
  const [newMobile, setNewMobile] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [savingUser, setSavingUser] = useState(false);

  // Edit user state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Sweeper>>({});
  const [nabBsb, setNabBsb] = useState("083004");
  const [nabAccount, setNabAccount] = useState("000000000");

  // WhatsApp generator state
  const [waTemplate, setWaTemplate] = useState<WhatsAppTemplate>("live");
  const [waCustomText, setWaCustomText] = useState("");
  const [waCopied, setWaCopied] = useState(false);

  // Draft state
  const [draftOutput, setDraftOutput] = useState<
    Array<{ sweeperNo: string; participant: string; golfers: string[] }> | null
  >(null);
  const [pushingDraft, setPushingDraft] = useState(false);

  // WD Replacement state
  const [wdData, setWdData] = useState<{ affected: any[]; top3Backups: string[]; isWithinOneHour: boolean }>({
    affected: [],
    top3Backups: [],
    isWithinOneHour: false,
  });

  useEffect(() => {
    fetch("/api/admin/auth")
      .then((r) => r.json())
      .then((d) => {
        if (d.authenticated) setUnlocked(true);
      })
      .finally(() => setCheckingAuth(false));
  }, []);

  const loadAllData = async () => {
    try {
      const [sRes, gRes, wdRes] = await Promise.all([
        fetch(`/api/sweepers?tournament=${theme}`),
        fetch(`/api/golf-data?tournament=${theme}`),
        fetch(`/api/wd-replacement?tournament=${theme}`),
      ]);
      const sData = await sRes.json();
      const gData = await gRes.json();
      const wdJson = await wdRes.json();
      if (sData.sweepers) setSweepers(sData.sweepers);
      if (sData.source) setDbSource(sData.source);
      if (gData.leaderboard) setGolfers(gData.leaderboard);
      if (gData.tournamentName) setTournamentName(gData.tournamentName);
      if (wdJson.affected) setWdData({ affected: wdJson.affected, top3Backups: wdJson.top3Backups || [], isWithinOneHour: Boolean(wdJson.isWithinOneHour) });
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (unlocked) {
      loadAllData();
    }
  }, [unlocked, theme]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ passcode: password }),
    });
    if (res.ok) {
      setUnlocked(true);
      setPassword("");
    } else {
      alert("Incorrect commissioner passcode");
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setUnlocked(false);
  };

  // Add Sweeper
  const handleAddSweeper = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setSavingUser(true);
    try {
      const res = await fetch("/api/sweepers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentSlug: theme,
          name: newName.trim(),
          mobile: newMobile.trim(),
          email: newEmail.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add user");
      setNewName("");
      setNewMobile("");
      setNewEmail("");
      await loadAllData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSavingUser(false);
    }
  };

  // Start Editing
  const startEdit = (s: Sweeper) => {
    setEditingId(s.id);
    setEditForm({ ...s });
  };

  const saveEdit = async () => {
    if (!editingId) return;
    try {
      const res = await fetch("/api/sweepers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentSlug: theme,
          sweeperId: editingId,
          name: editForm.name,
          mobile: editForm.mobile,
          email: editForm.email,
          tier1: editForm.tier1,
          tier2: editForm.tier2,
          tier3: editForm.tier3,
          tier4: editForm.tier4,
          paid: editForm.paid,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      setEditingId(null);
      await loadAllData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const togglePaidQuick = async (s: Sweeper) => {
    try {
      const res = await fetch("/api/sweepers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentSlug: theme,
          sweeperId: s.id,
          paid: !s.paid,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Toggle failed");
      setSweepers((prev) => prev.map((x) => (x.id === s.id ? { ...x, paid: !x.paid } : x)));
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteSweeper = async (s: Sweeper) => {
    if (!confirm(`Remove ${s.name} (#${s.id}) from ${theme}?`)) return;
    try {
      const res = await fetch(`/api/sweepers?tournament=${theme}&sweeperId=${s.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Delete failed");
      }
      await loadAllData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Dynamic WhatsApp Update Builder
  const generatedWhatsAppText = useMemo(() => {
    const findOwner = (gName: string) => {
      const clean = gName.trim().toLowerCase();
      const s = sweepers.find(
        (x) =>
          x.tier1.trim().toLowerCase() === clean ||
          x.tier2.trim().toLowerCase() === clean ||
          x.tier3.trim().toLowerCase() === clean ||
          x.tier4.trim().toLowerCase() === clean
      );
      return s ? s.name : "Unowned";
    };

    const topGolfers = golfers.slice(0, 3).map((g) => {
      const owner = findOwner(g.name);
      return `• ${g.position} ${g.name} (${g.score}, ${g.thru || "-"}) — *${owner}*`;
    });

    const teamStandings = sweepers
      .map((s) => {
        const picks = [s.tier1, s.tier2, s.tier3, s.tier4].filter(Boolean);
        let total = 0;
        let cuts = 0;
        for (const p of picks) {
          const g = golfers.find((x) => x.name.trim().toLowerCase() === p.trim().toLowerCase());
          if (g) {
            const val = parseScoreNum(g.score);
            if (g.isCut) {
              cuts++;
              total += val * 2;
            } else {
              total += val;
            }
          }
        }
        return { name: s.name, total, cuts };
      })
      .sort((a, b) => a.total - b.total);

    const topTeams = teamStandings
      .slice(0, 3)
      .map((t, i) => `${i + 1}. *${t.name}* (${formatPar(t.total)}${t.cuts > 0 ? `, ${t.cuts} CUT` : ""})`);

    const biggestMover = [...golfers].sort((a, b) => (b.movement || 0) - (a.movement || 0))[0];
    const cutList = sweepers.filter((s) =>
      [s.tier1, s.tier2, s.tier3, s.tier4].some((p) => {
        const g = golfers.find((x) => x.name.trim().toLowerCase() === p.trim().toLowerCase());
        return g?.isCut;
      })
    );
    const unpaidList = sweepers.filter((s) => !s.paid);

    const siteUrl = typeof window !== "undefined" ? window.location.origin : "https://swingstakes.vercel.app";

    if (waTemplate === "live") {
      return [
        `⛳ *SWINGSTAKES LIVE PULSE — ${tournamentName}*`,
        ``,
        `🏆 *Individual Top 3:*`,
        ...(topGolfers.length ? topGolfers : ["• Waiting for tee-off..."]),
        ``,
        `👥 *Team Leaderboard:*`,
        ...(topTeams.length ? topTeams : ["• Draft pending"]),
        ...(biggestMover && biggestMover.movement > 0
          ? [``, `📈 *Charger:* ${biggestMover.name} (↑${biggestMover.movement}, owned by *${findOwner(biggestMover.name)}*)`]
          : []),
        ``,
        `📊 Live scores: ${siteUrl}`,
      ].join("\n");
    }

    if (waTemplate === "cut") {
      return [
        `✂️ *CUT LINE CARNAGE — ${tournamentName}*`,
        ``,
        cutList.length > 0
          ? `⚠️ *Teams hit with a Missed Cut (2x penalty):*\n${cutList.map((c) => `• ${c.name}`).join("\n")}`
          : `✅ Nobody has missed the cut yet — everyone still alive!`,
        ``,
        `🏆 *Current Team Pace:*`,
        ...topTeams,
        ``,
        `Check full damage: ${siteUrl}`,
      ].join("\n");
    }

    if (waTemplate === "unpaid") {
      return [
        `💸 *SWINGSTAKES ENTRY FEE ROLL CALL ($30)*`,
        ``,
        unpaidList.length > 0
          ? `Still waiting on:\n${unpaidList.map((u) => `• ${u.name}`).join("\n")}\n\nPay in 10 seconds with Apple Pay / Card via Stripe:\n👉 ${siteUrl}/join`
          : `🎉 Everyone is PAID UP! Total Pot: $${sweepers.length * 30}`,
      ].join("\n");
    }

    // final
    return [
      `🏆 *FINAL RESULTS — ${tournamentName}*`,
      ``,
      `🥇 *Individual Standings:*`,
      ...topGolfers,
      ``,
      `👥 *Lowest Team Totals:*`,
      ...topTeams,
      ``,
      `💰 Check payouts & Hall of Fame: ${siteUrl}`,
    ].join("\n");
  }, [waTemplate, golfers, sweepers, tournamentName]);

  useEffect(() => {
    setWaCustomText(generatedWhatsAppText);
  }, [generatedWhatsAppText]);

  const copyWhatsApp = () => {
    navigator.clipboard.writeText(waCustomText);
    setWaCopied(true);
    setTimeout(() => setWaCopied(false), 2000);
  };

  // Real 4-Tier Draft Generator from live ESPN field
  const handleDraftGeneration = () => {
    const count = sweepers.length;
    if (count === 0) {
      alert("No sweepers registered in this tournament yet.");
      return;
    }

    const poolNames =
      golfers.length >= count * 4
        ? golfers.map((g) => g.name)
        : Array.from({ length: count * 4 }).map((_, i) => `Golfer #${i + 1}`);

    const t1 = poolNames.slice(0, count);
    const t2 = poolNames.slice(count, count * 2);
    const t3 = poolNames.slice(count * 2, count * 3);
    const t4 = poolNames.slice(count * 3, count * 4);

    const shuffle = (arr: string[]) => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };

    const s1 = shuffle(t1);
    const s2 = shuffle(t2);
    const s3 = shuffle(t3);
    const s4 = shuffle(t4);

    const generated = sweepers.map((s, idx) => ({
      sweeperNo: s.id,
      participant: s.name,
      golfers: [s1[idx], s2[idx], s3[idx], s4[idx]],
    }));

    setDraftOutput(generated);
  };

  const handlePushDraft = async () => {
    if (!draftOutput) return;
    setPushingDraft(true);
    try {
      const res = await fetch("/api/admin/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentSlug: theme,
          allocations: draftOutput.map((d) => ({
            sweeperNo: d.sweeperNo,
            tier1: d.golfers[0],
            tier2: d.golfers[1],
            tier3: d.golfers[2],
            tier4: d.golfers[3],
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save draft");
      alert("Draft saved to Postgres database!");
      setDraftOutput(null);
      await loadAllData();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setPushingDraft(false);
    }
  };

  if (checkingAuth) {
    return <div className="min-h-screen flex items-center justify-center animate-pulse">Checking session...</div>;
  }

  if (!unlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 relative">
        <form
          onSubmit={handleLogin}
          className="glass-panel p-8 rounded-2xl max-w-sm w-full relative z-10 space-y-6 text-center border border-[var(--border)]"
        >
          <Lock className="w-12 h-12 mx-auto text-[var(--primary)]" />
          <h2 className="text-2xl font-black uppercase tracking-wider">Commissioner Login</h2>
          <p className="opacity-60 text-sm">Verified securely on the server.</p>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-black/20 border border-[var(--border)] rounded px-4 py-3 outline-none focus:border-[var(--primary)] text-center transition-colors font-medium"
            placeholder="Passcode"
          />
          <button
            type="submit"
            className="w-full bg-[var(--primary)] text-[var(--primary-foreground)] font-bold py-3 rounded hover:opacity-90 transition-opacity uppercase tracking-widest text-sm"
          >
            Unlock
          </button>
          <Link href="/" className="inline-flex items-center justify-center gap-1 mt-4 text-xs opacity-60 hover:opacity-100">
            <ArrowLeft className="w-3 h-3" /> Back to Dashboard
          </Link>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col p-4 md:p-6 max-w-6xl mx-auto space-y-8 pb-24">
      <header className="relative z-10 mt-4 flex flex-wrap gap-4 justify-between items-center bg-black/20 p-6 rounded-2xl border border-[var(--border)]">
        <div>
          <h1 className="text-2xl md:text-3xl font-black uppercase tracking-widest text-[var(--primary)] flex items-center gap-3">
            <Settings /> Commissioner Panel
          </h1>
          <p className="opacity-60 text-xs md:text-sm mt-1">
            Database: <span className="font-mono uppercase text-[var(--primary)]">{dbSource || "connecting"}</span> •{" "}
            {sweepers.length} sweepers in {theme}
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <select
            className="bg-[var(--card)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm outline-none cursor-pointer"
            value={theme}
            onChange={(e: any) => setTheme(e.target.value)}
          >
            <option value="ausopen">Australian Open</option>
            <option value="open">The Open</option>
            <option value="usopen">US Open</option>
            <option value="pga">PGA Championship</option>
            <option value="masters">The Masters</option>
          </select>
          <Link
            href="/admin/draft-studio"
            className="px-4 py-2 bg-[var(--primary)] text-[var(--primary-foreground)] rounded-lg hover:opacity-90 transition-opacity flex gap-2 items-center text-sm font-bold"
          >
            <Shuffle className="w-4 h-4" /> Streamer Draft Studio
          </Link>
          <Link
            href="/"
            className="px-4 py-2 bg-black/20 border border-[var(--border)] rounded-lg hover:bg-white/5 transition-colors flex gap-2 items-center text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" /> Leaderboard
          </Link>
          <button
            onClick={handleLogout}
            className="px-3 py-2 bg-red-500/10 border border-red-500/30 text-red-300 rounded-lg hover:bg-red-500/20 flex items-center gap-1.5 text-sm"
          >
            <LogOut className="w-4 h-4" /> Lock
          </button>
        </div>
      </header>

      {/* Dynamic WhatsApp Update Generator */}
      <section className="glass-panel p-6 rounded-2xl border border-[var(--border)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              <MessageSquare className="text-green-400" /> Dynamic WhatsApp Course Updates
            </h2>
            <p className="text-xs opacity-60 mt-1">
              Auto-generated from live ESPN scores, cut lines, and Stripe payment status.
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            {(
              [
                { id: "live", label: "Live Pulse" },
                { id: "cut", label: "Cut Drama" },
                { id: "unpaid", label: "Unpaid Chase" },
                { id: "final", label: "Final Wrap" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setWaTemplate(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  waTemplate === tab.id
                    ? "bg-green-500 text-black"
                    : "bg-black/30 border border-[var(--border)] hover:bg-white/5"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <textarea
          rows={8}
          value={waCustomText}
          onChange={(e) => setWaCustomText(e.target.value)}
          className="w-full bg-black/30 border border-[var(--border)] rounded-xl p-4 text-sm font-mono outline-none focus:border-green-400"
        />

        <div className="flex flex-wrap gap-3">
          <button
            onClick={copyWhatsApp}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-500 hover:bg-green-400 text-black font-bold text-sm transition-colors"
          >
            {waCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {waCopied ? "Copied to Clipboard!" : "Copy Update Text"}
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(waCustomText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-black/30 border border-[var(--border)] hover:bg-white/10 font-bold text-sm transition-colors"
          >
            <ExternalLink className="w-4 h-4" /> Open in WhatsApp
          </a>
        </div>

        {/* Personalized Direct Phone Alerts (SMS / WhatsApp) */}
        <div className="pt-4 border-t border-[var(--border)] space-y-3">
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--primary)] flex items-center gap-2">
              <Phone className="w-4 h-4" /> Direct Phone Alerts (Key Moments & End-of-Round)
            </h3>
            <p className="text-xs opacity-60">
              1-tap personalized SMS or WhatsApp alert for each player&apos;s live squad & individual position.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-60 overflow-y-auto pr-1">
            {sweepers
              .filter((s) => (s.mobile || "").trim())
              .map((s) => {
                const cleanPhone = s.mobile.replace(/[^0-9+]/g, "");
                const intlPhone = cleanPhone.startsWith("0") ? "61" + cleanPhone.slice(1) : cleanPhone.replace("+", "");
                const picks = [s.tier1, s.tier2, s.tier3, s.tier4].filter(Boolean);
                const liveSummary = picks
                  .map((p) => {
                    const g = golfers.find((x) => x.name.toLowerCase() === p.toLowerCase());
                    return g ? `${g.name} (${g.score}, ${g.position})` : p;
                  })
                  .join(", ");
                const alertMsg = `⛳ Hey ${s.name}! ${tournamentName} Update:\nYour Squad: ${liveSummary || "Draft pending"}\nLive Leaderboard: ${typeof window !== "undefined" ? window.location.origin : "https://swingstakes.vercel.app"}`;

                return (
                  <div key={s.id} className="bg-black/30 border border-[var(--border)] rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-bold truncate">{s.name}</div>
                      <div className="opacity-50 text-[11px]">{s.mobile}</div>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <a
                        href={`sms:${cleanPhone}?body=${encodeURIComponent(alertMsg)}`}
                        className="px-2.5 py-1.5 rounded-lg bg-blue-500/20 text-blue-300 hover:bg-blue-500/30 font-bold"
                      >
                        SMS
                      </a>
                      <a
                        href={`https://wa.me/${intlPhone}?text=${encodeURIComponent(alertMsg)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-green-500/20 text-green-300 hover:bg-green-500/30 font-bold"
                      >
                        WA
                      </a>
                    </div>
                  </div>
                );
              })}
            {sweepers.filter((s) => (s.mobile || "").trim()).length === 0 && (
              <p className="text-xs opacity-50 col-span-full">Add mobile numbers to sweepers below (or via /join) to enable 1-tap phone alerts.</p>
            )}
          </div>
        </div>
      </section>

      {/* Manage Sweepers & Mobile Contacts */}
      <section className="glass-panel p-6 rounded-2xl border border-[var(--border)] space-y-6">
        <div className="border-b border-[var(--border)] pb-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <UserPlus className="text-[var(--primary)]" /> Manage Users & Contacts ({sweepers.length})
          </h2>
          <p className="text-xs opacity-60 mt-1">
            Add new players, update mobile numbers for WhatsApp, edit golfer tiers, or toggle Paid status.
          </p>
        </div>

        <form onSubmit={handleAddSweeper} className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-black/20 p-4 rounded-xl border border-[var(--border)]">
          <input
            type="text"
            required
            placeholder="Name *"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="bg-black/30 border border-[var(--border)] rounded-lg px-3 py-2 text-sm outline-none focus:border-[var(--primary)]"
          />
          <input
            type="tel"
            placeholder="Mobile (e.g. 0412...)"
            value={newMobile}
            onChange={(e) => setNewMobile(e.target.value)}
            className="bg-black/30 border border-[var(--border)] rounded-lg px-3 py-2 text-sm outline-none focus:border-[var(--primary)]"
          />
          <input
            type="email"
            placeholder="Email (optional)"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            className="bg-black/30 border border-[var(--border)] rounded-lg px-3 py-2 text-sm outline-none focus:border-[var(--primary)]"
          />
          <button
            type="submit"
            disabled={savingUser}
            className="bg-[var(--primary)] text-[var(--primary-foreground)] font-bold rounded-lg px-4 py-2 text-sm hover:opacity-90 disabled:opacity-50"
          >
            {savingUser ? "Adding..." : "+ Add User"}
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-black/20 text-xs uppercase tracking-wider opacity-70">
                <th className="p-3">#</th>
                <th className="p-3">Name</th>
                <th className="p-3">Mobile</th>
                <th className="p-3">T1 – T4 Golfers</th>
                <th className="p-3 text-center">Paid</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {sweepers.map((s) => {
                const isEditing = editingId === s.id;
                const cleanPhone = (s.mobile || "").replace(/[^0-9+]/g, "");
                return (
                  <tr key={s.id} className="hover:bg-white/5">
                    <td className="p-3 font-mono opacity-60">{s.id}</td>
                    <td className="p-3 font-semibold">
                      {isEditing ? (
                        <div className="space-y-1">
                          <input
                            value={editForm.name || ""}
                            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                            className="w-full bg-black/40 border border-[var(--border)] rounded px-2 py-1 text-xs"
                          />
                          <input
                            value={editForm.email || ""}
                            placeholder="Email"
                            onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                            className="w-full bg-black/40 border border-[var(--border)] rounded px-2 py-1 text-xs"
                          />
                        </div>
                      ) : (
                        <div>
                          <div>{s.name}</div>
                          {s.email && <div className="text-[11px] opacity-50">{s.email}</div>}
                        </div>
                      )}
                    </td>
                    <td className="p-3">
                      {isEditing ? (
                        <input
                          value={editForm.mobile || ""}
                          placeholder="04..."
                          onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })}
                          className="w-32 bg-black/40 border border-[var(--border)] rounded px-2 py-1 text-xs"
                        />
                      ) : cleanPhone ? (
                        <a
                          href={`https://wa.me/${cleanPhone.startsWith("0") ? "61" + cleanPhone.slice(1) : cleanPhone}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-green-400 hover:underline text-xs"
                        >
                          <Phone className="w-3 h-3" /> {s.mobile}
                        </a>
                      ) : (
                        <span className="opacity-30 text-xs">No mobile</span>
                      )}
                    </td>
                    <td className="p-3">
                      {isEditing ? (
                        <div className="grid grid-cols-2 gap-1">
                          {(["tier1", "tier2", "tier3", "tier4"] as const).map((t) => (
                            <input
                              key={t}
                              value={(editForm[t] as string) || ""}
                              placeholder={t.toUpperCase()}
                              onChange={(e) => setEditForm({ ...editForm, [t]: e.target.value })}
                              className="bg-black/40 border border-[var(--border)] rounded px-2 py-1 text-xs"
                            />
                          ))}
                        </div>
                      ) : (
                        <div className="text-xs opacity-80">
                          {[s.tier1, s.tier2, s.tier3, s.tier4].filter(Boolean).join(" • ") || (
                            <span className="opacity-40 italic">Unassigned</span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="p-3 text-center">
                      <button onClick={() => togglePaidQuick(s)} title="Toggle Paid">
                        {s.paid ? (
                          <CheckCircle2 className="w-5 h-5 text-[var(--primary)] mx-auto" />
                        ) : (
                          <Circle className="w-5 h-5 opacity-30 mx-auto" />
                        )}
                      </button>
                    </td>
                    <td className="p-3 text-right">
                      {isEditing ? (
                        <div className="flex justify-end gap-2">
                          <button onClick={saveEdit} className="p-1.5 bg-green-500/20 text-green-300 rounded hover:bg-green-500/30">
                            <Save className="w-4 h-4" />
                          </button>
                          <button onClick={() => setEditingId(null)} className="p-1.5 bg-white/10 rounded hover:bg-white/20">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex justify-end gap-2">
                          <button onClick={() => startEdit(s)} className="p-1.5 bg-white/5 rounded hover:bg-white/15">
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDeleteSweeper(s)} className="p-1.5 bg-red-500/10 text-red-400 rounded hover:bg-red-500/20">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Winners Settlement & NAB Multi-Payment (ABA/IBF) */}
      <section className="glass-panel p-6 rounded-2xl border border-[var(--border)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              🏦 NAB Multi-Payment (ABA / IBF Export)
            </h2>
            <p className="text-xs opacity-60">
              Request winners&apos; BSB & Account # via WhatsApp, then download a ready-to-import NAB IBF/ABA batch file.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <input
              type="text"
              value={nabBsb}
              onChange={(e) => setNabBsb(e.target.value)}
              placeholder="Your NAB BSB"
              className="w-24 bg-black/30 border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-xs"
              title="Your NAB Trace BSB"
            />
            <input
              type="text"
              value={nabAccount}
              onChange={(e) => setNabAccount(e.target.value)}
              placeholder="Your NAB Acct"
              className="w-28 bg-black/30 border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-xs"
              title="Your NAB Trace Account #"
            />
            <button
              onClick={() => {
                const payable = sweepers.filter((s) => (s.bsb || "").trim() && (s.accountNumber || "").trim());
                if (payable.length === 0) {
                  alert("No sweepers have BSB & Account # entered yet. Request details via WhatsApp or edit a winner below.");
                  return;
                }
                const abaContent = generateNabAbaFile({
                  remitterName: "SWINGSTAKES",
                  userBsb: nabBsb,
                  userAccount: nabAccount,
                  payments: payable.slice(0, 3).map((s, idx) => ({
                    bsb: s.bsb!,
                    accountNumber: s.accountNumber!,
                    accountName: s.name,
                    amountCents: idx === 0 ? 35000 : idx === 1 ? 10000 : 15000,
                    reference: `SWINGSTAKES ${theme.toUpperCase()}`,
                  })),
                });
                const blob = new Blob([abaContent], { type: "text/plain;charset=utf-8" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `swingstakes_nab_${theme}.aba`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="px-4 py-2 rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] font-bold text-xs hover:opacity-90"
            >
              Download NAB .ABA / IBF
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {sweepers.slice(0, 3).map((s, idx) => {
            const prizeLabels = ["Indi 1st ($350)", "Runner-Up ($100)", "Team 1st ($150)"];
            const prizeAmts = [350, 100, 150];
            const cleanPhone = (s.mobile || "").replace(/[^0-9+]/g, "");
            const intlPhone = cleanPhone.startsWith("0") ? "61" + cleanPhone.slice(1) : cleanPhone.replace("+", "");
            const waBankReq = `🏆 Congrats ${s.name}! You're in line for *${prizeLabels[idx]}* in ${tournamentName}!\n\nPlease reply with your *BSB & Account Number* (or PayID) so I can load your payout into NAB Multi-Payment.`;
            return (
              <div key={s.id} className="bg-black/25 border border-[var(--border)] rounded-xl p-3.5 space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-[var(--primary)]">{prizeLabels[idx]}</span>
                  <span className="font-bold">{s.name}</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    placeholder="BSB (e.g. 083-004)"
                    defaultValue={s.bsb || ""}
                    onBlur={async (e) => {
                      await fetch("/api/sweepers", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ tournamentSlug: theme, sweeperId: s.id, bsb: e.target.value }),
                      });
                    }}
                    className="bg-black/40 border border-[var(--border)] rounded px-2 py-1 text-[11px]"
                  />
                  <input
                    placeholder="Account #"
                    defaultValue={s.accountNumber || ""}
                    onBlur={async (e) => {
                      await fetch("/api/sweepers", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ tournamentSlug: theme, sweeperId: s.id, accountNumber: e.target.value }),
                      });
                    }}
                    className="bg-black/40 border border-[var(--border)] rounded px-2 py-1 text-[11px]"
                  />
                </div>
                <a
                  href={`https://wa.me/${intlPhone}?text=${encodeURIComponent(waBankReq)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-green-400 hover:underline font-bold"
                >
                  <ExternalLink className="w-3 h-3" /> Request Bank Details (${prizeAmts[idx]})
                </a>
              </div>
            );
          })}
        </div>
      </section>

      {/* WD / Pulled-Out Golfer Monitor */}
      <section className="glass-panel p-6 rounded-2xl border border-[var(--border)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2">
              ⚠️ WD / Pulled-Out Golfer Monitor ({wdData.affected.length})
            </h2>
            <p className="text-xs opacity-60">
              Detects drafted golfers who withdrew pre-Round 1. Send 3 best-odds backups via WhatsApp or auto-assign within 1hr of tee-off.
            </p>
          </div>
          {wdData.affected.length > 0 && (
            <button
              onClick={async () => {
                const res = await fetch("/api/wd-replacement", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ tournamentSlug: theme, action: "auto-assign" }),
                });
                const d = await res.json();
                alert(`Auto-assigned ${d.assigned?.length || 0} replacement(s) with best available odds!`);
                await loadAllData();
              }}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs"
            >
              Auto-Assign Best Odds {wdData.isWithinOneHour ? "(<1hr Active!)" : ""}
            </button>
          )}
        </div>

        {wdData.affected.length === 0 ? (
          <p className="text-xs opacity-60">✅ All drafted golfers are currently active in the field.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {wdData.affected.map((item) => {
              const cleanPhone = (item.mobile || "").replace(/[^0-9+]/g, "");
              const intlPhone = cleanPhone.startsWith("0") ? "61" + cleanPhone.slice(1) : cleanPhone.replace("+", "");
              const joinUrl = `${typeof window !== "undefined" ? window.location.origin : "https://swingstakes.vercel.app"}/join?sweeper=${encodeURIComponent(item.sweeperName)}`;
              const waText = `⚠️ Hey ${item.sweeperName}! Your ${item.tierKey.toUpperCase()} golfer *${item.withdrawnGolfer}* has withdrawn from ${tournamentName}.\n\nTop 3 Best-Odds Replacements:\n1. ${item.top3Backups[0] || "TBD"}\n2. ${item.top3Backups[1] || "TBD"}\n3. ${item.top3Backups[2] || "TBD"}\n\nPick yours (or choose another) before 1hr prior to tee-off, otherwise #1 will be auto-assigned:\n👉 ${joinUrl}`;
              return (
                <div key={`${item.sweeperId}-${item.tierKey}`} className="bg-red-500/10 border border-red-400/40 rounded-xl p-4 space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-sm">{item.sweeperName} ({item.tierKey.toUpperCase()})</span>
                    <span className="text-red-300 font-bold">OUT: {item.withdrawnGolfer}</span>
                  </div>
                  <p className="opacity-75">Top 3 Backups: {item.top3Backups.join(" • ")}</p>
                  <a
                    href={`https://wa.me/${intlPhone}?text=${encodeURIComponent(waText)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-500 text-black font-bold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Send 3 Options via WhatsApp
                  </a>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Auto-Draft & Cache Tools */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="glass-panel p-6 rounded-2xl border border-[var(--border)] flex flex-col justify-between">
          <div>
            <h2 className="text-xl font-bold mb-3 flex items-center gap-2 border-b border-[var(--border)] pb-3">
              <Shuffle className="text-[var(--primary)]" /> 4-Tier Auto-Draft
            </h2>
            <p className="text-sm opacity-70 mb-6">
              Randomly assigns 1 golfer from each tier (from the live ESPN field of {golfers.length} players) across all {sweepers.length} registered sweepers.
            </p>
          </div>
          <button
            onClick={handleDraftGeneration}
            className="w-full bg-[var(--primary)] text-[var(--primary-foreground)] font-bold uppercase tracking-widest text-sm py-3.5 rounded-xl hover:opacity-90"
          >
            Run Draft Randomizer
          </button>
        </section>

        <section className="glass-panel p-6 rounded-2xl border border-[var(--border)] flex flex-col justify-between">
          <div>
            <h2 className="text-xl font-bold mb-3 flex items-center gap-2 border-b border-[var(--border)] pb-3">
              <RefreshCw className="text-[var(--primary)]" /> Force Data Refresh
            </h2>
            <p className="text-sm opacity-70 mb-6">
              Bust Next.js server cache to immediately sync fresh ESPN leaderboard data and Postgres entries.
            </p>
          </div>
          <button
            onClick={async () => {
              await forceRefresh();
              await loadAllData();
              alert("Cache Revalidated & Data Reloaded!");
            }}
            className="w-full px-6 py-3.5 bg-black/30 border border-[var(--border)] hover:bg-white/10 font-bold rounded-xl uppercase tracking-widest text-sm"
          >
            Flush Cache & Reload
          </button>
        </section>
      </div>

      {draftOutput && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel p-6 rounded-2xl border border-[var(--border)]"
        >
          <div className="flex flex-wrap justify-between items-center gap-4 mb-4">
            <h3 className="text-lg font-bold uppercase tracking-widest">Draft Preview ({theme})</h3>
            <button
              onClick={handlePushDraft}
              disabled={pushingDraft}
              className="px-6 py-2.5 bg-green-500 text-black font-bold rounded-lg hover:bg-green-400 disabled:opacity-50"
            >
              {pushingDraft ? "Saving..." : "Save Draft to Database"}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {draftOutput.map((d) => (
              <div key={d.sweeperNo} className="bg-black/20 border border-[var(--border)] p-4 rounded-lg">
                <p className="font-bold border-b border-[var(--border)] pb-2 mb-2 text-[var(--primary)]">
                  #{d.sweeperNo} {d.participant}
                </p>
                <ul className="text-sm space-y-1 opacity-80 list-disc list-inside">
                  {d.golfers.map((g, j) => (
                    <li key={j}>{g}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
