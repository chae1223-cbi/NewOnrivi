// ====================================================================
// 📊 [OMD-PUB-RENDERER-0001] apps/publishing/renderer/app.js
// 🎯 @KICK  : Onrivi Publishing 3단 레이아웃(좌측 메뉴 / 가운데 온리비 어서 스타일 문서보기 + 별도 마크다운 원문 패널 / 우측 조판 패널) 컨트롤러
// 🛡️ @GUARD : Rule 1(단일 주석 관리), Rule 6(Shadow DOM 콘텐츠 서식 격리 + 좌측 세로선 없는 코발트 하이라이트), Rule 8(고대비 시인성), SHA-256 동시 수정 충돌 감지
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 문서보기·조판 개편] 가운데 기본 화면을 문서보기(Shadow DOM)로 전환, 마크다운 원문은 별도 오버레이 패널로 분리, 우측 조판 패널 실시간 반영 구현
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 단계 2 UI 확장] 구성 항목 추가/삭제/이동/토글, AUTO↔MANUAL 전환, 표지 이미지 선택, EPUB 서식 테마 및 출력 폴더 열기 연결
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 단계 2] EPUB 3.3 생성·내부 검증·EPUBCheck 결과 리포트 UI 연결
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 단계 1 신설] 단독 실행 원고 편집 및 충돌 방어 UI 구현
// ====================================================================
const state = {
  projectRoot: '',
  project: null,
  projectSha256: '',
  activeItem: null,
  activeFilePath: '',
  activeFileSha256: '',
  markdownOpen: false,
};

const $ = (id) => document.getElementById(id);
const docShadow = $('docSheet').attachShadow({ mode: 'open' });

function readTypographyControls() {
  return {
    fontSizePx: Number($('typoFontSize').value) || 16,
    lineHeight: Number($('typoLineHeight').value) || 1.75,
    marginPercent: Number($('typoMargin').value ?? 4),
    textAlign: $('typoTextAlign').value || 'justify',
  };
}

function updateTypographyLabels() {
  const t = readTypographyControls();
  $('valFontSize').textContent = `${t.fontSizePx}px`;
  $('valLineHeight').textContent = t.lineHeight.toFixed(2);
  $('valMargin').textContent = `${t.marginPercent}%`;
}

function setMarkdownDrawerOpen(open) {
  state.markdownOpen = Boolean(open);
  $('markdownDrawer').classList.toggle('open', state.markdownOpen);
  $('btnToggleMarkdown').textContent = state.markdownOpen ? '📖 문서보기' : '📝 마크다운 원문 보기';
  if (!state.markdownOpen) {
    void refreshDocumentView();
  }
}

async function refreshDocumentView() {
  if (!state.projectRoot || !state.project) {
    docShadow.innerHTML = `<style>body,p{font-family:sans-serif;color:#334155;line-height:1.7;}</style><p>상단의 <strong>도서 폴더 열기</strong>로 프로젝트를 열어 주세요.</p>`;
    return;
  }
  const res = await window.publishingAPI.renderDocumentView({
    projectRoot: state.projectRoot,
    item: state.activeItem,
    project: state.project,
    markdown: $('editor').value,
    epubTheme: $('metaEpubTheme').value,
    typography: readTypographyControls(),
  });

  // Shadow DOM 내부에 EPUB 본문 CSS + 실제 렌더링된 XHTML을 완전 격리하여 표시
  const scopedCss = String(res.css || '').replace(/\bbody\b/g, '.onrivi-doc-body');
  docShadow.innerHTML = `<style>${scopedCss}\n.onrivi-doc-body{min-height:100%;}</style><div class="onrivi-doc-body">${res.html || ''}</div>`;

  const thumb = $('coverThumb');
  if (res.coverDataUrl) {
    thumb.src = res.coverDataUrl;
    thumb.style.display = 'block';
  } else {
    thumb.style.display = 'none';
  }
}

function buildAutoDefaultMarkdown(item) {
  const m = state.project?.metadata || {};
  if (item.type === 'TITLE_PAGE') {
    return `# ${m.title || '도서 제목'}\n\n${m.subtitle ? `${m.subtitle}\n\n` : ''}${m.authors?.length ? `저자: ${m.authors.join(', ')}\n\n` : ''}${m.publisher || ''}\n`;
  }
  if (item.type === 'COPYRIGHT') {
    return `## 판권 정보\n\n- 제목: ${m.title || ''}\n- 저자: ${(m.authors || []).join(', ')}\n- 출판사: ${m.publisher || ''}\n- ISBN: ${m.isbn || ''}\n- 발행일: ${m.publishedDate || ''}\n`;
  }
  return `# ${item.title || item.id}\n\n`;
}

function syncMetaInputs() {
  if (!state.project) return;
  $('metaTitle').value = state.project.metadata.title || '';
  $('metaAuthors').value = (state.project.metadata.authors || []).join(', ');
  $('metaPublisher').value = state.project.metadata.publisher || '';
  $('metaIsbn').value = state.project.metadata.isbn || '';
  $('metaPublishedDate').value = state.project.metadata.publishedDate || '';
  $('metaEpubTheme').value = state.project.profiles?.epubTheme || 'EDITORIAL_SERIF';

  const typo = state.project.profiles?.typography || {};
  $('typoFontSize').value = String(typo.fontSizePx || 16);
  $('typoLineHeight').value = String(typo.lineHeight || 1.75);
  $('typoMargin').value = String(typo.marginPercent ?? 4);
  $('typoTextAlign').value = typo.textAlign || ($('metaEpubTheme').value === 'EDITORIAL_SERIF' ? 'justify' : 'left');
  updateTypographyLabels();

  const coverItem = state.project.items.find((i) => i.type === 'COVER');
  $('coverPathLabel').textContent = coverItem?.imagePath || '미지정';
}

function updateSourceToggleButton(item) {
  const btn = $('btnToggleSource');
  if (!item || (item.type !== 'TITLE_PAGE' && item.type !== 'COPYRIGHT')) {
    btn.style.display = 'none';
    return;
  }
  btn.style.display = 'inline-block';
  btn.textContent = item.source === 'AUTO' ? '수동 편집 전환(MANUAL)' : '자동 생성 복귀(AUTO)';
}

function renderItems() {
  const listEl = $('itemList');
  listEl.innerHTML = '';
  if (!state.project) return;
  state.project.items.forEach((item, idx) => {
    const row = document.createElement('div');
    row.className = `item-row${state.activeItem?.id === item.id ? ' active' : ''}${item.included ? '' : ' excluded'}`;
    row.onclick = () => void openItem(item);

    const top = document.createElement('div');
    top.className = 'item-top';
    const titleSpan = document.createElement('span');
    titleSpan.textContent = `${item.included ? '' : '[제외] '}${item.title || item.id}`;
    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = `${item.type} · ${item.source}`;
    top.append(titleSpan, badge);

    const actions = document.createElement('div');
    actions.className = 'item-actions';

    const mkBtn = (label, title, handler) => {
      const b = document.createElement('button');
      b.className = 'btn-xs';
      b.textContent = label;
      b.title = title;
      b.onclick = (e) => {
        e.stopPropagation();
        void handler();
      };
      return b;
    };

    if (idx > 0) actions.append(mkBtn('↑', '위로 이동', () => moveItem(item.id, 'UP')));
    if (idx < state.project.items.length - 1) actions.append(mkBtn('↓', '아래로 이동', () => moveItem(item.id, 'DOWN')));
    actions.append(mkBtn(item.included ? '포함' : '제외', '출판 포함/제외 토글', () => toggleItem(item.id)));
    actions.append(mkBtn('삭제', '도서 구성에서 제거 (원본 파일 유지)', () => removeItem(item.id)));

    row.append(top, actions);
    listEl.appendChild(row);
  });
}

async function openItem(item) {
  state.activeItem = item;
  $('conflictBanner').style.display = 'none';
  renderItems();
  updateSourceToggleButton(item);
  const relPath = item.source === 'MANUAL' ? (item.customPath || item.path) : item.path;
  if (!relPath) {
    state.activeFilePath = '';
    state.activeFileSha256 = '';
    $('activeFileLabel').textContent = `${item.title || item.id} (AUTO 자동 생성 항목)`;
    $('editor').value = '';
    await refreshDocumentView();
    return;
  }
  const loaded = await window.publishingAPI.readItem({ projectRoot: state.projectRoot, relativePath: relPath });
  state.activeFilePath = relPath;
  state.activeFileSha256 = loaded.sha256;
  $('activeFileLabel').textContent = relPath;
  $('editor').value = loaded.content;
  await refreshDocumentView();
}

function applyProjectUpdate(saved) {
  if (!saved?.ok) return false;
  state.project = saved.project;
  state.projectSha256 = saved.sha256;
  if (state.activeItem) {
    state.activeItem = state.project.items.find((i) => i.id === state.activeItem.id) || null;
  }
  syncMetaInputs();
  renderItems();
  updateSourceToggleButton(state.activeItem);
  void refreshDocumentView();
  return true;
}

async function moveItem(itemId, direction) {
  if (!state.projectRoot || !state.project) return;
  const saved = await window.publishingAPI.moveItem({
    projectRoot: state.projectRoot,
    project: state.project,
    itemId,
    direction,
    expectedProjectSha256: state.projectSha256,
  });
  applyProjectUpdate(saved);
}

async function toggleItem(itemId) {
  if (!state.projectRoot || !state.project) return;
  const saved = await window.publishingAPI.toggleItem({
    projectRoot: state.projectRoot,
    project: state.project,
    itemId,
    expectedProjectSha256: state.projectSha256,
  });
  applyProjectUpdate(saved);
}

async function removeItem(itemId) {
  if (!state.projectRoot || !state.project) return;
  const saved = await window.publishingAPI.removeItem({
    projectRoot: state.projectRoot,
    project: state.project,
    itemId,
    expectedProjectSha256: state.projectSha256,
  });
  if (applyProjectUpdate(saved) && !state.activeItem) {
    $('activeFileLabel').textContent = '선택된 원고 없음';
    $('editor').value = '';
  }
}

async function saveActiveFile(forceOverwrite = false) {
  if (!state.projectRoot || !state.activeFilePath) return;
  const res = await window.publishingAPI.saveItem({
    projectRoot: state.projectRoot,
    relativePath: state.activeFilePath,
    content: $('editor').value,
    expectedSha256: state.activeFileSha256,
    forceOverwrite,
  });
  if (res.conflict) {
    $('conflictBanner').style.display = 'flex';
    return;
  }
  $('conflictBanner').style.display = 'none';
  state.activeFileSha256 = res.sha256;
  $('activeFileLabel').textContent = `${state.activeFilePath} (저장됨)`;
  await refreshDocumentView();
}

// 우측 조판 컨트롤 변경 시 가운데 문서보기 실시간 반영
for (const ctrlId of ['metaEpubTheme', 'typoFontSize', 'typoLineHeight', 'typoMargin', 'typoTextAlign']) {
  $(ctrlId).addEventListener('input', () => {
    updateTypographyLabels();
    void refreshDocumentView();
  });
  $(ctrlId).addEventListener('change', () => {
    updateTypographyLabels();
    void refreshDocumentView();
  });
}

$('btnToggleMarkdown').onclick = () => setMarkdownDrawerOpen(!state.markdownOpen);
$('btnCloseMarkdown').onclick = () => setMarkdownDrawerOpen(false);

$('btnOpenFolder').onclick = async () => {
  const folder = await window.publishingAPI.selectFolder();
  if (!folder) return;
  try {
    const loaded = await window.publishingAPI.loadProject(folder);
    state.projectRoot = loaded.projectRoot;
    state.project = loaded.project;
    state.projectSha256 = loaded.sha256;
  } catch {
    const created = await window.publishingAPI.createProject({ projectRoot: folder, title: '새 도서 프로젝트' });
    state.projectRoot = created.projectRoot;
    state.project = created.project;
    state.projectSha256 = created.sha256;
  }
  $('projectPathLabel').textContent = state.projectRoot;
  setMarkdownDrawerOpen(false);
  syncMetaInputs();
  renderItems();
  const firstEditable = state.project.items.find((i) => i.path || i.customPath) || state.project.items[0];
  if (firstEditable) await openItem(firstEditable);
};

$('btnAddItem').onclick = async () => {
  if (!state.projectRoot || !state.project) {
    $('preflightResult').textContent = '⚠️ 먼저 도서 프로젝트 폴더를 열어 주세요.';
    return;
  }
  const title = $('newItemTitle').value.trim() || `새 장 ${state.project.items.length + 1}`;
  const type = $('newItemType').value || 'CHAPTER';
  const saved = await window.publishingAPI.addManuscript({
    projectRoot: state.projectRoot,
    project: state.project,
    title,
    type,
    expectedProjectSha256: state.projectSha256,
  });
  if (applyProjectUpdate(saved)) {
    $('newItemTitle').value = '';
    const added = state.project.items.find((i) => i.id === saved.item.id);
    if (added) await openItem(added);
    $('preflightResult').textContent = `✅ 새 구성 항목(${title})이 추가되었습니다.`;
  }
};

$('btnToggleSource').onclick = async () => {
  if (!state.projectRoot || !state.project || !state.activeItem) return;
  const item = state.activeItem;
  if (item.source === 'AUTO') {
    const saved = await window.publishingAPI.promoteManual({
      projectRoot: state.projectRoot,
      project: state.project,
      itemId: item.id,
      initialContent: buildAutoDefaultMarkdown(item),
      expectedProjectSha256: state.projectSha256,
    });
    if (applyProjectUpdate(saved)) {
      const updated = state.project.items.find((i) => i.id === item.id);
      if (updated) await openItem(updated);
      setMarkdownDrawerOpen(true);
      $('preflightResult').textContent = `✅ 수동 편집(MANUAL)으로 전환되었습니다: ${saved.customPath}`;
    }
  } else {
    const saved = await window.publishingAPI.revertAuto({
      projectRoot: state.projectRoot,
      project: state.project,
      itemId: item.id,
      expectedProjectSha256: state.projectSha256,
    });
    if (applyProjectUpdate(saved)) {
      const updated = state.project.items.find((i) => i.id === item.id);
      if (updated) await openItem(updated);
      setMarkdownDrawerOpen(false);
      $('preflightResult').textContent = '✅ 자동 생성(AUTO)으로 복귀했습니다. (기존 수동 파일은 백업 보존)';
    }
  }
};

$('btnSelectCover').onclick = async () => {
  if (!state.projectRoot || !state.project) return;
  const res = await window.publishingAPI.selectCoverImage({
    projectRoot: state.projectRoot,
    project: state.project,
    expectedProjectSha256: state.projectSha256,
  });
  if (!res || res.canceled) return;
  if (applyProjectUpdate(res)) {
    $('preflightResult').textContent = `✅ 표지 이미지가 등록되었습니다: ${res.imagePath}`;
  }
};

$('btnSaveFile').onclick = () => void saveActiveFile(false);
$('btnForceSave').onclick = () => void saveActiveFile(true);
$('btnReloadFile').onclick = () => { if (state.activeItem) void openItem(state.activeItem); };

$('btnSaveMeta').onclick = async () => {
  if (!state.project) return;
  const next = {
    ...state.project,
    configVersion: (state.project.configVersion || 1) + 1,
    metadata: {
      ...state.project.metadata,
      title: $('metaTitle').value.trim() || '제목 없는 도서',
      authors: $('metaAuthors').value.split(',').map((s) => s.trim()).filter(Boolean),
      publisher: $('metaPublisher').value.trim(),
      isbn: $('metaIsbn').value.trim(),
      publishedDate: $('metaPublishedDate').value.trim(),
    },
    profiles: {
      ...(state.project.profiles || {}),
      epubTheme: $('metaEpubTheme').value || 'EDITORIAL_SERIF',
      typography: readTypographyControls(),
    },
  };
  const saved = await window.publishingAPI.saveProject({
    projectRoot: state.projectRoot,
    project: next,
    expectedSha256: state.projectSha256,
  });
  if (applyProjectUpdate(saved)) {
    $('preflightResult').textContent = '✅ 조판 설정 및 메타데이터가 안전하게 저장되었습니다.';
  }
};

$('btnPreflight').onclick = async () => {
  if (!state.projectRoot || !state.project) return;
  const res = await window.publishingAPI.preflight({ projectRoot: state.projectRoot, project: state.project });
  const lines = [
    res.ok ? '✅ 사전 검사 통과 (오류 0건)' : `❌ 오류 ${res.errors.length}건`,
    ...res.errors.map((e) => `• [오류] ${e.message}`),
    ...res.warnings.map((w) => `• [경고] ${w.message}`),
  ];
  $('preflightResult').innerHTML = lines.join('<br/>');
};

$('btnOpenInAuthor').onclick = async () => {
  if (!state.projectRoot || !state.activeFilePath) return;
  await window.publishingAPI.openInAuthor({ projectRoot: state.projectRoot, relativePath: state.activeFilePath });
};

$('btnOpenOutput').onclick = async () => {
  if (!state.projectRoot) return;
  await window.publishingAPI.openOutputFolder({ projectRoot: state.projectRoot });
};

$('btnExportEpub').onclick = async () => {
  if (!state.projectRoot || !state.project) {
    $('preflightResult').textContent = '⚠️ 먼저 도서 프로젝트 폴더를 열어 주세요.';
    return;
  }
  $('preflightResult').textContent = '⏳ 가변형 EPUB 3.3 생성 및 공식 EPUBCheck 검증 중...';
  try {
    const res = await window.publishingAPI.exportEpub({ projectRoot: state.projectRoot });
    const kb = (res.bytes / 1024).toFixed(1);
    const epubCheckLine = res.epubcheck?.available
      ? `• EPUBCheck(${res.epubcheck.source}): ${res.epubcheck.status} (오류 ${res.epubcheck.errors.length}건, 경고 ${res.epubcheck.warnings.length}건)`
      : `• EPUBCheck: 미설치(내부 정적 검증 통과)`;
    const lines = [
      res.ok ? '✅ EPUB 3.3 생성·검증 완료' : '⚠️ EPUB 3.3 생성 완료 (검증 오류 확인 필요)',
      `• 파일: ${res.outputPath}`,
      `• 크기: ${kb} KB`,
      `• 섹션 ${res.stats.sectionCount}개 / 이미지 ${res.stats.imageCount}개 / 표지 ${res.stats.hasCoverImage ? '포함' : '없음'}`,
      `• 내부 구조 검증: ${res.internalValidation.ok ? 'PASS (오류 0건)' : `FAIL (${res.internalValidation.errors.length}건)`}`,
      epubCheckLine,
      ...(res.epubcheck?.errors || []).slice(0, 5).map((e) => `• [EPUBCheck 오류] ${e.id}: ${e.message}`),
      ...(res.warnings || []).map((w) => `• [경고] ${w.message}`),
    ];
    $('preflightResult').innerHTML = lines.join('<br/>');
  } catch (err) {
    $('preflightResult').textContent = `❌ EPUB 생성 실패: ${err?.message || err}`;
  }
};

// 초기 문서보기 안내 렌더링
void refreshDocumentView();
