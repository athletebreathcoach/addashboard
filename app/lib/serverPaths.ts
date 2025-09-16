import fs from 'fs';
import path from 'path';

/**
 * Returns a writable data directory path that works locally and on Vercel.
 * Priority:
 * 1) DATA_DIR env if provided
 * 2) /tmp/personaldash-data on Vercel or when not writable
 * 3) project 'data' directory in dev/local
 */
export function getWritableDataDir(): string {
  const envDir = process.env.DATA_DIR?.trim();
  if (envDir) {
    ensureDir(envDir);
    return envDir;
  }

  const isVercel = !!process.env.VERCEL;
  if (isVercel) {
    const tmpDir = path.join(process.env.TMPDIR || '/tmp', 'personaldash-data');
    ensureDir(tmpDir);
    return tmpDir;
  }

  const projectData = path.join(process.cwd(), 'data');
  try {
    ensureDir(projectData);
    // test write permission
    const testFile = path.join(projectData, '.write-test');
    fs.writeFileSync(testFile, 'ok');
    fs.unlinkSync(testFile);
    return projectData;
  } catch {
    const fallback = path.join(process.env.TMPDIR || '/tmp', 'personaldash-data');
    ensureDir(fallback);
    return fallback;
  }
}

export function ensureDir(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

export const runtime = 'nodejs';


