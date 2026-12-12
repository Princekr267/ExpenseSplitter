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
import Button from '../components/common/Button.jsx';
import SplitSimulator from '../components/landing/SplitSimulator.jsx';
import WhatsAppStatement from '../components/landing/WhatsAppStatement.jsx';
import PersonBreakdown from '../components/landing/PersonBreakdown.jsx';
import RippleRings from '../components/common/RippleRings.jsx';
import { RippleMark } from '../components/common/RippleRings.jsx';
import ProofSection from '../components/landing/ProofSection.jsx';
import FeaturesSection from '../components/landing/FeaturesSection.jsx';
import {
  m,
  useScroll,
  useTransform,
  easings,
} from '../motion/index.js';

/* The pill strip under the hero: the app's real features, nothing else. */
const HERO_STRIP = [
  { label: 'Split a bill', icon: Receipt },
  { label: 'Track who owes', icon: Users },
  { label: 'Settle up', icon: CheckCheck },
  { label: 'WhatsApp statement', icon: MessageCircle },
  { label: 'Cleared bills', icon: BadgeCheck },
];

export default function LandingPage() {
  const { user } = useAuth();
  const { scrollY } = useScroll();
  const previewScale = useTransform(scrollY, [0, 420], [1, 0.99]);
  const previewY = useTransform(scrollY, [0, 420], [0, 10]);

  return (
    <div className="landing-soft min-h-screen bg-background text-text flex flex-col transition-colors relative overflow-x-clip">
      {/* overflow-x-clip is a safety net for the landing page only: it
          clips any stray horizontal overflow without creating a scroll
          container, so the sticky navbar keeps working. The real fixes
          below remove the overflow sources themselves — this only
          catches anything missed. */}
      <Navbar />

      <main className="flex-1">
        {/* Hero — left-aligned headline; the water is a wide pond
            anchoring the bottom of the hero, not a small decoration
            cropped by the edge. */}
        <section className="relative pt-14 sm:pt-20 pb-16 px-4 sm:px-6 overflow-hidden">
          <div className="max-w-6xl mx-auto relative z-10">
            {/* Headline on the left, the cab story told as a numbered
                sequence in a narrow right-hand margin — the story reads
                as a sequence here, not as a headline plus a card. The
                margin note sits lower than the headline, on purpose. */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-7">
              <m.h1
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: easings.premium }}
                className="text-[44px] sm:text-6xl font-light tracking-tight text-text leading-[1.05] max-w-[560px]"
              >
                The cab was ₹1,200.{' '}
                <span className="text-text-muted">Diya paid.</span>{' '}
                Everyone else forgot.
              </m.h1>

              <m.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.08, ease: easings.premium }}
                className="text-sm sm:text-base text-text-muted max-w-md leading-relaxed mt-6"
              >
                Expense Splitter writes every shared bill down the moment it happens —
                who paid, who owes what, and how much is left. Then it sends each person
                their own statement on WhatsApp, so the group chat can go back to arguing
                about dinner.
              </m.p>

              <m.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.14, ease: easings.premium }}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mt-8"
              >
                <Link to={user ? '/dashboard' : '/register'} className="w-full sm:w-auto">
                  <Button size="lg" variant="primary" fullWidth iconRight={<ArrowRight className="w-4 h-4" />}>
                    {user ? 'Go to Dashboard' : 'Start splitting'}
                  </Button>
                </Link>
              </m.div>

              <span className="block h-px w-24 bg-border mt-8" aria-hidden="true" />
              </div>

              {/* Margin note: the cab story, step by step. */}
              <m.aside
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2, ease: easings.premium }}
                className="lg:col-span-4 lg:col-start-9 lg:pt-24"
              >
                <ol className="space-y-4">
                  {[
                    { step: '01', text: 'Diya paid ₹1,200 for the cab.' },
                    { step: '02', text: 'Everyone else forgot.' },
                    { step: '03', text: 'The ledger didn\u2019t.' },
                  ].map((item) => (
                    <li key={item.step} className="flex items-baseline gap-3">
                      <span className="font-mono text-xs text-text-muted shrink-0">{item.step}</span>
                      <span className="text-sm text-text leading-relaxed">{item.text}</span>
                    </li>
                  ))}
                </ol>
                {!user && (
                  <p className="text-xs text-text-muted mt-6 pt-4 border-t border-border/60">
                    Free to start. Your roommates don&rsquo;t need an account.
                  </p>
                )}
              </m.aside>
            </div>

            {/* Long white pill strip — the real features. Shortened and
                left-aligned under the headline instead of stretched
                full-width, so it reads as placed, not as a bar. */}
            <m.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.22, ease: easings.premium }}
              className="neu-raised-lg mt-14 rounded-full px-2 py-2 flex items-center gap-1 overflow-x-auto no-scrollbar max-w-3xl"
            >
              {HERO_STRIP.map((item) => {
                const Icon = item.icon;
                return (
                  <span
                    key={item.label}
                    className="flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium text-text-muted whitespace-nowrap shrink-0"
                  >
                    <Icon className="w-4 h-4 text-accent" aria-hidden="true" />
                    {item.label}
                  </span>
                );
              })}
            </m.div>

            {/* Wide water surface anchoring the bottom of the hero:
                three drops fall in sequence and big rings sweep across
                the whole width. Offset to the right on large screens —
                the pond sits under the margin note, not centred under
                the headline — so it never crowds the headline or the
                CTA, on any screen. */}
            <div
              aria-hidden="true"
              className="neu-inset mt-10 sm:mt-12 h-[180px] sm:h-[260px] lg:h-[300px] overflow-hidden rounded-[28px] lg:ml-20"
            >
              <RippleRings
                size={720}
                rings={5}
                drops={[0.18, 0.5, 0.82]}
                bold
                cycle={6}
                cover
                className="h-full w-full"
              />
            </div>
          </div>
        </section>

        {/* Split simulator — a real split, not a screenshot. The section
            breathes wider than the hero (max-w-7xl) and the simulator
            sits on the left, seven columns wide, while the heading
            rides a narrow right-hand rail dropped a little lower —
            the tool is the star, the words just stand beside it. */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 scroll-mt-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <m.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.4, ease: easings.premium }}
            className="space-y-2 order-2 lg:order-2 lg:col-span-4 lg:col-start-9 lg:pt-12"
          >
            <h2 className="text-2xl sm:text-3xl font-light text-text tracking-tight leading-[1.15]">
              One bill in, the maths done.
            </h2>
            <p className="text-sm text-text-muted leading-relaxed">
              Type an amount, tap the people, add it. That&rsquo;s a real split,
              not a screenshot.
            </p>
          </m.div>

          {/* Scroll-linked transform on the OUTER wrapper, entrance
              animation on the INNER one: both drove `y` on the same
              element before, so the scroll value took over after the
              entrance and the simulator jumped. */}
          <m.div
            style={{ y: previewY, scale: previewScale }}
            className="scroll-mt-24 order-1 lg:order-1 lg:col-span-7"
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
          </div>
        </section>

        {/* WhatsApp statement — the quiet moment: a narrower section
            (max-w-5xl) with tighter spacing, the phone on the LEFT
            this time, and the copy on the right dropped lower, so the
            two columns are staggered instead of sitting level. */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 scroll-mt-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <m.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4, ease: easings.premium }}
              className="space-y-4 order-2 lg:order-2 lg:col-span-6 lg:col-start-7 lg:mt-20"
            >
              <span className="text-xs font-medium text-text-muted flex items-center gap-2">
                <MessageCircle className="w-4 h-4" />
                Statements
              </span>
              <h2 className="text-2xl sm:text-3xl font-light text-text tracking-tight leading-[1.15]">
                No one opens a spreadsheet to check what they owe.
              </h2>
              <p className="text-sm sm:text-base text-text-muted leading-relaxed max-w-lg">
                Diya doesn&rsquo;t log in anywhere. She gets a message with her numbers
                and nothing else. When a bill changes, the statement updates and goes
                out again.
              </p>
              <ul className="space-y-2.5 pt-1">
                {[
                  'Each person sees only their own share — never anyone else’s.',
                  'No account needed for roommates. The message is the whole thing.',
                  'Send it again any time a bill moves. The numbers are always current.',
                ].map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-sm text-text">
                    <span className="mt-2 w-1.5 h-1.5 rounded-full bg-accent shrink-0" aria-hidden="true" />
                    {point}
                  </li>
                ))}
              </ul>
            </m.div>

            <m.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, ease: easings.premium }}
              className="order-1 lg:order-1 lg:col-span-5"
            >
              <WhatsAppStatement />
            </m.div>
          </div>
        </section>

        {/* Per-person breakdown — ledger rows, not cards. The heading
            is a narrow left rail and the ledger takes the wide right
            eight columns, the mirror image of the simulator section
            above it, so the two big tools don't repeat each other. */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 scroll-mt-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <m.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.4, ease: easings.premium }}
            className="space-y-2 order-2 lg:order-1 lg:col-span-4"
          >
            <span className="text-xs font-medium text-text-muted flex items-center gap-2">
              <Rows3 className="w-4 h-4" />
              Per person
            </span>
            <h2 className="text-2xl sm:text-3xl font-light text-text tracking-tight leading-[1.15]">
              One row per person. The maths is already done.
            </h2>
            <p className="text-sm text-text-muted max-w-xl leading-relaxed">
              Flat 402, November. Four bills, three people, no calculator.
              Aarav paid the most, so the ledger says the others owe him — not the
              other way round.
            </p>
          </m.div>

          <m.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: easings.premium }}
            className="order-1 lg:order-2 lg:col-span-8"
          >
            <PersonBreakdown />
          </m.div>
          </div>
        </section>

        {/* Proof — staggered stats on real Flat 402 figures. */}
        <ProofSection />

        {/* Built for still water — the feature section, uneven grid. */}
        <FeaturesSection />

      </main>

      {/* Footer — the page ends properly: closing pill, brand row, slim
          bottom row, then the giant wordmark cropped by the bottom edge.
          No section nav links anywhere in it. */}
      <footer className="pt-16 sm:pt-20">
        {/* Closing — a huge raised pill bar, narrower than the page
            and left-aligned: it ends the page on one side, not
            centred like every other block. */}
        <div className="max-w-4xl px-4 sm:px-6">
          <m.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5, ease: easings.premium }}
            className="neu-raised-lg rounded-full px-6 sm:px-10 py-8 sm:py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6"
          >
            <p className="text-2xl sm:text-3xl font-light leading-[1.15] tracking-tight">
              <span className="block text-text">Still water.</span>
              <span className="block text-text-muted">Every bill settled.</span>
            </p>
            <Link to={user ? '/dashboard' : '/register'} className="shrink-0">
              <Button size="lg" variant="primary" iconRight={<ArrowRight className="w-4 h-4" />}>
                {user ? 'Go to Dashboard' : 'Start splitting'}
              </Button>
            </Link>
          </m.div>
        </div>

        {/* Brand row — logo, and the line it is made for. */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-10 flex flex-col sm:flex-row items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2">
            <span className="text-ink">
              <RippleMark size={24} />
            </span>
            <span className="font-semibold text-base tracking-tight text-text lowercase">
              expense splitter
            </span>
          </Link>
          <p className="text-xs text-text-muted text-center sm:text-right">
            Made for roommates, flatmates and trip groups.
          </p>
        </div>

        {/* Slim bottom row — copyright, a small human touch, back to top. */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-text-muted border-t border-border/60">
          <span>Expense Splitter © {new Date().getFullYear()}</span>
          <span>No spreadsheets were harmed.</span>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="neu-btn px-4 py-2 min-h-[44px] text-xs font-medium text-text cursor-pointer"
          >
            Back to top ↑
          </button>
        </div>

        {/* Giant tone-on-tone wordmark, cropped by the bottom edge.
            NOTE: the faintness is element `opacity`, not a colour
            opacity modifier on the text colour — Tailwind silently
            drops opacity modifiers for colours defined as a plain
            CSS variable (no alpha-value placeholder), so the old
            modifier class rendered the wordmark solid #111111.
            `opacity-[0.09]` always applies.
            Sizing is one line on purpose: at 17vw the phrase wrapped
            to two lines, and `translate-y-[30%]` then pushed the first
            visible ink ~160px below the bottom row, leaving a dead
            band of empty page. At 12vw the phrase fits on one line
            (~84vw wide), there is no translate, and a small negative
            top margin pulls the ink up so the letters start right
            under the bottom row and are cropped by the page edge. */}
        <div aria-hidden="true" className="overflow-hidden select-none">
          <p className="text-center font-bold tracking-tight leading-[0.72] text-[12vw] whitespace-nowrap text-text opacity-[0.09] -mt-[0.1em] lowercase">
            expense splitter
          </p>
        </div>
      </footer>
    </div>
  );
}
