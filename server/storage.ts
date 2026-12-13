import fs from 'fs';
import path from 'path';
import type { ProjectRecord } from '../src/types/briefready.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const PROJECTS_FILE = path.join(DATA_DIR, 'projects.json');

function ensureStorage() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(PROJECTS_FILE)) {
    fs.writeFileSync(PROJECTS_FILE, JSON.stringify([], null, 2), 'utf8');
  }
}

export function readAllProjects(): ProjectRecord[] {
  ensureStorage();
  try {
    const raw = fs.readFileSync(PROJECTS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ProjectRecord[]) : [];
  } catch {
    return [];
  }
}

export function writeAllProjects(projects: ProjectRecord[]): void {
  ensureStorage();
  const tmpFile = `${PROJECTS_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(projects, null, 2), 'utf8');
  fs.renameSync(tmpFile, PROJECTS_FILE);
}

export function getProjectById(id: string): ProjectRecord | undefined {
  return readAllProjects().find((p) => p.id === id);
}

export function upsertProject(record: ProjectRecord): ProjectRecord {
  const all = readAllProjects();
  const idx = all.findIndex((p) => p.id === record.id);
  const now = new Date().toISOString();
  const updated: ProjectRecord = {
    ...record,
    createdAt: record.createdAt || now,
    updatedAt: now,
  };
  if (idx >= 0) {
    all[idx] = updated;
  } else {
    all.unshift(updated);
  }
  writeAllProjects(all);
  return updated;
}

export function deleteProjectById(id: string): boolean {
  const all = readAllProjects();
  const filtered = all.filter((p) => p.id !== id);
  if (filtered.length === all.length) return false;
  writeAllProjects(filtered);
  return true;
}

export function getProjectByShareToken(token: string): ProjectRecord | undefined {
  if (!token) return undefined;
  return readAllProjects().find((p) => p.shareEnabled && p.shareToken === token);
}
