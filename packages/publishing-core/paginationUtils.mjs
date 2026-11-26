// ====================================================================
// 📊 [OMD-PUB-CORE-0004] packages/publishing-core/paginationUtils.mjs
// 🎭 역할(Role) : Pure Core (출판 규격 텍스트 높이 측정 및 문단·단어 단위 자동 쪽 분할기)
// 🎯 @KICK  : 출판 판형(신국판/A5 등)의 높이를 초과하는 텍스트를 문단 보존 및 이진 탐색을 통해 낱장 쪽 단위로 무손실 분할
// 🛡️ @GUARD : Rule 1(단일 주석 관리), Rule 2(대문자 코드값), 외부 런타임(Node/Electron/DOM) 의존 0개 순수 함수
// 🚨 @PATCH : 2026-11-20 — [순수 Core 자동 쪽 분할기 신설] splitTextIntoPages 알고리즘 분리 및 낱장 분할 무결성 보장
// ====================================================================

/**
 * ========================================================================================
 * [함수명] splitTextIntoPages - 주어진 텍스트를 최대 허용 높이(px)를 넘지 않도록
 * 문단 및 단어 단위로 지능적으로 분할하여 쪽 배열로 반환합니다.
 *
 * @param {string} text - 원본 텍스트
 * @param {(t: string) => number} measureHeight - 텍스트의 픽셀 높이를 측정하는 함수
 * @param {number} maxHeightPx - 1쪽당 최대 허용 픽셀 높이
 * @returns {string[]} 분할된 쪽별 텍스트 배열
 * ==========================================================================================
 */
export function splitTextIntoPages(text, measureHeight, maxHeightPx) {
  const cleanText = String(text || '').replace(/\r\n/g, '\n');
  if (!cleanText.trim()) return [''];

  // 전체 텍스트가 한 쪽에 들어가면 그대로 반환
  if (measureHeight(cleanText) <= maxHeightPx) {
    return [cleanText.trim()];
  }

  const resultPages = [];
  const paragraphs = cleanText.split('\n');
  let currentPageLines = [];

  for (let i = 0; i < paragraphs.length; i++) {
    const line = paragraphs[i];
    const candidate =
      currentPageLines.length === 0
        ? line
        : currentPageLines.join('\n') + '\n' + line;

    if (measureHeight(candidate) <= maxHeightPx) {
      currentPageLines.push(line);
    } else {
      // 현재 문단을 더하면 이번 쪽 높이를 초과하므로, 지금까지 쌓인 내용을 1쪽으로 완료
      if (currentPageLines.length > 0) {
        resultPages.push(currentPageLines.join('\n').trim());
        currentPageLines = [];
      }

      // 새 쪽에서 이 문단 단독으로 들어갈 수 있는지 확인
      if (measureHeight(line) <= maxHeightPx) {
        currentPageLines.push(line);
      } else {
        // 단일 문단 자체가 1쪽 전체 높이보다 긴 경우: 이진 탐색으로 문단 쪼개기
        let remainingParagraph = line;
        while (remainingParagraph.length > 0) {
          if (measureHeight(remainingParagraph) <= maxHeightPx) {
            currentPageLines.push(remainingParagraph);
            remainingParagraph = '';
            break;
          }

          let low = 1;
          let high = remainingParagraph.length;
          let bestFit = 1;

          while (low <= high) {
            const mid = Math.floor((low + high) / 2);
            const chunk = remainingParagraph.slice(0, mid);
            if (measureHeight(chunk) <= maxHeightPx) {
              bestFit = mid;
              low = mid + 1;
            } else {
              high = mid - 1;
            }
          }

          // 공백 문자나 문장 부호 근처에서 자연스럽게 끊기
          let splitIdx = bestFit;
          const spaceIdx = remainingParagraph.lastIndexOf(' ', bestFit);
          if (spaceIdx > Math.floor(bestFit * 0.75)) {
            splitIdx = spaceIdx + 1;
          }

          const pageChunk = remainingParagraph.slice(0, splitIdx).trim();
          if (pageChunk) {
            resultPages.push(pageChunk);
          }
          remainingParagraph = remainingParagraph.slice(splitIdx).trim();
        }
      }
    }
  }

  if (currentPageLines.length > 0) {
    const lastPage = currentPageLines.join('\n').trim();
    if (lastPage) {
      resultPages.push(lastPage);
    }
  }

  return resultPages.length > 0 ? resultPages : [''];
}
