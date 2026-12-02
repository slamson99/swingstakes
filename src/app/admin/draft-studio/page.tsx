"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Camera,
  CameraOff,
  CloudSun,
  MapPin,
  RotateCw,
  Save,
  Sparkles,
  Trophy,
  Wind,
  Droplets,
  Lock,
  Video,
  Square,
  Newspaper,
  Link2,
} from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { getPlayerProfile } from "@/lib/player-profiles";

interface Sweeper {
  id: string;
  name: string;
  tier1: string;
  tier2: string;
  tier3: string;
  tier4: string;
}

interface Golfer {
  id: string;
  name: string;
  headshot: string;
  flag: string;
  country?: string;
  score?: string;
  position?: string;
}

interface TierCandidate {
  name: string;
  odds: string;
  headshot: string;
  flag: string;
  note: string;
}

interface WeatherDay {
  date: string;
  tempMax: number;
  windMax: number;
  rainProb: number;
}

const WHEEL_COLORS = [
  "#0f5132",
  "#1e3a8a",
  "#92400e",
  "#3730a3",
  "#065f46",
  "#7c2d12",
  "#1d4ed8",
  "#854d0e",
];

export default function DraftStudioPage() {
  const { theme, setTheme } = useTheme();
  const [unlocked, setUnlocked] = useState(false);
  const [checking, setChecking] = useState(true);

  const [sweepers, setSweepers] = useState<Sweeper[]>([]);
  const [golfers, setGolfers] = useState<Golfer[]>([]);
  const [courseInfo, setCourseInfo] = useState({
    tournamentName: "Australian Open 2026",
    courseName: "Kingston Heath Golf Club",
    courseLocation: "Melbourne, VIC",
    courseType: "Melbourne Sandbelt",
    coursePar: 72,
    courseLat: -37.959,
    courseLon: 145.095,
  });
  const [weather, setWeather] = useState<WeatherDay[]>([]);

  // Studio controls
  const [activeTier, setActiveTier] = useState<1 | 2 | 3 | 4>(1);
  const [selectedSweeperId, setSelectedSweeperId] = useState<string>("");
  const [oddsInput, setOddsInput] = useState<string>("");

  // Wheel animation state
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [pickedCandidate, setPickedCandidate] = useState<TierCandidate | null>(null);
  const [savingPick, setSavingPick] = useState(false);

  // Webcam PiP
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [camOn, setCamOn] = useState(false);

  // Screen Recording & Video Links
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [videoLinks, setVideoLinks] = useState<Record<string, string>>({});
  const [videoUrlInput, setVideoUrlInput] = useState("");
  const [savingVideoUrl, setSavingVideoUrl] = useState(false);

  useEffect(() => {
    fetch("/api/admin/auth")
      .then((r) => r.json())
      .then((d) => setUnlocked(Boolean(d.authenticated)))
      .finally(() => setChecking(false));
  }, []);

  const loadStudioData = async () => {
    try {
      const [sRes, gRes] = await Promise.all([
        fetch(`/api/sweepers?tournament=${theme}`),
        fetch(`/api/golf-data?tournament=${theme}`),
      ]);
      const sData = await sRes.json();
      const gData = await gRes.json();

      if (sData.sweepers) {
        setSweepers(sData.sweepers);
        if (!selectedSweeperId && sData.sweepers.length > 0) {
          setSelectedSweeperId(sData.sweepers[0].id);
        }
      }
      if (gData.leaderboard) setGolfers(gData.leaderboard);
      if (gData.tournamentName) {
        setCourseInfo({
          tournamentName: gData.tournamentName,
          courseName: gData.courseName || "Championship Course",
          courseLocation: gData.courseLocation || "Host City",
          courseType: gData.courseType || "Championship",
          coursePar: gData.coursePar || 72,
          courseLat: gData.courseLat ?? -37.959,
          courseLon: gData.courseLon ?? 145.095,
        });

        const lat = gData.courseLat ?? -37.959;
        const lon = gData.courseLon ?? 145.095;
        fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,windspeed_10m_max,precipitation_probability_max&timezone=auto&forecast_days=4`
        )
          .then((r) => r.json())
          .then((w) => {
            if (w.daily?.time) {
              setWeather(
                w.daily.time.map((dt: string, i: number) => ({
                  date: dt,
                  tempMax: Math.round(w.daily.temperature_2m_max[i]),
                  windMax: Math.round(w.daily.windspeed_10m_max[i]),
                  rainProb: w.daily.precipitation_probability_max[i] ?? 0,
                }))
              );
            }
          })
          .catch(() => {});
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (unlocked) {
      loadStudioData();
      fetch(`/api/admin/draft-videos?tournament=${theme}`)
        .then((r) => r.json())
        .then((d) => {
          if (d.videos) setVideoLinks(d.videos);
        })
        .catch(() => {});
    }
  }, [unlocked, theme]);

  useEffect(() => {
    setVideoUrlInput(videoLinks[`tier${activeTier}`] || "");
  }, [activeTier, videoLinks]);

  useEffect(() => {
    if (!recording) return;
    const t = setInterval(() => setRecSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [recording]);

  const startRecording = async () => {
    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      let combinedStream = displayStream;
      try {
        const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        combinedStream = new MediaStream([
          ...displayStream.getVideoTracks(),
          ...displayStream.getAudioTracks(),
          ...micStream.getAudioTracks(),
        ]);
      } catch {
        // Proceed with display audio only if mic blocked
      }
      recordedChunksRef.current = [];
      const recorder = new MediaRecorder(combinedStream, { mimeType: "video/webm" });
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `swingstakes_${theme}_tier${activeTier}.webm`;
        a.click();
        URL.revokeObjectURL(url);
        combinedStream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        setRecSeconds(0);
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecording(true);
    } catch {
      alert("Screen recording cancelled or unsupported in this browser.");
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
  };

  const handleSaveVideoLink = async () => {
    setSavingVideoUrl(true);
    try {
      const res = await fetch("/api/admin/draft-videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentSlug: theme,
          tier: `tier${activeTier}`,
          url: videoUrlInput.trim(),
        }),
      });
      const data = await res.json();
      if (data.videos) setVideoLinks(data.videos);
      alert(`Saved Tier ${activeTier} video link for players!`);
    } finally {
      setSavingVideoUrl(false);
    }
  };

  // Populate default Tier candidates from ESPN field + $ decimal odds when tier or field changes
  useEffect(() => {
    if (golfers.length === 0) return;
    const count = Math.max(8, Math.min(20, sweepers.length || 20));
    const start = (activeTier - 1) * count;
    const slice = golfers.slice(start, start + count);
    const defaultOddsBase = activeTier === 1 ? 4.5 : activeTier === 2 ? 15 : activeTier === 3 ? 35 : 81;
    const step = activeTier === 1 ? 1.0 : activeTier === 2 ? 2.5 : activeTier === 3 ? 5.0 : 12.0;

    const lines = slice.map((g, i) => `${g.name} | $${(defaultOddsBase + i * step).toFixed(2)}`);
    setOddsInput(lines.join("\n"));
    setPickedCandidate(null);
  }, [activeTier, golfers, sweepers.length]);

  const toggleCamera = async () => {
    if (camOn) {
      const stream = videoRef.current?.srcObject as MediaStream | null;
      stream?.getTracks().forEach((t) => t.stop());
      if (videoRef.current) videoRef.current.srcObject = null;
      setCamOn(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCamOn(true);
    } catch {
      alert("Could not access webcam. You can still use OBS/Loom over this corner frame.");
    }
  };

  const tierKey = `tier${activeTier}` as "tier1" | "tier2" | "tier3" | "tier4";

  const alreadyDraftedSet = useMemo(() => {
    return new Set(
      sweepers
        .map((s) => (s[tierKey] || "").trim().toLowerCase())
        .filter(Boolean)
    );
  }, [sweepers, tierKey]);

  const remainingCandidates: TierCandidate[] = useMemo(() => {
    return oddsInput
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [rawName, rawOdds] = line.split("|").map((x) => x.trim());
        const g = golfers.find((x) => x.name.toLowerCase() === (rawName || "").toLowerCase());
        return {
          name: rawName,
          odds: rawOdds || "$10.00",
          headshot: g?.headshot || "",
          flag: g?.flag || "",
          note: g?.country ? `${g.country} • Field Contender` : `Tier ${activeTier} Contender`,
        };
      })
      .filter((c) => !alreadyDraftedSet.has(c.name.toLowerCase()));
  }, [oddsInput, golfers, alreadyDraftedSet, activeTier]);

  const spinWheel = () => {
    if (spinning || remainingCandidates.length === 0) return;
    setPickedCandidate(null);
    setSpinning(true);

    const winnerIdx = Math.floor(Math.random() * remainingCandidates.length);
    const sliceDeg = 360 / remainingCandidates.length;
    // Align chosen slice to top pointer (0 deg)
    const targetSliceCenter = winnerIdx * sliceDeg + sliceDeg / 2;
    const extraSpins = 360 * 6;
    const nextRotation = rotation + extraSpins + (360 - (rotation % 360)) + (360 - targetSliceCenter);

    setRotation(nextRotation);

    setTimeout(() => {
      setSpinning(false);
      setPickedCandidate(remainingCandidates[winnerIdx]);
    }, 4300);
  };

  const lockPickAndAdvance = async () => {
    if (!pickedCandidate || !selectedSweeperId) return;
    setSavingPick(true);
    try {
      const res = await fetch("/api/sweepers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentSlug: theme,
          sweeperId: selectedSweeperId,
          [tierKey]: pickedCandidate.name,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Failed to save pick");
      }

      const updatedSweepers = sweepers.map((s) =>
        s.id === selectedSweeperId ? { ...s, [tierKey]: pickedCandidate.name } : s
      );
      setSweepers(updatedSweepers);
      setPickedCandidate(null);

      // Advance to next sweeper missing this tier
      const nextUnfilled = updatedSweepers.find((s) => !(s[tierKey] || "").trim());
      if (nextUnfilled) setSelectedSweeperId(nextUnfilled.id);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSavingPick(false);
    }
  };

  if (checking) {
    return <div className="min-h-screen flex items-center justify-center animate-pulse">Loading Studio...</div>;
  }

  if (!unlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="glass-panel p-8 rounded-2xl border border-[var(--border)] text-center space-y-4 max-w-sm">
          <Lock className="w-10 h-10 mx-auto text-[var(--primary)]" />
          <h2 className="text-xl font-black uppercase">Admin Auth Required</h2>
          <p className="text-sm opacity-70">Unlock the Commissioner Panel first to access the Streamer Draft Studio.</p>
          <Link href="/admin" className="inline-block px-6 py-2.5 rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] font-bold text-sm">
            Go to Admin Login
          </Link>
        </div>
      </div>
    );
  }

  const activeSweeper = sweepers.find((s) => s.id === selectedSweeperId);

  return (
    <div className="min-h-screen p-4 md:p-6 max-w-[1600px] mx-auto space-y-5">
      {/* Top Broadcast Bar */}
      <header className="glass-panel px-5 py-3 rounded-2xl border border-[var(--border)] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/admin" className="px-3 py-1.5 rounded-lg bg-black/30 border border-[var(--border)] text-xs font-bold flex items-center gap-1 hover:bg-white/10">
            <ArrowLeft className="w-3.5 h-3.5" /> Admin
          </Link>
          <div>
            <h1 className="text-xl md:text-2xl font-black uppercase tracking-wider text-[var(--primary)] flex items-center gap-2">
              <Sparkles className="w-5 h-5" /> Streamer Draft Studio — Tier {activeTier}
            </h1>
            <p className="text-xs opacity-60">{courseInfo.tournamentName} • Live Wheel & Showcase</p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {!recording ? (
            <button
              onClick={startRecording}
              className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-lg"
            >
              <Video className="w-3.5 h-3.5" /> Record Tier {activeTier}
            </button>
          ) : (
            <button
              onClick={stopRecording}
              className="px-3.5 py-1.5 rounded-lg bg-red-500 animate-pulse text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-lg"
            >
              <Square className="w-3.5 h-3.5 fill-current" /> Stop ({Math.floor(recSeconds / 60)}:{String(recSeconds % 60).padStart(2, "0")})
            </button>
          )}
          {([1, 2, 3, 4] as const).map((t) => (
            <button
              key={t}
              onClick={() => setActiveTier(t)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all ${
                activeTier === t
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)] shadow-lg"
                  : "bg-black/30 border border-[var(--border)] opacity-70 hover:opacity-100"
              }`}
            >
              Tier {t}
            </button>
          ))}

          <select
            className="bg-[var(--card)] border border-[var(--border)] rounded-lg px-3 py-1.5 text-xs outline-none cursor-pointer"
            value={theme}
            onChange={(e: any) => setTheme(e.target.value)}
          >
            <option value="ausopen">Australian Open</option>
            <option value="open">The Open</option>
            <option value="usopen">US Open</option>
            <option value="pga">PGA Championship</option>
            <option value="masters">The Masters</option>
          </select>
        </div>
      </header>

      {/* 3-Column 16:9 Streamer Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT: Webcam PiP + Course + Weather + Tier Odds */}
        <div className="lg:col-span-3 space-y-4">
          {/* Streamer Webcam Frame */}
          <div className="glass-panel p-3 rounded-2xl border border-[var(--border)] space-y-2">
            <div className="flex justify-between items-center text-xs font-bold uppercase tracking-wider">
              <span className="opacity-70">Streamer Cam</span>
              <button onClick={toggleCamera} className="flex items-center gap-1 text-[var(--primary)] hover:underline">
                {camOn ? <CameraOff className="w-3.5 h-3.5" /> : <Camera className="w-3.5 h-3.5" />}
                {camOn ? "Hide" : "Enable Cam"}
              </button>
            </div>
            <div className="aspect-video bg-black/50 rounded-xl overflow-hidden border border-white/10 flex items-center justify-center relative">
              <video ref={videoRef} autoPlay muted playsInline className={`w-full h-full object-cover ${camOn ? "" : "hidden"}`} />
              {!camOn && (
                <div className="text-center p-4 opacity-50 text-xs">
                  <Camera className="w-6 h-6 mx-auto mb-1" />
                  OBS / Webcam Overlay Zone
                </div>
              )}
            </div>
          </div>

          {/* Course Info */}
          <div className="glass-panel p-4 rounded-2xl border border-[var(--border)] space-y-2">
            <p className="text-[10px] uppercase tracking-widest text-[var(--primary)] font-bold flex items-center gap-1">
              <MapPin className="w-3 h-3" /> Venue & Course
            </p>
            <h3 className="font-black text-base leading-tight">{courseInfo.courseName}</h3>
            <p className="text-xs opacity-70">{courseInfo.courseLocation} • Par {courseInfo.coursePar}</p>
            <span className="inline-block text-[10px] px-2 py-0.5 rounded bg-white/10 font-semibold">
              {courseInfo.courseType}
            </span>
          </div>

          {/* Expected Weather */}
          <div className="glass-panel p-4 rounded-2xl border border-[var(--border)] space-y-2">
            <p className="text-[10px] uppercase tracking-widest text-[var(--primary)] font-bold flex items-center gap-1">
              <CloudSun className="w-3.5 h-3.5" /> Tournament Weather
            </p>
            {weather.length > 0 ? (
              <div className="grid grid-cols-2 gap-2">
                {weather.map((w, i) => (
                  <div key={w.date} className="bg-black/30 rounded-lg p-2 text-xs border border-white/5">
                    <div className="font-bold opacity-60">Day {i + 1}</div>
                    <div className="font-black text-sm">{w.tempMax}°C</div>
                    <div className="flex items-center gap-2 text-[10px] opacity-70">
                      <span className="flex items-center gap-0.5"><Wind className="w-2.5 h-2.5" /> {w.windMax}km/h</span>
                      <span className="flex items-center gap-0.5"><Droplets className="w-2.5 h-2.5" /> {w.rainProb}%</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs opacity-50">Loading forecast...</p>
            )}
          </div>

          {/* Tier $ Odds Editor */}
          <div className="glass-panel p-4 rounded-2xl border border-[var(--border)] space-y-2">
            <div className="flex justify-between items-center">
              <p className="text-[10px] uppercase tracking-widest text-[var(--primary)] font-bold">
                Tier {activeTier} ($ Odds)
              </p>
              <span className="text-[10px] opacity-60">{remainingCandidates.length} left</span>
            </div>
            <textarea
              rows={6}
              value={oddsInput}
              onChange={(e) => setOddsInput(e.target.value)}
              className="w-full bg-black/30 border border-[var(--border)] rounded-lg p-2 text-[11px] font-mono outline-none focus:border-[var(--primary)]"
            />
          </div>

          {/* Save Hosted Video Link for Players */}
          <div className="glass-panel p-4 rounded-2xl border border-[var(--border)] space-y-2">
            <p className="text-[10px] uppercase tracking-widest text-[var(--primary)] font-bold flex items-center gap-1">
              <Link2 className="w-3.5 h-3.5" /> Share Tier {activeTier} Video Link
            </p>
            <div className="flex gap-2">
              <input
                type="url"
                value={videoUrlInput}
                onChange={(e) => setVideoUrlInput(e.target.value)}
                placeholder="YouTube / Loom / Drive URL..."
                className="flex-1 bg-black/30 border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-xs outline-none focus:border-[var(--primary)]"
              />
              <button
                onClick={handleSaveVideoLink}
                disabled={savingVideoUrl}
                className="px-3 py-1.5 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] font-bold text-xs"
              >
                Save
              </button>
            </div>
          </div>

          {/* Commissioner Intel & Rumours */}
          <div className="glass-panel p-4 rounded-2xl border border-[var(--border)] space-y-2">
            <p className="text-[10px] uppercase tracking-widest text-[var(--primary)] font-bold flex items-center gap-1">
              <Newspaper className="w-3.5 h-3.5" /> Commissioner Intel & Rumours
            </p>
            <ul className="text-[11px] space-y-1.5 opacity-85 list-disc list-inside leading-snug">
              <li><strong>Rory&apos;s Buzz:</strong> McIlroy stirred Sandbelt debate by ranking Kingston Heath ahead of Royal Melbourne.</li>
              <li><strong>Adam Scott Streak:</strong> 27th Aus Open; 9 straight Top-16s chasing his 1st win since 2020.</li>
              <li><strong>The Villain:</strong> Defending champ Rasmus Neergaard-Petersen embracing the villain role after beating Cam Smith on 18.</li>
              <li><strong>Major Tickets:</strong> Winner earns 2027 Masters invite; Top 3 earn 2027 Open spots at St Andrews.</li>
            </ul>
          </div>
        </div>

        {/* CENTER: Spinning Wheel + Golfer Reveal Showcase */}
        <div className="lg:col-span-5 glass-panel p-6 rounded-2xl border border-[var(--border)] flex flex-col items-center justify-between space-y-6">
          <div className="w-full flex flex-wrap items-center justify-between gap-3 bg-black/30 p-3 rounded-xl border border-[var(--border)]">
            <div>
              <span className="text-[10px] uppercase tracking-widest opacity-60 block">On The Clock</span>
              <select
                value={selectedSweeperId}
                onChange={(e) => setSelectedSweeperId(e.target.value)}
                className="bg-transparent font-black text-lg text-[var(--primary)] outline-none cursor-pointer"
              >
                {sweepers.map((s) => (
                  <option key={s.id} value={s.id} className="bg-slate-900 text-white">
                    #{s.id} {s.name} {s[tierKey] ? `(${s[tierKey]})` : ""}
                  </option>
                ))}
              </select>
            </div>
            <button
              onClick={spinWheel}
              disabled={spinning || remainingCandidates.length === 0}
              className="px-6 py-3 rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] font-black uppercase tracking-wider text-sm flex items-center gap-2 hover:scale-105 transition-transform disabled:opacity-40 shadow-lg"
            >
              <RotateCw className={`w-4 h-4 ${spinning ? "animate-spin" : ""}`} />
              {spinning ? "Spinning..." : "Spin Wheel"}
            </button>
          </div>

          {/* SVG Spinning Wheel */}
          <div className="relative w-72 h-72 sm:w-88 sm:h-88 flex items-center justify-center">
            {/* Pointer */}
            <div className="absolute -top-3 z-20 w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[20px] border-t-[var(--primary)] drop-shadow-lg" />

            <div
              className="w-full h-full rounded-full border-4 border-[var(--primary)] shadow-2xl overflow-hidden"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: spinning ? "transform 4.2s cubic-bezier(0.12, 0.85, 0.15, 1)" : "none",
              }}
            >
              <svg viewBox="0 0 200 200" className="w-full h-full">
                {remainingCandidates.length > 0 ? (
                  remainingCandidates.map((c, idx) => {
                    const n = remainingCandidates.length;
                    const angle = (2 * Math.PI) / n;
                    const startAngle = idx * angle - Math.PI / 2;
                    const endAngle = startAngle + angle;
                    const x1 = 100 + 100 * Math.cos(startAngle);
                    const y1 = 100 + 100 * Math.sin(startAngle);
                    const x2 = 100 + 100 * Math.cos(endAngle);
                    const y2 = 100 + 100 * Math.sin(endAngle);
                    const largeArc = angle > Math.PI ? 1 : 0;
                    const midDeg = (idx * 360) / n + 180 / n - 90;

                    return (
                      <g key={c.name}>
                        <path
                          d={`M100,100 L${x1},${y1} A100,100 0 ${largeArc},1 ${x2},${y2} Z`}
                          fill={WHEEL_COLORS[idx % WHEEL_COLORS.length]}
                          stroke="rgba(255,255,255,0.2)"
                          strokeWidth="0.6"
                        />
                        <text
                          x="100"
                          y="100"
                          fill="#ffffff"
                          fontSize={n > 14 ? "4.6" : "5.8"}
                          fontWeight="bold"
                          textAnchor="end"
                          transform={`rotate(${midDeg}, 100, 100) translate(92, 1.5)`}
                        >
                          {c.name.split(" ").slice(-1)[0]} ({c.odds})
                        </text>
                      </g>
                    );
                  })
                ) : (
                  <circle cx="100" cy="100" r="100" fill="#1e293b" />
                )}
              </svg>
            </div>
          </div>

          {/* Golfer Reveal Showcase Card */}
          <AnimatePresence mode="wait">
            {pickedCandidate ? (
              <motion.div
                key={pickedCandidate.name}
                initial={{ opacity: 0, scale: 0.9, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="w-full bg-gradient-to-br from-black/60 to-black/30 border-2 border-[var(--primary)] rounded-2xl p-4 space-y-3 shadow-xl"
              >
                <div className="flex items-center gap-4">
                  {pickedCandidate.headshot ? (
                    <img
                      src={pickedCandidate.headshot}
                      alt={pickedCandidate.name}
                      className="w-16 h-16 rounded-full object-cover border-2 border-[var(--primary)] bg-black/40"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-[var(--primary)]/20 flex items-center justify-center">
                      <Trophy className="w-7 h-7 text-[var(--primary)]" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {pickedCandidate.flag && <img src={pickedCandidate.flag} alt="" className="w-5 h-3.5 object-cover" />}
                      <span className="text-xs font-bold uppercase tracking-wider text-[var(--primary)]">
                        Tier {activeTier} • {pickedCandidate.odds}
                      </span>
                    </div>
                    <h3 className="text-2xl font-black truncate">{pickedCandidate.name}</h3>
                    <p className="text-xs opacity-70">{pickedCandidate.note} → Drawn for <strong>{activeSweeper?.name}</strong></p>
                  </div>
                </div>

                {(() => {
                  const prof = getPlayerProfile(pickedCandidate.name);
                  return (
                    <div className="bg-black/40 rounded-xl p-3 border border-white/10 text-xs space-y-1">
                      <p><strong>Age:</strong> {prof.age ?? "Pro"} • <strong>Wins:</strong> {prof.proWins}</p>
                      <p><strong>Big Finishes:</strong> {prof.bigFinishes}</p>
                      <p className="italic text-amber-300/90">💡 {prof.funFact}</p>
                    </div>
                  );
                })()}

                <button
                  onClick={lockPickAndAdvance}
                  disabled={savingPick}
                  className="w-full py-2.5 rounded-xl bg-green-500 hover:bg-green-400 text-black font-black uppercase tracking-wider text-xs flex items-center justify-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  {savingPick ? "Saving to Postgres..." : `Lock Pick for ${activeSweeper?.name} & Next`}
                </button>
              </motion.div>
            ) : (
              <div className="w-full text-center py-4 text-xs opacity-50 border border-dashed border-[var(--border)] rounded-xl">
                Spin the wheel to reveal {activeSweeper?.name || "the next sweeper"}&apos;s Tier {activeTier} golfer!
              </div>
            )}
          </AnimatePresence>
        </div>

        {/* RIGHT: Live 20-Sweeper Draft Board */}
        <div className="lg:col-span-4 glass-panel p-4 rounded-2xl border border-[var(--border)] flex flex-col max-h-[820px]">
          <div className="flex justify-between items-center border-b border-[var(--border)] pb-3 mb-3">
            <h2 className="font-black uppercase tracking-wider text-sm">Live Draft Board</h2>
            <span className="text-xs opacity-60">{sweepers.filter((s) => s[tierKey]).length} / {sweepers.length} T{activeTier}</span>
          </div>

          <div className="space-y-2 overflow-y-auto pr-1 flex-1">
            {sweepers.map((s) => {
              const isCurrent = s.id === selectedSweeperId;
              return (
                <button
                  key={s.id}
                  onClick={() => setSelectedSweeperId(s.id)}
                  className={`w-full text-left p-2.5 rounded-xl border transition-all text-xs ${
                    isCurrent
                      ? "bg-[var(--primary)]/15 border-[var(--primary)]"
                      : "bg-black/25 border-[var(--border)] hover:bg-white/5"
                  }`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold">#{s.id} {s.name}</span>
                    {s[tierKey] && <span className="text-[10px] text-green-400 font-bold">✓ T{activeTier}</span>}
                  </div>
                  <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px] opacity-75">
                    <span className="truncate">T1: {s.tier1 || "-"}</span>
                    <span className="truncate">T2: {s.tier2 || "-"}</span>
                    <span className="truncate">T3: {s.tier3 || "-"}</span>
                    <span className="truncate">T4: {s.tier4 || "-"}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
