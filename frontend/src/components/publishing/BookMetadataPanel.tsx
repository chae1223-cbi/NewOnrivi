// ====================================================================
// 📊 [OMD-PUB-UI-0007] frontend/src/components/publishing/BookMetadataPanel.tsx
// 🎭 역할(Role) : Panel (우측 도서 메타데이터 전용 패널)
// 🎯 @KICK  : 도서 제목, 저자, 출판사, ISBN, 발행일 입력 및 저장
// 🛡️ @GUARD : Rule 1(단일 주석 관리), Rule 3(역할 분리), Rule 6(Modern Technical Editorial), Rule 8(고대비 시인성)
// 🚨 @PATCH : 2026-11-21 — [한국 표준 판권면 메타데이터 상세화] 초판 1쇄 인쇄일(찍음)·발행일(펴냄)·저작권(©)·펴낸이·인쇄·제본·출판등록·주소·전화·팩스·부가기호·정가·안내문구 필드 확장
// 🚨 @PATCH : 2026-11-21 — [조판 패널 분리 신설] 조판 설정 패널에 합쳐져 있던 도서 메타데이터 영역을 독립 토글 패널로 분리
// ====================================================================
'use client';

import React from 'react';
import type { BookMetadata } from '@/types/publishing';

interface BookMetadataPanelProps {
  disabled: boolean;
  metadata: BookMetadata;
  onChangeMetadata: (next: BookMetadata) => void;
  onSaveSettings: () => Promise<void>;
  onClose?: () => void;
}

/**
 * ========================================================================================
 * [컴포넌트명] BookMetadataPanel - 도서 메타데이터(제목·저자·출판사·ISBN·발행일) 전용 우측 패널
 * ==========================================================================================
 */
export default function BookMetadataPanel({
  disabled,
  metadata,
  onChangeMetadata,
  onSaveSettings,
  onClose,
}: BookMetadataPanelProps) {
  return (
    <section className="w-[330px] shrink-0 bg-white dark:bg-slate-950 border-l border-[#e2e8f0] dark:border-slate-800 p-3.5 overflow-y-auto flex flex-col gap-3">
      <div className="rounded-xl border border-[#e2e8f0] dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-3 flex flex-col gap-2.5">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
          <div className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">📋 도서 메타데이터</div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              title="도서 정보 패널 숨기기"
              className="px-1.5 py-0.5 rounded text-xs font-bold text-zinc-500 hover:text-zinc-900 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>

        {/* 1. 기본 서지 정보 */}
        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200">제목</label>
          <input
            type="text"
            disabled={disabled}
            value={metadata.title}
            onChange={(e) => onChangeMetadata({ ...metadata, title: e.target.value })}
            className="w-full px-2 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200">부제 (선택)</label>
          <input
            type="text"
            disabled={disabled}
            placeholder="서브 타이틀"
            value={metadata.subtitle || ''}
            onChange={(e) => onChangeMetadata({ ...metadata, subtitle: e.target.value })}
            className="w-full px-2 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200">지은이 (쉼표 구분)</label>
            <input
              type="text"
              disabled={disabled}
              value={metadata.authors.join(', ')}
              onChange={(e) =>
                onChangeMetadata({
                  ...metadata,
                  authors: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className="w-full px-2 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200">저작권 표시 (©)</label>
            <input
              type="text"
              disabled={disabled}
              placeholder="© 홍길동, 2026"
              value={metadata.copyrightNotice || ''}
              onChange={(e) => onChangeMetadata({ ...metadata, copyrightNotice: e.target.value })}
              className="w-full px-2 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
            />
          </div>
        </div>

        {/* 2. 판·쇄 및 초판 인쇄·발행 일정 */}
        <div className="pt-2 mt-0.5 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-2">
          <div className="text-[11px] font-extrabold text-[#1d4ed8] dark:text-blue-400">📅 판·쇄 및 초판 인쇄 정보</div>
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200">판·쇄 구분</label>
            <input
              type="text"
              disabled={disabled}
              placeholder="초판 1쇄"
              value={metadata.editionPrint ?? '초판 1쇄'}
              onChange={(e) => onChangeMetadata({ ...metadata, editionPrint: e.target.value })}
              className="w-full px-2 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200">초판 인쇄일 (찍음)</label>
              <input
                type="text"
                disabled={disabled}
                placeholder="2026-11-10"
                value={metadata.printedDate || ''}
                onChange={(e) => onChangeMetadata({ ...metadata, printedDate: e.target.value })}
                className="w-full px-2 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200">발행일 (펴냄)</label>
              <input
                type="text"
                disabled={disabled}
                placeholder="2026-11-21"
                value={metadata.publishedDate}
                onChange={(e) => onChangeMetadata({ ...metadata, publishedDate: e.target.value })}
                className="w-full px-2 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              />
            </div>
          </div>
        </div>

        {/* 3. 출판사 및 제작·연락처 정보 */}
        <div className="pt-2 mt-0.5 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-2">
          <div className="text-[11px] font-extrabold text-[#1d4ed8] dark:text-blue-400">🏢 출판사 · 제작 정보</div>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200">펴낸곳 (출판사)</label>
              <input
                type="text"
                disabled={disabled}
                value={metadata.publisher}
                onChange={(e) => onChangeMetadata({ ...metadata, publisher: e.target.value })}
                className="w-full px-2 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200">펴낸이 (발행인)</label>
              <input
                type="text"
                disabled={disabled}
                value={metadata.publisherPerson || ''}
                onChange={(e) => onChangeMetadata({ ...metadata, publisherPerson: e.target.value })}
                className="w-full px-2 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200">인쇄·제본</label>
              <input
                type="text"
                disabled={disabled}
                value={metadata.printerBinder || ''}
                onChange={(e) => onChangeMetadata({ ...metadata, printerBinder: e.target.value })}
                className="w-full px-2 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200">출판등록</label>
              <input
                type="text"
                disabled={disabled}
                placeholder="제00-000호"
                value={metadata.registrationNo || ''}
                onChange={(e) => onChangeMetadata({ ...metadata, registrationNo: e.target.value })}
                className="w-full px-2 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200">주소</label>
            <input
              type="text"
              disabled={disabled}
              placeholder="(00000) 서울시 ..."
              value={metadata.publisherAddress || ''}
              onChange={(e) => onChangeMetadata({ ...metadata, publisherAddress: e.target.value })}
              className="w-full px-2 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200">전화</label>
              <input
                type="text"
                disabled={disabled}
                placeholder="02-000-0000"
                value={metadata.publisherPhone || ''}
                onChange={(e) => onChangeMetadata({ ...metadata, publisherPhone: e.target.value })}
                className="w-full px-2 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200">팩스</label>
              <input
                type="text"
                disabled={disabled}
                placeholder="02-000-0000"
                value={metadata.publisherFax || ''}
                onChange={(e) => onChangeMetadata({ ...metadata, publisherFax: e.target.value })}
                className="w-full px-2 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              />
            </div>
          </div>
        </div>

        {/* 4. ISBN · 정가 · 저작권 안내 */}
        <div className="pt-2 mt-0.5 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-2">
          <div className="text-[11px] font-extrabold text-[#1d4ed8] dark:text-blue-400">🏷️ ISBN · 정가 · 권리 안내</div>
          <div className="grid grid-cols-3 gap-1.5">
            <div className="col-span-2 flex flex-col gap-1">
              <label className="text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200">ISBN</label>
              <input
                type="text"
                disabled={disabled}
                placeholder="978-89-..."
                value={metadata.isbn}
                onChange={(e) => onChangeMetadata({ ...metadata, isbn: e.target.value })}
                className="w-full px-2 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200">부가기호</label>
              <input
                type="text"
                disabled={disabled}
                placeholder="03800"
                value={metadata.isbnAddCode || ''}
                onChange={(e) => onChangeMetadata({ ...metadata, isbnAddCode: e.target.value })}
                className="w-full px-2 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200">값 (정가)</label>
            <input
              type="text"
              disabled={disabled}
              placeholder="19,000원"
              value={metadata.price || ''}
              onChange={(e) => onChangeMetadata({ ...metadata, price: e.target.value })}
              className="w-full px-2 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-extrabold text-zinc-800 dark:text-zinc-200">저작권 · 파본 교환 안내</label>
            <textarea
              rows={2}
              disabled={disabled}
              placeholder="이 저작물의 내용을 쓰고자 할 때는 저작권자와 출판사의 허락을 받아야 합니다. 파손된 책은 바꾸어 드립니다."
              value={metadata.rightsNote || ''}
              onChange={(e) => onChangeMetadata({ ...metadata, rightsNote: e.target.value })}
              className="w-full px-2 py-1.5 text-xs font-medium text-zinc-900 dark:text-zinc-100 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md resize-y"
            />
          </div>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => void onSaveSettings()}
          className="w-full mt-1 py-2 px-3 rounded-lg bg-[#1d4ed8] hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-bold transition-colors cursor-pointer"
        >
          도서 정보 저장
        </button>
      </div>
    </section>
  );
}
