import type {
  ActivityEntry,
  DocumentCustomizations,
  ExportLogEntry,
  ProjectInput,
  ProjectRecord,
  UserSettings,
} from '../types/briefready';
import { DEFAULT_SECTION_ORDER } from '../types/briefready';

const PROJECTS_KEY = 'briefready_projects_v1';
const SETTINGS_KEY = 'briefready_settings_v1';
const ACTIVITY_KEY = 'briefready_activity_v1';
const EXPORTS_KEY = 'briefready_exports_v1';

export const DEFAULT_SETTINGS: UserSettings = {
  displayName: 'Product Lead',
  organization: 'BriefReady Workspace',
  roleTitle: 'Solutions Architect',
  preferredLanguage: 'English',
  theme: 'light',
  defaultReportType: 'client',
  defaultTemplate: 'minimal',
  includeCoverPage: true,
  includeToc: true,
  compactTables: false,
};

export const DEFAULT_CUSTOMIZATIONS: DocumentCustomizations = {
  sectionOrder: [...DEFAULT_SECTION_ORDER],
  hiddenSections: [],
  sectionHeadingOverrides: {},
  customNotes: {},
  template: 'minimal',
  versionLabel: 'v1.0',
};

export const PROJECT_TEMPLATE_PRESETS: Array<{
  id: string;
  label: string;
  category: string;
  hint: string;
}> = [
  { id: 'standard', label: 'General Software Brief', category: 'Web Application', hint: 'Standard web or product scoping' },
  { id: 'ecommerce', label: 'E-Commerce Storefront', category: 'E-Commerce & Marketplace', hint: 'Catalog, cart, checkout, order admin' },
  { id: 'restaurant', label: 'Restaurant & Ordering', category: 'Hospitality & Food', hint: 'Menu, table booking, delivery flow' },
  { id: 'mobile', label: 'Mobile Application', category: 'Mobile App', hint: 'iOS/Android flows, offline & push' },
  { id: 'education', label: 'Education & LMS Platform', category: 'EdTech & Learning', hint: 'Courses, quizzes, progress tracking' },
  { id: 'portfolio', label: 'Portfolio & Agency Showcase', category: 'Brand & Portfolio', hint: 'Case studies, inquiry forms, CMS' },
  { id: 'management', label: 'Operations Management System', category: 'Internal Business Tool', hint: 'Workflows, roles, approvals, audit logs' },
];

export const SAMPLE_PROJECT_INPUTS: Array<{ label: string; badge: string; input: ProjectInput }> = [
  {
    label: 'E-commerce website',
    badge: 'Retail · Vague',
    input: {
      title: 'Modern Clothing E-Commerce Store',
      category: 'E-Commerce & Marketplace',
      language: 'English',
      templatePreset: 'ecommerce',
      industry: 'Apparel & Retail',
      targetAudience: 'Online clothing shoppers and store administrators',
      description:
        'I need a modern e-commerce website for my clothing business. Customers should be able to browse categories, view product sizes and colors, add items to a cart, and pay online. I also need an admin dashboard to upload products and track orders. It should be fast and user-friendly. Complete it as soon as possible.',
    },
  },
  {
    label: 'Restaurant website',
    badge: 'Hospitality',
    input: {
      title: 'Saffron Kitchen Restaurant & Reservations',
      category: 'Hospitality & Food',
      language: 'English',
      templatePreset: 'restaurant',
      industry: 'Food & Hospitality',
      targetAudience: 'Local diners and takeaway customers',
      description:
        'Build a website for my restaurant. Visitors should see our digital menu with photos, opening hours, location map, and book a table online. We also want customers to order takeaway food on the website and get instant confirmation. Make the design warm and easy to use on mobile phones.',
    },
  },
  {
    label: 'Mobile application',
    badge: 'iOS / Android',
    input: {
      title: 'TiffinBox Daily Meal Subscription App',
      category: 'Mobile App',
      language: 'English',
      templatePreset: 'mobile',
      industry: 'FoodTech & Subscriptions',
      targetAudience: 'Students and working professionals ordering daily meals',
      description:
        'We want a mobile application for daily tiffin meal subscriptions where customers can subscribe to weekly or monthly lunch and dinner plans, customize upcoming meals, pause deliveries before 8 AM, and pay via UPI or cards. Kitchen staff need a morning order summary and delivery riders need a route checklist.',
    },
  },
  {
    label: 'Education platform',
    badge: 'EdTech · LMS',
    input: {
      title: 'SkillBridge Cohort Learning Platform',
      category: 'EdTech & Learning',
      language: 'English',
      templatePreset: 'education',
      industry: 'Education Technology',
      targetAudience: 'Instructors, enrolled students, and academic coordinators',
      description:
        'Create an online education platform where instructors publish video courses, reading materials, and timed quizzes. Students should enroll in courses, track lesson completion progress, download certificates, and ask questions in lesson discussions. Admins need cohort analytics and enrollment management.',
    },
  },
  {
    label: 'Portfolio website',
    badge: 'Creative Studio',
    input: {
      title: 'Studio K Architecture Portfolio',
      category: 'Brand & Portfolio',
      language: 'English',
      templatePreset: 'portfolio',
      industry: 'Architecture & Design',
      targetAudience: 'Prospective commercial clients and press reviewers',
      description:
        'We need a clean portfolio website to showcase our architecture case studies with high-resolution galleries, project filters by sector, studio team bios, and a project inquiry form that emails submissions to our team. We also want to easily add new projects ourselves without editing code.',
    },
  },
  {
    label: 'Management system',
    badge: 'B2B Operations',
    input: {
      title: 'ClinicFlow Operations & Appointment System',
      category: 'Internal Business Tool',
      language: 'English',
      templatePreset: 'management',
      industry: 'Healthcare Operations',
      targetAudience: 'Clinic administrators, receptionists, doctors, and patients',
      budget: '$25,000 fixed Phase 1 budget',
      timeline: '10 weeks to pilot launch',
      description:
        'Build a clinic management system for 3 to 15 doctors. Patients book appointments by specialty and receive reminders 24 hours before visits. Receptionists manage daily check-ins, reschedule slots, and generate PDF invoices. Doctors need a queue view, consultation notes, and role-based access control for Admin, Doctor, Receptionist, and Patient.',
    },
  },
];

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      theme: parsed?.theme === 'dark' ? 'dark' : 'light',
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: UserSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadLocalProjects(): ProjectRecord[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalProjects(projects: ProjectRecord[]): void {
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
}

export function loadActivities(): ActivityEntry[] {
  try {
    const raw = localStorage.getItem(ACTIVITY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordActivity(
  projectId: string,
  projectTitle: string,
  action: string
): ActivityEntry[] {
  const existing = loadActivities();
  const next: ActivityEntry[] = [
    {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      projectId,
      projectTitle,
      action,
      timestamp: new Date().toISOString(),
    },
    ...existing,
  ].slice(0, 40);
  localStorage.setItem(ACTIVITY_KEY, JSON.stringify(next));
  return next;
}

export function loadExportHistory(): ExportLogEntry[] {
  try {
    const raw = localStorage.getItem(EXPORTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordExportLog(entry: Omit<ExportLogEntry, 'id' | 'timestamp'>): ExportLogEntry[] {
  const existing = loadExportHistory();
  const next: ExportLogEntry[] = [
    {
      ...entry,
      id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
    },
    ...existing,
  ].slice(0, 60);
  localStorage.setItem(EXPORTS_KEY, JSON.stringify(next));
  return next;
}

export function clearAllLocalData(): void {
  localStorage.removeItem(PROJECTS_KEY);
  localStorage.removeItem(ACTIVITY_KEY);
  localStorage.removeItem(EXPORTS_KEY);
}
