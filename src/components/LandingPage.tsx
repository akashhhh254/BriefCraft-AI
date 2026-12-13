import { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Languages,
  Layers,
  MessageSquareMore,
  Printer,
  ShieldAlert,
} from 'lucide-react';

interface LandingPageProps {
  onStartAnalyzing: () => void;
  onOpenDashboard: () => void;
  onTryExample: () => void;
  projectCount: number;
}

const PREVIEW_TABS = [
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'missing', label: 'Missing Info' },
  { id: 'ambiguous', label: 'Ambiguities' },
  { id: 'questions', label: 'Client Questions' },
] as const;

const FAQ_ITEMS = [
  {
    q: 'Does BriefReady invent missing project details like budget or deadlines?',
    a: 'No. BriefReady separates explicitly stated requirements from missing details, ambiguities, and assumptions. If the client has not stated a budget, timeline, or hosting preference, it is flagged as missing information with a targeted clarification question.',
  },
  {
    q: 'What export formats are generated?',
    a: 'BriefReady exports two tailored documents—a Client-Ready Project Brief and a Developer Technical Specification—as genuine A4 PDF files, editable Microsoft Word (.docx) files, clean A4 print layouts, and optional Markdown.',
  },
  {
    q: 'Does it support Hindi and bilingual project briefs?',
    a: 'Yes. You can paste project descriptions in English, Hindi (Devanagari), or mixed Hinglish, choose your output language, and export A4 PDF and DOCX files with proper Unicode Devanagari typography.',
  },
  {
    q: 'How does the interactive Client Question workflow work?',
    a: 'After initial analysis, you can edit, add, remove, and prioritize questions grouped by category. Once the client answers, submit their responses to re-analyze and update the scope, readiness score, and final project brief.',
  },
];

export function LandingPage({
  onStartAnalyzing,
  onOpenDashboard,
  onTryExample,
  projectCount,
}: LandingPageProps) {
  const [previewTab, setPreviewTab] = useState<(typeof PREVIEW_TABS)[number]['id']>('confirmed');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [imgError, setImgError] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            BriefCraft AI
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#features"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#preview"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Preview
            </a>
            <a
              href="#faq"
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              FAQ
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={onStartAnalyzing}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Start Analyzing</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main id="top">
        <section className="mx-auto max-w-7xl px-6 pt-14 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide text-blue-700 dark:text-blue-400">
                From Vague Ideas to Crystal-Clear Project Briefs
              </p>
              <h1
                className="mt-3 font-display font-bold tracking-tight text-slate-900 dark:text-white leading-[1.12]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.4rem)', textWrap: 'balance' }}
              >
                Turn Unclear Ideas Into Clear Project Plans.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
                Analyze client requests, discover missing requirements, generate intelligent
                clarification questions, and create professional project documentation with AI.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onStartAnalyzing}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Start Analyzing</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href="#features"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-5 py-3 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Features
                </a>
                {projectCount > 0 && (
                  <button
                    type="button"
                    onClick={onOpenDashboard}
                    className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open Dashboard ({projectCount})
                  </button>
                )}
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span>20 Structured Brief Sections</span>
                <span aria-hidden="true">·</span>
                <span>English &amp; Hindi Support</span>
                <span aria-hidden="true">·</span>
                <span>Client &amp; Developer A4 PDF / DOCX</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[300px] overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                {!imgError ? (
                  <img
                    src="/src/assets/images/hero_briefready_studio_1797150641798.jpg"
                    alt="Software architecture desk with structured project briefs and specification sheets"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-[320px] flex-col justify-between bg-slate-100 dark:bg-slate-900 p-8">
                    <FileCheck2 className="h-8 w-8 text-blue-700 dark:text-blue-400" />
                    <div>
                      <p className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                        Structured Requirement Engineering
                      </p>
                      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                        Confirmed facts, open questions, technical scope, and A4 exportable briefs.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Example Analysis Preview */}
        <section
          id="preview"
          className="border-y border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-16 lg:py-20"
        >
          <div className="mx-auto max-w-7xl px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl lg:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  See how vague client messages become clear specifications
                </h2>
                <p className="mt-2 max-w-2xl text-sm lg:text-base text-slate-600 dark:text-slate-400">
                  Every input is audited for explicit facts, missing scope, ambiguous phrasing, and
                  actionable discovery questions before development begins.
                </p>
              </div>
              <button
                type="button"
                onClick={onTryExample}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Analyze This Sample</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Before Column */}
              <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                    <span>Input · Raw Client Message</span>
                    <span className="font-mono tabular-nums">318 chars</span>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    “We want an online store where local artisans can sell handmade goods like
                    pottery, textiles, and jewelry. Customers should be able to browse, search, add
                    to cart, and pay online. Sellers need a way to upload products and check orders.
                    We also want an admin panel to manage everything. Make it fast, modern, and
                    mobile-friendly so we can launch soon.”
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  Typical problem: Missing payment split rules, shipping workflow, budget, and
                  launch timeline.
                </div>
              </div>

              {/* After Column */}
              <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Output · Structured BriefCraft AI Analysis
                  </span>
                  <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-900 p-1">
                    {PREVIEW_TABS.map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setPreviewTab(tab.id)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          previewTab === tab.id
                            ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-5 space-y-3 text-sm">
                  {previewTab === 'confirmed' && (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      <div className="py-2.5 flex items-start justify-between gap-4">
                        <div>
                          <p className="font-medium text-slate-900 dark:text-white">
                            Multi-vendor catalog &amp; buyer checkout
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Evidence: “browse, search, add to cart, and pay online”
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
                          Confirmed · High
                        </span>
                      </div>
                      <div className="py-2.5 flex items-start justify-between gap-4">
                        <div>
                          <p className="font-medium text-slate-900 dark:text-white">
                            Artisan seller product &amp; order management
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Evidence: “Sellers need a way to upload products and check orders”
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
                          Confirmed · High
                        </span>
                      </div>
                      <div className="py-2.5 flex items-start justify-between gap-4">
                        <div>
                          <p className="font-medium text-slate-900 dark:text-white">
                            Administrative oversight dashboard
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Evidence: “admin panel to manage everything”
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
                          Confirmed · Medium
                        </span>
                      </div>
                    </div>
                  )}

                  {previewTab === 'missing' && (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      <div className="py-2.5 flex items-start justify-between gap-4">
                        <div>
                          <p className="font-medium text-slate-900 dark:text-white">
                            Marketplace commission &amp; seller payout model
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Determines payment gateway split-payout architecture and tax reporting.
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-red-700 dark:text-red-400 whitespace-nowrap shrink-0">
                          Critical Gap
                        </span>
                      </div>
                      <div className="py-2.5 flex items-start justify-between gap-4">
                        <div>
                          <p className="font-medium text-slate-900 dark:text-white">
                            Shipping carriers, returns, and fulfillment responsibility
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Needed to scope shipping calculators, tracking webhooks, and refunds.
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap shrink-0">
                          High Gap
                        </span>
                      </div>
                    </div>
                  )}

                  {previewTab === 'ambiguous' && (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      <div className="py-2.5">
                        <p className="font-medium text-slate-900 dark:text-white">
                          “Admin panel to manage everything”
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          Clarification needed: Does admin approval happen before seller onboarding
                          and product publishing, or only during disputes and refunds?
                        </p>
                      </div>
                      <div className="py-2.5">
                        <p className="font-medium text-slate-900 dark:text-white">
                          “Launch soon” &amp; “Fast”
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          Clarification needed: Exact target launch date and expected initial
                          monthly traffic volume.
                        </p>
                      </div>
                    </div>
                  )}

                  {previewTab === 'questions' && (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      <div className="py-2.5">
                        <p className="text-xs text-blue-700 dark:text-blue-400 font-medium">
                          Integrations · Critical
                        </p>
                        <p className="font-medium text-slate-900 dark:text-white mt-0.5">
                          Which payment methods and payout flow are required (e.g., Stripe Connect,
                          Razorpay Route, UPI, or manual payouts)?
                        </p>
                      </div>
                      <div className="py-2.5">
                        <p className="text-xs text-blue-700 dark:text-blue-400 font-medium">
                          Timeline &amp; Budget · High
                        </p>
                        <p className="font-medium text-slate-900 dark:text-white mt-0.5">
                          What is the target launch date and fixed Phase 1 budget range?
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="mx-auto max-w-7xl px-6 py-16 lg:py-20">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl lg:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              How BriefCraft AI works
            </h2>
            <p className="mt-2 text-sm lg:text-base text-slate-600 dark:text-slate-400">
              A three-step workflow from unstructured client notes to signed-off documentation.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-slate-200 dark:border-slate-800 pt-8">
            <div>
              <p className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">
                01. Capture Request
              </p>
              <h3 className="mt-2 font-display text-lg font-semibold text-slate-900 dark:text-white">
                Paste notes or upload a brief
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Enter raw client messages, meeting transcripts, or upload an existing PDF or DOCX
                specification in English or Hindi.
              </p>
            </div>
            <div>
              <p className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">
                02. Clarify Gaps &amp; Contradictions
              </p>
              <h3 className="mt-2 font-display text-lg font-semibold text-slate-900 dark:text-white">
                Review questions and re-analyze
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Examine confirmed requirements separately from assumptions, capture client answers,
                and regenerate an updated scope with version tracking.
              </p>
            </div>
            <div>
              <p className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">
                03. Export Client &amp; Dev Briefs
              </p>
              <h3 className="mt-2 font-display text-lg font-semibold text-slate-900 dark:text-white">
                Edit and publish A4 documents
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Fine-tune sections in the document editor, preview A4 pages, and export Client-Ready
                or Developer Technical reports as PDF or DOCX.
              </p>
            </div>
          </div>
        </section>

        {/* Core Features Asymmetric Bento */}
        <section
          id="features"
          className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-16 lg:py-20"
        >
          <div className="mx-auto max-w-7xl px-6">
            <h2 className="font-display text-2xl lg:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Built for requirement clarity and real document delivery
            </h2>
            <p className="mt-2 max-w-2xl text-sm lg:text-base text-slate-600 dark:text-slate-400">
              Every module addresses a concrete failure point in project discovery and scoping.
            </p>

            <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-6">
                <ShieldAlert className="h-5 w-5 text-blue-700 dark:text-blue-400" />
                <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Truthful Separation of Facts, Gaps, and Assumptions
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Never confuse an AI assumption with a client decision. Confirmed requirements cite
                  exact input evidence, missing parameters stay flagged, and conflicting statements
                  are surfaced by the contradiction detector.
                </p>
              </div>

              <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-6">
                <MessageSquareMore className="h-5 w-5 text-blue-700 dark:text-blue-400" />
                <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Interactive Client Clarification Loop
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Categorized questions across Business, UI/UX, Technical, Budget, Timeline, and
                  Security. Record client replies and re-analyze while preserving the original
                  request.
                </p>
              </div>

              <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-6">
                <Languages className="h-5 w-5 text-blue-700 dark:text-blue-400" />
                <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                  English &amp; Hindi Unicode Support
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Submit English, Hindi, or mixed-language briefs and export formatted Devanagari
                  PDF and DOCX files without glyph breakage.
                </p>
              </div>

              <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-6">
                <Layers className="h-5 w-5 text-blue-700 dark:text-blue-400" />
                <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Dual-Audience Reports &amp; Version Comparison
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Generate a non-technical Client-Ready Brief for stakeholder sign-off and a separate
                  Developer Technical Specification covering database entities, workflows, security,
                  and acceptance criteria—with full version diffing.
                </p>
              </div>
            </div>

            {/* Export Formats Showcase */}
            <div className="mt-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    Publication-grade document exports
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Consistent A4 formatting with cover pages, table of contents, repeating table
                    headers, and page numbering.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onStartAnalyzing}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-white px-4 py-2 text-sm font-medium text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Create Your First Brief
                </button>
              </div>

              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="flex items-start gap-3">
                  <FileText className="h-5 w-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      A4 Vector PDF
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      Cover page, TOC, multi-page tables, headers &amp; footers.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <FileSpreadsheet className="h-5 w-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Editable DOCX
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      Native Word headings, tables, and styles for Microsoft Word &amp; Docs.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Printer className="h-5 w-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Direct A4 Print
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      Dedicated print stylesheet hides UI chrome and preserves margins.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <FileCheck2 className="h-5 w-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Markdown Export
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                      Clean developer-ready Markdown for repositories and wikis.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="mx-auto max-w-4xl px-6 py-16 lg:py-20">
          <h2 className="font-display text-2xl lg:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Frequently asked questions
          </h2>
          <div className="mt-8 divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="py-4">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left font-medium text-slate-900 dark:text-white cursor-pointer"
                  >
                    <span className="text-sm lg:text-base">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-6 py-8 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              BriefCraft AI
            </span>
            <span aria-hidden="true">·</span>
            <span>From Vague Ideas to Clear Project Briefs</span>
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={onOpenDashboard}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={onStartAnalyzing}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              New Analysis
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
