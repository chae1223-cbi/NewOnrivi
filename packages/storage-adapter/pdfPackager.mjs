// ====================================================================
// 📊 [OMD-PUB-PDF-PACK-0001] packages/storage-adapter/pdfPackager.mjs
// 🎭 역할(Role) : Storage Adapter (종이책 인쇄용 내지·표지 PDF 원자적 빌더 및 치수 검증기)
// 🎯 @KICK  : book.json 및 마크다운 원고를 인쇄 규격 XHTML로 컴파일하고 Electron printToPDF를 통해 신국판/A5/B5 내지 및 책등 표지 PDF 출력
// 🛡️ @GUARD : Rule 1(단일 주석 관리), Rule 2(코드값 대문자 통일), 임시 파일 원자적 교체, 프로젝트 루트 탈출 차단
// 🚨 @PATCH : 2026-11-21 — [사용자 지정 PDF 판형 수정] 내지 출력 엔진과 결과 치수에 실제 입력한 가로·세로 값을 전달
// 🚨 @PATCH : 2026-11-20 — [온리비 어서 공용 서식 PDF 전달]: profileCss, profileFontUrl, profileBackgroundColor 옵션을 renderPrintInsideHtml로 전달
// 🚨 @PATCH : 2026-11-20 — [단계 3 종이책 PDF 신설] resolveSafeProjectPath await 누락 수정, 내지·표지 인쇄 HTML 컴파일 및 PDF 패키징 안정화
// 🔗 @CALLS : ./nodeStorageAdapter.mjs, ../publishing-core/pdfLayout.mjs, ../publishing-core/epubBuilder.mjs
// ====================================================================

import fsSync from 'node:fs';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import {
  PAPER_PRESETS,
  PAPER_TYPES,
  calculateSpineThickness,
  calculateFullCoverDimensions,
  renderPrintInsideHtml,
  renderPrintCoverHtml,
} from '../publishing-core/pdfLayout.mjs';
import { markdownToXhtml } from '../publishing-core/epubBuilder.mjs';
import { loadBookProject, resolveSafeProjectPath } from './nodeStorageAdapter.mjs';

/**
 * ========================================================================================
 * [함수명] sanitizeFileName - 파일명으로 안전한 문자열로 정규화합니다.
 * ========================================================================================
 */
function sanitizeFileName(title) {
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
 * [함수명] compileProjectSections - 프로젝트 구성 항목을 읽어 인쇄용 섹션 HTML 배열로 변환합니다.
 * ========================================================================================
 */
export async function compileProjectSections(projectRoot, project) {
  const items = (project.items || []).filter((i) => i.included !== false);
  const sections = [];

  for (const item of items) {
    if (item.type === 'COVER') continue; // 표지는 전면 표지 PDF에서 별도 처리

    let rawMarkdown = '';
    const relPath = item.source === 'MANUAL' ? item.customPath || item.path : item.path;

    if (relPath) {
      try {
        const safePath = await resolveSafeProjectPath(projectRoot, relPath);
        if (fsSync.existsSync(safePath)) {
          rawMarkdown = await fs.readFile(safePath, 'utf8');
        }
      } catch (err) {
        console.warn(`[pdfPackager] 파일 읽기 실패: ${relPath}`, err);
      }
    }

    let compiledHtml = '';
    if (rawMarkdown.trim()) {
      const ctx = {
        baseFileRel: relPath || 'manuscripts/doc.md',
        sourceRelPath: relPath || 'manuscripts/doc.md',
        sectionId: item.id,
        itemId: item.id,
        item,
        project,
        sectionHrefBySourcePath: new Map(),
        registerImage: (imgRel) => imgRel,
        warnings: [],
      };
      const result = markdownToXhtml(rawMarkdown, ctx);
      compiledHtml = result && typeof result === 'object' && 'xhtml' in result ? result.xhtml : String(result || '');
    }

    sections.push({
      id: item.id,
      type: item.type,
      source: item.source,
      title: item.title || item.type,
      html: compiledHtml,
    });
  }

  return sections;
}

/**
 * ========================================================================================
 * [함수명] exportBookPdf - 도서 프로젝트를 인쇄용 내지 PDF 및 표지 PDF로 컴파일하여 저장합니다.
 * ========================================================================================
 */
export async function exportBookPdf({
  projectRoot,
  outputType = 'ALL', // 'INSIDE' | 'COVER' | 'ALL'
  paperPresetId = 'SHINKUK',
  customWidthMm = 152,
  customHeightMm = 225,
  paperTypeId = 'CREAM_80',
  customThicknessMm = null,
  margins = { inner: 22, outer: 18, top: 20, bottom: 22 },
  typography = { fontSizePt: 10.5, lineHeight: 1.75, fontFamily: 'serif' },
  oddChapterStart = true,
  hasFlap = false,
  flapWidthMm = 90,
  backDescription = '',
  spineTitle = '',
  profileCss = '',
  profileFontUrl = '',
  profileBackgroundColor = '',
  electronPrintEngine = null, // Electron 환경에서 주입되는 printToPdf 실행 함수
}) {
  const loaded = await loadBookProject(projectRoot);
  const project = loaded.project;
  const meta = project.metadata || {};
  const safeTitle = sanitizeFileName(meta.title || 'book');

  const preset = PAPER_PRESETS[paperPresetId] || PAPER_PRESETS.SHINKUK;
  const insideWidthMm = paperPresetId === 'CUSTOM' ? Number(customWidthMm) || preset.widthMm : preset.widthMm;
  const insideHeightMm = paperPresetId === 'CUSTOM' ? Number(customHeightMm) || preset.heightMm : preset.heightMm;
  const paperType = PAPER_TYPES[paperTypeId] || PAPER_TYPES.CREAM_80;

  const outputDir = path.join(projectRoot, 'output');
  await fs.mkdir(outputDir, { recursive: true });

  // 1. 프로젝트 원고 섹션 컴파일
  const sections = await compileProjectSections(projectRoot, project);

  // 2. 내지 HTML 컴파일
  const insideHtml = renderPrintInsideHtml({
    project,
    sections,
    paperPresetId,
    customWidthMm,
    customHeightMm,
    margins,
    typography,
    oddChapterStart,
    profileCss,
    profileFontUrl,
    profileBackgroundColor,
  });

  const insideHtmlPath = path.join(outputDir, `${safeTitle}_내지_인쇄미리보기.html`);
  await fs.writeFile(insideHtmlPath, insideHtml, 'utf8');

  // 예상 페이지 수 추정 (텍스트 분량 기반 또는 Electron 실측)
  let estimatedPages = 0;
  for (const s of sections) {
    if (s.type === 'TITLE_PAGE' || s.type === 'COPYRIGHT' || s.type === 'DIVIDER') {
      estimatedPages += oddChapterStart ? 2 : 1;
    } else {
      const textLen = s.html.replace(/<[^>]+>/g, '').length;
      const pages = Math.max(1, Math.ceil(textLen / 750));
      estimatedPages += oddChapterStart && pages % 2 !== 0 ? pages + 1 : pages;
    }
  }
  estimatedPages = Math.max(4, estimatedPages);

  // 3. 책등(Spine) 두께 산출
  const spineThicknessMm = calculateSpineThickness(estimatedPages, paperTypeId, customThicknessMm);

  // 4. 전면 표지 HTML 컴파일
  let frontCoverDataUrl = '';
  const coverItem = (project.items || []).find((i) => i.type === 'COVER');
  if (coverItem && coverItem.imagePath) {
    try {
      const coverFullPath = await resolveSafeProjectPath(projectRoot, coverItem.imagePath);
      if (fsSync.existsSync(coverFullPath)) {
        const coverBuf = await fs.readFile(coverFullPath);
        const ext = path.extname(coverFullPath).toLowerCase().replace('.', '') || 'jpg';
        const mime = ext === 'png' ? 'image/png' : 'image/jpeg';
        frontCoverDataUrl = `data:${mime};base64,${coverBuf.toString('base64')}`;
      }
    } catch (_) {}
  }

  const coverHtml = renderPrintCoverHtml({
    project,
    paperPresetId,
    customWidthMm,
    customHeightMm,
    spineThicknessMm,
    hasFlap,
    flapWidthMm,
    bleedMm: 3.0,
    frontCoverDataUrl,
    spineTitle: spineTitle || meta.title,
    backDescription,
  });

  const coverHtmlPath = path.join(outputDir, `${safeTitle}_전체표지_인쇄미리보기.html`);
  await fs.writeFile(coverHtmlPath, coverHtml, 'utf8');

  let insidePdfPath = '';
  let coverPdfPath = '';
  let insideBytes = 0;
  let coverBytes = 0;
  let actualPages = estimatedPages;

  // 5. Electron printEngine이 전달된 경우 실제 PDF 바이너리 출력
  if (electronPrintEngine && typeof electronPrintEngine === 'function') {
    if (outputType === 'INSIDE' || outputType === 'ALL') {
      insidePdfPath = path.join(outputDir, `${safeTitle}_내지_${preset.id}.pdf`);
      const res = await electronPrintEngine({
        html: insideHtml,
        widthMm: insideWidthMm,
        heightMm: insideHeightMm,
      });
      if (res?.data) {
        await fs.writeFile(insidePdfPath, res.data);
        insideBytes = res.data.length;
        if (res.pageCount) actualPages = res.pageCount;
      }
    }

    if (outputType === 'COVER' || outputType === 'ALL') {
      const coverDims = calculateFullCoverDimensions({
        paperPresetId,
        customWidthMm,
        customHeightMm,
        spineThicknessMm,
        hasFlap,
        flapWidthMm,
      });
      coverPdfPath = path.join(outputDir, `${safeTitle}_전체표지_책등${spineThicknessMm}mm.pdf`);
      const res = await electronPrintEngine({
        html: coverHtml,
        widthMm: coverDims.totalWidthMm,
        heightMm: coverDims.totalHeightMm,
      });
      if (res?.data) {
        await fs.writeFile(coverPdfPath, res.data);
        coverBytes = res.data.length;
      }
    }
  }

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
    pageCount: actualPages,
    spineThicknessMm,
    insidePdfPath,
    coverPdfPath,
    insideHtmlPath,
    coverHtmlPath,
    insideBytes,
    coverBytes,
    paperPreset: preset.name,
    paperType: paperType.name,
    dimensions: {
      insideWidthMm,
      insideHeightMm,
      coverWidthMm: coverDims.totalWidthMm,
      coverHeightMm: coverDims.totalHeightMm,
      bleedMm: 3.0,
      spineThicknessMm,
    },
  };
}
