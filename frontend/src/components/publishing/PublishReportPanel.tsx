// ====================================================================
// 📊 [OMD-PUB-UI-0008] frontend/src/components/publishing/PublishReportPanel.tsx
// 🎭 역할(Role) : Panel (우측 사전 검사·EPUB/PDF 출판 결과 및 최근 출력물 전용 패널)
// 🎯 @KICK  : 사전 검사·EPUB·종이책 PDF 생성 트리거 발생 시 자동 표시되어 결과 리포트 및 생성 파일 열기 제공
// 🛡️ @GUARD : Rule 1(단일 주석 관리), Rule 3(역할 분리), Rule 6(Modern Technical Editorial), Rule 8(고대비 시인성)
// 🚨 @PATCH : 2026-11-21 — [조판 패널 분리 신설] 사전 검사·EPUB·PDF 생성 결과를 독립 패널로 분리하고 작업 실행 시 자동 노출 지원
// ====================================================================
'use client';

import React from 'react';
import type { RecentPublishOutputs } from './TypesettingPanel';

interface PublishReportPanelProps {
  statusLines: string[];
  recentOutputs?: RecentPublishOutputs;
  onOpenFile?: (path: string) => void;
  onOpenPrintPreview?: (kind: 'INSIDE' | 'COVER') => void;
  onOpenOutputFolder?: () => void;
  onClose?: () => void;
}

/**
 * ========================================================================================
 * [컴포넌트명] PublishReportPanel - 사전 검사 및 EPUB·PDF 출판 결과 리포트 전용 우측 패널
 * ==========================================================================================
 */
export default function PublishReportPanel({
  statusLines,
  recentOutputs,
  onOpenFile,
  onOpenPrintPreview,
  onOpenOutputFolder,
  onClose,
}: PublishReportPanelProps) {
  return (
    <section className="w-[330px] shrink-0 bg-white dark:bg-slate-950 border-l border-[#e2e8f0] dark:border-slate-800 p-3.5 overflow-y-auto flex flex-col gap-3">
      <div className="rounded-xl border border-[#e2e8f0] dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-3 flex flex-col gap-2.5">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
          <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">🛡️ 검사 및 출판 결과</div>
          <div className="flex items-center gap-2">
            {onOpenOutputFolder && (
              <button
                type="button"
                onClick={onOpenOutputFolder}
                className="text-[11px] font-bold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
              >
                📂 출력 폴더
              </button>
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                title="검사 · 결과 패널 숨기기"
                className="px-1.5 py-0.5 rounded text-xs font-bold text-zinc-500 hover:text-zinc-900 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        <div className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5 text-xs font-medium text-zinc-800 dark:text-zinc-200 leading-relaxed break-words space-y-1">
          {statusLines.length === 0 ? (
            <div>검사 전</div>
          ) : (
            statusLines.map((line, i) => <div key={i}>{line}</div>)
          )}
        </div>

        {recentOutputs && (recentOutputs.insidePdfPath || recentOutputs.coverPdfPath || recentOutputs.epubPath || recentOutputs.insideHtmlPath) && (
          <div className="flex flex-col gap-1.5 pt-1 border-t border-slate-200 dark:border-slate-800">
            <span className="text-[11px] font-extrabold text-zinc-700 dark:text-zinc-300">최근 생성 파일 바로가기</span>
            <div className="flex flex-col gap-1 text-xs">
              {recentOutputs.insidePdfPath && onOpenFile && (
                <button
                  type="button"
                  onClick={() => onOpenFile(recentOutputs.insidePdfPath!)}
                  className="w-full py-1.5 px-2.5 rounded-lg border border-blue-300 dark:border-blue-800 bg-white dark:bg-slate-900 hover:bg-blue-50 text-[#1d4ed8] dark:text-blue-300 font-bold flex items-center justify-between cursor-pointer"
                >
                  <span>📄 내지 PDF 열기</span>
                  <span className="text-[10px] text-zinc-500">기본앱</span>
                </button>
              )}
              {recentOutputs.coverPdfPath && onOpenFile && (
                <button
                  type="button"
                  onClick={() => onOpenFile(recentOutputs.coverPdfPath!)}
                  className="w-full py-1.5 px-2.5 rounded-lg border border-teal-300 dark:border-teal-800 bg-white dark:bg-slate-900 hover:bg-teal-50 text-[#0d9488] dark:text-teal-300 font-bold flex items-center justify-between cursor-pointer"
                >
                  <span>🎨 전체 표지 PDF 열기</span>
                  <span className="text-[10px] text-zinc-500">기본앱</span>
                </button>
              )}
              {recentOutputs.epubPath && onOpenFile && (
                <button
                  type="button"
                  onClick={() => onOpenFile(recentOutputs.epubPath!)}
                  className="w-full py-1.5 px-2.5 rounded-lg border border-indigo-300 dark:border-indigo-800 bg-white dark:bg-slate-900 hover:bg-indigo-50 text-indigo-700 dark:text-indigo-300 font-bold flex items-center justify-between cursor-pointer"
                >
                  <span>📘 EPUB 3.3 열기</span>
                  <span className="text-[10px] text-zinc-500">기본앱</span>
                </button>
              )}
              {recentOutputs.insideHtmlPath && onOpenPrintPreview && (
                <button
                  type="button"
                  onClick={() => onOpenPrintPreview('INSIDE')}
                  className="w-full py-1.5 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-zinc-800 dark:text-zinc-200 font-bold flex items-center justify-between cursor-pointer"
                >
                  <span>👁️ 내지 인쇄 시각적 미리보기</span>
                  <span className="text-[10px] text-zinc-500">인앱</span>
                </button>
              )}
              {recentOutputs.coverHtmlPath && onOpenPrintPreview && (
                <button
                  type="button"
                  onClick={() => onOpenPrintPreview('COVER')}
                  className="w-full py-1.5 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-zinc-800 dark:text-zinc-200 font-bold flex items-center justify-between cursor-pointer"
                >
                  <span>👁️ 표지 전개도 시각적 미리보기</span>
                  <span className="text-[10px] text-zinc-500">인앱</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
