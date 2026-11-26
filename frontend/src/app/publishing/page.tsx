// ====================================================================
// 📊 [OMD-PUB-PAGE-0001] frontend/src/app/publishing/page.tsx
// 🎭 역할(Role) : Route Entry (Onrivi Publishing 독립 앱 전용 /publishing 라우트)
// 🎯 @KICK  : PublishingWorkspace를 클라이언트 전용(ssr: false)으로 마운트하여 실제 온리비 어서 VisualDocumentEditor를 공유
// 🛡️ @GUARD : Rule 1(단일 주석 관리), Onrivi Author(/) 메뉴·라우트와 완전 분리
// 🚨 @PATCH : 2026-11-20 — [Onrivi Publishing 실제 어서 에디터 연동 신설] /publishing 전용 엔트리 페이지 생성
// ====================================================================
'use client';

import dynamic from 'next/dynamic';

const PublishingWorkspace = dynamic(() => import('@/components/publishing/PublishingWorkspace'), {
  ssr: false,
  loading: () => (
    <div className="h-screen w-screen flex items-center justify-center bg-slate-50 text-sm font-bold text-zinc-700">
      Onrivi Publishing 작업 공간을 불러오는 중...
    </div>
  ),
});

/**
 * ========================================================================================
 * [컴포넌트명] PublishingPage - Onrivi Publishing 독립 앱 엔트리 페이지를 렌더링합니다.
 * ==========================================================================================
 */
export default function PublishingPage() {
  return <PublishingWorkspace />;
}
