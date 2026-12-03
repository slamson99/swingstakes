"use client";

import React, { useState, useEffect, useMemo } from "react";
import { CheckCircle2, Circle, DollarSign, Award, Target, Lock, Unlock, CreditCard, Trophy } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";

interface Sweeper {
  id: string;
  name: string;
  email?: string;
  tier1: string;
  tier2: string;
  tier3: string;
  tier4: string;
  paid: boolean;
}

interface Golfer {
  id: string;
  name: string;
  score: string;
  isCut: boolean;
  position: string;
}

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

export function PayoutsView() {
  const { theme } = useTheme();
  const [participants, setParticipants] = useState<Sweeper[]>([]);
  const [golfers, setGolfers] = useState<Golfer[]>([]);
  const [isFinal, setIsFinal] = useState(false);
  const [hioCount, setHioCount] = useState<0 | 1 | 2>(0);
  const [passcode, setPasscode] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [selectedToPay, setSelectedToPay] = useState<string[]>([]);

  useEffect(() => {
    fetch("/api/admin/auth")
      .then(r => r.json())
      .then(d => { if (d.authenticated) setIsAdmin(true); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    async function load() {
      try {
        const [sRes, gRes] = await Promise.all([
          fetch(`/api/sweepers?tournament=${theme}`),
          fetch(`/api/golf-data?tournament=${theme}`),
        ]);
        const sData = await sRes.json();
        const gData = await gRes.json();
        if (sData.sweepers) setParticipants(sData.sweepers);
        if (gData.leaderboard) setGolfers(gData.leaderboard);
        setIsFinal(Boolean(gData.isFinal));
      } catch (err) {
        console.error("Failed to load payouts data", err);
      }
    }
    load();
    setSelectedToPay([]);
  }, [theme]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      if (res.ok) {
        setIsAdmin(true);
        setPasscode("");
      } else {
        alert("Invalid Admin Passcode");
      }
    } catch {
      alert("Login failed");
    }
  };

  const togglePaid = async (id: string, currentStatus: boolean) => {
    if (!isAdmin) return;
    setIsUpdating(true);
    try {
      const res = await fetch("/api/sweepers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentSlug: theme,
          sweeperId: id,
          paid: !currentStatus,
        })
      });
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || "Update failed");
      setParticipants(p => p.map(x => x.id === id ? { ...x, paid: !x.paid } : x));
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsUpdating(false);
    }
  };

  const togglePaySelection = (id: string) => {
    setSelectedToPay(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleMultiStripePay = async (targets: Sweeper[]) => {
    if (targets.length === 0) return;
    setIsUpdating(true);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentSlug: theme,
          sweeperNos: targets.map(t => t.id),
          sweeperNames: targets.map(t => t.name),
          email: targets.find(t => t.email)?.email,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Stripe Checkout error");
      if (data.url) window.location.href = data.url;
    } catch (err: any) {
      alert(err.message);
      setIsUpdating(false);
    }
  };

  const ENTRY_FEE = 30;
  const TOTAL_SWEEPERS = Math.max(20, participants.length);
  const totalPot = TOTAL_SWEEPERS * ENTRY_FEE;
  const scale = totalPot / 600;

  const baseWinner = Math.round(250 * scale);
  const runnerUp = Math.round(100 * scale);
  const teamTotal = Math.round(150 * scale);
  const hio1Prize = Math.round(70 * scale);
  const hio2Prize = Math.round(30 * scale);

  let actualWinnerPrize = baseWinner;
  let rolledOverAmount = 0;

  if (hioCount === 0) {
    rolledOverAmount = hio1Prize + hio2Prize;
    actualWinnerPrize += rolledOverAmount;
  } else if (hioCount === 1) {
    rolledOverAmount = hio2Prize;
    actualWinnerPrize += rolledOverAmount;
  }

  // Compute real live/final winners & tie-splitting
  const settlement = useMemo(() => {
    const findOwner = (gName: string) => {
      const clean = (gName || "").trim().toLowerCase();
      return participants.find(s =>
        (s.tier1 || "").trim().toLowerCase() === clean ||
        (s.tier2 || "").trim().toLowerCase() === clean ||
        (s.tier3 || "").trim().toLowerCase() === clean ||
        (s.tier4 || "").trim().toLowerCase() === clean
      );
    };

    // Only owned, non-cut golfers with an active score eligible for Individual prize
    const hasStarted = golfers.some(g => g.score && g.score !== "-" && g.score !== "");
    const ownedGolfers = hasStarted
      ? golfers
          .map(g => ({ golfer: g, owner: findOwner(g.name), scoreNum: parseScoreNum(g.score) }))
          .filter(x => x.owner && !x.golfer.isCut)
          .sort((a, b) => a.scoreNum - b.scoreNum)
      : [];

    let firstLabel = hasStarted ? "TBD (Draft Pending)" : "Awaiting Round 1 Tee-Off";
    let firstPerWinner = actualWinnerPrize;
    let secondLabel = hasStarted ? "TBD" : "Awaiting Round 1 Tee-Off";
    let secondPerWinner = runnerUp;

    if (ownedGolfers.length > 0) {
      const bestScore = ownedGolfers[0].scoreNum;
      const firstTied = ownedGolfers.filter(x => x.scoreNum === bestScore);

      if (firstTied.length > 1) {
        // Dead-heat split of 1st + 2nd
        firstPerWinner = Math.round(((actualWinnerPrize + runnerUp) / firstTied.length) * 100) / 100;
        firstLabel = `${firstTied.map(x => `${x.owner!.name} (${x.golfer.name})`).join(" & ")} • ${formatPar(bestScore)} (Split ${firstTied.length}-way)`;
        secondLabel = "Merged into 1st Tie Split";
        secondPerWinner = 0;
      } else {
        firstLabel = `${firstTied[0].owner!.name} (${firstTied[0].golfer.name}) • ${formatPar(bestScore)}`;
        const remaining = ownedGolfers.filter(x => x.scoreNum > bestScore);
        if (remaining.length > 0) {
          const secondScore = remaining[0].scoreNum;
          const secondTied = remaining.filter(x => x.scoreNum === secondScore);
          secondPerWinner = Math.round((runnerUp / secondTied.length) * 100) / 100;
          secondLabel = secondTied.length > 1
            ? `${secondTied.map(x => `${x.owner!.name} (${x.golfer.name})`).join(" & ")} • ${formatPar(secondScore)} (Split ${secondTied.length}-way)`
            : `${secondTied[0].owner!.name} (${secondTied[0].golfer.name}) • ${formatPar(secondScore)}`;
        }
      }
    }

    // Team Winner calculation
    const teamStandings = participants
      .filter(p => p.tier1 || p.tier2 || p.tier3 || p.tier4)
      .map(s => {
        const picks = [s.tier1, s.tier2, s.tier3, s.tier4].filter(Boolean);
        let sum = 0;
        for (const p of picks) {
          const g = golfers.find(x => x.name.trim().toLowerCase() === p.trim().toLowerCase());
          if (g) {
            const v = parseScoreNum(g.score);
            sum += g.isCut ? v * 2 : v;
          }
        }
        return { name: s.name, sum };
      })
      .sort((a, b) => a.sum - b.sum);

    let teamLabel = hasStarted ? "TBD (Draft Pending)" : "Awaiting Round 1 Tee-Off";
    let teamPerWinner = teamTotal;
    if (hasStarted && teamStandings.length > 0) {
      const bestTeam = teamStandings[0].sum;
      const tiedTeams = teamStandings.filter(t => t.sum === bestTeam);
      teamPerWinner = Math.round((teamTotal / tiedTeams.length) * 100) / 100;
      teamLabel = tiedTeams.length > 1
        ? `${tiedTeams.map(t => t.name).join(" & ")} • ${formatPar(bestTeam)} (Split ${tiedTeams.length}-way)`
        : `${tiedTeams[0].name} • ${formatPar(bestTeam)}`;
    }

    return { firstLabel, firstPerWinner, secondLabel, secondPerWinner, teamLabel, teamPerWinner };
  }, [participants, golfers, actualWinnerPrize, runnerUp, teamTotal]);

  const paidCount = participants.filter(p => p.paid).length;
  const totalCollected = paidCount * ENTRY_FEE;
  const selectedSweepers = participants.filter(p => selectedToPay.includes(p.id) && !p.paid);

  return (
    <div className="space-y-6 w-full max-w-full overflow-x-hidden">
      <div className="flex flex-col lg:flex-row gap-6">

        {/* Payments Tracker + Pay for Mates */}
        <div className="flex-1 glass-panel p-6 rounded-2xl border border-[var(--border)] relative overflow-hidden flex flex-col">
          <div className="flex justify-between items-start mb-6 gap-3">
            <div>
              <h3 className="text-xl font-bold mb-1 flex items-center gap-2">
                <DollarSign className="text-[var(--primary)]" />
                Entry Fee Tracking
              </h3>
              <p className="text-sm opacity-60">Pay for yourself or select multiple mates to pay together via Stripe.</p>
            </div>
            {!isAdmin ? (
              <form onSubmit={handleAdminLogin} className="flex gap-2">
                <input
                  type="password"
                  placeholder="Admin"
                  value={passcode}
                  onChange={e => setPasscode(e.target.value)}
                  className="w-20 px-2.5 py-1 rounded bg-black/20 border border-[var(--border)] text-xs focus:outline-none focus:border-[var(--primary)]"
                />
                <button type="submit" className="p-1.5 bg-black/40 rounded hover:bg-black/60 transition-colors">
                  <Lock className="w-4 h-4 opacity-50" />
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-1.5 text-[var(--primary)] text-xs font-bold bg-[var(--primary)]/10 px-3 py-1 rounded-full shrink-0">
                <Unlock className="w-3.5 h-3.5" /> Admin
              </div>
            )}
          </div>

          <div className="mb-4 bg-black/20 p-4 rounded-xl border border-[var(--border)]">
            <div className="flex justify-between items-center text-sm mb-2">
              <span className="opacity-60 uppercase tracking-wider font-bold">Collected</span>
              <span className="font-bold">${totalCollected} / ${totalPot} ({paidCount} paid)</span>
            </div>
            <div className="h-2 bg-black/40 rounded-full overflow-hidden">
              <div
                className="h-full bg-[var(--primary)] transition-all duration-500"
                style={{ width: `${Math.min(100, (paidCount / Math.max(1, TOTAL_SWEEPERS)) * 100)}%` }}
              />
            </div>
          </div>

          {selectedSweepers.length > 0 && (
            <div className="mb-4 p-3 rounded-xl bg-indigo-500/20 border border-indigo-400/40 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-bold">
                Selected {selectedSweepers.length}: {selectedSweepers.map(s => s.name).join(", ")}
              </span>
              <button
                onClick={() => handleMultiStripePay(selectedSweepers)}
                disabled={isUpdating}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <CreditCard className="w-3.5 h-3.5" /> Pay ${selectedSweepers.length * ENTRY_FEE} via Stripe
              </button>
            </div>
          )}

          <div className={`grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[420px] overflow-y-auto pr-1 ${isUpdating ? "opacity-50 pointer-events-none" : ""}`}>
            {participants.map(p => {
              const checked = selectedToPay.includes(p.id);
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between p-3 rounded-lg border transition-all
                    ${p.paid ? "bg-[var(--primary)]/10 border-[var(--primary)]/50" : checked ? "bg-indigo-500/15 border-indigo-400" : "bg-black/20 border-[var(--border)]"}`
                  }
                >
                  <button
                    onClick={() => isAdmin ? togglePaid(p.id, p.paid) : (!p.paid && togglePaySelection(p.id))}
                    className="flex items-center gap-2 flex-1 text-left cursor-pointer"
                    title={isAdmin ? "Click to toggle Paid (Admin)" : p.paid ? "Paid" : "Select to pay"}
                  >
                    {p.paid ? (
                      <CheckCircle2 className="text-[var(--primary)] w-5 h-5 shrink-0" />
                    ) : (
                      <Circle className={`w-5 h-5 shrink-0 ${checked ? "text-indigo-400" : "opacity-30"}`} />
                    )}
                    <span className={`font-medium text-sm truncate ${p.paid ? "" : "opacity-80"}`}>{p.name}</span>
                  </button>
                  {!p.paid && (
                    <button
                      onClick={() => handleMultiStripePay([p])}
                      className="ml-2 px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold flex items-center gap-1 shrink-0"
                    >
                      <CreditCard className="w-3 h-3" /> $30
                    </button>
                  )}
                </div>
              );
            })}
            {participants.length === 0 && <div className="col-span-2 text-center opacity-50 p-4">Loading Participants...</div>}
          </div>
        </div>

        {/* Live & Final Payout Settlement */}
        <div className="flex-1 glass-panel p-6 rounded-2xl border border-[var(--border)] flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h3 className="text-xl font-bold flex items-center gap-2">
              <Award className="text-[var(--primary)]" />
              {isFinal ? "Official Final Settlement" : "Live Prize Settlement"}
            </h3>
            <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${isFinal ? "bg-green-500/20 text-green-300" : "bg-yellow-500/15 text-yellow-300"}`}>
              {isFinal ? "Finalized" : "Live Projected"}
            </span>
          </div>
          <p className="text-sm opacity-60 mb-6">
            Total Pool: ${totalPot} • Ties split evenly (Dead-Heat rule).
          </p>

          <div className="mb-6 bg-black/20 p-4 rounded-xl border border-[var(--border)]">
            <div className="flex items-center gap-3 mb-3">
              <Target className="text-[var(--primary)]" />
              <div>
                <p className="font-bold text-sm">Hole-in-Ones Hit?</p>
                <p className="text-xs opacity-60">Unclaimed HIO money rolls into Individual 1st.</p>
              </div>
            </div>

            <div className="flex gap-2">
              {([0, 1, 2] as const).map(cnt => (
                <button
                  key={cnt}
                  onClick={() => setHioCount(cnt)}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg border transition-all ${hioCount === cnt ? "bg-[var(--primary)] text-[var(--primary-foreground)] border-transparent" : "border-[var(--border)] hover:bg-white/5"}`}
                >
                  {cnt === 2 ? "2+ Hits" : `${cnt} Hit${cnt === 1 ? "" : "s"}`}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 flex-1">
            <div className="bg-black/20 border border-[var(--border)] p-4 rounded-xl flex justify-between items-center gap-3 relative overflow-hidden">
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-yellow-400" />
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-widest opacity-60 font-bold flex items-center gap-1">
                  <Trophy className="w-3 h-3 text-yellow-400" /> Individual 1st
                </p>
                <p className="font-bold text-sm md:text-base truncate">{settlement.firstLabel}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-2xl font-black text-yellow-400">${settlement.firstPerWinner}</p>
                {rolledOverAmount > 0 && <p className="text-[10px] text-yellow-400/70">+${rolledOverAmount} HIO Rollover</p>}
              </div>
            </div>

            <div className="bg-black/20 border border-[var(--border)] p-4 rounded-xl flex justify-between items-center gap-3 relative overflow-hidden">
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-gray-300" />
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-widest opacity-60 font-bold">Individual Runner-Up</p>
                <p className="font-bold text-sm md:text-base truncate">{settlement.secondLabel}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xl font-black text-gray-300">${settlement.secondPerWinner}</p>
              </div>
            </div>

            <div className="bg-black/20 border border-[var(--border)] p-4 rounded-xl flex justify-between items-center gap-3 relative overflow-hidden">
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-400" />
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-widest opacity-60 font-bold">Lowest Team Total</p>
                <p className="font-bold text-sm md:text-base truncate">{settlement.teamLabel}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xl font-black text-blue-400">${settlement.teamPerWinner}</p>
              </div>
            </div>

            {hioCount >= 1 && (
              <div className="bg-[#1a2f24] border border-green-500/30 p-4 rounded-xl flex justify-between items-center relative overflow-hidden">
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-green-400" />
                <div>
                  <p className="text-xs uppercase tracking-widest text-green-400/70 font-bold">Hole in One (1st)</p>
                  <p className="font-bold text-sm text-green-100">First to Hit HIO</p>
                </div>
                <p className="text-lg font-black text-green-400">${hio1Prize}</p>
              </div>
            )}

            {hioCount === 2 && (
              <div className="bg-[#1a2f24] border border-green-500/30 p-4 rounded-xl flex justify-between items-center relative overflow-hidden">
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-green-400" />
                <div>
                  <p className="text-xs uppercase tracking-widest text-green-400/70 font-bold">Hole in One (2nd)</p>
                  <p className="font-bold text-sm text-green-100">Second to Hit HIO</p>
                </div>
                <p className="text-lg font-black text-green-400">${hio2Prize}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
