'use client';

import { useEffect, useRef, useState } from 'react';
import {
  FiGlobe,
  FiInstagram,
  FiMail,
  FiPhone,
  FiArrowRight,
} from 'react-icons/fi';
import { SiWhatsapp, SiMessenger } from 'react-icons/si';
import { detectMarket } from '../lib/market';
import { track } from '../lib/analytics';
import Plans from '../pricing/Plans';

const CHANNELS_HEADER = [
  { Icon: FiGlobe,       label: 'Web',          color: '#a78bfa' },
  { Icon: SiWhatsapp,    label: 'WhatsApp',     color: '#25d366' },
  { Icon: FiInstagram,   label: 'Instagram DM', color: '#c084fc' },
  { Icon: SiMessenger,   label: 'Messenger',    color: '#60a5fa' },
  { Icon: FiMail,        label: 'Email',        color: '#fbbf24' },
  { Icon: FiPhone,       label: 'Voice',        color: '#f472b6' },
];

export default function PricingSection() {
  const ref = useRef<HTMLElement>(null);
  const seenRef = useRef(false);
  const [vis, setVis] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setVis(true);
      // Reaching the pricing block is the clearest buying signal short of a
      // click, and it is what Meta retargeting audiences are built from. Fires
      // once: the observer is disconnected as soon as it triggers.
      if (!seenRef.current) {
        seenRef.current = true;
        track('pricing_view', { market: detectMarket() });
      }
      io.disconnect();
    }, { threshold: 0.06 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={ref} id="pricing" className={`pr-section${vis ? ' pr-in' : ''}`}>
      <div className="proxe-container">
        {/* Header */}
        <div className="pr-header">
          <div className="pr-header-left">
            <div className="pr-label">PLANS &amp; PRICING</div>
            <h2 className="pr-h2">
              {/* Was "Your entire marketing department." — an acquisition
                  claim, which is exactly what the new category line stopped
                  saying 200px higher. PROXe converts leads that already
                  exist; the headline now says that. */}
              Every channel. One memory. <span className="pr-h2-grad">Two plans.</span>
            </h2>
            <p className="pr-sub">
              Pick by how many leads you get in a month. Pay less a month on 3 or 12 months.{' '}
              <a href="/pricing" className="pr-sub-link">Full pricing details <FiArrowRight size={12} /></a>
            </p>
          </div>

          {/* Right: channel icons → curved lines → central orb */}
          <div className="pr-header-vis">
            <div className="pr-channels-row">
              {CHANNELS_HEADER.map((c) => (
                <div key={c.label} className="pr-channel-pip" style={{ color: c.color }}>
                  <span className="pr-channel-pip-ico" style={{ borderColor: `${c.color}55`, background: `${c.color}1a` }}>
                    <c.Icon size={16} />
                  </span>
                  <span className="pr-channel-pip-lbl">{c.label}</span>
                </div>
              ))}
            </div>

            <svg className="pr-channels-lines" viewBox="0 0 600 130" preserveAspectRatio="none" aria-hidden="true">
              <defs>
                {CHANNELS_HEADER.map((c, i) => (
                  <linearGradient key={c.label} id={`prLine-${i}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={c.color} stopOpacity="0.92" />
                    <stop offset="100%" stopColor="#a78bfa" stopOpacity="0.72" />
                  </linearGradient>
                ))}
              </defs>
              {[
                'M 50 8 C 120 28 180 52 300 112',
                'M 150 8 C 190 35 238 58 300 112',
                'M 250 8 C 270 42 286 72 300 112',
                'M 350 8 C 330 42 314 72 300 112',
                'M 450 8 C 410 35 362 58 300 112',
                'M 550 8 C 480 28 420 52 300 112',
              ].map((d, i) => (
                <g key={d} className="pr-channel-wire">
                  <path className="pr-channel-wire-glow" d={d} stroke={`url(#prLine-${i})`} />
                  <path className="pr-channel-wire-line" d={d} stroke={`url(#prLine-${i})`} />
                  <circle className="pr-channel-wire-dot pr-channel-wire-dot--top" cx={[50, 150, 250, 350, 450, 550][i]} cy="8" r="2.4" fill={CHANNELS_HEADER[i].color} />
                </g>
              ))}
              <circle className="pr-channel-wire-dot pr-channel-wire-dot--hub" cx="300" cy="112" r="3.2" fill="#ede9fe" />
            </svg>

            <div className="pr-hex">
              <svg className="pr-hex-frame" viewBox="0 0 80 88" aria-hidden="true">
                <defs>
                  <linearGradient id="prHexGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a78bfa" />
                    <stop offset="100%" stopColor="#7c3aed" />
                  </linearGradient>
                </defs>
                <polygon points="40,3 75,22 75,66 40,85 5,66 5,22"
                  fill="rgba(124,58,237,0.18)" stroke="url(#prHexGrad)" strokeWidth="1.4" />
              </svg>
              <img
                className="pr-hex-brand"
                src="/proxe/brand/proxe-icon-white.webp"
                alt="PROXe"
                width={36}
                height={36}
              />
            </div>

          </div>
        </div>

        {/* The same two plans as /pricing, for every country (Z, 2 Jan 2027). */}
        <div className="pr-plans">
          <Plans location="home_pricing" />
        </div>

      </div>
    </section>
  );
}
