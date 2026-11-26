// ====================================================================
// 📊 [OMD-PUB-UI-0004] frontend/src/components/publishing/PublishingFloatingToolbar.tsx
// 🎭 역할(Role) : Manager/Overlay (Onrivi Publishing 플로팅 툴바 포털 래퍼 — 공용 FloatingFormatToolbar 직접 사용)
// 🎯 @KICK  : Author(EditorCore)와 동일한 공용 FloatingFormatToolbar를 포털로 마운트하고 드래그·키보드·인용구 Alert 드롭다운을 제공
// 🛡️ @GUARD : Rule 1(단일 주석 관리), 중복 마크업 제거(FloatingFormatToolbar 단일 소스 공유)
// 🚨 @PATCH : 2026-11-20 — [Author·Publishing 플로팅 툴바 단일 공통화] 자체 중복 버튼을 제거하고 공용 FloatingFormatToolbar를 직접 임포트하여 공유
// 🚨 @PATCH : 2026-11-20 — [Onrivi Author 플로팅 툴바 1:1 동일화] 아이콘·개수·순서 일치화
// ====================================================================
'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import FloatingFormatToolbar from '@/components/editor/FloatingFormatToolbar';

export interface FloatingToolbarState {
  visible: boolean;
  top: number;
  left: number;
}

interface PublishingFloatingToolbarProps {
  toolbar: FloatingToolbarState;
  onMove: (next: FloatingToolbarState) => void;
  onClose: () => void;
  onExecute: (command: string, closeAfter?: boolean) => void;
}

const QUOTE_DROPDOWN_ITEMS = [
  { cmd: 'QUOTE', label: '❝ 기본 인용구', desc: '> ' },
  { cmd: 'QUOTE_NOTE', label: 'ℹ️ 참고 (NOTE)', desc: '[!NOTE]' },
  { cmd: 'QUOTE_TIP', label: '💡 팁 (TIP)', desc: '[!TIP]' },
  { cmd: 'QUOTE_IMPORTANT', label: '📢 중요 (IMPORTANT)', desc: '[!IMPORTANT]' },
  { cmd: 'QUOTE_WARNING', label: '⚠️ 주의 (WARNING)', desc: '[!WARNING]' },
  { cmd: 'QUOTE_CAUTION', label: '🚨 경고 (CAUTION)', desc: '[!CAUTION]' },
];

/**
 * ========================================================================================
 * [컴포넌트명] PublishingFloatingToolbar - 공용 FloatingFormatToolbar를 Publishing 포털에 마운트합니다.
 * ==========================================================================================
 */
export default function PublishingFloatingToolbar({
  toolbar,
  onMove,
  onClose,
  onExecute,
}: PublishingFloatingToolbarProps) {
  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const [headingLevel, setHeadingLevel] = useState(3);
  const [quoteMenu, setQuoteMenu] = useState<{ open: boolean; x: number; y: number; dropUp: boolean }>({
    open: false,
    x: 0,
    y: 0,
    dropUp: false,
  });

  useEffect(() => {
    if (!toolbar.visible) {
      setQuoteMenu((prev) => (prev.open ? { ...prev, open: false } : prev));
      return;
    }
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setQuoteMenu((prev) => ({ ...prev, open: false }));
        onClose();
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown, true);
    return () => window.removeEventListener('keydown', onGlobalKeyDown, true);
  }, [toolbar.visible, onClose]);

  if (!toolbar.visible || typeof document === 'undefined') return null;

  const winWidth = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const estWidth = Math.min(toolbarRef.current?.offsetWidth || 1080, winWidth - 32);
  const clampedLeft = Math.max(16, Math.min(toolbar.left, winWidth - estWidth - 16));
  const clampedTop = Math.max(65, toolbar.top);

  const handleDragStart = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('input')) return;
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const origLeft = clampedLeft;
    const origTop = clampedTop;
    const onMouseMove = (me: MouseEvent) => {
      onMove({ visible: true, left: origLeft + (me.clientX - startX), top: origTop + (me.clientY - startY) });
    };
    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  const dispatchMapped = (cmd: string, closeAfter?: boolean) => {
    const mapped = cmd === 'REMOVE_PREFIX' ? 'CLEAR' : cmd;
    onExecute(mapped, closeAfter);
  };

  return (
    <>
      {createPortal(
        <div
          ref={toolbarRef}
          id="floating-toolbar"
          tabIndex={-1}
          onMouseDown={handleDragStart}
          onKeyDown={(e) => {
            e.stopPropagation();
            const buttons = Array.from(e.currentTarget.querySelectorAll('button:not([disabled])')) as HTMLButtonElement[];
            const idx = buttons.indexOf(document.activeElement as HTMLButtonElement);
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || (e.key === 'Tab' && !e.shiftKey)) {
              e.preventDefault();
              buttons[idx === -1 ? 0 : (idx + 1) % buttons.length]?.focus();
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey)) {
              e.preventDefault();
              buttons[idx === -1 ? buttons.length - 1 : (idx - 1 + buttons.length) % buttons.length]?.focus();
            } else if (e.key === 'Escape') {
              e.preventDefault();
              setQuoteMenu((prev) => ({ ...prev, open: false }));
              onClose();
            }
          }}
          className="no-print fixed z-[99999] flex items-center bg-white dark:bg-zinc-800 shadow-2xl shadow-black/20 rounded-2xl border border-black/10 dark:border-white/10 px-3.5 py-1.5 gap-1.5 focus:outline-none cursor-move select-none max-w-[calc(100vw-32px)] overflow-x-auto [&::-webkit-scrollbar]:hidden"
          style={{ top: clampedTop, left: clampedLeft, transform: 'translateY(-100%)' }}
        >
          <FloatingFormatToolbar
            headingLevel={headingLevel}
            setHeadingLevel={setHeadingLevel}
            onExecute={dispatchMapped}
            onQuoteButtonClick={() => {
              dispatchMapped('QUOTE');
              setQuoteMenu((prev) => ({ ...prev, open: false }));
            }}
            onQuoteDropdownClick={(e) => {
              e.stopPropagation();
              const rect = e.currentTarget.getBoundingClientRect();
              const dropUp = window.innerHeight - rect.bottom < 220;
              setQuoteMenu((prev) => ({
                open: !prev.open,
                x: rect.left,
                y: dropUp ? rect.top : rect.bottom,
                dropUp,
              }));
            }}
          />
        </div>,
        document.body
      )}

      {/* 인용구 Alert 드롭다운 */}
      {quoteMenu.open &&
        createPortal(
          <div
            className="fixed z-[100001] w-48 bg-white dark:bg-zinc-800 border border-slate-300 dark:border-zinc-600 rounded-xl shadow-2xl p-1.5 flex flex-col gap-0.5"
            style={{
              left: Math.max(12, Math.min(quoteMenu.x - 40, winWidth - 208)),
              top: quoteMenu.dropUp ? quoteMenu.y - 6 : quoteMenu.y + 6,
              transform: quoteMenu.dropUp ? 'translateY(-100%)' : undefined,
            }}
            onMouseDown={(e) => e.preventDefault()}
          >
            {QUOTE_DROPDOWN_ITEMS.map((q) => (
              <button
                key={q.cmd}
                type="button"
                onClick={() => {
                  dispatchMapped(q.cmd);
                  setQuoteMenu((prev) => ({ ...prev, open: false }));
                }}
                className="w-full px-2.5 py-1.5 rounded-lg text-left text-xs font-bold text-zinc-800 dark:text-zinc-100 hover:bg-blue-50 dark:hover:bg-blue-900/40 flex items-center justify-between"
              >
                <span>{q.label}</span>
                <span className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400">{q.desc}</span>
              </button>
            ))}
          </div>,
          document.body
        )}
    </>
  );
}
