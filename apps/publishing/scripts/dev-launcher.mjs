// ====================================================================
// 📊 [OMD-PUB-SCRIPT-0002] apps/publishing/scripts/dev-launcher.mjs
// 🎯 @KICK  : Onrivi Publishing 개발 모드 단일 명령 런처 (Next.js 3100 서버 자동 기동/대기 후 Electron 실행)
// 🛡️ @GUARD : Rule 1(단일 주석 관리), 이미 3100 서버가 떠 있으면 재사용하고, 새로 띄운 경우 종료 시 정리
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 개발 UX 개선] 단일 명령(npm --prefix apps/publishing run dev) 자동 기동 런처 신설
// ====================================================================
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const APP_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(APP_ROOT, '../..');
const TARGET_URL = 'http://localhost:3100/publishing';

async function isServerReady(url) {
  try {
    const res = await fetch(url, { method: 'GET' });
    return res.status < 500;
  } catch {
    return false;
  }
}

async function waitForServer(url, timeoutMs = 90000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await isServerReady(url)) return true;
    await new Promise((r) => setTimeout(r, 800));
  }
  return false;
}

async function main() {
  let nextProc = null;
  const alreadyUp = await isServerReady(TARGET_URL);

  if (!alreadyUp) {
    console.log('🚀 프론트엔드 개발 서버(3100)를 자동으로 시작합니다...');
    nextProc = spawn(process.platform === 'win32' ? 'cmd.exe' : 'npm',
      process.platform === 'win32' ? ['/c', 'npm', '--prefix', 'frontend', 'run', 'dev'] : ['--prefix', 'frontend', 'run', 'dev'],
      { cwd: REPO_ROOT, stdio: 'inherit' }
    );
    console.log('⏳ /publishing 페이지 준비 대기 중...');
    const ready = await waitForServer(TARGET_URL, 90000);
    if (!ready) {
      console.error('❌ 프론트엔드 개발 서버(3100)가 시간 내에 응답하지 않았습니다.');
      if (nextProc) nextProc.kill();
      process.exit(1);
    }
  } else {
    console.log('♻️ 실행 중인 프론트엔드 개발 서버(3100)에 바로 연결합니다.');
  }

  console.log('📘 Onrivi Publishing Electron 앱을 실행합니다...');
  const electronBin = path.join(REPO_ROOT, 'node_modules', '.bin', process.platform === 'win32' ? 'electron.cmd' : 'electron');
  const electronProc = spawn(
    process.platform === 'win32' ? 'cmd.exe' : electronBin,
    process.platform === 'win32' ? ['/c', electronBin, '.', `--dev-url=${TARGET_URL}`] : ['.', `--dev-url=${TARGET_URL}`],
    { cwd: APP_ROOT, stdio: 'inherit' }
  );

  electronProc.on('exit', (code) => {
    if (nextProc) {
      try {
        if (process.platform === 'win32' && nextProc.pid) {
          spawn('taskkill', ['/pid', String(nextProc.pid), '/T', '/F'], { stdio: 'ignore' });
        } else {
          nextProc.kill();
        }
      } catch {
        // 종료 정리 실패 무시
      }
    }
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error('❌ [dev-launcher.mjs] 실행 실패:', err?.message || err);
  process.exit(1);
});
