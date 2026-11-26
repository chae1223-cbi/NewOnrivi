// ====================================================================
// 📊 [OMD-PUB-UI-0003] frontend/src/components/publishing/PublishingWorkspace.tsx
// 🎭 역할(Role) : Container + Core (Onrivi Publishing 메인 3단 워크스페이스 — 실제 온리비 어서 VisualDocumentEditor 내장)
// 🎯 @KICK  : 좌측 도서 구성 메뉴 + 가운데 실제 VisualDocumentEditor(문서보기 기본 / 마크다운 별도 패널) + 우측 조판 패널 오케스트레이션
// 🛡️ @GUARD : Rule 1(단일 주석 관리), Rule 3(역할 분리), Rule 6(Modern Technical Editorial), Rule 8(고대비 시인성), SHA-256 동시 수정 충돌 방어
// 🚨 @PATCH : 2026-11-21 — [편집 쪽 경계 판형 일치] 활성 서식에 남은 사용자 지정 용지 크기·가로 방향이 선택한 출판 판형의 페이지 계산을 덮어쓰지 않도록 실제 내지 치수를 명시
// 🚨 @PATCH : 2026-11-21 — [출판 편집·PDF 서식 통일] 편집 화면에 PDF와 같은 내보내기 서식 규칙을 적용하고 저장 실패 시 이전 원고로 출력하지 않도록 차단
// 🚨 @PATCH : 2026-11-21 — [서명/비이미지 source_block 오인 렌더링 수정]: renderImage 콜백에서 visualImageDetails(source).path가 없는 서명(<div align="right"> 등)이나 HTML 표 블록은 null을 반환해 VisualReadOnlyMarkdownBlock이 정상 렌더링하도록 수정
// 🚨 @PATCH : 2026-11-21 — [우측 패널 3분리 및 트리거 기반 자동 표시 구현]:
//             1) 과밀했던 TypesettingPanel을 조판 설정(TypesettingPanel), 도서 메타데이터(BookMetadataPanel), 검사·출판 결과(PublishReportPanel) 3개 독립 패널로 분리
//             2) 사전 검사, EPUB 생성, 고정형 EPUB 내보내기, 종이책 PDF 생성 트리거 시 우측 패널이 닫혀 있어도 자동으로 PublishReportPanel('REPORT')을 표시하도록 연동
// 🚨 @PATCH : 2026-11-21 — [좌측 통합 메뉴화 및 도서구성·조판 패널 접기/열기 지원]:
//             1) 상단 헤더와 에디터 바에 흩어져 있던 버튼들을 좌측 LNB 메뉴(화면 패널·프로젝트·편집 도구·출판)로 깔끔하게 통합
//             2) 도서 구성 메뉴(BookOutlineSidebar) 및 조판 설정(TypesettingPanel)을 좌측 메뉴와 각 패널 닫기 버튼으로 자유롭게 숨기거나 열 수 있도록 토글 상태 구현
// 🚨 @PATCH : 2026-11-21 — [중복 펼침면 통합 및 미사용 잔존 코드 제거]:
//             1) 퍼블리싱 전용 SpreadEditorViewer를 제거하고 온리비 어서 공용 PicturebookPreview + MarkdownViewer로 펼침면 편집기 단일 통합
//             2) 미사용 exportPDF, readPaginationSettings 임포트 및 낱장 집필기(PaginatedPageEditor) 완전 제거
// 🚨 @PATCH : 2026-11-20 — [독립 창/Author 열기 버튼 제거 및 문단 간격 통일(빈 줄 정리) 기능 추가]:
//             1) PrintPreviewModal의 독립 창으로 보기 및 상단 바의 Author에서 열기 버튼 제거
//             2) 원고 내 불필요한 빈 문단(<p></p>, 연속 개행)을 1클릭으로 정리하는 [🧹 문단 간격 통일] 버튼 추가
// 🚨 @PATCH : 2026-11-20 — [원고 자동 저장(1.5초 디바운스) 및 PDF 어서 서식 1:1 주입]:
//             1) 본문 수정 후 1.5초 유휴 시 SHA-256 충돌 검증을 거쳐 자동 저장(자동 저장됨)하며, PDF/미리보기 실행 전 미저장 본문을 선제 저장
//             2) handleExportPdf 시 온리비 어서의 generateExportCss(activeProfile) 및 웹폰트(fontUrl)를 함께 전달하여 PDF와 Paged.js 인쇄 미리보기에 어서 서식이 100% 반영되도록 연동
// 🚨 @PATCH : 2026-11-20 — [안정형 단일 연속 용지 집필 + 실시간 쪽 윤곽 가이드 + 원클릭 인쇄 미리보기 구조로 전환]:
//             1) 커서 어긋남·회색 틈 입력을 유발하던 CSS 강제 쪽 분할(PAGED) 모드를 제거하고, 선택한 판형(46판·신국판 등) 실제 폭의 단일 연속 용지(VISUAL)로 기본 집필 환경을 안정화
//             2) DocumentPageGuides 실시간 쪽 끝 점선 가이드 및 원클릭 인쇄 쪽 미리보기(Paged.js) 버튼을 상단 바에 배치하여 집필 안정성과 인쇄 확인 편의성 동시 확보
// 🚨 @PATCH : 2026-11-20 — [ProseMirror DOMObserver 인라인 스타일 삭제 결함 근본 해결 (CSS :nth-child 이월)]:
//             1) ProseMirror 관리 DOM 노드에 직접 el.style.marginTop을 적용하면 DOMObserver가 즉시 속성을 제거하던 근본 원인을 해결하기 위해, 전용 <style ref={pagePushStyleRef}>의 #onrivi-publishing-pages ... > :nth-child(N) 규칙으로 여백 이월을 완전 격리
//             2) ID 선택자(#onrivi-publishing-pages) 기반 최고 명시도로 빈 문단(p:has(> br.ProseMirror-trailingBreak)) 및 페이지 나누기 배너가 항상 새 쪽 첫 줄로 정확히 이동하고 커서가 즉시 안착하도록 보장
// 🚨 @PATCH : 2026-11-20 — [세로 쪽 이월 ResizeObserver 무한 루프 제거 및 새 쪽 커서 위치 안정화]:
//             1) surface 자체에 걸려 있던 ResizeObserver가 margin-top 이월 시마다 measurePages를 무한 재호출해 커서가 새 쪽으로 내려가지 못하던 피드백 루프를 완전 제거
//             2) 이전 이월 맵(prevPushMap)과 비교해 실제 변동 시에만 selectionchange·scrollIntoView를 다음 프레임에 실행해 커스텀 커서(visualCaret)가 새 쪽 첫 줄에 정확히 안착하도록 수정
// 🚨 @PATCH : 2026-11-20 — [세로 쪽 나누기(Ctrl+Enter) 및 새 쪽 커서 이동 완전 복구]:
//             1) Ctrl+Enter 단축키를 capture 단계에서 우선 가로채 페이지 나누기(pagebreak)가 표/코드 외 본문에서 항상 즉시 실행되도록 보강
//             2) 페이지 나누기 버튼에 onMouseDown preventDefault 적용 및 이월 직후 selectionchange 재발행·스크롤 추적으로 커서가 새 쪽 첫 줄에 즉시 표시되도록 수정
//             3) MutationObserver를 editorWrapperRef에 직접 연결하여 문서 초기 로드 시 .visual-document-surface 미마운트로 페이지 계산이 누락되던 결함 해결
// 🚨 @PATCH : 2026-11-20 — [쪽 단위 집필 세로(아래 방향) 배치 전환]: 가로 다단(column-width)으로 우측 확장되던 용지 배치를 세로 스택(1쪽 ↓ 2쪽 ↓ 3쪽)으로 전환하고 블록 경계 여백 자동 이월로 모든 쪽의 상·하 여백을 동일하게 유지
// 🚨 @PATCH : 2026-11-20 — [어서 리소스 폴더 영구 복원 및 서식 초기화 원천 차단]:
//             1) 마운트 시 localStorage 및 Electron 영구 설정(getResourceFolder)에서 리소스 폴더를 안전 복원(SSR 하이드레이션 불일치 제거)하고 saveResourceSettings와 즉시 동기화
//             2) 선택한 서식 ID(onrivi_publishing_active_profile)를 로컬스토리지 및 프로젝트에 유지하여 장 이동·재시작 시 서식 초기화 방어
//             3) 리소스 폴더 미지정 상태에서 사용자 서식 저장/추가 시 거짓 성공 토스트 대신 로그 선제 기록 및 리소스 폴더 연결 안내 출력
//             4) TypesettingPanel 적용 서식 카드에 리소스 폴더 경로 및 즉시 지정/변경 버튼 전달
// 🚨 @PATCH : 2026-11-20 — [신국판 출판 서식 기본값]: 서식 가이드의 pageStyle 체계를 따라 기존 산문 집필 프로필을 새 출판 프로젝트의 기본값으로 선택하고 프로필 용지색·본문 크기·행간을 편집 쪽과 PDF에 적용
// 🚨 @PATCH : 2026-11-20 — [어서 서식 초기화 방지와 리소스 폴더 연결]: 서식은 원고를 열 때만 복원하고 출판 화면에서 지정한 공용 로컬 리소스 폴더의 프로필을 읽고 저장
// 🚨 @PATCH : 2026-11-20 — [후속 쪽 직접 편집 복구]: 실제 편집 요소를 모든 쪽의 폭으로 확장하고 글자 위치로 쪽수를 측정하여 두 번째 쪽 이후의 클릭·입력을 허용
// 🚨 @PATCH : 2026-11-20 — [쪽 단위 위지윅 집필]: 단일 VisualDocumentEditor의 편집 상태를 유지하며 선택 판형의 연속 용지 열에 본문을 자동 흐름 배치하고 쪽수·용지 배경을 표시
// 🚨 @PATCH : 2026-11-20 — [Author 서식 프로필 드롭다운 연동 및 첫 블록 상단 마진 상쇄]:
//             1) TypesettingPanel에 Author 공용 서식 프로필(profiles) 및 activeProfileId 바인딩하여 자유로운 서식 변경 및 프로젝트 저장 연동
//             2) [data-publishing="true"] 에디터 첫 번째 요소의 margin-top: 0 !important를 강제하여 용지 여백과의 상단 이중 마진(116px) 문제 해결
//             3) 46판·신국판 등 판형 변경 시 판형별 권장 인쇄 여백(DEFAULT_PAPER_MARGINS) 자동 연동
// 🚨 @PATCH : 2026-11-20 — [출판 집필 화면 중복 여백 제거 및 Author 서식 적용]: 용지 여백과 공용 에디터 28px 패딩의 중복을 퍼블리싱 화면에서 제거하고 선택한 온리비 서식의 글꼴·크기·행간을 용지 컨테이너에 적용
// 🚨 @PATCH : 2026-11-20 — [출판 판형(46판·신국판·A5 등) 실제 물리적 용지 비율 1:1 반영]:
//             1) 46판(128×188mm), 신국판(152×225mm), A5, B5, A4 판형별 실제 mm 치수를 브라우저 96DPI(1mm=3.78px) 기준 종이 너비(width)·최소높이(minHeight)·인쇄여백(padding)으로 1:1 동적 연결
//             2) 하드코딩된 max-w-[840px]를 제거하고 선택한 도서 규격의 실제 책 크기 비율(46판: 484×711px)로 정밀 렌더링
//             3) effectivePaperSize에 CROWN_OCTAVO('crown_octavo') 매핑을 추가하여 DocumentPageGuides 및 PDF 조판과 판형 100% 일치 보장
// 🚨 @PATCH : 2026-11-20 — [위지윅 에디터 중심 단순화 및 복잡한 툴바/원시 마크다운 노출 원천 제거]:
//             1) 다중 툴바와 원시 마크다운(### 등)이 노출되던 쪽단위 낱장 집필기(PaginatedPageEditor)를 전면 배제하고 온리비 어서 100% 위지윅(VisualDocumentEditor) 단일 집필 환경으로 일원화
//             2) 상단 에디터 바를 [📖 위지윅 본문 집필], [📄 쪽 윤곽(신국판) ON/OFF], [✂️ 페이지 나누기(Ctrl+Enter)], [📝 마크다운 소스], [💾 원고 저장(Ctrl+S)], [Author에서 열기]로 초간결 정리
//             3) 위지윅 에디터 내 물리적 페이지 분할선(.onrivi-page-break) 시각 스타일을 명확한 절취선 배너로 강화하여 타이핑 중 페이지 분할 위치 즉시 식별 보장
//             4) DocumentPageGuides 실시간 연동으로 위지윅 에디터 텍스트 위에 신국판/A5 기준 인쇄 페이지 경계선 및 쪽번호 실시간 표시
// 🚨 @PATCH : 2026-11-20 — [목차(TOC) 구성 항목 및 자동 생성 연동]: canToggleSource에 TOC 추가
// 🚨 @PATCH : 2026-11-20 — [Author 페이지 분할·쪽 윤곽 보기 완전 연동] DocumentPageGuides·페이지 나누기(pagebreak) 버튼 및 슬래시/단축키(Ctrl+Enter) 연동
// 🚨 @PATCH : 2026-11-20 — [도서 구성 항목 이름 변경] handleRenameItem 핸들러 구현 및 BookOutlineSidebar onRenameItem 연동
// 🚨 @PATCH : 2026-11-20 — [단계 4 출판 검증 및 UI 완성] 종이책 인쇄 미리보기 모달(PrintPreviewModal) 마운트 및 최근 출력물(PDF·EPUB) 원클릭 열기 연동
// 🚨 @PATCH : 2026-11-20 — [단계 3 종이책 PDF 조판] 실시간 책등 두께·치수 산출 연동 및 내지·전체 표지 PDF 내보내기(handleExportPdf) 구현
// 🚨 @PATCH : 2026-11-20 — [Author 변경사항 자동 동기화] 창 포커스(focus) 시 단축키·슬래시명령어·서식프로필 및 원고 외부 수정 자동 감지·실시간 반영 연동
// 🚨 @PATCH : 2026-11-20 — [플로팅툴바·/명령어 호출 모달 공통화] FormulaModal·ImageModal·YoutubeModal·MapModal·SignatureModal 및 단축코드 완전 연동
// 🚨 @PATCH : 2026-11-20 — [/명령어·단축코드·서식관리(CssStyleModal) 공통화] Onrivi Author onrivi_settings(단축키/명령어) 및 서식 프로필(userCssProfiles.json) 단일 소스 완전 연동
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 플로팅 툴바·이모지 연동] VisualDocumentEditor commandRef + PublishingFloatingToolbar + EmojiPanel 연결
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 실제 어서 에디터 연동 신설] VisualDocumentEditor·Monaco 별도 패널·로컬 이미지 IPC·조판 실시간 연동 구현
// 🔗 @CALLS : @/components/VisualDocumentEditor, ./BookOutlineSidebar, ./TypesettingPanel, @monaco-editor/react
// ====================================================================
'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import VisualDocumentEditor from '@/components/VisualDocumentEditor';
import EmojiPanel from '@/components/EmojiPanel';
import CssStyleModal from '@/components/CssStyleModal';
import FormulaModal from '@/components/FormulaModal';
import ImageModal from '@/components/ImageModal';
import YoutubeModal from '@/components/YoutubeModal';
import MapModal from '@/components/MapModal';
import SignatureModal from '@/components/editor/modals/SignatureModal';
import { resolveCaptionConfig, nextReportNumber } from '@/lib/aiFriendlyReport';
import { visualImageDetails } from '@/lib/visualDocumentCodec';
import { EditorProvider } from '@/context/EditorContext';
import BookOutlineSidebar from '@/components/publishing/BookOutlineSidebar';
import PublishingFloatingToolbar, { type FloatingToolbarState } from '@/components/publishing/PublishingFloatingToolbar';
import PicturebookPreview from '@/components/PicturebookPreview';
import MarkdownViewer from '@/components/MarkdownViewer';
import TypesettingPanel, { type PrintPdfSettings, type RecentPublishOutputs } from '@/components/publishing/TypesettingPanel';
import BookMetadataPanel from '@/components/publishing/BookMetadataPanel';
import PublishReportPanel from '@/components/publishing/PublishReportPanel';
import PrintPreviewModal from '@/components/publishing/PrintPreviewModal';
import DocumentPageGuides from '@/components/DocumentPageGuides';
import { generateExportCss } from '@/lib/export/cssGenerator';
import { exportContentFingerprint } from '@/lib/exportPreparation';
import type {
  BookItem,
  BookItemType,
  BookMetadata,
  BookProject,
  EpubThemePreset,
  BookEpubLayoutType,
  PublishingTypography,
  PrintCoverDimensions,
} from '@/types/publishing';
import { DEFAULT_PAPER_MARGINS } from '@/types/publishing';
import { logError } from '@/lib/errorDiagnostics';
import { DEFAULT_PROFILE, SYSTEM_PROFILES, isSystemProfileId, normalizeCssProfile } from '@/constants/cssProfile';
import type { CssProfile } from '@/types/cssProfile';
import { fetchUserProfiles, persistUserProfiles } from '@/lib/profileStorage';
import { generateDynamicCss } from '@/lib/dynamicCssGenerator';
import { extractFrontmatter, updateCssProfileInFrontmatter } from '@/lib/frontmatter';
import { getResourceSettings, saveResourceSettings } from '@/lib/resourceSettings';
import { browserAccountStorage as localStorage } from '@/lib/browserAccountStorage';
import { getDefaultHotkeys, getDefaultCommands, configuredHotkeyItem } from '@/lib/toolbarConfig';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), { ssr: false });

const EMPTY_META: BookMetadata = {
  title: '',
  subtitle: '',
  authors: [],
  language: 'ko',
  identifier: '',
  isbn: '',
  publisher: '',
  publishedDate: '',
};

const DEFAULT_TYPO: PublishingTypography = {
  fontSizePx: 16,
  lineHeight: 1.75,
  marginPercent: 4,
  textAlign: 'justify',
};

/**
 * ========================================================================================
 * [함수명] loadSharedHotkeys - Onrivi Author와 완전히 동일한 공용 단축키(onrivi_settings/customHotkeys)를 로드합니다.
 * ==========================================================================================
 */
function loadSharedHotkeys(): Record<string, string> {
  const defaults = {
    ...getDefaultHotkeys(),
    'Ctrl-Enter': 'pagebreak',
    'Mod-Enter': 'pagebreak',
  };
  try {
    const rawSettings = localStorage.getItem('onrivi_settings');
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings);
      if (parsed.customHotkeys && typeof parsed.customHotkeys === 'object') {
        return { ...defaults, ...parsed.customHotkeys };
      }
    }
    const rawHk = localStorage.getItem('customHotkeys');
    if (rawHk) {
      return { ...defaults, ...JSON.parse(rawHk) };
    }
  } catch {}
  return defaults;
}

/**
 * ========================================================================================
 * [함수명] loadSharedSlashCommands - Onrivi Author와 완전히 동일한 공용 슬래시 명령어(onrivi_settings/customSlashCommands)를 로드합니다.
 * ==========================================================================================
 */
function loadSharedSlashCommands(): Record<string, string> {
  const defaults = {
    ...getDefaultCommands(),
    pagebreak: 'pagebreak',
    page_break: 'pagebreak',
    페이지나누기: 'pagebreak',
    페이지분할: 'pagebreak',
  };
  try {
    const rawSettings = localStorage.getItem('onrivi_settings');
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings);
      if (parsed.customSlashCommands && typeof parsed.customSlashCommands === 'object') {
        return { ...defaults, ...parsed.customSlashCommands };
      }
    }
    const rawCmds = localStorage.getItem('customSlashCommands');
    if (rawCmds) {
      return { ...defaults, ...JSON.parse(rawCmds) };
    }
  } catch {}
  return defaults;
}

/**
 * ========================================================================================
 * [컴포넌트명] ProjectImage - Publishing 도서 프로젝트 내부 상대경로 이미지를 안전 IPC로 로드해 렌더링합니다.
 * ==========================================================================================
 */
function ProjectImage({
  projectRoot,
  baseFileRel,
  source,
}: {
  projectRoot: string;
  baseFileRel: string;
  source: string;
}) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    if (!source) return;
    if (/^(?:https?:|data:)/i.test(source)) {
      setDataUrl(source);
      return;
    }
    const api = window.publishingAPI;
    if (!api || !projectRoot) return;
    void api
      .readImageDataUrl({ projectRoot, baseFileRel, imageHref: source })
      .then((res) => {
        if (active && res?.ok && res.dataUrl) setDataUrl(res.dataUrl);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [projectRoot, baseFileRel, source]);

  if (!dataUrl) {
    return (
      <span className="inline-block px-2 py-1 rounded bg-slate-100 border border-slate-300 text-xs font-mono text-zinc-700">
        [이미지 로드 중: {source}]
      </span>
    );
  }
  return <img src={dataUrl} alt={source} className="max-w-full h-auto rounded-md my-2" />;
}

/**
 * ========================================================================================
 * [컴포넌트명] PublishingWorkspace - Onrivi Publishing 3단 워크스페이스(좌측 메뉴 / 가운데 실제 어서 에디터 / 우측 조판 패널)
 * ==========================================================================================
 */
export default function PublishingWorkspace() {
  const [projectRoot, setProjectRoot] = useState('');
  const [project, setProject] = useState<BookProject | null>(null);
  const [projectSha256, setProjectSha256] = useState('');
  const [activeItem, setActiveItem] = useState<BookItem | null>(null);
  const [activeFilePath, setActiveFilePath] = useState('');
  const [activeFileSha256, setActiveFileSha256] = useState('');
  const [markdown, setMarkdown] = useState('');
  const [savedIndicator, setSavedIndicator] = useState('');
  const [conflictOpen, setConflictOpen] = useState(false);
  const [markdownDrawerOpen, setMarkdownDrawerOpen] = useState(false);

  // 우측 조판 패널 상태
  const [epubTheme, setEpubTheme] = useState<EpubThemePreset>('EDITORIAL_SERIF');
  const [typography, setTypography] = useState<PublishingTypography>(DEFAULT_TYPO);
  const [metadata, setMetadata] = useState<BookMetadata>(EMPTY_META);
  const [coverDataUrl, setCoverDataUrl] = useState('');
  const [autoPreviewHtml, setAutoPreviewHtml] = useState('');
  const [statusLines, setStatusLines] = useState<string[]>(['검사 전']);
  const [toastMsg, setToastMsg] = useState<{ text: string; type: string } | null>(null);

  // 단계 3: 종이책 인쇄 PDF 규격·판형·지질·여백·실시간 책등 상태
  const [printSettings, setPrintSettings] = useState<PrintPdfSettings>({
    paperPresetId: 'SHINKUK',
    customWidthMm: 152,
    customHeightMm: 225,
    paperTypeId: 'CREAM_80',
    customThicknessMm: null,
    margins: DEFAULT_PAPER_MARGINS['SHINKUK'],
    oddChapterStart: true,
    hasFlap: false,
    flapWidthMm: 90,
    backDescription: '',
    spineTitle: '',
  });
  const [spineThicknessMm, setSpineThicknessMm] = useState<number>(0.7);
  const [coverDims, setCoverDims] = useState<PrintCoverDimensions | null>(null);
  const [estimatedPages, setEstimatedPages] = useState<number>(200);

  // 단계 4: 최근 출판 출력물 및 인쇄 미리보기 모달 상태
  const [recentOutputs, setRecentOutputs] = useState<RecentPublishOutputs>({});
  const [epubLayoutType, setEpubLayoutType] = useState<BookEpubLayoutType>('REFLOWABLE');
  const [editorMode, setEditorMode] = useState<'VISUAL' | 'SPREAD'>('VISUAL');
  const [isOutlineOpen, setIsOutlineOpen] = useState<boolean>(true);
  const [activeRightPanel, setActiveRightPanel] = useState<'NONE' | 'TYPESETTING' | 'METADATA' | 'REPORT'>('TYPESETTING');
  const [previewModalState, setPreviewModalState] = useState<{
    isOpen: boolean;
    title: string;
    htmlContent: string;
    htmlPath?: string;
    pdfPath?: string;
  }>({ isOpen: false, title: '', htmlContent: '' });

  const showToast = useCallback((text: string, type: 'info' | 'success' | 'warning' | 'error' = 'info') => {
    setToastMsg({ text, type });
    window.setTimeout(() => setToastMsg((prev) => (prev?.text === text ? null : prev)), 3200);
  }, []);

  const visualCommandRef = useRef<((command: string) => boolean) | null>(null);
  const [floatingToolbar, setFloatingToolbar] = useState<FloatingToolbarState>({ visible: false, top: 0, left: 0 });
  const [emojiPanelOpen, setEmojiPanelOpen] = useState(false);

  // Onrivi Author 공용 단축키 및 슬래시(/) 명령어
  const [customHotkeys, setCustomHotkeys] = useState<Record<string, string>>(() => loadSharedHotkeys());
  const [customSlashCommands, setCustomSlashCommands] = useState<Record<string, string>>(() => loadSharedSlashCommands());

  // Onrivi Author 공용 서식 프로필(userCssProfiles.json) 및 서식 관리 모달
  const [profiles, setProfiles] = useState<CssProfile[]>(() => [...SYSTEM_PROFILES]);
  const [activeProfileId, setActiveProfileId] = useState<string>(() => SYSTEM_PROFILES.find((profile) => profile.id === 'onrivi-prose-book')?.id || SYSTEM_PROFILES[0].id);
  const [resourceFolder, setResourceFolder] = useState<string>('');
  const [isStyleModalOpen, setIsStyleModalOpen] = useState(false);

  // 마운트 시 로컬스토리지 및 Electron 영구 설정에서 어서 공용 리소스 폴더 및 최근 선택 서식 안전 복원
  useEffect(() => {
    let active = true;
    const savedProfileId = localStorage.getItem('onrivi_publishing_active_profile');
    if (savedProfileId) {
      setActiveProfileId(savedProfileId);
    }
    const localSaved = getResourceSettings('local')?.path || '';
    if (localSaved) {
      setResourceFolder(localSaved);
      return;
    }
    const api = window.publishingAPI;
    if (api?.getResourceFolder) {
      void api.getResourceFolder()
        .then((persisted) => {
          if (!active || !persisted) return;
          saveResourceSettings({ kind: 'local', path: persisted }, 'local', { silent: true });
          setResourceFolder(persisted);
        })
        .catch((err) => {
          logError({ file: 'PublishingWorkspace.tsx', func: 'restoreResourceFolder', doing: '영구 저장된 리소스 폴더 복원', target: 'publishing-settings.json', error: err });
        });
    }
    return () => {
      active = false;
    };
  }, []);

  // Onrivi Author 공용 모달 (수식·이미지·동영상·지도·서명)
  const [isFormulaModalOpen, setIsFormulaModalOpen] = useState(false);
  const [formulaModalInitialLatex, setFormulaModalInitialLatex] = useState('');
  const visualFormulaInsertRef = useRef<((formula: string) => boolean | void) | null>(null);

  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [editingImageInfo, setEditingImageInfo] = useState<any | null>(null);
  const visualImageInsertRef = useRef<((path: string, alt: string, fullMarkdown?: string) => boolean) | null>(null);

  const [isYoutubeModalOpen, setIsYoutubeModalOpen] = useState(false);
  const [youtubeInitialUrl, setYoutubeInitialUrl] = useState<string | null>(null);
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const visualMediaInsertRef = useRef<{ kind: 'video' | 'map'; insert: (code: string) => boolean } | null>(null);
  const [mediaDialogSource, setMediaDialogSource] = useState<{ kind: 'video' | 'map'; source: string } | null>(null);

  const [isSignatureModalOpen, setIsSignatureModalOpen] = useState(false);
  const [signatureInitial, setSignatureInitial] = useState<{ customBody?: string } | undefined>(undefined);

  // 온리비 서명 모달 호출 이벤트 수신
  useEffect(() => {
    const handleOpenSignature = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (detail?.customBody) {
        setSignatureInitial({ customBody: detail.customBody });
      } else {
        setSignatureInitial(undefined);
      }
      setIsSignatureModalOpen(true);
    };
    window.addEventListener('onrivi:open-signature-modal', handleOpenSignature);
    return () => window.removeEventListener('onrivi:open-signature-modal', handleOpenSignature);
  }, []);

  // 온리비 어서 서식 프로필 파일 로드 및 스토리지 동기화
  useEffect(() => {
    let active = true;
    if (!resourceFolder) return;
    void fetchUserProfiles(resourceFolder, undefined, 'local')
      .then((users) => {
        if (!active || !Array.isArray(users)) return;
        const normalized = users
          .filter((p) => p && p.id !== 'default' && !isSystemProfileId(p.id))
          .map((p) => normalizeCssProfile(p, SYSTEM_PROFILES));
        setProfiles([...SYSTEM_PROFILES, ...normalized]);
      })
      .catch((err) => {
        logError({ file: 'PublishingWorkspace.tsx', func: 'loadResourceProfiles', doing: '출판 리소스 폴더에서 어서 서식 읽기', target: resourceFolder, error: err });
      });
    return () => {
      active = false;
    };
  }, [resourceFolder]);

  // 외부(Author 등)에서 설정이나 서식이 갱신되었을 때 실시간 동기화 (storage, focus, customEvent)
  useEffect(() => {
    const syncAllFromAuthor = () => {
      // 1. 단축키 및 슬래시 명령어 동기화
      setCustomHotkeys(loadSharedHotkeys());
      setCustomSlashCommands(loadSharedSlashCommands());

      // 2. 온리비 어서 서식 프로필(userCssProfiles.json) 동기화
      if (!resourceFolder) return;
      void fetchUserProfiles(resourceFolder, undefined, 'local')
        .then((users) => {
          if (!Array.isArray(users)) return;
          const normalized = users
            .filter((p) => p && p.id !== 'default' && !isSystemProfileId(p.id))
            .map((p) => normalizeCssProfile(p, SYSTEM_PROFILES));
          setProfiles([...SYSTEM_PROFILES, ...normalized]);
        })
        .catch((err) => {
          logError({ file: 'PublishingWorkspace.tsx', func: 'syncAllFromAuthor', doing: '어서 서식 다시 읽기', target: resourceFolder, error: err });
        });
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key === 'onrivi_settings' || e.key === 'customHotkeys' || e.key === 'customSlashCommands') {
        syncAllFromAuthor();
      }
      if (e.key === 'onrivi_resource_settings') setResourceFolder(getResourceSettings('local')?.path || '');
    };
    const onResourceChanged = () => setResourceFolder(getResourceSettings('local')?.path || '');

    window.addEventListener('storage', onStorage);
    window.addEventListener('onrivi:reload_profiles', syncAllFromAuthor);
    window.addEventListener('focus', syncAllFromAuthor);
    window.addEventListener('onrivi:resource_folder_changed', onResourceChanged);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('onrivi:reload_profiles', syncAllFromAuthor);
      window.removeEventListener('focus', syncAllFromAuthor);
      window.removeEventListener('onrivi:resource_folder_changed', onResourceChanged);
    };
  }, [resourceFolder]);

  // 창 활성화(focus) 시 외부(Author 등)에서 원고 파일이 수정되었는지 자동 감지 및 실시간 반영
  useEffect(() => {
    const checkFileDiskChange = async () => {
      const api = window.publishingAPI;
      if (!api || !projectRoot || !activeFilePath) return;
      try {
        const loaded = await api.readItem({ projectRoot, relativePath: activeFilePath });
        if (loaded && loaded.sha256 && loaded.sha256 !== activeFileSha256) {
          if (savedIndicator !== '수정됨') {
            // Publishing에 미저장 작업 내용이 없으면 최신 내용 자동 반영
            setActiveFileSha256(loaded.sha256);
            setMarkdown(loaded.content);
            showToast('온리비 어서에서 변경된 최신 원고를 자동으로 불러왔습니다.', 'info');
          } else {
            // Publishing에도 수정 중인 내용이 있다면 덮어쓰기 방지 배너 표출
            setConflictOpen(true);
          }
        }
      } catch {}
    };

    window.addEventListener('focus', checkFileDiskChange);
    return () => window.removeEventListener('focus', checkFileDiskChange);
  }, [projectRoot, activeFilePath, activeFileSha256, savedIndicator, showToast]);

  // 단계 3: 종이책 인쇄 PDF 실시간 책등(Spine) 두께 및 전체 표지 치수 산출
  useEffect(() => {
    const api = window.publishingAPI;
    if (!api || !api.calculateSpine) return;

    // 프로젝트 포함 항목 기반 예상 페이지 수 추정
    let pages = 0;
    const included = (project?.items || []).filter((i) => i.included !== false && i.type !== 'COVER');
    for (const item of included) {
      if (item.type === 'TITLE_PAGE' || item.type === 'COPYRIGHT' || item.type === 'DIVIDER') {
        pages += printSettings.oddChapterStart ? 2 : 1;
      } else {
        pages += printSettings.oddChapterStart ? 6 : 4;
      }
    }
    pages = Math.max(12, pages);
    setEstimatedPages(pages);

    void api
      .calculateSpine({
        pageCount: pages,
        paperTypeId: printSettings.paperTypeId,
        customThicknessMm: printSettings.customThicknessMm,
        paperPresetId: printSettings.paperPresetId,
        customWidthMm: printSettings.customWidthMm,
        customHeightMm: printSettings.customHeightMm,
        hasFlap: printSettings.hasFlap,
        flapWidthMm: printSettings.flapWidthMm,
      })
      .then((res) => {
        if (res?.ok) {
          setSpineThicknessMm(res.spineThicknessMm);
          setCoverDims(res.coverDims);
        }
      })
      .catch(() => {});
  }, [project, printSettings]);

  const activeProfile = useMemo(() => {
    return profiles.find((p) => p.id === activeProfileId) || SYSTEM_PROFILES[0] || DEFAULT_PROFILE;
  }, [profiles, activeProfileId]);

  const dynamicCssString = useMemo(() => {
    return `${generateDynamicCss(profiles, activeProfileId, 'preview', isStyleModalOpen)}\n${generateExportCss(activeProfile)}`;
  }, [profiles, activeProfileId, activeProfile, isStyleModalOpen]);

  // 온리비 어서 서식 변경 시 EPUB 타이포그래피·테마를 서식 프로필에서 자동 동기화
  useEffect(() => {
    const rawSize = String(activeProfile.pageStyle?.fontSize || '16px').trim();
    const numSize = parseFloat(rawSize) || 16;
    const fontSizePx = Math.round(rawSize.endsWith('pt') ? numSize * (96 / 72) : numSize);
    const lineHeight = Number(activeProfile.rules?.p?.['line-height'] || activeProfile.pageStyle?.lineHeight) || 1.75;
    const align = activeProfile.rules?.p?.['text-align'] === 'left' ? 'left' : 'justify';
    const fontFamily = String(activeProfile.pageStyle?.fontFamily || '');
    const derivedTheme: EpubThemePreset = /serif|batang|명조|maruburi/i.test(fontFamily)
      ? 'EDITORIAL_SERIF'
      : /mono|code/i.test(fontFamily)
      ? 'TECHNICAL_CLEAN'
      : 'MODERN_SANS';

    setEpubTheme((prev) => (prev === derivedTheme ? prev : derivedTheme));
    setTypography((prev) =>
      prev.fontSizePx === fontSizePx && prev.lineHeight === lineHeight && prev.textAlign === align
        ? prev
        : { ...prev, fontSizePx, lineHeight, textAlign: align }
    );
  }, [activeProfile]);

  const handleProfileChange = useCallback(
    (newId: string) => {
      setActiveProfileId(newId);
      const selected = profiles.find((p) => p.id === newId);
      const profPaper = String(selected?.pageStyle?.paperSize || '').toLowerCase();
      if (profPaper === 'shinguk') {
        setPrintSettings((prev) => ({
          ...prev,
          paperPresetId: 'SHINKUK',
          margins: DEFAULT_PAPER_MARGINS['SHINKUK'] || prev.margins,
        }));
      } else if (profPaper === 'crown_octavo') {
        setPrintSettings((prev) => ({
          ...prev,
          paperPresetId: 'CROWN_OCTAVO',
          margins: DEFAULT_PAPER_MARGINS['CROWN_OCTAVO'] || prev.margins,
        }));
      }
      try {
        localStorage.setItem('onrivi_publishing_active_profile', newId);
      } catch {}
      setProject((current) => current ? { ...current, profiles: { ...current.profiles, activeProfileId: newId } } : current);
      if (activeFilePath) {
        const next = updateCssProfileInFrontmatter(markdown, newId);
        if (next !== markdown) {
          setMarkdown(next);
          setSavedIndicator('수정됨');
        }
      }
    },
    [activeFilePath, markdown, profiles]
  );

  const handleUpdateProfile = useCallback(
    async (updated: CssProfile) => {
      if (isSystemProfileId(updated.id) || updated.id === 'default') return;
      if (!resourceFolder) {
        logError({ file: 'PublishingWorkspace.tsx', func: 'handleUpdateProfile', doing: '사용자 서식 저장 전 리소스 폴더 검증', target: updated.id, error: new Error('RESOURCE_FOLDER_NOT_SET') });
        showToast('먼저 상단 또는 조판 패널에서 [어서 리소스 폴더]를 지정해 주세요.', 'warning');
        return;
      }
      const nextProfiles = profiles.map((p) => (p.id === updated.id && !isSystemProfileId(p.id) ? updated : p));
      const ok = await persistUserProfiles(nextProfiles, resourceFolder, undefined, 'local');
      if (!ok) {
        logError({ file: 'PublishingWorkspace.tsx', func: 'handleUpdateProfile', doing: 'userCssProfiles.json 저장', target: resourceFolder, error: new Error('PROFILE_PERSIST_FAILED') });
        showToast('서식 파일 저장에 실패했습니다. 리소스 폴더 연결을 확인해 주세요.', 'error');
        return;
      }
      setProfiles(nextProfiles);
      showToast(`서식 '${updated.name}'이(가) 저장되었습니다.`, 'success');
    },
    [profiles, resourceFolder, showToast]
  );

  const handleAddProfile = useCallback(async () => {
    if (!resourceFolder) {
      logError({ file: 'PublishingWorkspace.tsx', func: 'handleAddProfile', doing: '새 사용자 서식 생성 전 리소스 폴더 검증', target: 'new-profile', error: new Error('RESOURCE_FOLDER_NOT_SET') });
      showToast('먼저 상단 또는 조판 패널에서 [어서 리소스 폴더]를 지정해 주세요.', 'warning');
      return;
    }
    const newId = 'profile-' + Date.now();
    const count = profiles.filter((p) => !isSystemProfileId(p.id)).length + 1;
    const created = normalizeCssProfile(
      {
        ...DEFAULT_PROFILE,
        id: newId,
        name: `새 서식 ${count}`,
      },
      profiles
    );
    const nextProfiles = [...profiles, created];
    const ok = await persistUserProfiles(nextProfiles, resourceFolder, undefined, 'local');
    if (!ok) {
      logError({ file: 'PublishingWorkspace.tsx', func: 'handleAddProfile', doing: '새 사용자 서식 파일 저장', target: resourceFolder, error: new Error('PROFILE_PERSIST_FAILED') });
      showToast('새 서식을 파일에 저장하지 못했습니다. 리소스 폴더 연결을 확인해 주세요.', 'error');
      return;
    }
    setProfiles(nextProfiles);
    setActiveProfileId(newId);
    try { localStorage.setItem('onrivi_publishing_active_profile', newId); } catch {}
    showToast(`새 서식 '${created.name}'이(가) 생성되었습니다.`, 'success');
  }, [profiles, resourceFolder, showToast]);

  const handleDeleteProfile = useCallback(
    async (id: string) => {
      if (isSystemProfileId(id)) return;
      if (!resourceFolder) {
        logError({ file: 'PublishingWorkspace.tsx', func: 'handleDeleteProfile', doing: '사용자 서식 삭제 전 리소스 폴더 검증', target: id, error: new Error('RESOURCE_FOLDER_NOT_SET') });
        showToast('먼저 상단 또는 조판 패널에서 [어서 리소스 폴더]를 지정해 주세요.', 'warning');
        return;
      }
      const nextProfiles = profiles.filter((p) => p.id !== id);
      const ok = await persistUserProfiles(nextProfiles, resourceFolder, undefined, 'local');
      if (!ok) {
        logError({ file: 'PublishingWorkspace.tsx', func: 'handleDeleteProfile', doing: '사용자 서식 삭제 반영 저장', target: resourceFolder, error: new Error('PROFILE_PERSIST_FAILED') });
        showToast('서식 삭제를 파일에 저장하지 못했습니다. 리소스 폴더 연결을 확인해 주세요.', 'error');
        return;
      }
      setProfiles(nextProfiles);
      if (activeProfileId === id) {
        const fallbackId = SYSTEM_PROFILES.find((profile) => profile.id === 'onrivi-prose-book')?.id || SYSTEM_PROFILES[0].id;
        setActiveProfileId(fallbackId);
        try { localStorage.setItem('onrivi_publishing_active_profile', fallbackId); } catch {}
      }
      showToast('서식이 삭제되었습니다.', 'info');
    },
    [profiles, activeProfileId, resourceFolder, showToast]
  );

  const handleImportProfile = useCallback(
    async (imported: CssProfile) => {
      if (!resourceFolder) {
        logError({ file: 'PublishingWorkspace.tsx', func: 'handleImportProfile', doing: '서식 가져오기 전 리소스 폴더 검증', target: imported?.name || 'import', error: new Error('RESOURCE_FOLDER_NOT_SET') });
        showToast('먼저 상단 또는 조판 패널에서 [어서 리소스 폴더]를 지정해 주세요.', 'warning');
        return;
      }
      const merged = normalizeCssProfile(imported, profiles);
      const nextProfiles = [...profiles, merged];
      const ok = await persistUserProfiles(nextProfiles, resourceFolder, undefined, 'local');
      if (!ok) {
        logError({ file: 'PublishingWorkspace.tsx', func: 'handleImportProfile', doing: '가져온 서식 파일 저장', target: resourceFolder, error: new Error('PROFILE_PERSIST_FAILED') });
        showToast('가져온 서식을 파일에 저장하지 못했습니다. 리소스 폴더 연결을 확인해 주세요.', 'error');
        return;
      }
      setProfiles(nextProfiles);
      setActiveProfileId(merged.id);
      try { localStorage.setItem('onrivi_publishing_active_profile', merged.id); } catch {}
      showToast(`서식 '${merged.name}'이(가) 추가되었습니다.`, 'success');
    },
    [profiles, resourceFolder, showToast]
  );

  const closeFloatingToolbar = useCallback(() => {
    setFloatingToolbar((prev) => (prev.visible ? { ...prev, visible: false } : prev));
    visualCommandRef.current?.('RESTORE_ORIGIN');
  }, []);

  const syncFromProject = useCallback((nextProj: BookProject) => {
    setMetadata({ ...nextProj.metadata });
    const nextTheme = (nextProj.profiles?.epubTheme || 'EDITORIAL_SERIF') as EpubThemePreset;
    setEpubTheme(nextTheme);
    const t = nextProj.profiles?.typography || {};
    setTypography({
      fontSizePx: Number(t.fontSizePx) || 16,
      lineHeight: Number(t.lineHeight) || 1.75,
      marginPercent: Number(t.marginPercent ?? 4),
      textAlign: t.textAlign === 'left' || t.textAlign === 'justify' ? t.textAlign : nextTheme === 'EDITORIAL_SERIF' ? 'justify' : 'left',
    });
    if (nextProj.profiles?.printPdf && typeof nextProj.profiles.printPdf === 'object') {
      setPrintSettings((prev) => ({ ...prev, ...(nextProj.profiles.printPdf as any) }));
    }
  }, []);

  const refreshAutoAndCoverPreview = useCallback(
    async (root: string, proj: BookProject, item: BookItem | null, theme: EpubThemePreset, typo: PublishingTypography) => {
      const api = window.publishingAPI;
      if (!api || !root) return;
      try {
        const res = await api.renderDocumentView({
          projectRoot: root,
          item,
          project: proj,
          markdown: '',
          epubTheme: theme,
          typography: typo,
        });
        setCoverDataUrl(res.coverDataUrl || '');
        setAutoPreviewHtml(res.html || '');
      } catch (err) {
        logError({ file: 'PublishingWorkspace.tsx', func: 'refreshAutoAndCoverPreview', doing: '자동 항목·표지 미리보기 로드', target: item?.id || '', error: err });
      }
    },
    []
  );

  const openItem = useCallback(
    async (root: string, proj: BookProject, item: BookItem) => {
      const api = window.publishingAPI;
      if (!api) return;
      setActiveItem(item);
      setConflictOpen(false);
      setSavedIndicator('');
      const relPath = item.source === 'MANUAL' ? item.customPath || item.path : item.path;
      if (!relPath) {
        setActiveFilePath('');
        setActiveFileSha256('');
        setMarkdown('');
        setMarkdownDrawerOpen(false);
        await refreshAutoAndCoverPreview(root, proj, item, epubTheme, typography);
        return;
      }
      try {
        const loaded = await api.readItem({ projectRoot: root, relativePath: relPath });
        setActiveFilePath(relPath);
        setActiveFileSha256(loaded.sha256);
        setMarkdown(loaded.content);
        const documentProfile = extractFrontmatter(loaded.content).data?.css_profile;
        const savedLocalProfile = localStorage.getItem('onrivi_publishing_active_profile');
        setActiveProfileId(typeof documentProfile === 'string' && documentProfile
          ? String(documentProfile)
          : typeof proj.profiles?.activeProfileId === 'string' && proj.profiles.activeProfileId
          ? proj.profiles.activeProfileId
          : savedLocalProfile || SYSTEM_PROFILES.find((profile) => profile.id === 'onrivi-prose-book')?.id || SYSTEM_PROFILES[0].id);
      } catch (err) {
        logError({ file: 'PublishingWorkspace.tsx', func: 'openItem', doing: '원고 파일 열기', target: relPath, error: err });
        showToast(`원고를 열지 못했습니다: ${relPath}`, 'error');
      }
    },
    [epubTheme, typography, refreshAutoAndCoverPreview, showToast]
  );

  const applyProjectSave = useCallback(
    (saved: { ok?: boolean; project?: BookProject; sha256?: string }, rootOverride?: string) => {
      if (!saved?.ok || !saved.project) return null;
      const root = rootOverride || projectRoot;
      setProject(saved.project);
      setProjectSha256(saved.sha256 || '');
      syncFromProject(saved.project);
      const nextActive = activeItem ? saved.project.items.find((i) => i.id === activeItem.id) || null : null;
      setActiveItem(nextActive);
      void refreshAutoAndCoverPreview(root, saved.project, nextActive, epubTheme, typography);
      return saved.project;
    },
    [projectRoot, activeItem, syncFromProject, refreshAutoAndCoverPreview, epubTheme, typography]
  );

  const handleOpenFolder = async () => {
    const api = window.publishingAPI;
    if (!api) {
      showToast('Electron Publishing 앱 환경에서만 로컬 도서 폴더를 열 수 있습니다.', 'warning');
      return;
    }
    const folder = await api.selectFolder();
    if (!folder) return;
    try {
      let loaded: { projectRoot: string; project: BookProject; sha256: string };
      try {
        loaded = await api.loadProject(folder);
      } catch {
        loaded = await api.createProject({ projectRoot: folder, title: '새 도서 프로젝트' });
      }
      setProjectRoot(loaded.projectRoot);
      setProject(loaded.project);
      setProjectSha256(loaded.sha256);
      setMarkdownDrawerOpen(false);
      const savedLocalProfile = localStorage.getItem('onrivi_publishing_active_profile');
      setActiveProfileId(typeof loaded.project.profiles?.activeProfileId === 'string' && loaded.project.profiles.activeProfileId
        ? loaded.project.profiles.activeProfileId
        : savedLocalProfile || SYSTEM_PROFILES.find((profile) => profile.id === 'onrivi-prose-book')?.id || SYSTEM_PROFILES[0].id);
      syncFromProject(loaded.project);
      const firstEditable = loaded.project.items.find((i) => i.path || i.customPath) || loaded.project.items[0] || null;
      if (firstEditable) {
        await openItem(loaded.projectRoot, loaded.project, firstEditable);
      }
      await refreshAutoAndCoverPreview(
        loaded.projectRoot,
        loaded.project,
        firstEditable,
        (loaded.project.profiles?.epubTheme || 'EDITORIAL_SERIF') as EpubThemePreset,
        DEFAULT_TYPO
      );
      setStatusLines(['✅ 도서 프로젝트를 열었습니다.']);
    } catch (err) {
      logError({ file: 'PublishingWorkspace.tsx', func: 'handleOpenFolder', doing: '도서 프로젝트 폴더 열기', target: 'folder', error: err });
      showToast('도서 프로젝트를 여는 중 오류가 발생했습니다.', 'error');
    }
  };

  /**
   * ========================================================================================
   * [함수명] handleSelectResourceFolder - 어서와 공유할 리소스 폴더의 서식 파일을 검증한 뒤 출판에 연결합니다.
   * ==========================================================================================
   */
  const handleSelectResourceFolder = async () => {
    const api = window.publishingAPI;
    if (!api?.selectResourceFolder) return;
    let selected = resourceFolder;
    try {
      selected = await api.selectResourceFolder(resourceFolder) || '';
      if (!selected) return;
      const users = await fetchUserProfiles(selected, undefined, 'local');
      const normalized = users
        .filter((profile) => profile && profile.id !== 'default' && !isSystemProfileId(profile.id))
        .map((profile) => normalizeCssProfile(profile, SYSTEM_PROFILES));
      saveResourceSettings({ kind: 'local', path: selected }, 'local', { silent: true });
      setResourceFolder(selected);
      setProfiles([...SYSTEM_PROFILES, ...normalized]);
      showToast(`어서 리소스 폴더가 연결되었습니다. (사용자 서식 ${normalized.length}개 로드됨)`, 'success');
    } catch (err) {
      logError({ file: 'PublishingWorkspace.tsx', func: 'handleSelectResourceFolder', doing: '공용 리소스 폴더 서식 파일 검증', target: selected, error: err });
      showToast(err instanceof Error ? err.message : '리소스 폴더를 확인해 주세요.', 'error');
    }
  };

  const handleSaveFile = useCallback(
    async (forceOverwrite = false, silent = false) => {
      const api = window.publishingAPI;
      if (!api || !projectRoot || !activeFilePath) return false;
      try {
        const res = await api.saveItem({
          projectRoot,
          relativePath: activeFilePath,
          content: markdown,
          expectedSha256: activeFileSha256,
          forceOverwrite,
        });
        if (res.conflict) {
          setConflictOpen(true);
          showToast('외부(Author 등)에서 파일이 수정되어 덮어쓰기가 차단되었습니다.', 'warning');
          return false;
        }
        setConflictOpen(false);
        setActiveFileSha256(res.sha256);
        setSavedIndicator(silent ? '자동 저장됨' : '저장됨');
        if (!silent) {
          showToast('원고가 안전하게 저장되었습니다.', 'success');
        }
        return true;
      } catch (err) {
        logError({ file: 'PublishingWorkspace.tsx', func: 'handleSaveFile', doing: silent ? '원고 자동 저장' : '원고 저장', target: activeFilePath, error: err });
        if (!silent) {
          showToast('원고 저장에 실패했습니다.', 'error');
        }
        return false;
      }
    },
    [projectRoot, activeFilePath, markdown, activeFileSha256, showToast]
  );

  // 본문 수정 후 1.5초 유휴 시 자동 저장 (SHA-256 동시 수정 충돌 방어 유지)
  useEffect(() => {
    if (savedIndicator !== '수정됨' || !activeFilePath || !projectRoot || conflictOpen) return;
    const timer = setTimeout(() => {
      void handleSaveFile(false, true);
    }, 1500);
    return () => clearTimeout(timer);
  }, [savedIndicator, activeFilePath, projectRoot, conflictOpen, markdown, handleSaveFile]);

  /**
   * ========================================================================================
   * [함수명] handleNormalizeParagraphSpacing - 원고 내 중복 빈 줄(<p></p>, 연속 개행)을 정리하여 문단 간격을 통일합니다.
   * ==========================================================================================
   */
  const handleNormalizeParagraphSpacing = useCallback(() => {
    if (!activeFilePath || !markdown) return;
    const lines = markdown.split(/\r?\n/);
    const out: string[] = [];
    let inFence = false;
    let inFrontmatter = false;
    let blankRun = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (i === 0 && line.trim() === '---') {
        inFrontmatter = true;
        out.push(line);
        continue;
      }
      if (inFrontmatter) {
        out.push(line);
        if (line.trim() === '---') inFrontmatter = false;
        continue;
      }
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        blankRun = 0;
        out.push(line);
        continue;
      }
      if (inFence) {
        out.push(line);
        continue;
      }
      const trimmed = line.replace(/\u00A0/g, ' ').trim();
      const isEmptyMarker =
        trimmed === '' ||
        /^<p>\s*(?:&nbsp;|<br\s*\/?>)?\s*<\/p>$/i.test(trimmed) ||
        trimmed === '&nbsp;';
      if (isEmptyMarker) {
        blankRun += 1;
        if (blankRun === 1 && out.length > 0) {
          out.push('');
        }
        continue;
      }
      blankRun = 0;
      out.push(line);
    }

    const normalized = out.join('\n').replace(/\n+$/, '') + '\n';
    if (normalized === markdown) {
      showToast('이미 모든 문단 간격이 균일합니다.', 'info');
      return;
    }
    setMarkdown(normalized);
    setSavedIndicator('수정됨');
    showToast('불필요한 빈 줄을 정리하여 모든 문단 간격을 통일했습니다.', 'success');
  }, [activeFilePath, markdown, showToast]);

  // Ctrl+S / Ctrl+Enter 단축키 및 Onrivi 공통 단축키 리스너
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.('[data-onrivi-hotkey-input]')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        if (activeFilePath) {
          e.preventDefault();
          void handleSaveFile(false);
          return;
        }
      }
      // 출판 본문 집필 중 Ctrl+Enter 입력 시 표/코드블록 외부에서는 항상 즉시 페이지 나누기 실행
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && activeFilePath) {
        const targetEl = e.target as HTMLElement | null;
        if (!targetEl?.closest?.('table, pre, .visual-code-block, input, textarea, select')) {
          e.preventDefault();
          e.stopPropagation();
          visualCommandRef.current?.('pagebreak');
          return;
        }
      }
      const matched = configuredHotkeyItem(e, customHotkeys);
      if (matched) {
        if (matched.id === 'styleSettings') {
          e.preventDefault();
          setIsStyleModalOpen((prev) => !prev);
          return;
        }
        if (matched.id === 'emoji') {
          e.preventDefault();
          setEmojiPanelOpen((prev) => !prev);
          return;
        }
        if (matched.id === 'signature') {
          e.preventDefault();
          window.dispatchEvent(new CustomEvent('onrivi:open-signature-modal'));
          return;
        }
        if (matched.id === 'math' || matched.id === 'latex') {
          e.preventDefault();
          visualCommandRef.current?.('MATH');
          return;
        }
        if (matched.id === 'image') {
          e.preventDefault();
          visualCommandRef.current?.('IMAGE');
          return;
        }
        if (matched.id === 'youtube' || matched.id === 'video') {
          e.preventDefault();
          visualCommandRef.current?.('YOUTUBE');
          return;
        }
        if (matched.id === 'map') {
          e.preventDefault();
          visualCommandRef.current?.('MAP');
          return;
        }
        if (matched.id === 'table') {
          e.preventDefault();
          visualCommandRef.current?.('TABLE');
          return;
        }
        if (matched.id === 'now' || matched.id === 'calendar') {
          e.preventDefault();
          visualCommandRef.current?.('NOW');
          return;
        }
        // 에디터 서식 명령 단축키 전달
        if (visualCommandRef.current) {
          const handled = visualCommandRef.current(matched.id);
          if (handled) e.preventDefault();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [activeFilePath, handleSaveFile, customHotkeys]);

  const handleAddItem = async (title: string, type: BookItemType) => {
    const api = window.publishingAPI;
    if (!api || !projectRoot || !project) return;
    const saved = await api.addManuscript({
      projectRoot,
      project,
      title,
      type,
      expectedProjectSha256: projectSha256,
    });
    const nextProj = applyProjectSave(saved);
    if (nextProj) {
      const added = nextProj.items.find((i) => i.id === saved.item.id);
      if (added) await openItem(projectRoot, nextProj, added);
      setStatusLines([`✅ 새 구성 항목(${title})이 추가되었습니다.`]);
    }
  };

  const handleMoveItem = async (itemId: string, direction: 'UP' | 'DOWN') => {
    const api = window.publishingAPI;
    if (!api || !projectRoot || !project) return;
    const saved = await api.moveItem({ projectRoot, project, itemId, direction, expectedProjectSha256: projectSha256 });
    applyProjectSave(saved);
  };

  const handleToggleItem = async (itemId: string) => {
    const api = window.publishingAPI;
    if (!api || !projectRoot || !project) return;
    const saved = await api.toggleItem({ projectRoot, project, itemId, expectedProjectSha256: projectSha256 });
    applyProjectSave(saved);
  };

  const handleRemoveItem = async (itemId: string) => {
    const api = window.publishingAPI;
    if (!api || !projectRoot || !project) return;
    const saved = await api.removeItem({ projectRoot, project, itemId, expectedProjectSha256: projectSha256 });
    const nextProj = applyProjectSave(saved);
    if (nextProj && activeItem?.id === itemId) {
      setActiveFilePath('');
      setMarkdown('');
    }
  };

  const handleRenameItem = async (itemId: string, newTitle: string) => {
    const api = window.publishingAPI;
    if (!api || !projectRoot || !project) return;
    try {
      const saved = await api.renameItem({
        projectRoot,
        project,
        itemId,
        newTitle,
        expectedProjectSha256: projectSha256,
      });
      const nextProj = applyProjectSave(saved);
      if (nextProj) {
        showToast(`항목 이름이 변경되었습니다: ${newTitle}`, 'success');
        setStatusLines([`✅ 구성 항목 이름 변경: ${newTitle}`]);
      }
    } catch (err: any) {
      logError({
        file: 'PublishingWorkspace.tsx',
        func: 'handleRenameItem',
        doing: '구성 항목 이름 변경',
        target: itemId,
        error: err,
      });
      showToast(`이름 변경 실패: ${err?.message || err}`, 'error');
    }
  };

  const handleToggleAutoManual = async () => {
    const api = window.publishingAPI;
    if (!api || !projectRoot || !project || !activeItem) return;
    if (activeItem.source === 'AUTO') {
      const initialContent =
        activeItem.type === 'TITLE_PAGE'
          ? `# ${metadata.title || '도서 제목'}\n\n${metadata.subtitle ? `${metadata.subtitle}\n\n` : ''}${metadata.authors.length ? `저자: ${metadata.authors.join(', ')}\n\n` : ''}${metadata.publisher || ''}\n`
          : `## 판권 정보\n\n- 제목: ${metadata.title}\n- 저자: ${metadata.authors.join(', ')}\n- 출판사: ${metadata.publisher}\n- ISBN: ${metadata.isbn}\n- 발행일: ${metadata.publishedDate}\n`;
      const saved = await api.promoteManual({
        projectRoot,
        project,
        itemId: activeItem.id,
        initialContent,
        expectedProjectSha256: projectSha256,
      });
      const nextProj = applyProjectSave(saved);
      if (nextProj) {
        const updated = nextProj.items.find((i) => i.id === activeItem.id);
        if (updated) await openItem(projectRoot, nextProj, updated);
        setStatusLines([`✅ 수동 편집(MANUAL)으로 전환되었습니다: ${saved.customPath}`]);
      }
    } else {
      const saved = await api.revertAuto({
        projectRoot,
        project,
        itemId: activeItem.id,
        expectedProjectSha256: projectSha256,
      });
      const nextProj = applyProjectSave(saved);
      if (nextProj) {
        const updated = nextProj.items.find((i) => i.id === activeItem.id);
        if (updated) await openItem(projectRoot, nextProj, updated);
        setStatusLines(['✅ 자동 생성(AUTO)으로 복귀했습니다. (기존 수동 파일 백업 보존)']);
      }
    }
  };

  const handleSelectCover = async () => {
    const api = window.publishingAPI;
    if (!api || !projectRoot || !project) return;
    const res = await api.selectCoverImage({ projectRoot, project, expectedProjectSha256: projectSha256 });
    if (!res || res.canceled) return;
    applyProjectSave(res);
    if (res.imagePath) setStatusLines([`✅ 표지 이미지가 등록되었습니다: ${res.imagePath}`]);
  };

  const handleSaveSettings = async () => {
    const api = window.publishingAPI;
    if (!api || !projectRoot || !project) return;
    const next: BookProject = {
      ...project,
      configVersion: (project.configVersion || 1) + 1,
      metadata: { ...metadata, title: metadata.title.trim() || '제목 없는 도서' },
      profiles: {
        ...(project.profiles || {}),
        epubTheme,
        typography,
        printPdf: printSettings,
        activeProfileId,
      },
    };
    const saved = await api.saveProject({ projectRoot, project: next, expectedSha256: projectSha256 });
    if (applyProjectSave(saved)) {
      setStatusLines(['✅ 조판 설정(EPUB·종이책 인쇄 PDF) 및 메타데이터가 안전하게 저장되었습니다.']);
      showToast('조판·메타데이터가 저장되었습니다.', 'success');
    }
  };

  /**
   * ========================================================================================
   * [함수명] handleExportPdf - 종이책 인쇄용 내지 및 전체 표지 PDF를 조판하고 Electron을 통해 출력합니다.
   * ========================================================================================
   */
  const handleExportPdf = async (outputType: 'ALL' | 'INSIDE' | 'COVER' = 'ALL', openPreviewAfter = false) => {
    const api = window.publishingAPI;
    if (!api || !projectRoot || !project) {
      showToast('먼저 도서 프로젝트 폴더를 열어 주세요.', 'warning');
      return null;
    }
    if (savedIndicator === '수정됨' && activeFilePath) {
      if (!await handleSaveFile(false, true)) return null;
    }
    const typeLabel = outputType === 'INSIDE' ? '내지' : outputType === 'COVER' ? '전체 표지' : '내지 및 전체 표지';
    const profileFontSize = activeProfile.pageStyle.fontSize || '10.5pt';
    const profileFontSizePt = (parseFloat(profileFontSize) || 10.5) * (profileFontSize.endsWith('px') ? 0.75 : 1);
    const profileLineHeight = Number(activeProfile.rules.p?.['line-height'] || activeProfile.pageStyle.lineHeight) || typography.lineHeight;
    const profileFontFamily = /serif|batang|명조/i.test(activeProfile.pageStyle.fontFamily || '')
      ? 'serif'
      : activeProfile.pageStyle.fontFamily === 'inherit' ? (epubTheme === 'EDITORIAL_SERIF' ? 'serif' : 'sans-serif') : 'sans-serif';
    const exportProfileCss = generateExportCss(activeProfile);
    setStatusLines([`⏳ 종이책 인쇄용 [${typeLabel}] PDF 조판 및 출력 중...`]);
    if (!openPreviewAfter) setActiveRightPanel('REPORT');
    try {
      const res = await api.exportPdf({
        projectRoot,
        outputType,
        paperPresetId: printSettings.paperPresetId,
        customWidthMm: printSettings.customWidthMm,
        customHeightMm: printSettings.customHeightMm,
        paperTypeId: printSettings.paperTypeId,
        customThicknessMm: printSettings.customThicknessMm,
        margins: printSettings.margins,
        typography: {
          fontSizePt: profileFontSizePt,
          lineHeight: profileLineHeight,
          fontFamily: profileFontFamily,
        },
        oddChapterStart: printSettings.oddChapterStart,
        hasFlap: printSettings.hasFlap,
        flapWidthMm: printSettings.flapWidthMm,
        backDescription: printSettings.backDescription,
        spineTitle: printSettings.spineTitle || metadata.title,
        profileCss: exportProfileCss,
        profileFontUrl: activeProfile.pageStyle?.fontUrl || '',
        profileBackgroundColor: activeProfile.pageStyle?.backgroundColor || '#ffffff',
      });

      if (res?.ok) {
        const insideKb = res.insideBytes ? (res.insideBytes / 1024).toFixed(1) : '0';
        const coverKb = res.coverBytes ? (res.coverBytes / 1024).toFixed(1) : '0';
        setRecentOutputs((prev) => ({
          ...prev,
          insidePdfPath: res.insidePdfPath || prev.insidePdfPath,
          coverPdfPath: res.coverPdfPath || prev.coverPdfPath,
          insideHtmlPath: res.insideHtmlPath || prev.insideHtmlPath,
          coverHtmlPath: res.coverHtmlPath || prev.coverHtmlPath,
        }));
        setStatusLines(
          [
            `✅ 종이책 인쇄용 [${typeLabel}] PDF 조판·출력 완료`,
            `• 적용 서식: ${activeProfile.name}`,
            `• 규격 판형: ${res.paperPreset}`,
            `• 본문 지질: ${res.paperType}`,
            `• 책등(Spine) 두께: ${res.spineThicknessMm?.toFixed(1)} mm (페이지: ${res.pageCount} 쪽)`,
            res.insidePdfPath ? `• 내지 PDF: ${res.insidePdfPath} (${insideKb} KB)` : '',
            res.coverPdfPath ? `• 표지 PDF: ${res.coverPdfPath} (${coverKb} KB)` : '',
            res.insideHtmlPath ? `• 내지 미리보기: ${res.insideHtmlPath}` : '',
            res.coverHtmlPath ? `• 표지 미리보기: ${res.coverHtmlPath}` : '',
          ].filter(Boolean)
        );
        if (openPreviewAfter && res.insideHtmlPath) {
          const relFromRoot = res.insideHtmlPath.replace(projectRoot, '').replace(/^[/\\]/, '');
          const loaded = await api.readItem({ projectRoot, relativePath: relFromRoot });
          setPreviewModalState({
            isOpen: true,
            title: `${metadata.title} — 내지 인쇄 미리보기 (${activeProfile.name})`,
            htmlContent: loaded.content || '',
            htmlPath: res.insideHtmlPath,
            pdfPath: res.insidePdfPath,
          });
        } else {
          showToast(`종이책 [${typeLabel}] PDF 생성이 완료되었습니다!`, 'success');
        }
        return res;
      } else {
        setStatusLines([`❌ PDF 생성 실패: ${res?.error || '알 수 없는 오류'}`]);
        setActiveRightPanel('REPORT');
        showToast('PDF 생성에 실패했습니다.', 'error');
        return null;
      }
    } catch (err: any) {
      logError({
        file: 'PublishingWorkspace.tsx',
        func: 'handleExportPdf',
        doing: '종이책 PDF 조판·생성',
        target: projectRoot,
        error: err,
      });
      setStatusLines([`❌ PDF 생성 오류: ${err?.message || err}`]);
      setActiveRightPanel('REPORT');
      showToast('PDF 생성 중 오류가 발생했습니다.', 'error');
      return null;
    }
  };

  const handlePreflight = async () => {
    const api = window.publishingAPI;
    if (!api || !projectRoot || !project) return;
    const res = await api.preflight({ projectRoot, project });
    setStatusLines([
      res.ok ? '✅ 사전 검사 통과 (오류 0건)' : `❌ 사전 검사 오류 ${res.errors.length}건`,
      ...res.errors.map((e) => `• [오류] ${e.message}`),
      ...res.warnings.map((w) => `• [경고] ${w.message}`),
    ]);
    setActiveRightPanel('REPORT');
  };

  const handleExportEpub = async () => {
    const api = window.publishingAPI;
    if (!api || !projectRoot || !project) {
      showToast('먼저 도서 프로젝트 폴더를 열어 주세요.', 'warning');
      return;
    }
    setStatusLines(['⏳ 가변형 EPUB 3.3 생성 및 공식 EPUBCheck 검증 중...']);
    setActiveRightPanel('REPORT');
    try {
      const res = await api.exportEpub({ projectRoot });
      const kb = (res.bytes / 1024).toFixed(1);
      const epubCheckLine = res.epubcheck?.available
        ? `• EPUBCheck(${res.epubcheck.source}): ${res.epubcheck.status} (오류 ${res.epubcheck.errors.length}건, 경고 ${res.epubcheck.warnings.length}건)`
        : '• EPUBCheck: 미설치(내부 정적 검증 통과)';
      setRecentOutputs((prev) => ({
        ...prev,
        epubPath: res.outputPath,
      }));
      setStatusLines([
        res.ok ? '✅ EPUB 3.3 생성·검증 완료' : '⚠️ EPUB 3.3 생성 완료 (검증 오류 확인 필요)',
        `• 파일: ${res.outputPath}`,
        `• 크기: ${kb} KB`,
        `• 섹션 ${res.stats.sectionCount}개 / 이미지 ${res.stats.imageCount}개 / 표지 ${res.stats.hasCoverImage ? '포함' : '없음'}`,
        `• 내부 구조 검증: ${res.internalValidation.ok ? 'PASS (오류 0건)' : `FAIL (${res.internalValidation.errors.length}건)`}`,
        epubCheckLine,
        ...(res.epubcheck?.errors || []).slice(0, 5).map((e) => `• [EPUBCheck 오류] ${e.id}: ${e.message}`),
        ...(res.warnings || []).map((w) => `• [경고] ${w.message}`),
      ]);
      showToast(res.ok ? 'EPUB 3.3 생성 및 검증 완료!' : 'EPUB 생성 완료 (검증 경고 확인)', res.ok ? 'success' : 'warning');
    } catch (err: any) {
      logError({ file: 'PublishingWorkspace.tsx', func: 'handleExportEpub', doing: 'EPUB 3.3 생성', target: projectRoot, error: err });
      setStatusLines([`❌ EPUB 생성 실패: ${err?.message || err}`]);
      showToast('EPUB 생성에 실패했습니다.', 'error');
    }
  };

  /**
   * ========================================================================================
   * [함수명] handleExportFixedEpub - 4단계: 고정형 펼침면 EPUB 3.3 pre-paginated 패키징 및 생성
   * ========================================================================================
   */
  const handleExportFixedEpub = useCallback(async () => {
    const api = window.publishingAPI;
    if (!api || !projectRoot || !project) {
      showToast('먼저 도서 프로젝트 폴더를 열어 주세요.', 'warning');
      return;
    }
    if (!api.exportFixedEpub) {
      showToast('❌ 고정형 EPUB 출력 기능을 지원하지 않는 환경입니다.', 'error');
      return;
    }
    setStatusLines(['⏳ 고정형 펼침면 EPUB 3.3 생성 및 EPUBCheck 검증 중...']);
    setActiveRightPanel('REPORT');
    try {
      const res = await api.exportFixedEpub({
        projectRoot,
        widthMm: printSettings.customWidthMm || 152,
        heightMm: printSettings.customHeightMm || 225,
      });
      const kb = (res.bytes / 1024).toFixed(1);
      const epubCheckLine = res.epubcheck?.available
        ? `• EPUBCheck(${res.epubcheck.source}): ${res.epubcheck.status} (오류 ${res.epubcheck.errors.length}건, 경고 ${res.epubcheck.warnings.length}건)`
        : '• EPUBCheck: 미설치(내부 정적 검증 통과)';
      setRecentOutputs((prev) => ({
        ...prev,
        epubPath: res.outputPath,
      }));
      setStatusLines([
        res.ok ? '✅ 고정형 EPUB 3.3 생성·검증 완료' : '⚠️ 고정형 EPUB 생성 완료 (검증 경고 확인 필요)',
        `• 파일: ${res.outputPath}`,
        `• 크기: ${kb} KB`,
        `• 섹션/펼침면: ${res.stats?.sectionCount ?? '-'}개 / 이미지 ${res.stats?.imageCount ?? '-'}개`,
        epubCheckLine,
        ...(res.epubcheck?.errors || []).slice(0, 5).map((e) => `• [EPUBCheck 오류] ${e.id}: ${e.message}`),
        ...(res.warnings || []).map((w) => `• [경고] ${w.message}`),
      ]);
      showToast(res.ok ? '고정형 EPUB 3.3 생성 및 검증 완료!' : '고정형 EPUB 생성 완료 (경고 확인)', res.ok ? 'success' : 'warning');
    } catch (err: any) {
      logError({ file: 'PublishingWorkspace.tsx', func: 'handleExportFixedEpub', doing: '고정형 EPUB 3.3 생성', target: projectRoot, error: err });
      setStatusLines([`❌ 고정형 EPUB 생성 실패: ${err?.message || err}`]);
      showToast('고정형 EPUB 생성에 실패했습니다.', 'error');
    }
  }, [projectRoot, project, printSettings, showToast]);

  /**
   * ========================================================================================
   * [함수명] handleOpenFile - 시스템 기본 뷰어(Acrobat, 브라우저 등)로 파일을 엽니다.
   * ========================================================================================
   */
  const handleOpenFile = useCallback(
    async (filePath: string) => {
      const api = window.publishingAPI;
      if (!api || !filePath) return;
      const res = await api.openFile(filePath);
      if (!res?.ok) {
        showToast(res?.error || '파일을 열지 못했습니다.', 'error');
      }
    },
    [showToast]
  );

  /**
   * ========================================================================================
   * [함수명] handleOpenPrintPreview - 인쇄용 내지 또는 표지 HTML을 읽어 인앱 미리보기 모달을 엽니다.
   * ========================================================================================
   */
  const handleOpenPrintPreview = useCallback(
    async (kind: 'INSIDE' | 'COVER') => {
      const api = window.publishingAPI;
      if (!api || !projectRoot) return;
      const isInside = kind === 'INSIDE';
      const targetHtmlPath = recentOutputs[isInside ? 'insideHtmlPath' : 'coverHtmlPath'];
      if (!targetHtmlPath) {
        showToast('먼저 종이책 PDF를 한 번 생성해 주세요.', 'warning');
        return;
      }
      try {
        const title = isInside ? `${metadata.title} — 내지 인쇄 미리보기` : `${metadata.title} — 표지 전개도 미리보기`;
        const relFromRoot = targetHtmlPath.replace(projectRoot, '').replace(/^[/\\]/, '');
        const loaded = await api.readItem({ projectRoot, relativePath: relFromRoot });
        setPreviewModalState({
          isOpen: true,
          title,
          htmlContent: loaded.content || '',
          htmlPath: targetHtmlPath,
          pdfPath: isInside ? recentOutputs.insidePdfPath : recentOutputs.coverPdfPath,
        });
      } catch (err: any) {
        showToast('미리보기 HTML을 로드하지 못했습니다.', 'error');
      }
    },
    [projectRoot, recentOutputs, metadata.title, showToast]
  );

  // VisualDocumentEditor에서 이미지 붙여넣기/드래그 시 프로젝트 images/ 폴더로 안전 저장
  const handleImageFile = useCallback(
    async (file: Blob): Promise<string | null> => {
      const api = window.publishingAPI;
      if (!api || !projectRoot) return null;
      const ext = file.type?.split('/')[1]?.replace('jpeg', 'jpg') || 'png';
      const arrayBuf = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuf);
      let binary = '';
      for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
      const base64Data = btoa(binary);
      const res = await api.saveImageBinary({
        projectRoot,
        baseFileRel: activeFilePath,
        ext,
        base64Data,
      });
      return res?.ok ? res.hrefFromDoc : null;
    },
    [projectRoot, activeFilePath]
  );

  // 우측 조판 설정을 가운데 VisualDocumentEditor의 실시간 스타일로 연결
  const editorWrapperRef = useRef<HTMLDivElement>(null);

  // 📖 쪽 윤곽 / 인쇄 페이지 분할선 토글 (신국판/A5 규격 실시간 점선 및 쪽번호 오버레이)
  const [showPageGuides, setShowPageGuides] = useState<boolean>(true);

  useEffect(() => {
    try {
      localStorage.setItem('onrivi_tabs_page_guides', 'false');
    } catch {}
  }, []);

  const handleTogglePageGuides = useCallback(() => {
    setShowPageGuides((v) => !v);
  }, []);

  const activePaperPreset = printSettings.paperPresetId || 'SHINKUK';
  const effectivePaperSize = useMemo(() => {
    if (activePaperPreset === 'A4') return 'a4';
    if (activePaperPreset === 'A5') return 'a5';
    if (activePaperPreset === 'B5') return 'b5';
    if (activePaperPreset === 'CROWN_OCTAVO') return 'crown_octavo';
    return 'shinguk';
  }, [activePaperPreset]);

  const { paperWidthMm, paperHeightMm, paperLabel } = useMemo(() => {
    const presetId = printSettings.paperPresetId || 'SHINKUK';
    if (presetId === 'CROWN_OCTAVO') return { paperWidthMm: 128, paperHeightMm: 188, paperLabel: '46판 (128×188mm)' };
    if (presetId === 'A5') return { paperWidthMm: 148, paperHeightMm: 210, paperLabel: 'A5 국판 (148×210mm)' };
    if (presetId === 'B5') return { paperWidthMm: 182, paperHeightMm: 257, paperLabel: 'B5 46배판 (182×257mm)' };
    if (presetId === 'A4') return { paperWidthMm: 210, paperHeightMm: 297, paperLabel: 'A4 (210×297mm)' };
    if (presetId === 'CUSTOM') {
      const w = Number(printSettings.customWidthMm) || 152;
      const h = Number(printSettings.customHeightMm) || 225;
      return { paperWidthMm: w, paperHeightMm: h, paperLabel: `사용자 지정 (${w}×${h}mm)` };
    }
    return { paperWidthMm: 152, paperHeightMm: 225, paperLabel: '신국판 (152×225mm)' };
  }, [printSettings.paperPresetId, printSettings.customWidthMm, printSettings.customHeightMm]);

  const effectiveMargins = useMemo(() => {
    if (printSettings.margins) return printSettings.margins;
    const preset = printSettings.paperPresetId || 'SHINKUK';
    return DEFAULT_PAPER_MARGINS[preset] || { inner: 20, outer: 16, top: 18, bottom: 20 };
  }, [printSettings.margins, printSettings.paperPresetId]);

  const effectivePageStyle = useMemo(() => {
    return {
      ...activeProfile.pageStyle,
      paperSize: effectivePaperSize,
      customWidthMm: paperWidthMm,
      customHeightMm: paperHeightMm,
      orientation: 'portrait' as const,
      marginTop: `${effectiveMargins.top}mm`,
      marginBottom: `${effectiveMargins.bottom}mm`,
      marginLeft: `${effectiveMargins.inner}mm`,
      marginRight: `${effectiveMargins.outer}mm`,
    };
  }, [activeProfile.pageStyle, effectivePaperSize, activePaperPreset, paperWidthMm, paperHeightMm, effectiveMargins]);

  // 1mm = 96 / 25.4 = 약 3.7795px (브라우저 표준 96 DPI)
  const sheetWidthPx = useMemo(() => Math.round(paperWidthMm * (96 / 25.4)), [paperWidthMm]);
  const sheetHeightPx = useMemo(() => Math.round(paperHeightMm * (96 / 25.4)), [paperHeightMm]);
  const sheetPaddingTopPx = useMemo(() => Math.round(effectiveMargins.top * (96 / 25.4)), [effectiveMargins.top]);
  const sheetPaddingBottomPx = useMemo(() => Math.round(effectiveMargins.bottom * (96 / 25.4)), [effectiveMargins.bottom]);
  const sheetPaddingLeftPx = useMemo(() => Math.round(effectiveMargins.inner * (96 / 25.4)), [effectiveMargins.inner]);
  const sheetPaddingRightPx = useMemo(() => Math.round(effectiveMargins.outer * (96 / 25.4)), [effectiveMargins.outer]);

  const isSpreadView = Boolean(activeFilePath && (editorMode === 'SPREAD' || (epubLayoutType === 'FIXED_LAYOUT' && markdown.includes(':::scene'))));

  const picturebookProfile = useMemo<CssProfile>(() => ({
    ...activeProfile,
    pageStyle: {
      ...effectivePageStyle,
      orientation: 'landscape',
    },
    layout: {
      schemaVersion: 1,
      type: 'picturebook',
      cover: activeProfile.layout?.cover || 'image-right',
      imageRatio: activeProfile.layout?.imageRatio ?? 0.5,
      imageFit: activeProfile.layout?.imageFit || 'contain',
      gap: activeProfile.layout?.gap || '24px',
      pageNumbers: activeProfile.layout?.pageNumbers ?? true,
      ...activeProfile.layout,
    },
  }), [activeProfile, effectivePageStyle]);

  const editorContainerStyle = useMemo<React.CSSProperties>(
    () => (
      isSpreadView
        ? {
            width: '100%',
            maxWidth: '1080px',
            minHeight: `${sheetHeightPx}px`,
            padding: '16px',
            boxSizing: 'border-box',
            backgroundColor: 'transparent',
            border: 'none',
            boxShadow: 'none',
          }
        : {
            width: `${sheetWidthPx}px`,
            minHeight: `${sheetHeightPx}px`,
            paddingTop: `${sheetPaddingTopPx}px`,
            paddingBottom: `${sheetPaddingBottomPx}px`,
            paddingLeft: `${sheetPaddingLeftPx}px`,
            paddingRight: `${sheetPaddingRightPx}px`,
            boxSizing: 'border-box',
            backgroundColor: effectivePageStyle.backgroundColor || '#ffffff',
            fontFamily: effectivePageStyle.fontFamily || 'inherit',
            fontSize: effectivePageStyle.fontSize || '16px',
            lineHeight: effectivePageStyle.lineHeight || 1.5,
            textAlign: activeProfile.rules.p?.['text-align'] as React.CSSProperties['textAlign'] || 'left',
          }
    ),
    [isSpreadView, sheetWidthPx, sheetHeightPx, sheetPaddingTopPx, sheetPaddingBottomPx, sheetPaddingLeftPx, sheetPaddingRightPx, effectivePageStyle, activeProfile.rules.p]
  );

  const coverPath = project?.items.find((i) => i.type === 'COVER')?.imagePath || '';
  const canToggleSource = activeItem && (activeItem.type === 'TITLE_PAGE' || activeItem.type === 'COPYRIGHT' || activeItem.type === 'TOC');

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-slate-100 dark:bg-slate-950 text-zinc-900 dark:text-zinc-100">
      {/* 상단 앱 헤더 (타이틀 및 현재 경로만 간결히 표시) */}
      <header className="h-[44px] shrink-0 px-4 bg-white dark:bg-slate-900 border-b border-[#e2e8f0] dark:border-slate-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <h1 className="text-[14px] font-extrabold text-[#1d4ed8] dark:text-blue-400 whitespace-nowrap">
            📘 Onrivi Publishing
          </h1>
          <span className="font-mono text-xs font-bold text-zinc-700 dark:text-zinc-300 truncate">
            {projectRoot || '도서 폴더를 열어 주세요'}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0 text-xs">
          {activeFilePath && (
            <span className="font-mono font-bold text-zinc-700 dark:text-zinc-300 truncate max-w-[260px]">
              {activeFilePath}
            </span>
          )}
          {savedIndicator && (
            <span className="text-[11px] font-bold text-teal-700 dark:text-teal-400">({savedIndicator})</span>
          )}
        </div>
      </header>

      {/* 4단 메인 워크스페이스: 좌측 통합 메뉴 | 도서 구성 패널(토글) | 중앙 위지윅 에디터 | 우측 조판 패널(토글) */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* 좌측 통합 메뉴 (LNB) */}
        <nav
          aria-label="출판 작업 메뉴"
          className="w-[168px] shrink-0 bg-sidebar-luxury border-r border-[#e2e8f0] dark:border-slate-800 p-2.5 flex flex-col gap-3.5 overflow-y-auto select-none"
        >
          {/* 1. 화면 패널 토글 */}
          <div className="flex flex-col gap-1">
            <div className="px-2 text-[10px] font-extrabold tracking-wider text-zinc-500 dark:text-zinc-400 uppercase">
              화면 패널
            </div>
            <button
              type="button"
              onClick={() => setIsOutlineOpen((v) => !v)}
              className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors flex items-center justify-between cursor-pointer ${
                isOutlineOpen
                  ? 'bg-[#1d4ed8]/10 dark:bg-[#1d4ed8]/20 text-blue-700 dark:text-blue-400 font-extrabold shadow-xs'
                  : 'text-zinc-700 dark:text-zinc-300 font-semibold hover:bg-slate-200/70 dark:hover:bg-slate-800/70'
              }`}
              title="도서 구성 메뉴 패널 열기/숨기기"
            >
              <span>📚 도서 구성</span>
              <span className="text-[10px] font-mono">{isOutlineOpen ? 'ON' : 'OFF'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveRightPanel((prev) => (prev === 'TYPESETTING' ? 'NONE' : 'TYPESETTING'))}
              className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors flex items-center justify-between cursor-pointer ${
                activeRightPanel === 'TYPESETTING'
                  ? 'bg-[#1d4ed8]/10 dark:bg-[#1d4ed8]/20 text-blue-700 dark:text-blue-400 font-extrabold shadow-xs'
                  : 'text-zinc-700 dark:text-zinc-300 font-semibold hover:bg-slate-200/70 dark:hover:bg-slate-800/70'
              }`}
              title="조판 설정 패널 열기/숨기기"
            >
              <span>📐 조판 설정</span>
              <span className="text-[10px] font-mono">{activeRightPanel === 'TYPESETTING' ? 'ON' : 'OFF'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveRightPanel((prev) => (prev === 'METADATA' ? 'NONE' : 'METADATA'))}
              className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors flex items-center justify-between cursor-pointer ${
                activeRightPanel === 'METADATA'
                  ? 'bg-[#1d4ed8]/10 dark:bg-[#1d4ed8]/20 text-blue-700 dark:text-blue-400 font-extrabold shadow-xs'
                  : 'text-zinc-700 dark:text-zinc-300 font-semibold hover:bg-slate-200/70 dark:hover:bg-slate-800/70'
              }`}
              title="도서 메타데이터 패널 열기/숨기기"
            >
              <span>📋 도서 정보</span>
              <span className="text-[10px] font-mono">{activeRightPanel === 'METADATA' ? 'ON' : 'OFF'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveRightPanel((prev) => (prev === 'REPORT' ? 'NONE' : 'REPORT'))}
              className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors flex items-center justify-between cursor-pointer ${
                activeRightPanel === 'REPORT'
                  ? 'bg-[#1d4ed8]/10 dark:bg-[#1d4ed8]/20 text-blue-700 dark:text-blue-400 font-extrabold shadow-xs'
                  : 'text-zinc-700 dark:text-zinc-300 font-semibold hover:bg-slate-200/70 dark:hover:bg-slate-800/70'
              }`}
              title="검사 및 출판 결과 패널 열기/숨기기"
            >
              <span>🛡️ 검사 · 결과</span>
              <span className="text-[10px] font-mono">{activeRightPanel === 'REPORT' ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          {/* 2. 프로젝트 */}
          <div className="flex flex-col gap-1 border-t border-slate-200/80 dark:border-slate-800 pt-2.5">
            <div className="px-2 text-[10px] font-extrabold tracking-wider text-zinc-500 dark:text-zinc-400 uppercase">
              프로젝트
            </div>
            <button
              type="button"
              onClick={() => void handleOpenFolder()}
              className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-bold text-blue-700 dark:text-blue-400 bg-[#1d4ed8]/10 hover:bg-[#1d4ed8]/15 transition-colors cursor-pointer"
            >
              📂 도서 폴더 열기
            </button>
            <button
              type="button"
              onClick={() => void handleSelectResourceFolder()}
              title={resourceFolder || '온리비 어서 공용 리소스 폴더 지정'}
              className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-slate-200/70 dark:hover:bg-slate-800/70 transition-colors truncate cursor-pointer"
            >
              🗂️ 리소스 폴더
            </button>
            <button
              type="button"
              disabled={!activeFilePath}
              onClick={() => void handleSaveFile(false)}
              className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-slate-200/70 dark:hover:bg-slate-800/70 disabled:opacity-40 transition-colors cursor-pointer"
            >
              💾 원고 저장
            </button>
            <button
              type="button"
              disabled={!projectRoot}
              onClick={() => void window.publishingAPI?.openOutputFolder({ projectRoot })}
              className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-slate-200/70 dark:hover:bg-slate-800/70 disabled:opacity-40 transition-colors cursor-pointer"
            >
              📁 출력 폴더
            </button>
          </div>

          {/* 3. 편집 도구 */}
          <div className="flex flex-col gap-1 border-t border-slate-200/80 dark:border-slate-800 pt-2.5">
            <div className="px-2 text-[10px] font-extrabold tracking-wider text-zinc-500 dark:text-zinc-400 uppercase">
              편집 도구
            </div>
            <button
              type="button"
              disabled={!activeFilePath}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => visualCommandRef.current?.('pagebreak')}
              title="현재 커서 위치에서 강제 페이지 나누기 (Ctrl+Enter)"
              className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-slate-200/70 dark:hover:bg-slate-800/70 disabled:opacity-40 transition-colors cursor-pointer"
            >
              ✂️ 페이지 나누기
            </button>
            <button
              type="button"
              disabled={!activeFilePath}
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleNormalizeParagraphSpacing}
              title="불필요한 빈 줄을 정리하여 모든 문단 간격을 동일하게 통일"
              className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-slate-200/70 dark:hover:bg-slate-800/70 disabled:opacity-40 transition-colors cursor-pointer"
            >
              🧹 간격 통일
            </button>
            <button
              type="button"
              disabled={!activeFilePath}
              onClick={handleTogglePageGuides}
              title={`실제 출판 판형(${paperLabel}) 기준 쪽 끝 점선 가이드 표시`}
              className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs transition-colors flex items-center justify-between disabled:opacity-40 cursor-pointer ${
                showPageGuides
                  ? 'bg-[#1d4ed8]/10 dark:bg-[#1d4ed8]/20 text-blue-700 dark:text-blue-400 font-extrabold shadow-xs'
                  : 'text-zinc-700 dark:text-zinc-300 font-semibold hover:bg-slate-200/70 dark:hover:bg-slate-800/70'
              }`}
            >
              <span>📄 쪽 윤곽</span>
              <span className="text-[10px] font-mono">{showPageGuides ? 'ON' : 'OFF'}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsStyleModalOpen(true)}
              className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-slate-200/70 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
            >
              🎨 서식 관리
            </button>
          </div>

          {/* 4. 출판 · 검사 */}
          <div className="flex flex-col gap-1 border-t border-slate-200/80 dark:border-slate-800 pt-2.5">
            <div className="px-2 text-[10px] font-extrabold tracking-wider text-zinc-500 dark:text-zinc-400 uppercase">
              출판 · 검사
            </div>
            <button
              type="button"
              disabled={!project}
              onClick={() => void handleExportPdf('INSIDE', true)}
              className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-bold text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/40 disabled:opacity-40 transition-colors cursor-pointer"
            >
              👁️ 인쇄 미리보기
            </button>
            <button
              type="button"
              disabled={!project}
              onClick={() => void handlePreflight()}
              className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-slate-200/70 dark:hover:bg-slate-800/70 disabled:opacity-40 transition-colors cursor-pointer"
            >
              ✅ 사전 검사
            </button>
            <button
              type="button"
              disabled={!project}
              onClick={() => void handleExportEpub()}
              className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-bold text-[#1d4ed8] dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 disabled:opacity-40 transition-colors cursor-pointer"
            >
              📘 EPUB 생성
            </button>
            <button
              type="button"
              disabled={!project}
              onClick={() => void handleExportPdf('ALL')}
              className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-bold text-[#0d9488] dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/40 disabled:opacity-40 transition-colors cursor-pointer"
            >
              📄 종이책 PDF
            </button>
          </div>
        </nav>

        {isOutlineOpen && (
          <BookOutlineSidebar
            items={project?.items || []}
            activeItemId={activeItem?.id || null}
            disabled={!project}
            onSelectItem={(item) => {
              if (projectRoot && project) void openItem(projectRoot, project, item);
            }}
            onAddItem={handleAddItem}
            onRenameItem={handleRenameItem}
            onMoveItem={handleMoveItem}
            onToggleItem={handleToggleItem}
            onRemoveItem={handleRemoveItem}
            onClose={() => setIsOutlineOpen(false)}
          />
        )}

        {/* 가운데: 실제 온리비 어서 VisualDocumentEditor (문서보기 기본) + 별도 마크다운 원문 패널 */}
        <main className="flex-1 min-w-0 flex flex-col bg-slate-200/70 dark:bg-slate-900 relative overflow-hidden">
          {conflictOpen && (
            <div className="px-4 py-2.5 bg-red-50 border-b border-red-200 text-red-800 text-xs font-bold flex items-center justify-between gap-2 shrink-0">
              <span>⚠️ 외부(Onrivi Author 등)에서 이 파일이 수정되었습니다. 덮어쓰기가 차단되었습니다.</span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    if (projectRoot && project && activeItem) void openItem(projectRoot, project, activeItem);
                  }}
                  className="px-2.5 py-1 rounded-md border border-red-300 bg-white text-red-900 font-bold"
                >
                  최신 다시 불러오기
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveFile(true)}
                  className="px-2.5 py-1 rounded-md bg-red-700 text-white font-bold"
                >
                  강제 덮어쓰기
                </button>
              </div>
            </div>
          )}

          {/* 에디터 상단 상태 바 (최소 정보 및 문맥 전용 전환만 유지) */}
          <div className="px-3.5 py-1.5 bg-white dark:bg-slate-950 border-b border-[#e2e8f0] dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 text-[11px] font-black shrink-0 flex items-center gap-1">
                <span>📖</span>
                <span>위지윅 집필</span>
              </span>
              <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300 truncate">
                {activeItem ? activeItem.title : '선택된 원고 없음'} · {paperLabel}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {canToggleSource && (
                <button
                  type="button"
                  onClick={() => void handleToggleAutoManual()}
                  className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 text-xs font-bold text-zinc-900 dark:text-zinc-100"
                >
                  {activeItem?.source === 'AUTO' ? '수동 편집 전환(MANUAL)' : '자동 생성 복귀(AUTO)'}
                </button>
              )}
              {activeFilePath && markdown.includes(':::scene') && (
                <button
                  type="button"
                  onClick={() => setEditorMode((m) => (m === 'SPREAD' ? 'VISUAL' : 'SPREAD'))}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-bold transition-all ${
                    editorMode === 'SPREAD'
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                      : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-zinc-900 dark:text-zinc-100 hover:bg-slate-100'
                  }`}
                  title="2쪽 펼침면(Spread) 레이아웃 편집기"
                >
                  🖼️ 펼침면 편집
                </button>
              )}
            </div>
          </div>

          {/* 가운데 본문 영역 */}
          {!project ? (
            <div className="flex-1 min-h-0 overflow-y-auto p-6 flex justify-center items-start">
              <div className="w-full max-w-[840px] min-h-[400px] bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl shadow-md py-12 text-center text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                상단의 <strong>도서 폴더 열기</strong> 버튼을 눌러 도서 프로젝트를 열어 주세요.
              </div>
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-auto p-6 pb-16 flex justify-center items-start bg-slate-200/80 dark:bg-slate-900">
              <div
                id="onrivi-publishing-pages"
                ref={editorWrapperRef}
                data-publishing="true"
                className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg shadow-xl custom-preview-container onrivi-content-root relative transition-all shrink-0"
                style={editorContainerStyle}
              >
                {/* 온리비 어서 공용 서식 CSS 주입 및 페이지 나누기 시각 분할선 스타일 */}
                <style>{dynamicCssString}</style>
                <style>{`
                  [data-publishing="true"] .visual-document-surface { padding: 0 !important; min-height: 0; }
                  /* 출판 집필 화면 첫 번째 블록(H1/H2/P 등) 상단 마진 상쇄 (용지 여백과의 중복 방지) */
                  [data-publishing="true"] .visual-document-surface > :first-child,
                  [data-publishing="true"].custom-preview-container .visual-document-surface > :first-child,
                  [data-publishing="true"].onrivi-content-root .visual-document-surface > :first-child {
                    margin-top: 0 !important;
                  }
                `}</style>
                <style>{`
                  /* 위지윅 에디터 내부 페이지 나누기(Ctrl+Enter) 시각적 분할선 */
                  #onrivi-publishing-pages[data-publishing="true"] .onrivi-page-break,
                  #onrivi-publishing-pages[data-publishing="true"] [data-onrivi-page-break="true"] {
                    display: block !important;
                    position: relative !important;
                    height: auto !important;
                    margin: 24px -12px !important;
                    padding: 10px 16px !important;
                    background: linear-gradient(90deg, #f1f5f9 0%, #e2e8f0 50%, #f1f5f9 100%) !important;
                    border-top: 2px dashed #64748b !important;
                    border-bottom: 2px dashed #64748b !important;
                    text-align: center !important;
                    font-size: 11px !important;
                    font-weight: 800 !important;
                    line-height: 1.4 !important;
                    color: #334155 !important;
                    user-select: none !important;
                    box-shadow: inset 0 2px 4px rgba(0,0,0,0.04) !important;
                    border-radius: 4px !important;
                    cursor: pointer !important;
                  }
                  #onrivi-publishing-pages[data-publishing="true"] .onrivi-page-break::after,
                  #onrivi-publishing-pages[data-publishing="true"] [data-onrivi-page-break="true"]::after {
                    display: inline !important;
                    content: '✂️ ─── [페이지 나누기 (Ctrl+Enter)] 다음 쪽으로 인쇄 분할 (클릭 후 Delete로 취소) ───' !important;
                    letter-spacing: 0.04em !important;
                  }
                  .dark #onrivi-publishing-pages[data-publishing="true"] .onrivi-page-break,
                  .dark #onrivi-publishing-pages[data-publishing="true"] [data-onrivi-page-break="true"] {
                    background: linear-gradient(90deg, #1e293b 0%, #0f172a 50%, #1e293b 100%) !important;
                    border-top-color: #64748b !important;
                    border-bottom-color: #64748b !important;
                    color: #cbd5e1 !important;
                  }
                `}</style>
                {isSpreadView ? (
                  <PicturebookPreview
                    content={markdown}
                    profile={picturebookProfile}
                    fingerprint={exportContentFingerprint(markdown)}
                    onChange={(nextMd: string) => {
                      setMarkdown(nextMd);
                      setSavedIndicator('수정됨');
                    }}
                    renderMarkdown={(part: string) => (
                      <MarkdownViewer
                        content={part}
                        suppressBibliography
                      />
                    )}
                    editorOptions={{
                      documentId: activeItem?.id || activeFilePath,
                      onImageFile: handleImageFile,
                      customHotkeys,
                      customCommands: customSlashCommands,
                    }}
                  />
                ) : activeFilePath ? (
                <>
                  <VisualDocumentEditor
                    key={`${projectRoot}:${activeFilePath}`}
                    content={markdown}
                    onChange={(nextMd) => {
                      setMarkdown(nextMd);
                      setSavedIndicator('수정됨');
                    }}
                    documentId={activeItem?.id || activeFilePath}
                    currentFilePath={activeFilePath}
                    commandRef={visualCommandRef}
                    floatingToolbarVisible={floatingToolbar.visible}
                    onFloatingToolbar={(visible, position) => {
                      const top = position.top + 48;
                      setFloatingToolbar((prev) =>
                        prev.visible === visible && (!visible || (prev.top === top && prev.left === position.left))
                          ? prev
                          : { visible, top, left: position.left }
                      );
                    }}
                    renderImage={(source) => {
                      const imgInfo = visualImageDetails(source);
                      if (!imgInfo.path) return null;
                      return <ProjectImage projectRoot={projectRoot} baseFileRel={activeFilePath} source={imgInfo.path} />;
                    }}
                    onImageFile={handleImageFile}
                    onToast={showToast}
                    onFormulaDialog={(apply, initialLatex) => {
                      visualFormulaInsertRef.current = apply;
                      setFormulaModalInitialLatex(initialLatex || '');
                      setIsFormulaModalOpen(true);
                    }}
                    onImageDialog={(source, insert) => {
                      const details = source ? visualImageDetails(source) : { path: '', alt: '' };
                      const path = details.path;
                      const params = new URLSearchParams(path.includes('?') ? path.slice(path.indexOf('?') + 1) : '');
                      const captionPos = params.get('caption');
                      visualImageInsertRef.current = insert;
                      setEditingImageInfo({
                        path,
                        alt: details.alt,
                        width: params.get('width') || '',
                        height: params.get('height') || '',
                        align: params.get('align') || 'center',
                        captionPos: captionPos === 'top' || captionPos === 'bottom' ? captionPos : undefined,
                        range: { visualImage: true },
                      });
                      setIsImageModalOpen(true);
                    }}
                    onMediaDialog={(kind, source, insert) => {
                      const mediaKind = kind === 'map' ? 'map' : 'video';
                      visualMediaInsertRef.current = { kind: mediaKind, insert };
                      setMediaDialogSource({ kind: mediaKind, source: source || '' });
                      if (kind === 'map') {
                        setIsMapModalOpen(true);
                      } else {
                        setYoutubeInitialUrl(null);
                        setIsYoutubeModalOpen(true);
                      }
                    }}
                    customHotkeys={customHotkeys}
                    customCommands={customSlashCommands}
                    headingNumbering={activeProfile.headingNumbering}
                    pageStyle={effectivePageStyle}
                    onStyleSettings={() => setIsStyleModalOpen(true)}
                  />
                  {showPageGuides && activeFilePath && (
                    <DocumentPageGuides
                      host={editorWrapperRef}
                      style={effectivePageStyle}
                      source={markdown}
                    />
                  )}
                </>
              ) : (
                <div className="space-y-4">
                  <div
                    className="custom-preview-container onrivi-content-root prose dark:prose-invert max-w-none"
                    dangerouslySetInnerHTML={{ __html: autoPreviewHtml }}
                  />
                  {canToggleSource && (
                    <div className="pt-4 border-t border-slate-200 dark:border-slate-800 text-center">
                      <button
                        type="button"
                        onClick={() => void handleToggleAutoManual()}
                        className="px-3.5 py-2 rounded-lg bg-[#1d4ed8] hover:bg-blue-800 text-white text-xs font-bold"
                      >
                        이 항목을 수동 편집(MANUAL)으로 전환하여 에디터에서 직접 편집하기
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

          {/* 별도 마크다운 원문 조회/편집 패널 (Monaco Editor) */}
          {markdownDrawerOpen && activeFilePath && (
            <div className="absolute inset-0 top-[45px] z-30 bg-white dark:bg-slate-950 flex flex-col border-t border-slate-300 dark:border-slate-700">
              <div className="px-4 py-2 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                  📝 마크다운 원문 조회 및 편집 ({activeFilePath})
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void handleSaveFile(false)}
                    className="px-3 py-1 rounded-lg bg-[#1d4ed8] text-white text-xs font-bold"
                  >
                    원고 저장
                  </button>
                  <button
                    type="button"
                    onClick={() => setMarkdownDrawerOpen(false)}
                    className="px-3 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
                  >
                    📖 문서보기로 돌아가기
                  </button>
                </div>
              </div>
              <div className="flex-1 min-h-0">
                <MonacoEditor
                  height="100%"
                  defaultLanguage="markdown"
                  value={markdown}
                  onChange={(val) => {
                    setMarkdown(val ?? '');
                    setSavedIndicator('수정됨');
                  }}
                  options={{
                    wordWrap: 'on',
                    minimap: { enabled: false },
                    fontSize: 14,
                    lineHeight: 24,
                    padding: { top: 16, bottom: 16 },
                  }}
                />
              </div>
            </div>
          )}
        </main>

        {/* 우측: 독립 패널 (조판 설정 | 도서 정보 | 검사·결과 — 트리거 발생 시 자동 표시) */}
        {activeRightPanel === 'TYPESETTING' && (
          <TypesettingPanel
            disabled={!project}
            coverPath={coverPath}
            coverDataUrl={coverDataUrl}
            epubTheme={epubTheme}
            epubLayoutType={epubLayoutType}
            onChangeEpubLayoutType={setEpubLayoutType}
            typography={typography}
            activeProfileName={activeProfile.name}
            profiles={profiles}
            activeProfileId={activeProfileId}
            onSelectProfile={handleProfileChange}
            resourceFolder={resourceFolder}
            onSelectResourceFolder={handleSelectResourceFolder}
            printSettings={printSettings}
            spineThicknessMm={spineThicknessMm}
            coverDims={coverDims}
            estimatedPages={estimatedPages}
            onOpenStyleSettings={() => setIsStyleModalOpen(true)}
            onSelectCover={handleSelectCover}
            onChangeTheme={(nextTheme) => {
              setEpubTheme(nextTheme);
              if (projectRoot && project) void refreshAutoAndCoverPreview(projectRoot, project, activeItem, nextTheme, typography);
            }}
            onChangeTypography={(nextTypo) => {
              setTypography(nextTypo);
              if (projectRoot && project) void refreshAutoAndCoverPreview(projectRoot, project, activeItem, epubTheme, nextTypo);
            }}
            onChangePrintSettings={setPrintSettings}
            onSaveSettings={handleSaveSettings}
            onExportPdf={handleExportPdf}
            onExportFixedEpub={handleExportFixedEpub}
            onClose={() => setActiveRightPanel('NONE')}
          />
        )}
        {activeRightPanel === 'METADATA' && (
          <BookMetadataPanel
            disabled={!project}
            metadata={metadata}
            onChangeMetadata={setMetadata}
            onSaveSettings={handleSaveSettings}
            onClose={() => setActiveRightPanel('NONE')}
          />
        )}
        {activeRightPanel === 'REPORT' && (
          <PublishReportPanel
            statusLines={statusLines}
            recentOutputs={recentOutputs}
            onOpenFile={handleOpenFile}
            onOpenPrintPreview={handleOpenPrintPreview}
            onOpenOutputFolder={() => void window.publishingAPI?.openOutputFolder({ projectRoot })}
            onClose={() => setActiveRightPanel('NONE')}
          />
        )}
      </div>

      {/* 플로팅 서식 툴바 (Onrivi Author EditorCore와 1:1 동일 구성·아이콘·명령) */}
      <PublishingFloatingToolbar
        toolbar={floatingToolbar}
        onMove={setFloatingToolbar}
        onClose={closeFloatingToolbar}
        onExecute={(cmd, closeAfter) => {
          visualCommandRef.current?.(cmd);
          if (closeAfter) {
            setFloatingToolbar((prev) => (prev.visible ? { ...prev, visible: false } : prev));
          }
        }}
      />

      {/* 온리비 이모지 패널 */}
      {emojiPanelOpen && (
        <div className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/25" onClick={() => setEmojiPanelOpen(false)}>
          <div className="relative w-[360px] h-[540px]" onClick={(e) => e.stopPropagation()}>
            <EditorProvider value={{ isToolbarOpen: false }}>
              <EmojiPanel
                isToolbarOpen={false}
                onClose={() => setEmojiPanelOpen(false)}
                onInsert={(emoji: string) => {
                  visualCommandRef.current?.(`INSERT_TEXT:${emoji}`);
                }}
              />
            </EditorProvider>
          </div>
        </div>
      )}

      {/* 온리비 어서 공용 서식 관리(CssStyleModal) */}
      <CssStyleModal
        isOpen={isStyleModalOpen}
        onClose={() => setIsStyleModalOpen(false)}
        profiles={profiles}
        activeProfileId={activeProfileId}
        dynamicCssString={dynamicCssString}
        currentDocContent={markdown}
        onSelectProfile={handleProfileChange}
        onUpdateProfile={handleUpdateProfile}
        onAddProfile={handleAddProfile}
        onDeleteProfile={handleDeleteProfile}
        onImportProfile={handleImportProfile}
      />

      {/* 🧮 온리비 어서 공용 수식(LaTeX) 모달 */}
      <FormulaModal
        isOpen={isFormulaModalOpen}
        onClose={() => {
          setIsFormulaModalOpen(false);
          visualFormulaInsertRef.current = null;
        }}
        onInsert={(formula: string) => {
          if (visualFormulaInsertRef.current) {
            visualFormulaInsertRef.current(formula);
            visualFormulaInsertRef.current = null;
          }
          setIsFormulaModalOpen(false);
        }}
        isDarkMode={false}
        initialLatex={formulaModalInitialLatex}
      />

      {/* 🖼️ 온리비 어서 공용 이미지 모달 */}
      <ImageModal
        isOpen={isImageModalOpen}
        onClose={() => {
          setIsImageModalOpen(false);
          setEditingImageInfo(null);
          visualImageInsertRef.current = null;
        }}
        initialData={editingImageInfo}
        captionConfig={resolveCaptionConfig(activeProfile?.mediaCaptionStructure, 'image')}
        nextNumber={nextReportNumber(markdown, '그림')}
        targetFolder={projectRoot ? projectRoot + (projectRoot.includes('\\') ? '\\images' : '/images') : ''}
        showToast={showToast}
        onInsert={(path: string, alt: string, range: any, fullMarkdown?: string) => {
          if (visualImageInsertRef.current) {
            visualImageInsertRef.current(path, alt, fullMarkdown);
            visualImageInsertRef.current = null;
          }
          setIsImageModalOpen(false);
          setEditingImageInfo(null);
        }}
        isDarkMode={false}
      />

      {/* 🎬 온리비 어서 공용 동영상/유튜브 모달 */}
      <YoutubeModal
        isOpen={isYoutubeModalOpen}
        onClose={() => {
          setIsYoutubeModalOpen(false);
          setYoutubeInitialUrl(null);
          visualMediaInsertRef.current = null;
        }}
        captionConfig={resolveCaptionConfig(activeProfile?.mediaCaptionStructure, 'video')}
        nextNumber={nextReportNumber(markdown, '영상')}
        onInsert={(code: string) => {
          if (visualMediaInsertRef.current) {
            visualMediaInsertRef.current.insert(code);
            visualMediaInsertRef.current = null;
          }
          setIsYoutubeModalOpen(false);
          setYoutubeInitialUrl(null);
        }}
        initialSource={mediaDialogSource?.kind === 'video' ? mediaDialogSource.source : undefined}
        isDarkMode={false}
        initialUrl={youtubeInitialUrl || undefined}
        targetFolder={projectRoot ? projectRoot + (projectRoot.includes('\\') ? '\\images' : '/images') : ''}
      />

      {/* 🗺️ 온리비 어서 공용 지도 모달 */}
      <MapModal
        isOpen={isMapModalOpen}
        onClose={() => {
          setIsMapModalOpen(false);
          visualMediaInsertRef.current = null;
        }}
        captionConfig={resolveCaptionConfig(activeProfile?.mediaCaptionStructure, 'map')}
        nextNumber={nextReportNumber(markdown, '지도')}
        initialSource={mediaDialogSource?.kind === 'map' ? mediaDialogSource.source : undefined}
        onInsert={(code: string) => {
          if (visualMediaInsertRef.current) {
            visualMediaInsertRef.current.insert(code);
            visualMediaInsertRef.current = null;
          }
          setIsMapModalOpen(false);
        }}
        isDarkMode={false}
      />

      {/* ✍️ 온리비 어서 공용 서명/발신인 모달 */}
      <SignatureModal
        isOpen={isSignatureModalOpen}
        onClose={() => {
          setIsSignatureModalOpen(false);
          setSignatureInitial(undefined);
        }}
        initialData={signatureInitial}
        isDarkMode={false}
        onInsert={(code: string) => {
          visualCommandRef.current?.('INSERT_SIGNATURE:' + code);
          setIsSignatureModalOpen(false);
          setSignatureInitial(undefined);
        }}
      />

      {/* 📄 단계 4: 종이책 인쇄 규격 시각적 미리보기 모달 */}
      <PrintPreviewModal
        isOpen={previewModalState.isOpen}
        onClose={() => setPreviewModalState((p) => ({ ...p, isOpen: false }))}
        title={previewModalState.title}
        htmlContent={previewModalState.htmlContent}
        pdfPath={previewModalState.pdfPath}
        onOpenPdf={handleOpenFile}
      />

      {/* 토스트 알림 */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg shadow-lg bg-slate-900 text-white text-xs font-bold border border-slate-700">
          {toastMsg.text}
        </div>
      )}
    </div>
  );
}
