// ====================================================================
// 📊 [OMD-PUB-PRELOAD-0001] apps/publishing/preload.cjs
// 🎯 @KICK  : Onrivi Publishing 렌더러 전용 안전한 IPC 브릿지(contextBridge)
// 🛡️ @GUARD : contextIsolation=true, 최소 권한 IPC 채널만 노출
// 🚨 @PATCH : 2026-11-21 — [인앱 실제 PDF 미리보기 IPC 노출]: readPdfBase64 브릿지 추가
// 🚨 @PATCH : 2026-11-20 — [리소스 폴더 영구 복원 IPC 노출] 영구 저장된 어서 공용 리소스 폴더 조회(getResourceFolder) IPC 노출
// 🚨 @PATCH : 2026-11-20 — [도서 구성 항목 이름 변경] 구성 항목 제목 변경(renameItem) IPC 노출
// 🚨 @PATCH : 2026-11-20 — [공용 리소스 폴더 선택] 출판 전용 폴더 선택 IPC 노출
// 🚨 @PATCH : 2026-11-20 — [단계 4 고정형 EPUB] 고정 레이아웃(pre-paginated) EPUB 내보내기(exportFixedEpub) IPC 노출
// 🚨 @PATCH : 2026-11-20 — [Onrivi Author 서식 파일 공통 IPC 노출] readProfiles 및 saveProfiles 노출로 userCssProfiles.json 직접 연동
// 🚨 @PATCH : 2026-11-20 — [단계 4 출판 검증 및 UI 완성] 생성 파일 열기(openFile) 및 독립 인쇄 미리보기 창(openPreviewWindow) IPC 노출
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 단계 3] 종이책 인쇄 PDF 내보내기(exportPdf) 및 책등 두께 계산(calculateSpine) IPC 노출
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 실제 어서 에디터 연동] 이미지 읽기/저장 IPC(readImageDataUrl, saveImageBinary) 노출 추가
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 문서보기·조판 개편] 문서보기 렌더링 IPC(renderDocumentView) 노출 추가
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 단계 2 UI 확장] 항목 추가·이동·삭제·토글·표지 이미지 선택·출력 폴더 열기 IPC 노출
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 단계 2] EPUB 3.3 생성·검증 IPC(exportEpub) 노출 추가
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 단계 1 신설] 도서 프로젝트·원고 편집·사전검사 IPC 노출
// ====================================================================
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('publishingAPI', {
  selectFolder: () => ipcRenderer.invoke('book:select-folder'),
  getResourceFolder: () => ipcRenderer.invoke('book:get-resource-folder'),
  selectResourceFolder: (currentPath) => ipcRenderer.invoke('book:select-resource-folder', currentPath),
  loadProject: (projectRoot) => ipcRenderer.invoke('book:load-project', projectRoot),
  createProject: (payload) => ipcRenderer.invoke('book:create-project', payload),
  saveProject: (payload) => ipcRenderer.invoke('book:save-project', payload),
  readItem: (payload) => ipcRenderer.invoke('book:read-item', payload),
  saveItem: (payload) => ipcRenderer.invoke('book:save-item', payload),
  promoteManual: (payload) => ipcRenderer.invoke('book:promote-manual', payload),
  revertAuto: (payload) => ipcRenderer.invoke('book:revert-auto', payload),
  preflight: (payload) => ipcRenderer.invoke('book:preflight', payload),
  openInAuthor: (payload) => ipcRenderer.invoke('book:open-in-author', payload),
  exportEpub: (payload) => ipcRenderer.invoke('book:export-epub', payload),
  exportFixedEpub: (payload) => ipcRenderer.invoke('book:export-fixed-epub', payload),
  exportPdf: (payload) => ipcRenderer.invoke('book:export-pdf', payload),
  calculateSpine: (payload) => ipcRenderer.invoke('book:calculate-spine', payload),
  openFile: (filePath) => ipcRenderer.invoke('book:open-file', filePath),
  readPdfBase64: (filePath) => ipcRenderer.invoke('book:read-pdf-base64', filePath),
  openPreviewWindow: (payload) => ipcRenderer.invoke('book:open-preview-window', payload),
  addManuscript: (payload) => ipcRenderer.invoke('book:add-manuscript', payload),
  moveItem: (payload) => ipcRenderer.invoke('book:move-item', payload),
  removeItem: (payload) => ipcRenderer.invoke('book:remove-item', payload),
  renameItem: (payload) => ipcRenderer.invoke('book:rename-item', payload),
  toggleItem: (payload) => ipcRenderer.invoke('book:toggle-item', payload),
  selectCoverImage: (payload) => ipcRenderer.invoke('book:select-cover-image', payload),
  openOutputFolder: (payload) => ipcRenderer.invoke('book:open-output-folder', payload),
  renderDocumentView: (payload) => ipcRenderer.invoke('book:render-document-view', payload),
  readImageDataUrl: (payload) => ipcRenderer.invoke('book:read-image-data-url', payload),
  saveImageBinary: (payload) => ipcRenderer.invoke('book:save-image-binary', payload),
  readProfiles: (resourceFolder) => ipcRenderer.invoke('file:readProfiles', resourceFolder),
  saveProfiles: (profiles, resourceFolder) => ipcRenderer.invoke('file:saveProfiles', profiles, resourceFolder),
});

contextBridge.exposeInMainWorld('electronAPI', {
  readProfiles: (resourceFolder) => ipcRenderer.invoke('file:readProfiles', resourceFolder),
  saveProfiles: (profiles, resourceFolder) => ipcRenderer.invoke('file:saveProfiles', profiles, resourceFolder),
});
