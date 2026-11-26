// ====================================================================
// 📊 [OMD-PUB-CORE-0003] packages/publishing-core/spreadModel.mjs
// 🎭 역할(Role) : Pure Core (단행본 좌측 이미지·우측 설명 펼침면 데이터 모델 및 2-Page 물리 분할 파서)
// 🎯 @KICK  : :::scene 문법을 파싱하여 화면에서는 2쪽 나란히, 출력(PDF·고정형 EPUB)에서는 독립된 2개의 물리 페이지(짝수: 이미지, 홀수: 설명)로 분할
// 🛡️ @GUARD : Rule 1(단일 주석 관리), Rule 2(코드값 대문자 통일), 외부 런타임(Node/Electron/DOM) 의존 0개
// 🚨 @PATCH : 2026-11-20 — [EPUB 태그 노출 방어] bodyMarkdown 추출 시 잔존 빈 문단 태그(<p></p>, <br>) 사전 소거
// 🚨 @PATCH : 2026-11-20 — [단계 4 고정형 EPUB·펼침면 신설] :::scene 파서, 2-Page 물리 페이지 생성기, 홀짝면 자동 정렬, 펼침면 XHTML 렌더러 구현
// 🔗 @CALLS : 없음 (순수 자바스크립트 Core 모듈)
// ====================================================================

/**
 * ========================================================================================
 * [상수그룹] SPREAD_ROLE - 펼침면 페이지 역할 코드
 * ========================================================================================
 */
export const SPREAD_ROLE = Object.freeze({
  LEFT: 'LEFT',   // 좌측면 (짝수 페이지, 이미지 우선)
  RIGHT: 'RIGHT', // 우측면 (홀수 페이지, 본문 설명 우선)
  SOLO: 'SOLO',   // 단독면 (속표지·판권지 등)
});

/**
 * ========================================================================================
 * [상수그룹] SPREAD_PAGE_TYPE - 펼침면 페이지 콘텐츠 유형 코드
 * ========================================================================================
 */
export const SPREAD_PAGE_TYPE = Object.freeze({
  IMAGE: 'IMAGE',
  TEXT: 'TEXT',
  BLANK: 'BLANK',
});

/**
 * ========================================================================================
 * [상수그룹] IMAGE_FIT - 이미지 맞춤 방식
 * ========================================================================================
 */
export const IMAGE_FIT = Object.freeze({
  CONTAIN: 'CONTAIN',
  COVER: 'COVER',
});

/**
 * ========================================================================================
 * [함수명] parseSpreadScenes - 마크다운 원문에서 :::scene 블록들을 추출하고 이미지와 본문으로 파싱합니다.
 *
 * @param {string} markdown - 입력 마크다운 원문
 * @returns {Array<{ id: string, imageSrc: string, imageAlt: string, imageFit: string, bodyMarkdown: string, raw: string, sceneIndex: number }>}
 * ==========================================================================================
 */
export function parseSpreadScenes(markdown) {
  const raw = String(markdown || '').replace(/\r\n/g, '\n');
  const lines = raw.split('\n');
  const scenes = [];

  let inScene = false;
  let currentBlock = [];
  let sceneIndex = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (/^:::\s*scene(?:\s+.*)?$/i.test(trimmed)) {
      inScene = true;
      currentBlock = [];
      continue;
    }

    if (inScene && /^:::\s*$/.test(trimmed)) {
      inScene = false;
      const blockText = currentBlock.join('\n');
      const parsed = parseSingleSceneBlock(blockText, sceneIndex++);
      if (parsed) scenes.push(parsed);
      currentBlock = [];
      continue;
    }

    if (inScene) {
      currentBlock.push(line);
    }
  }

  // 파일 전체가 :::scene 없이 일반 마크다운인 경우 단일 장면으로 간주
  if (scenes.length === 0 && raw.trim()) {
    const fallback = parseSingleSceneBlock(raw, 0);
    if (fallback) scenes.push(fallback);
  }

  return scenes;
}

/**
 * ========================================================================================
 * [함수명] parseSingleSceneBlock - 단일 장면 텍스트에서 이미지와 설명 본문을 분리합니다.
 * ========================================================================================
 */
function parseSingleSceneBlock(blockText, sceneIndex) {
  const lines = blockText.split('\n');
  let imageSrc = '';
  let imageAlt = '';
  let imageFit = IMAGE_FIT.CONTAIN;
  const bodyLines = [];

  const imgRegex = /!\[(.*?)\]\((.*?)\)/;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!imageSrc && imgRegex.test(trimmed)) {
      const match = trimmed.match(imgRegex);
      if (match) {
        imageAlt = match[1] || '';
        imageSrc = match[2] || '';
        if (/cover/i.test(trimmed)) {
          imageFit = IMAGE_FIT.COVER;
        }
        continue;
      }
    }
    bodyLines.push(line);
  }

  const bodyMarkdown = bodyLines
    .join('\n')
    .replace(/<p\b[^>]*>(?:\s|&nbsp;|<br\s*\/?>)*<\/p>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '  \n')
    .trim();

  return {
    id: `scene-${sceneIndex + 1}`,
    sceneIndex,
    imageSrc,
    imageAlt,
    imageFit,
    bodyMarkdown,
    raw: blockText,
  };
}

/**
 * ========================================================================================
 * [함수명] buildSpreadPages - 파싱된 장면들로부터 2개의 독립된 물리 페이지(짝수: 좌측 이미지, 홀수: 우측 본문)를 생성합니다.
 *
 * @param {Array<object>} scenes - parseSpreadScenes 결과 배열
 * @param {object} [options]
 * @param {number} [options.startPageNumber=2] - 첫 장면 시작 물리 페이지 번호 (기본 2쪽 = 왼쪽)
 * @param {boolean} [options.ensureLeftStart=true] - 첫 이미지가 반드시 왼쪽(짝수 쪽)에 오도록 빈 페이지 보정 여부
 * @returns {Array<{ pageNumber: number, role: string, type: string, sceneId: string, sceneIndex: number, imageSrc?: string, imageAlt?: string, imageFit?: string, bodyMarkdown?: string }>}
 * ==========================================================================================
 */
export function buildSpreadPages(scenes, options = {}) {
  const { startPageNumber = 2, ensureLeftStart = true } = options;
  const pages = [];
  let currentPage = Number.isInteger(startPageNumber) && startPageNumber >= 1 ? startPageNumber : 2;

  // 일반 단행본에서 왼쪽은 짝수 페이지, 오른쪽은 홀수 페이지
  // 첫 이미지가 왼쪽(짝수)에 와야 하는데 홀수로 시작하면 정렬용 빈 페이지 1쪽 삽입
  if (ensureLeftStart && currentPage % 2 !== 0) {
    pages.push({
      pageNumber: currentPage++,
      role: SPREAD_ROLE.RIGHT,
      type: SPREAD_PAGE_TYPE.BLANK,
      sceneId: 'blank-alignment',
      sceneIndex: -1,
    });
  }

  for (const scene of scenes) {
    // 1. 좌측 페이지 (짝수: 이미지)
    pages.push({
      pageNumber: currentPage++,
      role: SPREAD_ROLE.LEFT,
      type: scene.imageSrc ? SPREAD_PAGE_TYPE.IMAGE : SPREAD_PAGE_TYPE.BLANK,
      sceneId: scene.id,
      sceneIndex: scene.sceneIndex,
      imageSrc: scene.imageSrc,
      imageAlt: scene.imageAlt,
      imageFit: scene.imageFit || IMAGE_FIT.CONTAIN,
    });

    // 2. 우측 페이지 (홀수: 설명문)
    pages.push({
      pageNumber: currentPage++,
      role: SPREAD_ROLE.RIGHT,
      type: scene.bodyMarkdown ? SPREAD_PAGE_TYPE.TEXT : SPREAD_PAGE_TYPE.BLANK,
      sceneId: scene.id,
      sceneIndex: scene.sceneIndex,
      bodyMarkdown: scene.bodyMarkdown,
    });
  }

  return pages;
}

/**
 * ========================================================================================
 * [함수명] escapeHtml - HTML 특수문자를 안전하게 이스케이프합니다.
 * ========================================================================================
 */
function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * ========================================================================================
 * [함수명] renderSpreadPageXhtml - 단일 물리 페이지를 고정 규격 XHTML 문자열로 렌더링합니다.
 *
 * @param {object} params
 * @param {object} params.page - buildSpreadPages에서 생성된 단일 페이지 객체
 * @param {number} [params.widthMm=152] - 한 페이지 너비 (mm)
 * @param {number} [params.heightMm=225] - 한 페이지 높이 (mm)
 * @param {object} [params.typography] - 폰트, 글자 크기, 줄간격 설정
 * @param {string} [params.renderedBodyHtml=''] - 마크다운 변환된 본문 HTML
 * @returns {string} 완성된 XHTML 마크업
 * ==========================================================================================
 */
export function renderSpreadPageXhtml({
  page,
  widthMm = 152,
  heightMm = 225,
  typography = { fontSizePt: 10.5, lineHeight: 1.75, fontFamily: 'serif' },
  renderedBodyHtml = '',
}) {
  const isLeft = page.role === SPREAD_ROLE.LEFT;
  const isImage = page.type === SPREAD_PAGE_TYPE.IMAGE;
  const isBlank = page.type === SPREAD_PAGE_TYPE.BLANK;

  // 인쇄 대칭 여백: 안쪽(제본 쪽)은 좌측면 기준 오른쪽, 우측면 기준 왼쪽
  const innerMarginMm = 22;
  const outerMarginMm = 18;
  const topMarginMm = 20;
  const bottomMarginMm = 22;

  const marginLeftMm = isLeft ? outerMarginMm : innerMarginMm;
  const marginRightMm = isLeft ? innerMarginMm : outerMarginMm;

  let contentHtml = '';

  if (isBlank) {
    contentHtml = '<div class="blank-page-notice"></div>';
  } else if (isImage) {
    const fitClass = page.imageFit === IMAGE_FIT.COVER ? 'object-cover' : 'object-contain';
    contentHtml = `
      <div class="spread-image-wrapper">
        <img src="${escapeHtml(page.imageSrc)}" alt="${escapeHtml(page.imageAlt || '')}" class="spread-image ${fitClass}" />
        ${page.imageAlt ? `<div class="spread-caption">${escapeHtml(page.imageAlt)}</div>` : ''}
      </div>
    `;
  } else {
    contentHtml = `
      <div class="spread-text-wrapper">
        ${renderedBodyHtml || `<p>${escapeHtml(page.bodyMarkdown || '')}</p>`}
      </div>
    `;
  }

  return `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="ko" lang="ko">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=${widthMm * 3.7795}, height=${heightMm * 3.7795}" />
  <title>Page ${page.pageNumber}</title>
  <style type="text/css">
    @page {
      size: ${widthMm}mm ${heightMm}mm;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    html, body {
      width: ${widthMm}mm;
      height: ${heightMm}mm;
      overflow: hidden;
      background-color: #ffffff;
      color: #1a1a1a;
      font-family: ${typography.fontFamily === 'serif' ? 'Nanum Myeongjo, Batang, serif' : 'Pretendard, Inter, sans-serif'};
      font-size: ${typography.fontSizePt}pt;
      line-height: ${typography.lineHeight};
    }
    .page-container {
      width: 100%;
      height: 100%;
      position: relative;
      padding: ${topMarginMm}mm ${marginRightMm}mm ${bottomMarginMm}mm ${marginLeftMm}mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .spread-image-wrapper {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    .spread-image {
      max-width: 100%;
      max-height: 100%;
    }
    .spread-image.object-contain {
      object-fit: contain;
    }
    .spread-image.object-cover {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .spread-caption {
      font-size: 8.5pt;
      color: #64748b;
      margin-top: 4mm;
      text-align: center;
    }
    .spread-text-wrapper {
      width: 100%;
      height: 100%;
      overflow: hidden;
      text-align: justify;
    }
    .spread-text-wrapper h1, .spread-text-wrapper h2, .spread-text-wrapper h3 {
      font-weight: bold;
      margin-bottom: 4mm;
      color: #0f172a;
    }
    .spread-text-wrapper p {
      margin-bottom: 3mm;
      text-indent: 1em;
    }
    .page-footer {
      position: absolute;
      bottom: 8mm;
      ${isLeft ? 'left: 18mm;' : 'right: 18mm;'}
      font-size: 8.5pt;
      font-family: monospace;
      color: #94a3b8;
    }
  </style>
</head>
<body class="spread-page spread-${page.role.toLowerCase()}">
  <div class="page-container">
    ${contentHtml}
    <div class="page-footer">${page.pageNumber}</div>
  </div>
</body>
</html>`;
}
