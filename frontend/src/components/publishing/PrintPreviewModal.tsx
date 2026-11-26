// ====================================================================
// 📊 [OMD-PUB-UI-0004] frontend/src/components/publishing/PrintPreviewModal.tsx
// 🎭 역할(Role) : Manager / Modal (종이책 인쇄 내지·표지 HTML 실시간 미리보기 모달)
// 🎯 @KICK  : 조판된 내지 HTML 및 책등 표지 HTML을 앱 내부 모달에서 확대/축소 및 페이지 규격에 맞추어 인쇄 시뮬레이션 표시
// 🛡️ @GUARD : Rule 1(단일 주석 관리), Rule 6(Modern Technical Editorial), Rule 8(고대비 시인성), iframe 격리
// 🚨 @PATCH : 2026-11-21 — [인쇄 미리보기 일치] PDF가 생성된 경우 별도 HTML 분할 보기 전환을 제거하고 실제 출력 PDF를 미리보기 기준으로 고정
// 🚨 @PATCH : 2026-11-21 — [인쇄 미리보기 = 실제 생성 PDF 100% 일치화]: pdfPath 존재 시 readPdfBase64 IPC로 실제 PDF Blob을 우선 렌더링해 미리보기와 실제 출력 PDF의 페이지 분할을 100% 일치시키고, 필요 시 HTML 시뮬레이션으로 전환 토글 제공
// 🚨 @PATCH : 2026-11-20 — [독립 창으로 보기 버튼 제거]: 인앱 Paged.js 미리보기 및 PDF 파일 열기로 UI 단순화
// 🚨 @PATCH : 2026-11-20 — [Paged.js 완료 후 용지 카드 스타일 후주입 및 즉시 배율 제어]: Paged.js가 head 스타일을 재작성하며 화면 배경/테두리를 제거하던 결함을 해결하기 위해 preview() 완료 직후 회색 배경·용지 카드 테두리·그림자 및 끝줄 정렬 보정을 주입
// 🚨 @PATCH : 2026-11-20 — [Paged.js 기반 실제 쪽 단위 인쇄 미리보기 구현]: 내지 HTML 미리보기 iframe에 /pagedjs/paged.polyfill.js 및 화면 용지 카드 스타일을 주입하여 1쪽·2쪽·3쪽이 실제 물리 규격과 대칭 여백으로 분리되어 보이도록 개선
// 🚨 @PATCH : 2026-11-20 — [단계 4 출판 검증 및 UI 완성] 종이책 인쇄 내지/표지 실시간 시각적 검증 전용 인앱 모달 구현
// 🔗 @CALLS : /pagedjs/paged.polyfill.js
// ====================================================================
'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';

interface PrintPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  htmlContent: string;
  pdfPath?: string;
  onOpenPdf?: (path: string) => void;
}

/**
 * ========================================================================================
 * [컴포넌트명] PrintPreviewModal - 종이책 인쇄 규격(신국판/A5/B5/표지)을 실제 인쇄 비율로 시뮬레이션하는 미리보기 모달
 *
 * @param {PrintPreviewModalProps} props
 * @returns {JSX.Element | null}
 * ==========================================================================================
 */
export default function PrintPreviewModal({
  isOpen,
  onClose,
  title,
  htmlContent,
  pdfPath,
  onOpenPdf,
}: PrintPreviewModalProps) {
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [viewMode, setViewMode] = useState<'PDF' | 'HTML'>('PDF');
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string>('');
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // 실제 생성된 PDF 파일을 Blob URL로 로드하여 인앱 미리보기와 실제 PDF를 100% 일치시킴
  useEffect(() => {
    let active = true;
    let createdUrl = '';
    if (!isOpen || !pdfPath || !window.publishingAPI?.readPdfBase64) {
      setPdfBlobUrl('');
      setViewMode('HTML');
      return;
    }
    void window.publishingAPI
      .readPdfBase64(pdfPath)
      .then((res) => {
        if (!active) return;
        if (res?.ok && res.base64) {
          const binary = atob(res.base64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
          }
          const blob = new Blob([bytes], { type: 'application/pdf' });
          createdUrl = URL.createObjectURL(blob);
          setPdfBlobUrl(createdUrl);
          setViewMode('PDF');
        } else {
          setPdfBlobUrl('');
          setViewMode('HTML');
        }
      })
      .catch(() => {
        if (!active) return;
        setPdfBlobUrl('');
        setViewMode('HTML');
      });
    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [isOpen, pdfPath]);

  // 배율 변경 시 Paged.js 재실행 없이 즉시 zoom 적용
  useEffect(() => {
    try {
      const doc = iframeRef.current?.contentDocument;
      const pagesEl = doc?.querySelector<HTMLElement>('.pagedjs_pages');
      if (pagesEl) {
        pagesEl.style.setProperty('zoom', `${zoomLevel}%`, 'important');
      }
    } catch {}
  }, [zoomLevel]);

  // 내지 인쇄 HTML일 경우 Paged.js 폴리필 및 쪽 카드 화면 스타일을 주입해 실제 쪽 단위로 분리 렌더링
  // (Paged.js가 head 스타일을 재작성하므로 화면 카드 스타일은 preview() 완료 직후 후주입)
  const paginatedHtml = useMemo(() => {
    if (!htmlContent) return '';
    const isInsideBook = htmlContent.includes('@page') && !htmlContent.includes('cover-spread');
    if (!isInsideBook || htmlContent.includes('paged.polyfill.js')) return htmlContent;
    const baseHref = typeof window !== 'undefined' ? window.location.origin : '';
    const pagedInject = `
  <base href="${baseHref}/" />
  <script>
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
  </script>
  <script src="/pagedjs/paged.polyfill.js"></script>
  <script>
    window.addEventListener('DOMContentLoaded', function () {
      var fallbackBody = document.body.innerHTML;
      var applyScreenSheetStyles = function () {
        var existing = document.getElementById('onrivi-pagedjs-screen-style');
        if (existing) existing.remove();
        var s = document.createElement('style');
        s.id = 'onrivi-pagedjs-screen-style';
        s.textContent = [
          'html, body { background: #cbd5e1 !important; margin: 0 !important; padding: 0 !important; text-align: left !important; }',
          '.pagedjs_pages { display: flex !important; flex-direction: column !important; align-items: center !important; gap: 28px !important; padding: 32px 16px 56px !important; box-sizing: border-box !important; }',
          '.pagedjs_page { background: #ffffff !important; border: 1px solid #94a3b8 !important; box-shadow: 0 12px 32px rgba(15, 23, 42, 0.25) !important; border-radius: 3px !important; overflow: hidden !important; flex-shrink: 0 !important; }',
          '.pagedjs_page p, .pagedjs_page h1, .pagedjs_page h2, .pagedjs_page h3, .pagedjs_page h4, .pagedjs_page h5, .pagedjs_page h6 { text-align-last: left !important; word-break: normal !important; }'
        ].join('\\n');
        document.head.appendChild(s);
      };
      var runPaged = async function () {
        try {
          if (!window.PagedPolyfill || typeof window.PagedPolyfill.preview !== 'function') return;
          // 외부 Google Fonts 링크를 Paged.js CSS 파서가 fetch하다 CORS 실패하지 않도록 임시 분리 후 복원
          var extLinks = Array.from(document.querySelectorAll('link[rel="stylesheet"]'));
          extLinks.forEach(function (el) { el.setAttribute('data-onrivi-ext-font', 'true'); el.remove(); });
          await window.PagedPolyfill.preview();
          extLinks.forEach(function (el) { document.head.appendChild(el); });
          applyScreenSheetStyles();
          if (!document.querySelector('.pagedjs_page')) {
            document.body.innerHTML = fallbackBody;
          }
        } catch (err) {
          console.error('[PrintPreviewModal] Paged.js 페이지 분할 오류 (원본 폴백):', err);
          document.body.innerHTML = fallbackBody;
        }
      };
      setTimeout(runPaged, 30);
    });
  </script>
</head>`;
    return htmlContent.includes('</head>')
      ? htmlContent.replace('</head>', pagedInject)
      : `${pagedInject}\n${htmlContent}`;
  }, [htmlContent]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
    >
      <div className="relative w-full max-w-5xl h-[88vh] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-300 dark:border-slate-800 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* 상단 툴바 */}
        <div className="h-14 px-5 border-b border-[#e2e8f0] dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-base font-extrabold text-[#1d4ed8] dark:text-blue-400">
              📄 인쇄 미리보기
            </span>
            <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300 px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900">
              {title}
            </span>
          </div>

          <div className="flex items-center gap-2">

            {/* 확대/축소 컨트롤 (HTML 시뮬레이션 모드용) */}
            {viewMode === 'HTML' && (
              <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg p-0.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setZoomLevel((z) => Math.max(50, z - 15))}
                  className="px-2 py-1 text-zinc-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded"
                  title="축소"
                >
                  -
                </button>
                <span className="font-mono px-2 text-zinc-800 dark:text-zinc-200 min-w-[46px] text-center">
                  {zoomLevel}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoomLevel((z) => Math.min(180, z + 15))}
                  className="px-2 py-1 text-zinc-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded"
                  title="확대"
                >
                  +
                </button>
              </div>
            )}

            {pdfPath && onOpenPdf && (
              <button
                type="button"
                onClick={() => onOpenPdf(pdfPath)}
                className="px-3 py-1.5 rounded-lg bg-[#1d4ed8] hover:bg-blue-800 text-white text-xs font-bold transition-colors cursor-pointer"
                title="시스템 기본 PDF 리더로 열기"
              >
                📄 PDF 파일 열기
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-sm font-bold transition-colors cursor-pointer ml-1"
              title="닫기"
            >
              ✕
            </button>
          </div>
        </div>

        {/* 미리보기 컨텐츠 뷰어 (실제 생성 PDF 우선 표시 -> HTML 시뮬레이션 폴백) */}
        <div className="flex-1 min-h-0 bg-slate-300 dark:bg-slate-950 overflow-hidden flex items-stretch justify-center">
          {viewMode === 'PDF' && pdfBlobUrl ? (
            <iframe
              title="실제 인쇄 PDF 미리보기"
              src={pdfBlobUrl}
              className="w-full h-full border-none bg-slate-300"
            />
          ) : (
            <iframe
              ref={iframeRef}
              title="인쇄 규격 미리보기"
              srcDoc={paginatedHtml}
              sandbox="allow-scripts allow-same-origin"
              className="w-full h-full border-none bg-slate-300"
            />
          )}
        </div>

        {/* 하단 상태바 */}
        <div className="h-10 px-5 border-t border-[#e2e8f0] dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400 shrink-0">
          <span>
            {viewMode === 'PDF' && pdfBlobUrl
              ? '실제 출력된 인쇄용 PDF를 100% 동일하게 표시하고 있습니다.'
              : '인쇄 용지 규격 및 대칭 제본 여백이 반영된 HTML 시뮬레이션입니다.'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-100 text-xs font-bold text-zinc-700 dark:text-zinc-300 cursor-pointer"
          >
            닫기 (Esc)
          </button>
        </div>
      </div>
    </div>
  );
}
