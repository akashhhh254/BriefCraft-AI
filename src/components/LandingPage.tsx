import { useEffect, useRef, useState, type FormEvent } from 'react';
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
  LogIn,
  Menu,
  MessageSquareMore,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { UserSettings } from '../types/briefready';

export type PublicSitePage =
  | 'home'
  | 'about'
  | 'contact'
  | 'documentation'
  | 'help'
  | 'faq'
  | 'privacy'
  | 'terms'
  | 'login'
  | 'register'
  | 'not-found';

interface LandingPageProps {
  onStartAnalyzing: () => void;
  onOpenBriefReview: () => void;
  onOpenDashboard: () => void;
  onTryExample: () => void;
  onUpdateWorkspaceProfile: (patch: Partial<UserSettings>) => void;
  userSettings: UserSettings;
  projectCount: number;
}

const PREVIEW_TABS = [
  { id: 'overview', label: 'Project Overview' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'missing', label: 'Missing' },
  { id: 'assumptions', label: 'Assumptions' },
  { id: 'questions', label: 'Client Questions' },
  { id: 'brief', label: 'Final Brief' },
] as const;

const PROBLEM_CARDS = [
  {
    icon: AlertTriangle,
    title: 'Vague client expectations',
    description:
      'Requests arrive as short emails or chat notes asking for something "fast, modern, and user-friendly" without measurable scope or success criteria.',
  },
  {
    icon: HelpCircle,
    title: 'Overlooked technical dependencies',
    description:
      'Critical decisions—payment gateways, role permissions, shipping rules, compliance, and hosting—are discovered mid-sprint instead of before kickoff.',
  },
  {
    icon: Clock,
    title: 'Costly rework and scope drift',
    description:
      'Unspoken assumptions turn into conflicting deliverables, delayed launches, and friction between delivery teams and stakeholders.',
  },
];

const CORE_FEATURES = [
  {
    icon: Sparkles,
    title: 'AI Project Request Analysis',
    description:
      'Convert informal client messages, call notes, or uploaded PDF and DOCX specifications into a structured requirement audit.',
  },
  {
    icon: CheckCircle2,
    title: 'Confirmed Requirements Extraction',
    description:
      'Isolate explicitly stated deliverables backed by verbatim quote matching against the original client input.',
  },
  {
    icon: AlertTriangle,
    title: 'Missing Information Detection',
    description:
      'Automatically highlight omitted payment, security, integration, budget, and timeline parameters expected for your project domain.',
  },
  {
    icon: MessageSquareMore,
    title: 'Client Questions Generation',
    description:
      'Generate focused, non-repetitive clarification questions ranked by delivery risk—ready to copy or send for sign-off.',
  },
  {
    icon: Layers,
    title: 'Structured Project Brief Generation',
    description:
      'Compile editable project summaries, deliverable checklists, assumptions, acceptance criteria, and milestone roadmaps.',
  },
  {
    icon: Download,
    title: 'A4 PDF & Editable DOCX Export',
    description:
      'Export dual-audience Client-Ready Briefs and Developer Technical Specifications in vector PDF, Word DOCX, Markdown, or print.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Submit Project Request',
    description:
      'Paste raw client emails, chat transcripts, or upload PDF, DOCX, TXT, and Markdown briefs in English or Hindi.',
  },
  {
    step: '02',
    title: 'AI Analyzes Requirements',
    description:
      'BriefReady audits every sentence, checking confirmed commitments directly against the original source wording.',
  },
  {
    step: '03',
    title: 'Identify Missing Information',
    description:
      'Separate subjective claims and assumptions from verified facts while ranking clarification questions by risk priority.',
  },
  {
    step: '04',
    title: 'Generate Structured Project Brief',
    description:
      'Refine deliverables in an editable brief workspace and share or export publication-grade PDF and DOCX specifications.',
  },
];

const TEAM_BENEFITS = [
  {
    icon: ShieldCheck,
    title: 'Reduce project misunderstandings',
    description:
      'Create an auditable baseline between client and engineering before estimates, contracts, or sprint schedules are locked.',
  },
  {
    icon: FileSearch,
    title: 'Identify missing requirements early',
    description:
      'Catch omitted data models, user permissions, and third-party API constraints on day one rather than in QA.',
  },
  {
    icon: Clock,
    title: 'Save hours in discovery calls',
    description:
      'Walk into kickoff meetings with prioritized, non-repetitive client questions sorted by business and technical risk.',
  },
  {
    icon: Target,
    title: 'Deliver consistent briefs at scale',
    description:
      'Standardize how product leads, agencies, and consultants document scope, assumptions, and milestones across every client.',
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
    q: 'Can teams work across English and Hindi client requests?',
    a: 'Yes. BriefReady supports English, Hindi (Devanagari), Hinglish, and bilingual project inputs with full Unicode font rendering across A4 PDF and DOCX exports.',
  },
];

export function LandingPage({
  onStartAnalyzing,
  onOpenBriefReview,
  onOpenDashboard,
  onTryExample,
  onUpdateWorkspaceProfile,
  userSettings,
  projectCount,
}: LandingPageProps) {
  const [page, setPage] = useState<PublicSitePage>('home');
  const [activeNavKey, setActiveNavKey] = useState<
    'home' | 'features' | 'how-it-works' | 'about' | 'contact'
  >('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [solutionsOpen, setSolutionsOpen] = useState(false);
  const [previewTab, setPreviewTab] = useState<(typeof PREVIEW_TABS)[number]['id']>('confirmed');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  // Contact form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactOrg, setContactOrg] = useState('');
  const [contactTopic, setContactTopic] = useState('Product Inquiry');
  const [contactMessage, setContactMessage] = useState('');
  const [contactErrors, setContactErrors] = useState<Record<string, string>>({});
  const [contactSubmitted, setContactSubmitted] = useState(false);

  // Workspace Sign-in / Registration state
  const [authName, setAuthName] = useState(userSettings.displayName || '');
  const [authEmail, setAuthEmail] = useState('');
  const [authOrg, setAuthOrg] = useState(userSettings.organization || '');
  const [authRole, setAuthRole] = useState(userSettings.roleTitle || 'Solutions Architect');
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setSolutionsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const navigateToSection = (sectionId: string, navKey: 'home' | 'features' | 'how-it-works') => {
    setPage('home');
    setActiveNavKey(navKey);
    setMobileMenuOpen(false);
    setSolutionsOpen(false);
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
    setSolutionsOpen(false);
    setAuthError(null);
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

  const handleAuthSubmit = (e: FormEvent, mode: 'login' | 'register') => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(authEmail.trim())) {
      setAuthError('Please enter a valid work email address.');
      return;
    }
    if (mode === 'register' && authName.trim().length < 2) {
      setAuthError('Please enter your full name (at least 2 characters).');
      return;
    }
    const resolvedName =
      authName.trim() ||
      authEmail
        .trim()
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

    onUpdateWorkspaceProfile({
      displayName: resolvedName,
      organization: authOrg.trim() || userSettings.organization || 'BriefReady Workspace',
      roleTitle: authRole.trim() || userSettings.roleTitle || 'Product Lead',
    });
    setAuthError(null);
    onOpenDashboard();
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-white text-[#172033]">
      {/* Sticky Corporate Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-[#E4E7EC] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8 h-16">
          {/* Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigateToSection('top', 'home')}
            className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#172033] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <svg className="h-8 w-8 shrink-0" viewBox="0 0 28 28" fill="none" aria-hidden="true">
              <rect width="28" height="28" rx="6" fill="#2447A8" />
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

          {/* Desktop Navigation */}
          <nav
            aria-label="Main navigation"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#475467]"
          >
            <button
              type="button"
              onClick={() => navigateToSection('top', 'home')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                page === 'home' && activeNavKey === 'home'
                  ? 'border-[#2447A8] text-[#172033] font-semibold'
                  : 'border-transparent hover:text-[#172033]'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('features', 'features')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                page === 'home' && activeNavKey === 'features'
                  ? 'border-[#2447A8] text-[#172033] font-semibold'
                  : 'border-transparent hover:text-[#172033]'
              }`}
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => navigateToSection('how-it-works', 'how-it-works')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                page === 'home' && activeNavKey === 'how-it-works'
                  ? 'border-[#2447A8] text-[#172033] font-semibold'
                  : 'border-transparent hover:text-[#172033]'
              }`}
            >
              How It Works
            </button>

            {/* Solutions / Product Dropdown */}
            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                aria-expanded={solutionsOpen}
                onClick={() => setSolutionsOpen((v) => !v)}
                className="inline-flex items-center gap-1 py-1 border-b-2 border-transparent text-sm font-medium text-[#475467] hover:text-[#172033] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Platform</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${solutionsOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {solutionsOpen && (
                <div className="animate-enter absolute left-0 mt-2 w-64 rounded-xl border border-[#E4E7EC] bg-white shadow-lg p-1.5 z-50">
                  <button
                    type="button"
                    onClick={() => {
                      setSolutionsOpen(false);
                      onOpenBriefReview();
                    }}
                    className="w-full rounded-lg px-3 py-2 text-left hover:bg-[#F7F8FA] transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-[#172033]">Brief Review Tool</p>
                    <p className="text-[12px] text-[#667085] mt-0.5">
                      6-step ephemeral evidence verification
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSolutionsOpen(false);
                      onStartAnalyzing();
                    }}
                    className="w-full rounded-lg px-3 py-2 text-left hover:bg-[#F7F8FA] transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-[#172033]">Requirement Analyzer</p>
                    <p className="text-[12px] text-[#667085] mt-0.5">
                      Full 20-section spec &amp; PDF/DOCX extraction
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateToPage('documentation')}
                    className="w-full rounded-lg px-3 py-2 text-left hover:bg-[#F7F8FA] transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-[#172033]">Documentation</p>
                    <p className="text-[12px] text-[#667085] mt-0.5">
                      Workflow guides &amp; export formats
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateToPage('faq')}
                    className="w-full rounded-lg px-3 py-2 text-left hover:bg-[#F7F8FA] transition-colors cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-[#172033]">FAQs</p>
                    <p className="text-[12px] text-[#667085] mt-0.5">
                      Common security and scoping answers
                    </p>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigateToPage('about')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                page === 'about'
                  ? 'border-[#2447A8] text-[#172033] font-semibold'
                  : 'border-transparent hover:text-[#172033]'
              }`}
            >
              About
            </button>
            <button
              type="button"
              onClick={() => navigateToPage('contact')}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                page === 'contact'
                  ? 'border-[#2447A8] text-[#172033] font-semibold'
                  : 'border-transparent hover:text-[#172033]'
              }`}
            >
              Contact
            </button>
          </nav>

          {/* Header Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => navigateToPage('login')}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#E4E7EC] bg-white px-3.5 py-2 text-sm font-semibold text-[#172033] hover:bg-[#F7F8FA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Login</span>
            </button>
            <button
              type="button"
              onClick={onOpenDashboard}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2447A8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#193987] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Get Started</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden inline-flex items-center justify-center rounded-lg border border-[#E4E7EC] bg-white p-2 text-[#172033] hover:bg-[#F7F8FA] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#E4E7EC] bg-white px-4 py-4 space-y-1.5">
            {[
              { label: 'Home', action: () => navigateToSection('top', 'home') },
              { label: 'Features', action: () => navigateToSection('features', 'features') },
              {
                label: 'How It Works',
                action: () => navigateToSection('how-it-works', 'how-it-works'),
              },
              { label: 'Brief Review Tool', action: () => { setMobileMenuOpen(false); onOpenBriefReview(); } },
              { label: 'About', action: () => navigateToPage('about') },
              { label: 'Documentation', action: () => navigateToPage('documentation') },
              { label: 'FAQs', action: () => navigateToPage('faq') },
              { label: 'Contact', action: () => navigateToPage('contact') },
              { label: 'Workspace Login', action: () => navigateToPage('login') },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.action}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#172033] hover:bg-[#F7F8FA] cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* ============================================================
            HOMEPAGE (10 Structured Sections)
           ============================================================ */}
        {page === 'home' && (
          <div className="animate-enter">
            {/* 1. HERO SECTION */}
            <section className="bg-white border-b border-[#E4E7EC]">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                  <div className="lg:col-span-6 space-y-6">
                    <p className="text-xs font-bold tracking-wider uppercase text-[#2447A8]">
                      AI-Powered Requirement Clarification Platform
                    </p>
                    <h1
                      className="font-display font-bold tracking-tight text-[#172033] leading-[1.08]"
                      style={{ fontSize: 'clamp(2.5rem, 4vw, 3.6rem)', textWrap: 'balance' }}
                    >
                      Turn Complex Project Requests Into Clear, Actionable Briefs.
                    </h1>
                    <p className="max-w-xl text-base sm:text-[17px] leading-relaxed text-[#475467]">
                      BriefReady transforms vague project requests into structured requirements,
                      identifies missing information, and helps teams ask the right questions before
                      work begins.
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={onStartAnalyzing}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#2447A8] px-6 py-3 text-sm font-semibold text-white hover:bg-[#193987] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>Analyze a Project</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={onOpenBriefReview}
                        className="inline-flex items-center gap-2 rounded-lg border border-[#D0D5DD] bg-white px-5 py-3 text-sm font-semibold text-[#172033] hover:bg-[#F7F8FA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>Try Brief Review</span>
                      </button>
                      {projectCount > 0 && (
                        <button
                          type="button"
                          onClick={onOpenDashboard}
                          className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-semibold text-[#2447A8] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <span>Open Workspace ({projectCount})</span>
                        </button>
                      )}
                    </div>

                    <div className="pt-4 border-t border-[#E4E7EC] flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] font-medium text-[#667085]">
                      <span>Verbatim Source Verification</span>
                      <span aria-hidden="true">·</span>
                      <span>Risk-Ranked Client Questions</span>
                      <span aria-hidden="true">·</span>
                      <span>A4 PDF &amp; DOCX Export</span>
                      <span aria-hidden="true">·</span>
                      <span>English &amp; Hindi Support</span>
                    </div>
                  </div>

                  {/* Hero Right: Crisp Compact Preview Card */}
                  <div className="lg:col-span-6">
                    <div className="rounded-xl border border-[#E4E7EC] bg-[#F7F8FA] shadow-sm overflow-hidden">
                      <div className="flex items-center justify-between gap-4 border-b border-[#E4E7EC] bg-white px-4 py-3">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#172033]">
                          <FileCheck2 className="h-4 w-4 text-[#2447A8]" />
                          <span>Live Brief Review Output</span>
                        </div>
                        <button
                          type="button"
                          onClick={onTryExample}
                          className="text-xs font-semibold text-[#2447A8] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Load sample in workspace →
                        </button>
                      </div>

                      <div className="p-5 space-y-4">
                        <div className="rounded-lg border border-[#E4E7EC] bg-white p-4">
                          <p className="text-[12px] font-semibold uppercase tracking-wider text-[#667085]">
                            Original Client Input
                          </p>
                          <p className="mt-1.5 text-sm leading-relaxed text-[#475467] italic">
                            “I need a modern e-commerce website for my clothing business. It should
                            be fast and user-friendly. Complete it as soon as possible.”
                          </p>
                        </div>

                        <div className="grid grid-cols-3 gap-3">
                          <div className="rounded-lg border border-[#E4E7EC] bg-white p-3.5">
                            <p className="text-[12px] font-medium text-[#667085]">Confirmed</p>
                            <p className="mt-1 font-mono text-xl font-bold text-[#067647] tabular-nums">
                              1
                            </p>
                          </div>
                          <div className="rounded-lg border border-[#E4E7EC] bg-white p-3.5">
                            <p className="text-[12px] font-medium text-[#667085]">Unclear</p>
                            <p className="mt-1 font-mono text-xl font-bold text-[#B54708] tabular-nums">
                              3
                            </p>
                          </div>
                          <div className="rounded-lg border border-[#E4E7EC] bg-white p-3.5">
                            <p className="text-[12px] font-medium text-[#667085]">Missing</p>
                            <p className="mt-1 font-mono text-xl font-bold text-[#B42318] tabular-nums">
                              5
                            </p>
                          </div>
                        </div>

                        <div className="rounded-lg border border-[#E4E7EC] bg-white p-4 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#067647]">
                              Confirmed Requirement · Verbatim Match Verified
                            </span>
                            <span className="text-[12px] font-medium text-[#667085]">
                              High Confidence
                            </span>
                          </div>
                          <p className="text-sm font-semibold text-[#172033]">
                            Clothing retail e-commerce web storefront
                          </p>
                          <p className="text-xs text-[#475467] bg-[#F7F8FA] border border-[#E4E7EC] rounded px-2.5 py-1.5">
                            Evidence: “I need a modern e-commerce website for my clothing business.”
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 2. PROBLEM STATEMENT SECTION */}
            <section className="bg-[#F7F8FA] border-b border-[#E4E7EC] py-16 lg:py-20">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="max-w-2xl">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#2447A8]">
                    The Problem
                  </p>
                  <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#172033]">
                    Why software projects stall before engineering even starts
                  </h2>
                  <p className="mt-3 text-base text-[#475467] leading-relaxed">
                    Delivery teams routinely receive incomplete requests filled with subjective
                    adjectives and hidden operational dependencies.
                  </p>
                </div>

                <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
                  {PROBLEM_CARDS.map((card) => {
                    const Icon = card.icon;
                    return (
                      <div key={card.title} className="br-card p-6 space-y-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EEF3FF] text-[#2447A8]">
                          <Icon className="h-5 w-5" />
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#172033]">
                          {card.title}
                        </h3>
                        <p className="text-[15px] leading-relaxed text-[#475467]">
                          {card.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* 3. OUR SOLUTION SECTION */}
            <section className="bg-white border-b border-[#E4E7EC] py-16 lg:py-20">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                  <div className="lg:col-span-6 space-y-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#2447A8]">
                      Our Solution
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#172033]">
                      Evidence-first requirement clarity—without invented assumptions
                    </h2>
                    <p className="text-base leading-relaxed text-[#475467]">
                      BriefReady inspects incoming client requests line by line. Explicitly stated
                      requirements are linked to verbatim source evidence, vague phrases are flagged
                      with risk priority, and omitted specifications become structured clarification
                      questions.
                    </p>
                    <div className="pt-2 space-y-3 text-[15px] text-[#172033]">
                      <div className="flex items-start gap-3">
                        <CheckCircle2 className="h-5 w-5 text-[#067647] shrink-0 mt-0.5" />
                        <span>
                          Every confirmed item is cross-checked against the client’s exact text.
                        </span>
                      </div>
                      <div className="flex items-start gap-3">
                        <CheckCircle2 className="h-5 w-5 text-[#067647] shrink-0 mt-0.5" />
                        <span>
                          Assumptions and advisory architecture choices remain clearly separated.
                        </span>
                      </div>
                      <div className="flex items-start gap-3">
                        <CheckCircle2 className="h-5 w-5 text-[#067647] shrink-0 mt-0.5" />
                        <span>
                          Client answers trigger versioned re-analysis and updated readiness scores.
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="br-card-subtle p-5 space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#067647]">
                        Verified Facts
                      </p>
                      <p className="font-display text-lg font-bold text-[#172033]">
                        Confirmed Requirements
                      </p>
                      <p className="text-sm text-[#475467]">
                        Backed by verbatim quotes so developers know precisely what the client asked
                        for.
                      </p>
                    </div>
                    <div className="br-card-subtle p-5 space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#B54708]">
                        Subjective Claims
                      </p>
                      <p className="font-display text-lg font-bold text-[#172033]">
                        Unclear &amp; Ambiguous
                      </p>
                      <p className="text-sm text-[#475467]">
                        Flags terms like “fast” or “soon” with concrete clarification targets.
                      </p>
                    </div>
                    <div className="br-card-subtle p-5 space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#B42318]">
                        Omitted Scope
                      </p>
                      <p className="font-display text-lg font-bold text-[#172033]">
                        Missing Information
                      </p>
                      <p className="text-sm text-[#475467]">
                        Surfaces missing payment, security, role, and deployment parameters.
                      </p>
                    </div>
                    <div className="br-card-subtle p-5 space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#2447A8]">
                        Ready Handoff
                      </p>
                      <p className="font-display text-lg font-bold text-[#172033]">
                        Structured Briefs
                      </p>
                      <p className="text-sm text-[#475467]">
                        Editable summaries and checklists exportable as PDF, DOCX, and Markdown.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 4. KEY FEATURES SECTION */}
            <section
              id="features"
              className="bg-[#F7F8FA] border-b border-[#E4E7EC] py-16 lg:py-24 scroll-mt-16"
            >
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div className="max-w-2xl">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#2447A8]">
                      Key Features
                    </p>
                    <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#172033]">
                      Everything needed for disciplined requirement scoping
                    </h2>
                    <p className="mt-3 text-base text-[#475467]">
                      Built for structured discovery, client alignment, and technical handoff.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onStartAnalyzing}
                    className="br-btn-secondary px-4 py-2.5 text-sm self-start md:self-auto"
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
                        className="br-card p-6 transition-colors hover:border-[#2447A8]/40"
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#2447A8] text-white">
                          <Icon className="h-5 w-5" />
                        </div>
                        <h3 className="mt-5 font-display text-lg font-bold text-[#172033]">
                          {feat.title}
                        </h3>
                        <p className="mt-2 text-[15px] leading-relaxed text-[#475467]">
                          {feat.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* 5. HOW IT WORKS SECTION */}
            <section
              id="how-it-works"
              className="bg-white border-b border-[#E4E7EC] py-16 lg:py-24 scroll-mt-16"
            >
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="max-w-2xl">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#2447A8]">
                    How It Works
                  </p>
                  <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#172033]">
                    Four structured steps from raw message to signed-off brief
                  </h2>
                  <p className="mt-3 text-base text-[#475467]">
                    A repeatable workflow for agencies, product leads, and software engineers.
                  </p>
                </div>

                <div className="mt-12 relative">
                  <div
                    aria-hidden="true"
                    className="hidden lg:block absolute top-6 left-10 right-10 h-px bg-[#E4E7EC]"
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 relative">
                    {WORKFLOW_STEPS.map((item) => (
                      <div key={item.step} className="br-card p-6 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-3">
                            <span className="relative z-10 flex h-11 w-11 items-center justify-center rounded-lg bg-[#2447A8] font-mono text-sm font-bold text-white tabular-nums">
                              {item.step}
                            </span>
                            <span className="text-xs font-semibold text-[#667085]">
                              Step {Number(item.step)}
                            </span>
                          </div>
                          <h3 className="mt-5 font-display text-lg font-bold text-[#172033]">
                            {item.title}
                          </h3>
                          <p className="mt-2 text-[15px] leading-relaxed text-[#475467]">
                            {item.description}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* 6. INTERACTIVE PRODUCT PREVIEW SECTION */}
            <section className="bg-[#F7F8FA] border-b border-[#E4E7EC] py-16 lg:py-24">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div className="max-w-2xl">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#2447A8]">
                      Product Preview
                    </p>
                    <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#172033]">
                      Inspect every brief output category before kickoff
                    </h2>
                    <p className="mt-3 text-base text-[#475467]">
                      Explore how BriefReady organizes project overviews, confirmed deliverables,
                      missing gaps, assumptions, client questions, and final briefs.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onTryExample}
                    className="br-btn-primary px-4 py-2.5 text-sm self-start md:self-auto"
                  >
                    <span>Try Sample in Workspace</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-8 rounded-xl border border-[#E4E7EC] bg-white shadow-sm overflow-hidden">
                  <div className="border-b border-[#E4E7EC] bg-[#F7F8FA] px-4 py-3 flex items-center gap-1.5 overflow-x-auto">
                    {PREVIEW_TABS.map((tab) => {
                      const active = previewTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setPreviewTab(tab.id)}
                          className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-[#2447A8] text-white'
                              : 'text-[#475467] hover:bg-white hover:text-[#172033]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="p-6 sm:p-8 min-h-[260px]">
                    {previewTab === 'overview' && (
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                        <div className="md:col-span-7 space-y-3">
                          <h3 className="font-display text-lg font-bold text-[#172033]">
                            Clothing Retail E-Commerce Storefront
                          </h3>
                          <p className="text-[15px] leading-relaxed text-[#475467]">
                            Web-based e-commerce storefront for an apparel business. Core business
                            intent is confirmed; checkout providers, catalog size, shipping rules,
                            and target launch date require clarification prior to sprint planning.
                          </p>
                        </div>
                        <div className="md:col-span-5 grid grid-cols-2 gap-3">
                          <div className="br-card-subtle p-4">
                            <p className="text-xs font-medium text-[#667085]">Detected Type</p>
                            <p className="mt-1 text-sm font-bold text-[#172033]">E-Commerce Web</p>
                          </div>
                          <div className="br-card-subtle p-4">
                            <p className="text-xs font-medium text-[#667085]">Readiness Score</p>
                            <p className="mt-1 font-mono text-sm font-bold text-[#B54708] tabular-nums">
                              42 / 100 · Early
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {previewTab === 'confirmed' && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="br-card-subtle p-5 space-y-2">
                          <span className="text-xs font-bold text-[#067647]">
                            Confirmed · High Confidence
                          </span>
                          <p className="text-base font-bold text-[#172033]">
                            E-commerce website for clothing retail
                          </p>
                          <p className="text-sm text-[#475467]">
                            Verbatim evidence: “I need a modern e-commerce website for my clothing
                            business.”
                          </p>
                        </div>
                        <div className="br-card-subtle p-5 space-y-2">
                          <span className="text-xs font-bold text-[#B54708]">
                            Unclear · Medium Risk
                          </span>
                          <p className="text-base font-bold text-[#172033]">
                            “Fast and user-friendly” &amp; “As soon as possible”
                          </p>
                          <p className="text-sm text-[#475467]">
                            Subjective performance and timeline expectations require measurable SLA
                            metrics and target launch dates.
                          </p>
                        </div>
                      </div>
                    )}

                    {previewTab === 'missing' && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {[
                          {
                            title: 'Payment gateways & checkout methods',
                            desc: 'Specify Stripe, Razorpay, UPI, cards, or cash-on-delivery.',
                          },
                          {
                            title: 'SKU variants & inventory tracking',
                            desc: 'Apparel stores require size/color matrixes and stock alerts.',
                          },
                          {
                            title: 'Shipping zones, taxes & returns',
                            desc: 'Defines carrier integration, GST/VAT rules, and refund policy.',
                          },
                        ].map((m) => (
                          <div key={m.title} className="br-card-subtle p-5 space-y-2">
                            <span className="text-xs font-bold text-[#B42318]">
                              Missing · High Priority
                            </span>
                            <p className="text-sm font-bold text-[#172033]">{m.title}</p>
                            <p className="text-sm text-[#475467]">{m.desc}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {previewTab === 'assumptions' && (
                      <div className="space-y-3">
                        <p className="text-xs font-semibold text-[#B54708]">
                          Assumptions are flagged for explicit client verification before development.
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="br-card-subtle p-4 space-y-1">
                            <p className="text-sm font-bold text-[#172033]">
                              Single-vendor storefront operated by the clothing brand
                            </p>
                            <p className="text-sm text-[#475467]">
                              Risk if wrong: Multi-vendor marketplace payouts would double backend
                              scope.
                            </p>
                          </div>
                          <div className="br-card-subtle p-4 space-y-1">
                            <p className="text-sm font-bold text-[#172033]">
                              Responsive web application without native iOS/Android apps in Phase 1
                            </p>
                            <p className="text-sm text-[#475467]">
                              Risk if wrong: Native mobile store apps require separate build budgets.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {previewTab === 'questions' && (
                      <div className="divide-y divide-[#E4E7EC] rounded-lg border border-[#E4E7EC]">
                        {[
                          {
                            risk: 'High Risk',
                            q: 'Which payment gateways and currencies need to be supported at checkout?',
                          },
                          {
                            risk: 'High Risk',
                            q: 'Approximately how many clothing SKUs, sizes, and color variants will launch in Phase 1?',
                          },
                          {
                            risk: 'Medium Risk',
                            q: 'What is your target launch date and approved budget range for Phase 1?',
                          },
                        ].map((item, idx) => (
                          <div key={item.q} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-[#172033]">
                              <span className="font-mono text-[#2447A8] mr-2">
                                Q{String(idx + 1).padStart(2, '0')}
                              </span>
                              {item.q}
                            </p>
                            <span className="text-xs font-bold text-[#B42318] whitespace-nowrap">
                              {item.risk}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {previewTab === 'brief' && (
                      <div className="br-card-subtle p-5 space-y-3">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#2447A8]">
                          Final Project Brief Summary
                        </p>
                        <p className="text-[15px] leading-relaxed text-[#172033]">
                          Phase 1 delivery covers a responsive clothing retail e-commerce web
                          storefront. Core catalog browsing and storefront branding are confirmed;
                          checkout gateways, SKU rules, shipping carriers, and target launch dates
                          remain awaiting client sign-off.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* 7. BENEFITS SECTION */}
            <section className="bg-white border-b border-[#E4E7EC] py-16 lg:py-20">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="max-w-2xl">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#2447A8]">
                    Benefits
                  </p>
                  <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#172033]">
                    Built for product teams, agencies, and technical leads
                  </h2>
                  <p className="mt-3 text-base text-[#475467]">
                    Clear upfront discovery prevents missed edge cases and protects delivery
                    margins.
                  </p>
                </div>

                <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {TEAM_BENEFITS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.title} className="br-card p-6 space-y-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EEF3FF] text-[#2447A8]">
                          <Icon className="h-5 w-5" />
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#172033]">
                          {item.title}
                        </h3>
                        <p className="text-[15px] leading-relaxed text-[#475467]">
                          {item.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* 8. FAQ SECTION */}
            <section className="bg-[#F7F8FA] border-b border-[#E4E7EC] py-16 lg:py-20">
              <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                <div className="text-center max-w-2xl mx-auto">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#2447A8]">FAQ</p>
                  <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#172033]">
                    Frequently asked questions
                  </h2>
                  <p className="mt-3 text-base text-[#475467]">
                    Everything teams ask before adopting BriefReady in client discovery.
                  </p>
                </div>

                <div className="mt-10 rounded-xl border border-[#E4E7EC] bg-white divide-y divide-[#E4E7EC]">
                  {FAQ_ITEMS.map((item, idx) => {
                    const isOpen = openFaq === idx;
                    return (
                      <div key={item.q} className="px-6 py-5">
                        <button
                          type="button"
                          onClick={() => setOpenFaq(isOpen ? null : idx)}
                          aria-expanded={isOpen}
                          className="flex w-full items-center justify-between gap-4 text-left font-display font-bold text-[#172033] cursor-pointer"
                        >
                          <span className="text-base">{item.q}</span>
                          <ChevronDown
                            className={`h-4 w-4 shrink-0 text-[#475467] transition-transform ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <p className="mt-3 text-[15px] leading-relaxed text-[#475467]">
                            {item.a}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* 9. FINAL CTA SECTION */}
            <section className="bg-white py-16 lg:py-20">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="rounded-xl bg-[#2447A8] px-6 py-12 sm:px-12 sm:py-14 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                  <div className="max-w-2xl space-y-2.5">
                    <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                      Ready to turn your next client request into a clear brief?
                    </h2>
                    <p className="text-base text-[#E6ECFF] leading-relaxed">
                      Start with a short message in Brief Review or launch the full requirement
                      analyzer with PDF and DOCX document support.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={onStartAnalyzing}
                      className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-bold text-[#2447A8] hover:bg-[#F7F8FA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Analyze a Project</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={onOpenDashboard}
                      className="inline-flex items-center gap-2 rounded-lg border border-white/40 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Open Dashboard</span>
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ============================================================
            LOGIN / REGISTRATION WORKSPACE ACCESS PAGES
           ============================================================ */}
        {(page === 'login' || page === 'register') && (
          <section className="animate-enter mx-auto max-w-md px-4 sm:px-6 py-16 lg:py-20">
            <div className="br-card p-6 sm:p-8 space-y-6">
              <div className="space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#2447A8]">
                  {page === 'login' ? 'Workspace Sign In' : 'Create Workspace Profile'}
                </p>
                <h1 className="font-display text-2xl font-bold text-[#172033]">
                  {page === 'login'
                    ? 'Sign in to BriefReady'
                    : 'Set up your BriefReady profile'}
                </h1>
                <p className="text-sm text-[#475467]">
                  Personalize your author profile for project briefs, team reports, and PDF/DOCX
                  cover pages.
                </p>
              </div>

              <form onSubmit={(e) => handleAuthSubmit(e, page)} noValidate className="space-y-4">
                {page === 'register' && (
                  <div>
                    <label htmlFor="auth-name" className="br-label">
                      Full Name <span className="text-[#B42318]">*</span>
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      value={authName}
                      onChange={(e) => {
                        setAuthName(e.target.value);
                        if (authError) setAuthError(null);
                      }}
                      placeholder="Alex Morgan"
                      className="br-input"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="br-label">
                    Work Email <span className="text-[#B42318]">*</span>
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    value={authEmail}
                    onChange={(e) => {
                      setAuthEmail(e.target.value);
                      if (authError) setAuthError(null);
                    }}
                    placeholder="name@company.com"
                    className="br-input"
                  />
                </div>

                {page === 'register' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="auth-org" className="br-label">
                        Organization
                      </label>
                      <input
                        id="auth-org"
                        type="text"
                        value={authOrg}
                        onChange={(e) => setAuthOrg(e.target.value)}
                        placeholder="Studio / Team"
                        className="br-input"
                      />
                    </div>
                    <div>
                      <label htmlFor="auth-role" className="br-label">
                        Role Title
                      </label>
                      <input
                        id="auth-role"
                        type="text"
                        value={authRole}
                        onChange={(e) => setAuthRole(e.target.value)}
                        placeholder="Product Lead"
                        className="br-input"
                      />
                    </div>
                  </div>
                )}

                {authError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-[#FECDCA] bg-[#FEF3F2] px-3.5 py-2.5 text-xs font-medium text-[#B42318]"
                  >
                    {authError}
                  </div>
                )}

                <button type="submit" className="br-btn-primary w-full py-2.5 text-sm">
                  {page === 'login' ? (
                    <>
                      <LogIn className="h-4 w-4" />
                      <span>Continue to Workspace</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4" />
                      <span>Create Profile &amp; Open Workspace</span>
                    </>
                  )}
                </button>
              </form>

              <div className="pt-4 border-t border-[#E4E7EC] flex flex-col gap-2 text-center text-xs text-[#475467]">
                {page === 'login' ? (
                  <p>
                    New to BriefReady?{' '}
                    <button
                      type="button"
                      onClick={() => navigateToPage('register')}
                      className="font-semibold text-[#2447A8] hover:underline cursor-pointer"
                    >
                      Set up workspace profile
                    </button>
                  </p>
                ) : (
                  <p>
                    Already set up?{' '}
                    <button
                      type="button"
                      onClick={() => navigateToPage('login')}
                      className="font-semibold text-[#2447A8] hover:underline cursor-pointer"
                    >
                      Sign in
                    </button>
                  </p>
                )}
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="font-semibold text-[#172033] hover:text-[#2447A8] cursor-pointer"
                >
                  Open workspace directly without signing in →
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ============================================================
            ABOUT PAGE
           ============================================================ */}
        {page === 'about' && (
          <section className="animate-enter mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-12">
            <div className="border-b border-[#E4E7EC] pb-8 space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#2447A8]">
                About BriefReady
              </p>
              <h1
                className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#172033]"
                style={{ textWrap: 'balance' }}
              >
                Bringing engineering discipline to the earliest stage of software delivery.
              </h1>
              <p className="max-w-3xl text-base leading-relaxed text-[#475467]">
                Most software delays begin before a single line of code is written—inside vague
                project briefs, overlooked dependencies, and unasked stakeholder questions.
                BriefReady gives product teams, agencies, and technical leads a verifiable way to
                clarify requests before work begins.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="br-card p-6 space-y-3">
                <ShieldCheck className="h-5 w-5 text-[#2447A8]" />
                <h2 className="font-display text-lg font-bold text-[#172033]">
                  Evidence-First Truthfulness
                </h2>
                <p className="text-[15px] leading-relaxed text-[#475467]">
                  Every confirmed requirement is cross-checked against the client’s original wording.
                  Assumptions and AI recommendations remain isolated from confirmed decisions.
                </p>
              </div>
              <div className="br-card p-6 space-y-3">
                <Users className="h-5 w-5 text-[#2447A8]" />
                <h2 className="font-display text-lg font-bold text-[#172033]">
                  Built for Client &amp; Dev Alignment
                </h2>
                <p className="text-[15px] leading-relaxed text-[#475467]">
                  Review high-risk clarification gaps with clients in plain language while producing
                  API endpoints, database schemas, and acceptance criteria for engineers.
                </p>
              </div>
              <div className="br-card p-6 space-y-3">
                <FileText className="h-5 w-5 text-[#2447A8]" />
                <h2 className="font-display text-lg font-bold text-[#172033]">
                  Export-Ready Documentation
                </h2>
                <p className="text-[15px] leading-relaxed text-[#475467]">
                  Move smoothly from initial discovery to signed-off A4 PDF, editable Microsoft Word
                  DOCX, and clean Markdown specifications.
                </p>
              </div>
            </div>

            <div className="br-card p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div>
                <h2 className="font-display text-xl font-bold text-[#172033]">
                  Explore BriefReady in action
                </h2>
                <p className="mt-1 text-sm text-[#475467]">
                  Run a real brief review or upload an existing project document to test the
                  workflow.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={onStartAnalyzing}
                  className="br-btn-primary px-5 py-2.5 text-sm"
                >
                  <span>Analyze a Project</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigateToPage('contact')}
                  className="br-btn-secondary px-4 py-2.5 text-sm"
                >
                  <span>Contact Us</span>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ============================================================
            CONTACT PAGE
           ============================================================ */}
        {page === 'contact' && (
          <section className="animate-enter mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-5 space-y-6">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#2447A8]">
                    Contact BriefReady
                  </p>
                  <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#172033]">
                    Get in touch with our product team
                  </h1>
                  <p className="mt-3 text-[15px] leading-relaxed text-[#475467]">
                    Have questions about requirement clarification workflows, PDF/DOCX exports, or
                    team adoption? Send us a message using the form.
                  </p>
                </div>

                <div className="br-card p-5 space-y-4 text-sm">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#667085]">
                      Product Support &amp; Documentation
                    </p>
                    <p className="mt-1 text-[#475467]">
                      Browse workflow guides and answers anytime from our self-serve resources.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold text-[#2447A8]">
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
                  <div className="pt-4 border-t border-[#E4E7EC]">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#667085]">
                      Workspace Availability
                    </p>
                    <p className="mt-1 text-xs text-[#475467] leading-relaxed">
                      BriefReady is available immediately online with zero waitlist to analyze client
                      requests and export specifications.
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 br-card p-6 sm:p-8">
                {contactSubmitted ? (
                  <div className="py-8 text-center space-y-4">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#ECFDF3] text-[#067647]">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <h2 className="font-display text-xl font-bold text-[#172033]">
                      Inquiry received
                    </h2>
                    <p className="text-sm text-[#475467] max-w-md mx-auto leading-relaxed">
                      Thank you, <strong>{contactName}</strong>. Your inquiry regarding{' '}
                      <strong>{contactTopic}</strong> has been recorded for review.
                    </p>
                    <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={resetContactForm}
                        className="br-btn-secondary px-4 py-2 text-xs"
                      >
                        Send Another Message
                      </button>
                      <button
                        type="button"
                        onClick={onStartAnalyzing}
                        className="br-btn-primary px-4 py-2 text-xs"
                      >
                        Open Analyzer
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} noValidate className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="contact-name" className="br-label">
                          Full Name <span className="text-[#B42318]">*</span>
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
                          className="br-input"
                        />
                        {contactErrors.name && (
                          <p className="mt-1 text-xs font-medium text-[#B42318]">
                            {contactErrors.name}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="contact-email" className="br-label">
                          Work Email <span className="text-[#B42318]">*</span>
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
                          className="br-input"
                        />
                        {contactErrors.email && (
                          <p className="mt-1 text-xs font-medium text-[#B42318]">
                            {contactErrors.email}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="contact-org" className="br-label">
                          Company or Team (Optional)
                        </label>
                        <input
                          id="contact-org"
                          type="text"
                          value={contactOrg}
                          onChange={(e) => setContactOrg(e.target.value)}
                          placeholder="Organization name"
                          className="br-input"
                        />
                      </div>

                      <div>
                        <label htmlFor="contact-topic" className="br-label">
                          Topic
                        </label>
                        <select
                          id="contact-topic"
                          value={contactTopic}
                          onChange={(e) => setContactTopic(e.target.value)}
                          className="br-input"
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
                      <label htmlFor="contact-message" className="br-label">
                        Message <span className="text-[#B42318]">*</span>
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
                        className="br-input"
                      />
                      {contactErrors.message && (
                        <p className="mt-1 text-xs font-medium text-[#B42318]">
                          {contactErrors.message}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-end pt-1">
                      <button type="submit" className="br-btn-primary px-5 py-2.5 text-sm">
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

        {/* ============================================================
            DOCUMENTATION, HELP, FAQ, PRIVACY, TERMS, 404
           ============================================================ */}
        {page === 'documentation' && (
          <section className="animate-enter mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-8">
            <div className="border-b border-[#E4E7EC] pb-6">
              <p className="text-xs font-bold uppercase tracking-wider text-[#2447A8]">
                Documentation
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold text-[#172033]">
                BriefReady Platform Guide
              </h1>
              <p className="mt-2 text-sm text-[#475467]">
                Reference documentation for Brief Review, Full Requirement Analyzer, and Document
                Studio exports.
              </p>
            </div>
            <div className="space-y-6">
              <div className="br-card p-6 space-y-2">
                <h2 className="font-display text-lg font-bold text-[#172033]">
                  1. Ephemeral Brief Review &amp; Verbatim Evidence Check
                </h2>
                <p className="text-[15px] text-[#475467] leading-relaxed">
                  Paste an informal client request into Brief Review to classify requirements into
                  Confirmed, Unclear, and Missing categories. Every Confirmed item requires a
                  verbatim substring match inside the original text; unverified quotes are
                  automatically downgraded to Unclear.
                </p>
              </div>
              <div className="br-card p-6 space-y-2">
                <h2 className="font-display text-lg font-bold text-[#172033]">
                  2. Full Specification Workspace &amp; PDF/DOCX Upload
                </h2>
                <p className="text-[15px] text-[#475467] leading-relaxed">
                  Open New Analysis to upload PDF, DOCX, TXT, or Markdown briefs, select domain
                  templates, and generate a complete 20-section breakdown covering Functional,
                  Non-Functional, API, Database, Security, Risk, and Milestone plans.
                </p>
              </div>
              <div className="br-card p-6 space-y-2">
                <h2 className="font-display text-lg font-bold text-[#172033]">
                  3. Document Studio &amp; Dual-Audience Exports
                </h2>
                <p className="text-[15px] text-[#475467] leading-relaxed">
                  Customize section order, headings, and notes, preview A4 pages, and export
                  Client-Ready Briefs or Developer Technical Specifications as vector PDF, editable
                  DOCX, Markdown, or direct A4 print.
                </p>
              </div>
            </div>
          </section>
        )}

        {page === 'help' && (
          <section className="animate-enter mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-8">
            <div className="border-b border-[#E4E7EC] pb-6">
              <p className="text-xs font-bold uppercase tracking-wider text-[#2447A8]">
                Help Center
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold text-[#172033]">
                Quick Start &amp; Troubleshooting
              </h1>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                {
                  title: 'Uploading existing PDF or DOCX briefs',
                  body: 'Open New Analysis or Document Analyzer in the workspace sidebar and drag-and-drop any text-based PDF, DOCX, TXT, or MD file up to 10 MB.',
                },
                {
                  title: 'Re-analyzing after client replies',
                  body: 'Open Client Questions inside any analyzed project, record answers, and click Submit Answers & Re-Analyze to update the brief and create a version snapshot.',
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
                <div key={card.title} className="br-card p-6">
                  <h2 className="font-display text-base font-bold text-[#172033]">{card.title}</h2>
                  <p className="mt-2 text-sm text-[#475467] leading-relaxed">{card.body}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {page === 'faq' && (
          <section className="animate-enter mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
            <div className="border-b border-[#E4E7EC] pb-6">
              <p className="text-xs font-bold uppercase tracking-wider text-[#2447A8]">
                Frequently Asked Questions
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold text-[#172033]">
                Answers to common product questions
              </h1>
            </div>
            <div className="mt-6 divide-y divide-[#E4E7EC] border-b border-[#E4E7EC]">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="py-5">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 text-left font-bold text-[#172033] cursor-pointer"
                    >
                      <span className="text-base">{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#475467] transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-3 text-[15px] leading-relaxed text-[#475467]">{item.a}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {page === 'privacy' && (
          <section className="animate-enter mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-6">
            <div className="border-b border-[#E4E7EC] pb-6">
              <p className="text-xs font-bold uppercase tracking-wider text-[#2447A8]">Legal</p>
              <h1 className="mt-2 font-display text-3xl font-bold text-[#172033]">
                Privacy Policy
              </h1>
            </div>
            <div className="br-card p-6 sm:p-8 space-y-4 text-[15px] leading-relaxed text-[#475467]">
              <p>
                <strong className="text-[#172033]">Ephemeral Brief Review Processing:</strong> Client
                requests submitted in the Brief Review tool are sent securely over HTTPS to our
                backend server and processed solely to return your structured analysis without
                permanent disk retention.
              </p>
              <p>
                <strong className="text-[#172033]">Workspace Projects:</strong> Projects saved in
                the Full Specification Workspace are persisted in your workspace storage so you can
                revisit versions, answer client questions, and export documents. You may export or
                clear all workspace history at any time from Settings.
              </p>
              <p>
                <strong className="text-[#172033]">API Key Protection:</strong> All AI provider
                credentials remain strictly server-side and are never exposed to client browsers.
              </p>
            </div>
          </section>
        )}

        {page === 'terms' && (
          <section className="animate-enter mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-6">
            <div className="border-b border-[#E4E7EC] pb-6">
              <p className="text-xs font-bold uppercase tracking-wider text-[#2447A8]">Legal</p>
              <h1 className="mt-2 font-display text-3xl font-bold text-[#172033]">
                Terms of Service
              </h1>
            </div>
            <div className="br-card p-6 sm:p-8 space-y-4 text-[15px] leading-relaxed text-[#475467]">
              <p>
                <strong className="text-[#172033]">Use of Platform:</strong> BriefReady assists
                teams in reviewing project requests, identifying missing information, drafting
                clarification questions, and structuring project briefs. Generated outputs should be
                reviewed and confirmed by qualified project stakeholders prior to contractual
                sign-off.
              </p>
              <p>
                <strong className="text-[#172033]">User Responsibility:</strong> Users are
                responsible for the accuracy and authorization of any client text or documents
                uploaded to the platform.
              </p>
            </div>
          </section>
        )}

        {page === 'not-found' && (
          <section className="animate-enter mx-auto max-w-2xl px-4 sm:px-6 py-20 text-center space-y-5">
            <p className="font-mono text-sm font-bold text-[#2447A8]">404 · Page Not Found</p>
            <h1 className="font-display text-3xl font-bold text-[#172033]">
              We couldn’t find that page
            </h1>
            <p className="text-base text-[#475467]">
              The page you requested may have been moved or is no longer available. Return to the
              homepage or open your BriefReady workspace.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigateToSection('top', 'home')}
                className="br-btn-primary px-5 py-2.5 text-sm"
              >
                Return Home
              </button>
              <button
                type="button"
                onClick={onOpenDashboard}
                className="br-btn-secondary px-5 py-2.5 text-sm"
              >
                Open Workspace
              </button>
            </div>
          </section>
        )}
      </main>

      {/* 10. PROFESSIONAL CORPORATE FOOTER */}
      <footer className="border-t border-[#E4E7EC] bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 lg:py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-4 space-y-3">
              <div className="flex items-center gap-2.5 font-display text-base font-bold text-[#172033]">
                <svg className="h-6 w-6 shrink-0" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                  <rect width="28" height="28" rx="6" fill="#2447A8" />
                  <path
                    d="M8.5 8.5H15.5C17.433 8.5 19 10.067 19 12C19 13.091 18.501 14.065 17.719 14.706C18.789 15.276 19.5 16.404 19.5 17.7C19.5 19.633 17.933 21 16 21H8.5V8.5Z"
                    stroke="#FFFFFF"
                    strokeWidth="1.9"
                    strokeLinejoin="round"
                  />
                  <path d="M8.5 14.5H16" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" />
                </svg>
                <span>BriefReady</span>
              </div>
              <p className="text-sm leading-relaxed text-[#475467] max-w-xs">
                AI-powered project brief review and requirement clarification platform for agencies,
                product managers, and engineering teams.
              </p>
            </div>

            <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-8 text-sm">
              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#172033]">
                  Product
                </p>
                <ul className="space-y-2 text-[#475467]">
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToSection('features', 'features')}
                      className="hover:text-[#2447A8] cursor-pointer"
                    >
                      Features
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToSection('how-it-works', 'how-it-works')}
                      className="hover:text-[#2447A8] cursor-pointer"
                    >
                      How It Works
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={onStartAnalyzing}
                      className="hover:text-[#2447A8] cursor-pointer"
                    >
                      AI Analysis
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={onOpenDashboard}
                      className="hover:text-[#2447A8] cursor-pointer"
                    >
                      Dashboard
                    </button>
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#172033]">
                  Company
                </p>
                <ul className="space-y-2 text-[#475467]">
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToPage('about')}
                      className="hover:text-[#2447A8] cursor-pointer"
                    >
                      About Us
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToPage('contact')}
                      className="hover:text-[#2447A8] cursor-pointer"
                    >
                      Contact
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToPage('login')}
                      className="hover:text-[#2447A8] cursor-pointer"
                    >
                      Workspace Login
                    </button>
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#172033]">
                  Resources
                </p>
                <ul className="space-y-2 text-[#475467]">
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToPage('documentation')}
                      className="hover:text-[#2447A8] cursor-pointer"
                    >
                      Documentation
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToPage('help')}
                      className="hover:text-[#2447A8] cursor-pointer"
                    >
                      Help Center
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToPage('faq')}
                      className="hover:text-[#2447A8] cursor-pointer"
                    >
                      FAQs
                    </button>
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#172033]">Legal</p>
                <ul className="space-y-2 text-[#475467]">
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToPage('privacy')}
                      className="hover:text-[#2447A8] cursor-pointer"
                    >
                      Privacy Policy
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigateToPage('terms')}
                      className="hover:text-[#2447A8] cursor-pointer"
                    >
                      Terms of Service
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-[#E4E7EC] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#667085]">
            <p>© {new Date().getFullYear()} BriefReady. All rights reserved.</p>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1.5 font-semibold text-[#475467] hover:text-[#2447A8] transition-colors cursor-pointer"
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
