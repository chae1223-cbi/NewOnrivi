// ====================================================================
// 📊 [OMD-PUB-SCRIPT-0001] apps/publishing/scripts/prepare-epubcheck-runtime.mjs
// 🎯 @KICK  : Onrivi Publishing A안 오프라인 EPUBCheck 번들(jlink 경량 JRE + W3C EPUBCheck 5.1.0) 자동 준비 스크립트
// 🛡️ @GUARD : Rule 1(단일 주석 관리), 공식 Adoptium Temurin 21 + W3C EPUBCheck 릴리즈 사용, 캐시는 scratch/cache 격리
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 단계 2 A안 신설] Windows 경량 JRE(jlink) 및 EPUBCheck 5.1.0 자동 구성·검증 스크립트 작성
// ====================================================================
import { execFileSync } from 'node:child_process';
import fsSync from 'node:fs';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const APP_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(APP_ROOT, '../..');
const CACHE_DIR = path.join(REPO_ROOT, 'scratch', 'cache', 'epubcheck-build');
const RESOURCES_DIR = path.join(APP_ROOT, 'resources');
const JRE_OUT_DIR = path.join(RESOURCES_DIR, 'jre');
const EPUBCHECK_OUT_DIR = path.join(RESOURCES_DIR, 'epubcheck');

const TEMURIN_JDK_URL =
  'https://api.adoptium.net/v3/binary/latest/21/ga/windows/x64/jdk/hotspot/normal/eclipse';
const EPUBCHECK_VERSION = '5.1.0';
const EPUBCHECK_URL = `https://github.com/w3c/epubcheck/releases/download/v${EPUBCHECK_VERSION}/epubcheck-${EPUBCHECK_VERSION}.zip`;

const JLINK_MODULES = [
  'java.base',
  'java.xml',
  'java.logging',
  'java.desktop',
  'java.naming',
  'java.sql',
  'jdk.xml.dom',
  'jdk.zipfs',
  'jdk.charsets',
].join(',');

/**
 * ========================================================================================
 * [함수명] downloadFile - 지정한 URL에서 파일을 다운로드하여 대상 경로에 저장합니다.
 *
 * @param {string} url - 다운로드 URL
 * @param {string} destPath - 저장할 로컬 파일 경로
 * @returns {Promise<void>}
 * ==========================================================================================
 */
async function downloadFile(url, destPath) {
  if (fsSync.existsSync(destPath) && fsSync.statSync(destPath).size > 1024 * 100) {
    console.log(`♻️ 캐시 재사용: ${path.basename(destPath)}`);
    return;
  }
  await fs.mkdir(path.dirname(destPath), { recursive: true });
  console.log(`⬇️ 다운로드 시작: ${path.basename(destPath)} ...`);
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) {
    throw new Error(`다운로드 실패 (${res.status} ${res.statusText}): ${url}`);
  }
  const arrayBuf = await res.arrayBuffer();
  const tempPath = `${destPath}.tmp-${Date.now()}`;
  await fs.writeFile(tempPath, Buffer.from(arrayBuf));
  await fs.rename(tempPath, destPath);
  const mb = (arrayBuf.byteLength / (1024 * 1024)).toFixed(1);
  console.log(`✅ 다운로드 완료: ${path.basename(destPath)} (${mb} MB)`);
}

/**
 * ========================================================================================
 * [함수명] expandZipWindows - PowerShell Expand-Archive 또는 tar를 이용해 ZIP 아카이브를 해제합니다.
 *
 * @param {string} zipPath - 압축 파일 경로
 * @param {string} destDir - 해제 대상 디렉토리
 * ==========================================================================================
 */
function expandZipWindows(zipPath, destDir) {
  fsSync.mkdirSync(destDir, { recursive: true });
  // Windows 10/11 기본 내장 bsdtar(tar.exe)가 Expand-Archive보다 대용량 JDK 압축 해제 속도가 훨씬 빠름
  execFileSync('tar.exe', ['-xf', zipPath, '-C', destDir], { stdio: 'inherit' });
}

/**
 * ========================================================================================
 * [함수명] getDirSizeBytes - 디렉토리 내 모든 파일의 총 바이트 크기를 재귀 계산합니다.
 *
 * @param {string} dirPath - 측정 대상 디렉토리
 * @returns {number} 총 바이트 수
 * ==========================================================================================
 */
function getDirSizeBytes(dirPath) {
  let total = 0;
  for (const entry of fsSync.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) total += getDirSizeBytes(full);
    else total += fsSync.statSync(full).size;
  }
  return total;
}

/**
 * ========================================================================================
 * [함수명] prepareEpubCheckRuntime - 경량 JRE(jlink)와 EPUBCheck 5.1.0 번들을 구성하고 검증합니다.
 * ==========================================================================================
 */
async function prepareEpubCheckRuntime() {
  if (process.platform !== 'win32') {
    throw new Error('현재 A안 자동 구성 스크립트는 Windows(win32) 전용입니다.');
  }

  await fs.mkdir(CACHE_DIR, { recursive: true });
  await fs.mkdir(RESOURCES_DIR, { recursive: true });

  const jdkZip = path.join(CACHE_DIR, 'temurin-jdk21-win-x64.zip');
  const epubcheckZip = path.join(CACHE_DIR, `epubcheck-${EPUBCHECK_VERSION}.zip`);

  await downloadFile(TEMURIN_JDK_URL, jdkZip);
  await downloadFile(EPUBCHECK_URL, epubcheckZip);

  // 1. EPUBCheck 배치
  const epubcheckTmp = path.join(CACHE_DIR, 'epubcheck-extract');
  await fs.rm(epubcheckTmp, { recursive: true, force: true });
  console.log('📦 EPUBCheck 압축 해제 중...');
  expandZipWindows(epubcheckZip, epubcheckTmp);

  const extractedSubdir = path.join(epubcheckTmp, `epubcheck-${EPUBCHECK_VERSION}`);
  const srcEpubCheckDir = fsSync.existsSync(extractedSubdir) ? extractedSubdir : epubcheckTmp;

  await fs.rm(EPUBCHECK_OUT_DIR, { recursive: true, force: true });
  await fs.cp(srcEpubCheckDir, EPUBCHECK_OUT_DIR, { recursive: true });

  // 2. JDK 임시 해제 후 jlink로 경량 JRE 생성
  const jdkTmp = path.join(CACHE_DIR, 'jdk-extract');
  let jdkHome = '';
  if (fsSync.existsSync(jdkTmp)) {
    const dirs = fsSync.readdirSync(jdkTmp).filter((d) => d.startsWith('jdk-'));
    if (dirs.length > 0) jdkHome = path.join(jdkTmp, dirs[0]);
  }
  if (!jdkHome || !fsSync.existsSync(path.join(jdkHome, 'bin', 'jlink.exe'))) {
    await fs.rm(jdkTmp, { recursive: true, force: true });
    console.log('📦 Temurin JDK 21 임시 압축 해제 중...');
    expandZipWindows(jdkZip, jdkTmp);
    const dirs = fsSync.readdirSync(jdkTmp).filter((d) => d.startsWith('jdk-'));
    if (dirs.length === 0) throw new Error('JDK 압축 해제 디렉토리를 찾지 못했습니다.');
    jdkHome = path.join(jdkTmp, dirs[0]);
  }

  const jlinkExe = path.join(jdkHome, 'bin', 'jlink.exe');
  await fs.rm(JRE_OUT_DIR, { recursive: true, force: true });
  console.log(`🔧 jlink 경량 JRE 생성 중 (${JLINK_MODULES})...`);
  execFileSync(
    jlinkExe,
    [
      '--add-modules',
      JLINK_MODULES,
      '--strip-debug',
      '--no-man-pages',
      '--no-header-files',
      '--compress=zip-6',
      '--output',
      JRE_OUT_DIR,
    ],
    { stdio: 'inherit' }
  );

  // 임시 JDK 추출 폴더는 용량이 크므로 정리 (원본 zip 캐시만 유지)
  await fs.rm(jdkTmp, { recursive: true, force: true });
  await fs.rm(epubcheckTmp, { recursive: true, force: true });

  // 3. 번들 실행 검증
  const bundledJava = path.join(JRE_OUT_DIR, 'bin', 'java.exe');
  const bundledJar = path.join(EPUBCHECK_OUT_DIR, 'epubcheck.jar');
  console.log('🧪 번들 EPUBCheck 실행 검증 중...');
  const versionOut = execFileSync(bundledJava, ['-jar', bundledJar, '--version'], {
    encoding: 'utf8',
    windowsHide: true,
  }).trim();

  const jreMb = (getDirSizeBytes(JRE_OUT_DIR) / (1024 * 1024)).toFixed(1);
  const epubCheckMb = (getDirSizeBytes(EPUBCHECK_OUT_DIR) / (1024 * 1024)).toFixed(1);
  const totalMb = (Number(jreMb) + Number(epubCheckMb)).toFixed(1);

  console.log(`\n✅ A안 오프라인 EPUBCheck 런타임 구성 완료!`);
  console.log(`   • 버전: ${versionOut}`);
  console.log(`   • 경량 JRE 크기: ${jreMb} MB (${JRE_OUT_DIR})`);
  console.log(`   • EPUBCheck 크기: ${epubCheckMb} MB (${EPUBCHECK_OUT_DIR})`);
  console.log(`   • 합계 번들 용량: ${totalMb} MB`);
}

prepareEpubCheckRuntime().catch((err) => {
  console.error('❌ [prepare-epubcheck-runtime.mjs] 실패:', err?.message || err);
  process.exit(1);
});
