"use client";

import React, { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, ChevronUp, ChevronDown, User, Users, Download, Trophy, Flame, Scissors } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { formatAESTShort } from "@/lib/time";
import { getPlayerProfile } from "@/lib/player-profiles";
import { GolfAvatar } from "@/components/GolfAvatar";
import Link from "next/link";

interface Golfer {
  id: string;
  name: string;
  headshot: string;
  flag: string;
  position: string;
  score: string;
  movement: number;
  r1: string;
  r2: string;
  r3: string;
  r4: string;
  linescores: any[];
  isCut: boolean;
  status: string;
  statusObj: any;
  thru: string;
}

interface Sweeper {
  id: string;
  name: string;
  tier1: string;
  tier2: string;
  tier3: string;
  tier4: string;
  paid: boolean;
  division?: number;
  avatarConfig?: any;
}

type SortKey = "position" | "name" | "owner" | "r1" | "r2" | "r3" | "r4" | "thru" | "score";
type SortDirection = "asc" | "desc";

export function LeaderboardView() {
  const { theme } = useTheme();
  const [golfers, setGolfers] = useState<Golfer[]>([]);
  const [sweepers, setSweepers] = useState<Sweeper[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchOwner, setSearchOwner] = useState("All");
  const [viewMode, setViewMode] = useState<"Individual" | "Teams">("Individual");
  const [isFinal, setIsFinal] = useState(false);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: SortDirection }>({
    key: "position",
    direction: "asc"
  });

  const [lastSynced, setLastSynced] = useState<string>("");
  const [apiTournamentName, setApiTournamentName] = useState<string>("Golf");
  const [mySweeperName, setMySweeperName] = useState<string>("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("swingstakes_my_sweeper");
      if (saved) setMySweeperName(saved);
    } catch {}
  }, []);

  const handleSelectMe = (name: string) => {
    setMySweeperName(name);
    try {
      if (name) localStorage.setItem("swingstakes_my_sweeper", name);
      else localStorage.removeItem("swingstakes_my_sweeper");
    } catch {}
  };

  useEffect(() => {
    let intervalId: NodeJS.Timeout;

    async function fetchData() {
      try {
        const [espnRes, sweepersRes] = await Promise.all([
          fetch(`/api/golf-data?tournament=${theme}`),
          fetch(`/api/sweepers?tournament=${theme}`)
        ]);
        
        const espnData = await espnRes.json();
        const sweepersData = await sweepersRes.json();

        if (espnData.leaderboard) setGolfers(espnData.leaderboard);
        if (espnData.lastSynced) setLastSynced(espnData.lastSynced);
        if (espnData.tournamentName) setApiTournamentName(espnData.tournamentName);
        if (espnData.isFinal) setIsFinal(true);
        if (sweepersData.sweepers) setSweepers(sweepersData.sweepers);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }

    fetchData();

    if (!isFinal) {
      intervalId = setInterval(fetchData, 30000); // 30 sec polling when active
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [theme, isFinal]);

  const safeRender = (val: any): string | number => {
    if (val == null) return "-";
    if (typeof val === "object") {
      return val.displayValue || val.value || val.displayName || val.name || JSON.stringify(val);
    }
    return val;
  };

  const calculateScoreValue = (rawScore: any) => {
    if (rawScore == null) return 0;
    let scoreStr = String(rawScore).trim();
    if (typeof rawScore === "object") {
      scoreStr = String(rawScore.displayValue || rawScore.value || "E").trim();
    }
    if (scoreStr === "" || scoreStr === "E") return 0;
    if (scoreStr.startsWith("+")) return parseInt(scoreStr.replace("+", ""), 10) || 0;
    if (scoreStr.startsWith("-")) return parseInt(scoreStr, 10) || 0;
    const parsed = parseInt(scoreStr, 10);
    return isNaN(parsed) ? 0 : parsed;
  };

  const parseNum = (val: any) => {
    const parsed = parseInt(String(val), 10);
    return isNaN(parsed) ? 0 : parsed;
  };

  const getOwnerInfo = (golferName: string) => {
    const cleanGolfer = (golferName || "").trim().toLowerCase();
    const sweeper = sweepers.find(s => 
      (s.tier1 || "").trim().toLowerCase() === cleanGolfer ||
      (s.tier2 || "").trim().toLowerCase() === cleanGolfer ||
      (s.tier3 || "").trim().toLowerCase() === cleanGolfer ||
      (s.tier4 || "").trim().toLowerCase() === cleanGolfer
    );
    if (sweeper) {
      let tier = "";
      if ((sweeper.tier1 || "").trim().toLowerCase() === cleanGolfer) tier = "T1";
      if ((sweeper.tier2 || "").trim().toLowerCase() === cleanGolfer) tier = "T2";
      if ((sweeper.tier3 || "").trim().toLowerCase() === cleanGolfer) tier = "T3";
      if ((sweeper.tier4 || "").trim().toLowerCase() === cleanGolfer) tier = "T4";
      return { owner: sweeper.name, tier };
    }
    return { owner: "Unowned", tier: "" };
  };

  const handleSort = (key: SortKey) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc"
    }));
  };

  const processedGolfers = useMemo(() => {
    const list = golfers.map(g => {
      let finalScoreDisplay = String(safeRender(g.score));
      let finalScoreVal = calculateScoreValue(g.score);
      const { owner, tier } = getOwnerInfo(g.name);
      
      const r1Num = parseNum(g.r1);
      const r2Num = parseNum(g.r2);
      const r3Num = parseNum(g.r3);
      const r4Num = parseNum(g.r4);
      let totalStrokes = r1Num + r2Num + r3Num + r4Num;
      
      if (g.isCut) {
        const missedCutStrokes = (r1Num + r2Num) * 2;
        if (missedCutStrokes > 0) {
           totalStrokes = missedCutStrokes;
           finalScoreVal = finalScoreVal * 2; 
           finalScoreDisplay = finalScoreVal > 0 ? `+${finalScoreVal}` : finalScoreVal === 0 ? "E" : `${finalScoreVal}`;
        }
      }

      let displayThru = g.thru;
      const tState = g.statusObj?.type?.state;
      const tId = g.statusObj?.type?.id;
      
      if (isFinal || tId === "3" || g.statusObj?.type?.name === "STATUS_FINAL") {
        displayThru = "F";
      } else if (tState === "in") {
        if (g.statusObj?.hole) {
          displayThru = `Hole ${g.statusObj.hole}`;
        } else if (displayThru && !displayThru.toLowerCase().includes("hole")) {
           const match = displayThru.match(/\d+/);
           if (match) displayThru = `Hole ${match[0]}`;
        }
      } else if (tState === "pre") {
        const teeTimeStr = g.statusObj?.teeTime || displayThru;
        if (teeTimeStr && teeTimeStr.includes("T") && teeTimeStr.endsWith("Z")) {
          try {
            displayThru = formatAESTShort(teeTimeStr);
          } catch(e) {
            displayThru = teeTimeStr;
          }
        } else {
          displayThru = teeTimeStr;
        }
      }

      const isActive = tState === "in" && !g.isCut && !isFinal;

      return { 
        ...g, 
        owner, 
        tier, 
        finalScoreVal, 
        finalScoreDisplay, 
        totalStrokes,
        displayThru,
        isActive,
        r1Num, r2Num, r3Num, r4Num,
        posVal: parseNum(g.position.replace('T', '')) || 999 
      };
    }).filter(g => searchOwner === "All" || g.owner === searchOwner);

    return list.sort((a, b) => {
      const { key, direction } = sortConfig;
      let valA: any = a[key as keyof typeof a];
      let valB: any = b[key as keyof typeof b];

      if (key === "position") { valA = a.posVal; valB = b.posVal; }
      if (key === "score") { valA = a.finalScoreVal; valB = b.finalScoreVal; }
      if (key === "r1") { valA = a.r1Num; valB = b.r1Num; }
      if (key === "r2") { valA = a.r2Num; valB = b.r2Num; }
      if (key === "r3") { valA = a.r3Num; valB = b.r3Num; }
      if (key === "r4") { valA = a.r4Num; valB = b.r4Num; }
      
      if (valA < valB) return direction === "asc" ? -1 : 1;
      if (valA > valB) return direction === "asc" ? 1 : -1;
      return 0;
    });
  }, [golfers, searchOwner, sortConfig, sweepers, isFinal]);

  const teamLeaderboard = useMemo(() => {
    if (viewMode !== "Teams") return [];
    const teams = sweepers.map(sweeper => {
      const teamMates = [
        golfers.find(g => (g.name || "").trim().toLowerCase() === (sweeper.tier1 || "").trim().toLowerCase()),
        golfers.find(g => (g.name || "").trim().toLowerCase() === (sweeper.tier2 || "").trim().toLowerCase()),
        golfers.find(g => (g.name || "").trim().toLowerCase() === (sweeper.tier3 || "").trim().toLowerCase()),
        golfers.find(g => (g.name || "").trim().toLowerCase() === (sweeper.tier4 || "").trim().toLowerCase()),
      ];
      let teamAggregatePar = 0;
      let playersCounted = 0;
      let hasCutPlayer = false;
      
      const details = teamMates.map((g, index) => {
        if (!g) return { name: sweeper[`tier${index + 1}` as keyof Sweeper] as string, score: "N/A", val: 0, isCut: false, isActive: false };
        let val = calculateScoreValue(g.score);
        let display = safeRender(g.score);

        if (g.isCut) {
          hasCutPlayer = true;
          val = val * 2;
          display = val > 0 ? `+${val}*` : val === 0 ? "E*" : `${val}*`;
        }

        const tState = g.statusObj?.type?.state;
        const isActive = (tState === "in" || g.statusObj?.period > 0) && !g.isCut && !isFinal;
        
        teamAggregatePar += val;
        playersCounted++;
        return { name: g.name, score: display, val, isCut: g.isCut, isActive };
      });

      return {
        sweeperName: sweeper.name,
        paid: sweeper.paid,
        teamAggregatePar,
        teamAggregateDisplay: teamAggregatePar > 0 ? `+${teamAggregatePar}` : teamAggregatePar === 0 ? "E" : `${teamAggregatePar}`,
        playersCounted,
        hasCutPlayer,
        details
      };
    });
    return teams.sort((a, b) => a.teamAggregatePar - b.teamAggregatePar);
  }, [sweepers, golfers, viewMode, isFinal]);

  const SortIcon = ({ colKey }: { colKey: SortKey }) => {
    if (sortConfig.key !== colKey) return <span className="opacity-0 w-3 inline-block" />;
    return sortConfig.direction === "asc" ? <ChevronUp className="w-3 h-3 inline-block ml-1" /> : <ChevronDown className="w-3 h-3 inline-block ml-1" />;
  };

  const handleDownloadCSV = () => {
    const csvContent = "Golfer Name,Current Score\n"
      + processedGolfers.map(g => `"${g.name}","${g.finalScoreDisplay}"`).join("\n");
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const encodedUri = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `swingstakes_field_${theme}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(encodedUri);
  };

  const raceToPot = useMemo(() => {
    const owned = processedGolfers.filter(g => g.owner !== "Unowned" && !g.isCut).sort((a, b) => a.finalScoreVal - b.finalScoreVal);
    const indi1 = owned[0];
    const indi2 = owned.find(g => g.finalScoreVal > (indi1?.finalScoreVal ?? 999)) || owned[1];

    const teams = sweepers
      .filter(s => s.tier1 || s.tier2 || s.tier3 || s.tier4)
      .map(s => {
        const picks = [s.tier1, s.tier2, s.tier3, s.tier4].filter(Boolean);
        let sum = 0;
        for (const p of picks) {
          const g = golfers.find(x => x.name.trim().toLowerCase() === p.trim().toLowerCase());
          if (g) {
            const v = calculateScoreValue(g.score);
            sum += g.isCut ? v * 2 : v;
          }
        }
        return { name: s.name, sum };
      })
      .sort((a, b) => a.sum - b.sum);

    const bestTeam = teams[0];
    const worstTeam = teams.length > 1 ? teams[teams.length - 1] : null;
    const leadScore = processedGolfers[0]?.finalScoreVal ?? 0;

    // Daily Micro-Prizes
    const r1Starter = [...processedGolfers].filter(g => g.r1Num > 0).sort((a, b) => a.r1Num - b.r1Num)[0] || null;
    const biggestCharger = [...processedGolfers].filter(g => (g.movement || 0) > 0).sort((a, b) => (b.movement || 0) - (a.movement || 0))[0] || null;

    // Sweat Meter / H2H Rivalry for Remembered User
    let mySweat: { rank: number; sum: number; rivalText: string; avatarConfig?: any } | null = null;
    if (mySweeperName && teams.length > 0) {
      const idx = teams.findIndex(t => t.name.toLowerCase() === mySweeperName.toLowerCase());
      if (idx >= 0) {
        const me = teams[idx];
        const sw = sweepers.find(s => s.name.toLowerCase() === mySweeperName.toLowerCase());
        let rivalText = "Tied for the lead!";
        if (idx === 0 && teams[1]) {
          const leadBy = teams[1].sum - me.sum;
          rivalText = leadBy > 0 ? `Leading ${teams[1].name} by ${leadBy} shot${leadBy === 1 ? "" : "s"}!` : `Tied with ${teams[1].name} at the top!`;
        } else if (idx > 0) {
          const ahead = teams[idx - 1];
          const behindBy = me.sum - ahead.sum;
          rivalText = `${behindBy} shot${behindBy === 1 ? "" : "s"} behind ${ahead.name} (#${idx})`;
        }
        mySweat = { rank: idx + 1, sum: me.sum, rivalText, avatarConfig: sw?.avatarConfig };
      }
    }

    return { indi1, indi2, bestTeam, worstTeam, leadScore, r1Starter, biggestCharger, mySweat };
  }, [processedGolfers, sweepers, golfers, mySweeperName]);

  if (loading) {
     return <div className="p-12 text-center animate-pulse text-xl">Loading Live Leaderboard...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Race to the Pot Broadcast Ticker */}
      {(raceToPot.indi1 || raceToPot.bestTeam) && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="glass-panel p-4 rounded-xl border border-yellow-400/30 flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-widest text-yellow-400 font-bold flex items-center gap-1">
                <Trophy className="w-3 h-3" /> Indi Leader ($350)
              </p>
              <p className="font-bold truncate">{raceToPot.indi1 ? `${raceToPot.indi1.owner} (${raceToPot.indi1.name})` : "TBD"}</p>
            </div>
            <span className="text-xl font-black text-yellow-400 ml-2">{raceToPot.indi1?.finalScoreDisplay || "-"}</span>
          </div>

          <div className="glass-panel p-4 rounded-xl border border-gray-300/20 flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-widest opacity-60 font-bold flex items-center gap-1">
                <Flame className="w-3 h-3 text-orange-400" /> Runner-Up ($100)
              </p>
              <p className="font-bold truncate">{raceToPot.indi2 ? `${raceToPot.indi2.owner} (${raceToPot.indi2.name})` : "TBD"}</p>
            </div>
            <span className="text-xl font-black opacity-90 ml-2">{raceToPot.indi2?.finalScoreDisplay || "-"}</span>
          </div>

          <div className="glass-panel p-4 rounded-xl border border-blue-400/30 flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-widest text-blue-400 font-bold flex items-center gap-1">
                <Users className="w-3 h-3" /> Team Leader ($150)
              </p>
              <p className="font-bold truncate">{raceToPot.bestTeam ? raceToPot.bestTeam.name : "Draft Pending"}</p>
            </div>
            <span className="text-xl font-black text-blue-400 ml-2">
              {raceToPot.bestTeam ? (raceToPot.bestTeam.sum > 0 ? `+${raceToPot.bestTeam.sum}` : raceToPot.bestTeam.sum === 0 ? "E" : raceToPot.bestTeam.sum) : "-"}
            </span>
          </div>
        </div>
      )}

      {/* Daily Micro-Prizes & Remember-Me Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-black/25 border border-[var(--border)] rounded-xl px-3 py-2">
        <div className="flex flex-wrap items-center gap-3">
          {raceToPot.r1Starter && (
            <span>⚡ <strong>R1 Low:</strong> {raceToPot.r1Starter.name} ({raceToPot.r1Starter.r1Num})</span>
          )}
          {raceToPot.biggestCharger && (
            <span>📈 <strong>Mover:</strong> {raceToPot.biggestCharger.name} (↑{raceToPot.biggestCharger.movement})</span>
          )}
          {raceToPot.worstTeam && (
            <span>🥄 <strong>Wooden Spoon:</strong> {raceToPot.worstTeam.name} ({raceToPot.worstTeam.sum > 0 ? `+${raceToPot.worstTeam.sum}` : raceToPot.worstTeam.sum})</span>
          )}
          {!raceToPot.r1Starter && !raceToPot.biggestCharger && !raceToPot.worstTeam && (
            <span className="opacity-60">🎯 Daily side-prizes & Wooden Spoon activate once Round 1 tees off.</span>
          )}
        </div>
        {sweepers.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="opacity-60">I am:</span>
            <select
              value={mySweeperName}
              onChange={(e) => handleSelectMe(e.target.value)}
              className="bg-[var(--card)] border border-[var(--border)] rounded px-2 py-1 text-xs outline-none cursor-pointer"
            >
              <option value="">Select yourself</option>
              {sweepers.map((s) => (
                <option key={s.id} value={s.name}>{s.name}</option>
              ))}
            </select>
          </div>
        )}
      </div>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-6">
        <div>
          <h2 className="text-3xl font-black uppercase tracking-wider mb-2">{isFinal ? "Final Results" : "Live Leaderboard"}</h2>
          <p className="opacity-60 text-sm">Real-time {apiTournamentName || "Golf"} data synced via ESPN. {lastSynced && `Last Synced: ${lastSynced}`}</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto items-stretch sm:items-end flex-wrap justify-between">
          <div className="flex bg-black/20 p-1 rounded-lg border border-[var(--border)] w-full sm:w-auto mt-2 sm:mt-0">
            <button 
              onClick={() => setViewMode("Individual")}
              className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-bold transition-all ${viewMode === "Individual" ? "bg-[var(--primary)] text-[var(--primary-foreground)] shadow-sm" : "opacity-60 hover:opacity-100"}`}
            >
              <User className="w-4 h-4" /> Individuals
            </button>
            <button 
              onClick={() => setViewMode("Teams")}
              className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-bold transition-all ${viewMode === "Teams" ? "bg-[var(--primary)] text-[var(--primary-foreground)] shadow-sm" : "opacity-60 hover:opacity-100"}`}
            >
              <Users className="w-4 h-4" /> Teams
            </button>
          </div>

          <button
            onClick={handleDownloadCSV}
            className="hidden md:flex items-center gap-2 px-4 py-2 bg-black/20 border border-[var(--border)] rounded-lg text-sm font-bold hover:bg-white/5 transition-colors"
          >
            <Download className="w-4 h-4" /> CSV
          </button>

          {viewMode === "Individual" && (
            <div className="relative w-full sm:w-48 mt-2 sm:mt-0">
              <label className="text-xs uppercase tracking-widest opacity-50 mb-1 block">Filter</label>
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-3 opacity-50" />
                <select 
                  className="w-full bg-[var(--card)] border border-[var(--border)] rounded-lg pl-10 pr-4 py-2 appearance-none focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-sm md:text-base outline-none cursor-pointer"
                  value={searchOwner}
                  onChange={e => setSearchOwner(e.target.value)}
                >
                  <option value="All">All Golfers</option>
                  {sweepers.length > 0 && Array.from(new Set(sweepers.map(s => (s.name || "").trim()))).filter(Boolean).sort().map(ownerName => (
                    <option key={ownerName} value={ownerName}>{ownerName}</option>
                  ))}
                  <option value="Unowned">Unowned Field</option>
                </select>
              </div>
            </div>
          )}
        </div>
      </div>

      {viewMode === "Individual" ? (
        <div className="w-full overflow-x-hidden rounded-xl border border-[var(--border)] glass-panel">
          <table className="w-full text-left border-collapse table-auto text-xs sm:text-sm md:text-base">
            <thead>
              <tr className="bg-black/20 text-[10px] sm:text-xs uppercase tracking-wider cursor-pointer">
                <th className="p-2 sm:p-3 md:p-4 w-11 sm:w-16 text-center hover:bg-white/5" onClick={() => handleSort("position")}>Pos <SortIcon colKey="position" /></th>
                <th className="p-2 sm:p-3 md:p-4 hover:bg-white/5" onClick={() => handleSort("name")}>Golfer <SortIcon colKey="name" /></th>
                <th className="p-3 md:p-4 hidden md:table-cell hover:bg-white/5" onClick={() => handleSort("owner")}>Owner <SortIcon colKey="owner" /></th>
                <th className="p-3 md:p-4 text-center hidden md:table-cell hover:bg-white/5" onClick={() => handleSort("r1")}>R1 <SortIcon colKey="r1" /></th>
                <th className="p-3 md:p-4 text-center hidden md:table-cell hover:bg-white/5" onClick={() => handleSort("r2")}>R2 <SortIcon colKey="r2" /></th>
                <th className="p-3 md:p-4 text-center hidden md:table-cell hover:bg-white/5" onClick={() => handleSort("r3")}>R3 <SortIcon colKey="r3" /></th>
                <th className="p-3 md:p-4 text-center hidden md:table-cell hover:bg-white/5" onClick={() => handleSort("r4")}>R4 <SortIcon colKey="r4" /></th>
                <th className="p-3 md:p-4 text-center hover:bg-white/5" onClick={() => handleSort("thru")}>Thru <SortIcon colKey="thru" /></th>
                <th className="p-3 md:p-4 text-right hover:bg-white/5" onClick={() => handleSort("score")}>Score <SortIcon colKey="score" /></th>
                <th className="p-3 md:p-4 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {processedGolfers.map((g, i) => (
                <React.Fragment key={g.id}>
                  <motion.tr 
                    initial={{ opacity: 0, x: -10 }} 
                    animate={{ opacity: 1, x: 0 }} 
                    transition={{ delay: i * 0.02 }}
                    onClick={() => setExpandedRow(expandedRow === g.id ? null : g.id)}
                    className={`hover:bg-green-900/20 cursor-pointer transition-colors ${g.isCut ? "opacity-50" : ""} ${expandedRow === g.id ? "bg-white/5" : ""} ${mySweeperName && g.owner.toLowerCase() === mySweeperName.toLowerCase() ? "bg-[var(--primary)]/10 border-l-4 border-l-[var(--primary)]" : ""}`}
                  >
                    <td className="p-3 md:p-4 text-center font-bold">
                      <div className="flex flex-col items-center justify-center gap-0.5">
                        <span>{safeRender(g.position)}</span>
                        {(g.movement || 0) > 0 && <span className="text-green-400 text-[10px] flex items-center leading-none"><ChevronUp className="w-3 h-3"/>{g.movement}</span>}
                        {(g.movement || 0) < 0 && <span className="text-red-400 text-[10px] flex items-center leading-none"><ChevronDown className="w-3 h-3"/>{Math.abs(g.movement)}</span>}
                        {(g.movement || 0) === 0 && <span className="text-gray-500 text-[10px] font-mono leading-none">-</span>}
                      </div>
                    </td>
                    <td className="p-2 sm:p-3 md:p-4 min-w-0">
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
                          {g.headshot && (
                            <img src={g.headshot} alt={g.name} className="w-6 h-6 sm:w-8 sm:h-8 rounded-full object-cover bg-black/30 border border-[var(--border)] shrink-0" onError={(e) => e.currentTarget.style.display = 'none'} />
                          )}
                          <img src={g.flag} alt="flag" className="w-4 h-3 sm:w-6 sm:h-4 object-cover border border-black/20 shrink-0" onError={(e) => e.currentTarget.style.display = 'none'} />
                          <span className="font-semibold truncate max-w-[130px] sm:max-w-none">{safeRender(g.name)}</span>
                          {g.tier && <span className="text-[9px] md:text-[10px] bg-[var(--primary)] text-[var(--primary-foreground)] px-1.5 rounded font-bold">{g.tier}</span>}
                          {g.isActive && (
                            <span className="relative flex w-1.5 h-1.5 md:w-2 md:h-2 ml-1" title="Currently Playing">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-1.5 w-1.5 md:h-2 md:w-2 bg-green-500"></span>
                            </span>
                          )}
                          {g.isCut && <span className="text-[9px] md:text-[10px] bg-red-900/80 text-red-100 uppercase px-1.5 py-0.5 rounded font-bold tracking-wider">CUT</span>}
                        </div>
                        <span className="text-[10px] text-gray-400 opacity-80 block md:hidden">{safeRender(g.owner)}</span>
                      </div>
                    </td>
                    <td className="p-3 md:p-4 hidden md:table-cell font-medium opacity-80">{safeRender(g.owner)}</td>
                    <td className="p-3 md:p-4 text-center hidden md:table-cell opacity-60">
                      {g.linescores?.[0]?.value && g.linescores?.[0]?.displayValue ? <span>{g.linescores[0].value} <span className="text-[10px] text-gray-400 ml-0.5">({g.linescores[0].displayValue})</span></span> : (safeRender(g.r1) || "-")}
                    </td>
                    <td className="p-3 md:p-4 text-center hidden md:table-cell opacity-60">
                      {g.linescores?.[1]?.value && g.linescores?.[1]?.displayValue ? <span>{g.linescores[1].value} <span className="text-[10px] text-gray-400 ml-0.5">({g.linescores[1].displayValue})</span></span> : (safeRender(g.r2) || "-")}
                    </td>
                    <td className="p-3 md:p-4 text-center hidden md:table-cell opacity-60">
                      {g.linescores?.[2]?.value && g.linescores?.[2]?.displayValue ? <span>{g.linescores[2].value} <span className="text-[10px] text-gray-400 ml-0.5">({g.linescores[2].displayValue})</span></span> : (safeRender(g.r3) || "-")}
                    </td>
                    <td className="p-3 md:p-4 text-center hidden md:table-cell opacity-60">
                      {g.linescores?.[3]?.value && g.linescores?.[3]?.displayValue ? <span>{g.linescores[3].value} <span className="text-[10px] text-gray-400 ml-0.5">({g.linescores[3].displayValue})</span></span> : (safeRender(g.r4) || "-")}
                    </td>
                    <td className="p-3 md:p-4 text-center text-xs md:text-sm font-medium opacity-80">{safeRender(g.displayThru) || "-"}</td>
                    <td className={`p-3 md:p-4 text-right font-bold text-base md:text-lg ${g.finalScoreVal < 0 ? 'text-red-400' : ''}`}>
                      {g.isCut ? <span title="Missing Cut Logic: Score * 2">{safeRender(g.finalScoreDisplay)}*</span> : safeRender(g.finalScoreDisplay)}
                    </td>
                    <td className="p-3 md:p-4 text-center">
                      <ChevronDown className={`w-4 h-4 transition-transform duration-300 opacity-50 ${expandedRow === g.id ? "rotate-180" : ""}`} />
                    </td>
                  </motion.tr>

                  <AnimatePresence>
                    {expandedRow === g.id && (
                      <tr className="bg-black/30 border-b border-[var(--border)] overflow-hidden">
                        <td colSpan={10} className="p-0">
                          <motion.div 
                            initial={{ height: 0, opacity: 0 }} 
                            animate={{ height: "auto", opacity: 1 }} 
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.3 }}
                            className="p-4 md:p-6 space-y-4"
                          >
                            {/* Live Player Insight & Bio Banner */}
                            {(() => {
                              const profile = getPlayerProfile(g.name);
                              return (
                                <div className="space-y-2 bg-black/40 border border-[var(--border)] rounded-xl p-3 text-xs">
                                  <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                      {g.headshot && <img src={g.headshot} alt={g.name} className="w-10 h-10 rounded-full object-cover border border-[var(--primary)]/50" />}
                                      <div>
                                        <p className="font-bold text-sm">
                                          {g.name} {profile.age ? <span className="opacity-60 font-normal">({profile.age}yo)</span> : null}{" "}
                                          <span className="opacity-50 font-normal">• {g.owner}</span>
                                        </p>
                                        <p className="opacity-70">
                                          {g.isCut ? "Missed Cut (2x Team Penalty Active)" : g.finalScoreVal === raceToPot.leadScore ? "🔥 Tournament Leader" : `${Math.abs(g.finalScoreVal - raceToPot.leadScore)} strokes off the lead`}
                                        </p>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      {g.isCut ? (
                                        <span className="px-2.5 py-1 rounded-full bg-red-500/20 text-red-300 font-bold flex items-center gap-1"><Scissors className="w-3 h-3" /> Cut Penalty</span>
                                      ) : (
                                        <span className="px-2.5 py-1 rounded-full bg-green-500/15 text-green-300 font-bold">In Contention</span>
                                      )}
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-2 border-t border-white/10 text-[11px]">
                                    <div><span className="opacity-50 uppercase font-bold block">Pro Wins</span>{profile.proWins}</div>
                                    <div><span className="opacity-50 uppercase font-bold block">Big Finishes</span>{profile.bigFinishes}</div>
                                    <div><span className="opacity-50 uppercase font-bold block text-[var(--primary)]">Scouting / Trivia</span><span className="italic">{profile.funFact}</span></div>
                                  </div>
                                </div>
                              );
                            })()}

                            {g.linescores && g.linescores.length > 0 ? (
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm w-full">
                                {g.linescores.map((ls, idx) => (
                                  <div key={idx} className="bg-black/40 rounded-lg p-3 border border-white/5 shadow-inner">
                                    <div className="text-xs uppercase tracking-wider opacity-60 mb-2 font-bold border-b border-white/10 pb-1">Round {ls.period}</div>
                                    <div className="flex justify-between items-center mb-1 text-gray-300">
                                      <span className="opacity-70">Front 9:</span>
                                      <span className="font-mono bg-black/30 px-2 rounded">{ls.outScore || "-"}</span>
                                    </div>
                                    <div className="flex justify-between items-center mb-2 text-gray-300">
                                      <span className="opacity-70">Back 9:</span>
                                      <span className="font-mono bg-black/30 px-2 rounded">{ls.inScore || "-"}</span>
                                    </div>
                                    <div className="flex justify-between items-center pt-2 border-t border-white/10 mt-2">
                                      <span className="font-bold opacity-90 uppercase text-[10px] tracking-wider">Total</span>
                                      <span className="font-black text-[var(--primary)] text-right">{ls.value || "-"}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-xs opacity-60 italic">Tee-off pending — round-by-round linescores will appear once play begins.</p>
                            )}
                          </motion.div>
                        </td>
                      </tr>
                    )}
                  </AnimatePresence>
                </React.Fragment>
              ))}
              {processedGolfers.length === 0 && (
                <tr>
                  <td colSpan={10} className="p-12 text-center opacity-50">No golfers found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {teamLeaderboard.map((team, idx) => (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }} 
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: idx * 0.05 }}
              key={team.sweeperName} 
              className={`glass-panel p-6 rounded-xl border-l-[6px] ${idx === 0 && team.teamAggregatePar < 0 ? 'border-l-[var(--primary)]' : 'border-l-[var(--border)]'}`}
            >
              <div className="flex justify-between items-start border-b border-[var(--border)] pb-4 mb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <GolfAvatar name={team.sweeperName} config={sweepers.find(s => s.name === team.sweeperName)?.avatarConfig} size={46} />
                  <div className="min-w-0">
                    <div className="text-xs uppercase tracking-wider opacity-50 mb-1 flex items-center gap-2">
                      Pos {idx + 1}
                      {team.hasCutPlayer && <span className="bg-red-900/80 text-red-100 text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">⚠️ Missed Cut</span>}
                    </div>
                    <h3 className="text-xl font-bold truncate">{team.sweeperName}</h3>
                  </div>
                </div>
                <div className={`text-3xl font-black ${team.teamAggregatePar < 0 ? 'text-[var(--primary)]' : ''}`}>
                  {team.teamAggregateDisplay}
                </div>
              </div>

              <div className="space-y-3">
                {team.details.map((d, i) => (
                  <div key={i} className="flex justify-between items-center text-sm">
                    <div className="flex items-center gap-2">
                       <span className="opacity-50 text-[10px]">T{i+1}</span>
                       <span className={`font-medium truncate max-w-[120px] ${d.isCut ? 'text-red-400 opacity-60 line-through' : ''}`} title={d.name}>{d.name}</span>
                       {d.isActive && (
                          <span className="relative flex w-1.5 h-1.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-green-500"></span>
                          </span>
                       )}
                    </div>
                    <span className={`font-bold font-mono ${d.isCut ? 'text-red-400 opacity-60' : ''}`}>{d.score}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Sticky My Squad & Sweat Meter Bar */}
      {mySweeperName && raceToPot.mySweat && (
        <div className="fixed bottom-3 left-3 right-3 z-40 max-w-2xl mx-auto">
          <div className="glass-panel bg-[var(--card)]/95 border-2 border-[var(--primary)] rounded-2xl px-3.5 py-2.5 shadow-2xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <GolfAvatar name={mySweeperName} config={raceToPot.mySweat.avatarConfig} size={40} />
              <div className="min-w-0">
                <div className="text-xs font-black text-[var(--primary)] truncate">
                  {mySweeperName} • Team #{raceToPot.mySweat.rank} ({raceToPot.mySweat.sum > 0 ? `+${raceToPot.mySweat.sum}` : raceToPot.mySweat.sum === 0 ? "E" : raceToPot.mySweat.sum})
                </div>
                <div className="text-[11px] opacity-80 truncate">🔥 {raceToPot.mySweat.rivalText}</div>
              </div>
            </div>
            <Link
              href={`/join?sweeper=${encodeURIComponent(mySweeperName)}`}
              className="px-3 py-1.5 rounded-lg bg-[var(--primary)] text-black font-black text-xs shrink-0"
            >
              My Card
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
