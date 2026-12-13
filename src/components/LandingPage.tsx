import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  FileCheck2,
  FileSearch,
  FileText,
  GitCompare,
  HelpCircle,
  Layers,
  Loader2,
  Mail,
  MessageSquareMore,
  Moon,
  Send,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { submitContactInquiry } from '../services/firestoreService';
import type { UserSettings } from '../types/briefready';
import { BriefReadyMark } from './AppShell';

type PublicPageTab =
  | 'home'
  | 'features'
  | 'how-it-works'
  | 'about'
  | 'contact'
  | 'faq'
  | 'privacy'
  | 'terms';

interface LandingPageProps {
  projectCount: number;
  userSettings: UserSettings;
  onToggleTheme: () => void;
  onOpenAuthModal: (mode?: 'signin' | 'signup') => void;
  onStartAnalyzing: () => void;
  onOpenBriefReview: () => void;
  onOpenDashboard: () => void;
  onTryExample: () => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

const PREVIEW_TABS = {
  confirmed: [
    {
      title: 'Online Product Catalog & Cart',
      evidence: '"Customers should be able to browse categories, view product sizes and colors, add items to a cart"',
      status: 'Verbatim Verified',
    },
    {
      title: 'Admin Product & Order Dashboard',
      evidence: '"I also need an admin dashboard to upload products and track orders."',
      status: 'Verbatim Verified',
    },
  ],
  unclear: [
    {
      title: '"It should be fast and user-friendly."',
      issue: 'Subjective quality adjectives without latency targets or accessibility criteria.',
      priority: 'Medium Risk',
    },
    {
      title: '"Complete it as soon as possible."',
      issue: 'Open-ended urgency with no concrete launch milestone or phase cutoff.',
      priority: 'High Risk',
    },
  ],
  missing: [
    {
      title: 'Payment Gateway & Currency Rules',
      reason: 'Not mentioned in the original request. Needed before checkout architecture.',
    },
    {
      title: 'Project Budget & Target Launch Date',
      reason: 'Not mentioned in the original request. Needed to size Phase 1 MVP scope.',
    },
  ],
};

const SIX_STEPS = [
  {
    step: '01',
    title: 'Paste Request or Upload Document',
    desc: 'Drop an unstructured client email, chat log, PDF, or DOCX specification into the workspace.',
  },
  {
    step: '02',
    title: 'Structured AI Extraction',
    desc: 'Gemini analyzes the brief against strict JSON schemas without fabricating unstated decisions.',
  },
  {
    step: '03',
    title: 'Independent Verbatim Verification',
    desc: 'Our backend verifies every confirmed quote verbatim against the source text, downgrading unverified claims.',
  },
  {
    step: '04',
    title: 'Classify Confirmed, Unclear & Missing',
    desc: 'Trace every requirement in Evidence Explorer and isolate contradictions or hidden scope creep.',
  },
  {
    step: '05',
    title: 'Clarify with Targeted Client Q&A',
    desc: 'Capture stakeholder answers separately from original text and re-analyze to generate immutable versions.',
  },
  {
    step: '06',
    title: 'Export Client & Developer Briefs',
    desc: 'Publish A4 PDF, Word DOCX, Markdown, or print-ready briefs across 5 specialized document views.',
  },
];

const FAQS = [
  {
    q: 'How does BriefReady prevent AI hallucinations in client briefs?',
    a: 'Every Confirmed requirement must cite an exact verbatim substring from the submitted client text. Our Node.js backend verifies that quote character-for-character and automatically downgrades unverified claims to Unclear.',
  },
  {
    q: 'What happens when budget, deadline, or tech stack are not mentioned?',
    a: 'BriefReady never invents missing business decisions. Omitted constraints are surfaced as Missing Requirements with "Not mentioned in the original request." and paired with prioritized Client Questions.',
  },
  {
    q: 'Can we re-run analysis after receiving client replies?',
    a: 'Yes. Client answers are stored separately from the original request so audit history stays intact. Clicking Re-Analyze creates an immutable new version snapshot and recalculates the 6-dimension Readiness Score.',
  },
  {
    q: 'What export formats are supported in Document Studio?',
    a: 'BriefReady generates real A4 PDF documents, Microsoft Word (.docx) files, clean Markdown specs, and browser A4 print layouts across 5 report modes.',
  },
];

export function LandingPage({
  projectCount,
  userSettings,
  onToggleTheme,
  onOpenAuthModal,
  onStartAnalyzing,
  onOpenBriefReview,
  onOpenDashboard,
  onTryExample,
  onNotify,
}: LandingPageProps) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<PublicPageTab>('home');
  const [previewTab, setPreviewTab] = useState<'confirmed' | 'unclear' | 'missing'>('confirmed');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Contact form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactOrg, setContactOrg] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactBusy, setContactBusy] = useState(false);
  const [contactSent, setContactSent] = useState(false);

  const navigateTab = (tab: PublicPageTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (contactName.trim().length < 2 || !contactEmail.includes('@') || contactMessage.trim().length < 10) {
      onNotify('error', 'Please fill out your name, valid email, subject, and a message of at least 10 characters.');
      return;
    }
    setContactBusy(true);
    try {
      await submitContactInquiry({
        name: contactName.trim(),
        email: contactEmail.trim(),
        organization: contactOrg.trim(),
        subject: contactSubject.trim() || 'BriefReady Inquiry',
        message: contactMessage.trim(),
      });
      setContactSent(true);
      setContactName('');
      setContactEmail('');
      setContactOrg('');
      setContactSubject('');
      setContactMessage('');
      onNotify('success', 'Inquiry submitted. Thank you for contacting BriefReady.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Unable to send inquiry right now.');
    } finally {
      setContactBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#090D16] text-slate-900 dark:text-slate-100">
      {/* Clean Single-Row Enterprise Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#090D16]/95 backdrop-blur-xs">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigateTab('home')}
            className="flex items-center gap-2.5 font-display text-base font-bold tracking-tight text-slate-900 dark:text-white cursor-pointer shrink-0"
          >
            <BriefReadyMark className="h-7 w-7" />
            <span>BriefReady</span>
          </button>

          <nav className="hidden md:flex items-center gap-1" aria-label="Primary website navigation">
            {(
              [
                ['home', 'Home'],
                ['features', 'Features'],
                ['how-it-works', 'How It Works'],
                ['about', 'About'],
                ['contact', 'Contact'],
              ] as Array<[PublicPageTab, string]>
            ).map(([tabId, label]) => (
              <button
                key={tabId}
                type="button"
                onClick={() => navigateTab(tabId)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === tabId
                    ? 'text-[#2447A8] dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                userSettings.theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'
              }
              title={
                userSettings.theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'
              }
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {userSettings.theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-700" />
              )}
            </button>

            {user ? (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="br-btn-primary px-4 py-2 text-xs sm:text-sm"
              >
                <span>Open Workspace</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onOpenAuthModal('signin')}
                  className="br-btn-secondary px-3.5 py-2 text-xs sm:text-sm"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuthModal('signup')}
                  className="br-btn-primary px-3.5 py-2 text-xs sm:text-sm"
                >
                  <span>Get Started</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {activeTab === 'home' && (
          <>
            {/* Hero Section */}
            <section className="border-b border-slate-200 dark:border-slate-800 bg-gradient-to-b from-slate-50 to-white dark:from-[#0D1422] dark:to-[#090D16]">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                <div className="lg:col-span-6 space-y-6">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#2447A8] dark:text-blue-400">
                    AI-Powered Requirement Clarification Platform
                  </p>

                  <h1 className="font-display text-3xl sm:text-4xl lg:text-[44px] font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.15] text-balance">
                    Turn Unclear Project Requests Into Actionable Project Briefs.
                  </h1>

                  <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                    Convert informal client messages into verified requirements, surface missing
                    budget or scope details, generate targeted clarification questions, and export
                    structured client and developer briefs.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={onStartAnalyzing}
                      className="br-btn-primary px-5 py-3 text-sm"
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>Start Analyzing</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateTab('features')}
                      className="br-btn-secondary px-5 py-3 text-sm"
                    >
                      <span>Explore Features</span>
                    </button>

                    <button
                      type="button"
                      onClick={onOpenBriefReview}
                      className="text-sm font-semibold text-[#2447A8] dark:text-blue-400 hover:underline px-2 py-2 cursor-pointer"
                    >
                      Try 6-Step Brief Review
                    </button>
                  </div>

                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600 dark:text-slate-400">
                    <span>Verbatim Evidence Verification</span>
                    <span>·</span>
                    <span>PDF, DOCX &amp; Markdown Export</span>
                    <span>·</span>
                    <span>{projectCount > 0 ? `${projectCount} Active Workspace Briefs` : 'Built for Agencies & Product Teams'}</span>
                  </div>
                </div>

                {/* Interactive Product Preview */}
                <div className="lg:col-span-6">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111927] shadow-lg overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                          Interactive Brief Audit Preview
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Input: &ldquo;I need a modern clothing website. Fast, user-friendly, ASAP.&rdquo;
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={onTryExample}
                        className="text-xs font-semibold text-[#2447A8] dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        Load Sample in Studio →
                      </button>
                    </div>

                    <div className="px-5 pt-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
                      {(
                        [
                          ['confirmed', 'Confirmed (2)', 'emerald'],
                          ['unclear', 'Unclear (2)', 'amber'],
                          ['missing', 'Missing (2)', 'red'],
                        ] as const
                      ).map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setPreviewTab(key)}
                          className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                            previewTab === key
                              ? 'border-[#2447A8] dark:border-blue-400 text-[#2447A8] dark:text-blue-400'
                              : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    <div className="p-5 space-y-3 min-h-[248px]">
                      {previewTab === 'confirmed' &&
                        PREVIEW_TABS.confirmed.map((item) => (
                          <div
                            key={item.title}
                            className="rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/25 p-3.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                <span>{item.title}</span>
                              </p>
                              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                                {item.status}
                              </span>
                            </div>
                            <p className="mt-1.5 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                              Evidence: {item.evidence}
                            </p>
                          </div>
                        ))}

                      {previewTab === 'unclear' &&
                        PREVIEW_TABS.unclear.map((item) => (
                          <div
                            key={item.title}
                            className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/25 p-3.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-bold text-slate-900 dark:text-white">
                                {item.title}
                              </p>
                              <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                                {item.priority}
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                              {item.issue}
                            </p>
                          </div>
                        ))}

                      {previewTab === 'missing' &&
                        PREVIEW_TABS.missing.map((item) => (
                          <div
                            key={item.title}
                            className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/50 dark:bg-red-950/25 p-3.5"
                          >
                            <p className="text-xs font-bold text-slate-900 dark:text-white">
                              {item.title}
                            </p>
                            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                              {item.reason}
                            </p>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Core Capabilities */}
            <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#2447A8] dark:text-blue-400">
                  Core Capabilities
                </p>
                <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                  Built to eliminate guesswork before engineering starts
                </h2>
              </div>

              <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[
                  {
                    icon: ShieldCheck,
                    title: 'Verbatim Evidence Enforcement',
                    desc: 'Every confirmed requirement is verified character-for-character against the raw client text on the backend. Unverified claims are automatically downgraded.',
                  },
                  {
                    icon: FileSearch,
                    title: 'Evidence Explorer & Manual Override',
                    desc: 'Inspect raw client requests side-by-side with extracted items, jump straight to matched sentences, and override classifications with audit tracking.',
                  },
                  {
                    icon: MessageSquareMore,
                    title: 'Targeted Clarification Q&A',
                    desc: 'Automatically prioritize missing budget, timeline, integration, and security questions—and re-analyze answers into new version snapshots.',
                  },
                  {
                    icon: Layers,
                    title: 'Contradiction & Scope Creep Radar',
                    desc: 'Detect conflicting client statements early and separate Phase 1 MVP essentials from late-phase scope additions.',
                  },
                  {
                    icon: GitCompare,
                    title: 'Immutable Version History',
                    desc: 'Compare initial raw analysis against post-clarification versions and monitor 6-criteria Readiness Score improvements over time.',
                  },
                  {
                    icon: FileText,
                    title: '5-Mode Document Studio',
                    desc: 'Export Client Project Briefs, Developer Technical Specs, Full Reports, Requirement Checklists, and Clarification Packs in PDF, DOCX, or Markdown.',
                  },
                ].map((feat) => {
                  const Icon = feat.icon;
                  return (
                    <div key={feat.title} className="br-card p-6 space-y-3">
                      <div className="h-10 w-10 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-[#2447A8] dark:text-blue-400 flex items-center justify-center">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {feat.title}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {feat.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 6-Step Workflow Strip */}
            <section className="border-y border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1422] py-16">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#2447A8] dark:text-blue-400">
                      6-Step Clarification Workflow
                    </p>
                    <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                      From messy message to signed-off specification
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTab('how-it-works')}
                    className="text-sm font-semibold text-[#2447A8] dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    Read detailed process →
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {SIX_STEPS.map((st) => (
                    <div key={st.step} className="br-card p-5 space-y-2">
                      <span className="font-mono text-xs font-bold text-[#2447A8] dark:text-blue-400">
                        STEP {st.step}
                      </span>
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {st.title}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {st.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* FAQ Preview + CTA */}
            <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 space-y-8">
              <div className="text-center">
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  Frequently Asked Questions
                </h2>
              </div>

              <div className="space-y-3">
                {FAQS.map((faq, idx) => (
                  <div key={faq.q} className="br-card overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(openFaqIdx === idx ? null : idx)}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                    >
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">
                        {faq.q}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 text-slate-500 transition-transform ${
                          openFaqIdx === idx ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {openFaqIdx === idx && (
                      <div className="px-5 pb-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800 pt-3">
                        {faq.a}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {activeTab === 'features' && (
          <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-14 space-y-10">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2447A8] dark:text-blue-400">
                Platform Features
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
                Complete Requirement Engineering &amp; Documentation Suite
              </h1>
              <p className="text-base text-slate-600 dark:text-slate-300">
                Every workflow in BriefReady is engineered for evidence truthfulness, clarity across
                stakeholders, and production-ready exports.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                {
                  title: 'Evidence-Verified Requirement Classification',
                  points: [
                    'Separates Confirmed, Unclear, and Missing requirements automatically.',
                    'Server-side substring verification rejects fabricated or paraphrased evidence.',
                    'Side-by-side Evidence Explorer with Jump-to-Source highlighting.',
                  ],
                },
                {
                  title: '6-Criteria Specification Readiness Score',
                  points: [
                    'Evaluates Objective, Requirement, Scope, Deadline, Budget, and Technical Clarity.',
                    'Updates dynamically when client clarification answers are re-analyzed.',
                    'Prevents overly optimistic scoping on vague 1-sentence requests.',
                  ],
                },
                {
                  title: 'Multi-Format Document Ingestion & AI Chat',
                  points: [
                    'Extract text cleanly from PDF, DOCX, TXT, and Markdown uploads up to 10 MB.',
                    'Supports English, Hindi, Hinglish, and Bilingual stakeholder outputs.',
                    'Ask the grounded AI Business Analyst about risks, APIs, or milestones.',
                  ],
                },
                {
                  title: '5-Mode Document Studio & Cloud Sync',
                  points: [
                    'Client Brief, Developer Spec, Full Analysis, Checklist, and Clarification Report.',
                    'Real A4 PDF, Microsoft Word DOCX, Markdown, and print-ready layouts.',
                    'Firebase Authentication & Cloud Firestore isolation per user workspace.',
                  ],
                },
              ].map((card) => (
                <div key={card.title} className="br-card p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {card.title}
                  </h2>
                  <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                    {card.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={onStartAnalyzing} className="br-btn-primary px-5 py-2.5 text-sm">
                <span>Launch Workspace</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button type="button" onClick={onOpenBriefReview} className="br-btn-secondary px-5 py-2.5 text-sm">
                <FileCheck2 className="h-4 w-4" />
                <span>Open 6-Step Brief Review</span>
              </button>
            </div>
          </section>
        )}

        {activeTab === 'how-it-works' && (
          <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-14 space-y-10">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2447A8] dark:text-blue-400">
                Methodology
              </p>
              <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
                How BriefReady Works
              </h1>
              <p className="text-base text-slate-600 dark:text-slate-300">
                A deterministic 6-step loop combining structured LLM analysis with independent
                evidence validation.
              </p>
            </div>

            <div className="space-y-4">
              {SIX_STEPS.map((st) => (
                <div key={st.step} className="br-card p-6 flex flex-col sm:flex-row gap-4 items-start">
                  <span className="font-mono text-sm font-bold text-[#2447A8] dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-3 py-1.5 rounded-lg shrink-0">
                    Step {st.step}
                  </span>
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {st.title}
                    </h2>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {st.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'about' && (
          <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-14 space-y-10">
            <div className="space-y-3 max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2447A8] dark:text-blue-400">
                About BriefReady
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
                Turn Vague Requests Into Clear Project Briefs.
              </h1>
              <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                BriefReady was built for <strong>CodeEncoders Hackathon – Round 2: Functional Product Development</strong> to solve one of software engineering&apos;s costliest failure modes: ambiguous, incomplete client requests turning into misscoped builds.
              </p>
            </div>

            <div className="br-card p-6 sm:p-8 space-y-6">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-[#2447A8] dark:text-blue-400 flex items-center justify-center">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Team 404 Brain Not Found
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    CodeEncoders Hackathon · Round 2 Functional Product Development
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-5 space-y-1.5">
                  <p className="text-base font-bold text-slate-900 dark:text-white">
                    Akash Thakare
                  </p>
                  <p className="text-xs font-semibold text-[#2447A8] dark:text-blue-400">
                    Team Leader and AI &amp; Backend Lead
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 pt-1 leading-relaxed">
                    Architected the Node.js API, Zod &amp; verbatim evidence verification engine,
                    Firebase security architecture, and A4 PDF/DOCX export pipelines.
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-5 space-y-1.5">
                  <p className="text-base font-bold text-slate-900 dark:text-white">
                    Sarthak Nagpure
                  </p>
                  <p className="text-xs font-semibold text-[#2447A8] dark:text-blue-400">
                    Frontend &amp; Product Lead
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 pt-1 leading-relaxed">
                    Designed the enterprise Light &amp; Dark design system, Evidence Explorer,
                    clarification Q&amp;A workflow, and interactive Document Studio experience.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'contact' && (
          <section className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-14 space-y-8">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2447A8] dark:text-blue-400">
                Contact Us
              </p>
              <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
                Get in touch with the BriefReady team
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Have feedback, partnership questions, or enterprise onboarding requests? Send us a
                message below.
              </p>
            </div>

            {contactSent ? (
              <div className="br-card p-8 text-center space-y-3">
                <CheckCircle2 className="h-10 w-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Message Received
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                  Your inquiry has been securely saved. Thank you for reaching out to BriefReady.
                </p>
                <button
                  type="button"
                  onClick={() => setContactSent(false)}
                  className="br-btn-secondary px-4 py-2 text-sm mt-2"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="br-card p-6 sm:p-8 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="br-label" htmlFor="contact-name">
                      Full Name *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={120}
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="Your name"
                      className="br-input"
                    />
                  </div>
                  <div>
                    <label className="br-label" htmlFor="contact-email">
                      Email Address *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      maxLength={254}
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="br-input"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="br-label" htmlFor="contact-org">
                      Organization (Optional)
                    </label>
                    <input
                      id="contact-org"
                      type="text"
                      maxLength={160}
                      value={contactOrg}
                      onChange={(e) => setContactOrg(e.target.value)}
                      placeholder="Agency or company name"
                      className="br-input"
                    />
                  </div>
                  <div>
                    <label className="br-label" htmlFor="contact-subject">
                      Subject *
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      required
                      minLength={2}
                      maxLength={200}
                      value={contactSubject}
                      onChange={(e) => setContactSubject(e.target.value)}
                      placeholder="Product inquiry or feedback"
                      className="br-input"
                    />
                  </div>
                </div>

                <div>
                  <label className="br-label" htmlFor="contact-message">
                    Message *
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    required
                    minLength={10}
                    maxLength={4000}
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    placeholder="Tell us how we can help..."
                    className="br-input"
                  />
                </div>

                <button
                  type="submit"
                  disabled={contactBusy}
                  className="br-btn-primary px-5 py-2.5 text-sm"
                >
                  {contactBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  <span>{contactBusy ? 'Submitting...' : 'Submit Inquiry'}</span>
                </button>
              </form>
            )}
          </section>
        )}

        {activeTab === 'faq' && (
          <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-14 space-y-6">
            <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
              <HelpCircle className="h-7 w-7 text-[#2447A8] dark:text-blue-400" />
              <span>Frequently Asked Questions</span>
            </h1>
            <div className="space-y-3">
              {FAQS.map((faq) => (
                <div key={faq.q} className="br-card p-5 space-y-2">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">{faq.q}</h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{faq.a}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'privacy' && (
          <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-14 space-y-5">
            <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
              Privacy Policy
            </h1>
            <div className="br-card p-6 space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <p>
                BriefReady stores authenticated workspace briefs, version snapshots, and export logs
                strictly scoped to your Firebase Authentication UID inside Cloud Firestore. Other
                users cannot access, query, or modify your projects.
              </p>
              <p>
                Submitted project texts are sent over HTTPS to our backend solely to run structured
                AI analysis and document formatting. API keys never leave the server environment.
              </p>
              <p>
                You can delete any individual project or clear your workspace history at any time
                from Settings &gt; Account.
              </p>
            </div>
          </section>
        )}

        {activeTab === 'terms' && (
          <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-14 space-y-5">
            <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white">
              Terms of Service
            </h1>
            <div className="br-card p-6 space-y-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <p>
                BriefReady is an AI-assisted requirement clarification and documentation platform.
                Readiness scores and technical recommendations are advisory aids and should be
                reviewed by qualified engineering and client stakeholders before commercial sign-off.
              </p>
              <p>
                You retain full ownership of all project inputs, clarifications, and exported PDF,
                DOCX, or Markdown documents created in your workspace.
              </p>
            </div>
          </section>
        )}
      </main>

      {/* Complete Working Corporate Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B101B]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="col-span-2 md:col-span-1 space-y-3">
            <div className="flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-white">
              <BriefReadyMark className="h-6 w-6" />
              <span>BriefReady</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Turn Vague Requests Into Clear Project Briefs. Built by Team 404 Brain Not Found for
              CodeEncoders Hackathon.
            </p>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Product
            </p>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              <li>
                <button type="button" onClick={() => navigateTab('features')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                  Features
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigateTab('how-it-works')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                  How It Works
                </button>
              </li>
              <li>
                <button type="button" onClick={onOpenBriefReview} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                  6-Step Brief Review
                </button>
              </li>
              <li>
                <button type="button" onClick={onStartAnalyzing} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                  Start Analyzing
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Company
            </p>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              <li>
                <button type="button" onClick={() => navigateTab('about')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                  About Us &amp; Team
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigateTab('contact')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer inline-flex items-center gap-1">
                  <Mail className="h-3 w-3" />
                  <span>Contact Us</span>
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigateTab('faq')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                  FAQ
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Legal
            </p>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              <li>
                <button type="button" onClick={() => navigateTab('privacy')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigateTab('terms')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
                  Terms of Service
                </button>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-200 dark:border-slate-800 py-4 text-center text-xs text-slate-500 dark:text-slate-400">
          © {new Date().getFullYear()} BriefReady · Team 404 Brain Not Found · CodeEncoders Hackathon
        </div>
      </footer>
    </div>
  );
}
