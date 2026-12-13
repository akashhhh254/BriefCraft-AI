import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import mammoth from 'mammoth';
import { extractText as extractPdfText } from 'unpdf';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import {
  analyzeBriefReviewWithAI,
  analyzeProjectWithAI,
  analystChatAI,
  reanalyzeWithAnswersAI,
  regenerateSectionAI,
} from './server/ai.ts';
import {
  deleteProjectById,
  getProjectById,
  getProjectByShareToken,
  readAllProjects,
  upsertProject,
} from './server/storage.ts';
import { findChromiumExecutable, generateReportPdfBuffer } from './server/exportPdf.ts';
import { generateReportDocxBuffer } from './server/exportDocx.ts';
import type { ProjectInput, ProjectRecord, ReportType } from './src/types/briefready.ts';

function getFirebaseProjectId(): string | undefined {
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
      return cfg?.projectId;
    }
  } catch {
    // ignore missing config
  }
  return process.env.VITE_FIREBASE_PROJECT_ID;
}

const fbProjectId = getFirebaseProjectId();
const adminApp = fbProjectId
  ? getApps().length
    ? getApp()
    : initializeApp({ projectId: fbProjectId })
  : null;

interface AuthenticatedRequest extends Request {
  authUid?: string;
}

async function attachOptionalFirebaseUser(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ') && adminApp) {
    const token = authHeader.slice(7).trim();
    if (token) {
      try {
        const decoded = await getAuth(adminApp).verifyIdToken(token);
        req.authUid = decoded.uid;
      } catch {
        // invalid or expired token — do not attach authUid
      }
    }
  }
  next();
}

const app = express();
app.set('trust proxy', 1);
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '10mb' }));
app.use(attachOptionalFirebaseUser);

const aiRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many AI requests. Please wait a few minutes before trying again.' },
});

const uploadRateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many document uploads. Please wait a few minutes before retrying.' },
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

const ALLOWED_REPORT_TYPES = new Set<ReportType>([
  'client',
  'developer',
  'full',
  'checklist',
  'clarification',
]);

function normalizeReportType(val: unknown): ReportType {
  if (typeof val === 'string' && ALLOWED_REPORT_TYPES.has(val as ReportType)) {
    return val as ReportType;
  }
  return 'client';
}

function validateUploadedFileBuffer(ext: string, mimetype: string, buf: Buffer): string | null {
  if (!buf || buf.length === 0) {
    return 'Uploaded file is empty.';
  }
  if (ext === '.pdf') {
    const header = buf.subarray(0, 5).toString('ascii');
    if (header !== '%PDF-') {
      return 'Invalid PDF file signature. Please upload a valid PDF document.';
    }
    return null;
  }
  if (ext === '.docx') {
    const isZip = buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b;
    if (!isZip) {
      return 'Invalid DOCX file signature. Please upload a valid Word (.docx) document.';
    }
    return null;
  }
  if (ext === '.txt' || ext === '.md') {
    if (mimetype && !mimetype.startsWith('text/') && mimetype !== 'application/octet-stream' && mimetype !== 'text/markdown') {
      return 'Unsupported MIME type for text/markdown upload.';
    }
    if (buf.includes(0x00)) {
      return 'Binary data detected in text/markdown file.';
    }
    return null;
  }
  return 'Unsupported file format. Upload PDF, DOCX, TXT, or MD.';
}

// Health & capabilities check
app.get('/api/health', (_req, res) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const aiConfigured = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
  res.json({
    ok: true,
    aiConfigured,
    storageMode: fbProjectId ? 'cloud-firestore' : 'local-workspace',
    pdfEngine: findChromiumExecutable() ? 'chromium-a4' : 'pdfkit-fallback',
  });
});

// Project local-workspace fallback persistence routes (scoped if authUid present)
app.get('/api/projects', (req: AuthenticatedRequest, res) => {
  try {
    const all = readAllProjects();
    const projects = req.authUid
      ? all.filter((p) => !p.ownerUid || p.ownerUid === req.authUid)
      : all.filter((p) => !p.ownerUid);
    res.json({ projects });
  } catch {
    res.status(500).json({ error: 'Failed to load projects' });
  }
});

app.get('/api/projects/:id', (req: AuthenticatedRequest, res) => {
  const project = getProjectById(req.params.id);
  if (!project || (project.ownerUid && project.ownerUid !== req.authUid)) {
    res.status(404).json({ error: 'Project not found' });
    return;
  }
  res.json({ project });
});

app.post('/api/projects', (req: AuthenticatedRequest, res) => {
  try {
    const record = req.body as ProjectRecord;
    if (!record || !record.id || !record.input) {
      res.status(400).json({ error: 'Invalid project payload' });
      return;
    }
    const existing = getProjectById(record.id);
    if (existing?.ownerUid && existing.ownerUid !== req.authUid) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    const saved = upsertProject({
      ...record,
      ownerUid: req.authUid || record.ownerUid,
    });
    res.json({ project: saved });
  } catch {
    res.status(500).json({ error: 'Failed to save project' });
  }
});

app.put('/api/projects/:id', (req: AuthenticatedRequest, res) => {
  try {
    const record = req.body as ProjectRecord;
    if (!record || record.id !== req.params.id) {
      res.status(400).json({ error: 'Mismatched project ID' });
      return;
    }
    const existing = getProjectById(record.id);
    if (existing?.ownerUid && existing.ownerUid !== req.authUid) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    const saved = upsertProject({
      ...record,
      ownerUid: req.authUid || record.ownerUid,
    });
    res.json({ project: saved });
  } catch {
    res.status(500).json({ error: 'Failed to update project' });
  }
});

app.delete('/api/projects/:id', (req: AuthenticatedRequest, res) => {
  const existing = getProjectById(req.params.id);
  if (!existing || (existing.ownerUid && existing.ownerUid !== req.authUid)) {
    res.status(404).json({ error: 'Project not found' });
    return;
  }
  const deleted = deleteProjectById(req.params.id);
  if (!deleted) {
    res.status(404).json({ error: 'Project not found' });
    return;
  }
  res.json({ deleted: true });
});

// Shareable read-only link endpoint
app.get('/api/share/:token', (req, res) => {
  const project = getProjectByShareToken(req.params.token);
  if (!project) {
    res.status(404).json({ error: 'Shared report not found or sharing is disabled' });
    return;
  }
  res.json({
    project: {
      id: project.id,
      input: project.input,
      status: project.status,
      analysis: project.analysis,
      documentCustomizations: project.documentCustomizations,
      updatedAt: project.updatedAt,
    },
  });
});

// Ephemeral BriefReady 6-step client brief review
app.post('/api/brief-review', aiRateLimiter, async (req, res) => {
  try {
    const clientRequestText =
      typeof req.body?.clientRequestText === 'string' ? req.body.clientRequestText.trim() : '';
    if (clientRequestText.length < 10) {
      res.status(400).json({
        error: 'Please paste a client request of at least 10 characters to review.',
      });
      return;
    }
    if (clientRequestText.length > 25000) {
      res.status(400).json({
        error: 'Client request exceeds the 25,000-character limit.',
      });
      return;
    }
    const review = await analyzeBriefReviewWithAI(clientRequestText);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ review });
  } catch (err) {
    const status = (err as { statusCode?: number }).statusCode || 500;
    const message = err instanceof Error ? err.message : 'Brief review analysis failed';
    res.status(status).json({ error: message });
  }
});

// AI Analysis Endpoints
app.post('/api/analyze', aiRateLimiter, async (req, res) => {
  try {
    const input = req.body as ProjectInput;
    if (!input || typeof input.description !== 'string' || input.description.trim().length < 5) {
      res.status(400).json({
        error: 'Please provide a project description of at least 5 characters.',
      });
      return;
    }
    if (input.description.length > 35000) {
      res.status(400).json({
        error: 'Project description exceeds the 35,000-character limit.',
      });
      return;
    }
    const analysis = await analyzeProjectWithAI(input);
    res.json({ analysis });
  } catch (err) {
    const status = (err as { statusCode?: number }).statusCode || 500;
    const message = err instanceof Error ? err.message : 'AI analysis failed';
    res.status(status).json({ error: message });
  }
});

app.post('/api/reanalyze', aiRateLimiter, async (req, res) => {
  try {
    const { input, previousAnalysis, clientQuestions } = req.body;
    if (!input || !previousAnalysis || !Array.isArray(clientQuestions)) {
      res.status(400).json({ error: 'Missing input, previousAnalysis, or clientQuestions.' });
      return;
    }
    const analysis = await reanalyzeWithAnswersAI(input, previousAnalysis, clientQuestions);
    res.json({ analysis });
  } catch (err) {
    const status = (err as { statusCode?: number }).statusCode || 500;
    const message = err instanceof Error ? err.message : 'Re-analysis failed';
    res.status(status).json({ error: message });
  }
});

app.post('/api/regenerate-section', aiRateLimiter, async (req, res) => {
  try {
    const { input, currentAnalysis, sectionKey, feedback } = req.body;
    if (!input || !currentAnalysis || !sectionKey) {
      res.status(400).json({ error: 'Missing required fields for section regeneration.' });
      return;
    }
    const patch = await regenerateSectionAI(input, currentAnalysis, sectionKey, feedback);
    res.json({ patch });
  } catch (err) {
    const status = (err as { statusCode?: number }).statusCode || 500;
    const message = err instanceof Error ? err.message : 'Section regeneration failed';
    res.status(status).json({ error: message });
  }
});

app.post('/api/chat', aiRateLimiter, async (req, res) => {
  try {
    const { input, analysis, history, question } = req.body;
    if (!input || !analysis || typeof question !== 'string' || !question.trim()) {
      res.status(400).json({ error: 'Project context and a non-empty question are required.' });
      return;
    }
    const reply = await analystChatAI({
      input,
      analysis,
      history: Array.isArray(history) ? history : [],
      question: question.trim().slice(0, 4000),
    });
    res.json({ reply });
  } catch (err) {
    const status = (err as { statusCode?: number }).statusCode || 500;
    const message = err instanceof Error ? err.message : 'AI Business Analyst chat failed';
    res.status(status).json({ error: message });
  }
});

// Document Upload & Text Extraction (.pdf, .docx, .txt, .md)
app.post('/api/extract-document', uploadRateLimiter, upload.single('file'), async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No document file uploaded.' });
      return;
    }

    const ext = path.extname(file.originalname).toLowerCase();
    const validationErr = validateUploadedFileBuffer(ext, file.mimetype, file.buffer);
    if (validationErr) {
      res.status(400).json({ error: validationErr });
      return;
    }

    let extracted = '';

    if (ext === '.txt' || ext === '.md') {
      extracted = file.buffer.toString('utf8');
    } else if (ext === '.docx') {
      const result = await mammoth.extractRawText({ buffer: file.buffer });
      extracted = result.value;
    } else if (ext === '.pdf') {
      const result = await extractPdfText(new Uint8Array(file.buffer), { mergePages: true });
      extracted = Array.isArray(result.text) ? result.text.join('\n\n') : String(result.text ?? '');
    }

    const cleaned = extracted.replace(/\r\n/g, '\n').trim();
    if (!cleaned) {
      res.status(422).json({
        error: 'No readable text could be extracted from this file (it may be scanned or empty).',
      });
      return;
    }

    res.json({
      fileName: file.originalname,
      charCount: cleaned.length,
      text: cleaned,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to extract document text.',
    });
  }
});

// Document Export Routes
app.post('/api/export/pdf', async (req, res) => {
  try {
    const { input, analysis, reportType, customizations, includeCoverPage, includeToc } = req.body;
    if (!input || !analysis) {
      res.status(400).json({ error: 'Missing project data for PDF export.' });
      return;
    }
    const safeReportType = normalizeReportType(reportType);
    const buffer = await generateReportPdfBuffer({
      input,
      analysis,
      reportType: safeReportType,
      customizations,
      includeCoverPage: includeCoverPage !== false,
      includeToc: includeToc !== false,
    });
    const safeTitle = (analysis.projectTitle || input.title || 'briefready-report')
      .replace(/[^a-zA-Z0-9-_]+/g, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${safeTitle || 'briefready'}-${safeReportType}.pdf"`
    );
    res.send(buffer);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'PDF generation failed.',
    });
  }
});

app.post('/api/export/docx', async (req, res) => {
  try {
    const { input, analysis, reportType, customizations, includeCoverPage, includeToc } = req.body;
    if (!input || !analysis) {
      res.status(400).json({ error: 'Missing project data for DOCX export.' });
      return;
    }
    const safeReportType = normalizeReportType(reportType);
    const buffer = await generateReportDocxBuffer({
      input,
      analysis,
      reportType: safeReportType,
      customizations,
      includeCoverPage: includeCoverPage !== false,
      includeToc: includeToc !== false,
    });
    const safeTitle = (analysis.projectTitle || input.title || 'briefready-report')
      .replace(/[^a-zA-Z0-9-_]+/g, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase();
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${safeTitle || 'briefready'}-${safeReportType}.docx"`
    );
    res.send(buffer);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'DOCX generation failed.',
    });
  }
});

// Vite dev middleware or static production serving
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BriefReady server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
