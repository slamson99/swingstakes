"use client";

import React, { useEffect, useMemo, useState } from "react";
import { MessageCircle, Send, ExternalLink, Sparkles, Swords, CreditCard, CheckCircle2, AlertCircle, Tv } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { motion } from "framer-motion";
import { GolfAvatar } from "@/components/GolfAvatar";

interface BanterMsg {
  id: number;
  authorName: string;
  message: string;
  reactions: Record<string, number>;
  createdAt: string;
}

interface Sweeper {
  id: string;
  name: string;
  mobile?: string;
  email?: string;
  tier1: string;
  tier2: string;
  tier3: string;
  tier4: string;
  avatarConfig?: any;
}

interface Golfer {
  id: string;
  name: string;
  score: string;
  position: string;
  movement: number;
  isCut: boolean;
  r1: number;
  r2: number;
  r3: number;
  r4: number;
}

interface H2HBet {
  id: number;
  proposerName: string;
  targetName: string;
  betType: "team" | "golfer";
  proposerPick: string;
  targetPick: string;
  stakeCents: number;
  chargeCents: number;
  status: string;
  proposerPaid: boolean;
  targetPaid: boolean;
}

const QUICK_PROMPTS = [
  "🔥 My Tier 1 is cooking right now!",
  "✂️ Praying for the cut line...",
  "💀 Who drafted this bloke?!",
  "⛳ Birdie train has left the station!",
];

const EMOJIS = ["🔥", "💀", "⛳", "😂"];

function parseScoreNum(raw: string): number {
  const s = String(raw || "E").trim();
  if (!s || s === "E" || s === "-") return 0;
  if (s.startsWith("+")) return parseInt(s.slice(1), 10) || 0;
  return parseInt(s, 10) || 0;
}

export function BanterFeed() {
  const { theme } = useTheme();
  const [messages, setMessages] = useState<BanterMsg[]>([]);
  const [sweepers, setSweepers] = useState<Sweeper[]>([]);
  const [golfers, setGolfers] = useState<Golfer[]>([]);
  const [h2hBets, setH2hBets] = useState<H2HBet[]>([]);
  const [tournamentName, setTournamentName] = useState("Australian Open");

  const [authorName, setAuthorName] = useState("");
  const [text, setText] = useState("");
  const [posting, setPosting] = useState(false);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);

  // H2H Builder state
  const [betType, setBetType] = useState<"team" | "golfer">("team");
  const [targetName, setTargetName] = useState("");
  const [proposerGolfer, setProposerGolfer] = useState("");
  const [targetGolfer, setTargetGolfer] = useState("");
  const [stakeDollars, setStakeDollars] = useState(20);
  const [submittingH2H, setSubmittingH2H] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("swingstakes_my_sweeper");
      if (saved) setAuthorName(saved);
    } catch {}
  }, []);

  const loadAll = async () => {
    try {
      const [bRes, sRes, gRes, hRes] = await Promise.all([
        fetch(`/api/banter?tournament=${theme}`),
        fetch(`/api/sweepers?tournament=${theme}`),
        fetch(`/api/golf-data?tournament=${theme}`),
        fetch(`/api/h2h?tournament=${theme}`),
      ]);
      const [bData, sData, gData, hData] = await Promise.all([bRes.json(), sRes.json(), gRes.json(), hRes.json()]);
      if (bData.messages) setMessages(bData.messages);
      if (sData.sweepers) setSweepers(sData.sweepers);
      if (gData.leaderboard) setGolfers(gData.leaderboard);
      if (gData.tournamentName) setTournamentName(gData.tournamentName);
      if (hData.bets) setH2hBets(hData.bets);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadAll();
    const id = setInterval(loadAll, 20000);
    return () => clearInterval(id);
  }, [theme]);

  const getAvatarCfg = (name: string) => {
    return sweepers.find((s) => s.name.toLowerCase() === name.toLowerCase())?.avatarConfig || null;
  };

  // Live Commentary & X.com Highlights
  const commentary = useMemo(() => {
    const leader = golfers[0];
    const mover = [...golfers].sort((a, b) => (b.movement || 0) - (a.movement || 0))[0];
    const cuts = golfers.filter((g) => g.isCut).length;
    const xQuery = encodeURIComponent(`${tournamentName} golf highlights`);
    const leaderX = leader ? encodeURIComponent(`${leader.name} golf`) : xQuery;
    return { leader, mover, cuts, xQuery, leaderX };
  }, [golfers, tournamentName]);

  // Reasonable-Swing Validation for H2H
  const swingCheck = useMemo(() => {
    const roundsDone = golfers.some((g) => g.r4 > 0) ? 4 : golfers.some((g) => g.r3 > 0) ? 3 : golfers.some((g) => g.r2 > 0) ? 2 : 1;
    const maxGap = betType === "team" ? (roundsDone >= 4 ? 8 : roundsDone === 3 ? 12 : 18) : (roundsDone >= 4 ? 4 : roundsDone === 3 ? 6 : 10);

    const getTeamSum = (sName: string) => {
      const s = sweepers.find((x) => x.name.toLowerCase() === sName.toLowerCase());
      if (!s) return 0;
      return [s.tier1, s.tier2, s.tier3, s.tier4].filter(Boolean).reduce((sum, p) => {
        const g = golfers.find((x) => x.name.toLowerCase() === p.toLowerCase());
        if (!g) return sum;
        const v = parseScoreNum(g.score);
        return sum + (g.isCut ? v * 2 : v);
      }, 0);
    };

    if (betType === "team") {
      if (!authorName || !targetName) return { valid: false, reason: "Select yourself and an opponent", gap: 0, maxGap, hasCut: false };
      const gap = Math.abs(getTeamSum(authorName) - getTeamSum(targetName));
      return {
        valid: gap <= maxGap,
        gap,
        maxGap,
        hasCut: false,
        reason: gap <= maxGap ? `Fair Swing (${gap} strokes apart • Max ${maxGap})` : `Blocked: ${gap} strokes apart exceeds ${maxGap}-stroke R${roundsDone} limit`,
      };
    }

    if (!proposerGolfer || !targetGolfer) return { valid: false, reason: "Select both golfers", gap: 0, maxGap, hasCut: false };
    const g1 = golfers.find((x) => x.name.toLowerCase() === proposerGolfer.toLowerCase());
    const g2 = golfers.find((x) => x.name.toLowerCase() === targetGolfer.toLowerCase());
    const hasCut = Boolean(g1?.isCut || g2?.isCut);
    const gap = Math.abs(parseScoreNum(g1?.score || "E") - parseScoreNum(g2?.score || "E"));
    return {
      valid: !hasCut && gap <= maxGap,
      gap,
      maxGap,
      hasCut,
      reason: hasCut
        ? "Blocked: One of the golfers has missed the cut"
        : gap <= maxGap
          ? `Fair Swing (${gap} strokes apart • Max ${maxGap})`
          : `Blocked: ${gap} strokes apart exceeds ${maxGap}-stroke limit`,
    };
  }, [betType, authorName, targetName, proposerGolfer, targetGolfer, golfers, sweepers]);

  const roundedChargeDollars = Math.ceil(((Math.max(5, stakeDollars) * 100) * 1.07 + 30) / 100);

  const handleProposeH2H = async () => {
    if (!authorName || !targetName || !swingCheck.valid) return;
    setSubmittingH2H(true);
    try {
      const pPick = betType === "team" ? `${authorName}'s Team` : proposerGolfer;
      const tPick = betType === "team" ? `${targetName}'s Team` : targetGolfer;
      const res = await fetch("/api/h2h", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentSlug: theme,
          proposerName: authorName,
          targetName,
          betType,
          proposerPick: pPick,
          targetPick: tPick,
          stakeDollars,
          scoreGap: swingCheck.gap,
          maxAllowedGap: swingCheck.maxGap,
          hasCut: swingCheck.hasCut,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create H2H");

      const proposerObj = sweepers.find((s) => s.name.toLowerCase() === authorName.toLowerCase());
      const payRes = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentSlug: theme,
          h2hBetId: data.bet.id,
          h2hRole: "proposer",
          h2hAmountCents: data.bet.chargeCents,
          h2hDescription: `H2H: ${pPick} vs ${tPick} ($${stakeDollars} stake → $${stakeDollars * 2} pot)`,
          email: proposerObj?.email,
        }),
      });
      const payData = await payRes.json();
      if (payData.url) window.location.href = payData.url;
    } catch (err: any) {
      alert(err.message);
      setSubmittingH2H(false);
    }
  };

  const handleAcceptH2H = async (bet: H2HBet) => {
    const targetObj = sweepers.find((s) => s.name.toLowerCase() === bet.targetName.toLowerCase());
    const payRes = await fetch("/api/stripe/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tournamentSlug: theme,
        h2hBetId: bet.id,
        h2hRole: "target",
        h2hAmountCents: bet.chargeCents,
        h2hDescription: `Accept H2H #${bet.id}: ${bet.proposerPick} vs ${bet.targetPick}`,
        email: targetObj?.email,
      }),
    });
    const payData = await payRes.json();
    if (payData.url) window.location.href = payData.url;
  };

  const handlePost = async (e: React.FormEvent, customMsg?: string) => {
    e?.preventDefault();
    const bodyText = customMsg || text;
    if (!authorName.trim() || !bodyText.trim()) return;
    setPosting(true);
    try {
      const res = await fetch("/api/banter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tournamentSlug: theme, authorName: authorName.trim(), message: bodyText.trim() }),
      });
      if (res.ok) {
        if (!customMsg) setText("");
        await loadAll();
      }
    } finally {
      setPosting(false);
    }
  };

  const handleReact = async (id: number, emoji: string) => {
    const res = await fetch("/api/banter", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, emoji }),
    });
    if (res.ok) {
      const data = await res.json();
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, reactions: data.reactions } : m)));
    }
  };

  const shareToWhatsApp = (msg: BanterMsg) => {
    const siteUrl = typeof window !== "undefined" ? window.location.origin : "https://swingstakes.vercel.app";
    const payload = `🏌️ *Swingstakes Clubhouse*\n*${msg.authorName}:* "${msg.message}"\n\nJoin the banter: ${siteUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(payload)}`, "_blank", "noopener,noreferrer");
  };

  const handleTextChange = (val: string) => {
    setText(val);
    const match = val.match(/@([a-zA-Z0-9 _-]*)$/);
    setMentionQuery(match ? match[1].toLowerCase() : null);
  };

  const insertMention = (name: string) => {
    setText((prev) => prev.replace(/@([a-zA-Z0-9 _-]*)$/, `@${name} `));
    setMentionQuery(null);
  };

  const renderMessageWithMentions = (msgText: string) => {
    const parts = msgText.split(/(@[A-Za-z0-9_]+(?:\s[A-Za-z0-9_]+)?)/g);
    return parts.map((part, i) =>
      part.startsWith("@") ? (
        <span key={i} className="text-[var(--primary)] font-bold bg-[var(--primary)]/10 px-1 rounded">
          {part}
        </span>
      ) : (
        <React.Fragment key={i}>{part}</React.Fragment>
      )
    );
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Live Course Commentary & X.com Highlights */}
      <div className="glass-panel p-5 rounded-2xl border border-[var(--border)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl md:text-2xl font-black uppercase tracking-wider flex items-center gap-2">
            <Tv className="text-[var(--primary)] w-5 h-5" /> Clubhouse Commentary & X.com Highlights
          </h2>
          <div className="flex flex-wrap gap-2">
            <a
              href={`https://x.com/search?q=${commentary.xQuery}&f=live`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-black/50 border border-white/20 hover:border-[var(--primary)] text-xs font-bold flex items-center gap-1"
            >
              𝕏 Live Highlights <ExternalLink className="w-3 h-3" />
            </a>
            {commentary.leader && (
              <a
                href={`https://x.com/search?q=${commentary.leaderX}&f=live`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-black/50 border border-white/20 hover:border-[var(--primary)] text-xs font-bold flex items-center gap-1"
              >
                𝕏 {commentary.leader.name} Shots <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="bg-black/30 rounded-xl p-3 border border-white/5">
            <span className="opacity-50 uppercase font-bold block text-[10px]">Tournament Lead</span>
            <strong>{commentary.leader ? `${commentary.leader.name} (${commentary.leader.score})` : "Awaiting Tee-Off"}</strong>
          </div>
          <div className="bg-black/30 rounded-xl p-3 border border-white/5">
            <span className="opacity-50 uppercase font-bold block text-[10px]">Biggest Mover</span>
            <strong>{commentary.mover && commentary.mover.movement > 0 ? `${commentary.mover.name} (↑${commentary.mover.movement})` : "Play starting soon"}</strong>
          </div>
          <div className="bg-black/30 rounded-xl p-3 border border-white/5">
            <span className="opacity-50 uppercase font-bold block text-[10px]">Cut Carnage</span>
            <strong>{commentary.cuts > 0 ? `${commentary.cuts} players missed cut` : "Everyone still alive"}</strong>
          </div>
        </div>
      </div>

      {/* Head-to-Head (H2H) Betting Arena */}
      <div className="glass-panel p-5 rounded-2xl border border-[var(--border)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
          <div>
            <h3 className="text-lg font-black uppercase tracking-wider flex items-center gap-2 text-[var(--primary)]">
              <Swords className="w-5 h-5" /> Clubhouse H2H Hold Bets
            </h3>
            <p className="text-xs opacity-60">
              <strong>Hold Bet:</strong> Your card is only authorised when you propose — it is <strong>only charged if your opponent accepts</strong>. If declined, the hold is released with $0 fee.
            </p>
          </div>
          <div className="flex gap-1.5 bg-black/30 p-1 rounded-lg border border-[var(--border)] text-xs">
            <button onClick={() => setBetType("team")} className={`px-3 py-1 rounded font-bold ${betType === "team" ? "bg-[var(--primary)] text-black" : "opacity-60"}`}>Team vs Team</button>
            <button onClick={() => setBetType("golfer")} className={`px-3 py-1 rounded font-bold ${betType === "golfer" ? "bg-[var(--primary)] text-black" : "opacity-60"}`}>Golfer vs Golfer</button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <select value={authorName} onChange={(e) => setAuthorName(e.target.value)} className="bg-[var(--card)] border border-[var(--border)] rounded-lg px-3 py-2 outline-none">
            <option value="">-- Your Name --</option>
            {sweepers.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>
          <select value={targetName} onChange={(e) => setTargetName(e.target.value)} className="bg-[var(--card)] border border-[var(--border)] rounded-lg px-3 py-2 outline-none">
            <option value="">-- Challenge Mate --</option>
            {sweepers.filter((s) => s.name !== authorName).map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
          </select>
          {betType === "golfer" && (
            <>
              <select value={proposerGolfer} onChange={(e) => setProposerGolfer(e.target.value)} className="bg-[var(--card)] border border-[var(--border)] rounded-lg px-3 py-2 outline-none">
                <option value="">-- Your Golfer --</option>
                {golfers.slice(0, 80).map((g) => <option key={g.id} value={g.name}>{g.name} ({g.score})</option>)}
              </select>
              <select value={targetGolfer} onChange={(e) => setTargetGolfer(e.target.value)} className="bg-[var(--card)] border border-[var(--border)] rounded-lg px-3 py-2 outline-none">
                <option value="">-- Their Golfer --</option>
                {golfers.slice(0, 80).map((g) => <option key={g.id} value={g.name}>{g.name} ({g.score})</option>)}
              </select>
            </>
          )}
          <div className="flex items-center gap-2 bg-black/30 border border-[var(--border)] rounded-lg px-3 py-2">
            <span className="opacity-60">Stake $</span>
            <input type="number" min={5} value={stakeDollars} onChange={(e) => setStakeDollars(Number(e.target.value))} className="w-16 bg-transparent font-bold outline-none" />
            <span className="text-[10px] opacity-60 ml-auto">Pay ${roundedChargeDollars} (Pot ${stakeDollars * 2})</span>
          </div>
          <button
            onClick={handleProposeH2H}
            disabled={!swingCheck.valid || submittingH2H}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center justify-center gap-1.5 disabled:opacity-40"
          >
            <CreditCard className="w-3.5 h-3.5" /> {submittingH2H ? "Opening Stripe..." : `Propose Hold Bet ($${roundedChargeDollars} Hold)`}
          </button>
        </div>

        <div className={`text-xs flex items-center gap-1.5 ${swingCheck.valid ? "text-green-400" : "text-amber-300"}`}>
          {swingCheck.valid ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
          <span>{swingCheck.reason}</span>
        </div>

        {/* Active H2H Challenges */}
        {h2hBets.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
            {h2hBets.map((bet) => {
              const targetObj = sweepers.find((s) => s.name.toLowerCase() === bet.targetName.toLowerCase());
              const cleanPhone = (targetObj?.mobile || "").replace(/[^0-9+]/g, "");
              const intlPhone = cleanPhone.startsWith("0") ? "61" + cleanPhone.slice(1) : cleanPhone.replace("+", "");
              const waChallenge = `⚔️ Hey ${bet.targetName}! *${bet.proposerName}* just challenged you to a *$${bet.stakeCents / 100} H2H Bet* ($${(bet.stakeCents * 2) / 100} pot) on Swingstakes!\n\n${bet.proposerPick} 🆚 ${bet.targetPick}\n\nAccept & lock in here:\n👉 https://swingstakes.vercel.app/?tab=banter`;
              return (
                <div key={bet.id} className="bg-black/35 border border-[var(--border)] rounded-xl p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <GolfAvatar name={bet.proposerName} config={getAvatarCfg(bet.proposerName)} size={36} />
                      <span className="font-bold">{bet.proposerName}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-[var(--primary)]/20 text-[var(--primary)] font-black">VS • ${(bet.stakeCents * 2) / 100} POT</span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold">{bet.targetName}</span>
                      <GolfAvatar name={bet.targetName} config={getAvatarCfg(bet.targetName)} size={36} />
                    </div>
                  </div>
                  <div className="text-[11px] opacity-75 text-center">{bet.proposerPick} vs {bet.targetPick}</div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10">
                    <span className="uppercase font-bold text-[10px] opacity-70">Status: {bet.status}</span>
                    <div className="flex gap-2">
                      <a href={`https://wa.me/${intlPhone}?text=${encodeURIComponent(waChallenge)}`} target="_blank" rel="noopener noreferrer" className="px-2.5 py-1 rounded bg-green-500/20 text-green-300 font-bold">
                        WhatsApp Alert
                      </a>
                      {!bet.targetPaid && bet.status !== "declined" && (
                        <>
                          <button onClick={() => handleAcceptH2H(bet)} className="px-2.5 py-1 rounded bg-indigo-600 text-white font-bold">
                            Accept & Pay ${bet.chargeCents / 100}
                          </button>
                          <button
                            onClick={async () => {
                              await fetch("/api/h2h", {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ h2hId: bet.id, action: "decline" }),
                              });
                              await loadAll();
                            }}
                            className="px-2.5 py-1 rounded bg-red-500/20 text-red-300 font-bold"
                          >
                            Decline / Release Hold
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Banter Feed */}
      <form onSubmit={(e) => handlePost(e)} className="glass-panel p-5 rounded-2xl border border-[var(--border)] space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-black uppercase tracking-wider text-sm flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-[var(--primary)]" /> Clubhouse Banter
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select value={authorName} onChange={(e) => setAuthorName(e.target.value)} required className="bg-[var(--card)] border border-[var(--border)] rounded-xl px-3 py-2.5 text-sm outline-none">
            <option value="">-- Who are you? --</option>
            {sweepers.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
            <option value="Commissioner">Commissioner</option>
          </select>
          <div className="sm:col-span-2 relative">
            <input
              type="text"
              required
              value={text}
              onChange={(e) => handleTextChange(e.target.value)}
              placeholder="Drop banter or type @ to tag a mate..."
              className="w-full bg-black/20 border border-[var(--border)] rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[var(--primary)]"
            />
            {mentionQuery !== null && (
              <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-[var(--card)] border border-[var(--primary)] rounded-xl shadow-2xl max-h-40 overflow-y-auto">
                {sweepers
                  .filter((s) => s.name.toLowerCase().includes(mentionQuery))
                  .slice(0, 6)
                  .map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => insertMention(s.name)}
                      className="w-full text-left px-3 py-2 text-xs hover:bg-[var(--primary)]/20 flex items-center gap-2"
                    >
                      <GolfAvatar name={s.name} config={s.avatarConfig} size={22} />
                      <span className="font-bold">@{s.name}</span>
                    </button>
                  ))}
              </div>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((q) => (
              <button key={q} type="button" onClick={() => setText(q)} className="text-xs px-2.5 py-1 rounded-full bg-black/30 border border-[var(--border)] hover:border-[var(--primary)]">
                {q}
              </button>
            ))}
          </div>
          <button type="submit" disabled={posting} className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] font-bold text-sm">
            <Send className="w-4 h-4" /> {posting ? "Sending..." : "Post Banter"}
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {messages.map((m, idx) => (
          <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.02 }} className="glass-panel p-4 rounded-xl border border-[var(--border)] flex gap-3">
            <GolfAvatar name={m.authorName} config={getAvatarCfg(m.authorName)} size={44} />
            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex justify-between items-start gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[var(--primary)]">{m.authorName}</span>
                  <span className="text-[11px] opacity-40">{new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                </div>
                <button onClick={() => shareToWhatsApp(m)} className="text-xs flex items-center gap-1 text-green-400 hover:underline">
                  <ExternalLink className="w-3 h-3" /> WhatsApp
                </button>
              </div>
              <p className="text-sm leading-relaxed">{renderMessageWithMentions(m.message)}</p>
              <div className="flex items-center gap-2">
                {EMOJIS.map((emoji) => {
                  const count = m.reactions?.[emoji] || 0;
                  return (
                    <button key={emoji} onClick={() => handleReact(m.id, emoji)} className={`px-2.5 py-0.5 rounded-full text-xs border ${count > 0 ? "bg-[var(--primary)]/15 border-[var(--primary)]/50" : "bg-black/20 border-[var(--border)] opacity-60"}`}>
                      {emoji} {count > 0 && <span className="font-bold ml-1">{count}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        ))}
        {messages.length === 0 && (
          <div className="glass-panel p-8 rounded-2xl border border-[var(--border)] text-center opacity-60 text-sm">
            <Sparkles className="w-6 h-6 mx-auto mb-1 text-[var(--primary)]" /> Clubhouse is quiet — start the banter!
          </div>
        )}
      </div>
    </div>
  );
}
