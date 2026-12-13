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
  { id: 'saas', label: 'Multi-Tenant B2B SaaS', category: 'SaaS Platform', hint: 'RBAC, billing, tenant isolation' },
  { id: 'marketplace', label: 'Two-Sided Marketplace', category: 'E-Commerce & Marketplace', hint: 'Buyers, sellers, payouts, admin' },
  { id: 'mobile', label: 'Mobile Application', category: 'Mobile App', hint: 'iOS/Android flows, offline & push' },
  { id: 'internal', label: 'Internal Ops Dashboard', category: 'Internal Business Tool', hint: 'Workflows, approvals, audit trails' },
];

export const SAMPLE_PROJECT_INPUTS: Array<{ label: string; badge: string; input: ProjectInput }> = [
  {
    label: 'Vague E-Commerce Request',
    badge: 'English · Vague',
    input: {
      title: 'Local Artisan Marketplace',
      category: 'E-Commerce & Marketplace',
      language: 'English',
      templatePreset: 'marketplace',
      industry: 'Retail / Handicrafts',
      targetAudience: 'Independent craft sellers and online shoppers',
      description:
        'We want an online store where local artisans can sell handmade goods like pottery, textiles, and jewelry. Customers should be able to browse, search, add to cart, and pay online. Sellers need a way to upload products and check orders. We also want an admin panel to manage everything. Make it fast, modern, and mobile-friendly so we can launch soon.',
    },
  },
  {
    label: 'Detailed SaaS Specification',
    badge: 'English · Detailed',
    input: {
      title: 'ClinicFlow Appointment & Billing Portal',
      category: 'Healthcare / EdTech',
      language: 'English',
      templatePreset: 'saas',
      industry: 'Outpatient Healthcare Clinics',
      targetAudience: 'Multi-doctor clinics, receptionists, and patients',
      budget: '$25,000 fixed scope for Phase 1',
      timeline: '10 weeks to production pilot',
      description:
        'Build a multi-tenant web portal for small outpatient clinics (3-15 doctors). Patients must book appointments online by doctor specialty, receive SMS and email reminders 24 hours before visits, and pay consultation fees via Stripe. Receptionists manage daily walk-ins, reschedule slots, and generate PDF invoices. Doctors need a daily queue view, consultation notes history, and e-prescription PDF export. Authentication requires role-based access control (Admin, Doctor, Receptionist, Patient) with 2FA for clinic staff. All patient records must be encrypted at rest and audit-logged. Phase 1 excludes insurance claims EDI integration and native mobile apps.',
    },
  },
  {
    label: 'Hindi Business App Request',
    badge: 'Hindi · हिंदी',
    input: {
      title: 'किसान मंडी और फसल बिक्री ऐप',
      category: 'AgriTech / GovTech',
      language: 'Hindi',
      templatePreset: 'marketplace',
      industry: 'Agriculture & Supply Chain',
      targetAudience: 'किसान और स्थानीय थोक खरीदार',
      description:
        'हमें किसानों के लिए एक वेब और मोबाइल प्लेटफॉर्म बनाना है जहाँ किसान अपनी फसल (गेहूँ, धान, सब्ज़ियाँ) की मात्रा और कीमत लिस्ट कर सकें। खरीदार नजदीकी मंडी के हिसाब से फसल देख सकें, सीधे ऑर्डर दे सकें और ऑनलाइन या कैश पेमेंट कर सकें। किसानों को रोज़ के मंडी भाव का अपडेट और ऑर्डर स्टेटस SMS से मिलना चाहिए। एडमिन पैनल से नए किसानों का वेरिफिकेशन और विवाद सुलझाने की सुविधा भी चाहिए।',
    },
  },
  {
    label: 'Hinglish Startup Brief',
    badge: 'Hinglish',
    input: {
      title: 'TiffinBox Daily Meal Subscription App',
      category: 'Mobile App',
      language: 'Hinglish',
      templatePreset: 'mobile',
      industry: 'FoodTech / Subscriptions',
      targetAudience: 'College students and working professionals in metro cities',
      description:
        'Hume ek daily tiffin subscription app banana hai jisme customers weekly ya monthly lunch/dinner plan subscribe kar sakein. Users menu customize kar sakein, delivery pause kar sakein aur UPI se pay kar sakein. Kitchen partners ko subah 8 baje tak daily order count chahiye aur delivery riders ke liye simple route status update app chahiye.',
    },
  },
];

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw), theme: 'light' };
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
