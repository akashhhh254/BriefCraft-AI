import 'dotenv/config';
import express from 'express';
import path from 'path';
import multer from 'multer';
import mammoth from 'mammoth';
import { extractText as extractPdfText } from 'unpdf';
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
import type { ProjectInput, ProjectRecord } from './src/types/briefready.ts';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '10mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
});

// Health & capabilities check
app.get('/api/health', (_req, res) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const aiConfigured = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
  res.json({
    ok: true,
    aiConfigured,
    storageMode: 'local-workspace',
    pdfEngine: findChromiumExecutable() ? 'chromium-a4' : 'pdfkit-fallback',
  });
});

// Project persistence routes
app.get('/api/projects', (_req, res) => {
  try {
    const projects = readAllProjects();
    res.json({ projects });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load projects' });
  }
});

app.get('/api/projects/:id', (req, res) => {
  const project = getProjectById(req.params.id);
  if (!project) {
    res.status(404).json({ error: 'Project not found' });
    return;
  }
  res.json({ project });
});

app.post('/api/projects', (req, res) => {
  try {
    const record = req.body as ProjectRecord;
    if (!record || !record.id || !record.input) {
      res.status(400).json({ error: 'Invalid project payload' });
      return;
    }
    const saved = upsertProject(record);
    res.json({ project: saved });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save project' });
  }
});

app.put('/api/projects/:id', (req, res) => {
  try {
    const record = req.body as ProjectRecord;
    if (!record || record.id !== req.params.id) {
      res.status(400).json({ error: 'Mismatched project ID' });
      return;
    }
    const saved = upsertProject(record);
    res.json({ project: saved });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update project' });
  }
});

app.delete('/api/projects/:id', (req, res) => {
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

// Ephemeral BriefReady 6-step client brief review (no permanent storage)
app.post('/api/brief-review', async (req, res) => {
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
app.post('/api/analyze', async (req, res) => {
  try {
    const input = req.body as ProjectInput;
    if (!input || typeof input.description !== 'string' || input.description.trim().length < 5) {
      res.status(400).json({
        error: 'Please provide a project description of at least 5 characters.',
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

app.post('/api/reanalyze', async (req, res) => {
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

app.post('/api/regenerate-section', async (req, res) => {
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

app.post('/api/chat', async (req, res) => {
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
      question: question.trim(),
    });
    res.json({ reply });
  } catch (err) {
    const status = (err as { statusCode?: number }).statusCode || 500;
    const message = err instanceof Error ? err.message : 'AI Business Analyst chat failed';
    res.status(status).json({ error: message });
  }
});

// Document Upload & Text Extraction (.pdf, .docx, .txt, .md)
app.post('/api/extract-document', upload.single('file'), async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No document file uploaded.' });
      return;
    }

    const ext = path.extname(file.originalname).toLowerCase();
    let extracted = '';

    if (ext === '.txt' || ext === '.md') {
      extracted = file.buffer.toString('utf8');
    } else if (ext === '.docx') {
      const result = await mammoth.extractRawText({ buffer: file.buffer });
      extracted = result.value;
    } else if (ext === '.pdf') {
      const result = await extractPdfText(new Uint8Array(file.buffer), { mergePages: true });
      extracted = Array.isArray(result.text) ? result.text.join('\n\n') : String(result.text ?? '');
    } else {
      res.status(400).json({ error: 'Unsupported file format. Upload PDF, DOCX, TXT, or MD.' });
      return;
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
    const buffer = await generateReportPdfBuffer({
      input,
      analysis,
      reportType: reportType === 'developer' ? 'developer' : 'client',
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
      `attachment; filename="${safeTitle || 'briefready'}-${reportType || 'client'}.pdf"`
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
    const buffer = await generateReportDocxBuffer({
      input,
      analysis,
      reportType: reportType === 'developer' ? 'developer' : 'client',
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
      `attachment; filename="${safeTitle || 'briefready'}-${reportType || 'client'}.docx"`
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
