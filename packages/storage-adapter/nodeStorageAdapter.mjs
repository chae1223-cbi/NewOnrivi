// ====================================================================
// 📊 [OMD-PUB-STORAGE-0001] packages/storage-adapter/nodeStorageAdapter.mjs
// 🎯 @KICK  : Windows/Electron/Node 환경용 도서 프로젝트 저장 어댑터 (SHA-256 동시 수정 충돌 감지 + 원자적 교체 + 심볼릭 링크 차단)
// 🛡️ @GUARD : Rule 1(단일 주석 관리), 프로젝트 루트 경계 검증(realpath), 임시 파일 원자적 교체, 강제 덮어쓰기 없는 충돌 보호
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 단계 1 신설] 순수 Core와 분리된 Node 파일시스템 저장 어댑터 구현
// 🔗 @CALLS : ../publishing-core/bookProject.mjs, node:crypto, node:fs/promises, node:path
// ====================================================================
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import {
  assertExpectedSha256,
  normalizeRelativePath,
  validateBookProject,
} from '../publishing-core/bookProject.mjs';

/**
 * ========================================================================================
 * [함수명] computeSha256 - UTF-8 문자열의 SHA-256 16진수 해시를 계산합니다.
 *
 * @param {string} content - 대상 문자열
 * @returns {string} 소문자 64자리 16진수 해시
 * ==========================================================================================
 */
export function computeSha256(content) {
  return createHash('sha256').update(Buffer.from(String(content ?? ''), 'utf8')).digest('hex');
}

/**
 * ========================================================================================
 * [함수명] resolveSafeProjectPath - 프로젝트 루트 내부의 안전한 절대경로를 해석하고 심볼릭 링크·경계 이탈을 차단합니다.
 *
 * @param {string} projectRoot - 도서 프로젝트 루트 절대경로
 * @param {string} relativePath - 프로젝트 기준 상대경로
 * @returns {Promise<string>} 검증 완료된 절대경로
 * @throws {Error} 루트 밖 경로이거나 심볼릭 링크/정션인 경우
 * ==========================================================================================
 */
export async function resolveSafeProjectPath(projectRoot, relativePath) {
  const rootReal = await fs.realpath(path.resolve(projectRoot));
  const cleanRel = normalizeRelativePath(relativePath);
  const candidate = path.resolve(rootReal, cleanRel);
  const relCheck = path.relative(rootReal, candidate);
  if (relCheck === '..' || relCheck.startsWith(`..${path.sep}`) || path.isAbsolute(relCheck)) {
    throw new Error(`프로젝트 루트 경계를 벗어난 경로입니다: ${relativePath}`);
  }
  try {
    const stat = await fs.lstat(candidate);
    if (stat.isSymbolicLink()) {
      throw new Error(`심볼릭 링크 파일은 보안상 허용되지 않습니다: ${relativePath}`);
    }
    const targetReal = await fs.realpath(candidate);
    const realRel = path.relative(rootReal, targetReal);
    if (realRel === '..' || realRel.startsWith(`..${path.sep}`) || path.isAbsolute(realRel)) {
      throw new Error(`실제 경로가 프로젝트 루트를 벗어납니다: ${relativePath}`);
    }
  } catch (err) {
    if (err?.code !== 'ENOENT') throw err;
  }
  return candidate;
}

/**
 * ========================================================================================
 * [함수명] readTextWithHash - 파일을 UTF-8 텍스트로 읽고 동시 수정 검증용 SHA-256 해시와 메타데이터를 반환합니다.
 *
 * @param {string} filePath - 읽을 파일 절대경로
 * @returns {Promise<{ content: string, sha256: string, mtimeMs: number, size: number }>} 파일 본문 및 해시
 * ==========================================================================================
 */
export async function readTextWithHash(filePath) {
  const stat = await fs.lstat(filePath);
  if (!stat.isFile() || stat.isSymbolicLink()) {
    throw new Error('일반 텍스트 파일만 열 수 있습니다.');
  }
  const content = await fs.readFile(filePath, 'utf8');
  return {
    content,
    sha256: computeSha256(content),
    mtimeMs: stat.mtimeMs,
    size: stat.size,
  };
}

/**
 * ========================================================================================
 * [함수명] writeTextAtomicSafe - expectedSha256 충돌 검증 후 임시 파일 경유 원자적 교체로 파일을 저장합니다.
 *
 * @param {string} filePath - 저장 대상 절대경로
 * @param {string} content - 저장할 UTF-8 텍스트
 * @param {{ expectedSha256?: string, forceOverwrite?: boolean }} [options={}] - 동시성 제어 옵션
 * @returns {Promise<{ ok: boolean, conflict: boolean, sha256: string, currentSha256?: string }>} 저장 결과
 * ==========================================================================================
 */
export async function writeTextAtomicSafe(filePath, content, { expectedSha256 = '', forceOverwrite = false } = {}) {
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });

  if (!forceOverwrite && expectedSha256) {
    try {
      const existing = await readTextWithHash(filePath);
      const check = assertExpectedSha256(expectedSha256, existing.sha256);
      if (!check.ok) {
        return {
          ok: false,
          conflict: true,
          sha256: '',
          currentSha256: existing.sha256,
        };
      }
    } catch (err) {
      if (err?.code !== 'ENOENT') throw err;
    }
  }

  const nextSha = computeSha256(content);
  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  try {
    await fs.writeFile(tmpPath, content, 'utf8');
    await fs.rename(tmpPath, filePath);
  } catch (err) {
    await fs.unlink(tmpPath).catch(() => {});
    console.error(JSON.stringify({
      event: 'ATOMIC_WRITE_ERROR',
      file: 'packages/storage-adapter/nodeStorageAdapter.mjs',
      func: 'writeTextAtomicSafe',
      doing: '임시 파일 경유 원자적 파일 저장 중',
      target: path.basename(filePath),
      error: err?.message || String(err),
    }));
    throw err;
  }

  return { ok: true, conflict: false, sha256: nextSha };
}

/**
 * ========================================================================================
 * [함수명] loadBookProject - 지정 폴더의 book.json을 로드·검증하고 SHA-256 해시와 함께 반환합니다.
 *
 * @param {string} projectRoot - 도서 프로젝트 루트 절대경로
 * @returns {Promise<{ projectRoot: string, project: object, sha256: string }>} 검증된 프로젝트와 기준 해시
 * ==========================================================================================
 */
export async function loadBookProject(projectRoot) {
  const bookFile = await resolveSafeProjectPath(projectRoot, 'book.json');
  const { content, sha256 } = await readTextWithHash(bookFile);
  const parsed = JSON.parse(content);
  const project = validateBookProject(parsed);
  return { projectRoot: path.resolve(projectRoot), project, sha256 };
}

/**
 * ========================================================================================
 * [함수명] saveBookProject - book.json을 스키마 검증 및 충돌 검사 후 원자적으로 저장합니다.
 *
 * @param {string} projectRoot - 도서 프로젝트 루트 절대경로
 * @param {object} project - 저장할 도서 프로젝트 객체
 * @param {{ expectedSha256?: string, forceOverwrite?: boolean }} [options={}] - 동시성 제어 옵션
 * @returns {Promise<{ ok: boolean, conflict: boolean, sha256: string, project: object, currentSha256?: string }>} 저장 결과
 * ==========================================================================================
 */
export async function saveBookProject(projectRoot, project, options = {}) {
  const validated = validateBookProject(project);
  const bookFile = await resolveSafeProjectPath(projectRoot, 'book.json');
  const serialized = `${JSON.stringify(validated, null, 2)}\n`;
  const res = await writeTextAtomicSafe(bookFile, serialized, options);
  return { ...res, project: validated };
}
