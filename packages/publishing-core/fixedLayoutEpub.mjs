// ====================================================================
// 📊 [OMD-PUB-CORE-0004] packages/publishing-core/fixedLayoutEpub.mjs
// 🎭 역할(Role) : Pure Core (고정형 EPUB 3.3 Pre-paginated 및 펼침면 패키지 빌더)
// 🎯 @KICK  : 좌측 이미지·우측 설명 펼침면(:::scene)을 EPUB 3.3 표준 pre-paginated 메타데이터, page-spread-left/right 및 고정 Viewport로 패키징
// 🛡️ @GUARD : Rule 1(단일 주석 관리), Rule 2(코드값 대문자 통일), 외부 런타임(Node/Electron/DOM) 의존 0개
// 🚨 @PATCH : 2026-11-20 — [단계 4 고정형 EPUB 신설] EPUB 3.3 고정 레이아웃(pre-paginated) OPF 메타데이터, Spine 펼침 힌트, 고정 Viewport XHTML 패키저 구현
// 🔗 @CALLS : ./spreadModel.mjs, ./epubBuilder.mjs
// ====================================================================

import {
  parseSpreadScenes,
  buildSpreadPages,
  renderSpreadPageXhtml,
  SPREAD_ROLE,
  SPREAD_PAGE_TYPE,
} from './spreadModel.mjs';
import {
  escapeXml,
  mimeForImageExt,
} from './epubBuilder.mjs';

function normalizePathPosix(p) {
  if (!p) return '';
  return p.replace(/\\/g, '/').replace(/^\/+/g, '');
}

/**
 * ========================================================================================
 * [함수명] buildFixedLayoutEpubPackage - 도서 프로젝트를 EPUB 3.3 고정 레이아웃(pre-paginated) 규격 엔트리로 컴파일합니다.
 *
 * @param {object} params
 * @param {object} params.project - book.json 도서 모델 객체
 * @param {(relativePath: string) => Promise<Uint8Array|Buffer|null>} params.readBinaryFile - 파일 바이너리 로더
 * @param {(relativePath: string) => Promise<string|null>} params.readTextFile - 마크다운 텍스트 로더
 * @param {object} [params.options]
 * @param {number} [params.options.widthMm=152] - 고정 페이지 너비 (mm, 기본 신국판)
 * @param {number} [params.options.heightMm=225] - 고정 페이지 높이 (mm, 기본 신국판)
 * @returns {Promise<{ entries: Array<{ path: string, data: string|Uint8Array, store?: boolean }>, warnings: Array<{ code: string, message: string }>, stats: object }>}
 * ==========================================================================================
 */
export async function buildFixedLayoutEpubPackage({
  project,
  readBinaryFile,
  readTextFile,
  options = {},
}) {
  const { widthMm = 152, heightMm = 225 } = options;
  const warnings = [];
  const entries = [];

  // 1. mimetype (무압축 0번 바이트)
  entries.push({
    path: 'mimetype',
    data: 'application/epub+zip',
    store: true,
  });

  // 2. META-INF/container.xml
  entries.push({
    path: 'META-INF/container.xml',
    data: `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`,
  });

  const includedItems = (project.items || []).filter((i) => i.included !== false);
  const allScenes = [];

  // 도서 구성 항목 중 원고 마크다운을 순차 수집
  for (const item of includedItems) {
    if (item.type === 'COVER') continue; // 표지는 전면 표지에서 처리
    const relPath = item.source === 'MANUAL' ? item.customPath || item.path : item.path;
    if (!relPath) continue;

    const rawMd = await readTextFile(relPath);
    if (!rawMd) continue;

    const scenes = parseSpreadScenes(rawMd);
    for (const sc of scenes) {
      allScenes.push({
        ...sc,
        itemId: item.id,
        itemTitle: item.title,
      });
    }
  }

  // 2-Page 물리 페이지 생성 (1쪽은 표지/속표지 고려, 2쪽부터 좌측 이미지로 시작)
  const spreadPages = buildSpreadPages(allScenes, {
    startPageNumber: 2,
    ensureLeftStart: true,
  });

  const manifestItems = [];
  const spineRefs = [];
  const navEntries = [];
  const pendingImageLoads = new Map();

  // 각 물리 페이지를 XHTML로 변환
  for (let idx = 0; idx < spreadPages.length; idx++) {
    const page = spreadPages[idx];
    const pageId = `page-${page.pageNumber}`;
    const fileName = `page_${String(page.pageNumber).padStart(3, '0')}.xhtml`;

    // 이미지 경로 처리
    let mappedImageHref = '';
    if (page.type === SPREAD_PAGE_TYPE.IMAGE && page.imageSrc) {
      const cleanSrc = page.imageSrc.trim();
      if (/^(?:https?:|data:)/i.test(cleanSrc)) {
        warnings.push({
          code: 'REMOTE_IMAGE_EXCLUDED',
          message: `원격 이미지는 고정형 EPUB 오프라인 사양에서 제외됩니다: ${cleanSrc}`,
        });
      } else {
        const normRel = normalizePathPosix(cleanSrc);
        const imgId = `img-${pendingImageLoads.size + 1}`;
        const { mime, ext } = mimeForImageExt(normRel);
        const oebpsHref = `images/${imgId}.${ext}`;
        pendingImageLoads.set(normRel, { id: imgId, sourceRel: normRel, oebpsHref, mime, ext });
        mappedImageHref = `../${oebpsHref}`;
      }
    }

    const renderedXhtml = renderSpreadPageXhtml({
      page: {
        ...page,
        imageSrc: mappedImageHref || page.imageSrc,
      },
      widthMm,
      heightMm,
      typography: {
        fontSizePt: 10.5,
        lineHeight: 1.75,
        fontFamily: project.profiles?.epubTheme === 'EDITORIAL_SERIF' ? 'serif' : 'sans-serif',
      },
    });

    entries.push({
      path: `OEBPS/text/${fileName}`,
      data: renderedXhtml,
    });

    // Spine 펼침면 속성 (좌측: page-spread-left, 우측: page-spread-right)
    const spreadProp = page.role === SPREAD_ROLE.LEFT ? 'page-spread-left' : 'page-spread-right';
    manifestItems.push(`<item id="${pageId}" href="text/${fileName}" media-type="application/xhtml+xml"/>`);
    spineRefs.push(`<itemref idref="${pageId}" properties="${spreadProp}"/>`);

    if (page.role === SPREAD_ROLE.LEFT && page.sceneIndex >= 0) {
      navEntries.push({
        title: `장면 ${page.sceneIndex + 1} (${page.pageNumber}–${page.pageNumber + 1}쪽)`,
        href: fileName,
      });
    }
  }

  // 참조된 이미지 바이너리 패키징
  for (const imgRec of pendingImageLoads.values()) {
    const bytes = await readBinaryFile(imgRec.sourceRel);
    if (!bytes) {
      warnings.push({
        code: 'IMAGE_BINARY_MISSING',
        message: `이미지 바이너리를 찾을 수 없습니다: ${imgRec.sourceRel}`,
      });
      continue;
    }
    entries.push({
      path: `OEBPS/${imgRec.oebpsHref}`,
      data: bytes,
      store: imgRec.ext !== 'svg',
    });
    manifestItems.push(`<item id="${imgRec.id}" href="${imgRec.oebpsHref}" media-type="${imgRec.mime}"/>`);
  }

  // EPUB 3 Nav 문서
  const safeNav = navEntries.length > 0 ? navEntries : [{ title: project.metadata.title, href: 'page_002.xhtml' }];
  const navLis = safeNav.map((n) => `        <li><a href="${escapeXml(n.href)}">${escapeXml(n.title)}</a></li>`).join('\n');
  const lang = project.metadata.language || 'ko';

  const navXhtml = `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${lang}" lang="${lang}">
<head>
  <meta charset="utf-8" />
  <title>목차</title>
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

  // EPUB 2 호환 toc.ncx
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
    <meta name="dtb:totalPageCount" content="${spreadPages.length}"/>
    <meta name="dtb:maxPageNumber" content="${spreadPages.length + 1}"/>
  </head>
  <docTitle><text>${escapeXml(project.metadata.title)}</text></docTitle>
  <navMap>
${ncxPoints}
  </navMap>
</ncx>`;
  entries.push({ path: 'OEBPS/toc.ncx', data: tocNcx });
  manifestItems.push(`<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>`);

  // OEBPS/content.opf (고정 레이아웃 메타데이터 핵심 포함)
  const modifiedIso = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const creatorsXml =
    (project.metadata.authors || []).length > 0
      ? project.metadata.authors
          .map(
            (a, idx) =>
              `    <dc:creator id="creator_${idx + 1}">${escapeXml(a)}</dc:creator>\n    <meta refines="#creator_${idx + 1}" property="role" scheme="marc:relators">aut</meta>`
          )
          .join('\n')
      : `    <dc:creator id="creator_1">Onrivi Author</dc:creator>`;

  const contentOpf = `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="BookId" version="3.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="BookId">${escapeXml(project.metadata.identifier)}</dc:identifier>
    <dc:title>${escapeXml(project.metadata.title)}</dc:title>
    <dc:language>${lang}</dc:language>
${creatorsXml}
    <meta property="dcterms:modified">${escapeXml(modifiedIso)}</meta>
    <!-- 고정 레이아웃(Pre-paginated) 표준 메타데이터 -->
    <meta property="rendition:layout">pre-paginated</meta>
    <meta property="rendition:orientation">auto</meta>
    <meta property="rendition:spread">auto</meta>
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
      pageCount: spreadPages.length,
      sceneCount: allScenes.length,
      imageCount: pendingImageLoads.size,
      navCount: safeNav.length,
    },
  };
}
