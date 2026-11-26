// ====================================================================
// 📊 [OMD-PUB-ELECTRON-0001] apps/publishing/main.mjs
// 🎯 @KICK  : Onrivi Publishing 독립 Windows Electron 앱 메인 프로세스 (Author와 appId·userData·IPC 완전 분리)
// 🛡️ @GUARD : Rule 1(단일 주석 관리), Author 미설치 단독 실행 보장, SHA-256 동시 수정 충돌 감지, 루트 탈출 차단
// 🚨 @PATCH : 2026-11-21 — [PDF 판형 단위 수정] Electron 사용자 지정 용지 크기를 mm에서 인치로 변환하고 선택 판형을 출력 용지 크기로 고정
// 🚨 @PATCH : 2026-11-21 — [인앱 실제 PDF 미리보기 IPC 추가]: PrintPreviewModal이 Paged.js 시뮬레이션 대신 생성된 실제 PDF를 100% 동일하게 표시할 수 있도록 book:read-pdf-base64 핸들러 추가
// 🚨 @PATCH : 2026-11-20 — [독립 인쇄 미리보기 창 Paged.js 쪽 분리 적용]: book:open-preview-window에서 내지 HTML 로드 후 Paged.js 폴리필과 용지 카드 스타일을 실행해 독립 창에서도 1쪽·2쪽·3쪽이 선명하게 분리 표시되도록 개선
// 🚨 @PATCH : 2026-11-20 — [리소스 폴더 영구 보관 및 서식 경로 일원화]: userData/publishing-settings.json에 선택한 어서 리소스 폴더를 영구 저장(book:get-resource-folder 신설)하고 profiles 하위 폴더 직접 선택 시에도 read/save 경로가 100% 일치하도록 정규화
// 🚨 @PATCH : 2026-11-20 — [목차(TOC) 자동 미리보기 추가] book:render-document-view에 TOC 자동 목록 렌더링 지원
// 🚨 @PATCH : 2026-11-20 — [공용 리소스 서식 연결] 로컬 리소스 폴더 선택 및 서식 파일 읽기 실패 시 빈 목록 폴백 대신 오류 전달
// 🚨 @PATCH : 2026-11-20 — [도서 구성 항목 이름 변경] book:rename-item IPC 핸들러 추가 (expectedProjectSha256 동시성 검증)
// 🚨 @PATCH : 2026-11-20 — [단계 4 고정형 EPUB] 고정 레이아웃(pre-paginated) 펼침면 EPUB 내보내기 IPC(book:export-fixed-epub) 연결
// 🚨 @PATCH : 2026-11-20 — [Onrivi Author 서식 파일 공통 IPC] file:readProfiles 및 file:saveProfiles 핸들러 추가로 userCssProfiles.json 직접 연동
// 🚨 @PATCH : 2026-11-20 — [단계 4 출판 검증 및 UI 완성] 생성 파일 외부 실행(book:open-file) 및 독립 인쇄 미리보기 창(book:open-preview-window) IPC 추가
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 단계 3] 종이책 인쇄용 내지·전체 표지 PDF 출력 IPC(book:export-pdf, book:calculate-spine) 추가
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 실제 어서 에디터 연동] VisualDocumentEditor용 이미지 읽기/저장 IPC 및 Next.js /publishing 엔트리 로드 연결
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 문서보기·조판 개편] 온리비 어서 스타일 문서보기 렌더링 IPC(book:render-document-view) 추가
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 단계 2 UI 확장] 도서 항목 추가·삭제·이동·포함 토글·표지 이미지 선택·출력 폴더 열기 IPC 추가
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 단계 2] 가변형 EPUB 3.3 내보내기·검증 IPC(book:export-epub) 연결
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 단계 1 신설] 독립 Electron 셸, 도서 프로젝트 CRUD, 단독 원고 편집·사전검사 IPC 및 선택적 Author 연동 구현
// 🔗 @CALLS : electron, ../../packages/publishing-core/bookProject.mjs, ../../packages/storage-adapter/nodeStorageAdapter.mjs, ../../packages/storage-adapter/epubPackager.mjs, ../../packages/storage-adapter/pdfPackager.mjs, ../../packages/publishing-core/pdfLayout.mjs
// ====================================================================
import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron';
import fsSync from 'node:fs';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  addBookItem,
  BOOK_ITEM_SOURCE,
  BOOK_ITEM_TYPE,
  createDefaultBookProject,
  moveBookItem,
  preflightCheckBookProject,
  promoteItemToManual,
  removeBookItem,
  renameBookItem,
  revertItemToAuto,
  setBookCoverImage,
  toggleBookItemIncluded,
} from '../../packages/publishing-core/bookProject.mjs';
import {
  loadBookProject,
  readTextWithHash,
  resolveSafeProjectPath,
  saveBookProject,
  writeTextAtomicSafe,
} from '../../packages/storage-adapter/nodeStorageAdapter.mjs';
import {
  getEpubCssForTheme,
  markdownToXhtml,
  mimeForImageExt,
} from '../../packages/publishing-core/epubBuilder.mjs';
import { exportReflowableEpub, exportFixedLayoutEpub } from '../../packages/storage-adapter/epubPackager.mjs';
import { exportBookPdf } from '../../packages/storage-adapter/pdfPackager.mjs';
import {
  calculateSpineThickness,
  calculateFullCoverDimensions,
  PAPER_PRESETS,
  PAPER_TYPES,
} from '../../packages/publishing-core/pdfLayout.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Author(%APPDATA%\Onrivi Author)와 완전 분리된 독립 userData 경로 고정
app.setName('Onrivi Publishing');
app.setPath('userData', path.join(app.getPath('appData'), 'Onrivi Publishing'));

let mainWindow = null;

/**
 * ========================================================================================
 * [함수명] createMainWindow - Onrivi Publishing 메인 브라우저 윈도우를 생성합니다.
 * ==========================================================================================
 */
function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    title: 'Onrivi Publishing',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  const devUrlArg = process.argv.find((arg) => arg.startsWith('--dev-url='))?.slice('--dev-url='.length);
  const devUrl = devUrlArg || process.env.PUBLISHING_DEV_URL;
  const builtPublishingHtml = path.resolve(__dirname, '../../frontend/out/publishing.html');
  const builtPublishingIndex = path.resolve(__dirname, '../../frontend/out/publishing/index.html');

  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else if (fsSync.existsSync(builtPublishingHtml)) {
    mainWindow.loadFile(builtPublishingHtml);
  } else if (fsSync.existsSync(builtPublishingIndex)) {
    mainWindow.loadFile(builtPublishingIndex);
  } else {
    mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  }
}

ipcMain.handle('book:select-folder', async () => {
  const res = await dialog.showOpenDialog(mainWindow, {
    title: '도서 프로젝트 폴더 선택',
    properties: ['openDirectory', 'createDirectory'],
  });
  if (res.canceled || !res.filePaths?.[0]) return null;
  return res.filePaths[0];
});

/**
 * ========================================================================================
 * [함수명] getPublishingSettingsPath - Publishing 앱 영구 설정 파일 경로를 반환합니다.
 *
 * @returns {string} userData/publishing-settings.json 절대 경로
 * ==========================================================================================
 */
function getPublishingSettingsPath() {
  return path.join(app.getPath('userData'), 'publishing-settings.json');
}

/**
 * ========================================================================================
 * [함수명] readPublishingSettings - Publishing 앱 영구 설정(리소스 폴더 등)을 읽습니다.
 *
 * @returns {Promise<Record<string, any>>} 저장된 설정 객체
 * ==========================================================================================
 */
async function readPublishingSettings() {
  try {
    const raw = await fs.readFile(getPublishingSettingsPath(), 'utf-8');
    const parsed = JSON.parse(raw.replace(/^\uFEFF/, ''));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

/**
 * ========================================================================================
 * [함수명] savePublishingSettings - Publishing 앱 영구 설정을 userData에 원자적으로 저장합니다.
 *
 * @param {Record<string, any>} patch - 갱신할 설정 필드
 * @returns {Promise<void>}
 * ==========================================================================================
 */
async function savePublishingSettings(patch) {
  const current = await readPublishingSettings();
  const next = { ...current, ...patch };
  const dest = getPublishingSettingsPath();
  await fs.mkdir(path.dirname(dest), { recursive: true });
  const tmp = `${dest}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(next, null, 2), 'utf-8');
  await fs.rename(tmp, dest);
}

/**
 * ========================================================================================
 * [함수명] resolveProfilesFilePath - 지정한 리소스 폴더에서 실제 userCssProfiles.json 경로를 일관되게 결정합니다.
 *
 * @param {string} resourceFolder - 사용자가 지정한 로컬 리소스 폴더 절대 경로
 * @returns {string} userCssProfiles.json 파일 절대 경로
 * ==========================================================================================
 */
function resolveProfilesFilePath(resourceFolder) {
  const folder = path.resolve(resourceFolder);
  const nestedPath = path.join(folder, 'profiles', 'userCssProfiles.json');
  const directPath = path.join(folder, 'userCssProfiles.json');
  if (fsSync.existsSync(nestedPath)) return nestedPath;
  if (fsSync.existsSync(directPath)) return directPath;
  if (path.basename(folder).toLowerCase() === 'profiles') return directPath;
  return nestedPath;
}

/**
 * ========================================================================================
 * [함수명] book:get-resource-folder - 영구 저장된 어서 공용 리소스 폴더 경로를 조회합니다.
 * ==========================================================================================
 */
ipcMain.handle('book:get-resource-folder', async () => {
  const settings = await readPublishingSettings();
  const saved = typeof settings.resourceFolder === 'string' ? settings.resourceFolder.trim() : '';
  if (!saved || !path.isAbsolute(saved)) return '';
  if (!fsSync.existsSync(saved) || !fsSync.statSync(saved).isDirectory()) return '';
  return path.resolve(saved);
});

/**
 * ========================================================================================
 * [함수명] book:select-resource-folder - 출판에서 사용할 어서 공용 리소스 폴더를 선택하고 영구 저장합니다.
 * ==========================================================================================
 */
ipcMain.handle('book:select-resource-folder', async (_event, currentPath) => {
  const res = await dialog.showOpenDialog(mainWindow, {
    title: '온리비 어서 공용 리소스 폴더 선택 (예: Onrivi_Asset)',
    defaultPath: typeof currentPath === 'string' && fsSync.existsSync(currentPath) ? currentPath : undefined,
    properties: ['openDirectory'],
  });
  if (res.canceled || !res.filePaths?.[0]) return null;
  let folder = path.resolve(res.filePaths[0]);
  // 사용자가 profiles 하위 폴더 자체를 선택한 경우 상위 리소스 폴더로 정규화
  if (
    path.basename(folder).toLowerCase() === 'profiles' &&
    fsSync.existsSync(path.join(folder, 'userCssProfiles.json'))
  ) {
    folder = path.dirname(folder);
  }
  const targetFile = resolveProfilesFilePath(folder);
  if (!fsSync.existsSync(targetFile)) {
    await fs.mkdir(path.dirname(targetFile), { recursive: true });
    await fs.writeFile(targetFile, '[]', { flag: 'wx' });
  }
  await savePublishingSettings({ resourceFolder: folder });
  return folder;
});

ipcMain.handle('book:load-project', async (_event, projectRoot) => {
  return loadBookProject(projectRoot);
});

ipcMain.handle('book:create-project', async (_event, { projectRoot, title, author, language, publisher }) => {
  const project = createDefaultBookProject({
    projectId: `book_${Date.now()}`,
    title,
    author,
    language,
    publisher,
  });
  const saved = await saveBookProject(projectRoot, project, { forceOverwrite: false });
  const ch1Path = await resolveSafeProjectPath(projectRoot, 'manuscripts/01-chapter.md');
  if (!fsSync.existsSync(ch1Path)) {
    await writeTextAtomicSafe(ch1Path, `# 1장\n\n여기에 본문을 작성하세요.\n`, { forceOverwrite: true });
  }
  await fs.mkdir(path.join(projectRoot, 'images'), { recursive: true });
  await fs.mkdir(path.join(projectRoot, 'custom'), { recursive: true });
  await fs.mkdir(path.join(projectRoot, 'output'), { recursive: true });
  return { projectRoot: path.resolve(projectRoot), project: saved.project, sha256: saved.sha256 };
});

ipcMain.handle('book:save-project', async (_event, { projectRoot, project, expectedSha256, forceOverwrite }) => {
  return saveBookProject(projectRoot, project, { expectedSha256, forceOverwrite });
});

ipcMain.handle('book:read-item', async (_event, { projectRoot, relativePath }) => {
  const fullPath = await resolveSafeProjectPath(projectRoot, relativePath);
  const res = await readTextWithHash(fullPath);
  return { ...res, relativePath, fullPath };
});

ipcMain.handle('book:save-item', async (_event, { projectRoot, relativePath, content, expectedSha256, forceOverwrite }) => {
  const fullPath = await resolveSafeProjectPath(projectRoot, relativePath);
  return writeTextAtomicSafe(fullPath, content, { expectedSha256, forceOverwrite });
});

ipcMain.handle('book:promote-manual', async (_event, { projectRoot, project, itemId, initialContent, expectedProjectSha256 }) => {
  const { project: nextProject, customPath } = promoteItemToManual(project, itemId);
  const fullCustom = await resolveSafeProjectPath(projectRoot, customPath);
  await writeTextAtomicSafe(fullCustom, String(initialContent ?? ''), { forceOverwrite: true });
  const saved = await saveBookProject(projectRoot, nextProject, { expectedSha256: expectedProjectSha256 });
  return { ...saved, customPath };
});

ipcMain.handle('book:revert-auto', async (_event, { projectRoot, project, itemId, expectedProjectSha256 }) => {
  const { project: nextProject, previousCustomPath } = revertItemToAuto(project, itemId);
  if (previousCustomPath) {
    try {
      const src = await resolveSafeProjectPath(projectRoot, previousCustomPath);
      if (fsSync.existsSync(src)) {
        const parsed = path.parse(src);
        const backupPath = path.join(parsed.dir, `${parsed.name}.backup-${Date.now()}${parsed.ext}`);
        await fs.copyFile(src, backupPath);
      }
    } catch (err) {
      console.warn('[Onrivi Publishing] 수동 파일 백업 경고:', err?.message || err);
    }
  }
  return saveBookProject(projectRoot, nextProject, { expectedSha256: expectedProjectSha256 });
});

ipcMain.handle('book:preflight', async (_event, { projectRoot, project }) => {
  const rootReal = await fs.realpath(path.resolve(projectRoot));
  return preflightCheckBookProject(project, (relPath) => {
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
});

ipcMain.handle('book:open-in-author', async (_event, { projectRoot, relativePath }) => {
  const fullPath = await resolveSafeProjectPath(projectRoot, relativePath);
  // 선택적 편의 기능: OS 기본 연결(Onrivi Author 등)로 원고 파일 열기
  const errMsg = await shell.openPath(fullPath);
  return { ok: !errMsg, error: errMsg || '' };
});

ipcMain.handle('book:export-epub', async (_event, payload) => {
  const { projectRoot, outputFileName, layoutType, widthMm, heightMm } = payload || {};
  if (layoutType === 'FIXED_LAYOUT') {
    return exportFixedLayoutEpub(projectRoot, { outputFileName, widthMm, heightMm });
  }
  return exportReflowableEpub(projectRoot, { outputFileName });
});

ipcMain.handle('book:export-fixed-epub', async (_event, payload) => {
  const { projectRoot, outputFileName, widthMm, heightMm } = payload || {};
  return exportFixedLayoutEpub(projectRoot, { outputFileName, widthMm, heightMm });
});

ipcMain.handle('book:add-manuscript', async (_event, { projectRoot, project, title, type, expectedProjectSha256 }) => {
  const safeSlug = String(title || 'chapter')
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
    .replace(/\s+/g, '-')
    .slice(0, 40) || 'chapter';
  const relPath = `manuscripts/${Date.now()}-${safeSlug}.md`;
  const fullPath = await resolveSafeProjectPath(projectRoot, relPath);
  const heading = String(title || '새 장').trim();
  await writeTextAtomicSafe(fullPath, `# ${heading}\n\n여기에 본문을 작성하세요.\n`, { forceOverwrite: true });
  const { project: nextProject, item } = addBookItem(project, {
    type: type || BOOK_ITEM_TYPE.CHAPTER,
    source: BOOK_ITEM_SOURCE.MANUAL,
    title: heading,
    path: relPath,
  });
  const saved = await saveBookProject(projectRoot, nextProject, { expectedSha256: expectedProjectSha256 });
  return { ...saved, item };
});

ipcMain.handle('book:move-item', async (_event, { projectRoot, project, itemId, direction, expectedProjectSha256 }) => {
  const nextProject = moveBookItem(project, itemId, direction);
  return saveBookProject(projectRoot, nextProject, { expectedSha256: expectedProjectSha256 });
});

ipcMain.handle('book:remove-item', async (_event, { projectRoot, project, itemId, expectedProjectSha256 }) => {
  const nextProject = removeBookItem(project, itemId);
  return saveBookProject(projectRoot, nextProject, { expectedSha256: expectedProjectSha256 });
});

ipcMain.handle('book:toggle-item', async (_event, { projectRoot, project, itemId, expectedProjectSha256 }) => {
  const nextProject = toggleBookItemIncluded(project, itemId);
  return saveBookProject(projectRoot, nextProject, { expectedSha256: expectedProjectSha256 });
});

ipcMain.handle('book:rename-item', async (_event, { projectRoot, project, itemId, newTitle, expectedProjectSha256 }) => {
  const nextProject = renameBookItem(project, itemId, newTitle);
  return saveBookProject(projectRoot, nextProject, { expectedSha256: expectedProjectSha256 });
});

ipcMain.handle('book:select-cover-image', async (_event, { projectRoot, project, expectedProjectSha256 }) => {
  const res = await dialog.showOpenDialog(mainWindow, {
    title: '표지 이미지 선택',
    properties: ['openFile'],
    filters: [{ name: '이미지 파일', extensions: ['png', 'jpg', 'jpeg', 'webp', 'svg'] }],
  });
  if (res.canceled || !res.filePaths?.[0]) return { canceled: true };
  const srcFile = res.filePaths[0];
  const ext = path.extname(srcFile).toLowerCase() || '.png';
  const relPath = `images/cover-${Date.now()}${ext}`;
  const destPath = await resolveSafeProjectPath(projectRoot, relPath);
  await fs.mkdir(path.dirname(destPath), { recursive: true });
  await fs.copyFile(srcFile, destPath);
  const nextProject = setBookCoverImage(project, relPath);
  const saved = await saveBookProject(projectRoot, nextProject, { expectedSha256: expectedProjectSha256 });
  return { ...saved, canceled: false, imagePath: relPath };
});

ipcMain.handle('book:open-output-folder', async (_event, { projectRoot }) => {
  const outDir = await resolveSafeProjectPath(projectRoot, 'output');
  await fs.mkdir(outDir, { recursive: true });
  const errMsg = await shell.openPath(outDir);
  return { ok: !errMsg, error: errMsg || '' };
});

ipcMain.handle('book:render-document-view', async (_event, { projectRoot, item, project, markdown, epubTheme, typography }) => {
  const toDataUrl = async (relPath) => {
    if (!relPath) return '';
    try {
      const fullPath = await resolveSafeProjectPath(projectRoot, relPath);
      if (!fsSync.existsSync(fullPath)) return '';
      const bytes = await fs.readFile(fullPath);
      const { mime } = mimeForImageExt(relPath);
      return `data:${mime};base64,${bytes.toString('base64')}`;
    } catch {
      return '';
    }
  };

  const css = getEpubCssForTheme(epubTheme || project?.profiles?.epubTheme, typography || project?.profiles?.typography);
  const coverItem = project?.items?.find((i) => i.type === BOOK_ITEM_TYPE.COVER);
  const coverDataUrl = coverItem?.imagePath ? await toDataUrl(coverItem.imagePath) : '';

  if (!item) {
    return { html: '<p>좌측 도서 구성에서 항목을 선택해 주세요.</p>', css, coverDataUrl };
  }

  const m = project?.metadata || {};
  if (item.type === BOOK_ITEM_TYPE.COVER) {
    const imgUrl = item.imagePath ? await toDataUrl(item.imagePath) : '';
    const html = imgUrl
      ? `<div class="epub-cover-page"><img src="${imgUrl}" alt="${m.title || '표지'}" /></div>`
      : `<div class="epub-title-page"><h1>${m.title || '표지 미지정'}</h1><p>우측 조판 패널에서 표지 이미지를 선택하면 여기에 표시됩니다.</p></div>`;
    return { html, css, coverDataUrl };
  }

  if (item.type === BOOK_ITEM_TYPE.TITLE_PAGE && item.source === BOOK_ITEM_SOURCE.AUTO) {
    const html = `<div class="epub-title-page">
      <h1>${m.title || '제목 없음'}</h1>
      ${m.subtitle ? `<p>${m.subtitle}</p>` : ''}
      ${Array.isArray(m.authors) && m.authors.length ? `<p>${m.authors.join(', ')}</p>` : ''}
      ${m.publisher ? `<p>${m.publisher}</p>` : ''}
    </div>`;
    return { html, css, coverDataUrl };
  }

  if (item.type === BOOK_ITEM_TYPE.COPYRIGHT && item.source === BOOK_ITEM_SOURCE.AUTO) {
    const rows = [
      `제목: ${m.title || ''}`,
      Array.isArray(m.authors) && m.authors.length ? `저자: ${m.authors.join(', ')}` : '',
      m.publisher ? `출판사: ${m.publisher}` : '',
      m.isbn ? `ISBN: ${m.isbn}` : '',
      m.publishedDate ? `발행일: ${m.publishedDate}` : '',
    ].filter(Boolean);
    const html = `<div class="epub-copyright-page"><h2>판권 정보</h2>${rows.map((r) => `<p>${r}</p>`).join('')}</div>`;
    return { html, css, coverDataUrl };
  }

  if (item.type === BOOK_ITEM_TYPE.TOC && item.source === BOOK_ITEM_SOURCE.AUTO) {
    const list = (project?.items || [])
      .filter((i) => i.type !== BOOK_ITEM_TYPE.COVER && i.type !== BOOK_ITEM_TYPE.TITLE_PAGE && i.type !== BOOK_ITEM_TYPE.COPYRIGHT && i.type !== BOOK_ITEM_TYPE.TOC && i.included !== false)
      .map((i) => `<li style="margin-bottom: 8px;"><span style="font-weight: 700;">${i.title || i.type}</span></li>`)
      .join('');
    const html = `<div class="epub-toc-preview" style="padding: 24px;">
      <h2 style="font-size: 22px; font-weight: 800; border-bottom: 2px solid #1d4ed8; padding-bottom: 8px; margin-bottom: 16px;">차 례 (자동 생성)</h2>
      <p style="font-size: 13px; color: #64748b; margin-bottom: 16px;">도서 구성의 장·부·절 목록을 바탕으로 전자책(EPUB) 및 종이책(PDF) 출력 시 실제 쪽수와 함께 자동 생성됩니다.</p>
      <ol style="line-height: 2; font-size: 15px; padding-left: 20px;">
        ${list || '<li>등록된 장(Chapter)이 없습니다.</li>'}
      </ol>
    </div>`;
    return { html, css, coverDataUrl };
  }

  // 마크다운 원고 → 순수 Core EPUB 빌더와 동일한 XHTML 변환 + 로컬 이미지 data URL 치환
  const pendingImages = [];
  const sourceRel = item.source === BOOK_ITEM_SOURCE.MANUAL ? (item.customPath || item.path) : item.path;
  const converted = markdownToXhtml(String(markdown ?? ''), {
    sectionId: 'docview',
    itemId: item.id,
    sourceRelPath: sourceRel || `${item.id}.md`,
    sectionHrefBySourcePath: new Map(),
    registerImage: (relPath) => {
      const token = `__ONRIVI_IMG_${pendingImages.length}__`;
      pendingImages.push({ token, relPath });
      return token;
    },
    warnings: [],
  });

  let html = converted.xhtml;
  for (const img of pendingImages) {
    const dataUrl = await toDataUrl(img.relPath);
    html = html.split(img.token).join(dataUrl || '');
  }
  return { html, css, coverDataUrl };
});

ipcMain.handle('book:read-image-data-url', async (_event, { projectRoot, baseFileRel, imageHref }) => {
  try {
    const cleaned = decodeURIComponent(String(imageHref || '').trim().replace(/^<|>$/g, ''));
    if (!cleaned || /^(?:https?:|data:)/i.test(cleaned)) {
      return { ok: true, dataUrl: cleaned };
    }
    const baseDir = baseFileRel ? path.posix.dirname(String(baseFileRel).replace(/\\/g, '/')) : '';
    const relPath = baseDir && baseDir !== '.' ? path.posix.normalize(`${baseDir}/${cleaned.replace(/\\/g, '/')}`) : cleaned;
    const fullPath = await resolveSafeProjectPath(projectRoot, relPath);
    if (!fsSync.existsSync(fullPath)) return { ok: false, dataUrl: '' };
    const bytes = await fs.readFile(fullPath);
    const { mime } = mimeForImageExt(relPath);
    return { ok: true, dataUrl: `data:${mime};base64,${bytes.toString('base64')}` };
  } catch {
    return { ok: false, dataUrl: '' };
  }
});

ipcMain.handle('book:save-image-binary', async (_event, { projectRoot, baseFileRel, ext, base64Data }) => {
  const safeExt = String(ext || 'png').toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
  const relPath = `images/img-${Date.now()}.${safeExt}`;
  const destPath = await resolveSafeProjectPath(projectRoot, relPath);
  await fs.mkdir(path.dirname(destPath), { recursive: true });
  await fs.writeFile(destPath, Buffer.from(String(base64Data || ''), 'base64'));
  const baseDir = baseFileRel ? path.posix.dirname(String(baseFileRel).replace(/\\/g, '/')) : '';
  const hrefFromDoc = baseDir && baseDir !== '.' ? path.posix.relative(baseDir, relPath) : relPath;
  return { ok: true, relativePath: relPath, hrefFromDoc };
});

/**
 * ========================================================================================
 * [함수명] executePrintToPdf - 오프스크린 숨김 윈도우에서 HTML을 로드하고 printToPDF를 실행합니다.
 *
 * @param {object} params
 * @param {string} params.html - 인쇄용 HTML 본문
 * @param {number} params.widthMm - 용지 너비 (mm)
 * @param {number} params.heightMm - 용지 높이 (mm)
 * @returns {Promise<{ data: Buffer }>} PDF 바이너리 버퍼
 * ==========================================================================================
 */
async function executePrintToPdf({ html, widthMm, heightMm }) {
  const printWin = new BrowserWindow({
    show: false,
    width: 1200,
    height: 1600,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      offscreen: true,
    },
  });

  try {
    const encodedHtml = `data:text/html;charset=utf-8,${encodeURIComponent(html)}`;
    await printWin.loadURL(encodedHtml);
    await new Promise((resolve) => setTimeout(resolve, 200));

    const pdfData = await printWin.webContents.printToPDF({
      preferCSSPageSize: false,
      printBackground: true,
      margins: { marginType: 'none' },
      // Electron printToPDF의 Size는 인치 단위이며 CSS @page도 동일 판형을 지정합니다.
      pageSize: {
        width: widthMm / 25.4,
        height: heightMm / 25.4,
      },
    });

    return { data: pdfData };
  } finally {
    if (!printWin.isDestroyed()) {
      printWin.destroy();
    }
  }
}

ipcMain.handle('book:calculate-spine', async (_event, payload) => {
  const {
    pageCount = 200,
    paperTypeId = 'CREAM_80',
    customThicknessMm = null,
    paperPresetId = 'SHINKUK',
    customWidthMm = 152,
    customHeightMm = 225,
    hasFlap = false,
    flapWidthMm = 90,
  } = payload || {};

  const spineThicknessMm = calculateSpineThickness(pageCount, paperTypeId, customThicknessMm);
  const coverDims = calculateFullCoverDimensions({
    paperPresetId,
    customWidthMm,
    customHeightMm,
    spineThicknessMm,
    hasFlap,
    flapWidthMm,
  });

  return {
    ok: true,
    spineThicknessMm,
    coverDims,
  };
});

ipcMain.handle('book:export-pdf', async (_event, payload) => {
  try {
    return await exportBookPdf({
      ...payload,
      electronPrintEngine: executePrintToPdf,
    });
  } catch (err) {
    return {
      ok: false,
      error: err?.message || 'PDF 생성 실패',
    };
  }
});

/**
 * ========================================================================================
 * [함수명] book:open-file - 생성된 PDF나 EPUB 파일을 시스템 기본 프로그램으로 엽니다.
 * ========================================================================================
 */
ipcMain.handle('book:open-file', async (_event, filePath) => {
  if (!filePath || typeof filePath !== 'string') return { ok: false, error: '유효하지 않은 파일 경로입니다.' };
  if (!fsSync.existsSync(filePath)) return { ok: false, error: '파일이 존재하지 않습니다.' };
  try {
    const err = await shell.openPath(filePath);
    return { ok: !err, error: err || '' };
  } catch (err) {
    return { ok: false, error: err?.message || '파일 열기 실패' };
  }
});

/**
 * ========================================================================================
 * [함수명] book:read-pdf-base64 - 생성된 PDF 파일을 Base64로 읽어 인앱 미리보기 뷰어에 전달합니다.
 * ========================================================================================
 */
ipcMain.handle('book:read-pdf-base64', async (_event, filePath) => {
  if (!filePath || typeof filePath !== 'string' || !filePath.toLowerCase().endsWith('.pdf')) {
    return { ok: false, error: '유효하지 않은 PDF 파일 경로입니다.' };
  }
  if (!fsSync.existsSync(filePath)) {
    return { ok: false, error: 'PDF 파일이 존재하지 않습니다.' };
  }
  try {
    const buf = await fs.readFile(filePath);
    return { ok: true, base64: buf.toString('base64') };
  } catch (err) {
    return { ok: false, error: err?.message || 'PDF 읽기 실패' };
  }
});

/**
 * ========================================================================================
 * [함수명] book:open-preview-window - 인쇄 미리보기 전용 독립 브라우저 윈도우를 띄우고 내지 HTML은 Paged.js로 쪽 분리합니다.
 * ========================================================================================
 */
ipcMain.handle('book:open-preview-window', async (_event, { htmlPath, title = '인쇄 미리보기' }) => {
  if (!htmlPath || !fsSync.existsSync(htmlPath)) {
    return { ok: false, error: '미리보기 HTML 파일이 존재하지 않습니다.' };
  }
  const previewWin = new BrowserWindow({
    width: 1060,
    height: 880,
    title,
    autoHideMenuBar: true,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
    },
  });
  await previewWin.loadFile(htmlPath);

  try {
    const rawHtml = await fs.readFile(htmlPath, 'utf-8');
    const isInsideBook = rawHtml.includes('@page') && !rawHtml.includes('cover-spread');
    if (isInsideBook) {
      const polyfillCandidates = [
        path.resolve(__dirname, '../../frontend/public/pagedjs/paged.polyfill.js'),
        path.resolve(__dirname, '../../frontend/node_modules/pagedjs/dist/paged.polyfill.js'),
        path.resolve(__dirname, '../../node_modules/pagedjs/dist/paged.polyfill.js'),
        path.resolve(process.resourcesPath || '', 'pagedjs/paged.polyfill.js'),
      ];
      const polyfillPath = polyfillCandidates.find((p) => fsSync.existsSync(p));
      if (polyfillPath) {
        const polyfillCode = await fs.readFile(polyfillPath, 'utf-8');
        await previewWin.webContents.executeJavaScript(`
          (function () {
            window.PagedConfig = { auto: false };
            var safeWrapQSA = function (proto) {
              if (!proto || !proto.querySelectorAll) return;
              var orig = proto.querySelectorAll;
              proto.querySelectorAll = function (selector) {
                try {
                  if (typeof selector === 'string' && selector.indexOf('::') !== -1) {
                    var cleaned = selector.replace(/::[a-zA-Z_-]+/g, '').trim();
                    if (!cleaned) return [];
                    return orig.call(this, cleaned);
                  }
                  return orig.call(this, selector);
                } catch (e) {
                  return [];
                }
              };
            };
            safeWrapQSA(window.DocumentFragment && window.DocumentFragment.prototype);
            safeWrapQSA(window.Element && window.Element.prototype);
            safeWrapQSA(window.Document && window.Document.prototype);
          })();
        `);
        await previewWin.webContents.executeJavaScript(polyfillCode);
        await previewWin.webContents.executeJavaScript(`
          (async function () {
            var fallbackBody = document.body.innerHTML;
            try {
              if (!window.PagedPolyfill || typeof window.PagedPolyfill.preview !== 'function') return;
              var extLinks = Array.from(document.querySelectorAll('link[rel="stylesheet"]'));
              extLinks.forEach(function (el) { el.remove(); });
              await window.PagedPolyfill.preview();
              extLinks.forEach(function (el) { document.head.appendChild(el); });
              var s = document.createElement('style');
              s.id = 'onrivi-pagedjs-screen-style';
              s.textContent = [
                'html, body { background: #cbd5e1 !important; margin: 0 !important; padding: 0 !important; text-align: left !important; }',
                '.pagedjs_pages { display: flex !important; flex-direction: column !important; align-items: center !important; gap: 28px !important; padding: 32px 16px 56px !important; box-sizing: border-box !important; }',
                '.pagedjs_page { background: #ffffff !important; border: 1px solid #94a3b8 !important; box-shadow: 0 12px 32px rgba(15, 23, 42, 0.25) !important; border-radius: 3px !important; overflow: hidden !important; flex-shrink: 0 !important; }',
                '.pagedjs_page p, .pagedjs_page h1, .pagedjs_page h2, .pagedjs_page h3, .pagedjs_page h4, .pagedjs_page h5, .pagedjs_page h6 { text-align-last: left !important; word-break: normal !important; }'
              ].join('\\n');
              document.head.appendChild(s);
              if (!document.querySelector('.pagedjs_page')) {
                document.body.innerHTML = fallbackBody;
              }
            } catch (err) {
              console.error('[PreviewWindow] Paged.js 분할 오류:', err);
              document.body.innerHTML = fallbackBody;
            }
          })();
        `);
      }
    }
  } catch (err) {
    console.warn('[Publishing main] 독립 미리보기 창 Paged.js 적용 중 경고:', err?.message || err);
  }

  return { ok: true };
});

/**
 * ========================================================================================
 * [함수명] file:readProfiles - 온리비 어서 공용 리소스 폴더의 profiles/userCssProfiles.json을 읽습니다.
 * ========================================================================================
 */
ipcMain.handle('file:readProfiles', async (_event, resourceFolder) => {
  if (typeof resourceFolder !== 'string' || !path.isAbsolute(resourceFolder)) throw new Error('리소스 폴더를 지정해 주세요.');
  const folder = path.resolve(resourceFolder);
  if (!fsSync.existsSync(folder) || !fsSync.statSync(folder).isDirectory()) throw new Error('선택한 리소스 폴더에 접근할 수 없습니다.');
  const sourcePath = resolveProfilesFilePath(folder);
  if (!fsSync.existsSync(sourcePath)) throw new Error('선택한 리소스 폴더에 서식 파일이 없습니다.');
  try {
    const parsed = JSON.parse((await fs.readFile(sourcePath, 'utf-8')).replace(/^\uFEFF/, ''));
    if (!Array.isArray(parsed)) throw new Error('서식 파일의 목록 형식이 올바르지 않습니다.');
    return parsed;
  } catch (err) {
    console.error('[Publishing main] file:readProfiles 실패:', err);
    throw err;
  }
});

/**
 * ========================================================================================
 * [함수명] file:saveProfiles - 온리비 어서 공용 리소스 폴더의 profiles/userCssProfiles.json을 원자적으로 저장합니다.
 * ========================================================================================
 */
ipcMain.handle('file:saveProfiles', async (_event, profiles, resourceFolder) => {
  try {
    if (!Array.isArray(profiles)) return { success: false, error: 'INVALID_PROFILES_ARRAY' };
    if (typeof resourceFolder !== 'string' || !path.isAbsolute(resourceFolder)) throw new Error('리소스 폴더를 지정해 주세요.');
    const folder = path.resolve(resourceFolder);
    if (!fsSync.existsSync(folder) || !fsSync.statSync(folder).isDirectory()) throw new Error('선택한 리소스 폴더에 접근할 수 없습니다.');
    const destFile = resolveProfilesFilePath(folder);
    await fs.mkdir(path.dirname(destFile), { recursive: true });
    const tmpFile = `${destFile}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmpFile, JSON.stringify(profiles, null, 2), 'utf-8');
    await fs.rename(tmpFile, destFile);
    return { success: true, savedPath: destFile };
  } catch (err) {
    console.warn('[Publishing main] file:saveProfiles 실패:', err?.message);
    return { success: false, error: err?.message || '저장 실패' };
  }
});

app.whenReady().then(() => {
  createMainWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
