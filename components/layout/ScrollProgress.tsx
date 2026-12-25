// components/layout/ScrollProgress.tsx
// Fixed circle (bottom-right, every page) with the CAIRLab logo in the
// center. A ring around it fills in as you scroll down the page, and
// clicking it smooth-scrolls back to the top.
//
// It also surfaces a small dismissible popup (the "Site Popup" singleton
// in Studio — see sanity/schemaTypes/sitePopup.ts) — real data from Sanity,
// fetched server-side and passed in as `sitePopup` (see app/layout.tsx),
// not shown again this browser session once closed.

'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';

const RADIUS = 22;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const POPUP_DISMISS_KEY = 'cl-site-popup-dismissed';

export type SitePopupData = { decoration?: boolean; flyingEmoji?: string; fallingEmoji?: string; badge: string; title: string; tagline: string; linkText: string; linkHref: string } | null;

// Optional animated decoration for the popup (the "Show animated decoration"
// switch and emoji fields in Studio > Site Popup): one emoji flies across the
// top and others fall over the popup. Kept self-contained here so it can be
// removed without touching other styles.
const DECO_CSS = `
.cl-deco-sky{position:relative;height:30px;margin:-4px 0 8px;overflow:hidden;border-radius:8px;background:linear-gradient(#eaf3ff,#f7fbff)}
.cl-deco-sleigh{position:absolute;top:2px;left:0;font-size:22px;white-space:nowrap;animation:cl-deco-fly 6s linear infinite}
@keyframes cl-deco-fly{0%{transform:translateX(-60px)}100%{transform:translateX(250px)}}
.cl-deco-snow{position:absolute;inset:0;overflow:hidden;pointer-events:none;border-radius:12px}
.cl-deco-snow span{position:absolute;top:-14px;color:#9cc4ee;font-size:12px;animation:cl-deco-fall 5s linear infinite}
@keyframes cl-deco-fall{0%{transform:translateY(0) rotate(0);opacity:0}10%{opacity:.9}100%{transform:translateY(260px) rotate(180deg);opacity:0}}
@media (prefers-reduced-motion:reduce){.cl-deco-sleigh,.cl-deco-snow span{animation:none}.cl-deco-sleigh{left:40%}.cl-deco-snow{display:none}}
`;
const FALLERS = [8, 24, 40, 56, 72, 88].map((left, i) => ({ left, delay: i * 0.8, size: 10 + (i % 3) * 3 }));

export default function ScrollProgress({ sitePopup }: { sitePopup: SitePopupData }) {
  const [progress, setProgress] = useState(0);
  const [popupOpen, setPopupOpen] = useState(false);

  useEffect(() => {
    let ticking = false;

    function updateProgress() {
      const scrollTop = window.scrollY;
      const scrollHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = scrollHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / scrollHeight) * 100)) : 0;
      setProgress(pct);
      ticking = false;
    }

    function onScroll() {
      if (!ticking) {
        window.requestAnimationFrame(updateProgress);
        ticking = true;
      }
    }

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  useEffect(() => {
    if (!sitePopup) return;

    let alreadyDismissed = false;
    try {
      alreadyDismissed = sessionStorage.getItem(POPUP_DISMISS_KEY) === '1';
    } catch {
      // sessionStorage unavailable — just don't persist the dismissal
    }
    if (alreadyDismissed) return;

    const timer = setTimeout(() => setPopupOpen(true), 1500);
    return () => clearTimeout(timer);
  }, [sitePopup]);

  function scrollToTop() {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  function dismissPopup() {
    setPopupOpen(false);
    try {
      sessionStorage.setItem(POPUP_DISMISS_KEY, '1');
    } catch {
      // ignore — non-critical if it can't persist
    }
  }

  const offset = CIRCUMFERENCE * (1 - progress / 100);

  return (
    <div className="cl-scroll-progress-wrap">
      {popupOpen && sitePopup && (
        <div className="cl-hackathon-popup" role="dialog" aria-label="Announcement">
          <button type="button" className="cl-hackathon-popup-close" aria-label="Dismiss" onClick={dismissPopup}>
            ✕
          </button>
          {sitePopup.decoration && (
            <>
              <style>{DECO_CSS}</style>
              <div className="cl-deco-sky" aria-hidden="true">
                {sitePopup.flyingEmoji && <span className="cl-deco-sleigh">{sitePopup.flyingEmoji}</span>}
              </div>
              {sitePopup.fallingEmoji && (
                <div className="cl-deco-snow" aria-hidden="true">
                  {FALLERS.map((f) => (
                    <span key={f.left} style={{ left: `${f.left}%`, animationDelay: `${f.delay}s`, fontSize: f.size }}>
                      {sitePopup.fallingEmoji}
                    </span>
                  ))}
                </div>
              )}
            </>
          )}
          {sitePopup.badge && (
            <span className="cl-hackathon-popup-badge">
              <span className="cl-status-dot" /> {sitePopup.badge}
            </span>
          )}
          <strong>{sitePopup.title}</strong>
          {sitePopup.tagline && <p>{sitePopup.tagline}</p>}
          <Link href={sitePopup.linkHref} className="cl-hackathon-popup-link" onClick={dismissPopup}>
            {sitePopup.linkText}
          </Link>
        </div>
      )}
      <button
        type="button"
        className="cl-scroll-progress"
        onClick={scrollToTop}
        aria-label={`Scroll to top (${Math.round(progress)}% scrolled)`}
      >
        <svg width="56" height="56" viewBox="0 0 56 56">
          <circle className="cl-scroll-progress-track" cx="28" cy="28" r={RADIUS} />
          <circle
            className="cl-scroll-progress-fill"
            cx="28"
            cy="28"
            r={RADIUS}
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={offset}
          />
        </svg>
        <Image src="/images/logocair.png" alt="" width={28} height={28} className="cl-scroll-progress-logo" />
      </button>
    </div>
  );
}
