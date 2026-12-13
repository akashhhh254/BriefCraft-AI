import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  FileCheck2,
  FileSearch,
  FileText,
  HelpCircle,
  Layers,
  Menu,
  MessageSquareMore,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  X,
} from 'lucide-react';

export type PublicSitePage =
  | 'home'
  | 'about'
  | 'contact'
  | 'documentation'
  | 'help'
  | 'faq'
  | 'privacy'
  | 'terms';

interface LandingPageProps {
  onStartAnalyzing: () => void;
  onOpenBriefReview: () => void;
  onOpenDashboard: () => void;
  onTryExample: () => void;
  projectCount: number;
}

const PREVIEW_TABS = [
  { id: 'overview', label: 'Project Overview' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'missing', label: 'Missing Info' },
  { id: 'questions', label: 'Client Questions' },
  { id: 'brief', label: 'Final Brief' },
] as const;

const TRUST_PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Reduce project misunderstandings',
    description:
      'Separate verified client statements from subjective interpretations before estimates, timelines, or contracts are finalized.',
  },
  {
    icon: FileSearch,
    title: 'Identify missing requirements',
    description:
      'Surface omitted payment rules, user permissions, compliance obligations, hosting preferences, and delivery constraints early.',
  },
  {
    icon: Clock,
    title: 'Save time during client discussions',
    description:
      'Replace scattered email threads with prioritized, non-repetitive discovery questions sorted by project risk.',
  },
  {
    icon: Target,
    title: 'Improve project clarity',
    description:
      'Align stakeholders, product leads, and engineering teams around measurable acceptance criteria and clear Phase 1 boundaries.',
  },
  {
    icon: FileCheck2,
    title: 'Generate structured project briefs',
    description:
      'Produce editable executive summaries, deliverable checklists, and export-ready specifications in minutes.',
  },
];

const CORE_FEATURES = [
  {
    icon: Sparkles,
    title: 'AI Project Request Analysis',
    description:
      'Transform informal client messages, meeting notes, or uploaded PDF/DOCX documents into structured requirement audits.',
  },
  {
    icon: CheckCircle2,
    title: 'Confirmed Requirements Extraction',
    description:
      'Isolate explicitly stated deliverables backed by verbatim quote matching against the original client request.',
  },
  {
    icon: AlertTriangle,
    title: 'Missing Information Detection',
    description:
      'Automatically flag omitted technical, operational, budget, and timeline parameters expected for your project domain.',
  },
  {
    icon: MessageSquareMore,
    title: 'Client Questions Generation',
    description:
      'Generate focused, risk-ranked clarification questions ready to copy and send directly to clients for sign-off.',
  },
  {
    icon: Layers,
    title: 'Structured Project Brief Generation',
    description:
      'Compile editable project summaries, interactive deliverable checklists, assumptions, and clear scope boundaries.',
  },
  {
    icon: Download,
    title: 'Download and Export Options',
    description:
      'Export dual-audience Client Briefs and Developer Technical Specifications as A4 PDF, editable DOCX, Markdown, or print.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Submit Project Request',
    description:
      'Paste raw client emails, chat transcripts, or upload PDF and Word specification files in English or Hindi.',
  },
  {
    step: '02',
    title: 'AI Analyzes Requirements',
    description:
      'BriefReady evaluates every sentence, verifying explicit commitments against the original source text.',
  },
  {
    step: '03',
    title: 'Identify Missing Information',
    description:
      'Uncover subjective phrases, contradictions, omitted scope details, and risk-prioritized client questions.',
  },
  {
    step: '04',
    title: 'Generate Structured Project Brief',
    description:
      'Refine deliverables in an editable brief workspace and copy or export publication-grade A4 PDF and DOCX files.',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Does BriefReady invent missing project details such as budget or deadlines?',
    a: 'No. BriefReady strictly separates verified statements from missing information and assumptions. Whenever budget, timeline, integrations, or hosting rules are omitted from the client request, BriefReady flags them as missing and generates targeted clarification questions.',
  },
  {
    q: 'How does BriefReady verify confirmed requirements?',
    a: 'In the Brief Review workflow, our server-side validation engine checks every quoted evidence string verbatim against the original client input text. Any claim without an exact verbatim match is automatically downgraded to Unclear for manual review.',
  },
  {
    q: 'What document upload and export formats are supported?',
    a: 'You can upload PDF, DOCX, TXT, and Markdown files for automatic text extraction. BriefReady exports structured Client-Ready Briefs and Developer Technical Specifications in A4 PDF, editable DOCX, Markdown, and print-ready formats.',
  },
  {
    q: 'Does BriefReady store brief review requests permanently?',
    a: 'No. The 6-step Brief Review workflow processes client input ephemerally on the server without permanent retention. Projects saved inside the full workspace remain in your workspace storage and can be exported or cleared at any time.',
  },
  {
    q: 'Can teams collaborate across English and Hindi client requests?',
    a: 'Yes. BriefReady supports English, Hindi (Devanagari), Hinglish, and bilingual project inputs with proper Unicode typography across PDF and DOCX exports.',
  },
];

export function LandingPage({
  onStartAnalyzing,
  onOpenBriefReview,
  onOpenDashboard,
  onTryExample,
  projectCount,
}: LandingPageProps) {
  const [page, setPage] = useState<PublicSitePage>('home');
  const [activeNavKey, setActiveNavKey] = useState<'home' | 'features' | 'how-it-works' | 'about' | 'contact'>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [previewTab, setPreviewTab] = useState<(typeof PREVIEW_TABS)[number]['id']>('confirmed');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Contact form state with explicit validation
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactOrg, setContactOrg] = useState('');
  const [contactTopic, setContactTopic] = useState('Product Inquiry');
  const [contactMessage, setContactMessage] = useState('');
  const [contactErrors, setContactErrors] = useState<Record<string, string>>({});
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const navigateToSection = (sectionId: string, navKey: 'home' | 'features' | 'how-it-works') => {
    setPage('home');
    setActiveNavKey(navKey);
    setMobileMenuOpen(false);
    setTimeout(() => {
      if (sectionId === 'top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 30);
  };

  const navigateToPage = (nextPage: PublicSitePage) => {
    setPage(nextPage);
    if (nextPage === 'about') setActiveNavKey('about');
    else if (nextPage === 'contact') setActiveNavKey('contact');
    else setActiveNavKey('home');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleContactSubmit = (e: FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (contactName.trim().length < 2) {
      errors.name = 'Please enter your full name (at least 2 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
      errors.email = 'Please enter a valid work email address.';
    }
    if (contactMessage.trim().length < 15) {
      errors.message = 'Please include at least 15 characters describing your inquiry.';
    }
    setContactErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setContactSubmitted(true);
  };

  const resetContactForm = () => {
    setContactName('');
    setContactEmail('');
    setContactOrg('');
    setContactTopic('Product Inquiry');
    setContactMessage('');
    setContactErrors({});
    setContactSubmitted(false);
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      {/* Sticky Enterprise Header — Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8 h-16">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigateToSection('top', 'home')}
            className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#0F2942] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <svg
              className="h-7 w-7 shrink-0"
              viewBox="0 0 28 28"
              fill="none"
              aria-hidden="true"
            >
              <rect width="28" height="28" rx="6" fill="#0F2942" />
              <path
                d="M8.5 8.5H15.5C17.433 8.5 19 10.067 19 12C19 13.091 18.501 14.065 17.719 14.706C18.789 15.276 19.5 16.404 19.5 17.7C19.5 19.633 17.933 21 16 21H8.5V8.5Z"
                stroke="#FFFFFF"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              <path d="M8.5 14.5H16" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" />
            </svg>
            <span>BriefReady</span>
          </button>

          {/* Zone 2: 5 Clean Single-Line Navigation Links */}
          <nav
            aria-label="Main navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => navigateToSection('top', 'home')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                page === 'home' && activeNavKey === 'home'
                  ? 'border-[#0F2942] text-[#0F2942] font-semibold'
                  : 'border-transparent hover:text-[#0F2942]'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('features', 'features')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                page === 'home' && activeNavKey === 'features'
                  ? 'border-[#0F2942] text-[#0F2942] font-semibold'
                  : 'border-transparent hover:text-[#0F2942]'
              }`}
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('how-it-works', 'how-it-works')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                page === 'home' && activeNavKey === 'how-it-works'
                  ? 'border-[#0F2942] text-[#0F2942] font-semibold'
                  : 'border-transparent hover:text-[#0F2942]'
              }`}
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => navigateToPage('about')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                page === 'about'
                  ? 'border-[#0F2942] text-[#0F2942] font-semibold'
                  : 'border-transparent hover:text-[#0F2942]'
              }`}
            >
              About Us
            </button>
            <button
              type="button"
              onClick={() => navigateToPage('contact')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                page === 'contact'
                  ? 'border-[#0F2942] text-[#0F2942] font-semibold'
                  : 'border-transparent hover:text-[#0F2942]'
              }`}
            >
              Contact
            </button>
          </nav>

          {/* Zone 3: Single Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenDashboard}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F2942] px-4 py-2 text-sm font-semibold text-white hover:bg-[#163A5C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Get Started</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Responsive Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
            {[
              { label: 'Home', action: () => navigateToSection('top', 'home') },
              { label: 'Features', action: () => navigateToSection('features', 'features') },
              {
                label: 'How It Works',
                action: () => navigateToSection('how-it-works', 'how-it-works'),
              },
              { label: 'About Us', action: () => navigateToPage('about') },
              { label: 'Contact', action: () => navigateToPage('contact') },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.action}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0F2942] cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {page === 'home' && (
          <div className="animate-enter">
            {/* Hero Section */}
            <section className="bg-white border-b border-slate-200">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                  {/* Left: Value Proposition & CTAs */}
                  <div className="lg:col-span-6 space-y-6">
                    <p className="text-xs font-semibold tracking-wider uppercase text-[#0F2942]">
                      Enterprise Requirement Clarification Platform
                    </p>
                    <h1
                      className="font-display font-bold tracking-tight text-slate-900 leading-[1.1]"
                      style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
                    >
                      Turn Unclear Project Requests Into Clear Project Briefs.
                    </h1>
                    <p className="max-w-xl text-base sm:text-lg leading-relaxed text-slate-600">
                      BriefReady helps teams transform vague project requirements into structured,
                      actionable briefs using intelligent AI-powered analysis.
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={onStartAnalyzing}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#0F2942] px-6 py-3 text-sm font-semibold text-white hover:bg-[#163A5C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>Analyze a Project</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateToSection('features', 'features')}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#0F2942] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>Explore Features</span>
                      </button>
                      {projectCount > 0 && (
                        <button
                          type="button"
                          onClick={onOpenDashboard}
                          className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-medium text-[#0F2942] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <span>Workspace ({projectCount})</span>
                        </button>
                      )}
                    </div>

                    {/* Trust Indicators */}
                    <div className="pt-4 border-t border-slate-200/80 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                      <span>Verbatim Source Verification</span>
                      <span aria-hidden="true">·</span>
                      <span>Risk-Ranked Client Questions</span>
                      <span aria-hidden="true">·</span>
                      <span>A4 PDF &amp; DOCX Export</span>
                      <span aria-hidden="true">·</span>
                      <span>English &amp; Hindi Support</span>
                    </div>
                  </div>

                  {/* Right: Interactive Product Dashboard Preview */}
                  <div className="lg:col-span-6">
                    <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] shadow-sm overflow-hidden">
                      {/* Mock Browser / Workspace Chrome */}
                      <div className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#0F2942]">
                          <FileCheck2 className="h-4 w-4" />
                          <span>BriefReady Workspace Preview</span>
                        </div>
                        <button
                          type="button"
                          onClick={onOpenBriefReview}
                          className="text-xs font-semibold text-[#0F2942] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Try Brief Review →
                        </button>
                      </div>

                      {/* Segmented Preview Tabs */}
                      <div className="border-b border-slate-200 bg-white px-4 py-2 flex items-center gap-1 overflow-x-auto">
                        {PREVIEW_TABS.map((tab) => {
                          const active = previewTab === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setPreviewTab(tab.id)}
                              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                active
                                  ? 'bg-[#0F2942] text-white'
                                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                              }`}
                            >
                              {tab.label}
                            </button>
                          );
                        })}
                      </div>

                      {/* Preview Body */}
                      <div className="p-5 space-y-4 min-h-[300px]">
                        {previewTab === 'overview' && (
                          <div className="space-y-4">
                            <div className="rounded-lg border border-slate-200 bg-white p-4">
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                Raw Client Request
                              </p>
                              <p className="mt-1.5 text-xs leading-relaxed text-slate-700 italic">
                                “I need a modern e-commerce website for my clothing business. It
                                should be fast and user-friendly. Complete it as soon as possible.”
                              </p>
                            </div>
                            <div className="grid grid-cols-3 gap-3">
                              <div className="rounded-lg border border-slate-200 bg-white p-3">
                                <p className="text-[11px] text-slate-500">Confirmed</p>
                                <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                                  1
                                </p>
                              </div>
                              <div className="rounded-lg border border-slate-200 bg-white p-3">
                                <p className="text-[11px] text-slate-500">Unclear</p>
                                <p className="mt-1 font-mono text-lg font-bold text-amber-700 tabular-nums">
                                  4
                                </p>
                              </div>
                              <div className="rounded-lg border border-slate-200 bg-white p-3">
                                <p className="text-[11px] text-slate-500">Missing</p>
                                <p className="mt-1 font-mono text-lg font-bold text-rose-700 tabular-nums">
                                  6
                                </p>
                              </div>
                            </div>
                          </div>
                        )}

                        {previewTab === 'confirmed' && (
                          <div className="space-y-3">
                            <div className="rounded-lg border border-slate-200 bg-white p-4">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-emerald-700">
                                  Confirmed · High Confidence
                                </span>
                                <span className="text-[11px] text-slate-500">
                                  Verbatim match verified
                                </span>
                              </div>
                              <p className="mt-2 text-sm font-semibold text-slate-900">
                                Clothing retail e-commerce web storefront
                              </p>
                              <p className="mt-1.5 text-xs text-slate-600 bg-slate-50 border border-slate-100 rounded px-2.5 py-1.5 italic">
                                “I need a modern e-commerce website for my clothing business.”
                              </p>
                            </div>
                            <div className="rounded-lg border border-slate-200 bg-white p-4">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-amber-700">
                                  Unclear · Medium Risk
                                </span>
                                <span className="text-[11px] text-slate-500">
                                  Subjective requirement
                                </span>
                              </div>
                              <p className="mt-2 text-sm font-semibold text-slate-900">
                                “Fast and user-friendly” &amp; “As soon as possible”
                              </p>
                              <p className="mt-1 text-xs text-slate-600">
                                Lacks target latency, catalog size, or fixed launch date.
                              </p>
                            </div>
                          </div>
                        )}

                        {previewTab === 'missing' && (
                          <div className="space-y-2.5">
                            {[
                              {
                                gap: 'Payment gateway & checkout methods',
                                reason: 'Required to scope Stripe, Razorpay, UPI, or COD flows.',
                              },
                              {
                                gap: 'Product catalog variants & inventory tracking',
                                reason: 'Clothing retail requires size/color SKUs and stock rules.',
                              },
                              {
                                gap: 'Shipping zones, tax calculation & return policy',
                                reason: 'Determines carrier APIs and refund workflows.',
                              },
                            ].map((item) => (
                              <div
                                key={item.gap}
                                className="rounded-lg border border-slate-200 bg-white p-3.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-xs font-semibold text-slate-900">{item.gap}</p>
                                  <span className="text-[11px] font-semibold text-rose-700 whitespace-nowrap shrink-0">
                                    High Priority
                                  </span>
                                </div>
                                <p className="mt-1 text-xs text-slate-600">{item.reason}</p>
                              </div>
                            ))}
                          </div>
                        )}

                        {previewTab === 'questions' && (
                          <div className="rounded-lg border border-slate-200 bg-white divide-y divide-slate-100">
                            {[
                              {
                                priority: 'High Risk',
                                text: 'Which payment methods and currencies should be supported at checkout?',
                              },
                              {
                                priority: 'High Risk',
                                text: 'How many clothing SKUs, sizes, and color variants will launch in Phase 1?',
                              },
                              {
                                priority: 'Medium Risk',
                                text: 'What is your target launch window and preferred budget range?',
                              },
                            ].map((q, idx) => (
                              <div key={q.text} className="p-3.5 space-y-1">
                                <p className="text-[11px] font-semibold text-[#0F2942]">
                                  Q{idx + 1} · {q.priority}
                                </p>
                                <p className="text-xs font-medium text-slate-900">{q.text}</p>
                              </div>
                            ))}
                          </div>
                        )}

                        {previewTab === 'brief' && (
                          <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
                            <div>
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                Project Summary
                              </p>
                              <p className="mt-1 text-xs leading-relaxed text-slate-700">
                                Phase 1 storefront for a clothing business. Core web catalog and
                                checkout are confirmed; payment gateways, SKU rules, and target launch
                                schedule remain pending client confirmation.
                              </p>
                            </div>
                            <div className="pt-2 border-t border-slate-100">
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                Confirmed Deliverables Checklist
                              </p>
                              <ul className="mt-1.5 space-y-1 text-xs text-slate-700">
                                <li className="flex items-center gap-2">
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                                  <span>E-commerce storefront for clothing catalog</span>
                                </li>
                                <li className="flex items-center gap-2 text-slate-500">
                                  <HelpCircle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                                  <span>Awaiting payment, shipping, and timeline confirmation</span>
                                </li>
                              </ul>
                            </div>
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-1">
                          <button
                            type="button"
                            onClick={onTryExample}
                            className="text-xs font-semibold text-[#0F2942] hover:underline underline-offset-4 cursor-pointer"
                          >
                            Load full sample in workspace →
                          </button>
                          <span className="text-[11px] text-slate-500">
                            Ready for client review
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Trust & Value Section */}
            <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0F2942]">
                  Why BriefReady Matters
                </p>
                <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  Built to eliminate scope drift before engineering starts
                </h2>
                <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                  Software agencies, product teams, and independent consultants lose weeks to
                  unspoken assumptions. BriefReady creates an auditable baseline from day one.
                </p>
              </div>

              <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
                {TRUST_PILLARS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="rounded-lg border border-slate-200 bg-white p-5 transition-all hover:border-slate-300 hover:shadow-xs"
                    >
                      <div className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-100 text-[#0F2942]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <h3 className="mt-4 font-display text-sm font-bold text-slate-900">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">
                        {item.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Features Section (6 Core Capabilities) */}
            <section
              id="features"
              className="border-y border-slate-200 bg-white py-16 lg:py-24 scroll-mt-16"
            >
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div className="max-w-2xl">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#0F2942]">
                      Platform Capabilities
                    </p>
                    <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                      Every tool needed for disciplined requirement scoping
                    </h2>
                    <p className="mt-3 text-sm sm:text-base text-slate-600">
                      Designed for structured discovery, client alignment, and technical handoff.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onStartAnalyzing}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#0F2942] hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
                  >
                    <span>Launch Analyzer</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {CORE_FEATURES.map((feat) => {
                    const Icon = feat.icon;
                    return (
                      <div
                        key={feat.title}
                        className="group rounded-lg border border-slate-200 bg-[#F8FAFC] p-6 transition-all hover:bg-white hover:border-[#0F2942]/40 hover:shadow-xs"
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0F2942] text-white">
                          <Icon className="h-5 w-5" />
                        </div>
                        <h3 className="mt-5 font-display text-base font-bold text-slate-900">
                          {feat.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-slate-600">
                          {feat.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* How It Works (4-Step Workflow) */}
            <section
              id="how-it-works"
              className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 lg:py-24 scroll-mt-16"
            >
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0F2942]">
                  How It Works
                </p>
                <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  Four structured steps from raw message to signed-off brief
                </h2>
                <p className="mt-3 text-sm sm:text-base text-slate-600">
                  A repeatable workflow for product leads, business analysts, and delivery teams.
                </p>
              </div>

              <div className="mt-12 relative">
                {/* Desktop Connecting Line */}
                <div
                  aria-hidden="true"
                  className="hidden lg:block absolute top-6 left-10 right-10 h-px bg-slate-200"
                />

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative">
                  {WORKFLOW_STEPS.map((item) => (
                    <div
                      key={item.step}
                      className="rounded-lg border border-slate-200 bg-white p-6 flex flex-col justify-between transition-all hover:border-slate-300"
                    >
                      <div>
                        <div className="flex items-center gap-3">
                          <span className="relative z-10 flex h-11 w-11 items-center justify-center rounded-lg bg-[#0F2942] font-mono text-sm font-bold text-white tabular-nums">
                            {item.step}
                          </span>
                          <span className="text-xs font-semibold text-slate-500">
                            Step {Number(item.step)}
                          </span>
                        </div>
                        <h3 className="mt-5 font-display text-base font-bold text-slate-900">
                          {item.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-slate-600">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Enterprise Conversion Band */}
            <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-20">
              <div className="rounded-xl bg-[#0F2942] px-6 py-12 sm:px-12 sm:py-14 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                <div className="max-w-2xl space-y-2.5">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                    Ready to clarify your next client brief?
                  </h2>
                  <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                    Start with an informal message in Brief Review or open the full specification
                    workspace with PDF/DOCX extraction and export.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={onStartAnalyzing}
                    className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-[#0F2942] hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Analyze a Project</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onOpenDashboard}
                    className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Open Dashboard</span>
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* About Us Page */}
        {page === 'about' && (
          <section className="animate-enter mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-12">
            <div className="border-b border-slate-200 pb-8 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0F2942]">
                About BriefReady
              </p>
              <h1
                className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900"
                style={{ textWrap: 'balance' }}
              >
                Bringing engineering discipline to the earliest stage of software delivery.
              </h1>
              <p className="max-w-3xl text-base leading-relaxed text-slate-600">
                Most software delays begin before a single line of code is written—inside vague
                project briefs, overlooked dependencies, and unasked stakeholder questions.
                BriefReady was built to give product teams, agencies, and technical leads a
                structured, verifiable way to review and clarify project requests.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-3">
                <ShieldCheck className="h-5 w-5 text-[#0F2942]" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Evidence-First Truthfulness
                </h2>
                <p className="text-sm leading-relaxed text-slate-600">
                  Every confirmed requirement is cross-checked against the client’s original wording.
                  Assumptions and AI recommendations are strictly isolated from confirmed decisions.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-3">
                <Users className="h-5 w-5 text-[#0F2942]" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Built for Client &amp; Dev Alignment
                </h2>
                <p className="text-sm leading-relaxed text-slate-600">
                  Teams can review high-risk clarification gaps with clients in plain language while
                  producing technical specifications, API outlines, and acceptance criteria for
                  engineers.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-3">
                <FileText className="h-5 w-5 text-[#0F2942]" />
                <h2 className="font-display text-base font-bold text-slate-900">
                  Export-Ready Documentation
                </h2>
                <p className="text-sm leading-relaxed text-slate-600">
                  Move smoothly from discovery chat to signed-off A4 PDF, editable Microsoft Word
                  DOCX, and clean Markdown specifications without manual reformatting.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  Explore BriefReady in action
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Run a real brief review or upload an existing project document to test the
                  workflow.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={onStartAnalyzing}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0F2942] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#163A5C] transition-colors cursor-pointer"
                >
                  <span>Analyze a Project</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigateToPage('contact')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <span>Contact Us</span>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Contact Page */}
        {page === 'contact' && (
          <section className="animate-enter mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* Left Info Column — Strictly truthful, no invented physical addresses or phones */}
              <div className="lg:col-span-5 space-y-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#0F2942]">
                    Contact BriefReady
                  </p>
                  <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900">
                    Get in touch with our product team
                  </h1>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    Have questions about requirement clarification workflows, PDF/DOCX exports, or
                    enterprise adoption? Send us a message using the form and include your project
                    context.
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-5 space-y-4 text-sm">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Product Support &amp; Documentation
                    </p>
                    <p className="mt-1 text-slate-700">
                      Browse self-serve workflow guides and answers before submitting a request.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold text-[#0F2942]">
                      <button
                        type="button"
                        onClick={() => navigateToPage('documentation')}
                        className="hover:underline cursor-pointer"
                      >
                        Documentation
                      </button>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => navigateToPage('help')}
                        className="hover:underline cursor-pointer"
                      >
                        Help Center
                      </button>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => navigateToPage('faq')}
                        className="hover:underline cursor-pointer"
                      >
                        FAQs
                      </button>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-slate-100">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Workspace Availability
                    </p>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      The BriefReady workspace is immediately accessible online with no waitlist or
                      account setup required to begin reviewing project requests.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Form Column */}
              <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
                {contactSubmitted ? (
                  <div className="py-8 text-center space-y-4">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      Inquiry received
                    </h2>
                    <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                      Thank you, <strong>{contactName}</strong>. Your inquiry regarding{' '}
                      <strong>{contactTopic}</strong> has been recorded for review.
                    </p>
                    <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={resetContactForm}
                        className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Send Another Message
                      </button>
                      <button
                        type="button"
                        onClick={onStartAnalyzing}
                        className="rounded-lg bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#163A5C] cursor-pointer"
                      >
                        Open Analyzer
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} noValidate className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="contact-name"
                          className="block text-xs font-semibold text-slate-700 mb-1.5"
                        >
                          Full Name <span className="text-rose-600">*</span>
                        </label>
                        <input
                          id="contact-name"
                          type="text"
                          value={contactName}
                          onChange={(e) => {
                            setContactName(e.target.value);
                            if (contactErrors.name) {
                              setContactErrors((prev) => ({ ...prev, name: '' }));
                            }
                          }}
                          placeholder="Alex Morgan"
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F2942] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                        />
                        {contactErrors.name && (
                          <p className="mt-1 text-xs text-rose-600">{contactErrors.name}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="contact-email"
                          className="block text-xs font-semibold text-slate-700 mb-1.5"
                        >
                          Work Email <span className="text-rose-600">*</span>
                        </label>
                        <input
                          id="contact-email"
                          type="email"
                          value={contactEmail}
                          onChange={(e) => {
                            setContactEmail(e.target.value);
                            if (contactErrors.email) {
                              setContactErrors((prev) => ({ ...prev, email: '' }));
                            }
                          }}
                          placeholder="name@company.com"
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F2942] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                        />
                        {contactErrors.email && (
                          <p className="mt-1 text-xs text-rose-600">{contactErrors.email}</p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="contact-org"
                          className="block text-xs font-semibold text-slate-700 mb-1.5"
                        >
                          Company or Team (Optional)
                        </label>
                        <input
                          id="contact-org"
                          type="text"
                          value={contactOrg}
                          onChange={(e) => setContactOrg(e.target.value)}
                          placeholder="Organization name"
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F2942] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="contact-topic"
                          className="block text-xs font-semibold text-slate-700 mb-1.5"
                        >
                          Topic
                        </label>
                        <select
                          id="contact-topic"
                          value={contactTopic}
                          onChange={(e) => setContactTopic(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                        >
                          <option value="Product Inquiry">Product Inquiry</option>
                          <option value="Workflow & Export Support">
                            Workflow &amp; Export Support
                          </option>
                          <option value="Agency / Team Adoption">Agency / Team Adoption</option>
                          <option value="Feedback">Feedback</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="contact-message"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Message <span className="text-rose-600">*</span>
                      </label>
                      <textarea
                        id="contact-message"
                        rows={4}
                        value={contactMessage}
                        onChange={(e) => {
                          setContactMessage(e.target.value);
                          if (contactErrors.message) {
                            setContactErrors((prev) => ({ ...prev, message: '' }));
                          }
                        }}
                        placeholder="Tell us about your team's project scoping workflow or question..."
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F2942] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15"
                      />
                      {contactErrors.message && (
                        <p className="mt-1 text-xs text-rose-600">{contactErrors.message}</p>
                      )}
                    </div>

                    <div className="flex items-center justify-end pt-1">
                      <button
                        type="submit"
                        className="inline-flex items-center gap-2 rounded-lg bg-[#0F2942] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#163A5C] transition-colors cursor-pointer"
                      >
                        <Send className="h-4 w-4" />
                        <span>Send Message</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Documentation Page */}
        {page === 'documentation' && (
          <section className="animate-enter mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-8">
            <div className="border-b border-slate-200 pb-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0F2942]">
                Documentation
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold text-slate-900">
                BriefReady Platform Guide
              </h1>
              <p className="mt-2 text-sm text-slate-600">
                Reference documentation for the Brief Review workflow, Full Requirement Analyzer,
                and Document Studio exports.
              </p>
            </div>

            <div className="space-y-6">
              <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  1. Ephemeral Brief Review &amp; Verbatim Evidence Check
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Paste an informal client request into Brief Review to classify requirements into
                  Confirmed, Unclear, and Missing categories. Every Confirmed item requires a
                  verbatim substring match inside the original text; unverified quotes are
                  automatically downgraded to Unclear.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  2. Full Specification Workspace &amp; PDF/DOCX Upload
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Open New Analysis to upload PDF, DOCX, TXT, or Markdown briefs, select domain
                  templates, and generate a complete 20-section breakdown covering Functional,
                  Non-Functional, API, Database, Security, Risk, and Milestone plans.
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-6 space-y-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  3. Document Studio &amp; Dual-Audience Exports
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Customize section order, headings, and notes, preview A4 pages, and export
                  Client-Ready Briefs or Developer Technical Specifications as vector PDF, editable
                  DOCX, Markdown, or direct A4 print.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Help Center Page */}
        {page === 'help' && (
          <section className="animate-enter mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-8">
            <div className="border-b border-slate-200 pb-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0F2942]">
                Help Center
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold text-slate-900">
                Quick Start &amp; Troubleshooting
              </h1>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                {
                  title: 'Uploading existing PDF or DOCX briefs',
                  body: 'Navigate to New Analysis or Document Analyzer in the workspace sidebar and drag-and-drop any text-based PDF, DOCX, TXT, or MD file up to 10 MB.',
                },
                {
                  title: 'Re-analyzing after client replies',
                  body: 'Open Client Questions inside any analyzed project, record the client’s answers, and click Submit Answers & Re-Analyze to update the brief and save a new version snapshot.',
                },
                {
                  title: 'Inspecting source evidence quotes',
                  body: 'In Brief Review, hover or click any Confirmed or Unclear card to highlight its exact matching sentence inside the Source Evidence Inspector.',
                },
                {
                  title: 'Editing & copying the final brief',
                  body: 'Edit the Project Summary, check off Confirmed Deliverables, or refine clarification items directly before clicking Copy Brief.',
                },
              ].map((card) => (
                <div key={card.title} className="rounded-lg border border-slate-200 bg-white p-6">
                  <h2 className="font-display text-base font-bold text-slate-900">{card.title}</h2>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{card.body}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* FAQ Page */}
        {page === 'faq' && (
          <section className="animate-enter mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
            <div className="border-b border-slate-200 pb-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0F2942]">
                Frequently Asked Questions
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold text-slate-900">
                Answers to common product questions
              </h1>
            </div>
            <div className="mt-6 divide-y divide-slate-200 border-b border-slate-200">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="py-5">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 text-left font-semibold text-slate-900 cursor-pointer"
                    >
                      <span className="text-base">{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.a}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Privacy Policy Page */}
        {page === 'privacy' && (
          <section className="animate-enter mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-6">
            <div className="border-b border-slate-200 pb-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0F2942]">Legal</p>
              <h1 className="mt-2 font-display text-3xl font-bold text-slate-900">
                Privacy Policy
              </h1>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8 space-y-4 text-sm leading-relaxed text-slate-600">
              <p>
                <strong>Ephemeral Brief Review Processing:</strong> Client requests submitted in the
                Brief Review tool are sent securely over HTTPS to our backend server and processed
                by the configured AI provider solely to return your structured analysis. Requests
                submitted in Brief Review are not stored permanently on disk.
              </p>
              <p>
                <strong>Workspace Projects:</strong> Projects you explicitly create or save in the
                Full Specification Workspace are persisted in your workspace storage so you can
                revisit versions, answer client questions, and export documents. You may export or
                clear all workspace history at any time from Settings.
              </p>
              <p>
                <strong>API Key Protection:</strong> All AI provider credentials remain strictly
                server-side and are never exposed to client browsers.
              </p>
            </div>
          </section>
        )}

        {/* Terms of Service Page */}
        {page === 'terms' && (
          <section className="animate-enter mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-6">
            <div className="border-b border-slate-200 pb-6">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0F2942]">Legal</p>
              <h1 className="mt-2 font-display text-3xl font-bold text-slate-900">
                Terms of Service
              </h1>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-6 sm:p-8 space-y-4 text-sm leading-relaxed text-slate-600">
              <p>
                <strong>Use of Platform:</strong> BriefReady assists teams in reviewing project
                requests, identifying missing information, drafting clarification questions, and
                structuring project briefs. Generated outputs should be reviewed and confirmed by
                qualified project stakeholders prior to contractual sign-off.
              </p>
              <p>
                <strong>User Responsibility:</strong> Users are responsible for the accuracy and
                authorization of any client text or documents uploaded to the platform.
              </p>
            </div>
          </section>
        )}
      </main>

      {/* Enterprise 4-Column Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 lg:py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
            {/* Brand Column */}
            <div className="lg:col-span-4 space-y-3">
              <div className="flex items-center gap-2.5 font-display text-base font-bold text-[#0F2942]">
                <svg className="h-6 w-6 shrink-0" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                  <rect width="28" height="28" rx="6" fill="#0F2942" />
                  <path
                    d="M8.5 8.5H15.5C17.433 8.5 19 10.067 19 12C19 13.091 18.501 14.065 17.719 14.706C18.789 15.276 19.5 16.404 19.5 17.7C19.5 19.633 17.933 21 16 21H8.5V8.5Z"
                    stroke="#FFFFFF"
                    strokeWidth="1.9"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M8.5 14.5H16"
                    stroke="#FFFFFF"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                  />
                </svg>
                <span>BriefReady</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 max-w-xs">
                AI-powered project brief review and requirement clarification platform for agencies,
                product managers, and software engineering teams.
              </p>
            </div>

            {/* 4 Footer Columns */}
            <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8 text-xs">
              {/* PRODUCT */}
              <div className="space-y-3">
                <p className="font-semibold uppercase tracking-wider text-slate-900">Product</p>
                <ul className="space-y-2 text-slate-600">
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToSection('features', 'features')}
                      className="hover:text-[#0F2942] cursor-pointer"
                    >
                      Features
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToSection('how-it-works', 'how-it-works')}
                      className="hover:text-[#0F2942] cursor-pointer"
                    >
                      How It Works
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={onStartAnalyzing}
                      className="hover:text-[#0F2942] cursor-pointer"
                    >
                      AI Analysis
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={onOpenDashboard}
                      className="hover:text-[#0F2942] cursor-pointer"
                    >
                      Dashboard
                    </button>
                  </li>
                </ul>
              </div>

              {/* COMPANY */}
              <div className="space-y-3">
                <p className="font-semibold uppercase tracking-wider text-slate-900">Company</p>
                <ul className="space-y-2 text-slate-600">
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToPage('about')}
                      className="hover:text-[#0F2942] cursor-pointer"
                    >
                      About Us
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToPage('contact')}
                      className="hover:text-[#0F2942] cursor-pointer"
                    >
                      Contact
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToPage('about')}
                      className="hover:text-[#0F2942] cursor-pointer"
                    >
                      Our Mission
                    </button>
                  </li>
                </ul>
              </div>

              {/* RESOURCES */}
              <div className="space-y-3">
                <p className="font-semibold uppercase tracking-wider text-slate-900">Resources</p>
                <ul className="space-y-2 text-slate-600">
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToPage('documentation')}
                      className="hover:text-[#0F2942] cursor-pointer"
                    >
                      Documentation
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToPage('help')}
                      className="hover:text-[#0F2942] cursor-pointer"
                    >
                      Help Center
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToPage('faq')}
                      className="hover:text-[#0F2942] cursor-pointer"
                    >
                      FAQs
                    </button>
                  </li>
                </ul>
              </div>

              {/* LEGAL */}
              <div className="space-y-3">
                <p className="font-semibold uppercase tracking-wider text-slate-900">Legal</p>
                <ul className="space-y-2 text-slate-600">
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToPage('privacy')}
                      className="hover:text-[#0F2942] cursor-pointer"
                    >
                      Privacy Policy
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToPage('terms')}
                      className="hover:text-[#0F2942] cursor-pointer"
                    >
                      Terms of Service
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <p>© {new Date().getFullYear()} BriefReady. All rights reserved.</p>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-[#0F2942] transition-colors cursor-pointer"
            >
              <span>Back to top</span>
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
