// ====================================================================
// 📊 [OMD-EDIT-FLOATING-0001] frontend/src/components/editor/FloatingFormatToolbar.tsx
// 🎭 역할(Role) : Shared Core UI (Onrivi Author · Onrivi Publishing 공용 플로팅 서식 툴바 본체)
// 🎯 @KICK  : Author(EditorCore)와 Publishing(PublishingFloatingToolbar)이 단일 소스에서 동일한 아이콘·개수·순서·기능의 플로팅 툴바를 공유
// 🛡️ @GUARD : Rule 1(단일 주석 관리), Rule 3(역할 분리), Author 기존 동작(연속 서식·포커스 유지·표 열 정렬·Quote 드롭다운) 100% 무손실 보존
// 🚨 @PATCH : 2026-12-01 — [Mermaid 다이어그램 버튼 복원]: Author·Publishing 공용 플로팅 툴바에 Mermaid 다이어그램(MERMAID) 삽입 버튼 복원
// 🚨 @PATCH : 2026-11-20 — [페이지 나누기 버튼 추가]: 구분선(HR) 옆에 원클릭 페이지 나누기(PAGE_BREAK) 버튼 탑재
// 🚨 @PATCH : 2026-11-20 — [Author·Publishing 플로팅 툴바 단일 공통화 신설] EditorCore 인라인 플로팅 툴바를 공용 컴포넌트로 추출
// ====================================================================
'use client';

import React from 'react';
import { Icon } from '@/components/icons/Icon';

export interface FloatingFormatToolbarProps {
  headingLevel: number;
  setHeadingLevel: (level: number) => void;
  isInTable?: boolean;
  onExecute: (command: string, closeAfter?: boolean) => void;
  onQuoteButtonClick?: () => void;
  onQuoteDropdownClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onTableAlign?: (align: 'left' | 'center' | 'right') => void;
}

/**
 * ========================================================================================
 * [컴포넌트명] FloatingFormatToolbar - Onrivi Author와 Onrivi Publishing이 공동 사용하는 플로팅 서식 툴바 본체입니다.
 * ==========================================================================================
 */
export default function FloatingFormatToolbar({
  headingLevel,
  setHeadingLevel,
  isInTable = false,
  onExecute,
  onQuoteButtonClick,
  onQuoteDropdownClick,
  onTableAlign,
}: FloatingFormatToolbarProps) {
  const btnCls =
    'w-9 h-9 hover:bg-black/5 dark:hover:bg-white/5 focus:bg-blue-500/15 dark:focus:bg-blue-500/25 focus:ring-2 focus:ring-blue-500 focus:outline-none rounded-lg transition-all flex items-center justify-center cursor-pointer';

  return (
    <div className="flex flex-row items-center gap-3.5 min-w-max">
      {/* 서식 */}
      <div className="flex flex-row items-center gap-1 text-zinc-800 dark:text-zinc-100">
        <button type="button" data-floating-bold tabIndex={0} onMouseDown={(e) => e.preventDefault()} onClick={() => onExecute('BOLD')} className={`${btnCls} text-[15px] font-black`} title="굵게 (Enter)">B</button>
        <button type="button" tabIndex={0} onMouseDown={(e) => e.preventDefault()} onClick={() => onExecute('ITALIC')} className={`${btnCls} text-[15px] italic font-serif`} title="기울임 (Enter)">I</button>
        <button type="button" tabIndex={0} onMouseDown={(e) => e.preventDefault()} onClick={() => onExecute('INLINE_CODE')} className={btnCls} title="인라인 코드 (Enter)">
          <img src="/icons/Password.png" alt="인라인 코드" className="w-5 h-5 object-contain dark:invert" />
        </button>
        <button type="button" tabIndex={0} onMouseDown={(e) => e.preventDefault()} onClick={() => onExecute('UNDERLINE')} className={`${btnCls} text-[15px] underline font-bold`} title="밑줄 (Enter)">U</button>
        <button type="button" tabIndex={0} onMouseDown={(e) => e.preventDefault()} onClick={() => onExecute('STRIKETHROUGH')} className={`${btnCls} text-[15px] font-bold`} title="취소선 (Enter)">
          <span className="line-through">S</span>
        </button>
      </div>
      <div className="w-px h-7 bg-black/15 dark:bg-white/15" />

      {/* 제목 */}
      <div className="flex flex-row items-center gap-1">
        <div className="flex items-center border border-emerald-600/30 dark:border-emerald-500/40 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/15 py-0.5 px-1.5 gap-1.5 text-emerald-800 dark:text-emerald-300">
          <button
            type="button"
            tabIndex={0}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              const next = Math.max(1, headingLevel - 1);
              setHeadingLevel(next);
              onExecute(`H${next}`);
            }}
            disabled={headingLevel === 1}
            className="w-6 h-7 flex items-center justify-center rounded hover:bg-black/5 dark:hover:bg-white/5 focus:ring-2 focus:ring-blue-500 focus:outline-none disabled:opacity-30 text-[10px] font-bold cursor-pointer"
            title="제목 크기 키우기 및 즉시 적용 (Enter)"
          >▲</button>
          <button
            type="button"
            tabIndex={0}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onExecute(`H${headingLevel}`)}
            className="w-8 h-7 flex items-center justify-center font-extrabold text-[13px] hover:bg-black/10 dark:hover:bg-white/10 focus:ring-2 focus:ring-blue-500 focus:outline-none rounded shrink-0 cursor-pointer"
            title={`제목 ${headingLevel} 적용 (Enter)`}
          >H{headingLevel}</button>
          <button
            type="button"
            tabIndex={0}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              const next = Math.min(6, headingLevel + 1);
              setHeadingLevel(next);
              onExecute(`H${next}`);
            }}
            disabled={headingLevel === 6}
            className="w-6 h-7 flex items-center justify-center rounded hover:bg-black/5 dark:hover:bg-white/5 focus:ring-2 focus:ring-blue-500 focus:outline-none disabled:opacity-30 text-[10px] font-bold cursor-pointer"
            title="제목 크기 줄이기 및 즉시 적용 (Enter)"
          >▼</button>
        </div>
      </div>
      <div className="w-px h-7 bg-black/15 dark:bg-white/15" />

      {/* 문단 */}
      <div className="flex flex-row items-center gap-1 text-zinc-800 dark:text-zinc-100">
        <button type="button" tabIndex={0} onMouseDown={(e) => e.preventDefault()} onClick={() => onExecute('HR')} className={`${btnCls} text-[15px] font-bold`} title="구분선 (Enter)">—</button>
        <button type="button" tabIndex={0} onMouseDown={(e) => e.preventDefault()} onClick={() => onExecute('PAGE_BREAK')} className={`${btnCls} text-[13px] font-bold`} title="페이지 나누기 (Ctrl+Enter)">✂️</button>
        <button type="button" tabIndex={0} onMouseDown={(e) => e.preventDefault()} onClick={() => onExecute('ORDERED_LIST')} className={btnCls} title="숫자 목록 (Enter)">
          <img src="/icons/ListNumbers.png" alt="숫자 목록" className="w-5 h-5 object-contain dark:invert" />
        </button>
        <button type="button" tabIndex={0} onMouseDown={(e) => e.preventDefault()} onClick={() => onExecute('LIST')} className={btnCls} title="글머리 기호 (Enter)">
          <img src="/icons/ListBullets.png" alt="글머리 기호" className="w-5 h-5 object-contain dark:invert" />
        </button>
        <div id="floating-quote-dropdown-container" className="relative inline-flex items-center rounded-lg border border-zinc-400 dark:border-zinc-600 bg-white/70 dark:bg-zinc-800/70">
          <button
            type="button"
            tabIndex={0}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => (onQuoteButtonClick ? onQuoteButtonClick() : onExecute('QUOTE'))}
            className="w-8 h-9 hover:bg-black/5 dark:hover:bg-white/5 focus:bg-blue-500/15 dark:focus:bg-blue-500/25 focus:ring-2 focus:ring-blue-500 focus:outline-none rounded-l-lg transition-all flex items-center justify-center cursor-pointer"
            title="인용구 (기본) (Enter)"
          >
            <img src="/icons/WechatLogo.png" alt="인용구" className="w-5 h-5 object-contain dark:invert" />
          </button>
          <button
            type="button"
            tabIndex={0}
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onClick={onQuoteDropdownClick}
            className="w-4 h-9 hover:bg-black/10 dark:hover:bg-white/10 focus:ring-2 focus:ring-blue-500 focus:outline-none rounded-r-lg transition-all flex items-center justify-center text-[8px] text-zinc-700 dark:text-zinc-200 font-bold cursor-pointer"
            title="인용구 적용 및 Alert 태그 선택 (Enter)"
          >▼</button>
        </div>
        <button type="button" tabIndex={0} onMouseDown={(e) => e.preventDefault()} onClick={() => onExecute('CHECK')} className={btnCls} title="체크리스트 (Enter)">
          <img src="/icons/ListChecks.png" alt="체크리스트" className="w-5 h-5 object-contain dark:invert" />
        </button>
        <button type="button" tabIndex={0} onMouseDown={(e) => e.preventDefault()} onClick={() => onExecute('REMOVE_PREFIX')} className={btnCls} title="태그 취소 (Enter)">
          <img src="/icons/Eraser.png" alt="태그 취소" className="w-5 h-5 object-contain dark:invert" />
        </button>
        <button type="button" tabIndex={0} onMouseDown={(e) => e.preventDefault()} onClick={() => onExecute('CLEAN_DOC')} className={btnCls} title="문서 서식 일괄 정리 (Enter)">
          <img src="/icons/MagicWand.png" alt="문서 서식 일괄 정리" className="w-5 h-5 object-contain dark:invert" />
        </button>
      </div>
      <div className="w-px h-7 bg-black/15 dark:bg-white/15" />

      {/* 삽입 */}
      <div className="flex flex-row items-center gap-1 text-zinc-800 dark:text-zinc-100">
        <button type="button" tabIndex={0} onMouseDown={(e) => e.preventDefault()} onClick={() => onExecute('LINK', true)} className={btnCls} title="링크 (Enter)">
          <img src="/icons/Link.png" alt="링크" className="w-5 h-5 object-contain dark:invert" />
        </button>
        <button type="button" tabIndex={0} onMouseDown={(e) => e.preventDefault()} onClick={() => onExecute('DOCLINK', true)} className={btnCls} title="문서 연결 (Enter)">
          <img src="/icons/BookBookmark.png" alt="문서 연결" className="w-5 h-5 object-contain dark:invert" />
        </button>
        <button type="button" tabIndex={0} onMouseDown={(e) => e.preventDefault()} onClick={() => onExecute('CITE')} className={btnCls} title="인용(참조문헌) (Enter)">
          <Icon name="NewspaperClipping" size={20} className="text-zinc-800 dark:text-zinc-100" />
        </button>
        <button type="button" tabIndex={0} onMouseDown={(e) => e.preventDefault()} onClick={() => onExecute('FOOTNOTE')} className={`${btnCls} text-[14px] font-black font-serif`} title="각주 (Enter)">fn</button>
        <div className="w-px h-5 mx-0.5 bg-black/15 dark:bg-white/15 shrink-0" />
        <button type="button" tabIndex={0} onMouseDown={(e) => e.preventDefault()} onClick={() => onExecute('IMAGE', true)} className={btnCls} title="이미지 (Enter)">
          <img src="/icons/Farm.png" alt="이미지" className="w-5 h-5 object-contain dark:invert" />
        </button>
        <button type="button" tabIndex={0} onMouseDown={(e) => e.preventDefault()} onClick={() => onExecute('YOUTUBE', true)} className={btnCls} title="동영상삽입 (Enter)">
          <img src="/icons/FilmReel.png" alt="동영상삽입" className="w-5 h-5 object-contain dark:invert" />
        </button>
        <button
          type="button"
          tabIndex={0}
          id="datetime-format-trigger"
          onMouseDown={(e) => {
            e.preventDefault();
            onExecute('NOW');
          }}
          onClick={() => onExecute('NOW')}
          className={btnCls}
          title="달력 및 날짜/시간 삽입 (Enter)"
        >
          <img src="/icons/Calendar.png" alt="달력 및 날짜/시간 삽입" className="w-5 h-5 object-contain dark:invert" />
        </button>
        <button
          type="button"
          tabIndex={0}
          onMouseDown={(e) => {
            e.preventDefault();
            onExecute('SIGNATURE');
          }}
          onClick={() => onExecute('SIGNATURE')}
          className={`${btnCls} text-zinc-800 dark:text-zinc-100`}
          title="서명/발신인 (왼쪽 정렬) (Ctrl+Alt+R) (Enter)"
        >
          <Icon name="Signature" size={19} className="text-zinc-800 dark:text-zinc-100" />
        </button>
      </div>
      <div className="w-px h-7 bg-black/15 dark:bg-white/15" />

      {/* 고급 및 표 열 정렬 */}
      <div className="flex flex-row items-center gap-1 text-zinc-800 dark:text-zinc-100">
        <button type="button" tabIndex={0} onMouseDown={(e) => e.preventDefault()} onClick={() => onExecute('MAP', true)} className={btnCls} title="지도 삽입 (Enter)">
          <img src="/icons/MapTrifold.png" alt="지도 삽입" className="w-5 h-5 object-contain dark:invert" />
        </button>
        <button type="button" tabIndex={0} onMouseDown={(e) => e.preventDefault()} onClick={() => onExecute('TABLE', true)} className={btnCls} title="표 생성 (Enter)">
          <img src="/icons/Table.png" alt="표 생성" className="w-5 h-5 object-contain dark:invert" />
        </button>
        {isInTable && onTableAlign && (
          <>
            <button type="button" tabIndex={0} onMouseDown={(e) => { e.preventDefault(); onTableAlign('left'); }} onClick={() => onTableAlign('left')} className="w-9 h-9 hover:bg-black/5 dark:hover:bg-white/5 focus:bg-blue-500/15 dark:focus:bg-blue-500/25 focus:ring-2 focus:ring-blue-500 focus:outline-none rounded-lg transition-all flex items-center justify-center text-[15px] font-bold text-blue-600 dark:text-blue-400" title="현재 열 왼쪽 정렬 (Alt+Shift+L) (Enter)">⇤</button>
            <button type="button" tabIndex={0} onMouseDown={(e) => { e.preventDefault(); onTableAlign('center'); }} onClick={() => onTableAlign('center')} className="w-9 h-9 hover:bg-black/5 dark:hover:bg-white/5 focus:bg-blue-500/15 dark:focus:bg-blue-500/25 focus:ring-2 focus:ring-blue-500 focus:outline-none rounded-lg transition-all flex items-center justify-center text-[15px] font-bold text-blue-600 dark:text-blue-400" title="현재 열 가운데 정렬 (Alt+Shift+C) (Enter)">↔</button>
            <button type="button" tabIndex={0} onMouseDown={(e) => { e.preventDefault(); onTableAlign('right'); }} onClick={() => onTableAlign('right')} className="w-9 h-9 hover:bg-black/5 dark:hover:bg-white/5 focus:bg-blue-500/15 dark:focus:bg-blue-500/25 focus:ring-2 focus:ring-blue-500 focus:outline-none rounded-lg transition-all flex items-center justify-center text-[15px] font-bold text-blue-600 dark:text-blue-400" title="현재 열 오른쪽 정렬 (Alt+Shift+R) (Enter)">⇥</button>
          </>
        )}
        <button type="button" tabIndex={0} onMouseDown={(e) => e.preventDefault()} onClick={() => onExecute('CODE')} className="w-9 h-9 hover:bg-black/5 dark:hover:bg-white/5 focus:bg-blue-500/15 dark:focus:bg-blue-500/25 focus:ring-2 focus:ring-blue-500 focus:outline-none rounded-lg transition-all flex items-center justify-center" title="코드 블록 (Enter)">
          <img src="/icons/FileCode.png" alt="코드 블록" className="w-5 h-5 object-contain dark:invert" />
        </button>
        <button type="button" tabIndex={0} onMouseDown={(e) => e.preventDefault()} onClick={() => onExecute('MERMAID')} className="w-9 h-9 hover:bg-black/5 dark:hover:bg-white/5 focus:bg-blue-500/15 dark:focus:bg-blue-500/25 focus:ring-2 focus:ring-blue-500 focus:outline-none rounded-lg transition-all flex items-center justify-center cursor-pointer" title="Mermaid 다이어그램 (Enter)">
          <Icon name="Chart" size={19} className="text-zinc-800 dark:text-zinc-100" />
        </button>
        <button type="button" tabIndex={0} onMouseDown={(e) => e.preventDefault()} onClick={() => onExecute('LATEX')} className="w-9 h-9 hover:bg-black/5 dark:hover:bg-white/5 focus:bg-blue-500/15 dark:focus:bg-blue-500/25 focus:ring-2 focus:ring-blue-500 focus:outline-none rounded-lg transition-all flex items-center justify-center" title="수식(LaTeX) (Enter)">
          <img src="/icons/PlusMinus.png" alt="수식(LaTeX)" className="w-5 h-5 object-contain dark:invert" />
        </button>
      </div>
    </div>
  );
}
