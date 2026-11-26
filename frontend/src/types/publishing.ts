// ====================================================================
// 📊 [OMD-PUB-TYPE-0001] frontend/src/types/publishing.ts
// 🎯 @KICK  : Onrivi Publishing 프론트엔드 공용 타입 및 Electron window.publishingAPI 브릿지 인터페이스 정의
// 🛡️ @GUARD : Rule 1(단일 주석 관리), Rule 2(코드값 대문자 통일), Author 도메인 타입과 경계 분리
// 🚨 @PATCH : 2026-11-20 — [리소스 폴더 영구 복원 IPC 타입 추가]: PublishingAPI에 getResourceFolder 추가
// 🚨 @PATCH : 2026-11-20 — [판형별 권장 인쇄 여백 표준화]: 46판(128×188mm), 신국판(152×225mm), A5, B5, A4 판형별 기본 인쇄 여백 상수(DEFAULT_PAPER_MARGINS) 정의
// 🚨 @PATCH : 2026-11-20 — [출판 리소스 폴더 선택] 독립 앱 브릿지의 폴더 선택 API 타입 추가
// 🚨 @PATCH : 2026-11-20 — [목차(TOC) 구성 타입 추가]: BookItemType에 'TOC' 추가
// 🚨 @PATCH : 2026-11-20 — [도서 구성 항목 이름 변경] renameItem API 브릿지 타입 추가
// 🚨 @PATCH : 2026-11-20 — [단계 4 고정형 EPUB] 고정 레이아웃(FIXED_LAYOUT) 펼침면 EPUB 타입 및 API 정의
// 🚨 @PATCH : 2026-11-20 — [단계 4 출판 검증 및 UI 완성] 생성 파일 외부 실행(openFile) 및 독립 인쇄 미리보기 창(openPreviewWindow) 타입 정의
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 단계 3] 종이책 인쇄 PDF 규격·판형·용지·책등 계산 및 내보내기 타입 정의
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 실제 어서 에디터 연동 신설] Publishing 도서 모델·조판·IPC 타입 정의
// ====================================================================

export type BookItemType =
  | 'COVER'
  | 'TITLE_PAGE'
  | 'COPYRIGHT'
  | 'TOC'
  | 'PREFACE'
  | 'PART'
  | 'CHAPTER'
  | 'DIVIDER'
  | 'APPENDIX'
  | 'AUTHOR_BIO';

export type BookItemSource = 'AUTO' | 'MANUAL';

export type EpubThemePreset = 'EDITORIAL_SERIF' | 'MODERN_SANS' | 'TECHNICAL_CLEAN';

export type BookEpubLayoutType = 'REFLOWABLE' | 'FIXED_LAYOUT';

export type PrintPaperPreset = 'SHINKUK' | 'A5' | 'B5' | 'CROWN_OCTAVO' | 'A4' | 'CUSTOM';

export type PrintPaperType =
  | 'CREAM_80'
  | 'WHITE_80'
  | 'CREAM_100'
  | 'WHITE_100'
  | 'ROUGH_100'
  | 'CUSTOM';

export interface PrintMargins {
  inner: number;
  outer: number;
  top: number;
  bottom: number;
}

export const DEFAULT_PAPER_MARGINS: Record<PrintPaperPreset, PrintMargins> = {
  CROWN_OCTAVO: { inner: 17, outer: 13, top: 15, bottom: 17 }, // 46판 (128×188mm) 소설·문고판 표준
  SHINKUK:      { inner: 20, outer: 16, top: 18, bottom: 20 }, // 신국판 (152×225mm) 단행본 표준
  A5:           { inner: 18, outer: 14, top: 16, bottom: 18 }, // A5 국판 (148×210mm) 교재·에세이
  B5:           { inner: 22, outer: 18, top: 20, bottom: 22 }, // B5 46배판 (182×257mm) 대형 전문서
  A4:           { inner: 20, outer: 16, top: 20, bottom: 20 }, // A4 (210×297mm) 논문·보고서
  CUSTOM:       { inner: 18, outer: 14, top: 16, bottom: 18 },
};

export interface PrintCoverDimensions {
  insideWidthMm: number;
  insideHeightMm: number;
  totalWidthMm: number;
  totalHeightMm: number;
  spineThicknessMm: number;
  flapWidthMm: number;
  hasFlap: boolean;
  bleedMm: number;
}

export interface PrintPdfOptions {
  projectRoot: string;
  outputType?: 'INSIDE' | 'COVER' | 'ALL';
  paperPresetId?: PrintPaperPreset;
  customWidthMm?: number;
  customHeightMm?: number;
  paperTypeId?: PrintPaperType;
  customThicknessMm?: number | null;
  margins?: PrintMargins;
  typography?: { fontSizePt: number; lineHeight: number; fontFamily: string };
  oddChapterStart?: boolean;
  hasFlap?: boolean;
  flapWidthMm?: number;
  backDescription?: string;
  spineTitle?: string;
  profileCss?: string;
  profileFontUrl?: string;
  profileBackgroundColor?: string;
}

export interface PrintPdfExportResult {
  ok: boolean;
  error?: string;
  pageCount?: number;
  spineThicknessMm?: number;
  insidePdfPath?: string;
  coverPdfPath?: string;
  insideHtmlPath?: string;
  coverHtmlPath?: string;
  insideBytes?: number;
  coverBytes?: number;
  paperPreset?: string;
  paperType?: string;
  dimensions?: {
    insideWidthMm: number;
    insideHeightMm: number;
    coverWidthMm: number;
    coverHeightMm: number;
    bleedMm: number;
    spineThicknessMm: number;
  };
}

export interface PublishingTypography {
  fontSizePx: number;
  lineHeight: number;
  marginPercent: number;
  textAlign: 'justify' | 'left';
}

export interface BookItem {
  id: string;
  type: BookItemType;
  source: BookItemSource;
  title: string;
  path: string;
  customPath: string;
  imagePath: string;
  included: boolean;
}

export interface BookMetadata {
  title: string;
  subtitle: string;
  authors: string[];
  language: string;
  identifier: string;
  isbn: string;
  isbnAddCode?: string;
  publisher: string;
  publishedDate: string;
  /** 판·쇄 구분 (예: '초판 1쇄') */
  editionPrint?: string;
  /** 인쇄일 / 찍은 날 (예: '2026-02-10') */
  printedDate?: string;
  /** 저작권 표시 (예: '© 홍길동, 2026') */
  copyrightNotice?: string;
  /** 펴낸이 (발행인) */
  publisherPerson?: string;
  /** 인쇄·제본처 */
  printerBinder?: string;
  /** 출판등록 번호·일자 */
  registrationNo?: string;
  /** 출판사 주소 */
  publisherAddress?: string;
  /** 출판사 전화번호 */
  publisherPhone?: string;
  /** 출판사 팩스번호 */
  publisherFax?: string;
  /** 정가 (예: '19,000원') */
  price?: string;
  /** 저작권 허락 및 파본 교환 안내 문구 */
  rightsNote?: string;
}

export interface BookProject {
  schemaVersion: number;
  projectId: string;
  configVersion: number;
  metadata: BookMetadata;
  items: BookItem[];
  profiles: {
    epubTheme?: EpubThemePreset;
    typography?: Partial<PublishingTypography>;
    [key: string]: unknown;
  };
}

export interface EpubCheckMessage {
  id: string;
  severity?: string;
  message: string;
  location?: string;
}

export interface EpubExportResult {
  ok: boolean;
  outputPath: string;
  bytes: number;
  stats: {
    sectionCount: number;
    imageCount: number;
    hasCoverImage: boolean;
    navCount: number;
  };
  warnings: Array<{ code: string; message: string }>;
  internalValidation: { ok: boolean; errors: string[]; warnings: string[] };
  epubcheck: {
    available: boolean;
    engine: string;
    status: string;
    source: string;
    errors: EpubCheckMessage[];
    warnings: EpubCheckMessage[];
    hint?: string;
  };
}

export interface PublishingAPI {
  selectFolder: () => Promise<string | null>;
  getResourceFolder?: () => Promise<string>;
  selectResourceFolder?: (currentPath?: string) => Promise<string | null>;
  loadProject: (projectRoot: string) => Promise<{ projectRoot: string; project: BookProject; sha256: string }>;
  createProject: (payload: {
    projectRoot: string;
    title?: string;
    author?: string;
    language?: string;
    publisher?: string;
  }) => Promise<{ projectRoot: string; project: BookProject; sha256: string }>;
  saveProject: (payload: {
    projectRoot: string;
    project: BookProject;
    expectedSha256?: string;
    forceOverwrite?: boolean;
  }) => Promise<{ ok: boolean; conflict?: boolean; project: BookProject; sha256: string }>;
  readItem: (payload: {
    projectRoot: string;
    relativePath: string;
  }) => Promise<{ content: string; sha256: string; relativePath: string; fullPath: string }>;
  saveItem: (payload: {
    projectRoot: string;
    relativePath: string;
    content: string;
    expectedSha256?: string;
    forceOverwrite?: boolean;
  }) => Promise<{ ok: boolean; conflict?: boolean; sha256: string }>;
  promoteManual: (payload: {
    projectRoot: string;
    project: BookProject;
    itemId: string;
    initialContent: string;
    expectedProjectSha256?: string;
  }) => Promise<{ ok: boolean; project: BookProject; sha256: string; customPath: string }>;
  revertAuto: (payload: {
    projectRoot: string;
    project: BookProject;
    itemId: string;
    expectedProjectSha256?: string;
  }) => Promise<{ ok: boolean; project: BookProject; sha256: string }>;
  preflight: (payload: {
    projectRoot: string;
    project: BookProject;
  }) => Promise<{
    ok: boolean;
    errors: Array<{ code: string; itemId?: string; message: string }>;
    warnings: Array<{ code: string; itemId?: string; message: string }>;
  }>;
  openInAuthor: (payload: { projectRoot: string; relativePath: string }) => Promise<{ ok: boolean; error: string }>;
  exportEpub: (payload: {
    projectRoot: string;
    outputFileName?: string;
    layoutType?: BookEpubLayoutType;
    widthMm?: number;
    heightMm?: number;
  }) => Promise<EpubExportResult>;
  exportFixedEpub: (payload: {
    projectRoot: string;
    outputFileName?: string;
    widthMm?: number;
    heightMm?: number;
  }) => Promise<EpubExportResult>;
  exportPdf: (payload: PrintPdfOptions) => Promise<PrintPdfExportResult>;
  calculateSpine: (payload: {
    pageCount: number;
    paperTypeId?: PrintPaperType;
    customThicknessMm?: number | null;
    paperPresetId?: PrintPaperPreset;
    customWidthMm?: number;
    customHeightMm?: number;
    hasFlap?: boolean;
    flapWidthMm?: number;
  }) => Promise<{ ok: boolean; spineThicknessMm: number; coverDims: PrintCoverDimensions }>;
  addManuscript: (payload: {
    projectRoot: string;
    project: BookProject;
    title: string;
    type: BookItemType;
    expectedProjectSha256?: string;
  }) => Promise<{ ok: boolean; project: BookProject; sha256: string; item: BookItem }>;
  moveItem: (payload: {
    projectRoot: string;
    project: BookProject;
    itemId: string;
    direction: 'UP' | 'DOWN';
    expectedProjectSha256?: string;
  }) => Promise<{ ok: boolean; project: BookProject; sha256: string }>;
  removeItem: (payload: {
    projectRoot: string;
    project: BookProject;
    itemId: string;
    expectedProjectSha256?: string;
  }) => Promise<{ ok: boolean; project: BookProject; sha256: string }>;
  renameItem: (payload: {
    projectRoot: string;
    project: BookProject;
    itemId: string;
    newTitle: string;
    expectedProjectSha256?: string;
  }) => Promise<{ ok: boolean; project: BookProject; sha256: string }>;
  toggleItem: (payload: {
    projectRoot: string;
    project: BookProject;
    itemId: string;
    expectedProjectSha256?: string;
  }) => Promise<{ ok: boolean; project: BookProject; sha256: string }>;
  selectCoverImage: (payload: {
    projectRoot: string;
    project: BookProject;
    expectedProjectSha256?: string;
  }) => Promise<{ canceled: boolean; ok?: boolean; project?: BookProject; sha256?: string; imagePath?: string }>;
  openOutputFolder: (payload: { projectRoot: string }) => Promise<{ ok: boolean; error: string }>;
  openFile: (filePath: string) => Promise<{ ok: boolean; error: string }>;
  readPdfBase64?: (filePath: string) => Promise<{ ok: boolean; base64?: string; error?: string }>;
  openPreviewWindow: (payload: { htmlPath: string; title?: string }) => Promise<{ ok: boolean; error?: string }>;
  renderDocumentView: (payload: {
    projectRoot: string;
    item: BookItem | null;
    project: BookProject;
    markdown: string;
    epubTheme?: EpubThemePreset;
    typography?: PublishingTypography;
  }) => Promise<{ html: string; css: string; coverDataUrl: string }>;
  readImageDataUrl: (payload: {
    projectRoot: string;
    baseFileRel: string;
    imageHref: string;
  }) => Promise<{ ok: boolean; dataUrl: string }>;
  saveImageBinary: (payload: {
    projectRoot: string;
    baseFileRel: string;
    ext: string;
    base64Data: string;
  }) => Promise<{ ok: boolean; relativePath: string; hrefFromDoc: string }>;
  readProfiles?: (resourceFolder?: string) => Promise<any[]>;
  saveProfiles?: (profiles: any[], resourceFolder?: string) => Promise<{ success: boolean; savedPath?: string; error?: string }>;
}

declare global {
  interface Window {
    publishingAPI?: PublishingAPI;
  }
}
