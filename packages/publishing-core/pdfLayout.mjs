// ====================================================================
// 📊 [OMD-PUB-CORE-0003] packages/publishing-core/pdfLayout.mjs
// 🎭 역할(Role) : Pure Core (종이책 인쇄용 내지·표지 PDF 레이아웃 모델·치수 규격·책등 두께·CSS 생성기)
// 🎯 @KICK  : 신국판/A5/B5/46판 규격 치수, 용지 평량별 책등(Spine) 산출, @page 대칭 여백, 홀짝 페이지, 머리말·쪽번호 인쇄 HTML/CSS 생성
// 🚨 @PATCH : 2026-11-21 — [출판 서식 일치] 인쇄 안전 규칙의 목록 여백 강제값을 제거하여 편집기 서식 프로필의 목록 간격을 PDF에도 유지
// 🛡️ @GUARD : Rule 1(단일 주석 관리), Rule 2(대문자 코드값), 외부 런타임 의존 0개(Node/Electron/브라우저 독립 순수 함수)
// 🚨 @PATCH : 2026-11-20 — [인쇄 본문 강제 양쪽정렬·keep-all 거대 공백 결함 제거]: html/body의 강제 text-align: justify 및 word-break: keep-all을 제거해 한글 단어 사이 거대 공백(강물 현상)을 원천 차단하고 어서 서식 정렬을 그대로 따르도록 수정
// 🚨 @PATCH : 2026-11-20 — [온리비 어서 공용 서식(profileCss/fontUrl) PDF 내지 1:1 반영]: 본문 섹션을 .custom-preview-container.onrivi-content-root로 래핑하고 generateExportCss 결과와 웹폰트를 주입하여 어서 서식이 PDF에 그대로 적용되도록 개선
// 🚨 @PATCH : 2026-11-20 — [자동 목차(TOC) 조판 신설]: Paged.js target-counter 기반 쪽수 자동 연동 및 점선 리더 인쇄용 목차 컴파일 지원
// 🚨 @PATCH : 2026-11-20 — [수동 페이지 나누기 CSS 명시]: .epub-page-break, .page-break, .onrivi-page-break, hr.page-break 인쇄 강제 분할(break-before: page) 보장
// 🚨 @PATCH : 2026-11-20 — [단계 3 종이책 PDF 신설] 판형 규격·용지 두께·책등 산출·인쇄 내지/전체 표지 HTML 컴파일러 구현
// ====================================================================

/**
 * ========================================================================================
 * 출판 판형(Paper Size) 표준 규격 정의 (단위: mm)
 * ========================================================================================
 */
export const PAPER_PRESETS = {
  SHINKUK: {
    id: 'SHINKUK',
    name: '신국판 (152 × 225 mm)',
    widthMm: 152,
    heightMm: 225,
    description: '가장 대표적인 단행본·소설·인문서 표준 판형',
    defaultMargins: { inner: 22, outer: 18, top: 20, bottom: 22 },
  },
  A5: {
    id: 'A5',
    name: '국판 / A5 (148 × 210 mm)',
    widthMm: 148,
    heightMm: 210,
    description: '학술서·실용서·시집·수필집 표준 판형',
    defaultMargins: { inner: 20, outer: 16, top: 18, bottom: 20 },
  },
  B5: {
    id: 'B5',
    name: '46배판 / B5 (182 × 257 mm)',
    widthMm: 182,
    heightMm: 257,
    description: '교재·기술서·워크북·매거진 판형',
    defaultMargins: { inner: 24, outer: 20, top: 22, bottom: 24 },
  },
  CROWN_OCTAVO: {
    id: 'CROWN_OCTAVO',
    name: '46판 (128 × 188 mm)',
    widthMm: 128,
    heightMm: 188,
    description: '문고판·포켓북·대중소설 판형',
    defaultMargins: { inner: 18, outer: 14, top: 16, bottom: 18 },
  },
  A4: {
    id: 'A4',
    name: 'A4 (210 × 297 mm)',
    widthMm: 210,
    heightMm: 297,
    description: '대형 보고서·도록·논문집 판형',
    defaultMargins: { inner: 25, outer: 20, top: 25, bottom: 25 },
  },
  CUSTOM: {
    id: 'CUSTOM',
    name: '사용자 지정 판형',
    widthMm: 152,
    heightMm: 225,
    description: '가로·세로 치수를 직접 입력하는 맞춤 규격',
    defaultMargins: { inner: 22, outer: 18, top: 20, bottom: 22 },
  },
};

/**
 * ========================================================================================
 * 용지 종류 및 평량별 장당 두께 정의 (단위: mm per sheet)
 * ========================================================================================
 */
export const PAPER_TYPES = {
  CREAM_80: {
    id: 'CREAM_80',
    name: '미색모조 80g (단행본 표준)',
    thicknessPerSheetMm: 0.100, // 2쪽당 0.100mm -> 쪽당 0.050mm
    gsm: 80,
    description: '눈이 편안하여 소설·에세이·인문서에 가장 많이 쓰이는 본문 용지',
  },
  WHITE_80: {
    id: 'WHITE_80',
    name: '백색모조 80g',
    thicknessPerSheetMm: 0.095,
    gsm: 80,
    description: '깔끔한 흰색으로 실용서·학습서에 적합한 본문 용지',
  },
  CREAM_100: {
    id: 'CREAM_100',
    name: '미색모조 100g',
    thicknessPerSheetMm: 0.125,
    gsm: 100,
    description: '도톰하고 뒷비침이 적은 고급 미색 본문 용지',
  },
  WHITE_100: {
    id: 'WHITE_100',
    name: '백색모조 100g',
    thicknessPerSheetMm: 0.120,
    gsm: 100,
    description: '이미지·도표가 많은 책이나 문제집에 적합한 용지',
  },
  ROUGH_100: {
    id: 'ROUGH_100',
    name: '뉴플러스 / 러프글로스 100g',
    thicknessPerSheetMm: 0.130,
    gsm: 100,
    description: '부피감이 좋고 촉감이 부드러운 출판용 고급 러프지',
  },
};

/**
 * ========================================================================================
 * [함수명] calculateSpineThickness - 총 인쇄 쪽수와 용지 평량으로 책등(Spine) 두께(mm)를 산출합니다.
 * ========================================================================================
 */
export function calculateSpineThickness(pageCount, paperTypeId = 'CREAM_80', customThicknessMm = null) {
  const safePages = Math.max(2, Number(pageCount) || 2);
  const sheets = Math.ceil(safePages / 2); // 2페이지 = 1장(Sheet)
  const sheetThickness =
    customThicknessMm !== null && customThicknessMm > 0
      ? Number(customThicknessMm)
      : PAPER_TYPES[paperTypeId]?.thicknessPerSheetMm || PAPER_TYPES.CREAM_80.thicknessPerSheetMm;
  
  // 무선제본 접착제(풀) 여유분 약 0.5mm 가산
  const spineRaw = sheets * sheetThickness + 0.5;
  // 0.1mm 단위 올림 정밀 가공
  return Math.round(spineRaw * 10) / 10;
}

/**
 * ========================================================================================
 * [함수명] calculateFullCoverDimensions - 앞표지+책등+뒤표지+날개+재단여유(Bleed)가 포함된 전체 표지 치수 산출
 * ========================================================================================
 */
export function calculateFullCoverDimensions({
  paperPresetId = 'SHINKUK',
  customWidthMm = 152,
  customHeightMm = 225,
  spineThicknessMm = 12.0,
  hasFlap = false,
  flapWidthMm = 90,
  bleedMm = 3.0,
}) {
  const preset = PAPER_PRESETS[paperPresetId] || PAPER_PRESETS.SHINKUK;
  const bookWidth = paperPresetId === 'CUSTOM' ? Number(customWidthMm) || 152 : preset.widthMm;
  const bookHeight = paperPresetId === 'CUSTOM' ? Number(customHeightMm) || 225 : preset.heightMm;
  const spine = Math.max(1, Number(spineThicknessMm) || 1);
  const bleed = Number(bleedMm) || 3.0;
  const flap = hasFlap ? Math.max(40, Number(flapWidthMm) || 90) : 0;

  // 전체 폭 = 좌우 재단여유(2*bleed) + 좌측날개(선택) + 뒤표지 + 책등 + 앞표지 + 우측날개(선택)
  const totalWidthMm = Math.round((bleed * 2 + flap * 2 + bookWidth * 2 + spine) * 10) / 10;
  // 전체 높이 = 상하 재단여유(2*bleed) + 책 높이
  const totalHeightMm = Math.round((bleed * 2 + bookHeight) * 10) / 10;

  return {
    bookWidthMm: bookWidth,
    bookHeightMm: bookHeight,
    spineThicknessMm: spine,
    hasFlap,
    flapWidthMm: flap,
    bleedMm: bleed,
    totalWidthMm,
    totalHeightMm,
  };
}

/**
 * ========================================================================================
 * [함수명] generatePrintCss - 종이책 인쇄용 CSS Paged Media 스타일시트 문자열을 생성합니다.
 * ========================================================================================
 */
export function generatePrintCss({
  paperPresetId = 'SHINKUK',
  customWidthMm = 152,
  customHeightMm = 225,
  margins = { inner: 22, outer: 18, top: 20, bottom: 22 },
  typography = { fontSizePt: 10.5, lineHeight: 1.75, fontFamily: 'serif' },
  bookTitle = '',
  oddChapterStart = true,
}) {
  const preset = PAPER_PRESETS[paperPresetId] || PAPER_PRESETS.SHINKUK;
  const widthMm = paperPresetId === 'CUSTOM' ? Number(customWidthMm) || 152 : preset.widthMm;
  const heightMm = paperPresetId === 'CUSTOM' ? Number(customHeightMm) || 225 : preset.heightMm;

  const innerMm = Number(margins.inner) || 22;
  const outerMm = Number(margins.outer) || 18;
  const topMm = Number(margins.top) || 20;
  const bottomMm = Number(margins.bottom) || 22;

  const fontSizePt = Number(typography.fontSizePt) || 10.5;
  const lineHeight = Number(typography.lineHeight) || 1.75;
  const fontFamily =
    typography.fontFamily === 'serif'
      ? "'KoPubWorld Batang', 'Batang', 'Noto Serif CJK KR', serif"
      : "'Pretendard', 'Inter', 'Noto Sans CJK KR', sans-serif";

  return `
@charset "UTF-8";

/* ====================================================================
   종이책 인쇄 표준 규격 (@page Paged Media Rule)
   판형: ${preset.name} (${widthMm}mm × ${heightMm}mm)
   여백: 안쪽(제본) ${innerMm}mm, 바깥쪽 ${outerMm}mm, 위 ${topMm}mm, 아래 ${bottomMm}mm
==================================================================== */

@page {
  size: ${widthMm}mm ${heightMm}mm;
  margin-top: ${topMm}mm;
  margin-bottom: ${bottomMm}mm;
}

/* 짝수 페이지 (Left / 좌측면): 안쪽 여백이 우측(제본선), 바깥쪽 여백이 좌측 */
@page :left {
  margin-left: ${outerMm}mm;
  margin-right: ${innerMm}mm;
  @top-left {
    content: "${bookTitle.replace(/"/g, '\\"')}";
    font-size: 8.5pt;
    color: #475569;
    font-family: ${fontFamily};
    padding-bottom: 4mm;
  }
  @bottom-left {
    content: counter(page);
    font-size: 9pt;
    font-weight: 700;
    color: #1e293b;
    font-family: 'JetBrains Mono', 'Pretendard', sans-serif;
    padding-top: 4mm;
  }
}

/* 홀수 페이지 (Right / 우측면): 안쪽 여백이 좌측(제본선), 바깥쪽 여백이 우측 */
@page :right {
  margin-left: ${innerMm}mm;
  margin-right: ${outerMm}mm;
  @top-right {
    content: string(chapter-title);
    font-size: 8.5pt;
    color: #475569;
    font-family: ${fontFamily};
    padding-bottom: 4mm;
  }
  @bottom-right {
    content: counter(page);
    font-size: 9pt;
    font-weight: 700;
    color: #1e293b;
    font-family: 'JetBrains Mono', 'Pretendard', sans-serif;
    padding-top: 4mm;
  }
}

/* 표지·속표지·판권지 등 첫 페이지 여백 및 머리말/쪽번호 숨김 */
@page :first {
  @top-left { content: none; }
  @top-right { content: none; }
  @bottom-left { content: none; }
  @bottom-right { content: none; }
}

@page no-header-footer {
  @top-left { content: none; }
  @top-right { content: none; }
  @bottom-left { content: none; }
  @bottom-right { content: none; }
}

/* ====================================================================
   기본 본문 타이포그래피 (고대비 및 가독성 최적화)
==================================================================== */

*, *::before, *::after {
  box-sizing: border-box;
}

html, body {
  margin: 0;
  padding: 0;
  background: #ffffff;
  color: #111827;
  font-family: ${fontFamily};
  font-size: ${fontSizePt}pt;
  line-height: ${lineHeight};
  text-align: left;
  text-align-last: left;
  word-break: normal;
  overflow-wrap: break-word;
}

h1, h2, h3, h4, h5, h6 {
  text-align: left;
  text-align-last: left;
}

/* 장(Chapter) 시작 분할 규칙 */
.print-section {
  position: relative;
  page-break-after: always;
  break-after: page;
}

${
  oddChapterStart
    ? `
/* 장(Chapter)은 항상 홀수면(Right)에서 시작 (필요 시 빈 짝수면 자동 삽입) */
.print-section.is-chapter {
  break-before: right;
  page-break-before: right;
}
`
    : `
.print-section.is-chapter {
  break-before: page;
  page-break-before: always;
}
`
}

/* 빈 페이지 방어용 스타일 */
.print-blank-page {
  break-before: page;
  page-break-before: always;
  page: no-header-footer;
  height: 100%;
}

/* 수동 페이지 나누기 강제 사출 */
.epub-page-break,
.page-break,
.onrivi-page-break,
[data-onrivi-page-break],
hr.page-break {
  break-before: page !important;
  page-break-before: always !important;
  height: 0 !important;
  min-height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  border: none !important;
  font-size: 0 !important;
  line-height: 0 !important;
}

/* 머리말용 장 제목 추출 */
h1.chapter-heading {
  string-set: chapter-title content();
  font-size: 19pt;
  font-weight: 800;
  line-height: 1.35;
  margin-top: 18mm;
  margin-bottom: 12mm;
  color: #0f172a;
  page-break-after: avoid;
  break-after: avoid;
}

h2 {
  font-size: 14pt;
  font-weight: 700;
  line-height: 1.4;
  margin-top: 8mm;
  margin-bottom: 4mm;
  color: #1e293b;
  page-break-after: avoid;
  break-after: avoid;
}

h3 {
  font-size: 12pt;
  font-weight: 700;
  line-height: 1.45;
  margin-top: 6mm;
  margin-bottom: 3mm;
  color: #334155;
  page-break-after: avoid;
  break-after: avoid;
}

p {
  margin-top: 0;
  margin-bottom: 2.5mm;
  text-indent: 1em; /* 인쇄 출판 표준 첫 줄 들여쓰기 */
}

/* 첫 문단 들여쓰기 제외 */
h1 + p, h2 + p, h3 + p, .lead-p {
  text-indent: 0;
}

blockquote {
  margin: 4mm 6mm;
  padding: 3mm 4mm;
  border-left: 2pt solid #1d4ed8;
  background-color: #f8fafc;
  color: #334155;
  font-style: italic;
  text-indent: 0;
  page-break-inside: avoid;
  break-inside: avoid;
}

/* 인쇄 표(Table) 고품질 서식 */
table {
  width: 100%;
  border-collapse: collapse;
  margin: 5mm 0;
  font-size: 9pt;
  page-break-inside: avoid;
  break-inside: avoid;
}

th, td {
  border: 0.5pt solid #cbd5e1;
  padding: 2mm 3mm;
  text-align: left;
}

th {
  background-color: #f1f5f9;
  font-weight: 700;
  color: #0f172a;
}

/* 인쇄 이미지 서식 (페이지 탈출 방지) */
figure {
  margin: 6mm auto;
  text-align: center;
  page-break-inside: avoid;
  break-inside: avoid;
}

img {
  max-width: 100%;
  max-height: 140mm;
  height: auto;
  object-fit: contain;
}

figcaption {
  font-size: 8pt;
  font-weight: 600;
  color: #64748b;
  margin-top: 2mm;
  text-align: center;
}

/* 각주(Footnote) 인쇄 서식 */
.print-footnotes {
  margin-top: 8mm;
  padding-top: 3mm;
  border-top: 0.5pt solid #cbd5e1;
  font-size: 8pt;
  line-height: 1.5;
  color: #475569;
}

.footnote-ref {
  font-size: 0.75em;
  vertical-align: super;
  font-weight: 700;
  color: #1d4ed8;
  text-decoration: none;
}

/* 속표지(Title Page) 전용 레이아웃 */
.title-page-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
  page: no-header-footer;
}

.title-page-title {
  font-size: 26pt;
  font-weight: 900;
  color: #0f172a;
  margin-bottom: 4mm;
  line-height: 1.25;
}

.title-page-subtitle {
  font-size: 14pt;
  font-weight: 500;
  color: #475569;
  margin-bottom: 24mm;
}

.title-page-author {
  font-size: 12pt;
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 30mm;
}

.title-page-publisher {
  font-size: 11pt;
  font-weight: 700;
  color: #1d4ed8;
}

/* 판권지(Copyright) 전용 레이아웃 */
.copyright-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  font-size: 8.5pt;
  line-height: 1.6;
  color: #475569;
  padding-bottom: 10mm;
  page: no-header-footer;
}

.copyright-header {
  font-size: 11pt;
  font-weight: 800;
  color: #0f172a;
  margin-bottom: 4mm;
  border-bottom: 1pt solid #cbd5e1;
  padding-bottom: 2mm;
}

/* 간지(Divider) 전용 레이아웃 */
.divider-page-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
  page: no-header-footer;
}

.divider-title {
  font-size: 22pt;
  font-weight: 800;
  color: #0f172a;
}

/* 인쇄용 자동 목차(TOC) 전용 레이아웃 */
.print-toc-container {
  padding: 4mm 0;
}

.print-toc-header {
  font-size: 16pt;
  font-weight: 800;
  text-align: center;
  margin-top: 14mm;
  margin-bottom: 12mm;
  letter-spacing: 0.2em;
  color: #0f172a;
}

.print-toc-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.print-toc-item {
  margin-bottom: 4mm;
  font-size: 10pt;
}

.print-toc-item.type-part {
  font-weight: 800;
  font-size: 11pt;
  margin-top: 6mm;
  border-bottom: 0.5pt solid #cbd5e1;
  padding-bottom: 1.5mm;
}

.print-toc-link {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  text-decoration: none;
  color: #1e293b;
}

.print-toc-title {
  flex-shrink: 0;
  max-width: 75%;
}

.print-toc-leader {
  flex-grow: 1;
  border-bottom: 1px dotted #94a3b8;
  margin: 0 3mm 2px 3mm;
  height: 0;
}

.print-toc-page::after {
  content: target-counter(attr(href), page);
  font-feature-settings: 'tnum';
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  color: #334155;
}
`;
}

/**
 * ========================================================================================
 * [함수명] renderPrintInsideHtml - 도서 프로젝트 구성 항목들을 단일 인쇄용 내지 HTML 문서로 조립합니다.
 * ========================================================================================
 */
export function renderPrintInsideHtml({
  project,
  sections,
  paperPresetId = 'SHINKUK',
  customWidthMm = 152,
  customHeightMm = 225,
  margins = { inner: 22, outer: 18, top: 20, bottom: 22 },
  typography = { fontSizePt: 10.5, lineHeight: 1.75, fontFamily: 'serif' },
  oddChapterStart = true,
  profileCss = '',
  profileFontUrl = '',
  profileBackgroundColor = '',
}) {
  const meta = project.metadata || {};
  const bookTitle = meta.title || '제목 없는 도서';

  const css = generatePrintCss({
    paperPresetId,
    customWidthMm,
    customHeightMm,
    margins,
    typography,
    bookTitle,
    oddChapterStart,
  });

  const sectionsHtml = sections
    .map((sec) => {
      const isChapter = sec.type === 'CHAPTER';
      const isDivider = sec.type === 'DIVIDER' || sec.type === 'PART';
      const isTitlePage = sec.type === 'TITLE_PAGE';
      const isCopyright = sec.type === 'COPYRIGHT';
      const isToc = sec.type === 'TOC';

      let contentHtml = sec.html || '';

      if (isTitlePage && !sec.html) {
        contentHtml = `
          <div class="title-page-container">
            <h1 class="title-page-title">${bookTitle}</h1>
            ${meta.subtitle ? `<div class="title-page-subtitle">${meta.subtitle}</div>` : ''}
            <div class="title-page-author">${meta.authors?.join(', ') || '저자 미상'}</div>
            <div class="title-page-publisher">${meta.publisher || 'Onrivi Publishing'}</div>
          </div>
        `;
      } else if (isCopyright && !sec.html) {
        const editionLabel = meta.editionPrint || '초판 1쇄';
        const printedStr = meta.printedDate ? `${editionLabel} ${meta.printedDate} 찍음` : '';
        const pubDateStr = meta.publishedDate || new Date().toISOString().slice(0, 10);
        const publishedStr = `${editionLabel} ${pubDateStr} 펴냄`;
        const isbnFull = [meta.isbn, meta.isbnAddCode].filter(Boolean).join(' ');
        const copyrightLine = meta.copyrightNotice || (meta.authors?.length ? `© ${meta.authors[0]}, ${pubDateStr.slice(0, 4)}` : '');
        contentHtml = `
          <div class="copyright-container">
            <div class="copyright-header" style="font-size: 13pt; font-weight: 800; margin-bottom: 1.5mm;">${bookTitle}</div>
            ${meta.subtitle ? `<div style="font-size: 9.5pt; color: #475569; margin-bottom: 2mm;">${meta.subtitle}</div>` : ''}
            ${copyrightLine ? `<div style="margin-bottom: 4mm; font-weight: 600;">${copyrightLine}</div>` : ''}
            <div style="margin-bottom: 4mm; line-height: 1.7;">
              ${printedStr ? `<div>${printedStr}</div>` : ''}
              <div>${publishedStr}</div>
            </div>
            <div style="line-height: 1.8;">
              <div><strong>지은이</strong> | ${meta.authors?.join(', ') || '저자 미상'}</div>
              ${meta.publisherPerson ? `<div><strong>펴낸이</strong> | ${meta.publisherPerson}</div>` : ''}
              ${meta.printerBinder ? `<div><strong>인쇄·제본</strong> | ${meta.printerBinder}</div>` : ''}
              <div><strong>펴낸곳</strong> | ${meta.publisher || 'Onrivi Publishing'}</div>
              ${meta.registrationNo ? `<div><strong>출판등록</strong> | ${meta.registrationNo}</div>` : ''}
              ${meta.publisherAddress ? `<div><strong>주소</strong> | ${meta.publisherAddress}</div>` : ''}
              ${meta.publisherPhone ? `<div><strong>전화</strong> | ${meta.publisherPhone}</div>` : ''}
              ${meta.publisherFax ? `<div><strong>팩스</strong> | ${meta.publisherFax}</div>` : ''}
            </div>
            ${(isbnFull || meta.price) ? `<div style="margin-top: 3mm; line-height: 1.8;">
              ${isbnFull ? `<div><strong>ISBN</strong> ${isbnFull}</div>` : ''}
              ${meta.price ? `<div><strong>값</strong> ${meta.price}</div>` : ''}
            </div>` : ''}
            <div style="margin-top: 4mm; font-size: 7.5pt; color: #64748b; line-height: 1.6;">
              ${meta.rightsNote || '이 저작물의 내용을 쓰고자 할 때는 저작권자와 출판사의 허락을 받아야 합니다. 파손된 책은 바꾸어 드립니다.'}
            </div>
          </div>
        `;
      } else if (isDivider && !sec.html) {
        contentHtml = `
          <div class="divider-page-container">
            <div class="divider-title">${sec.title}</div>
          </div>
        `;
      } else if (isToc && !sec.html) {
        const tocItems = sections
          .filter(
            (s) =>
              s.type !== 'COVER' &&
              s.type !== 'TITLE_PAGE' &&
              s.type !== 'COPYRIGHT' &&
              s.type !== 'TOC'
          )
          .map((s) => {
            const isPart = s.type === 'PART';
            return `
            <li class="print-toc-item ${isPart ? 'type-part' : ''}">
              <a href="#${s.id}" class="print-toc-link">
                <span class="print-toc-title">${s.title || s.type}</span>
                <span class="print-toc-leader"></span>
                <span class="print-toc-page"></span>
              </a>
            </li>`;
          })
          .join('\n');

        contentHtml = `
          <div class="print-toc-container">
            <h2 class="print-toc-header">차 례</h2>
            <ul class="print-toc-list">
              ${tocItems}
            </ul>
          </div>
        `;
      }

      const isSpecialFrontMatter = isTitlePage || isCopyright || isDivider || isToc;
      const wrappedContent = isSpecialFrontMatter
        ? contentHtml
        : `<div class="custom-preview-container onrivi-content-root">${contentHtml}</div>`;

      return `
        <section class="print-section ${isChapter ? 'is-chapter' : ''} ${sec.type ? `type-${sec.type.toLowerCase()}` : ''}" id="${sec.id}">
          ${wrappedContent}
        </section>
      `;
    })
    .join('\n');

  const fontLinkTag = profileFontUrl
    ? `  <link rel="stylesheet" href="${String(profileFontUrl).replace(/"/g, '&quot;')}" />\n`
    : '';
  const profileStyleTag = profileCss
    ? `  <style data-onrivi-author-profile="true">\n${profileCss}\n  </style>\n`
    : '';
  const printSafetyOverride = `  <style data-onrivi-print-safety="true">
    .custom-preview-container, .onrivi-content-root {
      background: ${profileBackgroundColor || 'transparent'} !important;
      padding: 0 !important;
      margin: 0 !important;
      max-width: none !important;
      width: auto !important;
    }
    .custom-preview-container > :first-child,
    .onrivi-content-root > :first-child {
      margin-top: 0 !important;
    }
    .custom-preview-container p,
    .onrivi-content-root p,
    .custom-preview-container li,
    .onrivi-content-root li {
      orphans: 1 !important;
      widows: 1 !important;
    }
    .custom-preview-container .epub-signature,
    .onrivi-content-root .epub-signature {
      margin: 1.2em 0 !important;
    }
    .custom-preview-container .epub-signature-right,
    .custom-preview-container .epub-signature-right p,
    .onrivi-content-root .epub-signature-right,
    .onrivi-content-root .epub-signature-right p {
      text-align: right !important;
      text-align-last: right !important;
      text-indent: 0 !important;
    }
    .custom-preview-container .epub-signature-center,
    .custom-preview-container .epub-signature-center p,
    .onrivi-content-root .epub-signature-center,
    .onrivi-content-root .epub-signature-center p {
      text-align: center !important;
      text-align-last: center !important;
      text-indent: 0 !important;
    }
    .custom-preview-container .epub-signature-left,
    .custom-preview-container .epub-signature-left p,
    .onrivi-content-root .epub-signature-left,
    .onrivi-content-root .epub-signature-left p {
      text-align: left !important;
      text-align-last: left !important;
      text-indent: 0 !important;
    }
    .custom-preview-container .onrivi-page-break,
    .onrivi-content-root .onrivi-page-break,
    .custom-preview-container [data-onrivi-page-break],
    .onrivi-content-root [data-onrivi-page-break],
    .epub-page-break,
    .page-break,
    hr.page-break {
      break-before: page !important;
      page-break-before: always !important;
      height: 0 !important;
      min-height: 0 !important;
      margin: 0 !important;
      padding: 0 !important;
      border: none !important;
      background: none !important;
      box-shadow: none !important;
      font-size: 0 !important;
      line-height: 0 !important;
    }
    .onrivi-page-break::before, .onrivi-page-break::after,
    [data-onrivi-page-break]::before, [data-onrivi-page-break]::after {
      display: none !important;
      content: none !important;
    }
  </style>`;

  return `<!DOCTYPE html>
<html lang="${meta.language || 'ko'}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${bookTitle} — 인쇄용 내지</title>
${fontLinkTag}  <style>
${css}
  </style>
${profileStyleTag}${printSafetyOverride}
</head>
<body>
  ${sectionsHtml}
</body>
</html>`;
}

/**
 * ========================================================================================
 * [함수명] renderPrintCoverHtml - 앞표지·책등(Spine)·뒤표지·재단여유(Bleed)가 결합된 전면 표지 인쇄용 HTML 생성
 * ========================================================================================
 */
export function renderPrintCoverHtml({
  project,
  paperPresetId = 'SHINKUK',
  customWidthMm = 152,
  customHeightMm = 225,
  spineThicknessMm = 12.0,
  hasFlap = false,
  flapWidthMm = 90,
  bleedMm = 3.0,
  frontCoverDataUrl = '',
  spineTitle = '',
  backDescription = '',
}) {
  const meta = project.metadata || {};
  const bookTitle = spineTitle || meta.title || '도서 제목';
  const authorName = meta.authors?.join(', ') || '저자명';
  const publisherName = meta.publisher || 'Onrivi Publishing';

  const dims = calculateFullCoverDimensions({
    paperPresetId,
    customWidthMm,
    customHeightMm,
    spineThicknessMm,
    hasFlap,
    flapWidthMm,
    bleedMm,
  });

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <title>${bookTitle} — 인쇄용 전면 표지</title>
  <style>
    @charset "UTF-8";
    @page {
      size: ${dims.totalWidthMm}mm ${dims.totalHeightMm}mm;
      margin: 0;
    }
    *, *::before, *::after {
      box-sizing: border-box;
    }
    body {
      margin: 0;
      padding: 0;
      width: ${dims.totalWidthMm}mm;
      height: ${dims.totalHeightMm}mm;
      background: #f8fafc;
      font-family: 'KoPubWorld Batang', 'Pretendard', sans-serif;
      overflow: hidden;
      display: flex;
      flex-direction: row;
      position: relative;
    }

    /* 재단 가이드라인 (Bleed 표시) */
    .bleed-guide {
      position: absolute;
      top: ${dims.bleedMm}mm;
      left: ${dims.bleedMm}mm;
      right: ${dims.bleedMm}mm;
      bottom: ${dims.bleedMm}mm;
      pointer-events: none;
      border: 0.25pt dashed rgba(0, 0, 0, 0.15);
      z-index: 100;
    }

    /* 좌측부터: [좌측날개] -> 뒤표지 -> 책등 -> 앞표지 -> [우측날개] */
    .cover-pane {
      height: 100%;
      position: relative;
      display: flex;
      flex-direction: column;
    }

    /* 뒤표지 (Back Cover) */
    .back-cover {
      width: ${dims.bookWidthMm + (dims.hasFlap ? 0 : dims.bleedMm)}mm;
      padding: 24mm 16mm;
      background: #ffffff;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      border-right: 0.5pt solid #e2e8f0;
    }

    .back-desc {
      font-size: 10pt;
      line-height: 1.8;
      color: #334155;
      text-align: justify;
      white-space: pre-line;
    }

    .back-isbn {
      font-size: 9pt;
      font-weight: 700;
      color: #0f172a;
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 3mm;
    }

    /* 책등 (Spine) */
    .spine {
      width: ${dims.spineThicknessMm}mm;
      background: #0f172a;
      color: #ffffff;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      align-items: center;
      padding: 18mm 1mm;
      text-align: center;
    }

    .spine-title {
      font-size: ${Math.max(7, Math.min(13, dims.spineThicknessMm * 0.75))}pt;
      font-weight: 800;
      writing-mode: vertical-rl;
      text-orientation: mixed;
      letter-spacing: 0.1em;
      line-height: 1;
    }

    .spine-author {
      font-size: 8pt;
      writing-mode: vertical-rl;
      text-orientation: mixed;
      letter-spacing: 0.05em;
      opacity: 0.85;
    }

    .spine-publisher {
      font-size: 7.5pt;
      font-weight: 700;
      opacity: 0.9;
    }

    /* 앞표지 (Front Cover) */
    .front-cover {
      width: ${dims.bookWidthMm + (dims.hasFlap ? 0 : dims.bleedMm)}mm;
      height: 100%;
      position: relative;
      background: #ffffff;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      align-items: center;
      padding: 24mm 18mm;
      text-align: center;
    }

    .front-cover-bg {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      z-index: 1;
    }

    .front-cover-content {
      position: relative;
      z-index: 2;
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      align-items: center;
    }

    .front-title {
      font-size: 26pt;
      font-weight: 900;
      color: #0f172a;
      line-height: 1.25;
      text-shadow: 0 1px 2px rgba(255, 255, 255, 0.8);
    }

    .front-author {
      font-size: 13pt;
      font-weight: 600;
      color: #334155;
    }

    .front-publisher {
      font-size: 11pt;
      font-weight: 800;
      color: #1d4ed8;
    }
  </style>
</head>
<body>
  <div class="bleed-guide"></div>

  <!-- 뒤표지 -->
  <div class="cover-pane back-cover">
    <div class="back-desc">
      ${backDescription || meta.subtitle || '책의 핵심 메시지와 주요 내용이 여기에 인쇄됩니다.'}
    </div>
    <div class="back-isbn">
      <span>ISBN: ${meta.isbn || '979-11-0000-000-0'}</span>
    </div>
  </div>

  <!-- 책등 (Spine) -->
  <div class="cover-pane spine">
    <div class="spine-publisher">${publisherName}</div>
    <div class="spine-title">${bookTitle}</div>
    <div class="spine-author">${authorName}</div>
  </div>

  <!-- 앞표지 -->
  <div class="cover-pane front-cover">
    ${frontCoverDataUrl ? `<img src="${frontCoverDataUrl}" class="front-cover-bg" alt="앞표지 이미지" />` : ''}
    <div class="front-cover-content">
      <div style="margin-top: 10mm;">
        <h1 class="front-title">${bookTitle}</h1>
        ${meta.subtitle ? `<div style="font-size: 13pt; color: #475569; margin-top: 3mm;">${meta.subtitle}</div>` : ''}
      </div>
      <div>
        <div class="front-author">${authorName}</div>
        <div class="front-publisher" style="margin-top: 12mm;">${publisherName}</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}
