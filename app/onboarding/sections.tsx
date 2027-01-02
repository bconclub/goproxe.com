/**
 * Pieces of the onboarding page that /pricing shows too: the icon sprite, the
 * channel logo wall and the "Built in" grid. Sprites must be on the page once
 * for the other two to draw.
 */

export function Sprites() {
  return (
      <svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" style={{ position: 'absolute', overflow: 'hidden' }}>
        <defs>
          <linearGradient id="instagram-gradient" x1="0" y1="1" x2=".85" y2="0">
            <stop offset="0" stopColor="#ffdc80" />
            <stop offset=".28" stopColor="#f77737" />
            <stop offset=".55" stopColor="#e1306c" />
            <stop offset=".8" stopColor="#c13584" />
            <stop offset="1" stopColor="#5851db" />
          </linearGradient>
        </defs>
        <symbol id="icon-chat" viewBox="0 0 24 24"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H8l-5 2 1.5-5A8.5 8.5 0 1 1 21 11.5Z" /></symbol>
        <symbol id="icon-phone" viewBox="0 0 24 24"><path d="M22 16.9v3a2 2 0 0 1-2.2 2A18 18 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.7 3.1a2 2 0 0 1-.5 2l-1.4 1.4a14 14 0 0 0 5.9 5.9l1.4-1.4a2 2 0 0 1 2-.5l3.1.7a2 2 0 0 1 1.7 2Z" /></symbol>
        <symbol id="icon-mail" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m2 6 10 7L22 6" /></symbol>
        <symbol id="icon-calendar" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 2v6M17 2v6M3 11h18" /></symbol>
        <symbol id="icon-layers" viewBox="0 0 24 24"><path d="m12 2 10 6-10 6L2 8l10-6ZM2 12l10 6 10-6M2 16l10 6 10-6" /></symbol>
        <symbol id="icon-chart" viewBox="0 0 24 24"><path d="M4 20V13M9 20V9M14 20V5M19 20V2" /></symbol>
        <symbol id="icon-mobile" viewBox="0 0 24 24"><rect x="6" y="2" width="12" height="20" rx="2" /><path d="M10 5h4M11 19h2" /></symbol>
        <symbol id="icon-lock" viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="12" rx="2" /><path d="M8 10V6a4 4 0 0 1 8 0v4M12 15v3" /></symbol>
        <symbol id="icon-invoice" viewBox="0 0 24 24"><path d="M5 2h9l5 5v15H5zM14 2v6h5M8 12h8M8 16h8" /></symbol>
        <symbol id="whatsapp-bubble" viewBox="0 0 48 48"><path fill="#25D366" stroke="#fff" strokeWidth="2" d="M24 3a20 20 0 0 0-17.2 30.2L4 44l11-2.9A20 20 0 1 0 24 3Z" /></symbol>
      </svg>
  )
}

/** IndiaMART and Justdial only mean something to a business in India. */
export function Channels({ india = true }: { india?: boolean }) {
  return (
        <section className="section channels" id="channels" aria-labelledby="channels-heading">
          <div className="container">
            <h2 className="section-title" id="channels-heading">Every channel, one inbox</h2>
            <div className="logo-wall" data-n={india ? 10 : 8}>
              <figure className="channel">
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  <use href="#whatsapp-bubble" />
                  <path fill="#fff" d="M17 12c-2 0-4 2-4 5 0 8 10 18 18 18 3 0 6-2 6-5 0-1-1-2-2-2l-6-3c-1 0-2 1-3 3-4-1-8-5-9-9 2-1 3-2 3-3l-2-4c0-1-1-1-1-1Z" />
                </svg>
                <figcaption>WhatsApp</figcaption>
              </figure>
              <figure className="channel">
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  <use href="#whatsapp-bubble" />
                  <path fill="#fff" d="M16 12h10c6 0 9 3 9 7 0 3-2 5-4 6 3 1 5 3 5 6 0 5-4 8-10 8H16V12Zm6 5v6h4c2 0 3-1 3-3s-1-3-3-3h-4Zm0 11v6h5c2 0 3-1 3-3s-1-3-3-3h-5Z" transform="translate(0 -2)" />
                </svg>
                <figcaption>WhatsApp Business</figcaption>
              </figure>
              <figure className="channel">
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  <rect x="5" y="5" width="38" height="38" rx="11" fill="none" stroke="url(#instagram-gradient)" strokeWidth="4" />
                  <circle cx="24" cy="24" r="9" fill="none" stroke="url(#instagram-gradient)" strokeWidth="4" />
                  <circle cx="35" cy="13" r="2.8" fill="#e1306c" />
                </svg>
                <figcaption>Instagram</figcaption>
              </figure>
              <figure className="channel">
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  <circle cx="24" cy="24" r="22" fill="#1877F2" />
                  <path fill="#fff" d="M28 46V28h6l1-7h-7v-4c0-2 1-3 4-3h4V8c-2 0-4-1-6-1-7 0-11 4-11 11v3h-6v7h6v18Z" />
                </svg>
                <figcaption>Facebook</figcaption>
              </figure>
              <figure className="channel">
                <svg viewBox="0 0 48 48" aria-hidden="true">
                  <path d="M8 37 24 10" stroke="#FBBC04" strokeWidth="12" strokeLinecap="round" />
                  <path d="m24 10 16 27" stroke="#4285F4" strokeWidth="12" strokeLinecap="round" />
                  <circle cx="8" cy="37" r="6" fill="#34A853" />
                </svg>
                <figcaption>Google Ads</figcaption>
              </figure>
              {india ? <>
              <figure className="channel" aria-label="IndiaMART">
                <svg className="wide-logo" viewBox="0 0 180 52" role="img" aria-label="IndiaMART">
                  <circle cx="18" cy="27" r="15" fill="#e52536" />
                  <circle cx="10" cy="10" r="3.5" fill="#e52536" />
                  <circle cx="25" cy="8" r="4" fill="#e52536" />
                  <path d="M7 33V19l11 12 11-12v14" fill="none" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
                  <text x="38" y="34" fontSize="25" fontFamily="Arial,sans-serif" fontWeight="700" letterSpacing="-1.4" fill="#fff">IndiaMART</text>
                </svg>
              </figure>
              <figure className="channel" aria-label="JustDial">
                <svg className="wide-logo" viewBox="0 0 180 52" role="img" aria-label="JustDial">
                  <text x="8" y="37" fontFamily="Arial,sans-serif" fontSize="38" fontWeight="800" letterSpacing="-3">
                    <tspan fill="#1683e9">Just</tspan>
                    <tspan fill="#ff8c00">dial</tspan>
                  </text>
                </svg>
              </figure>
              </> : null}
              <figure className="channel">
                <svg className="line-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-chat" /></svg>
                <figcaption>Website chat</figcaption>
              </figure>
              <figure className="channel">
                <svg className="line-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-phone" /></svg>
                <figcaption>Phone calls</figcaption>
              </figure>
              <figure className="channel">
                <svg className="line-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-mail" /></svg>
                <figcaption>Email</figcaption>
              </figure>
            </div>
          </div>
        </section>
  )
}

export function Features() {
  return (
        <section className="section features" id="features" aria-labelledby="features-heading">
          <div className="container">
            <h2 className="section-title" id="features-heading">Built in</h2>
            <div className="feature-grid">
              {[
                ['icon-chat', 'Replies in seconds', 'Every enquiry gets an answer, 24/7, in your customer’s language.'],
                ['icon-calendar', 'Qualifies and books visits', 'Turns enquiries into qualified leads and confirmed appointments.'],
                ['icon-layers', 'Automatic follow-ups', 'Follows up on its own until the lead answers.'],
                ['icon-phone', 'Team dialer', 'Call leads straight from PROXe, with every call recorded and summarised.'],
                ['icon-chart', 'Live dashboard', 'Your pipeline, lead scores and next steps, in real time.'],
                ['icon-mobile', 'PROXe app', 'Leads, calls and conversations on your phone, on the go.'],
              ].map(([icon, title, text]) => (
                <article className="feature" key={title}>
                  <div className="feature-icon">
                    <svg className="line-icon" viewBox="0 0 24 24" aria-hidden="true"><use href={`#${icon}`} /></svg>
                  </div>
                  <div>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
  )
}
