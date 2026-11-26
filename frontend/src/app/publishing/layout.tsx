// ====================================================================
// 📊 [OMD-PUB-LAYOUT-0001] frontend/src/app/publishing/layout.tsx
// 🎭 역할(Role) : Route Layout (Onrivi Publishing 전용 메타데이터/타이틀 경계)
// 🎯 @KICK  : Publishing 창 타이틀이 Author 기본 타이틀로 오염되지 않도록 독립 타이틀 지정
// 🛡️ @GUARD : Rule 1(단일 주석 관리), Author 레이아웃 메타데이터와 분리
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 타이틀 분리] 독립 창 타이틀(Onrivi Publishing) 지정
// ====================================================================
import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Onrivi Publishing — 전자책 · 도서 출판 스튜디오',
  description: 'Markdown 원고로 가변형 EPUB 3.3 및 도서를 제작·검증하는 Onrivi Publishing',
};

export default function PublishingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
