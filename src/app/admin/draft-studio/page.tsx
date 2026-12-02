"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Camera,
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
  Mic,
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

function TalkingAvatar({ volume }: { volume: number }) {
  const mouthOpen = Math.min(14, Math.max(2, Math.round(volume * 0.35)));
  const ringScale = 1 + Math.min(0.22, volume / 180);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-emerald-950 to-slate-950 relative overflow-hidden">
      <div
        className="absolute w-28 h-28 rounded-full border-2 border-[var(--primary)]/50 transition-transform duration-75"
        style={{ transform: `scale(${ringScale})` }}
      />
      <svg viewBox="0 0 120 110" className="w-24 h-24 relative z-10">
        {/* Jacket */}
        <path d="M26 108 Q60 76 94 108 Z" fill="#065f46" stroke="#fbbf24" strokeWidth="2" />
        {/* Shirt & Tie */}
        <polygon points="54,84 66,84 60,104" fill="#f8fafc" />
        {/* Head */}
        <circle cx="60" cy="52" r="24" fill="#fed7aa" />
        {/* Cap */}
        <path d="M35 44 Q60 20 85 44 Z" fill="#047857" />
        <rect x="60" y="40" width="28" height="5" rx="2.5" fill="#fbbf24" />
        {/* Eyes */}
        <circle cx="51" cy="51" r="2.5" fill="#0f172a" />
        <circle cx="69" cy="51" r="2.5" fill="#0f172a" />
        {/* Voice-reactive Mouth */}
        <ellipse cx="60" cy="64" rx="7" ry={mouthOpen / 2} fill="#7f1d1d" />
      </svg>
      <span className="text-[9px] font-black uppercase tracking-widest text-[var(--primary)] bg-black/50 px-2 py-0.5 rounded-full">
        {volume > 6 ? "Speaking..." : "Avatar Mic Ready"}
      </span>
    </div>
  );
}

export default function DraftStudioPage() {
  const { theme, setTheme } = useTheme();
  const [unlocked, setUnlocked] = useState(false);
  const [checking, setChecking] = useState(true);

  const [sweepers, setSweepers] = useState<Sweeper[]>([]);
  const [golfers, setGolfers] = useState<Golfer[]>([]);
  const [courseInfo, setCourseInfo] = useState({
    tournamentName: "Australian Open 2026",
    courseName: "Kingston Heath GC",
    courseLocation: "Melbourne, VIC",
    courseType: "Melbourne Sandbelt",
    coursePar: 72,
    courseLat: -37.959,
    courseLon: 145.095,
  });
  const [weather, setWeather] = useState<WeatherDay[]>([]);

  const [activeTier, setActiveTier] = useState<1 | 2 | 3 | 4>(1);
  const [selectedSweeperId, setSelectedSweeperId] = useState<string>("");
  const [oddsInput, setOddsInput] = useState<string>("");

  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [pickedCandidate, setPickedCandidate] = useState<TierCandidate | null>(null);
  const [savingPick, setSavingPick] = useState(false);

  // Streamer Cam / Avatar Mode
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [camMode, setCamMode] = useState<"avatar" | "webcam" | "obs">("avatar");
  const [micActive, setMicActive] = useState(false);
  const [voiceVol, setVoiceVol] = useState(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);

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

  // Voice-reactive Avatar mic analyzer
  const toggleVoiceAvatarMic = async () => {
    if (micActive) {
      micStreamRef.current?.getTracks().forEach((t) => t.stop());
      audioCtxRef.current?.close();
      setMicActive(false);
      setVoiceVol(0);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      setMicActive(true);
      setCamMode("avatar");

      const tick = () => {
        if (!audioCtxRef.current || audioCtxRef.current.state === "closed") return;
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setVoiceVol(avg);
        requestAnimationFrame(tick);
      };
      tick();
    } catch {
      alert("Microphone access denied.");
    }
  };

  const enableWebcam = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCamMode("webcam");
    } catch {
      alert("Could not access webcam.");
    }
  };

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
        // Proceed without mic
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
      alert("Screen recording cancelled or unsupported.");
    }
  };

  const stopRecording = () => mediaRecorderRef.current?.stop();

  const handleSaveVideoLink = async () => {
    setSavingVideoUrl(true);
    try {
      const res = await fetch("/api/admin/draft-videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tournamentSlug: theme, tier: `tier${activeTier}`, url: videoUrlInput.trim() }),
      });
      const data = await res.json();
      if (data.videos) setVideoLinks(data.videos);
      alert(`Saved Tier ${activeTier} video link!`);
    } finally {
      setSavingVideoUrl(false);
    }
  };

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

  const tierKey = `tier${activeTier}` as "tier1" | "tier2" | "tier3" | "tier4";

  const alreadyDraftedSet = useMemo(() => {
    return new Set(sweepers.map((s) => (s[tierKey] || "").trim().toLowerCase()).filter(Boolean));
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
          note: g?.country ? `${g.country}` : `Tier ${activeTier}`,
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
        body: JSON.stringify({ tournamentSlug: theme, sweeperId: selectedSweeperId, [tierKey]: pickedCandidate.name }),
      });
      if (!res.ok) throw new Error("Failed to save pick");
      const updatedSweepers = sweepers.map((s) =>
        s.id === selectedSweeperId ? { ...s, [tierKey]: pickedCandidate.name } : s
      );
      setSweepers(updatedSweepers);
      setPickedCandidate(null);
      const nextUnfilled = updatedSweepers.find((s) => !(s[tierKey] || "").trim());
      if (nextUnfilled) setSelectedSweeperId(nextUnfilled.id);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setSavingPick(false);
    }
  };

  if (checking) return <div className="min-h-screen flex items-center justify-center animate-pulse">Loading Studio...</div>;
  if (!unlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="glass-panel p-8 rounded-2xl border border-[var(--border)] text-center space-y-4 max-w-sm">
          <Lock className="w-10 h-10 mx-auto text-[var(--primary)]" />
          <h2 className="text-xl font-black uppercase">Admin Auth Required</h2>
          <Link href="/admin" className="inline-block px-6 py-2.5 rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] font-bold text-sm">
            Go to Admin Login
          </Link>
        </div>
      </div>
    );
  }

  const activeSweeper = sweepers.find((s) => s.id === selectedSweeperId);

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden p-3 flex flex-col gap-3 max-w-[1680px] mx-auto">
      {/* Compact Broadcast Header */}
      <header className="glass-panel px-4 py-2 rounded-xl border border-[var(--border)] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-3">
          <Link href="/admin" className="px-2.5 py-1 rounded-lg bg-black/30 border border-[var(--border)] text-xs font-bold flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Admin
          </Link>
          <h1 className="text-base md:text-lg font-black uppercase tracking-wider text-[var(--primary)] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> Draft Studio — Tier {activeTier} ({courseInfo.tournamentName})
          </h1>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {!recording ? (
            <button onClick={startRecording} className="px-3 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-black uppercase flex items-center gap-1">
              <Video className="w-3.5 h-3.5" /> Record
            </button>
          ) : (
            <button onClick={stopRecording} className="px-3 py-1 rounded-lg bg-red-500 animate-pulse text-white text-xs font-black uppercase flex items-center gap-1">
              <Square className="w-3 h-3 fill-current" /> Stop ({Math.floor(recSeconds / 60)}:{String(recSeconds % 60).padStart(2, "0")})
            </button>
          )}
          {([1, 2, 3, 4] as const).map((t) => (
            <button
              key={t}
              onClick={() => setActiveTier(t)}
              className={`px-2.5 py-1 rounded-lg text-xs font-black uppercase ${activeTier === t ? "bg-[var(--primary)] text-black" : "bg-black/30 border border-[var(--border)] opacity-70"}`}
            >
              T{t}
            </button>
          ))}
          <select
            className="bg-[var(--card)] border border-[var(--border)] rounded-lg px-2 py-1 text-xs outline-none cursor-pointer"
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

      {/* Locked 1-Screen 3-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-0">
        {/* LEFT: Avatar/Webcam + Course & Weather + Intel */}
        <div className="lg:col-span-3 flex flex-col gap-2.5 min-h-0">
          <div className="glass-panel p-2.5 rounded-xl border border-[var(--border)] space-y-1.5 shrink-0">
            <div className="flex justify-between items-center text-[10px] font-bold uppercase">
              <span className="opacity-70">Host Feed</span>
              <div className="flex gap-1.5">
                <button onClick={toggleVoiceAvatarMic} className={`px-1.5 py-0.5 rounded flex items-center gap-1 ${micActive ? "bg-green-500 text-black" : "bg-white/10"}`}>
                  <Mic className="w-3 h-3" /> {micActive ? "Mic On" : "Avatar"}
                </button>
                <button onClick={enableWebcam} className={`px-1.5 py-0.5 rounded flex items-center gap-1 ${camMode === "webcam" ? "bg-[var(--primary)] text-black" : "bg-white/10"}`}>
                  <Camera className="w-3 h-3" /> Cam
                </button>
              </div>
            </div>
            <div className="h-36 bg-black/50 rounded-lg overflow-hidden border border-white/10 relative">
              {camMode === "avatar" && <TalkingAvatar volume={voiceVol} />}
              <video ref={videoRef} autoPlay muted playsInline className={`w-full h-full object-cover ${camMode === "webcam" ? "" : "hidden"}`} />
            </div>
          </div>

          <div className="glass-panel p-3 rounded-xl border border-[var(--border)] space-y-1.5 shrink-0">
            <p className="text-[10px] uppercase tracking-widest text-[var(--primary)] font-bold flex items-center gap-1">
              <MapPin className="w-3 h-3" /> {courseInfo.courseName} • Par {courseInfo.coursePar}
            </p>
            <p className="text-[11px] opacity-75">{courseInfo.courseLocation} • {courseInfo.courseType}</p>
            <div className="grid grid-cols-4 gap-1 pt-1">
              {weather.map((w, i) => (
                <div key={w.date} className="bg-black/30 rounded p-1.5 text-[10px] text-center border border-white/5">
                  <div className="opacity-50">D{i + 1}</div>
                  <div className="font-black text-xs">{w.tempMax}°</div>
                  <div className="opacity-70 flex items-center justify-center gap-0.5"><Wind className="w-2.5 h-2.5" />{w.windMax}</div>
                  <div className="opacity-70 flex items-center justify-center gap-0.5"><Droplets className="w-2.5 h-2.5" />{w.rainProb}%</div>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel p-3 rounded-xl border border-[var(--border)] space-y-1.5 flex-1 min-h-0 overflow-hidden">
            <p className="text-[10px] uppercase tracking-widest text-[var(--primary)] font-bold flex items-center gap-1">
              <Newspaper className="w-3 h-3" /> Aus Open Intel & Rumours
            </p>
            <ul className="text-[11px] space-y-1 opacity-85 list-disc list-inside leading-tight">
              <li><strong>Rory Buzz:</strong> Ranked Kingston Heath ahead of Royal Melbourne.</li>
              <li><strong>Adam Scott:</strong> 27th Aus Open, 9 straight Top-16s chasing 1st win since 2020.</li>
              <li><strong>Villain Defending:</strong> Rasmus Neergaard-Petersen beat Cam Smith on 18 last year.</li>
              <li><strong>Majors:</strong> Winner → 2027 Masters; Top 3 → 2027 Open at St Andrews.</li>
            </ul>
          </div>
        </div>

        {/* CENTER: Wheel + Showcase */}
        <div className="lg:col-span-5 glass-panel p-3 rounded-xl border border-[var(--border)] flex flex-col items-center justify-between min-h-0">
          <div className="w-full flex items-center justify-between gap-2 bg-black/30 px-3 py-2 rounded-xl border border-[var(--border)] shrink-0">
            <div className="min-w-0">
              <span className="text-[9px] uppercase tracking-widest opacity-60 block">On The Clock</span>
              <select
                value={selectedSweeperId}
                onChange={(e) => setSelectedSweeperId(e.target.value)}
                className="bg-transparent font-black text-base text-[var(--primary)] outline-none cursor-pointer"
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
              className="px-4 py-2 rounded-xl bg-[var(--primary)] text-black font-black uppercase text-xs flex items-center gap-1.5 hover:scale-105 transition-transform disabled:opacity-40"
            >
              <RotateCw className={`w-4 h-4 ${spinning ? "animate-spin" : ""}`} />
              {spinning ? "Spinning..." : "Spin Wheel"}
            </button>
          </div>

          <div className="relative w-64 h-64 xl:w-72 xl:h-72 flex items-center justify-center shrink-0 my-1">
            <div className="absolute -top-2.5 z-20 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[16px] border-t-[var(--primary)]" />
            <div
              className="w-full h-full rounded-full border-4 border-[var(--primary)] shadow-2xl overflow-hidden"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: spinning ? "transform 4.2s cubic-bezier(0.12, 0.85, 0.15, 1)" : "none",
              }}
            >
              <svg viewBox="0 0 200 200" className="w-full h-full">
                {remainingCandidates.map((c, idx) => {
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
                      <path d={`M100,100 L${x1},${y1} A100,100 0 ${largeArc},1 ${x2},${y2} Z`} fill={WHEEL_COLORS[idx % WHEEL_COLORS.length]} stroke="rgba(255,255,255,0.2)" strokeWidth="0.6" />
                      <text x="100" y="100" fill="#ffffff" fontSize={n > 14 ? "4.5" : "5.6"} fontWeight="bold" textAnchor="end" transform={`rotate(${midDeg}, 100, 100) translate(92, 1.5)`}>
                        {c.name.split(" ").slice(-1)[0]} ({c.odds})
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {pickedCandidate ? (
              <motion.div
                key={pickedCandidate.name}
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full bg-black/50 border-2 border-[var(--primary)] rounded-xl p-3 space-y-2 shrink-0"
              >
                <div className="flex items-center gap-3">
                  {pickedCandidate.headshot ? (
                    <img src={pickedCandidate.headshot} alt={pickedCandidate.name} className="w-12 h-12 rounded-full object-cover border border-[var(--primary)]" />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-[var(--primary)]/20 flex items-center justify-center"><Trophy className="w-6 h-6 text-[var(--primary)]" /></div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="text-[10px] font-bold uppercase text-[var(--primary)]">Tier {activeTier} • {pickedCandidate.odds} → {activeSweeper?.name}</div>
                    <h3 className="text-lg font-black truncate">{pickedCandidate.name}</h3>
                    {(() => {
                      const prof = getPlayerProfile(pickedCandidate.name);
                      return <p className="text-[10px] italic text-amber-300/90 line-clamp-2">{prof.proWins} — {prof.funFact}</p>;
                    })()}
                  </div>
                </div>
                <button onClick={lockPickAndAdvance} disabled={savingPick} className="w-full py-2 rounded-lg bg-green-500 hover:bg-green-400 text-black font-black uppercase text-xs flex items-center justify-center gap-1.5">
                  <Save className="w-3.5 h-3.5" /> {savingPick ? "Saving..." : `Lock Pick for ${activeSweeper?.name}`}
                </button>
              </motion.div>
            ) : (
              <div className="w-full text-center py-3 text-xs opacity-50 border border-dashed border-[var(--border)] rounded-xl shrink-0">
                Spin the wheel for {activeSweeper?.name || "next sweeper"} (Tier {activeTier})
              </div>
            )}
          </AnimatePresence>
        </div>

        {/* RIGHT: 20-Sweeper Draft Board (10x2 Grid, No Scroll) + Odds/Video */}
        <div className="lg:col-span-4 flex flex-col gap-2.5 min-h-0">
          <div className="glass-panel p-3 rounded-xl border border-[var(--border)] flex-1 min-h-0 flex flex-col">
            <div className="flex justify-between items-center pb-2 mb-2 border-b border-[var(--border)] shrink-0">
              <h2 className="font-black uppercase tracking-wider text-xs">Live Draft Board</h2>
              <span className="text-[10px] opacity-60">{sweepers.filter((s) => s[tierKey]).length} / {sweepers.length} T{activeTier}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 flex-1 min-h-0 overflow-hidden">
              {sweepers.slice(0, 20).map((s) => {
                const isCurrent = s.id === selectedSweeperId;
                return (
                  <button
                    key={s.id}
                    onClick={() => setSelectedSweeperId(s.id)}
                    className={`text-left px-2 py-1 rounded-lg border text-[10px] leading-tight ${isCurrent ? "bg-[var(--primary)]/20 border-[var(--primary)]" : "bg-black/25 border-[var(--border)]"}`}
                  >
                    <div className="font-bold truncate">#{s.id} {s.name}</div>
                    <div className="opacity-70 truncate">
                      {[s.tier1, s.tier2, s.tier3, s.tier4].map((t, i) => t ? `T${i + 1}:${t.split(" ").slice(-1)[0]}` : "").filter(Boolean).join(" ") || "No picks"}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="glass-panel p-2.5 rounded-xl border border-[var(--border)] space-y-1.5 shrink-0">
            <div className="flex justify-between items-center text-[10px] font-bold uppercase text-[var(--primary)]">
              <span>Tier {activeTier} ($ Odds) • {remainingCandidates.length} left</span>
              <span className="flex items-center gap-1"><Link2 className="w-3 h-3" /> Video Link</span>
            </div>
            <div className="flex gap-1.5">
              <input
                type="url"
                value={videoUrlInput}
                onChange={(e) => setVideoUrlInput(e.target.value)}
                placeholder="Paste Tier video URL..."
                className="flex-1 bg-black/30 border border-[var(--border)] rounded px-2 py-1 text-[11px] outline-none"
              />
              <button onClick={handleSaveVideoLink} disabled={savingVideoUrl} className="px-2.5 py-1 rounded bg-[var(--primary)] text-black font-bold text-[11px]">Save</button>
            </div>
            <textarea
              rows={3}
              value={oddsInput}
              onChange={(e) => setOddsInput(e.target.value)}
              className="w-full bg-black/30 border border-[var(--border)] rounded p-1.5 text-[10px] font-mono outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
