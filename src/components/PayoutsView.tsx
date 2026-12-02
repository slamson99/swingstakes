"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Circle, DollarSign, Award, Target, Lock, Unlock, CreditCard } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";

interface Sweeper {
  id: string;
  name: string;
  email?: string;
  paid: boolean;
}

export function PayoutsView() {
  const { theme } = useTheme();
  const [participants, setParticipants] = useState<Sweeper[]>([]);
  const [hioCount, setHioCount] = useState<0 | 1 | 2>(0);
  const [passcode, setPasscode] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    fetch("/api/admin/auth")
      .then(r => r.json())
      .then(d => { if (d.authenticated) setIsAdmin(true); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    async function getSweepers() {
      try {
        const res = await fetch(`/api/sweepers?tournament=${theme}`);
        const data = await res.json();
        if (data.sweepers) setParticipants(data.sweepers);
      } catch (err) {
        console.error("Failed to load sweepers", err);
      }
    }
    getSweepers();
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
      if (!res.ok) {
        throw new Error(resData.error || "Update failed");
      }
      
      setParticipants(p => p.map(x => x.id === id ? { ...x, paid: !x.paid } : x));
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleStripePay = async (sweeper: Sweeper) => {
    setIsUpdating(true);
    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentSlug: theme,
          sweeperNo: sweeper.id,
          sweeperName: sweeper.name,
          email: sweeper.email,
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
  const TOTAL_SWEEPERS = 20;
  const totalPot = TOTAL_SWEEPERS * ENTRY_FEE; 
  
  const baseWinner = 250;
  const runnerUp = 100;
  const teamTotal = 150;
  const hio1Prize = 70;
  const hio2Prize = 30;

  let actualWinnerPrize = baseWinner;
  let rolledOverAmount = 0;

  if (hioCount === 0) {
    rolledOverAmount = hio1Prize + hio2Prize;
    actualWinnerPrize += rolledOverAmount;
  } else if (hioCount === 1) {
    rolledOverAmount = hio2Prize;
    actualWinnerPrize += rolledOverAmount;
  }

  const paidCount = participants.filter(p => p.paid).length;
  const totalCollected = paidCount * ENTRY_FEE;

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row gap-8">
        
        {/* Payments Tracker */}
        <div className="flex-1 glass-panel p-6 rounded-2xl border border-[var(--border)] relative overflow-hidden">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h3 className="text-xl font-bold mb-1 flex items-center gap-2">
                <DollarSign className="text-[var(--primary)]" />
                Entry Fee Tracking
              </h3>
              <p className="text-sm opacity-60">Track who has paid their ${ENTRY_FEE} entry fee.</p>
            </div>
            {!isAdmin ? (
              <form onSubmit={handleAdminLogin} className="flex gap-2">
                <input 
                  type="password" 
                  placeholder="Passcode" 
                  value={passcode}
                  onChange={e => setPasscode(e.target.value)}
                  className="w-24 px-3 py-1 rounded bg-black/20 border border-[var(--border)] text-sm focus:outline-none focus:border-[var(--primary)]"
                />
                <button type="submit" className="p-1.5 bg-black/40 rounded hover:bg-black/60 transition-colors">
                  <Lock className="w-4 h-4 opacity-50" />
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-2 text-[var(--primary)] text-sm font-bold bg-[var(--primary)]/10 px-3 py-1 rounded-full">
                <Unlock className="w-4 h-4" /> Admin Access
              </div>
            )}
          </div>

          <div className="mb-6 bg-black/20 p-4 rounded-xl border border-[var(--border)]">
            <div className="flex justify-between items-center text-sm mb-2">
              <span className="opacity-60 uppercase tracking-wider font-bold">Collected</span>
              <span className="font-bold">${totalCollected} / ${totalPot}</span>
            </div>
            <div className="h-2 bg-black/40 rounded-full overflow-hidden">
              <div 
                className="h-full bg-[var(--primary)] transition-all duration-500" 
                style={{ width: `${(paidCount / Math.max(1, TOTAL_SWEEPERS)) * 100}%` }}
              />
            </div>
          </div>

          <div className={`grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[400px] overflow-y-auto pr-2 ${isUpdating ? "opacity-50 pointer-events-none" : ""}`}>
            {participants.map(p => (
              <div
                key={p.id}
                className={`flex items-center justify-between p-3 rounded-lg border transition-all 
                  ${p.paid ? "bg-[var(--primary)]/10 border-[var(--primary)]/50" : "bg-black/20 border-[var(--border)]"}`
                }
              >
                <button
                  onClick={() => togglePaid(p.id, p.paid)}
                  disabled={!isAdmin}
                  className={`flex items-center gap-2 flex-1 text-left ${isAdmin ? "cursor-pointer hover:opacity-80" : "cursor-default"}`}
                >
                  {p.paid ? <CheckCircle2 className="text-[var(--primary)] w-5 h-5 shrink-0" /> : <Circle className="opacity-30 w-5 h-5 shrink-0" />}
                  <span className={`font-medium truncate ${p.paid ? "" : "opacity-70"}`}>{p.name}</span>
                </button>
                {!p.paid && (
                  <button
                    onClick={() => handleStripePay(p)}
                    title="Pay $30 via Stripe"
                    className="ml-2 px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold flex items-center gap-1 shrink-0"
                  >
                    <CreditCard className="w-3 h-3" /> Pay
                  </button>
                )}
              </div>
            ))}
            {participants.length === 0 && <div className="col-span-2 text-center opacity-50 p-4">Loading Participants...</div>}
          </div>
        </div>

        {/* Live Payout Simulator */}
        <div className="flex-1 glass-panel p-6 rounded-2xl border border-[var(--border)] flex flex-col">
          <h3 className="text-xl font-bold mb-1 flex items-center gap-2">
            <Award className="text-[var(--primary)]" />
            Live Payout Pool
          </h3>
          <p className="text-sm opacity-60 mb-6">Displaying breakdown of the ${totalPot} pool.</p>
          
          <div className="mb-6 bg-black/20 p-4 rounded-xl border border-[var(--border)]">
            <div className="flex items-center gap-3 mb-3">
              <Target className="text-[var(--primary)]" />
              <div>
                <p className="font-bold">Total Hole-in-Ones Hit?</p>
                <p className="text-xs opacity-60">Adjust to calculate unallocated HIO rollovers.</p>
              </div>
            </div>
            
            <div className="flex gap-2">
              <button 
                onClick={() => setHioCount(0)}
                className={`flex-1 py-2 text-sm font-bold rounded-lg border transition-all ${hioCount === 0 ? "bg-[var(--primary)] text-[var(--primary-foreground)] border-transparent" : "border-[var(--border)] hover:bg-white/5"}`}
              >
                0 Hit
              </button>
              <button 
                onClick={() => setHioCount(1)}
                className={`flex-1 py-2 text-sm font-bold rounded-lg border transition-all ${hioCount === 1 ? "bg-[var(--primary)] text-[var(--primary-foreground)] border-transparent" : "border-[var(--border)] hover:bg-white/5"}`}
              >
                1 Hit
              </button>
              <button 
                onClick={() => setHioCount(2)}
                className={`flex-1 py-2 text-sm font-bold rounded-lg border transition-all ${hioCount === 2 ? "bg-[var(--primary)] text-[var(--primary-foreground)] border-transparent" : "border-[var(--border)] hover:bg-white/5"}`}
              >
                2+ Hits
              </button>
            </div>
          </div>

          <div className="space-y-4 flex-1">
            <div className="bg-black/20 border border-[var(--border)] p-4 rounded-xl flex justify-between items-center relative overflow-hidden">
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-yellow-400" />
              <div>
                <p className="text-xs uppercase tracking-widest opacity-60 font-bold">Individual Winner</p>
                <p className="font-bold text-lg">Tied Example</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-black text-yellow-400">${actualWinnerPrize}</p>
                {rolledOverAmount > 0 && <p className="text-[10px] text-yellow-400/70">+ ${rolledOverAmount} Rollover Included</p>}
              </div>
            </div>

            <div className="bg-black/20 border border-[var(--border)] p-4 rounded-xl flex justify-between items-center relative overflow-hidden">
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-gray-300" />
              <div>
                <p className="text-xs uppercase tracking-widest opacity-60 font-bold">Runner Up</p>
                <p className="font-bold text-lg">Tied Example</p>
              </div>
              <div className="text-right">
                <p className="text-xl font-black text-gray-300">${runnerUp}</p>
              </div>
            </div>

            <div className="bg-black/20 border border-[var(--border)] p-4 rounded-xl flex justify-between items-center relative overflow-hidden">
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-400" />
              <div>
                <p className="text-xs uppercase tracking-widest opacity-60 font-bold">Lowest Team Total</p>
                <p className="font-bold text-lg">Tied Example</p>
              </div>
              <div className="text-right">
                <p className="text-xl font-black text-blue-400">${teamTotal}</p>
              </div>
            </div>

            {hioCount >= 1 && (
              <div className="bg-[#1a2f24] border border-green-500/30 p-4 rounded-xl flex justify-between items-center relative overflow-hidden">
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-green-400" />
                <div>
                  <p className="text-xs uppercase tracking-widest text-green-400/70 font-bold">Hole in One (1st)</p>
                  <p className="font-bold text-sm text-green-100">First to Hit HIO</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-black text-green-400">${hio1Prize}</p>
                </div>
              </div>
            )}

            {hioCount === 2 && (
              <div className="bg-[#1a2f24] border border-green-500/30 p-4 rounded-xl flex justify-between items-center relative overflow-hidden">
                <div className="absolute left-0 top-0 bottom-0 w-1 bg-green-400" />
                <div>
                  <p className="text-xs uppercase tracking-widest text-green-400/70 font-bold">Hole in One (2nd)</p>
                  <p className="font-bold text-sm text-green-100">Second to Hit HIO</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-black text-green-400">${hio2Prize}</p>
                </div>
              </div>
            )}
          </div>
          
        </div>
      </div>
    </div>
  );
}
