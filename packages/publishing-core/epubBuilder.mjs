// ====================================================================
// 📊 [OMD-PUB-EPUB-CORE-0001] packages/publishing-core/epubBuilder.mjs
// 🎯 @KICK  : Onrivi Publishing 순수 다중 원고 가변형 EPUB 3.3 빌더 및 구조 검증기 (외부 런타임 의존 0개)
// 🛡️ @GUARD : Rule 1(단일 주석 관리), Rule 2(코드값 대문자 통일), 원격 @import·스크립트 원천 차단, 표지 cover-image·다중 원고 링크·각주 ID 격리
// 🚨 @PATCH : 2026-11-21 — [위지윅 빈 문단(<p></p>) 세로 여백 보존]: 에디터에서 엔터로 띄운 빈 문단(<p></p>, <p><br/></p>, <p>&nbsp;</p>)이 미리보기·PDF·EPUB에서 소멸하지 않고 <p class="epub-empty-line"><br /></p>로 1:1 유지되도록 개선
// 🚨 @PATCH : 2026-11-21 — [느슨한 목록(Loose List) 번호 초기화(1. 1. 1.) 및 인용구 줄바꿈 유실 해결]:
//             1) 목록 항목 사이 빈 줄이 있을 때 <ol>/<ul>이 매 항목마다 새로 열려 번호가 전부 1.로 초기화되던 결함 수정 및 시작 번호(start) 보존
//             2) 인용구(blockquote) 다중 행 입력 시 공백으로 병합되지 않고 <br /> 줄바꿈 및 빈 행 단락이 유지되도록 개선
// 🚨 @PATCH : 2026-11-20 — [수동 페이지 나누기 지원] \pagebreak, \newpage, <!-- pagebreak -->, <hr class="page-break" /> 분할 지원 및 CSS break-before 연동
// 🚨 @PATCH : 2026-11-20 — [EPUB 태그 노출 방어] 마크다운 내 잔존 빈 문단 태그(<p></p>, <p>&nbsp;</p>, <br>) 사전 소거 및 정규화로 본문 태그 글자 노출 원천 차단
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 조판 패널 연계] getEpubCssForTheme에 글자 크기·줄간격·여백·정렬 조판 토큰(typography) 반영 지원
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 단계 2 UI 확장] EPUB 서식 테마 프리셋(EDITORIAL_SERIF/MODERN_SANS/TECHNICAL_CLEAN) 오프라인 CSS 분기 지원
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 단계 2 신설] 다중 원고 EPUB 3.3 XHTML/OPF/Nav/NCX 조립기, 수식/Mermaid SVG 지원 및 내부 구조 검증기 구현
// 🔗 @CALLS : ./bookProject.mjs
// ====================================================================
import {
  BOOK_ITEM_SOURCE,
  BOOK_ITEM_TYPE,
  EPUB_THEME_PRESET,
  normalizeRelativePath,
  validateBookProject,
} from './bookProject.mjs';

/**
 * ========================================================================================
 * [함수명] escapeXml - XML/XHTML 문자열에서 특수 문자를 안전하게 이스케이프합니다.
 *
 * @param {string} str - 원본 문자열
 * @returns {string} XML 안전 문자열
 * ==========================================================================================
 */
export function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * ========================================================================================
 * [함수명] mimeForImageExt - 파일 확장자 기반 표준 EPUB 이미지 MIME 타입을 반환합니다.
 *
 * @param {string} filePath - 이미지 경로 또는 파일명
 * @returns {{ ext: string, mime: string }} 정규화 확장자와 MIME 타입
 * ==========================================================================================
 */
export function mimeForImageExt(filePath) {
  const ext = String(filePath || '').split('.').pop()?.toLowerCase() || 'png';
  if (ext === 'jpg' || ext === 'jpeg') return { ext: 'jpg', mime: 'image/jpeg' };
  if (ext === 'gif') return { ext: 'gif', mime: 'image/gif' };
  if (ext === 'webp') return { ext: 'webp', mime: 'image/webp' };
  if (ext === 'svg') return { ext: 'svg', mime: 'image/svg+xml' };
  return { ext: 'png', mime: 'image/png' };
}

function resolveRelativeFromFile(baseFileRel, targetHref) {
  const cleanedHref = decodeURIComponent(String(targetHref || '').trim().replace(/^<|>$/g, ''));
  if (!cleanedHref || /^(?:https?:|mailto:|tel:|data:|#)/i.test(cleanedHref)) return null;
  const baseDir = normalizeRelativePath(baseFileRel).split('/').slice(0, -1);
  const combined = [...baseDir, ...cleanedHref.replace(/\\/g, '/').split('/')];
  const stack = [];
  for (const seg of combined) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      if (stack.length === 0) return null;
      stack.pop();
    } else {
      stack.push(seg);
    }
  }
  return stack.join('/');
}

/**
 * ========================================================================================
 * [함수명] renderMermaidFallbackSvg - Mermaid 블록을 EPUB 독서기 호환 정적 SVG 다이어그램 카드로 변환합니다.
 *
 * @param {string} code - Mermaid 원문 코드
 * @returns {string} XHTML 호환 인라인 SVG 마크업
 * ==========================================================================================
 */
function renderMermaidFallbackSvg(code) {
  const lines = String(code || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const edges = [];
  for (const line of lines) {
    const m = line.match(/^([A-Za-z0-9_]+)(?:\["?([^"\]]+)"?\])?\s*-->\s*([A-Za-z0-9_]+)(?:\["?([^"\]]+)"?\])?/);
    if (m) {
      edges.push({ from: m[2] || m[1], to: m[4] || m[3] });
    }
  }
  if (edges.length > 0) {
    const nodes = [];
    for (const e of edges) {
      if (!nodes.includes(e.from)) nodes.push(e.from);
      if (!nodes.includes(e.to)) nodes.push(e.to);
    }
    const boxW = 140;
    const boxH = 44;
    const gap = 36;
    const pad = 20;
    const width = Math.max(360, pad * 2 + nodes.length * boxW + Math.max(0, nodes.length - 1) * gap);
    const height = 110;
    const boxes = nodes
      .map((label, idx) => {
        const x = pad + idx * (boxW + gap);
        const y = 32;
        const arrow =
          idx < nodes.length - 1
            ? `<line x1="${x + boxW}" y1="${y + boxH / 2}" x2="${x + boxW + gap - 6}" y2="${y + boxH / 2}" stroke="#1d4ed8" stroke-width="2"/><polygon points="${x + boxW + gap},${y + boxH / 2} ${x + boxW + gap - 8},${y + boxH / 2 - 5} ${x + boxW + gap - 8},${y + boxH / 2 + 5}" fill="#1d4ed8"/>`
            : '';
        return `<g><rect x="${x}" y="${y}" width="${boxW}" height="${boxH}" rx="8" fill="#eff6ff" stroke="#1d4ed8" stroke-width="1.5"/><text x="${x + boxW / 2}" y="${y + 27}" text-anchor="middle" font-size="13" font-family="sans-serif" fill="#0f172a">${escapeXml(label.slice(0, 18))}</text></g>${arrow}`;
      })
      .join('');
    return `<figure class="epub-mermaid"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Mermaid Diagram"><rect width="${width}" height="${height}" rx="10" fill="#f8fafc" stroke="#cbd5e1"/>${boxes}</svg></figure>`;
  }
  const previewLines = lines.slice(0, 8);
  const height = 44 + previewLines.length * 18;
  const textEls = previewLines
    .map((l, i) => `<text x="16" y="${34 + i * 18}" font-size="12" font-family="monospace" fill="#1e293b">${escapeXml(l.slice(0, 68))}</text>`)
    .join('');
  return `<figure class="epub-mermaid"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 ${height}" width="560" height="${height}" role="img" aria-label="Mermaid Diagram"><rect width="560" height="${height}" rx="8" fill="#f8fafc" stroke="#cbd5e1"/>${textEls}</svg></figure>`;
}

/**
 * ========================================================================================
 * [함수명] renderMathMl - 간단한 LaTeX 수식을 EPUB 3 표준 MathML 요소로 변환합니다.
 *
 * @param {string} expr - LaTeX 수식 문자열
 * @param {boolean} display - 블록 수식 여부
 * @returns {string} XHTML 호환 MathML 마크업
 * ==========================================================================================
 */
function renderMathMl(expr, display = false) {
  const clean = String(expr || '').trim();
  const displayAttr = display ? ' display="block"' : '';
  return `<math xmlns="http://www.w3.org/1998/Math/MathML"${displayAttr}><mtext>${escapeXml(clean)}</mtext></math>`;
}

/**
 * ========================================================================================
 * [함수명] markdownToXhtml - 단일 Markdown 원문을 EPUB 3.3 호환 XHTML 본문으로 변환합니다.
 * (이미지·내부 링크 재매핑, 각주 고유 ID 격리, 표·코드블록·수식·Mermaid SVG 지원, 스크립트 제거)
 *
 * @param {string} markdown - Markdown 원문
 * @param {object} ctx - 변환 컨텍스트 (sectionId, sourceRelPath, sectionHrefBySourcePath, registerImage, warnings)
 * @returns {{ xhtml: string, headings: Array<{ level: number, id: string, title: string }>, hasMath: boolean, hasSvg: boolean }} 변환 결과
 * ==========================================================================================
 */
export function markdownToXhtml(markdown, ctx) {
  const raw = String(markdown || '').replace(/\r\n/g, '\n');
  // 프론트매터 제거
  let body = raw.startsWith('---\n') ? raw.replace(/^---\n[\s\S]*?\n---\n*/, '') : raw;

  // 1. 빈 문단 HTML 태그 (<p></p>, <p>&nbsp;</p>, <p><br/></p> 등)를 태그 노출 없이 세로 여백 토큰으로 치환
  body = body.replace(/<p\b[^>]*>(?:\s|&nbsp;|&#160;|<br\s*\/?>)*<\/p>/gi, '\n\n@@ONRIVI_EMPTY_LINE@@\n\n');

  // 2. 이미 <p>로 감싸진 블록 태그 내용 추출 (이중 래핑 및 &lt;p&gt; 노출 방지)
  body = body.replace(/<p\b[^>]*>([\s\S]*?)<\/p>/gi, '$1\n\n');

  // 각주 정의 수집 ([^id]: ...)
  const footnotes = new Map();
  const linesWithoutFootnotes = [];
  for (const line of body.split('\n')) {
    const fnMatch = line.match(/^\[\^([^\]]+)\]:\s*(.+)$/);
    if (fnMatch) {
      footnotes.set(fnMatch[1].trim(), fnMatch[2].trim());
    } else {
      linesWithoutFootnotes.push(line);
    }
  }

  let hasMath = false;
  let hasSvg = false;
  const headings = [];
  const usedFootnoteIds = [];

  const renderInline = (text) => {
    let out = '';
    // 인라인 수식($...$) 보호
    const tokens = [];
    let working = String(text || '').replace(/\$([^$\n]+)\$/g, (_m, expr) => {
      hasMath = true;
      const idx = tokens.length;
      tokens.push(renderMathMl(expr, false));
      return `@@TOKEN_${idx}@@`;
    });

    // 이미지 ![alt](src)
    working = working.replace(/!\[([^\]]*)\]\(([^)\n]+)\)/g, (_m, alt, rawSrc) => {
      const idx = tokens.length;
      const trimmedSrc = String(rawSrc || '').trim().replace(/^<|>$/g, '');
      if (/^https?:\/\//i.test(trimmedSrc)) {
        ctx.warnings.push({
          code: 'REMOTE_IMAGE_BLOCKED',
          itemId: ctx.itemId,
          message: `원격 이미지는 EPUB 오프라인 표준에 따라 제외되었습니다: ${trimmedSrc}`,
        });
        tokens.push(`<span class="epub-missing-img">[원격 이미지 제외: ${escapeXml(alt || trimmedSrc)}]</span>`);
      } else {
        const resolvedRel = resolveRelativeFromFile(ctx.sourceRelPath, trimmedSrc);
        const imgHref = resolvedRel ? ctx.registerImage(resolvedRel) : null;
        if (imgHref) {
          tokens.push(`<img src="${escapeXml(imgHref)}" alt="${escapeXml(alt || '')}" />`);
        } else {
          ctx.warnings.push({
            code: 'IMAGE_NOT_FOUND',
            itemId: ctx.itemId,
            message: `이미지를 찾을 수 없습니다: ${trimmedSrc}`,
          });
          tokens.push(`<span class="epub-missing-img">[이미지 누락: ${escapeXml(alt || trimmedSrc)}]</span>`);
        }
      }
      return `@@TOKEN_${idx}@@`;
    });

    // 링크 [text](href)
    working = working.replace(/\[([^\]]+)\]\(([^)\n]+)\)/g, (_m, label, rawHref) => {
      const idx = tokens.length;
      const hrefTrim = String(rawHref || '').trim().replace(/^<|>$/g, '');
      if (/^(?:https?:|mailto:)/i.test(hrefTrim)) {
        tokens.push(`<a href="${escapeXml(hrefTrim)}">${escapeXml(label)}</a>`);
      } else if (hrefTrim.startsWith('#')) {
        tokens.push(`<a href="${escapeXml(hrefTrim)}">${escapeXml(label)}</a>`);
      } else {
        const [filePart, hashPart] = hrefTrim.split('#');
        const resolvedRel = resolveRelativeFromFile(ctx.sourceRelPath, filePart);
        const mappedXhtml = resolvedRel ? ctx.sectionHrefBySourcePath.get(resolvedRel) : null;
        if (mappedXhtml) {
          const finalHref = hashPart ? `${mappedXhtml}#${hashPart}` : mappedXhtml;
          tokens.push(`<a href="${escapeXml(finalHref)}">${escapeXml(label)}</a>`);
        } else {
          ctx.warnings.push({
            code: 'BROKEN_INTERNAL_LINK',
            itemId: ctx.itemId,
            message: `내부 링크 대상을 찾을 수 없습니다: ${hrefTrim}`,
          });
          tokens.push(`<span>${escapeXml(label)}</span>`);
        }
      }
      return `@@TOKEN_${idx}@@`;
    });

    // 각주 참조 [^id]
    working = working.replace(/\[\^([^\]]+)\]/g, (_m, fnKey) => {
      const idx = tokens.length;
      const cleanKey = String(fnKey).trim();
      const safeFnId = `${ctx.sectionId}-fn-${cleanKey.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
      const safeRefId = `${ctx.sectionId}-fnref-${cleanKey.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
      if (!usedFootnoteIds.includes(cleanKey)) usedFootnoteIds.push(cleanKey);
      tokens.push(
        `<sup><a id="${safeRefId}" epub:type="noteref" href="#${safeFnId}">[${escapeXml(cleanKey)}]</a></sup>`
      );
      return `@@TOKEN_${idx}@@`;
    });

    // 인라인 코드 `code`
    working = working.replace(/`([^`\n]+)`/g, (_m, code) => {
      const idx = tokens.length;
      tokens.push(`<code>${escapeXml(code)}</code>`);
      return `@@TOKEN_${idx}@@`;
    });

    // 인라인 <br /> 보호
    working = working.replace(/<br\s*\/?>/gi, () => {
      const idx = tokens.length;
      tokens.push('<br />');
      return `@@TOKEN_${idx}@@`;
    });

    // 인라인에 잔존하는 <p>, </p> 태그 소거 (화면에 <p> 글자 노출 방지)
    working = working.replace(/<\/?p\b[^>]*>/gi, '');

    out = escapeXml(working)
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/~~([^~]+)~~/g, '<del>$1</del>');

    out = out.replace(/@@TOKEN_(\d+)@@/g, (_m, n) => tokens[Number(n)] || '');
    return out;
  };

  const blocks = [];
  const lines = linesWithoutFootnotes;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed) {
      i++;
      continue;
    }

    // 위지윅 에디터에서 엔터로 띄운 빈 문단(<p></p>, <p><br/></p>, <p>&nbsp;</p>)의 세로 공백 1:1 보존
    if (trimmed === '@@ONRIVI_EMPTY_LINE@@' || /^<p\b[^>]*>(?:\s|&nbsp;|&#160;|<br\s*\/?>)*<\/p>$/i.test(trimmed)) {
      blocks.push('<p class="epub-empty-line"><br /></p>');
      i++;
      continue;
    }

    // 서명·발신인 정렬 블록 (<div align="left|right|center">...</div>)
    const sigOpenMatch = trimmed.match(/^<div\s+align=["'](left|right|center)["'][^>]*>$/i);
    const sigSingleMatch = trimmed.match(/^<div\s+align=["'](left|right|center)["'][^>]*>([\s\S]*?)<\/div>$/i);
    if (sigSingleMatch) {
      const alignDir = sigSingleMatch[1].toLowerCase();
      blocks.push(`<div class="epub-signature epub-signature-${alignDir}" style="text-align: ${alignDir} !important; margin: 1.2em 0;"><p style="text-align: ${alignDir} !important; text-align-last: ${alignDir} !important; text-indent: 0 !important;">${renderInline(sigSingleMatch[2].trim())}</p></div>`);
      i++;
      continue;
    }
    if (sigOpenMatch) {
      const alignDir = sigOpenMatch[1].toLowerCase();
      const sigLines = [];
      i++;
      while (i < lines.length && !/<\/div>\s*$/i.test(lines[i].trim())) {
        const inner = lines[i].trim();
        if (inner && inner !== '@@ONRIVI_EMPTY_LINE@@') {
          sigLines.push(renderInline(inner));
        }
        i++;
      }
      if (i < lines.length && /<\/div>\s*$/i.test(lines[i].trim())) i++;
      blocks.push(`<div class="epub-signature epub-signature-${alignDir}" style="text-align: ${alignDir} !important; margin: 1.2em 0;"><p style="text-align: ${alignDir} !important; text-align-last: ${alignDir} !important; text-indent: 0 !important;">${sigLines.join('<br />')}</p></div>`);
      continue;
    }

    // 수동 페이지 나누기 (<!-- pagebreak -->, \pagebreak, \newpage, <hr class="page-break" /> 등)
    if (
      /^(?:<!--\s*(?:onrivi:)?page-?break\s*-->|<!--\s*\[page-?break\]\s*-->|\\pagebreak\b|\\newpage\b|<(?:div|hr)[^>]*class=["'][^"']*page-break[^"']*["'][^>]*>[\s\S]*?(?:<\/(?:div|hr)>)?)$/i.test(trimmed)
    ) {
      blocks.push('<div class="epub-page-break" style="page-break-before: always; break-before: page; height: 0; margin: 0; padding: 0;"></div>');
      i++;
      continue;
    }

    // 블록 수식 $$ ... $$
    if (trimmed === '$$') {
      const mathLines = [];
      i++;
      while (i < lines.length && lines[i].trim() !== '$$') {
        mathLines.push(lines[i]);
        i++;
      }
      i++;
      hasMath = true;
      blocks.push(`<div class="epub-math-block">${renderMathMl(mathLines.join('\n'), true)}</div>`);
      continue;
    }

    // 코드블록 / Mermaid
    const fenceMatch = trimmed.match(/^```([a-zA-Z0-9_-]*)/);
    if (fenceMatch) {
      const lang = (fenceMatch[1] || '').toLowerCase();
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      if (lang === 'mermaid') {
        hasSvg = true;
        blocks.push(renderMermaidFallbackSvg(codeLines.join('\n')));
      } else {
        const langClass = lang ? ` class="language-${escapeXml(lang)}"` : '';
        blocks.push(`<pre class="epub-code"><code${langClass}>${escapeXml(codeLines.join('\n'))}</code></pre>`);
      }
      continue;
    }

    // 제목 h1~h6
    const hMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (hMatch) {
      const level = hMatch[1].length;
      const titleText = hMatch[2].trim();
      const headingId = `${ctx.sectionId}-h-${headings.length + 1}`;
      headings.push({ level, id: headingId, title: titleText });
      blocks.push(`<h${level} id="${headingId}">${renderInline(titleText)}</h${level}>`);
      i++;
      continue;
    }

    // 표 (Markdown pipe table)
    if (trimmed.startsWith('|') && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
      const parseRow = (rowLine) =>
        rowLine
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((cell) => cell.trim());
      const headerCells = parseRow(lines[i]);
      i += 2;
      const bodyRows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        bodyRows.push(parseRow(lines[i]));
        i++;
      }
      const thead = `<thead><tr>${headerCells.map((c) => `<th>${renderInline(c)}</th>`).join('')}</tr></thead>`;
      const tbody = `<tbody>${bodyRows
        .map((r) => `<tr>${r.map((c) => `<td>${renderInline(c)}</td>`).join('')}</tr>`)
        .join('')}</tbody>`;
      blocks.push(`<table class="epub-table">${thead}${tbody}</table>`);
      continue;
    }

    // 인용문 (다중 행 줄바꿈 및 빈 > 행 단락 보존)
    if (trimmed.startsWith('>')) {
      const qParagraphs = [[]];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        const qContent = lines[i].trim().replace(/^>\s?/, '');
        if (!qContent.trim()) {
          if (qParagraphs[qParagraphs.length - 1].length > 0) qParagraphs.push([]);
        } else {
          qParagraphs[qParagraphs.length - 1].push(renderInline(qContent));
        }
        i++;
      }
      const qHtml = qParagraphs
        .filter((p) => p.length > 0)
        .map((p) => `<p>${p.join('<br />')}</p>`)
        .join('');
      blocks.push(`<blockquote>${qHtml || '<p></p>'}</blockquote>`);
      continue;
    }

    // 순서 없는 목록 (항목 사이 빈 줄이 있는 느슨한 목록도 단일 <ul>로 유지)
    if (/^[-*+]\s+/.test(trimmed)) {
      const liItems = [];
      while (i < lines.length) {
        if (/^\s*[-*+]\s+/.test(lines[i])) {
          liItems.push(`<li>${renderInline(lines[i].trim().replace(/^[-*+]\s+/, ''))}</li>`);
          i++;
          continue;
        }
        if (!lines[i].trim()) {
          let lookahead = i + 1;
          while (lookahead < lines.length && !lines[lookahead].trim()) lookahead++;
          if (lookahead < lines.length && /^\s*[-*+]\s+/.test(lines[lookahead])) {
            i = lookahead;
            continue;
          }
        }
        break;
      }
      blocks.push(`<ul>${liItems.join('')}</ul>`);
      continue;
    }

    // 순서 있는 목록 (항목 사이 빈 줄이 있는 느슨한 목록도 단일 <ol>로 유지하여 번호 연속성 보장)
    if (/^\d+\.\s+/.test(trimmed)) {
      const firstNumMatch = trimmed.match(/^(\d+)\.\s+/);
      const startNum = firstNumMatch ? Number(firstNumMatch[1]) : 1;
      const liItems = [];
      while (i < lines.length) {
        if (/^\s*\d+\.\s+/.test(lines[i])) {
          liItems.push(`<li>${renderInline(lines[i].trim().replace(/^\d+\.\s+/, ''))}</li>`);
          i++;
          continue;
        }
        if (!lines[i].trim()) {
          let lookahead = i + 1;
          while (lookahead < lines.length && !lines[lookahead].trim()) lookahead++;
          if (lookahead < lines.length && /^\s*\d+\.\s+/.test(lines[lookahead])) {
            i = lookahead;
            continue;
          }
        }
        break;
      }
      const startAttr = startNum > 1 ? ` start="${startNum}"` : '';
      blocks.push(`<ol${startAttr}>${liItems.join('')}</ol>`);
      continue;
    }

    // 일반 문단
    const pLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('>') &&
      !lines[i].trim().startsWith('|') &&
      lines[i].trim() !== '$$' &&
      !/^[-*+]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      const lineTrim = lines[i].trim();
      if (!/^<p\b[^>]*>(?:\s|&nbsp;|<br\s*\/?>)*<\/p>$/i.test(lineTrim)) {
        pLines.push(lineTrim);
      }
      i++;
    }
    if (pLines.length === 0) continue;
    const inlineHtml = renderInline(pLines.join(' '));
    if (!inlineHtml.trim()) continue;
    // 단독 이미지 문단은 figure로 래핑
    if (/^<img\s[^>]+>$/.test(inlineHtml.trim())) {
      blocks.push(`<figure class="epub-figure">${inlineHtml}</figure>`);
    } else {
      blocks.push(`<p>${inlineHtml}</p>`);
    }
  }

  // 본문에서 참조된 각주를 EPUB 3 <aside epub:type="footnote">로 하단 출력
  if (usedFootnoteIds.length > 0) {
    const noteItems = usedFootnoteIds
      .map((fnKey) => {
        const text = footnotes.get(fnKey) || '(각주 내용 없음)';
        const safeFnId = `${ctx.sectionId}-fn-${fnKey.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
        const safeRefId = `${ctx.sectionId}-fnref-${fnKey.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
        return `<aside id="${safeFnId}" epub:type="footnote" class="epub-footnote"><p><a href="#${safeRefId}">[${escapeXml(fnKey)}]</a> ${renderInline(text)}</p></aside>`;
      })
      .join('\n');
    blocks.push(`<section class="epub-footnotes" epub:type="footnotes">\n${noteItems}\n</section>`);
  }

  return { xhtml: blocks.join('\n'), headings, hasMath, hasSvg };
}

const EPUB_BASE_CSS = `/* Onrivi Publishing EPUB 3.3 Offline-Safe Stylesheet (No remote @import) */
html, body { margin: 0; padding: 0; }
body { font-family: serif; line-height: 1.75; color: #111827; padding: 0 4%; }
h1, h2, h3, h4 { line-height: 1.35; margin: 1.4em 0 0.6em; page-break-after: avoid; break-after: avoid; }
h1 { font-size: 1.6em; border-bottom: 1px solid #cbd5e1; padding-bottom: 0.3em; }
h2 { font-size: 1.3em; }
p { margin: 0.7em 0; text-align: justify; }
blockquote { margin: 1em 0; padding: 0.6em 1em; border-left: 3px solid #1d4ed8; background-color: #f8fafc; }
pre.epub-code { background-color: #0f172a; color: #e2e8f0; padding: 0.9em 1em; border-radius: 6px; overflow-x: auto; font-family: monospace; font-size: 0.85em; line-height: 1.5; white-space: pre-wrap; word-break: break-word; }
code { font-family: monospace; font-size: 0.9em; }
table.epub-table { width: 100%; border-collapse: collapse; margin: 1em 0; font-size: 0.92em; }
table.epub-table th, table.epub-table td { border: 1px solid #cbd5e1; padding: 0.45em 0.6em; text-align: left; }
table.epub-table th { background-color: #f1f5f9; font-weight: bold; }
figure.epub-figure, figure.epub-mermaid { margin: 1.2em auto; text-align: center; break-inside: avoid; }
img, svg { max-width: 100%; height: auto; }
.epub-cover-page { text-align: center; margin: 0; padding: 0; }
.epub-cover-page img { max-width: 100%; max-height: 95vh; object-fit: contain; }
.epub-title-page { text-align: center; margin-top: 20%; }
.epub-copyright-page { margin-top: 30%; font-size: 0.9em; color: #334155; }
.epub-footnotes { margin-top: 2em; padding-top: 0.8em; border-top: 1px solid #cbd5e1; font-size: 0.88em; }
.epub-math-block { margin: 1em 0; text-align: center; }
.epub-page-break, .page-break, hr.page-break { page-break-before: always; break-before: page; height: 0; margin: 0; padding: 0; border: none; }
`;

/**
 * ========================================================================================
 * [함수명] getEpubCssForTheme - 선택한 EPUB 서식 테마와 조판 옵션(typography)에 맞는 오프라인 안전 CSS를 반환합니다.
 *
 * @param {string} theme - EPUB_THEME_PRESET 코드값
 * @param {{ fontSizePx?: number, lineHeight?: number, marginPercent?: number, textAlign?: string }} [typography] - 조판 수치 설정
 * @returns {string} EPUBCheck 호환 CSS 문자열
 * ==========================================================================================
 */
export function getEpubCssForTheme(theme, typography = {}) {
  const key = String(theme || EPUB_THEME_PRESET.EDITORIAL_SERIF).toUpperCase();
  const fontSizePx = Math.min(22, Math.max(12, Number(typography?.fontSizePx) || 16));
  const lineHeight = Math.min(2.2, Math.max(1.3, Number(typography?.lineHeight) || (key === EPUB_THEME_PRESET.TECHNICAL_CLEAN ? 1.65 : 1.75)));
  const marginPercent = Math.min(14, Math.max(0, Number(typography?.marginPercent ?? 4)));
  const rawAlign = String(typography?.textAlign || '').toLowerCase();
  const textAlign = rawAlign === 'left' || rawAlign === 'justify'
    ? rawAlign
    : key === EPUB_THEME_PRESET.EDITORIAL_SERIF
      ? 'justify'
      : 'left';

  const themeOverride =
    key === EPUB_THEME_PRESET.MODERN_SANS
      ? `body { font-family: sans-serif; color: #0f172a; }
h1 { border-bottom: 2px solid #1d4ed8; color: #1e3a8a; }`
      : key === EPUB_THEME_PRESET.TECHNICAL_CLEAN
        ? `body { font-family: sans-serif; color: #0f172a; }
h1 { border-bottom: 2px solid #0d9488; color: #0f172a; }
h2 { color: #0f766e; }
pre.epub-code { border: 1px solid #334155; font-size: 0.82em; }
table.epub-table th { background-color: #e2e8f0; }`
        : `body { font-family: serif; color: #111827; }`;

  const typoOverride = `body { font-size: ${fontSizePx}px; line-height: ${lineHeight}; padding: 0 ${marginPercent}%; }
p { text-align: ${textAlign}; }`;

  return `${EPUB_BASE_CSS}\n/* Theme: ${key} */\n${themeOverride}\n${typoOverride}\n`;
}

/**
 * ========================================================================================
 * [함수명] buildReflowableEpubArchive - book.json과 파일 조회 어댑터로 EPUB 3.3 아카이브 엔트리 맵을 생성합니다.
 *
 * @param {{ project: object, readTextFile: (relPath: string) => Promise<string>, readBinaryFile: (relPath: string) => Promise<Uint8Array|null>, modifiedIso?: string }} params
 * @returns {Promise<{ entries: Array<{ path: string, data: string|Uint8Array, store?: boolean }>, warnings: Array<object>, stats: object }>} EPUB 아카이브 엔트리 목록
 * ==========================================================================================
 */
export async function buildReflowableEpubArchive({
  project: rawProject,
  readTextFile,
  readBinaryFile,
  modifiedIso = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
}) {
  const project = validateBookProject(rawProject);
  const includedItems = project.items.filter((item) => item.included);
  if (includedItems.length === 0) {
    throw new Error('출판에 포함된 구성 항목이 없습니다.');
  }

  const warnings = [];
  const entries = [];
  const manifestItems = [];
  const spineRefs = [];
  const navEntries = [];
  const imageRegistry = new Map(); // normalizedRelPath -> { id, hrefFromOebps, hrefFromText, mime, isCover }
  const imageBinaries = [];

  // 1. 각 구성 항목의 출력 XHTML 파일명 사전 매핑 (파일 간 내부 링크 재매핑용)
  const sectionHrefBySourcePath = new Map();
  const itemMetaList = includedItems.map((item, idx) => {
    const secId = `sec_${String(idx + 1).padStart(3, '0')}`;
    const fileName = `${secId}.xhtml`;
    const sourceRel = item.source === BOOK_ITEM_SOURCE.MANUAL ? (item.customPath || item.path) : item.path;
    if (sourceRel) {
      sectionHrefBySourcePath.set(normalizeRelativePath(sourceRel), fileName);
    }
    return { item, secId, fileName, sourceRel };
  });

  // 이미지 등록 헬퍼 (동기 호출 가능하도록 큐에 기록 후 아래에서 바이너리 일괄 로드)
  const pendingImageLoads = [];
  const registerImage = (relPath, isCover = false) => {
    const cleanRel = normalizeRelativePath(relPath);
    if (!cleanRel) return null;
    const existing = imageRegistry.get(cleanRel);
    if (existing) {
      if (isCover) existing.isCover = true;
      return existing.hrefFromText;
    }
    const { ext, mime } = mimeForImageExt(cleanRel);
    const imgIdx = imageRegistry.size + 1;
    const id = isCover ? 'cover-image' : `img_${String(imgIdx).padStart(3, '0')}`;
    const targetName = isCover ? `cover.${ext}` : `img_${String(imgIdx).padStart(3, '0')}.${ext}`;
    const record = {
      id,
      sourceRel: cleanRel,
      hrefFromOebps: `images/${targetName}`,
      hrefFromText: `../images/${targetName}`,
      mime,
      ext,
      isCover,
      loaded: false,
    };
    imageRegistry.set(cleanRel, record);
    pendingImageLoads.push(record);
    return record.hrefFromText;
  };

  // 2. mimetype (무압축 STORE, 아카이브 1번째 엔트리) 및 META-INF/container.xml
  entries.push({ path: 'mimetype', data: 'application/epub+zip', store: true });
  entries.push({
    path: 'META-INF/container.xml',
    data: `<?xml version="1.0" encoding="utf-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`,
  });

  const lang = escapeXml(project.metadata.language || 'ko');
  const wrapXhtml = (titleText, bodyHtml, extraType = '') => `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${lang}" lang="${lang}">
  <head>
    <meta charset="utf-8" />
    <title>${escapeXml(titleText)}</title>
    <link rel="stylesheet" type="text/css" href="../styles/style.css" />
  </head>
  <body>
    <section${extraType ? ` epub:type="${extraType}"` : ''}>
${bodyHtml}
    </section>
  </body>
</html>`;

  // 3. 각 구성 항목별 XHTML 생성
  for (const { item, secId, fileName, sourceRel } of itemMetaList) {
    let bodyHtml = '';
    let hasMath = false;
    let hasSvg = false;
    const itemTitle = item.title || project.metadata.title;

    if (item.type === BOOK_ITEM_TYPE.COVER) {
      if (item.imagePath) {
        const href = registerImage(item.imagePath, true);
        bodyHtml = `<div class="epub-cover-page"><img src="${escapeXml(href)}" alt="${escapeXml(project.metadata.title)}" /></div>`;
      } else {
        bodyHtml = `<div class="epub-title-page"><h1>${escapeXml(project.metadata.title)}</h1></div>`;
      }
      navEntries.push({ title: item.title || '표지', href: fileName });
    } else if (item.type === BOOK_ITEM_TYPE.TITLE_PAGE && item.source === BOOK_ITEM_SOURCE.AUTO) {
      const authorsLine = project.metadata.authors.length ? `<p>${escapeXml(project.metadata.authors.join(', '))}</p>` : '';
      const subLine = project.metadata.subtitle ? `<p>${escapeXml(project.metadata.subtitle)}</p>` : '';
      const pubLine = project.metadata.publisher ? `<p>${escapeXml(project.metadata.publisher)}</p>` : '';
      bodyHtml = `<div class="epub-title-page"><h1>${escapeXml(project.metadata.title)}</h1>${subLine}${authorsLine}${pubLine}</div>`;
      navEntries.push({ title: item.title || '속표지', href: fileName });
    } else if (item.type === BOOK_ITEM_TYPE.COPYRIGHT && item.source === BOOK_ITEM_SOURCE.AUTO) {
      const m = project.metadata;
      const editionLabel = m.editionPrint || '초판 1쇄';
      const isbnFull = [m.isbn, m.isbnAddCode].filter(Boolean).join(' ');
      const rows = [
        `${m.title}${m.subtitle ? ` — ${m.subtitle}` : ''}`,
        m.copyrightNotice || '',
        m.printedDate ? `${editionLabel} ${m.printedDate} 찍음` : '',
        m.publishedDate ? `${editionLabel} ${m.publishedDate} 펴냄` : '',
        m.authors.length ? `지은이 | ${m.authors.join(', ')}` : '',
        m.publisherPerson ? `펴낸이 | ${m.publisherPerson}` : '',
        m.printerBinder ? `인쇄·제본 | ${m.printerBinder}` : '',
        m.publisher ? `펴낸곳 | ${m.publisher}` : '',
        m.registrationNo ? `출판등록 | ${m.registrationNo}` : '',
        m.publisherAddress ? `주소 | ${m.publisherAddress}` : '',
        m.publisherPhone ? `전화 | ${m.publisherPhone}` : '',
        m.publisherFax ? `팩스 | ${m.publisherFax}` : '',
        isbnFull ? `ISBN ${isbnFull}` : '',
        m.price ? `값 ${m.price}` : '',
        m.rightsNote || '이 저작물의 내용을 쓰고자 할 때는 저작권자와 출판사의 허락을 받아야 합니다.',
      ].filter(Boolean);
      bodyHtml = `<div class="epub-copyright-page"><h2>판권 정보</h2>${rows.map((r) => `<p>${escapeXml(r)}</p>`).join('')}</div>`;
      navEntries.push({ title: item.title || '판권지', href: fileName });
    } else {
      const mdText = sourceRel ? await readTextFile(sourceRel) : `# ${itemTitle}\n`;
      const converted = markdownToXhtml(mdText, {
        sectionId: secId,
        itemId: item.id,
        sourceRelPath: sourceRel || `${item.id}.md`,
        sectionHrefBySourcePath,
        registerImage,
        warnings,
      });
      bodyHtml = converted.xhtml;
      hasMath = converted.hasMath;
      hasSvg = converted.hasSvg;
      if (converted.headings.length > 0) {
        navEntries.push({
          title: item.title || converted.headings[0].title,
          href: `${fileName}#${converted.headings[0].id}`,
        });
      } else {
        navEntries.push({ title: itemTitle, href: fileName });
      }
    }

    const epubType =
      item.type === BOOK_ITEM_TYPE.COVER
        ? 'cover'
        : item.type === BOOK_ITEM_TYPE.TITLE_PAGE
          ? 'titlepage'
          : item.type === BOOK_ITEM_TYPE.COPYRIGHT
            ? 'copyright-page'
            : item.type === BOOK_ITEM_TYPE.PREFACE
              ? 'preface'
              : item.type === BOOK_ITEM_TYPE.APPENDIX
                ? 'appendix'
                : 'bodymatter chapter';

    entries.push({ path: `OEBPS/text/${fileName}`, data: wrapXhtml(itemTitle, bodyHtml, epubType) });

    const props = [];
    if (hasMath) props.push('mathml');
    if (hasSvg) props.push('svg');
    const propsAttr = props.length > 0 ? ` properties="${props.join(' ')}"` : '';
    manifestItems.push(`<item id="${secId}" href="text/${fileName}" media-type="application/xhtml+xml"${propsAttr}/>`);
    spineRefs.push(`<itemref idref="${secId}"/>`);
  }

  // 4. 참조된 이미지 바이너리 일괄 패키징
  let coverImageId = '';
  for (const imgRec of pendingImageLoads) {
    const bytes = await readBinaryFile(imgRec.sourceRel);
    if (!bytes) {
      warnings.push({
        code: 'IMAGE_BINARY_MISSING',
        message: `이미지 바이너리를 읽지 못했습니다: ${imgRec.sourceRel}`,
      });
      continue;
    }
    imgRec.loaded = true;
    imageBinaries.push(imgRec);
    entries.push({
      path: `OEBPS/${imgRec.hrefFromOebps}`,
      data: bytes,
      store: imgRec.ext !== 'svg',
    });
    const coverAttr = imgRec.isCover ? ' properties="cover-image"' : '';
    if (imgRec.isCover) coverImageId = imgRec.id;
    manifestItems.push(`<item id="${imgRec.id}" href="${imgRec.hrefFromOebps}" media-type="${imgRec.mime}"${coverAttr}/>`);
  }

  // 5. 스타일시트 (선택 테마·조판 수치 반영, 원격 @import 없음)
  const themedCss = getEpubCssForTheme(project.profiles?.epubTheme, project.profiles?.typography);
  entries.push({ path: 'OEBPS/styles/style.css', data: themedCss });
  manifestItems.push(`<item id="style" href="styles/style.css" media-type="text/css"/>`);

  // 6. EPUB 3 Nav 문서 (최소 1개 <li> 보장 -> RSC-005 원천 차단)
  const safeNav = navEntries.length > 0 ? navEntries : [{ title: project.metadata.title, href: itemMetaList[0].fileName }];
  const navLis = safeNav.map((n) => `        <li><a href="${escapeXml(n.href)}">${escapeXml(n.title)}</a></li>`).join('\n');
  const navXhtml = `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${lang}" lang="${lang}">
  <head>
    <meta charset="utf-8" />
    <title>목차</title>
    <link rel="stylesheet" type="text/css" href="../styles/style.css" />
  </head>
  <body>
    <nav epub:type="toc" id="toc">
      <h1>목차</h1>
      <ol>
${navLis}
      </ol>
    </nav>
  </body>
</html>`;
  entries.push({ path: 'OEBPS/text/nav.xhtml', data: navXhtml });
  manifestItems.push(`<item id="nav" href="text/nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>`);

  // 7. EPUB 2 호환 toc.ncx
  const ncxPoints = safeNav
    .map(
      (n, idx) => `    <navPoint id="navPoint-${idx + 1}" playOrder="${idx + 1}">
      <navLabel><text>${escapeXml(n.title)}</text></navLabel>
      <content src="text/${escapeXml(n.href)}"/>
    </navPoint>`
    )
    .join('\n');
  const tocNcx = `<?xml version="1.0" encoding="utf-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="${escapeXml(project.metadata.identifier)}"/>
    <meta name="dtb:depth" content="1"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle><text>${escapeXml(project.metadata.title)}</text></docTitle>
  <navMap>
${ncxPoints}
  </navMap>
</ncx>`;
  entries.push({ path: 'OEBPS/toc.ncx', data: tocNcx });
  manifestItems.push(`<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>`);

  // 8. OEBPS/content.opf
  const creatorsXml =
    project.metadata.authors.length > 0
      ? project.metadata.authors
          .map(
            (a, idx) =>
              `    <dc:creator id="creator_${idx + 1}">${escapeXml(a)}</dc:creator>\n    <meta refines="#creator_${idx + 1}" property="role" scheme="marc:relators">aut</meta>`
          )
          .join('\n')
      : `    <dc:creator id="creator_1">Onrivi Author</dc:creator>`;
  const publisherXml = project.metadata.publisher
    ? `\n    <dc:publisher>${escapeXml(project.metadata.publisher)}</dc:publisher>`
    : '';
  const isbnXml = project.metadata.isbn
    ? `\n    <dc:identifier id="isbn-id">urn:isbn:${escapeXml(project.metadata.isbn)}</dc:identifier>`
    : '';
  const coverMetaXml = coverImageId ? `\n    <meta name="cover" content="${coverImageId}"/>` : '';

  const contentOpf = `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="BookId" version="3.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="BookId">${escapeXml(project.metadata.identifier)}</dc:identifier>${isbnXml}
    <dc:title>${escapeXml(project.metadata.title)}</dc:title>
    <dc:language>${lang}</dc:language>
${creatorsXml}${publisherXml}
    <meta property="dcterms:modified">${escapeXml(modifiedIso)}</meta>${coverMetaXml}
  </metadata>
  <manifest>
    ${manifestItems.join('\n    ')}
  </manifest>
  <spine toc="ncx">
    ${spineRefs.join('\n    ')}
  </spine>
</package>`;
  entries.push({ path: 'OEBPS/content.opf', data: contentOpf });

  return {
    entries,
    warnings,
    stats: {
      sectionCount: itemMetaList.length,
      imageCount: imageBinaries.length,
      hasCoverImage: Boolean(coverImageId),
      navCount: safeNav.length,
    },
  };
}

/**
 * ========================================================================================
 * [함수명] validateEpubEntries - 생성된 EPUB 3.3 엔트리 목록에 대해 핵심 규격 위반 사항을 정적 검사합니다.
 *
 * @param {Array<{ path: string, data: string|Uint8Array, store?: boolean }>} entries - 아카이브 엔트리 배열
 * @returns {{ ok: boolean, errors: string[], warnings: string[] }} 구조 검사 결과
 * ==========================================================================================
 */
export function validateEpubEntries(entries) {
  const errors = [];
  const warnings = [];
  const byPath = new Map(entries.map((e) => [e.path, e]));

  if (!entries[0] || entries[0].path !== 'mimetype' || entries[0].data !== 'application/epub+zip' || !entries[0].store) {
    errors.push('mimetype은 아카이브 첫 번째 엔트리이며 무압축(STORE)이어야 합니다.');
  }
  if (!byPath.has('META-INF/container.xml')) {
    errors.push('META-INF/container.xml이 누락되었습니다.');
  }
  const opf = byPath.get('OEBPS/content.opf');
  if (!opf || typeof opf.data !== 'string') {
    errors.push('OEBPS/content.opf가 누락되었습니다.');
  } else {
    const hrefMatches = [...opf.data.matchAll(/<item\s[^>]*href="([^"]+)"/g)];
    for (const m of hrefMatches) {
      const fullPath = `OEBPS/${m[1]}`;
      if (!byPath.has(fullPath)) {
        errors.push(`content.opf 매니페스트에 선언된 리소스가 누락되었습니다: ${fullPath}`);
      }
    }
  }
  const nav = byPath.get('OEBPS/text/nav.xhtml');
  if (!nav || typeof nav.data !== 'string' || !/<li[\s>]/.test(nav.data)) {
    errors.push('OEBPS/text/nav.xhtml에 최소 1개 이상의 목차 항목(<li>)이 필요합니다.');
  }
  const css = byPath.get('OEBPS/styles/style.css');
  if (css && typeof css.data === 'string' && /@import\s+url\s*\(\s*['"]?https?:/i.test(css.data)) {
    errors.push('style.css에 원격 @import url(https://...) 참조가 포함되어 있습니다 (EPUBCheck RSC-006).');
  }
  for (const e of entries) {
    if (e.path.endsWith('.xhtml') && typeof e.data === 'string' && /<script[\s>]/i.test(e.data)) {
      errors.push(`XHTML 파일에 허용되지 않는 <script> 태그가 포함되어 있습니다: ${e.path}`);
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}
