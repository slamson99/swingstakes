import React from "react";

export function SwingstakesLogo({ size = 36 }: { size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className="shrink-0 drop-shadow-md"
      aria-label="Swingstakes Logo"
    >
      <defs>
        <linearGradient id="ss-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#064e3b" />
          <stop offset="100%" stopColor="#022c22" />
        </linearGradient>
        <linearGradient id="ss-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#ca8a04" />
        </linearGradient>
        <linearGradient id="ss-steel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#ss-bg)" stroke="url(#ss-gold)" strokeWidth="2.5" />
      <line x1="16" y1="50" x2="46" y2="12" stroke="url(#ss-steel)" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M11 49 Q14 55 21 52 L18 47 Z" fill="url(#ss-steel)" stroke="#e2e8f0" strokeWidth="0.8" />
      <path
        d="M43 19 C43 13 35 11 28 13 C21 15 19 21 22 26 C25 31 39 30 42 36 C45 42 41 49 32 51 C24 52 18 48 18 43"
        fill="none"
        stroke="url(#ss-gold)"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <line x1="29" y1="33.5" x2="35" y2="26" stroke="url(#ss-steel)" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="48" cy="14" r="3.5" fill="#ffffff" stroke="#cbd5e1" strokeWidth="0.8" />
    </svg>
  );
}
