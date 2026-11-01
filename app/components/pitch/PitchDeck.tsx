"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, X, Phone, Globe, Clock, Pause, Play, Radar, BellOff, UserMinus, Unlink, MessagesSquare, CalendarCheck, Repeat2, Check, Volume2, VolumeX,
} from "lucide-react";
import * as B from "./brandIcons";
import { TalkToProxe } from "./TalkToProxe";
import { useDeployModal } from "../../contexts/DeployModalContext";
import { track } from "../../lib/analytics";
import { sendPitchSnapshot } from "../../lib/pitchView";
import "./pitch.css";
import DURATIONS from "../../../public/pitch/audio/durations.json";

// ── PROXe's own palette, from goproxe.com ──
const C = {
  page: "#0d0a1c",
  card: "#16112b",
  line: "rgba(167,139,250,0.22)",
  violet: "#a78bfa",
  deep: "#7c3aed",
  money: "#e8b931",
  good: "#22c55e",
  leak: "#f87171",
};
const GRAINIENT = "linear-gradient(135deg,#7C3AED 0%,#4C1D95 50%,#1E1B4B 100%)";
// The site's grain, as a tiny SVG noise tile instead of its WebGL shader.
const GRAIN = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='0.5'/></svg>")`;
const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
// Narration languages (the proxesi set). The cards stay in English; only the voice changes.
const LANGS: [string, string][] = [
  ["en", "English"], ["hi-IN", "हिन्दी"], ["ta-IN", "தமிழ்"], ["te-IN", "తెలుగు"], ["kn-IN", "ಕನ್ನಡ"],
  ["ml-IN", "മലയാളം"], ["mr-IN", "मराठी"], ["bn-IN", "বাংলা"], ["gu-IN", "ગુજરાતી"], ["pa-IN", "ਪੰਜਾਬੀ"],
];
// The narrator plays a touch faster than recorded (Z, 5 Oct 2026: "a little bit faster").
const RATE = 1.1;
// Seconds per clip, per language (scripts/pitch-narration writes it).
const clock = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
const clipSec = (lang: string, key: string): number => (DURATIONS as Record<string, Record<string, number>>)[lang]?.[key] ?? 0;
const clipUrl = (lang: string, key: string) => (lang === "en" ? `/pitch/audio/${key}.mp3` : `/pitch/audio/${lang}/${key}.mp3`);
const LINKEDIN = "https://www.linkedin.com/in/thanzeelashruf/";

type Live = {
  goal: { leads: number; demos: number; conversions: number; targets: { leads: number; demos: number; conversions: number } };
  sales: { total: number } | null;
  stake: {
    valuation: number | null;
    roundInfo: { name: string; target: number; equityOffered: number; closesOn: string; raised: number; daysOpen: number; daysLeft: number } | null;
  };
};

const inr = (n: number) =>
  n >= 1e7 ? `₹${+(n / 1e7).toFixed(2)}Cr` : n >= 1e5 ? `₹${+(n / 1e5).toFixed(2)}L` : `₹${n.toLocaleString("en-IN")}`;

// ── small parts ──

/** A delay that stretches with the card's voice clip (--pitch-s, set per card). */
const D = (ms: number) => `calc(${ms}ms * var(--pitch-s, 1))`;

function Brand({ d, color, size = 18 }: { d: string; color: string; size?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden><path d={d} fill={color} /></svg>;
}

/** Each child rises in, one after another, when its card comes to the front. */
function Stagger({ on, children, className = "", step = 90 }: { on: boolean; children: React.ReactNode[]; className?: string; step?: number }) {
  return (
    <div className={className}>
      {children.map((c, i) => (
        <div key={i} className={on ? "pitch-in" : "opacity-0"} style={{ animationDelay: D(120 + i * step) }}>{c}</div>
      ))}
    </div>
  );
}

function Headline({ children }: { children: React.ReactNode }) {
  return <h2 className="text-balance text-[27px] font-semibold leading-[1.06] tracking-[-0.025em] text-white sm:text-[33px]">{children}</h2>;
}
function Body({ children }: { children: React.ReactNode }) {
  return <p className="mt-2.5 text-[14.5px] leading-relaxed text-white/65">{children}</p>;
}

/** Concentric rings, one per goal, drawn when the card is in front. */
function Rings({ on, rows }: { on: boolean; rows: { value: number; target: number; color: string }[] }) {
  const R = [64, 50, 36];
  return (
    <svg viewBox="0 0 160 160" className="h-36 w-36 shrink-0 -rotate-90" aria-hidden>
      {rows.map((r, i) => {
        const len = 2 * Math.PI * R[i]!;
        const frac = Math.max(0.025, Math.min(1, r.value / r.target));
        return (
          <g key={i}>
            <circle cx="80" cy="80" r={R[i]} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="10" />
            <circle cx="80" cy="80" r={R[i]} fill="none" stroke={r.color} strokeWidth="10" strokeLinecap="round"
              strokeDasharray={len} strokeDashoffset={on ? len * (1 - frac) : len}
              style={{ transition: `stroke-dashoffset 1400ms ${EASE} ${D(300 + i * 150)}` }} />
          </g>
        );
      })}
    </svg>
  );
}

/** Each gap as it happens to a business, then what PROXe does about it. */
function GapFix({ on }: { on: boolean }) {
  const rows = [
    { icon: Clock, gap: "Slow replies", what: "the lead waits, then moves on", fix: "replies in seconds" },
    { icon: BellOff, gap: "No follow-up", what: "interested once, never messaged again", fix: "follows up until they are ready" },
    { icon: Unlink, gap: "Disconnected tools", what: "chat, support and the website, each on a different tool", fix: "runs them as one system" },
    { icon: UserMinus, gap: "Customers slip away", what: "no care after the sale, no community, retention drops", fix: "keeps customers looked after and coming back" },
  ];
  return (
    <div className="flex flex-1 flex-col gap-2">
      {rows.map((r, i) => {
        const Icon = r.icon;
        return (
          <div key={r.gap} className={`flex flex-1 flex-col overflow-hidden rounded-2xl bg-white/[0.04] ${on ? "pitch-in" : "opacity-0"}`} style={{ animationDelay: D(120 + i * 140) }}>
            <div className="flex flex-1 items-center gap-3 px-3.5 py-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl" style={{ background: "rgba(248,113,113,0.14)", color: C.leak }}><Icon size={15} /></span>
              <span className="min-w-0">
                <span className="block text-[13.5px] font-medium text-white">{r.gap}</span>
                <span className="block text-[11.5px] leading-snug text-white/50">{r.what}</span>
              </span>
            </div>
            {/* PROXe's answer slides in under each gap */}
            <div className="flex items-center gap-2 px-3.5 py-1.5 text-[11.5px] font-medium"
              style={{
                background: "rgba(34,197,94,0.16)", color: "#86efac",
                transform: on ? "none" : "translateX(-100%)", transition: `transform 600ms ${EASE} ${D(900 + i * 260)}`,
              }}>
              <Check size={12} /> PROXe {r.fix}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Brands on PROXe. Each is introduced the way Z says it (5 Oct 2026), and each
// logo sits on the tile it reads best on: "none" for logos that are already a
// coloured disc, "white" for dark marks, "dark" for light or thin marks that
// vanish on white. `color` tints that brand's own use-case card. Icons live in
// public/brands/icons/, trimmed and square; add a brand by adding a row here.
const BRANDS = {
  hsh: { name: "HS Hospital", about: "One of the top speciality hospitals in Hubli", tag: "Healthcare", icon: "/brands/icons/hubli-super-speciality-hospital.png", tile: "white", color: "#38bdf8" },
  lokazen: { name: "Lokazen", about: "AI-based commercial real estate matching, Bangalore", tag: "Real estate", icon: "/brands/icons/lokazen.svg", tile: "none", color: "#fb923c" },
  windchasers: { name: "Windchasers", about: "India's premier pilot training academy", tag: "Aviation academy", icon: "/brands/icons/windchasers.png", tile: "dark", color: "#d4a94e" },
  bcon: { name: "BCON", about: "Brand growth agency", tag: "Growth agency", icon: "/brands/icons/bcon-club.png", tile: "none", color: "#cbfa0a" },
  khadivasthra: { name: "Khadivasthra", about: "Handlooms and Indian handicrafts", tag: "E-commerce", icon: "/brands/icons/khadivasthra.png", tile: "none", color: "#f59e0b" },
  axlrate: { name: "Axlrate", about: "Sales research and innovation", tag: "Sales research", icon: "/brands/icons/axlrate.png", tile: "white", color: "#2dd4bf" },
  bybo: { name: "BYBO", about: "Websites and business systems", tag: "Business systems", icon: "/brands/icons/bybo.png", tile: "none", color: "#7437f8" },
  ahoy: { name: "Ahoy", about: "Study in the Czech Republic", tag: "Overseas education", icon: "/brands/icons/ahoy.png", tile: "none", color: "#ffaa21" },
  zensquare: { name: "ZenSquare", about: "Learning centre, Tamil Nadu", tag: "Education", icon: "/brands/icons/zensquare.png", tile: "none", color: "#2f36d0" },
  laptopstore: { name: "Laptop Store", about: "The laptop specialist", tag: "Retail", icon: "/brands/icons/laptopstore.png", tile: "none", color: "#0081c5" },
  scan2kare: { name: "Scan2Kare", about: "Healthcare, just a scan away", tag: "Healthcare", icon: "/brands/icons/scan2kare.png", tile: "none", color: "#279f6c" },
} as const;
type BrandKey = keyof typeof BRANDS;
const LIVE_BRANDS: BrandKey[] = ["hsh", "lokazen", "windchasers", "bcon", "zensquare", "laptopstore", "axlrate", "bybo", "ahoy", "scan2kare"];

function BrandIcon({ brand, size = 40 }: { brand: BrandKey; size?: number }) {
  const b = BRANDS[brand];
  const tile = b.tile === "white" ? { background: "#fff", padding: size * 0.14 } : b.tile === "dark" ? { background: "#0b1f3a", padding: size * 0.14 } : { padding: 0 };
  return (
    <span className="flex shrink-0 items-center justify-center overflow-hidden rounded-full" style={{ width: size, height: size, ...tile }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={b.icon} alt={b.name} className="h-full w-full object-contain" />
    </span>
  );
}

// Edge solutions built on PROXe, each with the brand it runs for.
// stats: last 90 days from the brand's PROXe database (snapshot 1 Nov 2026); only where real numbers exist.
// image: public/pitch/edge/<brand>.jpg, made for the card (ChatGPT, 5 Oct 2026).
const BUILT: { brand: BrandKey; title: string; what: string; stats?: [string, string][] }[] = [
  { brand: "hsh", title: "Kannada voice and complete patient management", what: "One agent on chat and calls, and the whole patient journey on PROXe" },
  { brand: "lokazen", title: "Brand and property onboarding, on WhatsApp", what: "Brands and property owners onboarded end to end on WhatsApp, and auto-matched",
    stats: [["728", "leads"], ["41", "meetings booked"], ["84", "oppor­tunities"], ["7s", "median reply"]] },
  { brand: "windchasers", title: "High-volume admissions leads", what: "Parents and students scored and routed: opportunities up 800%",
    stats: [["3,072", "leads"], ["689", "oppor­tunities"], ["97%", "answered"], ["7s", "median reply"]] },
  { brand: "bcon", title: "Instagram comment and DM automation, and lead management", what: "Every comment and DM answered, followed up and managed as a lead, by PROXe" },
];

// Last 90 days across the counted brands, from their PROXe stats (snapshot 1 Nov 2026).
const NUMBERS: [string, string][] = [
  ["3,913", "leads handled"],
  ["31,551", "messages"],
  ["96%", "of customer messages answered"],
  ["7s", "median reply time"],
  ["793", "opportunities created"],
  ["348", "calls and visits booked"],
];

/**
 * Live "By the numbers" from PROXe Core (Z, 29 Oct 2026): goproxe.com
 * /api/pitch-numbers adds up every brand's /api/public/stats (last 90 days).
 * The snapshot above is the fallback while it loads or if it fails.
 */
type BrandStats = { leads: number; messages: number; customerMessages: number; answered: number; medianReplyMs: number | null; opportunities: number; booked: number };
type Nums = {
  total: { leads: number; messages: number; answeredPct: number | null; medianReplyS: number | null; opportunities: number; booked: number };
  brands: Record<string, BrandStats>;
};
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const pct = (p: number) => (p >= 99.5 ? "~100%" : `${Math.round(p)}%`);
const secs = (s: number) => `${Math.max(1, Math.round(s))}s`;

function liveNumbers(n: Nums | null): [string, string][] {
  if (!n) return NUMBERS;
  const t = n.total;
  return [
    [fmt(t.leads), "leads handled"],
    [fmt(t.messages), "messages"],
    [t.answeredPct != null ? pct(t.answeredPct) : "~100%", "of customer messages answered"],
    [t.medianReplyS != null ? secs(t.medianReplyS) : "7s", "median reply time"],
    [fmt(t.opportunities), "opportunities created"],
    [fmt(t.booked), "calls and visits booked"],
  ];
}

/** An edge card's tiles, live when that brand reported; same labels as the snapshot. */
function liveBrandStats(brand: string, fallback: [string, string][] | undefined, n: Nums | null): [string, string][] | undefined {
  const b = n?.brands?.[brand];
  if (!fallback || !b) return fallback;
  return fallback.map(([v, label]) => {
    const l = label.replace(/\u00ad/g, "");
    if (l === "leads") return [fmt(b.leads), label];
    if (l === "opportunities") return [fmt(b.opportunities), label];
    if (l === "meetings booked") return [fmt(b.booked), label];
    if (l === "answered") return [b.customerMessages ? pct((b.answered / b.customerMessages) * 100) : v, label];
    if (l === "median reply") return [b.medianReplyMs ? secs(b.medianReplyMs / 1000) : v, label];
    return [v, label];
  });
}

// ── the cards ──

/** On-demand cards: not in the main run, opened from a hub card (the edge cases). */
export type ExtraGroup = { key: string; label: string; cards: string[] };
type Slide = { key: string; hero?: boolean; label: string; render: (p: { on: boolean; live: Live | null; nums: Nums | null; setOrb: (b: boolean) => void; started: boolean; start: () => void; extras: ExtraGroup[]; openExtra: (key: string) => void; openCard: (key: string) => void }) => React.ReactNode };

const SLIDES: Slide[] = [
  {
    key: "cover", hero: true, label: "The pitch",
    render: ({ on, started, start }) => (
      <div className="flex h-full flex-col">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/proxe/brand/proxe-logo-white.webp" alt="PROXe" className={`h-9 w-auto self-start ${on ? "pitch-in" : ""}`} />
        <div className="flex flex-1 flex-col justify-center">
          <h1 className={`text-balance text-[34px] font-semibold leading-[1.04] tracking-[-0.03em] text-white sm:text-[40px] ${on ? "pitch-in" : "opacity-0"}`} style={{ animationDelay: D(150) }}>
            AI for the customer side of your business.
          </h1>
          <p className={`mt-4 text-[16px] text-white/75 ${on ? "pitch-in" : "opacity-0"}`} style={{ animationDelay: D(300) }}>
            Never miss a lead ever again.
          </p>
        </div>
        {!started ? (
          <button onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); start(); }}
            className="flex items-center justify-between rounded-2xl bg-white px-5 py-4 text-left text-[#3b1a8a] transition-transform active:scale-[0.98]">
            <span>
              <span className="block text-[16px] font-semibold">Play the pitch</span>
              <span className="text-[12px] text-[#3b1a8a]/70">About 3 minutes · narrated</span>
            </span>
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#7c3aed] text-white"><Play size={18} className="translate-x-[1px]" /></span>
          </button>
        ) : (
          <Stagger on={on} className="flex items-center gap-2.5" step={70}>
          {[
            <span key="w" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/12"><Brand d={B.whatsapp} color="#fff" /></span>,
            <span key="i" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/12"><Brand d={B.instagram} color="#fff" /></span>,
            <span key="m" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/12"><Brand d={B.messenger} color="#fff" /></span>,
            <span key="p" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/12 text-white"><Phone size={17} /></span>,
            <span key="g" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/12 text-white"><Globe size={17} /></span>,
          ]}
          </Stagger>
        )}
      </div>
    ),
  },
  {
    key: "problem", label: "The problem",
    render: ({ on }) => (
      <>
        <Headline>Brands pay for leads. Then nobody responds.</Headline>
        <Body>Money goes into making ads and running them. The leads show up, and they go unanswered.</Body>
        <div className="flex flex-1 flex-col justify-center pt-4">
          <Stagger on={on} step={260} className="space-y-0">
            {[
              <Step key="a" icon={<Brand d={B.meta} color="#fff" size={16} />} tint={C.deep} title="Make the ads" sub="creative, shoots, edits" />,
              <Joint key="j1" on={on} delay={420} />,
              <Step key="b" icon={<Brand d={B.meta} color="#fff" size={16} />} tint={C.deep} title="Run the ads" sub="budget spent every day" />,
              <Joint key="j2" on={on} delay={940} />,
              <Step key="c" icon={<Brand d={B.whatsapp} color="#25D366" size={17} />} tint="rgba(37,211,102,0.16)" title="Leads show up" sub="on WhatsApp, Instagram, calls" />,
              <Joint key="j3" on={on} delay={1460} leak />,
              <Step key="d" icon={<X size={16} className="text-[#f87171]" />} tint="rgba(248,113,113,0.14)" title="Nobody responds" sub="the lead and the ad money, gone" />,
            ]}
          </Stagger>
        </div>
      </>
    ),
  },
  {
    key: "gaps", label: "Where it leaks",
    render: ({ on }) => (
      <>
        <Headline>Four gaps every business has stopped noticing.</Headline>
        <div className="flex flex-1 flex-col pt-4">
          <GapFix on={on} />
        </div>
      </>
    ),
  },
  {
    key: "stack", label: "The tool pile",
    render: ({ on }) => (
      <>
        <Headline>Not ten tools. Just PROXe.</Headline>
        <Body>WhatsApp on one tool, chat on another, the CRM on a third. None of them talk to each other.</Body>
        <div className="flex flex-1 items-center justify-center pt-3">
          <ToolPile on={on} />
        </div>
      </>
    ),
  },
  {
    key: "who", label: "Who feels it",
    render: ({ on }) => (
      <>
        <Headline>Any business that runs on leads.</Headline>
        <Body>And wants to take better care of its customers. A few we see every day:</Body>
        <div className="flex flex-1 items-center pt-4">
          <Stagger on={on} className="grid w-full grid-cols-2 gap-2" step={80}>
            {[
              ["coaching", "Coaching academies"], ["clinics", "Clinics"], ["real-estate", "Real estate"],
              ["academies", "Training academies"], ["wellness", "Wellness & spa"], ["services", "Professional services"],
            ].map(([img, t]) => (
              <div key={t} className="relative h-[84px] overflow-hidden rounded-2xl sm:h-[96px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/pitch/${img}.webp`} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(22,17,43,0.05) 30%, rgba(22,17,43,0.92) 100%)" }} />
                <span className="absolute bottom-2 left-2.5 right-2 text-[12.5px] font-medium leading-tight text-white">{t}</span>
              </div>
            ))}
          </Stagger>
        </div>
      </>
    ),
  },
  {
    key: "solution", label: "What PROXe does",
    render: ({ on }) => (
      <>
        <Headline>Answers in seconds. On every channel.</Headline>
        <Body>One AI brain replies, qualifies, books the call, and keeps following up until they are ready to buy.</Body>
        <div className="flex flex-1 items-center justify-center pt-2">
          <Hub on={on} />
        </div>
      </>
    ),
  },
  {
    key: "how", label: "How it works",
    render: ({ on }) => (
      <>
        <Headline>Capture. Nurture. Close. Repeat.</Headline>
        <div className="flex flex-1 flex-col justify-center pt-4">
          <Stagger on={on} className="space-y-2" step={140}>
            {[
              [Radar, "Capture", "every message, call and DM, logged and scored"],
              [MessagesSquare, "Nurture", "replies and follow-ups in the business's own tone"],
              [CalendarCheck, "Close", "books the demo or the visit, or makes the sale in the chat"],
              [Repeat2, "Repeat", "learns from every conversation"],
            ].map(([I, t, d]) => {
              const Icon = I as typeof Phone;
              return (
                <div key={t as string} className="flex items-center gap-3 rounded-2xl bg-white/[0.05] px-3.5 py-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white" style={{ background: C.deep }}><Icon size={17} /></span>
                  <span>
                    <span className="block text-[14.5px] font-medium text-white">{t as string}</span>
                    <span className="text-[12px] text-white/50">{d as string}</span>
                  </span>
                </div>
              );
            })}
          </Stagger>
        </div>
      </>
    ),
  },
  {
    key: "dashboard", label: "The founder's view",
    render: ({ on }) => (
      <>
        <Headline>Every lead, scored, with the next step.</Headline>
        <Body>The PROXe dashboard a client runs on today: conversations, high-intent leads, booked calls and where they came from.</Body>
        <div className="flex flex-1 flex-col justify-center pt-4">
          <div className="overflow-hidden rounded-2xl" style={{ boxShadow: `0 0 0 1px ${C.line}, 0 20px 40px -16px rgba(0,0,0,0.8)` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/pitch/dashboard.webp" alt="PROXe dashboard" loading="lazy" className="block w-full"
              style={{ transform: on ? "scale(1)" : "scale(1.08)", transition: `transform 1600ms ${EASE}` }} />
          </div>
          <Stagger on={on} className="mt-3 flex flex-wrap gap-1.5" step={120}>
            {["Lead score on every lead", "What to do next", "Where leads come from"].map((x) => (
              <span key={x} className="flex items-center gap-1.5 rounded-full bg-white/[0.07] px-2.5 py-1 text-[11.5px] text-white/80">
                <Check size={12} style={{ color: C.violet }} />{x}
              </span>
            ))}
          </Stagger>
        </div>
      </>
    ),
  },
  {
    key: "team", label: "Where your team lives",
    render: ({ on }) => (
      <>
        <Headline>It lives where your team lives.</Headline>
        <Body>PROXe responds to you and your team on Slack, Telegram and email.</Body>
        <div className="flex flex-1 flex-col justify-center pt-4">
          <Stagger on={on} className="space-y-2.5" step={420}>
            {[
              [<Brand key="s" d={B.slack} color="#E01E5A" size={18} />, "Slack · #sales", "Hot lead: Ananya, 2BHK, wants a site visit Saturday. Score 92. Call now."],
              [<Brand key="t" d={B.telegram} color="#26A5E4" size={18} />, "Telegram", "3 demos booked for tomorrow. 1 no-show recovered."],
              [<Brand key="g" d={B.gmail} color="#EA4335" size={17} />, "Email · 8:00 am", "Yesterday: 41 new leads, 6 hot, 2 visits booked, 1 sale."],
            ].map(([icon, where, msg]) => (
              <div key={where as string} className="flex gap-3 rounded-2xl bg-white/[0.05] px-3.5 py-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/[0.08]">{icon as React.ReactNode}</span>
                <span className="min-w-0">
                  <span className="block text-[11.5px] text-white/45">{where as string} · <span className="text-[#c4b5fd]">PROXe</span></span>
                  <span className="block text-[13px] leading-snug text-white/90">{msg as string}</span>
                </span>
              </div>
            ))}
          </Stagger>
        </div>
      </>
    ),
  },
  {
    key: "memory", label: "One memory",
    render: ({ on }) => (
      <>
        <Headline>The customer never repeats themselves.</Headline>
        <Body>WhatsApp on Monday, a call on Thursday, the pricing page on Saturday. PROXe remembers all of it.</Body>
        <div className="flex flex-1 flex-col justify-center pt-4">
          <Stagger on={on} className="space-y-2.5" step={180}>
            {[
              ["Mon", <Brand key="w" d={B.whatsapp} color="#25D366" size={14} />, "asked about pricing"],
              ["Thu", <Phone key="p" size={14} className="text-white/80" />, "asked for a demo"],
              ["Sat", <Globe key="g" size={14} className="text-white/80" />, "came back to pricing"],
            ].map(([d, icon, t]) => (
              <div key={d as string} className="flex items-center gap-3 text-[13.5px]">
                <span className="w-8 shrink-0 tabular-nums text-white/40">{d as string}</span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/[0.07]">{icon as React.ReactNode}</span>
                <span className="text-white/85">{t as string}</span>
              </div>
            ))}
          </Stagger>
          <div className="mt-4 rounded-2xl p-3.5" style={{ background: "rgba(124,58,237,0.22)" }}>
            <div className="flex items-baseline justify-between text-white">
              <span className="text-[13px] font-medium">Lead score · high intent</span>
              <span className="text-[24px] font-bold tabular-nums">92</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full" style={{ background: C.violet, width: on ? "92%" : "0%", transition: `width 1200ms ${EASE} ${D(700)}` }} />
            </div>
          </div>
          <p className="mt-1.5 text-[10.5px] text-white/30">Illustration</p>
        </div>
      </>
    ),
  },
  // One card per edge case: the brand's photo on top, its colour throughout.
  ...BUILT.map((r, i): Slide => ({
    key: `built-${r.brand}`, label: `Edge cases · ${i + 1} of ${BUILT.length}`,
    render: ({ on, openCard, nums }) => {
      const b = BRANDS[r.brand];
      const stats = liveBrandStats(r.brand, r.stats, nums);
      return (
        <div className="relative flex h-full flex-col">
          <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl" style={{ minHeight: 180, boxShadow: `0 0 0 1px color-mix(in srgb, ${b.color} 35%, transparent)` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/pitch/edge/${r.brand}.jpg`} alt="" className="absolute inset-0 h-full w-full object-cover"
              style={{ transform: on ? "scale(1.06)" : "scale(1.14)", transition: `transform 9s ${EASE}` }} />
            <div aria-hidden className="absolute inset-0" style={{ background: `linear-gradient(180deg, transparent 35%, rgba(12,9,24,0.85)), linear-gradient(90deg, color-mix(in srgb, ${b.color} 30%, transparent), transparent 60%)` }} />
            <div className={`absolute flex items-center gap-3 rounded-2xl bg-black/45 p-2 pr-3 backdrop-blur-md ${on ? "pitch-in" : "opacity-0"}`} style={{ left: 10, right: 10, bottom: 10, top: "auto" }}>
              <span className="flex shrink-0 items-center justify-center rounded-full p-[3px]" style={{ background: b.color }}><BrandIcon brand={r.brand} size={48} /></span>
              <span className="min-w-0">
                <span className="block text-[16px] font-semibold leading-tight text-white">{b.name}</span>
                <span className="block text-[12px] leading-snug text-white/75">{b.about}</span>
              </span>
            </div>
          </div>
          <div className="relative flex shrink-0 flex-col pt-4">
            <p className={`text-[11px] font-semibold uppercase tracking-[0.1em] ${on ? "pitch-in" : "opacity-0"}`} style={{ color: b.color, animationDelay: "200ms" }}>Built on PROXe · {b.tag}</p>
            <h2 className={`mt-1.5 text-balance text-[25px] font-semibold leading-[1.08] tracking-[-0.025em] text-white sm:text-[28px] ${on ? "pitch-in" : "opacity-0"}`} style={{ animationDelay: "320ms" }}>{r.title}</h2>
            <p className={`mt-2.5 text-[14.5px] leading-relaxed text-white/70 ${on ? "pitch-in" : "opacity-0"}`} style={{ animationDelay: "460ms" }}>{r.what}</p>
            {stats && (
              <Stagger on={on} className="mt-3 grid grid-cols-4 gap-1.5" step={350}>
                {stats.map(([n, l]) => (
                  <div key={l} className="h-full rounded-xl bg-white/[0.06] px-2 py-2" style={{ boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${b.color} 30%, transparent)` }}>
                    <span className="block text-[17px] font-bold leading-none tracking-[-0.02em] tabular-nums" style={{ color: b.color }}>{n}</span>
                    <span className="mt-1 block text-[10.5px] leading-tight text-white/55">{l}</span>
                  </div>
                ))}
              </Stagger>
            )}
            {stats && <p className="mt-1.5 text-[10.5px] text-white/40">Last 90 days</p>}
            <button type="button" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); openCard("edges"); }}
              className={`mt-3 flex items-center gap-1.5 self-start rounded-full bg-white/[0.08] px-3.5 py-2 text-[12.5px] font-medium text-white/85 transition-colors hover:bg-white/[0.14]`}>
              <ArrowLeft size={14} /> All edge cases
            </button>
          </div>
        </div>
      );
    },
  })),
  {
    key: "live", label: "Live on PROXe",
    render: ({ on }) => (
      <>
        <Headline>These brands run on PROXe today.</Headline>
        <div className="flex flex-1 flex-col justify-center pt-3">
          <Stagger on={on} className="grid grid-cols-2 gap-1.5" step={300}>
            {LIVE_BRANDS.map((k) => (
              <div key={k} className="flex h-full items-center gap-2 rounded-xl bg-white/[0.05] p-2">
                <BrandIcon brand={k} size={28} />
                <span className="min-w-0">
                  <span className="block text-[12px] font-semibold leading-tight text-white">{BRANDS[k].name}</span>
                  <span className="block text-[10px] leading-tight text-white/55">{BRANDS[k].about}</span>
                </span>
              </div>
            ))}
          </Stagger>
        </div>
      </>
    ),
  },
  {
    key: "numbers", label: "By the numbers",
    render: ({ on, nums }) => { const NUMBERS = liveNumbers(nums); return (
      <>
        <Headline>What brands have seen on PROXe.</Headline>
        <Body>Totals since PROXe went live on each brand, up to the last 90 days. Our own brands not counted.</Body>
        <div className="flex flex-1 items-center pt-4">
          <div className="grid w-full grid-cols-2 gap-2">
            {NUMBERS.map(([n, l], i) => {
              // A bento: the headline figure runs the full width, each tile its own tint.
              const tint = ["#a78bfa", "#22c55e", "#38bdf8", "#f59e0b", "#f472b6", "#2dd4bf"][i % 6]!;
              const wide = i === 0 || (NUMBERS.length % 2 === 0 && i === NUMBERS.length - 1);
              return (
                <div key={l} className={`flex h-full flex-col justify-center rounded-2xl px-3.5 py-3 ${wide ? "col-span-2" : ""} ${on ? "pitch-in" : "opacity-0"}`}
                  style={{ animationDelay: D(120 + i * 650), background: `linear-gradient(150deg, ${tint}33, ${tint}0d 70%)`, boxShadow: `inset 0 0 0 1px ${tint}40, inset 0 1px 0 rgba(255,255,255,0.12)`, backdropFilter: "blur(8px)" }}>
                  <span className={`${i === 0 ? "text-[38px]" : "text-[28px]"} font-bold leading-none tracking-[-0.03em] text-white tabular-nums`}>{n}</span>
                  <span className="mt-1.5 text-[11.5px] leading-snug" style={{ color: `${tint}` }}>{l}</span>
                </div>
              );
            })}
          </div>
        </div>
      </>
    ); },
  },
  {
    key: "proof", label: "What changed",
    render: ({ on }) => (
      <>
        <Headline>Zero to 8+.</Headline>
        <Body>A premium coaching business. This time last year, same ad spend: zero conversions. This year: 8+ closures at ₹2.5 lakh each. The only difference: every lead handled by PROXe.</Body>
        <div className="flex flex-1 items-end justify-center gap-6 pb-2 pt-6">
          {[["Last year", 0, "0"], ["This year", 1, "8+"]].map(([label, full, v], i) => (
            <div key={label as string} className="flex w-28 flex-col items-center gap-2">
              <span className={`text-[40px] font-bold leading-none tabular-nums ${on ? "pitch-in" : "opacity-0"}`}
                style={{ color: i ? C.good : "rgba(255,255,255,0.45)", animationDelay: D(500 + i * 1400) }}>{v as string}</span>
              <div className="flex h-[150px] w-full items-end overflow-hidden rounded-2xl bg-white/[0.05]">
                <div className="w-full rounded-2xl" style={{
                  background: i ? `linear-gradient(180deg, ${C.good}, #15803d)` : "rgba(255,255,255,0.18)",
                  height: on ? (full ? "100%" : "4%") : "0%",
                  transition: `height 900ms ${EASE} ${D(500 + i * 1400)}`,
                }} />
              </div>
              <span className="text-[12px] text-white/55">{label as string}</span>
            </div>
          ))}
        </div>
        <p className={`mt-3 text-center text-[13px] font-medium text-[#86efac] ${on ? "pitch-in" : "opacity-0"}`} style={{ animationDelay: D(2600) }}>₹2.5 lakh per closure · closed on chat</p>
      </>
    ),
  },
  {
    key: "insight", label: "What we learned",
    render: ({ on }) => (
      <>
        <Headline>It's not the follow-ups. It's the right lead, at the right time.</Headline>
        <div className="flex flex-1 flex-col justify-center gap-3 pt-4">
          <Stagger on={on} className="flex gap-2" step={300}>
            {["Follow-up 1", "Follow-up 2", "Follow-up 3"].map((f) => (
              <span key={f} className="whitespace-nowrap rounded-xl bg-white/[0.05] px-2.5 py-2 text-[12px] text-white/40 line-through">{f}</span>
            ))}
          </Stagger>
          <div className={`rounded-2xl px-4 py-3.5 ${on ? "pitch-in" : "opacity-0"}`} style={{ animationDelay: D(2000), background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.35)" }}>
            <span className="block text-[11.5px] font-medium text-[#86efac]">Hot lead · score 92 · ready now</span>
            <span className="mt-0.5 block text-[14px] text-white">Your team calls the one who is ready, while they are ready.</span>
          </div>
          <p className={`text-[12.5px] text-white/50 ${on ? "pitch-in" : "opacity-0"}`} style={{ animationDelay: D(3400) }}>We track this on every conversation, so it keeps getting sharper.</p>
        </div>
      </>
    ),
  },
  {
    key: "price", label: "The subscription",
    render: ({ on }) => (
      <>
        <Headline>One subscription. Everything included.</Headline>
        <Body>1,000 managed leads a month, every channel, the dashboard, and alerts for your team on Slack, Telegram and email.</Body>
        <div className="flex flex-1 flex-col justify-center pt-4">
          <p className={`text-[56px] font-bold leading-none tracking-[-0.04em] text-white tabular-nums ${on ? "pitch-in" : "opacity-0"}`} style={{ animationDelay: D(150) }}>₹9,999</p>
          <p className="mt-1 text-[14px] text-white/50">per month · 1,000 managed leads · under ₹10 a lead</p>
          <Stagger on={on} className="mt-5 grid grid-cols-4 gap-2" step={60}>
            {[
              [<Brand key="w" d={B.whatsapp} color="#25D366" size={20} />, "WhatsApp"],
              [<Brand key="i" d={B.instagram} color="#E4405F" size={19} />, "Instagram"],
              [<Brand key="m" d={B.messenger} color="#0099FF" size={19} />, "Messenger"],
              [<Brand key="f" d={B.facebook} color="#1877F2" size={19} />, "Facebook"],
              [<Phone key="p" size={18} className="text-white" />, "Voice"],
              [<Globe key="g" size={18} className="text-white" />, "Web chat"],
              [<Brand key="e" d={B.gmail} color="#EA4335" size={18} />, "Email"],
              [<MessagesSquare key="s" size={18} className="text-white" />, "SMS"],
            ].map(([icon, label]) => (
              <div key={label as string} className="flex flex-col items-center gap-1.5 rounded-2xl bg-white/[0.05] py-2.5">
                <span className="flex h-8 items-center">{icon as React.ReactNode}</span>
                <span className="text-[10.5px] text-white/60">{label as string}</span>
              </div>
            ))}
          </Stagger>
        </div>
      </>
    ),
  },
  {
    key: "traction", label: "Traction · live",
    render: ({ on, live }) => (
      <>
        <Headline>Where we are, against the plan.</Headline>
        <Body>Our plan to the first 100 customers: 5,000 leads, 1,000 demos, 100 customers.</Body>
        <div className="flex flex-1 items-center gap-5 pt-4">
          {live ? (
            <>
              <Rings on={on} rows={[
                { value: live.goal.leads, target: live.goal.targets.leads, color: C.violet },
                { value: live.goal.demos, target: live.goal.targets.demos, color: "#60a5fa" },
                { value: live.goal.conversions, target: live.goal.targets.conversions, color: C.good },
              ]} />
              <div className="min-w-0 flex-1 space-y-3">
                {[
                  ["Leads", live.goal.leads, live.goal.targets.leads, C.violet],
                  ["Demos", live.goal.demos, live.goal.targets.demos, "#60a5fa"],
                  ["Customers", live.goal.conversions, live.goal.targets.conversions, C.good],
                ].map(([l, v, t, c]) => (
                  <div key={l as string}>
                    <p className="flex items-center gap-1.5 text-[11.5px] text-white/55"><i className="h-2 w-2 rounded-full" style={{ background: c as string }} />{l as string}</p>
                    <p className="text-[19px] font-semibold tabular-nums text-white">
                      {(v as number).toLocaleString("en-IN")}<span className="text-[12px] font-normal text-white/40"> / {(t as number).toLocaleString("en-IN")}</span>
                    </p>
                  </div>
                ))}
                {live.sales && <p className="text-[11.5px] text-white/45">{inr(live.sales.total)} collected</p>}
              </div>
            </>
          ) : (
            <div className="h-36 w-full animate-pulse rounded-2xl bg-white/[0.05]" />
          )}
        </div>
      </>
    ),
  },
  {
    key: "round", label: "The round",
    render: ({ on, live }) => {
      const r = live?.stake.roundInfo;
      const pct = r ? (r.raised / r.target) * 100 : 0;
      return (
        <>
          <Headline>We are raising {r ? inr(r.target) : "₹25L"}.</Headline>
          <Body>Pre-seed, at a {live?.stake.valuation ? inr(live.stake.valuation) : "₹5Cr"} post-money valuation, for {r ? r.equityOffered : 5}% of PROXe.</Body>
          <div className="flex flex-1 flex-col justify-center gap-3 pt-4">
            <div className="rounded-2xl bg-white/[0.05] px-4 py-3">
              <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-white/45">The plan</p>
              <p className="mt-1 text-[14px] text-white">5,000 leads → 1,000 demos → 100 customers</p>
            </div>
            <div className="rounded-2xl bg-white/[0.05] px-4 py-3">
              <div className="flex items-baseline justify-between">
                <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-white/45">Where we are</p>
                <p className="text-[12px] tabular-nums text-white/55">{r ? `${pct.toFixed(0)}% committed` : ""}</p>
              </div>
              {r ? (
                <>
                  <p className="mt-1 text-[14px] text-white">
                    <span className="text-[24px] font-bold tabular-nums tracking-[-0.02em]">{inr(r.raised)}</span>
                    <span className="text-white/50"> of {inr(r.target)}</span>
                  </p>
                  {/* The round as squares of ₹1L: gold ones are in. */}
                  <div className="mt-3 grid grid-cols-10 gap-1.5">
                    {Array.from({ length: Math.round(r.target / 1e5) || 25 }, (_, i) => (
                      <span key={i} className="aspect-square rounded-md"
                        style={{
                          // Whole lakhs fill a square; a part-lakh fills part of the next one.
                          background: (() => {
                            const filled = r.raised / 1e5 - i;
                            if (filled >= 1) return C.money;
                            if (filled <= 0) return "rgba(255,255,255,0.09)";
                            return `linear-gradient(90deg, ${C.money} ${filled * 100}%, rgba(255,255,255,0.09) ${filled * 100}%)`;
                          })(),
                          opacity: on ? 1 : 0, transform: on ? "none" : "scale(0.6)",
                          transition: `opacity 400ms ${EASE} ${D(200 + i * 30)}, transform 400ms ${EASE} ${D(200 + i * 30)}`,
                        }} />
                    ))}
                  </div>
                  <p className="mt-2 text-[11.5px] tabular-nums text-white/45">
                    Open {r.daysOpen === 1 ? "since today" : `for ${r.daysOpen} days`} · closes {new Date(r.closesOn).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                </>
              ) : (
                <div className="mt-2 h-14 animate-pulse rounded-xl bg-white/[0.05]" />
              )}
            </div>
          </div>
        </>
      );
    },
  },
  {
    key: "founder", label: "Who is building it",
    render: ({ on }) => (
      <>
        {/* Wraps instead of spilling past the card on narrow phones or large system text. */}
        <div className={`flex w-full min-w-0 items-center gap-3.5 ${on ? "pitch-in" : "opacity-0"}`}>
          {/* Ring as its own circle (a box-shadow on the img drew unevenly round
              the face): gradient ring, a thin card-coloured gap, then the photo,
              all concentric. Face sits slightly above centre. */}
          <span className="relative block h-16 w-16 shrink-0 rounded-full p-[3px] sm:h-20 sm:w-20"
            style={{ background: `linear-gradient(140deg, ${C.violet}, ${C.deep})` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/proxe/thanzeel-ashruf.png" alt="Thanzeel Ashruf"
              className="block h-full w-full rounded-full object-cover"
              style={{ objectPosition: '50% 32%', border: `2px solid ${C.card}` }} />
          </span>
          <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
            <p className="text-[18px] font-semibold leading-tight text-white sm:text-[19px]">Thanzeel Ashruf</p>
            <p className="text-[12.5px] leading-snug text-white/55">Founder & CEO, PROXe<br />Founder, BCON Club</p>
          </div>
        </div>
        <div className="flex flex-1 flex-col justify-center pt-5">
          <Headline>Built by a marketer who lost leads too.</Headline>
          <Stagger on={on} className="mt-4 space-y-2" step={110}>
            {[
              "Seven years in marketing across retail, services, hospitality, real estate and healthcare",
              "Runs BCON Club, a growth agency teaching businesses to build with AI",
              "We had this exact problem, in our own businesses and our clients'. We are on a mission to solve it.",
            ].map((t) => (
              <p key={t} className="flex gap-2.5 text-[13.5px] leading-snug text-white/75">
                <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: C.violet }} />{t}
              </p>
            ))}
          </Stagger>
        </div>
        <a href={LINKEDIN} target="_blank" rel="noreferrer"
          className="mt-4 flex items-center justify-between rounded-2xl bg-[#0a66c2] px-4 py-3 text-[14px] font-medium text-white">
          <span className="flex items-center gap-2"><svg viewBox={B.linkedinViewBox} width="16" height="16" aria-hidden><path d={B.linkedin} fill="#fff" /></svg> linkedin.com/in/thanzeelashruf</span>
          <ArrowRight size={16} />
        </a>
      </>
    ),
  },
  {
    key: "talk", hero: true, label: "Talk to PROXe",
    render: ({ setOrb, extras, openExtra }) => (
      <div className="flex h-full flex-col">
        <p className="text-[13px] font-medium text-white/70">That&apos;s PROXe.</p>
        <h2 className="mt-1 text-[30px] font-semibold leading-[1.05] tracking-[-0.025em] text-white">Now talk to PROXe.</h2>
        <div className="min-h-0 flex-1"><TalkToProxe onActive={setOrb} /></div>
      </div>
    ),
  },
  {
    key: "edges", label: "Edge cases",
    render: ({ on, openCard }) => (
      <>
        <Headline>Edge cases, built on PROXe.</Headline>
        <p className={`mt-2 text-[14px] leading-relaxed text-white/65 ${on ? "pitch-in" : "opacity-0"}`} style={{ animationDelay: "150ms" }}>Same platform, a different problem for each brand. Tap one.</p>
        <div className="flex flex-1 flex-col justify-center pt-4">
          <Stagger on={on} className="grid grid-cols-1 gap-2" step={160}>
            {BUILT.map((r) => {
              const b = BRANDS[r.brand];
              return (
                <button key={r.brand} type="button" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); openCard(`built-${r.brand}`); }}
                  className="group relative flex w-full items-center gap-3 overflow-hidden rounded-2xl p-2.5 pr-3 text-left transition-transform active:scale-[0.98]"
                  style={{ background: `linear-gradient(90deg, color-mix(in srgb, ${b.color} 16%, transparent), rgba(255,255,255,0.04))`, boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${b.color} 28%, transparent)` }}>
                  <BrandIcon brand={r.brand} size={38} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13.5px] font-semibold leading-tight text-white">{b.name}</span>
                    <span className="block truncate text-[11.5px] leading-snug text-white/60">{r.title}</span>
                  </span>
                  <ArrowRight size={16} className="shrink-0 transition-transform group-hover:translate-x-0.5" style={{ color: b.color }} />
                </button>
              );
            })}
          </Stagger>
        </div>
      </>
    ),
  },
  {
    key: "watch", hero: true, label: "Watch how it works",
    render: () => (
      <div className="flex h-full flex-col">
        <p className="text-[13px] font-medium text-white/70">That is PROXe.</p>
        <h2 className="mt-1 text-balance text-[32px] font-semibold leading-[1.05] tracking-[-0.025em] text-white">Now see it working, start to finish.</h2>
        <p className="mt-3 text-[15px] leading-relaxed text-white/75">Short videos of the real PROXe dashboard: where leads land, who to call first, every conversation, and who is coming in this week.</p>
        <div className="flex-1" />
        <a href="/dashboard-tour" onPointerDown={(e) => e.stopPropagation()} onClick={() => track("button_click", { label: "watch_how_it_works", location: "explainer_end" })}
          className="flex items-center justify-between rounded-2xl bg-white px-5 py-4 text-left text-[#3b1a8a] transition-transform active:scale-[0.98]">
          <span>
            <span className="block text-[16px] font-semibold">Watch how it works</span>
            <span className="text-[12px] text-[#3b1a8a]/70">The dashboard tour · a few minutes</span>
          </span>
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#7c3aed] text-white"><Play size={18} className="translate-x-[1px]" /></span>
        </a>
      </div>
    ),
  },
];

function Step({ icon, tint, title, sub, dim = false }: { icon: React.ReactNode; tint: string; title: string; sub: string; dim?: boolean }) {
  return (
    <div className={`flex items-center gap-3 ${dim ? "opacity-60" : ""}`}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: tint }}>{icon}</span>
      <span>
        <span className="block text-[14px] font-medium text-white">{title}</span>
        <span className="text-[12px] text-white/50">{sub}</span>
      </span>
    </div>
  );
}

/** The line between two steps; a leak shows as a broken red dash. */
function Joint({ on, delay, leak = false }: { on: boolean; delay: number; leak?: boolean }) {
  return (
    <div className="ml-[17px] h-5 w-[2px] overflow-hidden">
      <div className="h-full w-full origin-top"
        style={{
          background: leak ? `repeating-linear-gradient(${C.leak} 0 3px, transparent 3px 6px)` : "rgba(255,255,255,0.25)",
          transform: on ? "scaleY(1)" : "scaleY(0)", transition: `transform 400ms ${EASE} ${D(delay)}`,
        }} />
    </div>
  );
}

/** PROXe in the middle, every channel around it. */
/** Ten tools in a pile; after a beat they fold into one PROXe. */
function ToolPile({ on }: { on: boolean }) {
  const [merged, setMerged] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!on) { setMerged(false); return; }
    const stretch = Number(getComputedStyle(root.current ?? document.body).getPropertyValue("--pitch-s")) || 1;
    const t = setTimeout(() => setMerged(true), 2600 * stretch);
    return () => clearTimeout(t);
  }, [on]);
  // [name, x%, y%, rotation]
  const tools: [string, number, number, number][] = [
    ["Zoho CRM", 8, 6, -8], ["Interakt", 56, 2, 6], ["Wati", 30, 22, -4], ["AiSensy", 66, 26, 9],
    ["Intercom", 4, 40, 5], ["tawk.to", 44, 44, -7], ["HubSpot", 70, 52, 4], ["Freshdesk", 14, 66, -5],
    ["Google Sheets", 46, 72, 7], ["Calendly", 6, 86, 3],
  ];
  return (
    <div ref={root} className="relative h-[230px] w-full">
      {tools.map(([name, x, y, r], i) => (
        <span key={name}
          className="absolute whitespace-nowrap rounded-xl border border-white/10 bg-white/[0.07] px-3 py-1.5 text-[12.5px] text-white/75"
          style={{
            left: merged ? "50%" : `${x}%`, top: merged ? "50%" : `${y}%`,
            transform: merged ? "translate(-50%,-50%) scale(0.4)" : `rotate(${r}deg)`,
            opacity: on ? (merged ? 0 : 1) : 0,
            transition: `left 700ms ${EASE} ${D(i * 30)}, top 700ms ${EASE} ${D(i * 30)}, transform 700ms ${EASE} ${D(i * 30)}, opacity ${merged ? 500 : 400}ms ease ${merged ? `${250 + i * 30}ms` : D(80 + i * 90)}`,
          }}>
          {name}
        </span>
      ))}
      <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2"
        style={{ opacity: merged ? 1 : 0, transform: `translate(-50%,-50%) scale(${merged ? 1 : 0.7})`, transition: `opacity 500ms ease 650ms, transform 600ms ${EASE} 650ms` }}>
        <span className="pitch-pulse flex items-center rounded-2xl px-6 py-4" style={{ background: GRAINIENT }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/proxe/brand/proxe-logo-white.webp" alt="PROXe" className="h-6 w-auto" />
        </span>
      </div>
    </div>
  );
}

function Hub({ on }: { on: boolean }) {
  const items: { node: React.ReactNode; label: string }[] = [
    { node: <Brand d={B.whatsapp} color="#25D366" size={20} />, label: "WhatsApp" },
    { node: <Brand d={B.instagram} color="#E4405F" size={19} />, label: "Instagram" },
    { node: <Brand d={B.messenger} color="#0099FF" size={19} />, label: "Messenger" },
    { node: <Phone size={18} className="text-white" />, label: "Voice" },
    { node: <Globe size={18} className="text-white" />, label: "Web chat" },
  ];
  const R = 92;
  return (
    <div className="relative h-[232px] w-[232px]">
      <svg viewBox="0 0 232 232" className="absolute inset-0" aria-hidden>
        <circle cx="116" cy="116" r={R} fill="none" stroke="rgba(167,139,250,0.25)" strokeDasharray="3 5"
          style={{ transformOrigin: "116px 116px", animation: on ? "pitch-spin 24s linear infinite" : "none" }} />
      </svg>
      <div className={`absolute left-1/2 top-1/2 flex h-[76px] w-[76px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full ${on ? "pitch-pulse" : ""}`}
        style={{ background: GRAINIENT }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/proxe/brand/proxe-logo-white.webp" alt="PROXe" className="w-[52px]" />
      </div>
      {items.map((it, i) => {
        const a = (i / items.length) * Math.PI * 2 - Math.PI / 2;
        return (
          <div key={it.label} className="absolute flex flex-col items-center gap-1"
            style={{
              left: 116 + Math.cos(a) * R, top: 116 + Math.sin(a) * R,
              transform: `translate(-50%, -50%) scale(${on ? 1 : 0.4})`, opacity: on ? 1 : 0,
              transition: `transform 600ms ${EASE} ${D(200 + i * 110)}, opacity 400ms ${EASE} ${D(200 + i * 110)}`,
            }}>
            <span className="flex h-11 w-11 items-center justify-center rounded-full" style={{ background: "#211a3f", boxShadow: `0 0 0 1px ${C.line}` }}>{it.node}</span>
            <span className="text-[10px] text-white/55">{it.label}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Shrinks a card's content to fit on short screens instead of clipping it. */
function Fit({ children, deps }: { children: React.ReactNode; deps: unknown[] }) {
  const outer = useRef<HTMLDivElement | null>(null);
  const inner = useRef<HTMLDivElement | null>(null);
  const [z, setZ] = useState(1);
  useLayoutEffect(() => {
    const o = outer.current, i = inner.current;
    if (!o || !i) return;
    const fit = () => {
      // Measure at natural size, then scale and give back the full height so
      // the card's own spacing (flex-1, h-full) still works.
      i.style.zoom = "1";
      i.style.height = "auto";
      const need = i.scrollHeight, have = o.clientHeight;
      // Width too: big system text or a narrow phone must not push content past the card.
      const needW = i.scrollWidth, haveW = o.clientWidth;
      const byH = need > have + 1 ? have / need : 1;
      const byW = needW > haveW + 1 ? haveW / needW : 1;
      const next = Math.max(0.72, Math.min(byH, byW));
      i.style.zoom = String(next);
      i.style.height = `${have / next}px`;
      setZ(next);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(o);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return (
    <div ref={outer} className="relative min-h-0 flex-1 overflow-hidden">
      <div ref={inner} className="flex flex-col" data-zoom={z}>{children}</div>
    </div>
  );
}

// ── the deck ──

/**
 * page:  goproxe.com/pitch, full screen, the whole deck including the round.
 * embed: a homepage section; starts moving when scrolled into view, stays
 *        quiet until someone turns narration on, and shows only `only` cards.
 */
export function PitchDeck({ variant = "page", only, extras = [], onExpand, onClose, autoStart, startAt = 0 }: {
  /** page: /pitch. explainer: /what-is-proxe, same full screen, own analytics label. */
  variant?: "page" | "embed" | "explainer"; only?: string[];
  /** On-demand groups, played from the bubbles on the last card and not in the main run. */
  extras?: ExtraGroup[];
  /** Embed only: a tap anywhere on the deck (or narration, language, "Play the pitch") opens the full-screen deck at that card. */
  onExpand?: (at: number) => void;
  /** Page only: X and Escape close an overlay deck instead of going home. */
  onClose?: () => void;
  /** Start at once, narrated (opened by a tap, so sound is allowed). */
  autoStart?: boolean;
  /** Card to open on, e.g. the one tapped in the homepage embed. */
  startAt?: number;
}) {
  const embed = variant === "embed";
  // The main run, in the page's own order; on-demand cards follow it.
  const pick = (k: string) => SLIDES.find((x) => x.key === k);
  const core = only ? only.map(pick).filter((x): x is Slide => !!x) : SLIDES;
  const extraCards = extras.flatMap((g) => g.cards.map((k) => ({ group: g.key, slide: pick(k) }))).filter((x): x is { group: string; slide: Slide } => !!x.slide);
  const slides = [...core, ...extraCards.map((x) => x.slide)];
  const coreN = core.length;
  const groupAt = (i: number) => (i >= coreN ? extraCards[i - coreN]?.group ?? null : null);
  const talkIdx = Math.max(0, core.findIndex((x) => x.key === "talk") >= 0 ? core.findIndex((x) => x.key === "talk") : coreN - 1);
  const hubIdx = core.findIndex((x) => x.key === "edges");
  const home = hubIdx >= 0 ? hubIdx : talkIdx;
  // After a card: the next core card; an edge case goes back to the hub.
  const nextAfter = (i: number) => (i < coreN ? (i === talkIdx || i === hubIdx ? i : Math.min(coreN - 1, i + 1)) : home);
  // A swipe or arrow: inside a group it moves within the group, and off either end back to the hub.
  const stepFrom = (i: number, d: number) => {
    const g = groupAt(i);
    if (!g) return Math.max(0, Math.min(coreN - 1, i + d));
    return groupAt(i + d) === g ? i + d : home;
  };
  const { startDeploy } = useDeployModal();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(!embed);
  const [index, setIndex] = useState(() => Math.max(0, Math.min(slides.length - 1, startAt)));
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [card, setCard] = useState({ w: 380, step: 300, narrow: false });
  const [reduced, setReduced] = useState(false);
  const [live, setLive] = useState<Live | null>(null);
  const [nums, setNums] = useState<Nums | null>(null);
  const [held, setHeld] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [orb, setOrb] = useState(false);
  // Nothing moves or speaks until the viewer starts the pitch (or moves on).
  const [started, setStarted] = useState(!!autoStart);
  // Narration: a short spoken explainer per card. On unless muted; sound
  // starts on the first tap or key, since browsers block it before that.
  const [narrate, setNarrate] = useState(!embed);
  const [unlocked, setUnlocked] = useState(!!autoStart);
  const [lang, setLang] = useState("en");
  const audio = useRef<HTMLAudioElement | null>(null);
  const clipMs = useRef(0);
  const start = useRef<{ x: number; y: number; t: number; locked: "x" | "y" | null } | null>(null);
  const moved = useRef(false);
  const wheelLock = useRef(0);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const barRef = useRef<HTMLDivElement | null>(null);
  const secRef = useRef<HTMLSpanElement | null>(null);
  const n = slides.length;

  const go = useCallback((i: number) => {
    setIndex(Math.max(0, Math.min(n - 1, i)));
    setHeld(false);
    setStarted(true);
  }, [n]);

  useLayoutEffect(() => {
    const fit = () => {
      const vw = rootRef.current?.clientWidth || window.innerWidth || 375;
      const narrow = vw < 640;
      const w = Math.min(vw * (narrow ? 0.86 : 0.9), 460);
      setCard({ w, step: narrow ? w * 0.9 : w * 0.66, narrow });
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  useEffect(() => {
    if (embed) return;
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); go(stepFrom(index, 1)); }
      if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); go(stepFrom(index, -1)); }
      if (e.key === " ") { e.preventDefault(); setUserPaused((p) => !p); }
      if (e.key === "Escape" && onClose) { e.preventDefault(); onClose(); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [go, index, embed, onClose]);

  useEffect(() => {
    // "By the numbers" and the edge cards: live from every brand's PROXe.
    if (!slides.some((s) => s.key === "numbers" || s.key.startsWith("built-"))) return;
    fetch("/api/pitch-numbers").then((r) => (r.ok ? r.json() : null)).then((j) => j?.ok && setNums(j)).catch(() => {});
  }, []);

  useEffect(() => {
    // Only the plan and round cards need live numbers.
    if (!slides.some((s) => s.key === "traction" || s.key === "round")) return;
    fetch("https://arc.bconclub.com/api/public/pitch").then((r) => (r.ok ? r.json() : null)).then((j) => j && setLive(j)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!embed || !rootRef.current) return;
    const io = new IntersectionObserver(([e]) => {
      const vis = !!e && e.intersectionRatio >= 0.5;
      setInView(vis);
      // With onExpand the embed waits on its welcome card; the full deck does the playing.
      if (vis && !onExpand) setStarted(true);
      if (!vis) audio.current?.pause();
    }, { threshold: [0, 0.5, 1] });
    io.observe(rootRef.current);
    return () => io.disconnect();
  }, [embed]);

  // ── analytics: who opens it, how far they get, how long they stay ──
  const seen = useRef({ t0: 0, max: 0, sent: false, cards: new Set<string>(), extras: new Set<string>(), completed: false, voiced: false, lang: "en" });
  // Depth per visit, for links we send (?for=<name>): see app/api/pitch-view.
  // The homepage deck is on every visit: only log it once someone starts it.
  const snapshot = (final = false) => (embed && !started && seen.current.cards.size === 0) ? undefined : sendPitchSnapshot({
    seconds: Math.round((Date.now() - seen.current.t0) / 1000),
    maxCard: Math.min(seen.current.max, coreN - 1) + 1,
    totalCards: coreN,
    cardsSeen: Array.from(seen.current.cards),
    extrasOpened: Array.from(seen.current.extras),
    completed: seen.current.completed,
    narration: seen.current.voiced,
    lang: seen.current.lang,
  }, final);
  useEffect(() => {
    seen.current.t0 = Date.now();
    track("pitch_view", { variant });
    snapshot();
    const exit = () => {
      if (document.visibilityState !== "hidden") return;
      snapshot(true);
      if (seen.current.sent) return;
      seen.current.sent = true;
      track("pitch_exit", { variant, seconds: Math.round((Date.now() - seen.current.t0) / 1000), max_card: seen.current.max + 1, cards: n });
    };
    document.addEventListener("visibilitychange", exit);
    window.addEventListener("pagehide", exit);
    return () => { document.removeEventListener("visibilitychange", exit); window.removeEventListener("pagehide", exit); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!started) return;
    if (index < coreN && index > seen.current.max) seen.current.max = index;
    const key = slides[index]!.key;
    if (index < coreN) seen.current.cards.add(key); else seen.current.extras.add(key);
    if (index === talkIdx) seen.current.completed = true;
    seen.current.voiced = seen.current.voiced || (narrate && unlocked);
    seen.current.lang = lang;
    track("pitch_card", { variant, card: key, index: index + 1 });
    if (index === talkIdx) track("pitch_complete", { variant, seconds: Math.round((Date.now() - seen.current.t0) / 1000) });
    snapshot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, started]);

  // Reading time when the voice is off: ~240 words a minute, plus a beat for the picture.
  const readMs = useCallback((i: number) => {
    const words = (cardRefs.current[i]?.textContent ?? "").trim().split(/\s+/).length;
    return Math.min(20, Math.max(6, Math.round(words / 4) + 3)) * 1000;
  }, []);

  // Each card's animations stretch to its clip, so lines land as they are said.
  const baseMs = useRef<number[]>([]);
  const [totalSec, setTotalSec] = useState(0);
  useEffect(() => {
    const voiced = narrate && unlocked;
    cardRefs.current.forEach((el, i) => {
      if (!el) { baseMs.current[i] = undefined as unknown as number; return; }
      if (baseMs.current[i] === undefined) {
        el.style.removeProperty("--pitch-s");
        let max = 0;
        el.querySelectorAll<HTMLElement>("*").forEach((n) => {
          const cs = getComputedStyle(n);
          for (const v of `${cs.animationDelay},${cs.transitionDelay}`.split(",")) max = Math.max(max, (parseFloat(v) || 0) * 1000);
        });
        baseMs.current[i] = max;
      }
      const clip = voiced ? (clipSec(lang, slides[i]!.key) * 1000) / RATE : 0;
      const base = baseMs.current[i]!;
      const stretch = clip && base > 300 ? Math.min(3.5, Math.max(1, (clip * 0.65) / base)) : 1;
      el.style.setProperty("--pitch-s", stretch.toFixed(2));
    });
    let total = 0;
    slides.slice(0, coreN).forEach((s, i) => {
      const clip = voiced ? clipSec(lang, s.key) / RATE : 0;
      total += clip ? clip + 0.35 : readMs(i) / 1000;
    });
    setTotalSec(Math.round(total));
    // index too: only cards near the current one are mounted, so each newly
    // mounted card is measured (once) and stretched as it comes into range.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [narrate, unlocked, lang, n, index]);

  // ── reading timer: each card gets the time it takes to read, then moves on ──
  const paused = !started || !inView || held || userPaused || orb || dragging || index === talkIdx || index === hubIdx;
  // The loop reads `paused` through a ref so pausing keeps the elapsed time.
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  useEffect(() => {
    const read = readMs(index);
    // With the voice on, the card lasts exactly as long as its clip, then moves on.
    const sec = narrate && unlocked ? clipSec(lang, slides[index]!.key) : 0;
    clipMs.current = sec ? (sec * 1000) / RATE : 0;
    let elapsed = 0;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      const stop = pausedRef.current;
      if (!stop && !document.hidden) elapsed += dt;
      // While the voice is on, the card waits for its clip to finish.
      const total = clipMs.current ? clipMs.current + 350 : read;
      const left = Math.max(0, total - elapsed);
      if (barRef.current) barRef.current.style.transform = `scaleX(${Math.min(1, elapsed / total)})`;
      if (secRef.current) secRef.current.textContent = stop ? "Paused" : `${Math.ceil(left / 1000)}s`;
      if (elapsed >= total) { go(nextAfter(index)); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // Restart only when the card changes; pausing must not reset the clock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, live === null, narrate, unlocked, lang]);

  // Play the current card's clip; stop the last one.
  useEffect(() => {
    const a = audio.current ?? (audio.current = new Audio());
    a.pause();
    if (!narrate || !unlocked) return;
    a.src = clipUrl(lang, slides[index]!.key);
    a.playbackRate = RATE;
    a.onloadedmetadata = () => { a.playbackRate = RATE; };
    a.play().catch(() => {});
    // Warm the next clip so it starts without a gap.
    const next = slides[index + 1];
    if (next) { const pre = new Audio(); pre.preload = "auto"; pre.src = clipUrl(lang, next.key); }
  }, [index, narrate, unlocked, lang]);
  // Pausing the deck, or talking to PROXe, silences the narrator.
  useEffect(() => {
    const a = audio.current;
    if (!a || !a.src) return;
    if (userPaused || orb) a.pause();
    else if (narrate && unlocked && !a.ended) a.play().catch(() => {});
  }, [userPaused, orb, narrate, unlocked]);
  useEffect(() => {
    // Opened by a tap means they asked to hear it, so a stored "off" does not apply.
    if (!embed && !autoStart) { try { if (localStorage.getItem("pitch-narrate") === "off") setNarrate(false); } catch { /* storage blocked */ } }
    try { const l = localStorage.getItem("pitch-lang"); if (l && LANGS.some(([c]) => c === l)) setLang(l); } catch { /* storage blocked */ }
    const unlock = () => setUnlocked(true);
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => { window.removeEventListener("pointerdown", unlock); window.removeEventListener("keydown", unlock); audio.current?.pause(); };
  }, []);
  function pickLang(l: string) {
    if (onExpand) {
      try { localStorage.setItem("pitch-lang", l); } catch { /* storage blocked */ }
      track("button_click", { label: `pitch_lang_${l}`, location: variant });
      onExpand(index);
      return;
    }
    setLang(l);
    setNarrate(true);
    setUnlocked(true);
    // Picking a language is the start button too.
    setStarted(true);
    try { localStorage.setItem("pitch-lang", l); } catch { /* storage blocked */ }
    track("button_click", { label: `pitch_lang_${l}`, location: variant });
  }
  function toggleNarration() {
    if (onExpand) { track("button_click", { label: "pitch_expand", location: variant }); onExpand(index); return; }
    const on = !narrate;
    setNarrate(on);
    setUnlocked(true);
    if (!on) { audio.current?.pause(); clipMs.current = 0; }
    if (!embed) { try { localStorage.setItem("pitch-narrate", on ? "on" : "off"); } catch { /* storage blocked */ } }
    track("button_click", { label: on ? "pitch_narration_on" : "pitch_narration_off", location: variant });
  }

  function onPointerDown(e: React.PointerEvent) {
    start.current = { x: e.clientX, y: e.clientY, t: performance.now(), locked: null };
    moved.current = false;
  }
  function onPointerMove(e: React.PointerEvent) {
    const s = start.current;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (!s.locked && Math.abs(dx) + Math.abs(dy) > 6) {
      s.locked = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (s.locked === "x") {
        // Homepage deck: a swipe is a request to watch it. Open full screen,
        // narrated, at the card they were swiping to.
        if (onExpand) {
          start.current = null;
          moved.current = true;
          track("button_click", { label: "pitch_expand_swipe", location: variant });
          onExpand(dx < 0 ? Math.min(n - 1, index + 1) : Math.max(0, index - 1));
          return;
        }
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); setDragging(true); moved.current = true;
      }
    }
    if (s.locked === "x") {
      const edge = (index === 0 && dx > 0) || (index === n - 1 && dx < 0);
      setDrag(edge ? dx * 0.3 : dx);
    }
  }
  function onPointerUp(e: React.PointerEvent) {
    const s = start.current;
    start.current = null;
    if (!s || s.locked !== "x") { setDragging(false); setDrag(0); return; }
    const dx = e.clientX - s.x;
    const v = dx / Math.max(1, performance.now() - s.t);
    let move = -Math.round(dx / card.step);
    if (move === 0 && Math.abs(v) > 0.35) move = v < 0 ? 1 : -1;
    setDragging(false);
    setDrag(0);
    go(move === 0 ? index : groupAt(index) ? stepFrom(index, Math.sign(move)) : stepFrom(index, move));
  }
  function onWheel(e: React.WheelEvent) {
    // Homepage deck: vertical scroll belongs to the page; a sideways swipe opens it full screen.
    if (onExpand) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 12) return;
      track("button_click", { label: "pitch_expand_swipe", location: variant });
      onExpand(e.deltaX > 0 ? Math.min(n - 1, index + 1) : Math.max(0, index - 1));
      return;
    }
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    const now = performance.now();
    if (Math.abs(d) < 12 || now - wheelLock.current < 420) return;
    wheelLock.current = now;
    go(stepFrom(index, d > 0 ? 1 : -1));
  }

  // Embed with onExpand: a tap anywhere on the deck opens it full screen, narrated,
  // from the card that was tapped. Its own controls (sound, language, arrows) keep their jobs.
  function onEmbedClick(e: React.MouseEvent) {
    if (!onExpand || moved.current) return;
    const t = e.target as HTMLElement;
    if (t.closest("button, a, input, select, [role=option], [role=listbox]")) return;
    const art = t.closest("[data-card]") as HTMLElement | null;
    const at = art ? Number(art.dataset.card) : index;
    track("button_click", { label: "pitch_expand_tap", location: variant });
    onExpand(at);
  }

  const pos = index - (card.step > 0 ? drag / card.step : 0);
  const maxRot = card.narrow ? 28 : 38;

  return (
    <div className="pitch-root" style={embed ? undefined : { display: "contents" }}>
    <div ref={rootRef}
      onClick={onExpand ? onEmbedClick : undefined}
      // Homepage: no box around it, the cards sit open on the page (Z, 5 Oct 2026).
      className={embed ? "relative flex h-[660px] w-full select-none flex-col overflow-x-clip text-white sm:h-[720px]" : "fixed inset-0 z-[60] flex select-none flex-col overflow-hidden text-white"}
      style={embed ? undefined : { background: C.page }}>
      <style>{`
        @keyframes pitch-in { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
        .pitch-in { animation: pitch-in 650ms ${EASE} both; }
        @keyframes pitch-spin { to { transform: rotate(360deg); } }
        @keyframes pitch-rainbow { to { --pitch-ang: 360deg; } }
        @property --pitch-ang { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
        .pitch-rainbow { border: 2px solid transparent; background: linear-gradient(135deg, #7c3aed, #4c1d95) padding-box, conic-gradient(from var(--pitch-ang), #f87171, #fbbf24, #4ade80, #38bdf8, #a78bfa, #f472b6, #f87171) border-box; animation: pitch-rainbow 5s linear infinite; }
        @media (prefers-reduced-motion: reduce) { .pitch-rainbow { animation: none; } }
        @media (max-width: 359px) { .pitch-langword { display: none; } .pitch-counter { visibility: hidden; } }
        @keyframes pitch-pulse { 0%,100% { box-shadow: 0 0 0 0 rgba(124,58,237,0.45); } 50% { box-shadow: 0 0 0 14px rgba(124,58,237,0); } }
        .pitch-pulse { animation: pitch-pulse 2.6s ease-in-out infinite; }
        @keyframes pitch-drift { from { transform: translate3d(-2%, -1%, 0) scale(1); } to { transform: translate3d(2%, 1.5%, 0) scale(1.06); } }
        .pitch-glow { animation: pitch-drift 18s ease-in-out infinite alternate; }
        @media (prefers-reduced-motion: reduce) { .pitch-in, .pitch-pulse, .pitch-glow { animation: none !important; opacity: 1 !important; } }
      `}</style>
      {/* Violet glow behind the deck, drifting slowly (full screen only) */}
      <div className={`pitch-glow pointer-events-none absolute inset-0 ${embed ? "hidden" : ""}`} aria-hidden>
        <div className="absolute left-1/2 top-1/2 h-[70vmin] w-[70vmin] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ background: "radial-gradient(circle, rgba(124,58,237,0.42) 0%, rgba(124,58,237,0) 65%)" }} />
        <div className="absolute -left-[15vmin] -top-[20vmin] h-[60vmin] w-[60vmin] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(76,29,149,0.55) 0%, rgba(76,29,149,0) 65%)" }} />
        <div className="absolute -bottom-[25vmin] -right-[10vmin] h-[65vmin] w-[65vmin] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(167,139,250,0.22) 0%, rgba(167,139,250,0) 65%)" }} />
      </div>
      {/* The site's grain, very faint */}
      {!embed && <div className="pointer-events-none absolute inset-0 opacity-[0.06]" style={{ backgroundImage: GRAIN }} />}

      <header className="relative z-10 flex items-center justify-between px-5 pt-[max(16px,env(safe-area-inset-top))] sm:px-8">
        {embed ? <span /> : (
          // eslint-disable-next-line @next/next/no-img-element
          <a href="/" aria-label="PROXe home"><img src="/proxe/brand/proxe-logo-white.webp" alt="PROXe" className="h-5 w-auto opacity-90" /></a>
        )}
        <div className="flex items-center gap-2">
          <LangMenu lang={lang} onPick={pickLang} highlight={!started} />
          <button onClick={toggleNarration} aria-pressed={narrate} aria-label={narrate ? "Turn narration off" : "Turn narration on"}
            className="flex h-10 items-center gap-2 rounded-full bg-white/[0.07] px-3.5 text-[12.5px] text-white/80 backdrop-blur-md transition-colors hover:text-white">
            {narrate ? <Volume2 size={16} /> : <VolumeX size={16} />}
            <span className="hidden sm:inline">{narrate ? (unlocked ? "Narration on" : "Tap to listen") : embed ? "Listen" : "Narration off"}</span>
          </button>
          {!embed && (
            onClose ? (
              <button type="button" onClick={onClose} aria-label="Close the pitch" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.07] text-white/70 backdrop-blur-md transition-colors hover:text-white">
                <X size={17} />
              </button>
            ) : (
              <a href="/" aria-label="Close the pitch" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.07] text-white/70 backdrop-blur-md transition-colors hover:text-white">
                <X size={17} />
              </a>
            )
          )}
        </div>
      </header>

      <div
        className="relative flex-1 touch-pan-y"
        style={{ perspective: "1400px" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onWheel={onWheel}
        role="region"
        aria-roledescription="carousel"
        aria-label="PROXe pitch"
      >
        {slides.map((s, i) => {
          const d = i - pos;
          const a = Math.abs(d);
          if (a > 3.2) return null;
          const sign = Math.sign(d);
          const x = sign * (a <= 1 ? a * card.step : card.step + (a - 1) * card.step * 0.42);
          const rot = reduced ? 0 : -sign * Math.min(a, 1) * maxRot;
          const z = reduced ? 0 : -Math.min(a, 3) * 150;
          const scale = 1 - Math.min(a, 3) * (reduced ? 0.06 : 0.03);
          const current = i === index;
          return (
            <article
              key={s.key}
              ref={(el) => { cardRefs.current[i] = el; }}
              aria-hidden={!current}
              aria-label={`${i + 1} of ${n}: ${s.key === "cover" && variant !== "page" ? "What is PROXe?" : s.label}`}
              data-card={i}
              onClick={() => { if (!onExpand && !current && !moved.current) go(i); }}
              onPointerDown={() => { if (current) setHeld(true); }}
              className="absolute left-1/2 top-1/2 flex flex-col overflow-hidden rounded-[28px] px-6 pb-6 pt-5 sm:px-7 sm:pb-7"
              style={{
                width: card.w,
                // Wider than tall-and-thin: capped by the screen, 560px, and 1.45x the width.
                height: `min(${embed ? "510px" : "calc(100dvh - 160px)"}, 560px, ${Math.round(card.w * 1.45)}px)`,
                marginLeft: -card.w / 2,
                transform: `translate3d(${x}px, -50%, ${z}px) rotateY(${rot}deg) scale(${scale})`,
                transition: dragging ? "none" : `transform 620ms ${EASE}`,
                zIndex: 100 - Math.round(a * 10),
                background: s.hero ? GRAINIENT : "linear-gradient(160deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.02) 38%, rgba(255,255,255,0) 60%), rgba(22,17,43,0.72)",
                backdropFilter: !s.hero && a < 0.5 ? "blur(22px) saturate(150%)" : undefined,
                WebkitBackdropFilter: !s.hero && a < 0.5 ? "blur(22px) saturate(150%)" : undefined,
                boxShadow: `inset 0 1px 0 rgba(255,255,255,${s.hero ? 0.25 : 0.14}), 0 0 0 1px ${s.hero ? "rgba(255,255,255,0.18)" : C.line}, 0 30px 70px -24px rgba(0,0,0,0.75)`,
                willChange: "transform",
                cursor: onExpand || !current ? "pointer" : "grab",
              }}
            >
              {s.hero && <div className="pointer-events-none absolute inset-0 opacity-[0.18] mix-blend-overlay" style={{ backgroundImage: GRAIN }} />}

              {/* Label and reading timer */}
              <div className="relative mb-4 flex items-center justify-between gap-3">
                <p className="text-[12px] font-medium" style={{ color: s.hero ? "rgba(255,255,255,0.75)" : C.violet }}>{s.key === "cover" && variant !== "page" ? "What is PROXe?" : s.label}</p>
                {current && started && i < n - 1 && (
                  <button onClick={(e) => { e.stopPropagation(); setUserPaused((p) => !p); }}
                    className="flex items-center gap-1.5 rounded-full bg-white/[0.08] px-2.5 py-1 text-[11px] tabular-nums text-white/70"
                    aria-label={paused ? "Resume auto-advance" : "Pause auto-advance"}>
                    {paused ? <Play size={10} /> : <Pause size={10} />}
                    <span ref={secRef}>…</span>
                  </button>
                )}
              </div>
              {current && i < n - 1 && (
                <div className="absolute inset-x-0 top-0 h-[3px] bg-white/[0.06]">
                  <div ref={barRef} className="h-full origin-left" style={{ background: s.hero ? "#fff" : C.violet, transform: "scaleX(0)" }} />
                </div>
              )}

              <Fit deps={[card.w, live === null, current]}>{s.render({ on: current, live, nums, setOrb, started, extras, openCard: (k) => { const at = slides.findIndex((x) => x.key === k); if (at < 0) return; track("button_click", { label: `pitch_open_${k}`, location: variant }); if (onExpand) onExpand(at); else go(at); }, openExtra: (k) => { const at = coreN + extraCards.findIndex((x) => x.group === k); track("button_click", { label: `pitch_extra_${k}`, location: variant }); if (onExpand) onExpand(at); else go(at); }, start: () => { if (onExpand) { track("button_click", { label: "pitch_expand_play", location: variant }); onExpand(i); return; } setStarted(true); setUnlocked(true); setHeld(false); track("pitch_start", { variant }); } })}</Fit>

              {/* Side cards sink back, but stay visible as more to come */}
              <div className="pointer-events-none absolute inset-0 rounded-[28px]"
                style={{ background: C.page, opacity: Math.min(a, 1.6) * 0.38, transition: dragging ? "none" : `opacity 620ms ${EASE}` }} />
            </article>
          );
        })}
      </div>

      <footer className="relative z-10 flex items-center justify-between gap-3 px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-3 sm:gap-4 sm:px-8">
        <button onClick={() => (onExpand ? onExpand(Math.max(0, index - 1)) : go(stepFrom(index, -1)))} disabled={index === 0} aria-label="Previous card"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/[0.07] text-white transition-opacity disabled:opacity-25">
          <ArrowLeft size={18} />
        </button>
        {/* Phones get a counter; the row of dots needs the room Deploy now uses. */}
        <span className={`${embed ? "hidden" : "sm:hidden"} pitch-counter min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-center font-mono text-[12px] text-white/50`}>{groupAt(index) ? extras.find((g) => g.key === groupAt(index))?.label : <>{index + 1} / {coreN}</>}</span>
        <div className={`${embed ? "flex" : "hidden sm:flex"} min-w-0 flex-1 items-center justify-center gap-1.5`}>
          {slides.slice(0, coreN).map((s, i) => (
            <button key={s.key} onClick={() => (onExpand ? onExpand(i) : go(i))} aria-label={`Go to ${s.key === "cover" && variant !== "page" ? "What is PROXe?" : s.label}`}
              className="flex h-11 items-center transition-[width] duration-300" style={{ width: i === index ? 26 : 9 }}>
              <span className="block h-1.5 w-full rounded-full transition-colors duration-300"
                style={{ background: i === index ? C.violet : i < index ? "rgba(167,139,250,0.45)" : "rgba(255,255,255,0.16)" }} />
            </button>
          ))}
          {totalSec > 0 && <span className="ml-2 font-mono text-[11px] text-white/40" title="Total length">{clock(totalSec)}</span>}
        </div>
        {index === talkIdx ? (
          <button onClick={() => { track("button_click", { label: "deploy_proxe", location: `${variant}_end` }); startDeploy(`pitch_${variant}_end`); }}
            className="pitch-rainbow flex h-11 shrink-0 items-center gap-2 rounded-full px-5 text-[13.5px] font-bold text-white">
            Deploy PROXe <ArrowRight size={16} />
          </button>
        ) : (
          <div className="flex shrink-0 items-center gap-2">
          {!embed && (
            <button onClick={() => { track("button_click", { label: "deploy_proxe", location: "pitch_footer" }); startDeploy("pitch_footer"); }}
              className="pitch-rainbow flex h-11 shrink-0 items-center whitespace-nowrap rounded-full px-4 text-[13px] font-bold text-white sm:px-5 sm:text-[13.5px]">
              Deploy PROXe
            </button>
          )}
          <button onClick={() => (onExpand ? onExpand(Math.min(n - 1, index + 1)) : go(nextAfter(index)))} aria-label="Next card"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white"
            style={{ background: C.deep }}>
            <ArrowRight size={18} />
          </button>
          </div>
        )}
      </footer>
    </div>
    </div>
  );
}

// Narration language: a small branded popover under the pill, two columns,
// every language in view at once. Highlighted until the pitch starts, since
// picking a language is how it starts.
function LangMenu({ lang, onPick, highlight }: { lang: string; onPick: (code: string) => void; highlight?: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); } };
    window.addEventListener("pointerdown", away);
    window.addEventListener("keydown", esc, true);
    return () => { window.removeEventListener("pointerdown", away); window.removeEventListener("keydown", esc, true); };
  }, [open]);
  const name = LANGS.find(([c]) => c === lang)?.[1] ?? "English";
  return (
    <div ref={box}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open} aria-label={`Narration language: ${name}`}
        className={`flex h-10 items-center gap-1.5 rounded-full px-3 text-[12.5px] backdrop-blur-md transition-colors ${highlight && !open ? "pitch-pulse text-white" : "text-white/85 hover:text-white"}`}
        style={{ background: highlight ? C.deep : "rgba(255,255,255,0.07)" }}>
        <Globe size={14} className={`shrink-0 ${highlight ? "text-white" : "text-white/60"}`} />
        <span className="hidden sm:inline">{highlight ? "Pick a language" : name}</span>
        <span className="pitch-langword sm:hidden">{highlight ? "Language" : lang.slice(0, 2).toUpperCase()}</span>
      </button>
      {open && (
        // One row of chips hovering just under the header, above the cards
        // (right-aligned on desktop, scrolling sideways with faded edges on
        // phones). Never a dropdown over the card.
        <div role="listbox" aria-label="Narration language" className="pitch-in absolute inset-x-0 top-full z-30 mt-2" style={{ animationDuration: "220ms" }}>
          <div className="flex gap-1.5 overflow-x-auto px-5 py-1 [scrollbar-width:none] sm:justify-end sm:px-8 [&::-webkit-scrollbar]:hidden"
            style={{ maskImage: "linear-gradient(90deg, transparent, #000 20px, #000 calc(100% - 20px), transparent)", WebkitMaskImage: "linear-gradient(90deg, transparent, #000 20px, #000 calc(100% - 20px), transparent)" }}>
            {LANGS.map(([c, n]) => (
              <button key={c} type="button" role="option" aria-selected={c === lang} onClick={() => { onPick(c); setOpen(false); }}
                className="flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[13px] text-white/90 shadow-lg backdrop-blur-xl"
                style={{ background: c === lang ? C.deep : "rgba(22,17,43,0.94)", border: `1px solid ${c === lang ? C.deep : C.line}` }}>
                {c === lang && <Check size={13} />}{n}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
