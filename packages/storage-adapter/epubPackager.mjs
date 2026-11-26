// ====================================================================
// 📊 [OMD-PUB-EPUB-PACK-0001] packages/storage-adapter/epubPackager.mjs
// 🎯 @KICK  : Onrivi Publishing Windows/Node EPUB 3.3 ZIP 패키징·원자적 출력 및 EPUBCheck CLI(A안 번들 JRE 우선) 실행기
// 🛡️ @GUARD : Rule 1(단일 주석 관리), Rule 2(코드값 대문자 통일), 심볼릭 링크·루트 탈출 차단, 임시 파일 교체 원자적 쓰기
// 🚨 @PATCH : 2026-11-20 — [단계 4 고정형 EPUB 신설] exportFixedLayoutEpub 및 통합 exportBookEpub 구현
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 단계 2 A안] EPUBCheck --json 임시 UTF-8 리포트 파일 파싱 및 번들 JRE 실측 연동
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 단계 2 신설] EPUB 3.3 패키징, 사전검사/정적검증 연계 및 EPUBCheck CLI 래퍼 구현
// 🔗 @CALLS : ./nodeStorageAdapter.mjs, ../publishing-core/epubBuilder.mjs, ../publishing-core/bookProject.mjs, ../publishing-core/fixedLayoutEpub.mjs
// ====================================================================
import { execFile } from 'node:child_process';
import fsSync from 'node:fs';
import { promises as fs } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { preflightCheckBookProject } from '../publishing-core/bookProject.mjs';
import { buildReflowableEpubArchive, validateEpubEntries } from '../publishing-core/epubBuilder.mjs';
import { buildFixedLayoutEpubPackage } from '../publishing-core/fixedLayoutEpub.mjs';
import { loadBookProject, resolveSafeProjectPath } from './nodeStorageAdapter.mjs';

const execFileAsync = promisify(execFile);
const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * ========================================================================================
 * [함수명] loadJSZip - Node 환경에서 JSZip 모듈을 로드합니다.
 *
 * @returns {Function} JSZip 생성자
 * ==========================================================================================
 */
function loadJSZip() {
  try {
    return require('jszip');
  } catch {
    return require(path.resolve(__dirname, '../../frontend/node_modules/jszip'));
  }
}

/**
 * ========================================================================================
 * [함수명] sanitizeOutputFileName - 도서 제목을 Windows 안전한 출력 파일명으로 정규화합니다.
 *
 * @param {string} title - 도서 제목
 * @returns {string} 확장자 제외 안전 파일명
 * ==========================================================================================
 */
function sanitizeOutputFileName(title) {
  const cleaned = String(title || 'book')
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80);
  return cleaned || 'book';
}

/**
 * ========================================================================================
 * [함수명] resolveEpubCheckRuntime - A안 번들 JRE + epubcheck.jar 또는 시스템 설치 경로를 탐색합니다.
 *
 * @param {{ resourcesDir?: string }} [options] - 선택적 리소스 기준 경로
 * @returns {{ available: boolean, javaBin: string, jarPath: string, source: string }} 실행기 탐색 결과
 * ==========================================================================================
 */
export function resolveEpubCheckRuntime(options = {}) {
  const candidateResourcesDirs = [
    options.resourcesDir,
    process.resourcesPath,
    path.resolve(__dirname, '../../apps/publishing/resources'),
  ].filter(Boolean);

  const javaExeName = process.platform === 'win32' ? 'java.exe' : 'java';

  for (const resDir of candidateResourcesDirs) {
    const bundledJava = path.join(resDir, 'jre', 'bin', javaExeName);
    const bundledJar = path.join(resDir, 'epubcheck', 'epubcheck.jar');
    if (fsSync.existsSync(bundledJava) && fsSync.existsSync(bundledJar)) {
      return {
        available: true,
        javaBin: bundledJava,
        jarPath: bundledJar,
        source: 'BUNDLED_JRE',
      };
    }
  }

  const envJar = process.env.EPUBCHECK_JAR;
  if (envJar && fsSync.existsSync(envJar)) {
    const javaHomeBin = process.env.JAVA_HOME
      ? path.join(process.env.JAVA_HOME, 'bin', javaExeName)
      : '';
    const javaBin = javaHomeBin && fsSync.existsSync(javaHomeBin) ? javaHomeBin : javaExeName;
    return {
      available: true,
      javaBin,
      jarPath: envJar,
      source: 'SYSTEM_ENV',
    };
  }

  return {
    available: false,
    javaBin: '',
    jarPath: '',
    source: 'NONE',
  };
}

/**
 * ========================================================================================
 * [함수명] runEpubCheck - 생성된 EPUB 파일에 대해 공식 EPUBCheck CLI(JSON 모드)를 실행합니다.
 *
 * @param {string} epubFilePath - 검사 대상 .epub 파일 절대경로
 * @param {{ resourcesDir?: string, timeoutMs?: number }} [options] - 실행 옵션
 * @returns {Promise<{ available: boolean, engine: string, status: string, source: string, errors: Array<object>, warnings: Array<object>, hint?: string }>} 검사 결과
 * ==========================================================================================
 */
export async function runEpubCheck(epubFilePath, options = {}) {
  const runtime = resolveEpubCheckRuntime(options);
  if (!runtime.available) {
    return {
      available: false,
      engine: 'INTERNAL_VALIDATOR',
      status: 'SKIPPED',
      source: runtime.source,
      errors: [],
      warnings: [],
      hint: '번들 JRE/epubcheck.jar가 아직 배치되지 않아 내부 정적 구조 검증만 수행했습니다. (A안: apps/publishing/resources/jre + epubcheck/epubcheck.jar)',
    };
  }

  const timeoutMs = Number(options.timeoutMs) || 60000;
  const tempReportPath = path.join(os.tmpdir(), `onrivi-epubcheck-${process.pid}-${Date.now()}.json`);
  let rawJson = '';
  let stderr = '';
  try {
    try {
      const res = await execFileAsync(
        runtime.javaBin,
        ['-Dfile.encoding=UTF-8', '-jar', runtime.jarPath, '--json', tempReportPath, epubFilePath],
        {
          timeout: timeoutMs,
          maxBuffer: 10 * 1024 * 1024,
          windowsHide: true,
        }
      );
      stderr = res.stderr || '';
    } catch (err) {
      // EPUBCheck는 오류 발견 시 종료 코드 1과 함께 JSON 리포트 파일을 정상 기록함
      stderr = err?.stderr || '';
      if (!fsSync.existsSync(tempReportPath)) {
        console.error('[epubPackager.mjs]', {
          file: 'epubPackager.mjs',
          func: 'runEpubCheck',
          doing: 'EPUBCheck CLI 실행',
          target: path.basename(epubFilePath),
          error: err?.message || String(err),
        });
        return {
          available: true,
          engine: 'EPUBCHECK',
          status: 'FAIL',
          source: runtime.source,
          errors: [{ id: 'EXEC_ERROR', message: err?.message || stderr || 'EPUBCheck 실행 실패' }],
          warnings: [],
        };
      }
    }

    rawJson = await fs.readFile(tempReportPath, 'utf8');
  } finally {
    try {
      if (fsSync.existsSync(tempReportPath)) await fs.unlink(tempReportPath);
    } catch {
      // 임시 리포트 정리 실패 무시
    }
  }

  try {
    const report = JSON.parse(rawJson);
    const messages = Array.isArray(report.messages) ? report.messages : [];
    const errors = [];
    const warnings = [];
    for (const msg of messages) {
      const severity = String(msg.severity || '').toUpperCase();
      const loc = Array.isArray(msg.locations) && msg.locations[0]
        ? `${msg.locations[0].path || ''}${msg.locations[0].line ? `:${msg.locations[0].line}` : ''}`
        : '';
      const entry = {
        id: String(msg.ID || msg.id || 'UNKNOWN'),
        severity,
        message: String(msg.message || ''),
        location: loc,
      };
      if (severity === 'FATAL' || severity === 'ERROR') {
        errors.push(entry);
      } else if (severity === 'WARNING') {
        warnings.push(entry);
      }
    }
    return {
      available: true,
      engine: 'EPUBCHECK',
      status: errors.length === 0 ? 'PASS' : 'FAIL',
      source: runtime.source,
      errors,
      warnings,
    };
  } catch (parseErr) {
    console.error('[epubPackager.mjs]', {
      file: 'epubPackager.mjs',
      func: 'runEpubCheck',
      doing: 'EPUBCheck JSON 리포트 파싱',
      target: path.basename(epubFilePath),
      error: parseErr?.message || String(parseErr),
    });
    return {
      available: true,
      engine: 'EPUBCHECK',
      status: 'FAIL',
      source: runtime.source,
      errors: [{ id: 'PARSE_ERROR', message: 'EPUBCheck JSON 출력을 파싱하지 못했습니다.' }],
      warnings: [],
    };
  }
}

/**
 * ========================================================================================
 * [함수명] writeBinaryAtomic - 바이너리 버퍼를 임시 파일 생성 후 원자적 교체(rename)로 저장합니다.
 *
 * @param {string} targetPath - 최종 저장 절대경로
 * @param {Buffer|Uint8Array} buffer - 바이너리 데이터
 * @returns {Promise<void>}
 * ==========================================================================================
 */
async function writeBinaryAtomic(targetPath, buffer) {
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  const tempPath = `${targetPath}.tmp-${process.pid}-${Date.now()}`;
  try {
    await fs.writeFile(tempPath, buffer);
    await fs.rename(tempPath, targetPath);
  } catch (err) {
    try {
      if (fsSync.existsSync(tempPath)) await fs.unlink(tempPath);
    } catch {
      // 임시 파일 정리 실패 무시
    }
    throw err;
  }
}

/**
 * ========================================================================================
 * [함수명] exportReflowableEpub - 도서 프로젝트를 가변형 EPUB 3.3 파일로 패키징하고 구조 검증을 수행합니다.
 *
 * @param {string} projectRoot - 도서 프로젝트 루트 절대경로
 * @param {{ outputFileName?: string, resourcesDir?: string, skipEpubCheck?: boolean }} [options] - 내보내기 옵션
 * @returns {Promise<{ ok: boolean, outputPath: string, bytes: number, stats: object, warnings: Array<object>, preflight: object, internalValidation: object, epubcheck: object }>} 내보내기 및 검증 결과
 * ==========================================================================================
 */
export async function exportReflowableEpub(projectRoot, options = {}) {
  const { projectRoot: resolvedRoot, project } = await loadBookProject(projectRoot);
  const rootReal = await fs.realpath(resolvedRoot);

  const preflight = preflightCheckBookProject(project, (relPath) => {
    try {
      const target = path.resolve(rootReal, relPath);
      const rel = path.relative(rootReal, target);
      if (rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) return false;
      const stat = fsSync.lstatSync(target);
      return stat.isFile() && !stat.isSymbolicLink();
    } catch {
      return false;
    }
  });

  if (!preflight.ok) {
    const firstErr = preflight.errors[0]?.message || '도서 사전 검사에 실패했습니다.';
    console.error('[epubPackager.mjs]', {
      file: 'epubPackager.mjs',
      func: 'exportReflowableEpub',
      doing: 'EPUB 내보내기 전 사전 검사',
      target: path.basename(resolvedRoot),
      error: firstErr,
    });
    const err = new Error(`EPUB 사전 검사 실패: ${firstErr}`);
    err.code = 'EPUB_PREFLIGHT_FAILED';
    err.preflight = preflight;
    throw err;
  }

  const readTextFile = async (relPath) => {
    const safePath = await resolveSafeProjectPath(resolvedRoot, relPath);
    return fs.readFile(safePath, 'utf8');
  };

  const readBinaryFile = async (relPath) => {
    try {
      const safePath = await resolveSafeProjectPath(resolvedRoot, relPath);
      if (!fsSync.existsSync(safePath)) return null;
      return await fs.readFile(safePath);
    } catch {
      return null;
    }
  };

  const archive = await buildReflowableEpubArchive({
    project,
    readTextFile,
    readBinaryFile,
  });

  const internalValidation = validateEpubEntries(archive.entries);
  if (!internalValidation.ok) {
    console.error('[epubPackager.mjs]', {
      file: 'epubPackager.mjs',
      func: 'exportReflowableEpub',
      doing: 'EPUB 내부 정적 구조 검증',
      target: path.basename(resolvedRoot),
      error: internalValidation.errors.join(' | '),
    });
    const err = new Error(`EPUB 내부 구조 검증 실패: ${internalValidation.errors[0]}`);
    err.code = 'EPUB_VALIDATION_FAILED';
    err.internalValidation = internalValidation;
    throw err;
  }

  const JSZip = loadJSZip();
  const zip = new JSZip();
  for (const entry of archive.entries) {
    zip.file(entry.path, entry.data, {
      compression: entry.store ? 'STORE' : 'DEFLATE',
      compressionOptions: entry.store ? undefined : { level: 9 },
    });
  }

  const epubBuffer = await zip.generateAsync({
    type: 'nodebuffer',
    mimeType: 'application/epub+zip',
  });

  const baseName = sanitizeOutputFileName(options.outputFileName || project.metadata.title);
  const finalFileName = baseName.toLowerCase().endsWith('.epub') ? baseName : `${baseName}.epub`;
  const outputPath = await resolveSafeProjectPath(resolvedRoot, `output/${finalFileName}`);
  await writeBinaryAtomic(outputPath, epubBuffer);

  const epubcheck = options.skipEpubCheck
    ? { available: false, engine: 'INTERNAL_VALIDATOR', status: 'SKIPPED', source: 'SKIPPED', errors: [], warnings: [] }
    : await runEpubCheck(outputPath, { resourcesDir: options.resourcesDir });

  return {
    ok: internalValidation.ok && (epubcheck.status !== 'FAIL'),
    outputPath,
    bytes: epubBuffer.length,
    stats: archive.stats,
    warnings: archive.warnings,
    preflight,
    internalValidation,
    epubcheck,
  };
}

/**
 * ========================================================================================
 * [함수명] exportFixedLayoutEpub - 도서 프로젝트를 EPUB 3.3 고정 레이아웃(pre-paginated) 파일로 패키징하고 검증을 수행합니다.
 *
 * @param {string} projectRoot - 도서 프로젝트 루트 절대경로
 * @param {{ outputFileName?: string, resourcesDir?: string, skipEpubCheck?: boolean, widthMm?: number, heightMm?: number }} [options] - 내보내기 옵션
 * @returns {Promise<{ ok: boolean, outputPath: string, bytes: number, stats: object, warnings: Array<object>, preflight: object, internalValidation: object, epubcheck: object }>} 내보내기 결과
 * ==========================================================================================
 */
export async function exportFixedLayoutEpub(projectRoot, options = {}) {
  const { projectRoot: resolvedRoot, project } = await loadBookProject(projectRoot);
  const rootReal = await fs.realpath(resolvedRoot);

  const preflight = preflightCheckBookProject(project, (relPath) => {
    try {
      const target = path.resolve(rootReal, relPath);
      const rel = path.relative(rootReal, target);
      if (rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) return false;
      const stat = fsSync.lstatSync(target);
      return stat.isFile() && !stat.isSymbolicLink();
    } catch {
      return false;
    }
  });

  if (!preflight.ok) {
    const firstErr = preflight.errors[0]?.message || '도서 사전 검사에 실패했습니다.';
    const err = new Error(`고정형 EPUB 사전 검사 실패: ${firstErr}`);
    err.code = 'EPUB_PREFLIGHT_FAILED';
    err.preflight = preflight;
    throw err;
  }

  const readTextFile = async (relPath) => {
    const safePath = await resolveSafeProjectPath(resolvedRoot, relPath);
    return fs.readFile(safePath, 'utf8');
  };

  const readBinaryFile = async (relPath) => {
    try {
      const safePath = await resolveSafeProjectPath(resolvedRoot, relPath);
      if (!fsSync.existsSync(safePath)) return null;
      return await fs.readFile(safePath);
    } catch {
      return null;
    }
  };

  const archive = await buildFixedLayoutEpubPackage({
    project,
    readTextFile,
    readBinaryFile,
    options: {
      widthMm: options.widthMm || 152,
      heightMm: options.heightMm || 225,
    },
  });

  const internalValidation = validateEpubEntries(archive.entries);
  if (!internalValidation.ok) {
    const err = new Error(`고정형 EPUB 내부 구조 검증 실패: ${internalValidation.errors[0]}`);
    err.code = 'EPUB_VALIDATION_FAILED';
    err.internalValidation = internalValidation;
    throw err;
  }

  const JSZip = loadJSZip();
  const zip = new JSZip();
  for (const entry of archive.entries) {
    zip.file(entry.path, entry.data, {
      compression: entry.store ? 'STORE' : 'DEFLATE',
      compressionOptions: entry.store ? undefined : { level: 9 },
    });
  }

  const epubBuffer = await zip.generateAsync({
    type: 'nodebuffer',
    mimeType: 'application/epub+zip',
  });

  const baseName = sanitizeOutputFileName(options.outputFileName || `${project.metadata.title}_고정형`);
  const finalFileName = baseName.toLowerCase().endsWith('.epub') ? baseName : `${baseName}.epub`;
  const outputPath = await resolveSafeProjectPath(resolvedRoot, `output/${finalFileName}`);
  await writeBinaryAtomic(outputPath, epubBuffer);

  const epubcheck = options.skipEpubCheck
    ? { available: false, engine: 'INTERNAL_VALIDATOR', status: 'SKIPPED', source: 'SKIPPED', errors: [], warnings: [] }
    : await runEpubCheck(outputPath, { resourcesDir: options.resourcesDir });

  return {
    ok: internalValidation.ok && (epubcheck.status !== 'FAIL'),
    outputPath,
    bytes: epubBuffer.length,
    stats: archive.stats,
    warnings: archive.warnings,
    preflight,
    internalValidation,
    epubcheck,
  };
}
