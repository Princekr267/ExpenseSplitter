import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import {
  ArrowRight,
  MessageCircle,
  Rows3,
  Receipt,
  Users,
  CheckCheck,
  BadgeCheck,
} from 'lucide-react';
import Navbar from '../components/common/Navbar.jsx';
import SplitSimulator from '../components/landing/SplitSimulator.jsx';
import WhatsAppStatement from '../components/landing/WhatsAppStatement.jsx';
import PersonBreakdown from '../components/landing/PersonBreakdown.jsx';
import { RippleMark } from '../components/common/RippleRings.jsx';
import ProofSection from '../components/landing/ProofSection.jsx';
import FeaturesSection from '../components/landing/FeaturesSection.jsx';
import SectionHead from '../components/landing/SectionHead.jsx';
import {
  m,
  useScroll,
  useTransform,
  useReducedMotion,
  easings,
} from '../motion/index.js';

/* The strip under the hero: the app's real features, nothing else. */
const HERO_STRIP = [
  { label: 'Split a bill', icon: Receipt },
  { label: 'Track who owes', icon: Users },
  { label: 'Settle up', icon: CheckCheck },
  { label: 'WhatsApp statement', icon: MessageCircle },
  { label: 'Cleared bills', icon: BadgeCheck },
];

/* Ticker line (Produx manner): the value statement, repeated. Real
   numbers only — the Flat 402 November figures from ProofSection. */
const TICKER_LINE =
  'Still water — every bill settled — ₹17,199 split in November — ₹0 lost to rounding — ₹7,266 owed to Aarav — ';

/* Letter-by-letter headline reveal. One line of display type is split
   into words, then letters; each letter rises into place, 18ms apart.
   Accent words (the amount, the punch word) render in the blaze
   accent. Under prefers-reduced-motion the line renders as plain
   text — no animation, no waiting. */
function RevealLine({ text, accent = [], delayBase = 0 }) {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) {
    return (
      <span className="block">
        {text.split(' ').map((word, wi) => (
          <span key={wi} className={accent.includes(word) ? 'text-accent' : undefined}>
            {word}
            {wi < text.split(' ').length - 1 ? ' ' : ''}
          </span>
        ))}
      </span>
    );
  }
  let letterIndex = 0;
  return (
    <span className="block" aria-label={text}>
      {text.split(' ').map((word, wi) => (
        <span key={wi} aria-hidden="true" className="inline-block whitespace-nowrap">
          {word.split('').map((letter, li) => {
            const delay = delayBase + letterIndex++ * 0.018;
            return (
              <m.span
                key={li}
                initial={{ opacity: 0, y: '0.55em' }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, delay, ease: easings.premium }}
                className={`inline-block ${accent.includes(word) ? 'text-accent' : ''}`}
              >
                {letter}
              </m.span>
            );
          })}
          {wi < text.split(' ').length - 1 ? <span className="inline-block">&nbsp;</span> : null}
        </span>
      ))}
    </span>
  );
}

export default function LandingPage() {
  const { user } = useAuth();
  const { scrollY } = useScroll();
  const previewScale = useTransform(scrollY, [0, 420], [1, 0.99]);
  const previewY = useTransform(scrollY, [0, 420], [0, 10]);

  return (
    <div className="min-h-screen bg-bg text-text flex flex-col transition-colors relative">
      <Navbar />

      <main className="flex-1">
        {/* Hero — the story, set huge in display type, broken across
            lines by hand. No pond, no water: the type IS the hero. */}
        <section className="relative pt-14 sm:pt-20 pb-16 px-4 sm:px-6 overflow-hidden">
          <div className="max-w-6xl mx-auto relative z-10">
            <p className="running-label mb-6">
              expense splitter — flat 402 — november 2026
            </p>
            <h1 className="font-display uppercase text-text leading-[0.95] tracking-wide text-[clamp(2.9rem,10vw,6.5rem)] max-w-5xl">
              <RevealLine text="THE CAB WAS" delayBase={0} />
              <RevealLine text="₹1,200." accent={['₹1,200.']} delayBase={0.1} />
              <RevealLine text="DIYA PAID." delayBase={0.2} />
              <RevealLine text="EVERYONE ELSE" delayBase={0.3} />
              <RevealLine text="FORGOT." accent={['FORGOT.']} delayBase={0.4} />
            </h1>

            <m.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.5, ease: easings.premium }}
              className="text-sm sm:text-base text-muted max-w-md leading-relaxed mt-8"
            >
              Expense Splitter writes every shared bill down the moment it happens —
              <strong className="text-text font-semibold"> who paid</strong>,
              <strong className="text-text font-semibold"> who owes what</strong>, and
              <strong className="text-text font-semibold"> how much is left</strong>. Then it sends each person
              their own statement on <strong className="text-text font-semibold">WhatsApp</strong>, so the group chat can go back to arguing
              about dinner.
            </m.p>

            <m.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.58, ease: easings.premium }}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mt-8"
            >
              <Link
                to={user ? '/dashboard' : '/register'}
                className="btn btn-primary px-6 py-3.5 text-sm w-full sm:w-auto"
              >
                {user ? 'Go to Dashboard' : 'Start splitting'}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </m.div>

            <span className="block h-0.5 w-24 bg-line-strong mt-8" aria-hidden="true" />
            {!user && (
              <p className="text-xs text-muted mt-4">
                Free to start. Your roommates don&rsquo;t need an account.
              </p>
            )}

            {/* Hard-edged strip — the real features, in a row. */}
            <m.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.66, ease: easings.premium }}
              className="mt-14 border-2 border-line-strong bg-surface shadow-hard px-2 py-2 flex items-center gap-1 overflow-x-auto no-scrollbar"
            >
              {HERO_STRIP.map((item) => {
                const Icon = item.icon;
                return (
                  <span
                    key={item.label}
                    className="flex items-center gap-2 px-4 py-2 font-mono text-xs font-bold uppercase tracking-wide text-muted whitespace-nowrap shrink-0"
                  >
                    <Icon className="w-4 h-4 text-accent" aria-hidden="true" />
                    {item.label}
                  </span>
                );
              })}
            </m.div>
          </div>
        </section>

        {/* Ticker — one restrained looping strip, the value line. */}
        <div className="ticker" aria-hidden="true">
          <div className="ticker-track">
            <span>{TICKER_LINE}</span>
            <span>{TICKER_LINE}</span>
          </div>
        </div>
        <p className="sr-only">
          Still water — every bill settled. ₹17,199 split in November, ₹0 lost to rounding.
        </p>

        {/* Split simulator — a real split, not a screenshot. */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
          <SectionHead
            no="01"
            label="try it"
            lines={['One bill in,', 'the maths done.']}
            intro={
              <>
                Type an amount, tap the people, add it. That&rsquo;s a{' '}
                <strong className="text-text font-semibold">real split</strong>, not a screenshot.
              </>
            }
          />

          {/* Scroll-linked transform on the OUTER wrapper, entrance
              animation on the INNER one: both drove `y` on the same
              element before, so the scroll value took over after the
              entrance and the simulator jumped. */}
          <m.div
            style={{ y: previewY, scale: previewScale }}
          >
            <m.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, ease: easings.premium }}
            >
              <SplitSimulator />
            </m.div>
          </m.div>
          <p className="fig-caption">
            fig. 01 — the simulator. type an amount, tap the people, add it to the ledger.
          </p>
        </section>

        {/* WhatsApp statement — magazine spread: copy, then the visual
            full width with its caption underneath. */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 border-t-2 border-line-strong">
          <SectionHead
            no="02"
            label="statements"
            lines={['No one opens', 'a spreadsheet', 'to check what', 'they owe.']}
          />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <m.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4, ease: easings.premium }}
              className="space-y-4"
            >
              <p className="text-sm sm:text-base text-muted leading-relaxed max-w-lg">
                Diya doesn&rsquo;t log in anywhere. She gets a message with her numbers
                and nothing else. When a bill changes, the statement updates and goes
                out again.
              </p>
              <ul className="space-y-2.5 pt-1">
                {[
                  <>
                    Each person sees <strong className="text-text font-semibold">only their own share</strong> — never anyone else&rsquo;s.
                  </>,
                  <>
                    <strong className="text-text font-semibold">No account needed</strong> for roommates. The message is the whole thing.
                  </>,
                  <>
                    Send it again any time a bill moves. The numbers are <strong className="text-text font-semibold">always current</strong>.
                  </>,
                ].map((point, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-text">
                    <span className="mt-2 w-1.5 h-1.5 bg-accent shrink-0" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </m.div>

            <m.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, ease: easings.premium }}
            >
              <WhatsAppStatement />
            </m.div>
          </div>
        </section>

        {/* Per-person breakdown — ledger rows, not cards. */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20 border-t-2 border-line-strong">
          <SectionHead
            no="03"
            label="per person"
            lines={['One row', 'per person.']}
            intro={
              <>
                Flat 402, November. <strong className="text-text font-semibold">Four bills, three people</strong>, no calculator.
                Aarav paid the most, so the ledger says the others owe him — not the
                other way round.
              </>
            }
          />

          <m.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: easings.premium }}
          >
            <PersonBreakdown />
          </m.div>
          <p className="fig-caption">
            fig. 03 — flat 402, november. four bills, three people, no calculator.
          </p>
        </section>

        {/* Proof — two-column stats on real Flat 402 figures. */}
        <div className="border-t-2 border-line-strong">
          <ProofSection />
        </div>

        {/* Built for still water — the 5 features as numbered lines. */}
        <div className="border-t-2 border-line-strong">
          <FeaturesSection />
        </div>

      </main>

      {/* Footer — the page ends properly: closing bar, brand row, slim
          bottom row, then the giant wordmark cropped by the bottom edge.
          No section nav links anywhere in it. */}
      <footer className="pt-16 sm:pt-20 border-t-2 border-line-strong">
        {/* Closing — a hard-edged bar. */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <m.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5, ease: easings.premium }}
            className="card-hard px-6 sm:px-10 py-8 sm:py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6"
          >
            <p className="font-display uppercase text-text leading-[0.95] tracking-wide text-[clamp(1.75rem,5vw,2.75rem)]">
              <span className="block">Still water.</span>
              <span className="block text-muted">Every bill settled.</span>
            </p>
            <Link to={user ? '/dashboard' : '/register'} className="btn btn-primary px-6 py-3.5 text-sm shrink-0">
              {user ? 'Go to Dashboard' : 'Start splitting'}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </m.div>
        </div>

        {/* Brand row — logo, and the line it is made for. */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-10 flex flex-col sm:flex-row items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2">
            <span className="text-accent">
              <RippleMark size={24} />
            </span>
            <span className="font-semibold text-base tracking-tight text-text lowercase">
              expense splitter
            </span>
          </Link>
          <p className="text-xs text-muted text-center sm:text-right">
            Made for roommates, flatmates and trip groups.
          </p>
        </div>

        {/* Slim bottom row — copyright, a small human touch, back to top. */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted border-t border-line">
          <span>Expense Splitter © {new Date().getFullYear()}</span>
          <span>No spreadsheets were harmed.</span>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="btn btn-ghost px-4 py-2 min-h-[44px] text-xs font-semibold text-text cursor-pointer"
          >
            Back to top ↑
          </button>
        </div>

        {/* Giant tone-on-tone wordmark, cropped by the bottom edge.
            The faintness is element `opacity`, not a colour opacity
            modifier on the text colour — Tailwind silently drops
            opacity modifiers for colours defined as a plain CSS
            variable (no alpha-value placeholder), so the old modifier
            class rendered the wordmark solid #111111.
            `opacity-[0.09]` always applies.
            Sizing is one line on purpose: at 17vw the phrase wrapped
            to two lines, and `translate-y-[30%]` then pushed the first
            visible ink ~160px below the bottom row, leaving a dead
            band of empty page. At 12vw the phrase fits on one line
            (~84vw wide), there is no translate, and a small negative
            top margin pulls the ink up so the letters start right
            under the bottom row and are cropped by the page edge. */}
        <div aria-hidden="true" className="overflow-hidden select-none">
          <p className="text-center font-display uppercase tracking-wide leading-[0.72] text-[12vw] whitespace-nowrap text-text opacity-[0.09] -mt-[0.1em]">
            expense splitter
          </p>
        </div>
      </footer>
    </div>
  );
}
