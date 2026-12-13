import fs from 'fs';
import { chromium } from 'playwright-core';
import PDFDocument from 'pdfkit';
import type {
  AnalysisData,
  DocumentCustomizations,
  ProjectInput,
  ReportType,
} from '../src/types/briefready.ts';
import { buildReportHtml, getOrderedSectionsForReport } from './reportHtml.ts';
import { SECTION_LABELS } from '../src/types/briefready.ts';

const CHROMIUM_CANDIDATES = [
  process.env.CHROMIUM_EXECUTABLE_PATH,
  '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell',
  '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome',
].filter((p): p is string => Boolean(p));

export function findChromiumExecutable(): string | undefined {
  for (const candidate of CHROMIUM_CANDIDATES) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return undefined;
}

export async function generateReportPdfBuffer(params: {
  input: ProjectInput;
  analysis: AnalysisData;
  reportType: ReportType;
  customizations?: DocumentCustomizations;
  includeCoverPage?: boolean;
  includeToc?: boolean;
}): Promise<Buffer> {
  const executablePath = findChromiumExecutable();
  const docTitle =
    params.customizations?.reportTitleOverride?.trim() ||
    params.analysis.projectTitle ||
    params.input.title ||
    'BriefReady Report';

  if (executablePath) {
    const html = buildReportHtml(params);
    const browser = await chromium.launch({
      executablePath,
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });
    try {
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'load' });
      const reportTypeLabel =
        params.reportType === 'client' ? 'Client-Ready Brief' : 'Developer Technical Report';
      const pdfBytes = await page.pdf({
        format: 'A4',
        printBackground: true,
        displayHeaderFooter: true,
        margin: {
          top: '22mm',
          right: '16mm',
          bottom: '22mm',
          left: '16mm',
        },
        headerTemplate: `
          <div style="width:100%;font-size:8px;color:#64748b;padding:0 16mm;display:flex;justify-content:space-between;font-family:sans-serif;">
            <span>${docTitle.replace(/</g, '&lt;').slice(0, 60)}</span>
            <span>${reportTypeLabel}</span>
          </div>
        `,
        footerTemplate: `
          <div style="width:100%;font-size:8px;color:#64748b;padding:0 16mm;display:flex;justify-content:space-between;font-family:sans-serif;">
            <span>BriefReady Documentation Platform</span>
            <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
          </div>
        `,
      });
      return Buffer.from(pdfBytes);
    } finally {
      await browser.close();
    }
  }

  // Fallback pure-Node PDFKit generator with NotoSansDevanagari if Chromium binary is unavailable
  return generatePdfKitFallback(params);
}

async function generatePdfKitFallback(params: {
  input: ProjectInput;
  analysis: AnalysisData;
  reportType: ReportType;
  customizations?: DocumentCustomizations;
}): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 50, bufferPages: true });
    const chunks: Buffer[] = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const notoReg = '/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf';
    const notoBold = '/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf';
    if (fs.existsSync(notoReg)) doc.registerFont('Body', notoReg);
    if (fs.existsSync(notoBold)) doc.registerFont('Bold', notoBold);

    const bodyFont = fs.existsSync(notoReg) ? 'Body' : 'Helvetica';
    const boldFont = fs.existsSync(notoBold) ? 'Bold' : 'Helvetica-Bold';

    const title =
      params.customizations?.reportTitleOverride?.trim() ||
      params.analysis.projectTitle ||
      params.input.title;

    doc.font(boldFont).fontSize(22).text(title, { align: 'left' });
    doc.moveDown(0.5);
    doc
      .font(bodyFont)
      .fontSize(11)
      .fillColor('#475569')
      .text(
        `${params.reportType === 'client' ? 'Client-Ready Report' : 'Developer Technical Report'} · BriefReady`
      );
    doc.moveDown(1.5).fillColor('#0f172a');

    const ordered = getOrderedSectionsForReport(params.reportType, params.customizations);
    ordered.forEach((key, idx) => {
      const heading = `${idx + 1}. ${(
        params.customizations?.sectionHeadingOverrides?.[key] ||
        SECTION_LABELS[key] ||
        key
      ).replace(/^[A-Z]\.\s+/, '')}`;
      doc.font(boldFont).fontSize(13).text(heading);
      doc.moveDown(0.3);
      doc.font(bodyFont).fontSize(10);
      const rawVal = (params.analysis as unknown as Record<string, unknown>)[key];
      if (typeof rawVal === 'string') {
        doc.text(rawVal || 'N/A');
      } else {
        doc.text(JSON.stringify(rawVal, null, 2));
      }
      doc.moveDown(0.8);
    });

    doc.end();
  });
}
