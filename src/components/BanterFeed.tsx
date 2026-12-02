"use client";

import React, { useEffect, useState } from "react";
import { MessageCircle, Send, ExternalLink, Flame, Sparkles } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { motion } from "framer-motion";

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
}

const QUICK_PROMPTS = [
  "🔥 My Tier 1 is cooking right now!",
  "✂️ Praying for the cut line...",
  "💀 Who drafted this bloke?!",
  "⛳ Birdie train has left the station!",
];

const EMOJIS = ["🔥", "💀", "⛳", "😂"];

export function BanterFeed() {
  const { theme } = useTheme();
  const [messages, setMessages] = useState<BanterMsg[]>([]);
  const [sweepers, setSweepers] = useState<Sweeper[]>([]);
  const [authorName, setAuthorName] = useState("");
  const [text, setText] = useState("");
  const [posting, setPosting] = useState(false);

  const loadBanter = async () => {
    try {
      const [bRes, sRes] = await Promise.all([
        fetch(`/api/banter?tournament=${theme}`),
        fetch(`/api/sweepers?tournament=${theme}`),
      ]);
      const bData = await bRes.json();
      const sData = await sRes.json();
      if (bData.messages) setMessages(bData.messages);
      if (sData.sweepers) setSweepers(sData.sweepers);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadBanter();
    const id = setInterval(loadBanter, 15000);
    return () => clearInterval(id);
  }, [theme]);

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !text.trim()) return;
    setPosting(true);
    try {
      const res = await fetch("/api/banter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentSlug: theme,
          authorName: authorName.trim(),
          message: text.trim(),
        }),
      });
      if (res.ok) {
        setText("");
        await loadBanter();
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
      setMessages((prev) =>
        prev.map((m) => (m.id === id ? { ...m, reactions: data.reactions } : m))
      );
    }
  };

  const shareToWhatsApp = (msg: BanterMsg) => {
    const siteUrl = typeof window !== "undefined" ? window.location.origin : "https://swingstakes.vercel.app";
    const payload = `🏌️ *Swingstakes Clubhouse*\n*${msg.authorName}:* "${msg.message}"\n\nJoin the banter: ${siteUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(payload)}`, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black uppercase tracking-wider flex items-center gap-3">
            <MessageCircle className="text-[var(--primary)]" /> Clubhouse Banter
          </h2>
          <p className="text-sm opacity-60 mt-1">
            Live trash talk, cut-line prayers, and 1-click cross-posting to the WhatsApp group.
          </p>
        </div>
        <a
          href={`https://wa.me/?text=${encodeURIComponent("⛳ Check out the live Swingstakes Leaderboard & Banter: https://swingstakes.vercel.app")}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-green-500 hover:bg-green-400 text-black font-bold text-sm transition-colors"
        >
          <ExternalLink className="w-4 h-4" /> Open WhatsApp Group
        </a>
      </div>

      {/* Post Banter Form */}
      <form onSubmit={handlePost} className="glass-panel p-5 rounded-2xl border border-[var(--border)] space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            required
            className="bg-[var(--card)] border border-[var(--border)] rounded-xl px-3 py-2.5 text-sm outline-none focus:border-[var(--primary)] cursor-pointer"
          >
            <option value="">-- Who are you? --</option>
            {sweepers.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
            <option value="Commissioner">Commissioner</option>
          </select>

          <input
            type="text"
            required
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Drop some course banter or roast a mate..."
            className="sm:col-span-2 bg-black/20 border border-[var(--border)] rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[var(--primary)]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setText(q)}
                className="text-xs px-2.5 py-1 rounded-full bg-black/30 border border-[var(--border)] hover:border-[var(--primary)] transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={posting}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--primary)] text-[var(--primary-foreground)] font-bold text-sm hover:opacity-90 disabled:opacity-50"
          >
            <Send className="w-4 h-4" /> {posting ? "Sending..." : "Post Banter"}
          </button>
        </div>
      </form>

      {/* Feed */}
      <div className="space-y-3">
        {messages.map((m, idx) => (
          <motion.div
            key={m.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.03 }}
            className="glass-panel p-4 rounded-xl border border-[var(--border)] space-y-3"
          >
            <div className="flex justify-between items-start gap-3">
              <div className="flex items-center gap-2">
                <span className="font-bold text-[var(--primary)]">{m.authorName}</span>
                <span className="text-[11px] opacity-40">
                  {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
              <button
                onClick={() => shareToWhatsApp(m)}
                className="text-xs flex items-center gap-1 text-green-400 hover:underline"
                title="Send this banter to WhatsApp"
              >
                <ExternalLink className="w-3 h-3" /> WhatsApp
              </button>
            </div>

            <p className="text-sm md:text-base leading-relaxed">{m.message}</p>

            <div className="flex items-center gap-2 pt-1">
              {EMOJIS.map((emoji) => {
                const count = m.reactions?.[emoji] || 0;
                return (
                  <button
                    key={emoji}
                    onClick={() => handleReact(m.id, emoji)}
                    className={`px-2.5 py-1 rounded-full text-xs border transition-colors ${
                      count > 0
                        ? "bg-[var(--primary)]/15 border-[var(--primary)]/50 text-[var(--foreground)]"
                        : "bg-black/20 border-[var(--border)] opacity-60 hover:opacity-100"
                    }`}
                  >
                    {emoji} {count > 0 && <span className="font-bold ml-1">{count}</span>}
                  </button>
                );
              })}
            </div>
          </motion.div>
        ))}

        {messages.length === 0 && (
          <div className="glass-panel p-10 rounded-2xl border border-[var(--border)] text-center space-y-2 opacity-60">
            <Sparkles className="w-8 h-8 mx-auto text-[var(--primary)]" />
            <p className="font-bold">Clubhouse is quiet...</p>
            <p className="text-xs">Be the first to chirp someone&apos;s Tier 1 pick!</p>
          </div>
        )}
      </div>
    </div>
  );
}
