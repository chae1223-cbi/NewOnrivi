// ====================================================================
// 📊 [OMD-PUB-UI-0002] frontend/src/components/publishing/TypesettingPanel.tsx
// 🎭 역할(Role) : Panel (우측 조판 설정·도서 메타데이터·EPUB/PDF 출판 검증 결과 패널)
// 🎯 @KICK  : 표지 이미지 선택·전자책(EPUB) 및 종이책 인쇄용(PDF 신국판·A5·B5·책등 두께·여백) 조판 탭·도서 메타데이터·출판 리포트 표시
// 🛡️ @GUARD : Rule 1(단일 주석 관리), Rule 2(코드값 대문자 통일), Rule 6(Modern Technical Editorial 토큰), Rule 8(고대비 시인성)
// 🚨 @PATCH : 2026-11-21 — [조판 패널 역할 분리]: 도서 메타데이터(BookMetadataPanel)와 검사·출판 결과(PublishReportPanel)를 독립 패널로 분리하고 순수 조판 설정만 유지
// 🚨 @PATCH : 2026-11-21 — [어서 서식 단일화 및 출판 전용 중복 서식 컨트롤 제거]:
//             1) 온리비 어서 서식 프로필과 중복되던 출판 전용 서식 테마 프리셋·글자 크기·줄간격·여백·정렬 컨트롤 제거
//             2) 중복된 서식 관리 버튼(⚙️ 서식 상세) 제거 및 어서 서식 기반 자동 연동 요약 표시
// 🚨 @PATCH : 2026-11-20 — [조판 패널 내 어서 공용 리소스 폴더 지정 UI 탑재]: 적용 서식 카드 하단에 현재 연결된 리소스 폴더 경로(고대비 시인성) 및 즉시 선택/변경 버튼 배치
// 🚨 @PATCH : 2026-11-20 — [Author 공용 서식 프로필 선택 연동 및 판형별 권장 여백 자동 적용]:
//             1) 온리비 어서 공용 서식 프로필(profiles) 드롭다운을 조판 패널에 탑재하여 자유로운 서식 변경 및 서식 관리 모달 연동
//             2) 46판·신국판·A5 등 판형 선택 시 규격별 최적 권장 인쇄 여백(DEFAULT_PAPER_MARGINS) 자동 연동 및 복원 버튼 제공
// 🚨 @PATCH : 2026-11-20 — [단계 4 고정형 EPUB] 전자책 탭 내 가변형(Reflowable)/고정형 펼침면(Fixed-Layout) 모드 선택 컨트롤 추가
// 🚨 @PATCH : 2026-11-20 — [단계 4 출판 검증 및 UI 완성] 최근 출력물(내지/표지 PDF, EPUB, 미리보기) 원클릭 열기 및 인쇄 미리보기 액션 버튼 추가
// 🚨 @PATCH : 2026-11-20 — [단계 3 종이책 PDF 조판] 전자책/종이책 탭 전환 및 신국판·A5·B5 판형, 지질, 안쪽 제본여백, 실시간 책등 두께, 표지 치수 설정 UI 구현
// 🚨 @PATCH : 2026-11-20 — [Onrivi Author 서식관리 공통 연동] 온리비 어서 공용 서식 프로필(CssStyleModal) 호출 버튼 및 현재 활성 서식 표시 연동
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 실제 어서 에디터 연동 신설] 우측 조판(Typesetting) 전용 React 패널 구현
// ====================================================================
'use client';

import React, { useState } from 'react';
import type {
  EpubThemePreset,
  BookEpubLayoutType,
  PublishingTypography,
  PrintPaperPreset,
  PrintPaperType,
  PrintMargins,
  PrintCoverDimensions,
} from '@/types/publishing';
import { DEFAULT_PAPER_MARGINS } from '@/types/publishing';
import type { CssProfile } from '@/types/cssProfile';

export interface PrintPdfSettings {
  paperPresetId: PrintPaperPreset;
  customWidthMm: number;
  customHeightMm: number;
  paperTypeId: PrintPaperType;
  customThicknessMm: number | null;
  margins: PrintMargins;
  oddChapterStart: boolean;
  hasFlap: boolean;
  flapWidthMm: number;
  backDescription: string;
  spineTitle: string;
}

export interface RecentPublishOutputs {
  insidePdfPath?: string;
  coverPdfPath?: string;
  epubPath?: string;
  insideHtmlPath?: string;
  coverHtmlPath?: string;
}

interface TypesettingPanelProps {
  disabled: boolean;
  coverPath: string;
  coverDataUrl: string;
  epubTheme: EpubThemePreset;
  epubLayoutType?: BookEpubLayoutType;
  typography: PublishingTypography;
  activeProfileName?: string;
  profiles?: CssProfile[];
  activeProfileId?: string;
  onSelectProfile?: (profileId: string) => void;
  resourceFolder?: string;
  onSelectResourceFolder?: () => Promise<void> | void;
  printSettings: PrintPdfSettings;
  spineThicknessMm: number;
  coverDims: PrintCoverDimensions | null;
  estimatedPages: number;
  onOpenStyleSettings?: () => void;
  onSelectCover: () => Promise<void>;
  onChangeTheme: (theme: EpubThemePreset) => void;
  onChangeEpubLayoutType?: (type: BookEpubLayoutType) => void;
  onChangeTypography: (next: PublishingTypography) => void;
  onChangePrintSettings: (next: PrintPdfSettings) => void;
  onSaveSettings: () => Promise<void>;
  onExportPdf?: (outputType: 'ALL' | 'INSIDE' | 'COVER') => void;
  onExportFixedEpub?: () => void;
  onClose?: () => void;
}

/**
 * ========================================================================================
 * [컴포넌트명] TypesettingPanel - 우측 조판 설정, 전자책/종이책 탭, 메타데이터 및 출판 리포트를 표시합니다.
 *
 * @param {TypesettingPanelProps} props
 * @returns {JSX.Element} 조판 제어 사이드 패널
 * ==========================================================================================
 */
export default function TypesettingPanel({
  disabled,
  coverPath,
  coverDataUrl,
  epubTheme,
  epubLayoutType,
  onChangeEpubLayoutType,
  typography,
  activeProfileName,
  profiles,
  activeProfileId,
  onSelectProfile,
  resourceFolder,
  onSelectResourceFolder,
  printSettings,
  spineThicknessMm,
  coverDims,
  estimatedPages,
  onOpenStyleSettings,
  onSelectCover,
  onChangeTheme,
  onChangeTypography,
  onChangePrintSettings,
  onSaveSettings,
  onExportPdf,
  onExportFixedEpub,
  onClose,
}: TypesettingPanelProps) {
  const [activeTab, setActiveTab] = useState<'EPUB' | 'PRINT_PDF'>('EPUB');

  return (
    <section className="w-[340px] shrink-0 bg-white dark:bg-slate-950 border-l border-[#e2e8f0] dark:border-slate-800 p-3.5 overflow-y-auto flex flex-col gap-3.5">
      {/* 조판(Typesetting) 카드 */}
      <div className="rounded-xl border border-[#e2e8f0] dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-3 flex flex-col gap-2.5">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
          <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
            <span>📐 조판 설정</span>
          </div>
          <div className="flex items-center gap-1.5">
            {onOpenStyleSettings && (
              <button
                type="button"
                onClick={onOpenStyleSettings}
                className="py-1 px-2.5 rounded-lg border border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 text-[#1d4ed8] dark:text-blue-300 text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer"
                title="온리비 어서 공용 서식 관리 모달 열기"
              >
                🎨 서식 관리
              </button>
            )}
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                title="조판 설정 패널 숨기기"
                className="px-1.5 py-0.5 rounded text-xs font-bold text-zinc-500 hover:text-zinc-900 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* 탭 토글: [📘 전자책 EPUB] vs [📄 종이책 인쇄 PDF] */}
        <div className="flex rounded-lg bg-slate-200 dark:bg-slate-800 p-0.5 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('EPUB')}
            className={`flex-1 py-1.5 rounded-md transition-all text-center ${
              activeTab === 'EPUB'
                ? 'bg-white dark:bg-slate-900 text-[#1d4ed8] dark:text-blue-400 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
            }`}
          >
            📘 전자책 EPUB
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('PRINT_PDF')}
            className={`flex-1 py-1.5 rounded-md transition-all text-center ${
              activeTab === 'PRINT_PDF'
                ? 'bg-white dark:bg-slate-900 text-[#1d4ed8] dark:text-blue-400 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'
            }`}
          >
            📄 종이책 인쇄 PDF
          </button>
        </div>

        {/* 온리비 어서 공용 서식 프로필 선택 및 리소스 폴더 연결 */}
        <div className="flex flex-col gap-1.5 p-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200 flex items-center gap-1">
              <span>🎨</span>
              <span>적용 서식 (온리비 공용)</span>
            </label>
          </div>
          {profiles && profiles.length > 0 ? (
            <select
              value={activeProfileId || profiles[0].id}
              disabled={disabled}
              onChange={(e) => onSelectProfile?.(e.target.value)}
              className="w-full px-2 py-1 text-xs font-bold text-blue-700 dark:text-blue-400 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md truncate cursor-pointer"
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          ) : (
            <span className="font-bold text-xs text-blue-700 dark:text-blue-400 truncate">
              {activeProfileName || '온리비 기본서식'}
            </span>
          )}
          {onSelectResourceFolder && (
            <div className="pt-1.5 mt-0.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-bold text-zinc-600 dark:text-zinc-400">어서 리소스 폴더</div>
                <div
                  className="font-mono text-[11px] font-bold text-zinc-700 dark:text-zinc-300 truncate"
                  title={resourceFolder || '연결된 리소스 폴더 없음'}
                >
                  {resourceFolder || '미연결 (기본 서식만 표시)'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void onSelectResourceFolder()}
                className="shrink-0 px-2 py-1 rounded-md border border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 text-[#1d4ed8] dark:text-blue-300 text-[11px] font-bold cursor-pointer"
                title="온리비 어서에서 사용하는 리소스 폴더(profiles/userCssProfiles.json) 지정"
              >
                {resourceFolder ? '📂 변경' : '📂 폴더 지정'}
              </button>
            </div>
          )}
        </div>

        {/* 공통 표지 이미지 선택 */}
        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200">표지 이미지</label>
          <div className="flex items-center gap-2.5">
            {coverDataUrl ? (
              <img
                src={coverDataUrl}
                alt="표지 미리보기"
                className="w-[52px] h-[74px] rounded-md border border-slate-300 object-cover bg-slate-200 shrink-0"
              />
            ) : null}
            <div className="flex-1 min-w-0 flex flex-col gap-1.5">
              <button
                type="button"
                disabled={disabled}
                onClick={() => void onSelectCover()}
                className="w-full py-1.5 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 text-zinc-900 dark:text-zinc-100 text-xs font-bold disabled:opacity-50"
              >
                🖼️ 표지 이미지 선택
              </button>
              <span className="font-mono text-[11px] font-bold text-zinc-700 dark:text-zinc-300 break-all">
                {coverPath || '미지정'}
              </span>
            </div>
          </div>
        </div>

        {activeTab === 'EPUB' ? (
          /* 전자책 EPUB 전용 설정 */
          <>
            {/* 레이아웃 유형: 가변형 vs 고정형 펼침면 */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200">EPUB 레이아웃 사양</label>
              <select
                value={epubLayoutType || 'REFLOWABLE'}
                disabled={disabled}
                onChange={(e) => onChangeEpubLayoutType?.(e.target.value as BookEpubLayoutType)}
                className="w-full px-2 py-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              >
                <option value="REFLOWABLE">📘 가변형 (Reflowable) — 소설·에세이·기술서</option>
                <option value="FIXED_LAYOUT">🖼️ 고정형 펼침면 (Fixed-Layout) — 그림책·사진집</option>
              </select>
            </div>

            {epubLayoutType === 'FIXED_LAYOUT' && (
              <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-[11px] text-indigo-900 dark:text-indigo-200 space-y-1">
                <div className="font-bold flex items-center gap-1">
                  <span>🖼️ EPUB 3.3 pre-paginated 사양</span>
                </div>
                <p className="text-[10px] leading-relaxed text-indigo-700 dark:text-indigo-300">
                  `:::scene` 태그를 분석하여 2쪽 나란히(좌측 이미지 / 우측 본문) 물리 페이지로 분할 출력합니다.
                </p>
                {onExportFixedEpub && (
                  <button
                    type="button"
                    onClick={onExportFixedEpub}
                    disabled={disabled}
                    className="w-full mt-1.5 py-1.5 px-2 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
                  >
                    <span>🖼️ 고정형 펼침면 EPUB 내보내기</span>
                  </button>
                )}
              </div>
            )}

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-2.5 text-[11px] text-zinc-700 dark:text-zinc-300 space-y-1">
              <div className="font-bold text-zinc-900 dark:text-zinc-100">
                🎨 어서 서식 자동 연동
              </div>
              <div className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                글꼴·크기({typography.fontSizePx}px)·줄간격({typography.lineHeight.toFixed(2)})·정렬({typography.textAlign === 'left' ? '왼쪽' : '양쪽'})은 상단의 <strong>적용 서식 ({activeProfileName || '온리비 공용'})</strong> 및 <strong>서식 관리</strong> 설정을 그대로 따릅니다.
              </div>
            </div>
          </>
        ) : (
          /* 종이책 인쇄 PDF 전용 설정 */
          <>
            {/* 판형 선택 */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200">도서 규격 (판형)</label>
              <select
                value={printSettings.paperPresetId}
                disabled={disabled}
                onChange={(e) => {
                  const nextPreset = e.target.value as PrintPaperPreset;
                  const autoMargins = DEFAULT_PAPER_MARGINS[nextPreset] || printSettings.margins;
                  onChangePrintSettings({
                    ...printSettings,
                    paperPresetId: nextPreset,
                    margins: autoMargins,
                  });
                }}
                className="w-full px-2 py-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              >
                <option value="SHINKUK">신국판 (152 × 225 mm) — 한국 단행본 표준</option>
                <option value="A5">A5 국판 (148 × 210 mm) — 교재·에세이</option>
                <option value="B5">B5 4×6배판 (182 × 257 mm) — 대형 전문서</option>
                <option value="CROWN_OCTAVO">46판 (128 × 188 mm) — 문고판·소설</option>
                <option value="A4">A4 (210 × 297 mm) — 논문·보고서</option>
                <option value="CUSTOM">직접 입력 (CUSTOM)</option>
              </select>
            </div>

            {printSettings.paperPresetId === 'CUSTOM' && (
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-zinc-700 dark:text-zinc-300">너비 (mm)</label>
                  <input
                    type="number"
                    min={100}
                    max={400}
                    value={printSettings.customWidthMm}
                    onChange={(e) =>
                      onChangePrintSettings({ ...printSettings, customWidthMm: Number(e.target.value) })
                    }
                    className="w-full px-2 py-1 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-bold text-zinc-700 dark:text-zinc-300">높이 (mm)</label>
                  <input
                    type="number"
                    min={120}
                    max={500}
                    value={printSettings.customHeightMm}
                    onChange={(e) =>
                      onChangePrintSettings({ ...printSettings, customHeightMm: Number(e.target.value) })
                    }
                    className="w-full px-2 py-1 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                  />
                </div>
              </div>
            )}

            {/* 인쇄 본문 용지 종류 */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200">본문 용지 (지질)</label>
              <select
                value={printSettings.paperTypeId}
                disabled={disabled}
                onChange={(e) =>
                  onChangePrintSettings({
                    ...printSettings,
                    paperTypeId: e.target.value as PrintPaperType,
                  })
                }
                className="w-full px-2 py-1.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              >
                <option value="CREAM_80">미색모조 80g (0.100mm/장) — 소설·에세이 기본</option>
                <option value="WHITE_80">백색모조 80g (0.095mm/장) — 교재·사무용</option>
                <option value="CREAM_100">미색모조 100g (0.125mm/장) — 고급 단행본</option>
                <option value="WHITE_100">백색모조 100g (0.120mm/장) — 기술서·그림포함</option>
                <option value="ROUGH_100">러프그로스 100g (0.130mm/장) — 화보·예술서</option>
              </select>
            </div>

            {/* 실시간 책등 두께 및 전체 표지 치수 카드 */}
            <div className="rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/40 p-2.5 flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold text-blue-900 dark:text-blue-300">📏 실시간 책등(Spine) 두께</span>
                <span className="font-mono text-xs font-black text-blue-700 dark:text-blue-400 bg-white dark:bg-slate-900 px-2 py-0.5 rounded border border-blue-300 dark:border-blue-700">
                  {spineThicknessMm.toFixed(1)} mm
                </span>
              </div>
              <div className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-tight">
                예상 페이지: <strong className="text-zinc-900 dark:text-zinc-100">{estimatedPages} 쪽</strong> (풀칠 여유 +0.5mm 반영)
              </div>
              {coverDims && (
                <div className="text-[11px] text-zinc-600 dark:text-zinc-400 pt-1 border-t border-blue-200/60 dark:border-blue-900/60 flex justify-between">
                  <span>전체 표지 규격:</span>
                  <span className="font-mono font-bold text-zinc-800 dark:text-zinc-200">
                    {coverDims.totalWidthMm.toFixed(1)} × {coverDims.totalHeightMm.toFixed(1)} mm
                  </span>
                </div>
              )}
            </div>

            {/* 제본 여백 (mm) */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200">인쇄 대칭 여백 (mm)</label>
                <button
                  type="button"
                  onClick={() => {
                    const preset = printSettings.paperPresetId || 'SHINKUK';
                    const rec = DEFAULT_PAPER_MARGINS[preset] || { inner: 20, outer: 16, top: 18, bottom: 20 };
                    onChangePrintSettings({ ...printSettings, margins: rec });
                  }}
                  className="text-[10px] font-bold text-blue-600 hover:text-blue-800 dark:text-blue-400 cursor-pointer"
                  title="현재 판형 기준 출판 권장 표준 여백으로 재설정"
                >
                  권장 여백 복원
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[10px] font-bold text-zinc-600 dark:text-zinc-400">안쪽 제본여백</span>
                  <input
                    type="number"
                    min={10}
                    max={40}
                    value={printSettings.margins.inner}
                    onChange={(e) =>
                      onChangePrintSettings({
                        ...printSettings,
                        margins: { ...printSettings.margins, inner: Number(e.target.value) },
                      })
                    }
                    className="w-full px-2 py-1 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                  />
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[10px] font-bold text-zinc-600 dark:text-zinc-400">바깥쪽 여백</span>
                  <input
                    type="number"
                    min={8}
                    max={40}
                    value={printSettings.margins.outer}
                    onChange={(e) =>
                      onChangePrintSettings({
                        ...printSettings,
                        margins: { ...printSettings.margins, outer: Number(e.target.value) },
                      })
                    }
                    className="w-full px-2 py-1 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                  />
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[10px] font-bold text-zinc-600 dark:text-zinc-400">상단 여백</span>
                  <input
                    type="number"
                    min={10}
                    max={40}
                    value={printSettings.margins.top}
                    onChange={(e) =>
                      onChangePrintSettings({
                        ...printSettings,
                        margins: { ...printSettings.margins, top: Number(e.target.value) },
                      })
                    }
                    className="w-full px-2 py-1 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                  />
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-[10px] font-bold text-zinc-600 dark:text-zinc-400">하단 여백</span>
                  <input
                    type="number"
                    min={10}
                    max={40}
                    value={printSettings.margins.bottom}
                    onChange={(e) =>
                      onChangePrintSettings({
                        ...printSettings,
                        margins: { ...printSettings.margins, bottom: Number(e.target.value) },
                      })
                    }
                    className="w-full px-2 py-1 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
                  />
                </div>
              </div>
            </div>

            {/* 챕터 홀수쪽 시작 토글 */}
            <label className="flex items-center gap-2 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={printSettings.oddChapterStart}
                onChange={(e) =>
                  onChangePrintSettings({
                    ...printSettings,
                    oddChapterStart: e.target.checked,
                  })
                }
                className="w-4 h-4 rounded accent-[#1d4ed8]"
              />
              <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                장(Chapter) 항상 우측(홀수)면 시작
              </span>
            </label>

            {/* 표지 날개 토글 */}
            <div className="flex flex-col gap-1.5 pt-1 border-t border-slate-200 dark:border-slate-800">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={printSettings.hasFlap}
                  onChange={(e) =>
                    onChangePrintSettings({
                      ...printSettings,
                      hasFlap: e.target.checked,
                    })
                  }
                  className="w-4 h-4 rounded accent-[#1d4ed8]"
                />
                <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                  표지 앞뒤 날개(Flap) 포함
                </span>
              </label>
              {printSettings.hasFlap && (
                <div className="flex items-center gap-2 pl-6">
                  <span className="text-[10px] font-bold text-zinc-600 dark:text-zinc-400">날개 폭:</span>
                  <input
                    type="number"
                    min={60}
                    max={120}
                    value={printSettings.flapWidthMm}
                    onChange={(e) =>
                      onChangePrintSettings({
                        ...printSettings,
                        flapWidthMm: Number(e.target.value),
                      })
                    }
                    className="w-20 px-2 py-0.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded"
                  />
                  <span className="text-[11px] text-zinc-500">mm</span>
                </div>
              )}
            </div>

            {/* 뒤표지 문구 */}
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200">뒤표지 소개 문구</label>
              <textarea
                rows={2}
                value={printSettings.backDescription}
                onChange={(e) =>
                  onChangePrintSettings({ ...printSettings, backDescription: e.target.value })
                }
                placeholder="뒤표지에 인쇄될 책 소개글 또는 추천사를 입력하세요."
                className="w-full px-2 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              />
            </div>

            {/* PDF 전용 빠른 생성 버튼 */}
            {onExportPdf && (
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onExportPdf('INSIDE')}
                  className="py-1.5 px-2 rounded-lg border border-blue-400 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 text-[#1d4ed8] dark:text-blue-300 text-xs font-bold transition-colors cursor-pointer"
                >
                  📄 내지 PDF만
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onExportPdf('COVER')}
                  className="py-1.5 px-2 rounded-lg border border-teal-400 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 text-[#0d9488] dark:text-teal-300 text-xs font-bold transition-colors cursor-pointer"
                >
                  🎨 표지 PDF만
                </button>
              </div>
            )}
          </>
        )}
        <button
          type="button"
          disabled={disabled}
          onClick={() => void onSaveSettings()}
          className="w-full mt-1 py-2 px-3 rounded-lg bg-[#1d4ed8] hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-bold transition-colors cursor-pointer"
        >
          조판 설정 저장
        </button>
      </div>
    </section>
  );
}
