// ====================================================================
// 📊 [OMD-PUB-CORE-0001] packages/publishing-core/bookProject.mjs
// 🎯 @KICK  : Onrivi Publishing 순수 도서 프로젝트(book.json) 스키마 검증, 상대경로 논리 검증, AUTO/MANUAL 수동 생성물 전이, 동시성 해시 비교 및 사전 검사(Pre-flight)
// 🛡️ @GUARD : Rule 1(단일 주석 관리), Rule 2(코드값 대문자 통일), 외부 런타임(Node/Electron/DOM) 의존 0개, 루트 탈출(..) 원천 차단
// 🚨 @PATCH : 2026-11-20 — [목차(TOC) 구성 타입 추가]: BOOK_ITEM_TYPE에 TOC 추가 및 자동 목차 생성 모델 연동
// 🚨 @PATCH : 2026-11-20 — [도서 구성 이름 변경] 특정 구성 항목의 표시 제목을 변경하는 renameBookItem 순수 함수 추가
// 🚨 @PATCH : 2026-11-20 — [단계 4 출판 검증 강화] 종이책 인쇄 및 전자책 출판 적합성 사전검사(본문 장 존재, ISBN 규격, 출판사 등) 검사항목 확장
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 단계 2 UI 확장] 도서 항목 추가·삭제·순서 이동·포함 토글·표지 이미지 지정·EPUB 테마 프리셋 순수 함수 추가
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 단계 1 신설] 순수 Core 도서 모델, 수동 생성물(custom/<id>.md) 보존 규칙 및 충돌 판정 순수 로직 구현
// 🔗 @CALLS : 없음 (순수 자바스크립트 모듈)
// ====================================================================

export const BOOK_ITEM_TYPE = Object.freeze({
  COVER: 'COVER',
  TITLE_PAGE: 'TITLE_PAGE',
  COPYRIGHT: 'COPYRIGHT',
  TOC: 'TOC',
  PREFACE: 'PREFACE',
  PART: 'PART',
  CHAPTER: 'CHAPTER',
  DIVIDER: 'DIVIDER',
  APPENDIX: 'APPENDIX',
  AUTHOR_BIO: 'AUTHOR_BIO',
});

export const BOOK_ITEM_SOURCE = Object.freeze({
  AUTO: 'AUTO',
  MANUAL: 'MANUAL',
});

export const VALID_BOOK_ITEM_TYPES = new Set(Object.values(BOOK_ITEM_TYPE));
export const VALID_BOOK_ITEM_SOURCES = new Set(Object.values(BOOK_ITEM_SOURCE));

export const EPUB_THEME_PRESET = Object.freeze({
  EDITORIAL_SERIF: 'EDITORIAL_SERIF',
  MODERN_SANS: 'MODERN_SANS',
  TECHNICAL_CLEAN: 'TECHNICAL_CLEAN',
});
export const VALID_EPUB_THEMES = new Set(Object.values(EPUB_THEME_PRESET));

/**
 * ========================================================================================
 * [함수명] normalizeRelativePath - 프로젝트 루트 기준 상대경로를 POSIX 형태로 정규화하고 루트 탈출(..)을 차단합니다.
 *
 * @param {string} rawPath - 입력 상대경로
 * @returns {string} 정규화된 안전한 상대경로 (빈 문자열이면 '')
 * @throws {Error} 절대경로이거나 상위 디렉터리 탈출(..)이 포함된 경우
 * ==========================================================================================
 */
export function normalizeRelativePath(rawPath) {
  const text = String(rawPath || '').trim();
  if (!text) return '';
  if (/^[a-zA-Z]:[\\/]/.test(text) || text.startsWith('/') || text.startsWith('\\')) {
    throw new Error(`프로젝트 내부 상대경로만 허용됩니다: ${text}`);
  }
  const parts = text.replace(/\\/g, '/').split('/').filter((seg) => seg && seg !== '.');
  const resolved = [];
  for (const part of parts) {
    if (part === '..') {
      throw new Error(`프로젝트 루트를 벗어나는 경로(..)는 허용되지 않습니다: ${text}`);
    }
    resolved.push(part);
  }
  return resolved.join('/');
}

/**
 * ========================================================================================
 * [함수명] assertExpectedSha256 - 기대 해시와 현재 디스크 해시를 비교해 동시 수정 충돌 여부를 판정합니다.
 *
 * @param {string} expectedSha256 - 편집기 열기/마지막 저장 시점의 SHA-256 해시
 * @param {string} currentSha256 - 저장 직전 디스크의 현재 SHA-256 해시
 * @returns {{ ok: boolean, status: 'OK' | 'CONFLICT' }} 충돌 판정 결과
 * ==========================================================================================
 */
export function assertExpectedSha256(expectedSha256, currentSha256) {
  const exp = String(expectedSha256 || '').trim().toLowerCase();
  const cur = String(currentSha256 || '').trim().toLowerCase();
  if (!exp || !cur) return { ok: true, status: 'OK' };
  if (exp !== cur) return { ok: false, status: 'CONFLICT' };
  return { ok: true, status: 'OK' };
}

/**
 * ========================================================================================
 * [함수명] createDefaultBookProject - 새 온리비 퍼블리싱 도서 프로젝트(book.json v1) 초안을 생성합니다.
 *
 * @param {{ projectId: string, title?: string, author?: string, language?: string, publisher?: string }} options - 초기 메타데이터
 * @returns {object} 표준 book.json v1 객체
 * ==========================================================================================
 */
export function createDefaultBookProject({
  projectId,
  title = '제목 없는 도서',
  author = '',
  language = 'ko',
  publisher = '',
}) {
  const id = String(projectId || '').trim() || `book_${Date.now()}`;
  return {
    schemaVersion: 1,
    projectId: id,
    configVersion: 1,
    metadata: {
      title: String(title || '제목 없는 도서').trim(),
      subtitle: '',
      authors: author ? [String(author).trim()] : [],
      language: String(language || 'ko').trim(),
      identifier: `urn:uuid:${id}`,
      isbn: '',
      isbnAddCode: '',
      publisher: String(publisher || '').trim(),
      publishedDate: '',
      editionPrint: '초판 1쇄',
      printedDate: '',
      copyrightNotice: '',
      publisherPerson: '',
      printerBinder: '',
      registrationNo: '',
      publisherAddress: '',
      publisherPhone: '',
      publisherFax: '',
      price: '',
      rightsNote: '',
    },
    items: [
      { id: 'item-cover', type: BOOK_ITEM_TYPE.COVER, title: '표지', source: BOOK_ITEM_SOURCE.AUTO, imagePath: '', customPath: '', included: true },
      { id: 'item-title', type: BOOK_ITEM_TYPE.TITLE_PAGE, title: '속표지', source: BOOK_ITEM_SOURCE.AUTO, customPath: '', included: true },
      { id: 'item-copyright', type: BOOK_ITEM_TYPE.COPYRIGHT, title: '판권지', source: BOOK_ITEM_SOURCE.AUTO, customPath: '', included: true },
      { id: 'item-ch1', type: BOOK_ITEM_TYPE.CHAPTER, title: '1장', source: BOOK_ITEM_SOURCE.MANUAL, path: 'manuscripts/01-chapter.md', included: true },
    ],
    profiles: {
      epubReflow: { profileId: 'default-book', embedFonts: false },
      printPdf: { paperSize: 'shinkuk', oddChapterStart: true },
    },
  };
}

/**
 * ========================================================================================
 * [함수명] validateBookProject - 원시 book.json 객체를 검증하고 정규화된 v1 프로젝트 객체를 반환합니다.
 *
 * @param {unknown} raw - 파싱된 JSON 객체
 * @returns {object} 검증 완료된 book.json 객체
 * @throws {Error} 스키마 버전 불일치, 필수 필드 누락, 잘못된 코드값 또는 안전하지 않은 경로 발견 시
 * ==========================================================================================
 */
export function validateBookProject(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('book.json은 유효한 JSON 객체여야 합니다.');
  }
  const version = raw.schemaVersion;
  if (version !== 1) {
    throw new Error(`지원하지 않는 book.json 스키마 버전입니다: ${String(version)}`);
  }
  const projectId = String(raw.projectId || '').trim();
  if (!projectId) {
    throw new Error('book.json에 projectId가 필요합니다.');
  }
  const configVersion = Number.isInteger(raw.configVersion) && raw.configVersion >= 1 ? raw.configVersion : 1;
  const meta = raw.metadata && typeof raw.metadata === 'object' ? raw.metadata : {};
  const title = String(meta.title || '').trim();
  if (!title) {
    throw new Error('도서 제목(metadata.title)이 비어 있습니다.');
  }
  const rawItems = Array.isArray(raw.items) ? raw.items : [];
  const seenIds = new Set();
  const items = rawItems.map((item, idx) => {
    if (!item || typeof item !== 'object') {
      throw new Error(`items[${idx}] 항목이 객체가 아닙니다.`);
    }
    const id = String(item.id || '').trim();
    if (!id) throw new Error(`items[${idx}]에 고유 id가 필요합니다.`);
    if (seenIds.has(id)) throw new Error(`중복된 구성 항목 id가 있습니다: ${id}`);
    seenIds.add(id);

    const type = String(item.type || '').trim().toUpperCase();
    if (!VALID_BOOK_ITEM_TYPES.has(type)) {
      throw new Error(`지원하지 않는 도서 구성 항목 유형입니다: ${type}`);
    }
    const source = item.source ? String(item.source).trim().toUpperCase() : BOOK_ITEM_SOURCE.MANUAL;
    if (!VALID_BOOK_ITEM_SOURCES.has(source)) {
      throw new Error(`지원하지 않는 생성 소스 코드입니다: ${source}`);
    }
    return {
      id,
      type,
      title: String(item.title || '').trim(),
      source,
      path: normalizeRelativePath(item.path || ''),
      customPath: normalizeRelativePath(item.customPath || ''),
      imagePath: normalizeRelativePath(item.imagePath || ''),
      included: item.included !== false,
    };
  });

  const rawProfiles = raw.profiles && typeof raw.profiles === 'object' ? raw.profiles : {};
  const rawTheme = String(rawProfiles.epubTheme || EPUB_THEME_PRESET.EDITORIAL_SERIF).toUpperCase();
  const epubTheme = VALID_EPUB_THEMES.has(rawTheme) ? rawTheme : EPUB_THEME_PRESET.EDITORIAL_SERIF;

  return {
    schemaVersion: 1,
    projectId,
    configVersion,
    metadata: {
      title,
      subtitle: String(meta.subtitle || '').trim(),
      authors: Array.isArray(meta.authors) ? meta.authors.map((a) => String(a || '').trim()).filter(Boolean) : [],
      language: String(meta.language || 'ko').trim() || 'ko',
      identifier: String(meta.identifier || `urn:uuid:${projectId}`).trim(),
      isbn: String(meta.isbn || '').trim(),
      isbnAddCode: String(meta.isbnAddCode || '').trim(),
      publisher: String(meta.publisher || '').trim(),
      publishedDate: String(meta.publishedDate || '').trim(),
      editionPrint: String(meta.editionPrint ?? '초판 1쇄').trim(),
      printedDate: String(meta.printedDate || '').trim(),
      copyrightNotice: String(meta.copyrightNotice || '').trim(),
      publisherPerson: String(meta.publisherPerson || '').trim(),
      printerBinder: String(meta.printerBinder || '').trim(),
      registrationNo: String(meta.registrationNo || '').trim(),
      publisherAddress: String(meta.publisherAddress || '').trim(),
      publisherPhone: String(meta.publisherPhone || '').trim(),
      publisherFax: String(meta.publisherFax || '').trim(),
      price: String(meta.price || '').trim(),
      rightsNote: String(meta.rightsNote || '').trim(),
    },
    items,
    profiles: { ...rawProfiles, epubTheme },
  };
}

/**
 * ========================================================================================
 * [함수명] promoteItemToManual - AUTO 생성 항목(속표지·판권지 등)을 수동 편집(MANUAL, custom/<id>.md)으로 전환합니다.
 * (이후 메타데이터가 변경되어도 수동 편집 내용이 절대 자동 덮어쓰이지 않도록 보존합니다.)
 *
 * @param {object} project - 현재 book.json 프로젝트 객체
 * @param {string} itemId - 전환할 항목 ID
 * @returns {{ project: object, customPath: string }} 갱신된 프로젝트와 수동 저장 상대경로
 * ==========================================================================================
 */
export function promoteItemToManual(project, itemId) {
  const safeId = String(itemId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeId) throw new Error('유효한 항목 ID가 필요합니다.');
  const customPath = normalizeRelativePath(`custom/${safeId}.md`);
  let found = false;
  const items = project.items.map((item) => {
    if (item.id !== itemId) return item;
    found = true;
    return { ...item, source: BOOK_ITEM_SOURCE.MANUAL, customPath: item.customPath || customPath };
  });
  if (!found) throw new Error(`구성 항목을 찾을 수 없습니다: ${itemId}`);
  const target = items.find((i) => i.id === itemId);
  return {
    project: { ...project, configVersion: (project.configVersion || 1) + 1, items },
    customPath: target.customPath,
  };
}

/**
 * ========================================================================================
 * [함수명] revertItemToAuto - MANUAL 항목을 AUTO(자동 생성)로 되돌립니다.
 * (실제 백업 파일 생성은 저장 어댑터가 수행하며, 여기서는 순수 상태 전이만 반환합니다.)
 *
 * @param {object} project - 현재 book.json 프로젝트 객체
 * @param {string} itemId - 복귀할 항목 ID
 * @returns {{ project: object, previousCustomPath: string }} 갱신된 프로젝트와 기존 수동 파일 경로
 * ==========================================================================================
 */
export function revertItemToAuto(project, itemId) {
  let previousCustomPath = '';
  let found = false;
  const items = project.items.map((item) => {
    if (item.id !== itemId) return item;
    found = true;
    previousCustomPath = item.customPath || '';
    return { ...item, source: BOOK_ITEM_SOURCE.AUTO, customPath: '' };
  });
  if (!found) throw new Error(`구성 항목을 찾을 수 없습니다: ${itemId}`);
  return {
    project: { ...project, configVersion: (project.configVersion || 1) + 1, items },
    previousCustomPath,
  };
}

/**
 * ========================================================================================
 * [함수명] preflightCheckBookProject - 도서 프로젝트의 필수 메타데이터·연결 파일 누락을 사전 검사합니다.
 *
 * @param {object} project - 검증된 book.json 객체
 * @param {(relativePath: string) => boolean} fileExists - 프로젝트 기준 파일 존재 확인 콜백
 * @returns {{ ok: boolean, errors: Array<{ code: string, itemId?: string, message: string }>, warnings: Array<{ code: string, itemId?: string, message: string }> }} 검사 결과
 * ==========================================================================================
 */
export function preflightCheckBookProject(project, fileExists) {
  const errors = [];
  const warnings = [];

  if (!project.metadata.title) {
    errors.push({ code: 'MISSING_TITLE', message: '도서 제목이 비어 있습니다.' });
  }
  if (!project.metadata.authors || project.metadata.authors.length === 0) {
    warnings.push({ code: 'MISSING_AUTHOR', message: '저자명이 입력되지 않았습니다.' });
  }
  if (!project.metadata.language) {
    errors.push({ code: 'MISSING_LANGUAGE', message: '도서 언어 코드(예: ko)가 비어 있습니다.' });
  }
  if (!project.metadata.publisher) {
    warnings.push({ code: 'MISSING_PUBLISHER', message: '출판사명이 비어 있습니다. 판권지에 출판사명이 누락될 수 있습니다.' });
  }
  if (project.metadata.isbn) {
    const cleanIsbn = String(project.metadata.isbn).replace(/[-\s]/g, '');
    if (!/^(?:\d{10}|\d{13})$/.test(cleanIsbn)) {
      warnings.push({ code: 'INVALID_ISBN', message: 'ISBN 형식이 올바르지 않습니다. (10자리 또는 13자리 숫자여야 합니다.)' });
    }
  }

  const included = project.items.filter((i) => i.included);
  if (included.length === 0) {
    errors.push({ code: 'EMPTY_BOOK', message: '출판에 포함된 구성 항목이 하나도 없습니다.' });
  }

  const hasBodyContent = included.some(
    (i) => i.type === BOOK_ITEM_TYPE.CHAPTER || i.type === BOOK_ITEM_TYPE.PART || i.type === BOOK_ITEM_TYPE.PREFACE || i.type === BOOK_ITEM_TYPE.APPENDIX
  );
  if (included.length > 0 && !hasBodyContent) {
    errors.push({ code: 'MISSING_CHAPTER', message: '출판에 포함된 본문(장·부·서문·부록) 항목이 없습니다.' });
  }

  for (const item of included) {
    if (item.type === BOOK_ITEM_TYPE.COVER) {
      if (!item.imagePath) {
        warnings.push({ code: 'MISSING_COVER_IMAGE', itemId: item.id, message: '표지 이미지가 지정되지 않았습니다.' });
      } else if (!fileExists(item.imagePath)) {
        errors.push({ code: 'COVER_FILE_NOT_FOUND', itemId: item.id, message: `표지 이미지를 찾을 수 없습니다: ${item.imagePath}` });
      }
      continue;
    }
    const targetPath = item.source === BOOK_ITEM_SOURCE.MANUAL ? (item.customPath || item.path) : item.path;
    if (item.source === BOOK_ITEM_SOURCE.MANUAL && !targetPath) {
      errors.push({ code: 'MISSING_ITEM_PATH', itemId: item.id, message: `항목(${item.title || item.id})에 연결된 원고 파일 경로가 없습니다.` });
    } else if (targetPath && !fileExists(targetPath)) {
      errors.push({ code: 'MANUSCRIPT_NOT_FOUND', itemId: item.id, message: `원고 파일을 찾을 수 없습니다: ${targetPath}` });
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * ========================================================================================
 * [함수명] moveBookItem - 도서 구성 항목의 순서를 위(UP) 또는 아래(DOWN)로 한 칸 이동합니다.
 *
 * @param {object} project - 현재 book.json 객체
 * @param {string} itemId - 이동할 항목 ID
 * @param {'UP'|'DOWN'} direction - 이동 방향
 * @returns {object} 갱신된 프로젝트 객체
 * ==========================================================================================
 */
export function moveBookItem(project, itemId, direction) {
  const dir = String(direction || '').toUpperCase();
  const idx = project.items.findIndex((i) => i.id === itemId);
  if (idx === -1) throw new Error(`구성 항목을 찾을 수 없습니다: ${itemId}`);
  const nextIdx = dir === 'UP' ? idx - 1 : dir === 'DOWN' ? idx + 1 : idx;
  if (nextIdx < 0 || nextIdx >= project.items.length || nextIdx === idx) return project;
  const items = [...project.items];
  const [moved] = items.splice(idx, 1);
  items.splice(nextIdx, 0, moved);
  return { ...project, configVersion: (project.configVersion || 1) + 1, items };
}

/**
 * ========================================================================================
 * [함수명] addBookItem - 도서 프로젝트에 새 구성 항목(장·서문·부록 등)을 추가합니다.
 *
 * @param {object} project - 현재 book.json 객체
 * @param {{ id?: string, type?: string, source?: string, title: string, path?: string }} itemSpec - 추가할 항목 사양
 * @returns {{ project: object, item: object }} 갱신된 프로젝트와 추가된 항목
 * ==========================================================================================
 */
export function addBookItem(project, itemSpec) {
  const type = String(itemSpec.type || BOOK_ITEM_TYPE.CHAPTER).toUpperCase();
  if (!VALID_BOOK_ITEM_TYPES.has(type)) throw new Error(`지원하지 않는 항목 유형입니다: ${type}`);
  const source = String(itemSpec.source || BOOK_ITEM_SOURCE.MANUAL).toUpperCase();
  if (!VALID_BOOK_ITEM_SOURCES.has(source)) throw new Error(`지원하지 않는 항목 소스입니다: ${source}`);
  const id = String(itemSpec.id || `item-${Date.now()}`).trim();
  const newItem = {
    id,
    type,
    source,
    title: String(itemSpec.title || '새 장').trim(),
    path: itemSpec.path ? normalizeRelativePath(itemSpec.path) : '',
    customPath: '',
    imagePath: '',
    included: true,
  };
  // 판권지(COPYRIGHT)가 맨 뒤에 있으면 그 앞에 삽입
  const items = [...project.items];
  const lastIsCopyright = items.length > 0 && items[items.length - 1].type === BOOK_ITEM_TYPE.COPYRIGHT;
  if (lastIsCopyright && type !== BOOK_ITEM_TYPE.COPYRIGHT) {
    items.splice(items.length - 1, 0, newItem);
  } else {
    items.push(newItem);
  }
  return {
    project: { ...project, configVersion: (project.configVersion || 1) + 1, items },
    item: newItem,
  };
}

/**
 * ========================================================================================
 * [함수명] removeBookItem - 도서 구성에서 지정한 항목을 제거합니다. (원본 마크다운 파일은 삭제하지 않음)
 *
 * @param {object} project - 현재 book.json 객체
 * @param {string} itemId - 제거할 항목 ID
 * @returns {object} 갱신된 프로젝트 객체
 * ==========================================================================================
 */
export function removeBookItem(project, itemId) {
  const items = project.items.filter((i) => i.id !== itemId);
  if (items.length === project.items.length) throw new Error(`구성 항목을 찾을 수 없습니다: ${itemId}`);
  return { ...project, configVersion: (project.configVersion || 1) + 1, items };
}

/**
 * ========================================================================================
 * [함수명] toggleBookItemIncluded - 도서 구성 항목의 출판 포함(included) 여부를 토글합니다.
 *
 * @param {object} project - 현재 book.json 객체
 * @param {string} itemId - 대상 항목 ID
 * @returns {object} 갱신된 프로젝트 객체
 * ==========================================================================================
 */
export function toggleBookItemIncluded(project, itemId) {
  let found = false;
  const items = project.items.map((i) => {
    if (i.id !== itemId) return i;
    found = true;
    return { ...i, included: !i.included };
  });
  if (!found) throw new Error(`구성 항목을 찾을 수 없습니다: ${itemId}`);
  return { ...project, configVersion: (project.configVersion || 1) + 1, items };
}

/**
 * ========================================================================================
 * [함수명] setBookCoverImage - 도서의 COVER 항목에 표지 이미지 상대경로를 설정합니다. (COVER 항목이 없으면 최상단에 생성)
 *
 * @param {object} project - 현재 book.json 객체
 * @param {string} imageRelPath - 프로젝트 기준 표지 이미지 상대경로
 * @returns {object} 갱신된 프로젝트 객체
 * ==========================================================================================
 */
export function setBookCoverImage(project, imageRelPath) {
  const cleanRel = normalizeRelativePath(imageRelPath);
  const hasCover = project.items.some((i) => i.type === BOOK_ITEM_TYPE.COVER);
  const items = hasCover
    ? project.items.map((i) => (i.type === BOOK_ITEM_TYPE.COVER ? { ...i, imagePath: cleanRel, included: true } : i))
    : [
        {
          id: 'item-cover',
          type: BOOK_ITEM_TYPE.COVER,
          source: BOOK_ITEM_SOURCE.AUTO,
          title: '표지',
          path: '',
          customPath: '',
          imagePath: cleanRel,
          included: true,
        },
        ...project.items,
      ];
  return { ...project, configVersion: (project.configVersion || 1) + 1, items };
}

/**
 * ========================================================================================
 * [함수명] renameBookItem - 특정 도서 구성 항목의 표시 이름(title)을 변경합니다.
 *
 * @param {object} project - 현재 book.json 객체
 * @param {string} itemId - 대상 항목 ID
 * @param {string} newTitle - 변경할 새 제목
 * @returns {object} 갱신된 프로젝트 객체
 * ==========================================================================================
 */
export function renameBookItem(project, itemId, newTitle) {
  const safeTitle = String(newTitle || '').trim();
  if (!safeTitle) throw new Error('항목 이름은 비어 있을 수 없습니다.');
  let found = false;
  const items = project.items.map((i) => {
    if (i.id !== itemId) return i;
    found = true;
    return { ...i, title: safeTitle };
  });
  if (!found) throw new Error(`구성 항목을 찾을 수 없습니다: ${itemId}`);
  return { ...project, configVersion: (project.configVersion || 1) + 1, items };
}
