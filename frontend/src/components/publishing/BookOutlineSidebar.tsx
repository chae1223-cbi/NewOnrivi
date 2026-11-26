// ====================================================================
// 📊 [OMD-PUB-UI-0001] frontend/src/components/publishing/BookOutlineSidebar.tsx
// 🎭 역할(Role) : Layout/LNB (좌측 도서 구성 메뉴 사이드바)
// 🎯 @KICK  : 도서 구성(표지·속표지·장·판권지) 탐색, 항목 추가, 순서 이동, 포함/제외 토글 및 제거 UI
// 🛡️ @GUARD : Rule 1(단일 주석 관리), Rule 6(.bg-sidebar-luxury + 좌측 세로선 없는 코발트 라운드 하이라이트), Rule 8(고대비 텍스트)
// 🚨 @PATCH : 2026-11-21 — [도서 구성 패널 접기/숨기기 버튼 추가]: onClose 콜백을 통해 패널을 자유롭게 숨기거나 다시 열 수 있도록 헤더 닫기 버튼 추가
// 🚨 @PATCH : 2026-11-20 — [목차(TOC) 구성 타입 지원] 항목 추가 셀렉트에 TOC(목차) 옵션 추가
// 🚨 @PATCH : 2026-11-20 — [도서 구성 항목 이름 변경] 구성 항목 인라인 제목 수정(onRenameItem, 더블클릭, 연필 아이콘) UI 추가
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 실제 어서 에디터 연동 신설] 좌측 도서 구성 메뉴 React 컴포넌트 구현
// ====================================================================
'use client';

import React, { useState } from 'react';
import type { BookItem, BookItemType } from '@/types/publishing';

interface BookOutlineSidebarProps {
  items: BookItem[];
  activeItemId: string | null;
  disabled: boolean;
  onSelectItem: (item: BookItem) => void;
  onAddItem: (title: string, type: BookItemType) => Promise<void>;
  onRenameItem?: (itemId: string, newTitle: string) => Promise<void>;
  onMoveItem: (itemId: string, direction: 'UP' | 'DOWN') => Promise<void>;
  onToggleItem: (itemId: string) => Promise<void>;
  onRemoveItem: (itemId: string) => Promise<void>;
  onClose?: () => void;
}

/**
 * ========================================================================================
 * [컴포넌트명] BookOutlineSidebar - 좌측 도서 구성 메뉴 사이드바를 렌더링합니다.
 * ==========================================================================================
 */
export default function BookOutlineSidebar({
  items,
  activeItemId,
  disabled,
  onSelectItem,
  onAddItem,
  onRenameItem,
  onMoveItem,
  onToggleItem,
  onRemoveItem,
  onClose,
}: BookOutlineSidebarProps) {
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<BookItemType>('CHAPTER');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  const handleAdd = async () => {
    if (disabled) return;
    const title = newTitle.trim() || `새 장 ${items.length + 1}`;
    await onAddItem(title, newType);
    setNewTitle('');
  };

  const handleSaveRename = async (itemId: string) => {
    if (!onRenameItem) return;
    const cleanTitle = editingTitle.trim();
    if (!cleanTitle) {
      setEditingItemId(null);
      return;
    }
    await onRenameItem(itemId, cleanTitle);
    setEditingItemId(null);
  };

  return (
    <aside className="bg-sidebar-luxury border-r border-[#e2e8f0] dark:border-slate-800 w-[276px] shrink-0 flex flex-col gap-3 p-3 overflow-y-auto">
      <div className="flex items-center justify-between">
        <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight">
          📚 도서 구성 메뉴
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            title="도서 구성 패널 숨기기"
            className="px-1.5 py-0.5 rounded text-xs font-bold text-zinc-500 hover:text-zinc-900 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            ✕
          </button>
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 rounded-lg p-2 flex flex-col gap-1.5">
        <div className="flex gap-1">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleAdd();
            }}
            placeholder="새 장 제목 (예: 2장. 출발)"
            disabled={disabled}
            className="flex-1 min-w-0 px-2 py-1 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md outline-none focus:border-[#1d4ed8]"
          />
          <select
            value={newType}
            onChange={(e) => setNewType(e.target.value as BookItemType)}
            disabled={disabled}
            className="w-[92px] px-1.5 py-1 text-[11px] font-bold text-zinc-800 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
          >
            <option value="CHAPTER">CHAPTER</option>
            <option value="TOC">TOC (목차)</option>
            <option value="PREFACE">PREFACE</option>
            <option value="PART">PART</option>
            <option value="APPENDIX">APPENDIX</option>
            <option value="AUTHOR_BIO">AUTHOR_BIO</option>
          </select>
        </div>
        <button
          type="button"
          onClick={() => void handleAdd()}
          disabled={disabled}
          className="w-full py-1.5 px-2.5 rounded-lg bg-[#1d4ed8] hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-bold transition-colors"
        >
          + 구성 항목 추가
        </button>
      </div>

      <div className="flex flex-col gap-1">
        {items.length === 0 ? (
          <div className="text-xs font-medium text-zinc-700 dark:text-zinc-300 px-2 py-4">
            도서 프로젝트 폴더를 열면 목차 구성이 여기에 표시됩니다.
          </div>
        ) : (
          items.map((item, idx) => {
            const isActive = item.id === activeItemId;
            return (
              <div
                key={item.id}
                onClick={() => onSelectItem(item)}
                className={`p-2 rounded-lg cursor-pointer transition-colors flex flex-col gap-1.5 ${
                  isActive
                    ? 'bg-[#1d4ed8]/10 dark:bg-[#1d4ed8]/20 text-blue-700 dark:text-blue-400 font-extrabold shadow-xs'
                    : 'text-zinc-800 dark:text-zinc-200 font-semibold hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
                } ${item.included ? '' : 'opacity-65'}`}
              >
                {editingItemId === item.id ? (
                  <div className="flex items-center gap-1 w-full" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="text"
                      autoFocus
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void handleSaveRename(item.id);
                        if (e.key === 'Escape') setEditingItemId(null);
                      }}
                      className="flex-1 min-w-0 px-2 py-1 text-xs font-bold text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-blue-500 rounded outline-none shadow-xs"
                      placeholder="항목 제목 입력"
                    />
                    <button
                      type="button"
                      title="저장 (Enter)"
                      onClick={() => void handleSaveRename(item.id)}
                      className="px-2 py-1 text-[11px] font-bold rounded bg-[#1d4ed8] text-white hover:bg-blue-800 shrink-0 cursor-pointer"
                    >
                      저장
                    </button>
                    <button
                      type="button"
                      title="취소 (Esc)"
                      onClick={() => setEditingItemId(null)}
                      className="px-1.5 py-1 text-[11px] font-bold rounded bg-slate-200 dark:bg-slate-700 text-zinc-800 dark:text-zinc-200 hover:bg-slate-300 shrink-0 cursor-pointer"
                    >
                      취소
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1 min-w-0 flex-1">
                      <span
                        className="text-xs truncate cursor-pointer"
                        title="더블클릭하여 이름 변경"
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          setEditingItemId(item.id);
                          setEditingTitle(item.title || '');
                        }}
                      >
                        {item.included ? '' : '[제외] '}
                        {item.title || item.id}
                      </span>
                      <button
                        type="button"
                        title="이름 변경"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingItemId(item.id);
                          setEditingTitle(item.title || '');
                        }}
                        className="p-0.5 text-[10px] text-zinc-400 hover:text-blue-600 dark:hover:text-blue-400 rounded hover:bg-black/5 dark:hover:bg-white/5 opacity-70 hover:opacity-100 cursor-pointer"
                      >
                        ✏️
                      </button>
                    </div>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-zinc-800 dark:text-zinc-100 font-bold shrink-0">
                      {item.type} · {item.source}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-end gap-1">
                  {idx > 0 && (
                    <button
                      type="button"
                      title="위로 이동"
                      onClick={(e) => {
                        e.stopPropagation();
                        void onMoveItem(item.id, 'UP');
                      }}
                      className="px-1.5 py-0.5 text-[11px] font-bold rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-zinc-800 dark:text-zinc-100 hover:bg-slate-100"
                    >
                      ↑
                    </button>
                  )}
                  {idx < items.length - 1 && (
                    <button
                      type="button"
                      title="아래로 이동"
                      onClick={(e) => {
                        e.stopPropagation();
                        void onMoveItem(item.id, 'DOWN');
                      }}
                      className="px-1.5 py-0.5 text-[11px] font-bold rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-zinc-800 dark:text-zinc-100 hover:bg-slate-100"
                    >
                      ↓
                    </button>
                  )}
                  <button
                    type="button"
                    title="출판 포함/제외 토글"
                    onClick={(e) => {
                      e.stopPropagation();
                      void onToggleItem(item.id);
                    }}
                    className="px-1.5 py-0.5 text-[11px] font-bold rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-zinc-800 dark:text-zinc-100 hover:bg-slate-100"
                  >
                    {item.included ? '포함' : '제외'}
                  </button>
                  <button
                    type="button"
                    title="도서 구성에서 제거 (원본 파일 유지)"
                    onClick={(e) => {
                      e.stopPropagation();
                      void onRemoveItem(item.id);
                    }}
                    className="px-1.5 py-0.5 text-[11px] font-bold rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-red-700 dark:text-red-400 hover:bg-red-50"
                  >
                    삭제
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
