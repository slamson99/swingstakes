"use client";

import React from "react";
import { Dices, Save, Trophy } from "lucide-react";
import {
  AvatarConfig,
  EXPRESSION_OPTIONS,
  EYE_OPTIONS,
  FACIAL_HAIR_OPTIONS,
  GLASSES_OPTIONS,
  GLOVE_OPTIONS,
  HAIR_OPTIONS,
  SHIRT_OPTIONS,
  SKIN_TONES,
  getPlayerTrophies,
  randomizeAvatar,
} from "@/lib/avatar-trophies";
import { GolfAvatar } from "@/components/GolfAvatar";

interface AvatarCustomizerProps {
  name: string;
  config: AvatarConfig;
  onChange: (cfg: AvatarConfig) => void;
  onSave?: () => void;
  saving?: boolean;
}

export function AvatarCustomizer({ name, config, onChange, onSave, saving }: AvatarCustomizerProps) {
  const trophies = getPlayerTrophies(name);

  return (
    <div className="bg-black/25 border border-[var(--border)] rounded-2xl p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black uppercase tracking-wider text-[var(--primary)]">
            Golf Avatar & Trophy Cabinet
          </h3>
          <p className="text-[11px] opacity-60">
            {trophies.length > 0
              ? `🏆 ${trophies.length} career trophy${trophies.length > 1 ? "ies" : ""} unlocked behind your avatar!`
              : "Win a Major or Team prize to stock your Trophy Cabinet!"}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onChange(randomizeAvatar(config.gender))}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1"
          >
            <Dices className="w-3.5 h-3.5" /> Randomize
          </button>
          {onSave && (
            <button
              type="button"
              onClick={onSave}
              disabled={saving}
              className="px-3 py-1.5 rounded-lg bg-[var(--primary)] text-black text-xs font-black flex items-center gap-1 disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" /> {saving ? "Saving..." : "Save"}
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start">
        <div className="flex flex-col items-center gap-2 shrink-0">
          <GolfAvatar name={name || "Golfer"} config={config} size={136} showCabinet />
          {trophies.length > 0 && (
            <div className="flex flex-wrap justify-center gap-1 max-w-[140px]">
              {trophies.slice(0, 3).map((t, i) => (
                <span key={i} className="text-[9px] px-1.5 py-0.5 rounded bg-yellow-500/20 text-yellow-300 font-bold flex items-center gap-0.5">
                  <Trophy className="w-2.5 h-2.5" /> {t.label.split(" ").slice(0, 2).join(" ")}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex-1 w-full grid grid-cols-2 gap-2.5 text-xs">
          {/* Base Gender */}
          <div>
            <label className="text-[10px] uppercase opacity-60 block mb-1">Base</label>
            <div className="flex gap-1">
              {(["male", "female"] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => onChange({ ...config, gender: g, facialHair: g === "female" ? "none" : config.facialHair })}
                  className={`flex-1 py-1 rounded border capitalize font-bold ${
                    config.gender === g ? "bg-[var(--primary)] text-black border-transparent" : "bg-black/30 border-[var(--border)]"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {/* Skin Tone */}
          <div>
            <label className="text-[10px] uppercase opacity-60 block mb-1">Skin</label>
            <div className="flex gap-1.5 items-center py-1">
              {SKIN_TONES.map((tone) => (
                <button
                  key={tone}
                  type="button"
                  onClick={() => onChange({ ...config, skin: tone })}
                  className={`w-5 h-5 rounded-full border-2 ${config.skin === tone ? "border-[var(--primary)] scale-110" : "border-white/20"}`}
                  style={{ backgroundColor: tone }}
                />
              ))}
            </div>
          </div>

          {/* Hair / Hat */}
          <div>
            <label className="text-[10px] uppercase opacity-60 block mb-1">Hair / Hat</label>
            <select
              value={config.hair}
              onChange={(e) => onChange({ ...config, hair: e.target.value as AvatarConfig["hair"] })}
              className="w-full bg-[var(--card)] border border-[var(--border)] rounded px-2 py-1 text-xs capitalize"
            >
              {HAIR_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>

          {/* Golf Outfit */}
          <div>
            <label className="text-[10px] uppercase opacity-60 block mb-1">Golf Shirt</label>
            <select
              value={config.shirt}
              onChange={(e) => onChange({ ...config, shirt: e.target.value as AvatarConfig["shirt"] })}
              className="w-full bg-[var(--card)] border border-[var(--border)] rounded px-2 py-1 text-xs capitalize"
            >
              {SHIRT_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>

          {/* Eyes */}
          <div>
            <label className="text-[10px] uppercase opacity-60 block mb-1">Eyes</label>
            <select
              value={config.eyes}
              onChange={(e) => onChange({ ...config, eyes: e.target.value as AvatarConfig["eyes"] })}
              className="w-full bg-[var(--card)] border border-[var(--border)] rounded px-2 py-1 text-xs capitalize"
            >
              {EYE_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>

          {/* Expression */}
          <div>
            <label className="text-[10px] uppercase opacity-60 block mb-1">Expression</label>
            <select
              value={config.expression}
              onChange={(e) => onChange({ ...config, expression: e.target.value as AvatarConfig["expression"] })}
              className="w-full bg-[var(--card)] border border-[var(--border)] rounded px-2 py-1 text-xs capitalize"
            >
              {EXPRESSION_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>

          {/* Glasses */}
          <div>
            <label className="text-[10px] uppercase opacity-60 block mb-1">Glasses</label>
            <select
              value={config.glasses}
              onChange={(e) => onChange({ ...config, glasses: e.target.value as AvatarConfig["glasses"] })}
              className="w-full bg-[var(--card)] border border-[var(--border)] rounded px-2 py-1 text-xs capitalize"
            >
              {GLASSES_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>

          {/* Glove */}
          <div>
            <label className="text-[10px] uppercase opacity-60 block mb-1">Golf Glove</label>
            <select
              value={config.glove}
              onChange={(e) => onChange({ ...config, glove: e.target.value as AvatarConfig["glove"] })}
              className="w-full bg-[var(--card)] border border-[var(--border)] rounded px-2 py-1 text-xs capitalize"
            >
              {GLOVE_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </div>

          {/* Facial Hair (Men only) */}
          {config.gender === "male" && (
            <div className="col-span-2">
              <label className="text-[10px] uppercase opacity-60 block mb-1">Facial Hair</label>
              <div className="flex gap-1 flex-wrap">
                {FACIAL_HAIR_OPTIONS.map((fh) => (
                  <button
                    key={fh}
                    type="button"
                    onClick={() => onChange({ ...config, facialHair: fh })}
                    className={`px-2 py-1 rounded border text-[11px] capitalize ${
                      config.facialHair === fh ? "bg-[var(--primary)] text-black border-transparent font-bold" : "bg-black/30 border-[var(--border)]"
                    }`}
                  >
                    {fh}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
