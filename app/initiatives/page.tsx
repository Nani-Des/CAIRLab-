// app/initiatives/page.tsx
// Initiatives page: CAIRLab's ongoing programmes (INITIATIVES below — edit in
// code) followed by the current hackathon (from Sanity). Was /hackathon —
// that address now redirects here (see next.config.ts).
//
// CONTENT NOW LIVES IN SANITY: fetched from the CMS at /studio (see
// sanity/schemaTypes/hackathon.ts). To add a new hackathon or edit this
// one, log into /studio and use the "Hackathon" document type — no code
// change or redeploy needed. The page shows whichever hackathon has the
// most recent `date`, and revalidates every 60 seconds.
//
// FALLBACK below is only a safety net — what renders if the Sanity fetch
// fails or returns nothing, so the page never goes empty.

import type { Metadata } from 'next';
import { client } from '@/sanity/lib/client';
import { urlFor } from '@/sanity/lib/image';
import Link from 'next/link';
import PageHero from '@/components/layout/PageHero';
import { buildOpenGraph, buildTwitter, DEFAULT_OG_IMAGE } from '@/lib/seo';
import { getAiProSettings } from '@/lib/aiProSettings';

export const revalidate = 3600; // hourly safety net; publishing in Studio refreshes pages at once (app/api/revalidate)

// Ongoing programmes shown under "Initiatives".
const INITIATIVES = [
  {
    id: 'ai-for-professionals',
    // On-site registration with employer approval (app/initiatives/ai-for-professionals).
    registerHref: '/initiatives/ai-for-professionals',
    kicker: 'KNUST × GIZ',
    title: 'AI for Professionals',
    description:
      "Practical, employer-validated AI skills for Ghana's workforce. Commissioned by the German Federal Ministry for Economic Cooperation and Development (BMZ), implemented by GIZ in partnership with the Ministry of Trade, Agribusiness and Industry (MoTAI), and delivered by CAIRLab, KNUST.",
    tracks: [
      {
        icon: 'fa-palette',
        name: 'AI for Creatives',
        desc: 'Use AI tools to design graphics, write content, and edit photos and videos — turning creative ideas into finished work faster.',
      },
      {
        icon: 'fa-chart-line',
        name: 'AI for Data Analytics',
        desc: 'Learn to turn everyday business data into clear charts and insights with AI, so you can spot trends and make better decisions — no advanced maths needed.',
      },
      {
        icon: 'fa-code',
        name: 'AI for Augmented Software Development',
        desc: 'Use AI coding assistants to write, test and fix software faster — for developers who want to build better apps in less time.',
      },
      {
        icon: 'fa-bullhorn',
        name: 'AI for Digital Marketing & E-commerce',
        desc: 'Use AI to reach more customers online — create ads and social media posts, understand your audience, and grow your online sales.',
      },
    ],
  },
];

type InfoCard = { icon: string; label: string; value: string };
// One entry on the page: either a new "Initiative" document, or the older
// "Hackathon" document, which is read the same way so nothing breaks while
// content is moved across. `state` is the single source of truth for the
// badge and the button.
type InitiativeState = 'open' | 'upcoming' | 'closed' | 'completed';
type Hackathon = {
  id: string;
  date: string;
  state: InitiativeState;
  title: string;
  status: string;
  poweredBy: string;
  description: string;
  heroImage: string;
  registerLink: string;
  registerText: string;
  registrationOpen: boolean;
  infoCards: InfoCard[];
  challengeParagraphs: string[];
  tagline: string;
  whoShouldJoin: string[];
  joinTagline: string;
  partnersText: string;
  partners: string[];
};

const FALLBACK: Hackathon = {
  id: 'hackathon',
  date: '2026-09-28',
  state: 'open',
  title: 'SecureAI Hackathon 2026',
  status: 'Registration Open',
  poweredBy: 'Powered by CAIRLab, KNUST',
  description:
    'Build practical, user-friendly solutions that help people identify and mitigate privacy and security risks when interacting with AI tools.',
  heroImage: '/images/hackathon-hero.jpg',
  registerLink: '/contact',
  registerText: 'Register Now',
  registrationOpen: true,
  infoCards: [
    { icon: 'fa-calendar-days', label: 'Event Dates', value: '28th – 30th September 2026' },
    { icon: 'fa-location-dot', label: 'Location', value: 'Hybrid — Online & On-Campus' },
    { icon: 'fa-hourglass-half', label: 'Registration Deadline', value: '20th September 2026' },
    { icon: 'fa-trophy', label: 'Prize', value: 'Cash prize up to $1,500.00 for the top-performing team' },
  ],
  challengeParagraphs: [
    'AI is transforming the way we work, learn, create, and solve problems. With that power comes a growing challenge: how do we use AI safely and responsibly?',
    'SecureAI Hackathon 2026 brings together students, developers, cybersecurity enthusiasts, innovators, researchers, and problem-solvers to build practical solutions that make AI safer for everyone.',
  ],
  tagline: 'Think creatively. Build practically. Solve a real-world problem. Make AI safer for everyone.',
  whoShouldJoin: [
    'Students and researchers',
    'Developers and UX designers',
    'Cybersecurity and privacy enthusiasts',
    'Innovators passionate about responsible AI',
  ],
  joinTagline: 'Bring your skills. Bring your ideas. Build for a safer AI future.',
  partnersText: 'This SecureAI Hackathon is powered by CAIRLab, KNUST and funded by ONR Global with partnership support from IBM CAS.',
  partners: ['CAIRLab, KNUST', 'ONR Global', 'IBM CAS'],
};

// Maps a Sanity document (new "initiative" or older "hackathon") to one entry.
// For hackathons the stage comes from the old "Registration open" switch; for
// initiatives from the single "Status" choice.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toEntry(doc: any, kind: 'hackathon' | 'initiative'): Hackathon {
  const state: InitiativeState =
    kind === 'initiative'
      ? (['open', 'upcoming', 'closed', 'completed'].includes(doc.status) ? doc.status : 'open')
      : doc.registrationOpen !== false // older hackathon documents lack the switch: treat as open
        ? 'open'
        : 'closed';
  return {
    id: kind === 'hackathon' ? 'hackathon' : doc.slug || `initiative-${doc._id}`,
    date: doc.date || '',
    state,
    title: doc.title || FALLBACK.title,
    status: (kind === 'hackathon' ? doc.status : doc.badge) || 'Registration Open',
    poweredBy: doc.poweredBy || (kind === 'hackathon' ? FALLBACK.poweredBy : ''),
    description: doc.description || (kind === 'hackathon' ? FALLBACK.description : ''),
    heroImage: doc.heroImage ? urlFor(doc.heroImage).width(1600).url() : kind === 'hackathon' ? FALLBACK.heroImage : '/images/hackathon-hero.jpg',
    registerLink: (kind === 'hackathon' ? doc.registerLink : doc.buttonLink) || '/contact',
    registerText: (kind === 'hackathon' ? '' : doc.buttonText) || 'Register Now',
    registrationOpen: state === 'open',
    infoCards: (doc.infoCards ?? []).length > 0
      ? doc.infoCards.map((c: InfoCard) => ({ ...c, icon: `fa-${c.icon}` }))
      : kind === 'hackathon' ? FALLBACK.infoCards : [],
    challengeParagraphs: doc.challengeParagraphs?.length ? doc.challengeParagraphs : kind === 'hackathon' ? FALLBACK.challengeParagraphs : [],
    tagline: doc.tagline || (kind === 'hackathon' ? FALLBACK.tagline : ''),
    whoShouldJoin: doc.whoShouldJoin?.length ? doc.whoShouldJoin : kind === 'hackathon' ? FALLBACK.whoShouldJoin : [],
    joinTagline: doc.joinTagline || (kind === 'hackathon' ? FALLBACK.joinTagline : ''),
    partnersText: doc.partnersText || (kind === 'hackathon' ? FALLBACK.partnersText : ''),
    partners: doc.partners?.length ? doc.partners : kind === 'hackathon' ? FALLBACK.partners : [],
  };
}

// Every initiative on the page, newest-and-active first. Reads the new
// "initiative" documents plus the older newest "hackathon" document.
async function getInitiatives(): Promise<Hackathon[]> {
  try {
    const [hackathon, initiatives] = await Promise.all([
      client.fetch(
        `*[_type == "hackathon"] | order(date desc)[0]{
          date, title, status, poweredBy, description, heroImage, registerLink, registrationOpen,
          infoCards, challengeParagraphs, tagline, whoShouldJoin, joinTagline,
          partnersText, partners
        }`
      ),
      client.fetch(
        `*[_type == "initiative"] | order(date desc){
          _id, "slug": slug.current, date, title, status, badge, poweredBy, description, heroImage,
          buttonText, buttonLink, infoCards, challengeParagraphs, tagline, whoShouldJoin, joinTagline,
          partnersText, partners
        }`
      ),
    ]);
    const entries = [
      ...(hackathon ? [toEntry(hackathon, 'hackathon')] : []),
      ...(initiatives ?? []).map((d: unknown) => toEntry(d, 'initiative')),
    ];
    if (entries.length > 0) {
      const active = (e: Hackathon) => (e.state === 'open' || e.state === 'upcoming' ? 0 : 1);
      return entries.sort((a, b) => active(a) - active(b) || b.date.localeCompare(a.date));
    }
  } catch (err) {
    console.error('Failed to fetch initiatives from Sanity, using fallback content:', err);
  }
  return [FALLBACK];
}

// The badge text shown above a title, for every stage.
function badgeText(e: Hackathon): string {
  if (e.state === 'open') return e.status;
  if (e.state === 'upcoming') return 'Opening Soon';
  if (e.state === 'completed') return 'Completed';
  return 'Registration Closed';
}

const TITLE = 'Initiatives — CAIRLab';
const DESCRIPTION =
  'CAIRLab programmes with partners, including the KNUST–GIZ AI for Professionals programme and the SecureAI Hackathon.';

export async function generateMetadata(): Promise<Metadata> {
  const [featured] = await getInitiatives();
  const image = featured?.heroImage || DEFAULT_OG_IMAGE;
  return {
    title: TITLE,
    description: DESCRIPTION,
    openGraph: buildOpenGraph(TITLE, DESCRIPTION, { path: '/initiatives', image }),
    twitter: buildTwitter(TITLE, DESCRIPTION, image),
  };
}

export default async function InitiativesPage() {
  const [entries, aiPro] = await Promise.all([getInitiatives(), getAiProSettings()]);
  // The newest open or upcoming initiative (else the newest overall) is shown
  // in full below; any others appear as summary cards.
  const [hackathon, ...others] = entries;

  return (
    <>
      <PageHero
        kicker="Initiatives"
        title="Our Initiatives"
        description="Programmes CAIRLab runs with partners to build AI and cybersecurity skills — from professional training to hackathons."
        image="/images/projects-hero.jpg"
      />

      <section className="cl-section" id="initiatives">
        <div className="cl-wrap">
          {INITIATIVES.map((item) => (
            <article className="cl-initiative" key={item.id} id={item.id}>
              <span className="cl-initiative-kicker">{item.kicker}</span>
              <h3>{item.title}</h3>
              <p className="cl-initiative-desc">{item.description}</p>
              {item.registerHref && (
                <div className="cl-initiative-register">
                  {aiPro.registrationOpen ? (
                    <>
                      <Link href={item.registerHref} className="cl-btn-blue">Register for training →</Link>
                      <span>
                        Staff nominated by partner organisations register here; organisations can apply to become partners;
                        graduates apply with their transcript and CV.
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="cl-registration-closed"><i className="fa-solid fa-lock" aria-hidden="true"></i> Registration closed</span>
                      <span>{aiPro.closedMessage}</span>
                    </>
                  )}
                </div>
              )}
              <div className="cl-initiative-tracks">
                {/* Click a track to read what it covers (native <details>, works without JavaScript). */}
                {item.tracks.map((t, i) => (
                  <details className="cl-initiative-track" key={t.name}>
                    <summary>
                      <i className={`fa-solid ${t.icon}`} aria-hidden="true"></i>
                      <span><small>Track {i + 1}</small>{t.name}</span>
                      <i className="fa-solid fa-chevron-down cl-initiative-track-caret" aria-hidden="true"></i>
                    </summary>
                    <p>{t.desc}</p>
                  </details>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>

      {others.length > 0 && (
        <section className="cl-section cl-section-mist" id="more-initiatives">
          <div className="cl-wrap">
            <div className="cl-section-head">
              <h2>More Initiatives</h2>
            </div>
            {others.map((item) => (
              <article className="cl-initiative" key={item.id} id={item.id}>
                {item.poweredBy && <span className="cl-initiative-kicker">{item.poweredBy}</span>}
                <h3>{item.title}</h3>
                {item.description && <p className="cl-initiative-desc">{item.description}</p>}
                <div className="cl-initiative-register">
                  {item.state === 'open' ? (
                    <a
                      href={item.registerLink}
                      className="cl-btn-blue"
                      {...(item.registerLink.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    >
                      {item.registerText} →
                    </a>
                  ) : (
                    <span className="cl-registration-closed">
                      <i className="fa-solid fa-lock" aria-hidden="true"></i> {badgeText(item)}
                    </span>
                  )}
                </div>
                {(item.infoCards.length > 0 || item.challengeParagraphs.length > 0 || item.whoShouldJoin.length > 0) && (
                  <details className="cl-initiative-track">
                    <summary>
                      <i className="fa-solid fa-circle-info" aria-hidden="true"></i>
                      <span>Details</span>
                      <i className="fa-solid fa-chevron-down cl-initiative-track-caret" aria-hidden="true"></i>
                    </summary>
                    {item.infoCards.map((c) => (
                      <p key={c.label}>
                        <strong>{c.label}:</strong> {c.value}
                      </p>
                    ))}
                    {item.challengeParagraphs.map((para) => (
                      <p key={para}>{para}</p>
                    ))}
                    {item.whoShouldJoin.length > 0 && (
                      <p>
                        <strong>Who should join:</strong> {item.whoShouldJoin.join(', ')}
                      </p>
                    )}
                    {item.partners.length > 0 && (
                      <p>
                        <strong>Partners:</strong> {item.partners.join(', ')}
                      </p>
                    )}
                  </details>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      <section
        id={hackathon.id}
        className="cl-page-hero cl-page-hero--image cl-initiatives-hackathon"
        style={{ '--hero-image': `url(${hackathon.heroImage})` } as React.CSSProperties}
      >
        <div className="cl-wrap">
          <div className={`cl-hackathon-status${hackathon.state === 'open' || hackathon.state === 'upcoming' ? '' : ' closed'}`}>
            <span className="cl-status-dot" />
            {badgeText(hackathon)}
          </div>
          <p className="cl-hackathon-powered">{hackathon.poweredBy}</p>
          <h2>{hackathon.title}</h2>
          <p>{hackathon.description}</p>
          <div className="cl-hero-ctas" style={{ marginTop: '28px' }}>
            {hackathon.state === 'open' ? (
              <a
                href={hackathon.registerLink}
                className="cl-btn-blue"
                {...(hackathon.registerLink.startsWith('http')
                  ? { target: '_blank', rel: 'noopener noreferrer' }
                  : {})}
              >
                {hackathon.registerText} →
              </a>
            ) : (
              <span className="cl-registration-closed cl-registration-closed--dark">
                <i className="fa-solid fa-lock" aria-hidden="true"></i> {badgeText(hackathon)}
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="cl-section">
        <div className="cl-wrap">
          <div className="cl-info-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
            {hackathon.infoCards.map((card) => (
              <div className="cl-info-card" key={card.label}>
                <div className="cl-info-icon"><i className={`fa-solid ${card.icon}`} aria-hidden="true"></i></div>
                <h3>{card.label}</h3>
                <p>{card.value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="cl-section cl-section-mist">
        <div className="cl-wrap">
          <div className="cl-section-head">
            <h2>The Challenge</h2>
            {hackathon.challengeParagraphs.map((para) => (
              <p key={para}>{para}</p>
            ))}
          </div>
          <div className="cl-hackathon-tagline">{hackathon.tagline}</div>
        </div>
      </section>

      <section className="cl-section">
        <div className="cl-wrap">
          <div className="cl-section-head">
            <h2>Who Should Join</h2>
          </div>
          <div className="cl-info-grid">
            {hackathon.whoShouldJoin.map((item) => (
              <div className="cl-info-card" key={item}>
                <div className="cl-info-icon"><i className="fa-solid fa-check" aria-hidden="true"></i></div>
                <p style={{ color: 'var(--ink)', fontWeight: 700, fontSize: '17px' }}>{item}</p>
              </div>
            ))}
          </div>
          <div className="cl-hackathon-tagline" style={{ marginTop: '40px' }}>{hackathon.joinTagline}</div>
        </div>
      </section>

      <section className="cl-section cl-section-black">
        <div className="cl-wrap">
          <div className="cl-section-head">
            <h2>Partners</h2>
            <p>{hackathon.partnersText}</p>
          </div>
          <div className="cl-partners">
            {hackathon.partners.map((partner) => (
              <div className="cl-partner-logo" key={partner}>{partner}</div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
