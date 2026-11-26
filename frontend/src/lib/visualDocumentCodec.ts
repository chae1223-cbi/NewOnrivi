/**
 * 프로그램명 : OnriviAuthor 
 * 버전 정보 : 1.0.1
 * 프로그램 ID : oaar-visual-codec
 * 🚨 @PATCH : **2026-11-20** — [페이지 나누기 토큰 파싱 확장]: \pagebreak, \newpage, <!-- pagebreak -->, <!-- onrivi:page-break -->, <hr class="page-break" />를 독립 블록 및 page_break 노드로 100% 인식
 * 🚨 @PATCH : **2026-11-15** — [페이지 나누기 노드 텍스트 제거]: page_break toDOM에서 '수동 페이지 나누기' 문구를 제거해 순수 구분선으로 표시
 * 🚨 @PATCH : **2026-11-14** — [각주 정의([^1]: ...)의 참조 링크 오인식 방지]: 공백 없는 단일어·URL 형태의 각주 정의를 CommonMark 참조 링크로 해석해 본문 각주([^1], [Ctrl+Alt+F][^2])가 ^1·Ctrl+Alt+F 하이퍼링크로 왜곡되던 현상 차단 (references에서 `^` 접두어 각주 키 제외)
 * 🚨 @PATCH : **2026-11-14** — [개별 이동된 평탄화 리스트(indentPx)의 단계별 레벨 속성(data-onrivi-list-level) 및 직렬화 경계 강화]:
 *             1) bullet_list 및 ordered_list의 toDOM에 data-onrivi-list-level(2단계: indentPx > 0, 3단계: indentPx >= 50)을 부여하여 개별 들여쓰기/내어쓰기 시에도 1·2·3단계 불릿/번호 서식이 정확히 렌더링되도록 연동
 *             2) onrivi:list-indent 및 onrivi:list-boundary 주석 행을 블록 시작 경계(starts)에 명시 등록하고, 편집 분할된 인접 리스트 직렬화 시 개행(\n\n) 및 list-boundary 보존 강화
 * 🚨 @PATCH : **2026-11-13** — [문단(paragraph) 첫 줄 들여쓰기(text-indent / indentPx) 스키마·직렬화·파싱 지원]:
 *             1) visualSchema의 paragraph 노드에 indentPx(기본 null) 속성 및 data-onrivi-para-indent / text-indent 스타일을 추가하여 행 시작 Tab/Shift+Tab 시 문단 전체가 아닌 첫 줄 시작 간격(문단 시작 들여쓰기) 적용·해제 지원
 *             2) visualSerializer.nodes.paragraph에서 indentPx > 0(list_item 내부 제외)일 때 <!-- onrivi:para-indent=N --> 주석을 직렬화하고, visualTokenizer/parseVisualMarkdown에서 최상위 및 인용문(blockquote) 내부 문단까지 100% 무손실 복원
 * 🚨 @PATCH : **2026-11-12** — [인접 리스트 마크다운 자동 병합 방지 및 list-boundary 경계 보존]:
 *             1) [인접 리스트 경계 마커 직렬화]: doc.forEach 직렬화 시 들여쓰기(indentPx)나 체크박스 서식이 다른 인접 리스트 사이에 <!-- onrivi:list-boundary --> 마커를 자동 삽입하여, 문서 재오픈 시 마크다운 파서가 두 리스트를 하나로 합쳐 후속 리스트가 하위 레벨(◦)로 빨려들어가는 왜곡 현상 원천 차단
 *             2) [리스트 경계 무손실 복원]: createVisualDocumentCodec 파싱 시 list-boundary 마커를 인식하여 불필요한 노드 생성 없이 앞뒤 리스트를 100% 원래 레벨(•) 그대로 온전히 분리 복원
 * 🚨 @PATCH : **2026-11-12** — [문서 내 빈 행(빈 문단) 공간 영구 보존 및 재열기 시 행간 축소 방어]:
 *             1) [빈 문단 영구 직렬화]: doc.forEach 직렬화 시 문서 중간의 빈 문단(empty paragraph)을 <p></p> HTML 블록으로 온전히 직렬화하여 저장·재열기 시 공백 소멸 방어
 *             2) [독립 블록 경계 등록]: starts 분할 시 <p></p> 태그 행을 독립 블록 경계로 명시 등록하여 연속된 빈 문단이 뭉치지 않고 1:1로 정확 복원
 *             3) [임의 소거 정규식 제거]: normalizeVisualMarkdownSpacing에서 <p></p> 태그를 임의 소거하던 정규식을 제거하여 사용자가 띄워놓은 행간 공백 100% 보존
 * 🚨 @PATCH : **2026-11-11** — [4칸/탭 들여쓰기 코드블록 오인식 방지]: markdown-it tokenizer에서 indented code block('code' 룰)을 비활성화하여 인용문 및 본문 내 들여쓰기 텍스트가 문서 재오픈 시 코드블록으로 오분기되는 결함 원천 차단
 * 🚨 @PATCH : **2026-11-11** — [각주 참조(visual_footnote_ref) user-select none 지정]: 각주 인접 커서 위치 시 브라우저 네이티브 위첨자 텍스트 선택 방지
 * 🚨 @PATCH : **2026-11-10** — [중첩 리스트 HTML 주석(<!-- onrivi:list-indent -->) 노출 결함 및 리스트 위계 보존 패치]:
 *             1) visualSerializer의 bullet_list / ordered_list 직렬화 시 indentPx가 유효한 양수(> 0)이고 최상위 리스트(!state.delim)일 때만 주석을 기록하도록 제한 (undefined/null 출력 차단 및 중첩 리스트 주석 삽입 원천 방지)
 *             2) normalizeVisualMarkdownSpacing 및 createVisualDocumentCodec 파싱 전처리에서 중첩 리스트 내부나 undefined/null로 잘못 기록된 list-indent 주석을 자동 정제하여, 기존 문서 재열기 시 이상한 태그 노출 박멸 및 내어쓰기 리스트 위계(1레벨/2레벨) 100% 정상 복원
 * 🚨 @PATCH : **2026-11-10** — [인라인 코드(code mark)의 다른 서식(굵게/기울기/밑줄/취소선) 배타성 제약(excludes) 해제]:
 *             1) visualSchema.marks의 code 마크에 excludes: ''를 명시하여 굵게(strong), 기울기(em), 밑줄(underline), 취소선(strike) 서식과 상호 배타적이지 않고 자유롭게 중첩 감싸기가 가능하도록 허용
 * 🚨 @PATCH : **2026-11-10** — [서명/발신인 블록 내부 분할 starts 인덱스 완전 제거로 단일 위지윅 시각 렌더링 보장]:
 *             1) starts 인덱스 정리 시 서명 블록 시작(<div align="left|right|center">)부터 끝(</div>) 내부의 모든 중간 분할점을 starts에서 완전 제거하여 통짜 단일 블록으로 격리 보존
 *             2) isSignature 정규식(left|right|center) 매칭을 통해 source_block 노드로 무손실 생성 및 비주얼 에디터 시각 렌더링 지원
 * 🚨 @PATCH : **2026-11-07** — [인라인 image 노드 toDOM 꺽쇠/따옴표 정제]: schema.nodes.image toDOM에서 rawSrc의 꺽쇠(<...>) 및 따옴표를 정제하여 불필요한 브라우저 404 오요청 방어
 * 🚨 @PATCH : **2026-11-07** — [visual_image toDOM 이미지 꺽쇠 정제]: visual_image toDOM에서 rawSrc의 꺽쇠(<...>)를 정제하여 불필요한 404 오요청 방어
 * 🚨 @PATCH : **2026-11-07** — [가져오기 및 본문 내 HTML 표(<table>...</table>) 시각 렌더링 및 무손실 직렬화 지원]:
 *             1) lines 파싱 시 <table 및 </table> 경계를 감지하여 starts 분할 인덱스에 자동 등록, 다단/병합 표가 앞뒤 문단과 뭉치지 않도록 격리
 *             2) raw 문자열이 HTML <table> 블록인 경우(isHtmlTable) 일반 텍스트 문단으로 오탐되지 않고 source_block 노드로 안전 생성
 *             3) source_block 직렬화기를 통해 원본 HTML <table> 문법이 100% 무손실로 보존되도록 연동
 * 🚨 @PATCH : 2026-11-03 — [좁은 열 비율 저장] 1% 미만의 유효한 열 비율도 저장·재열기 지원
 * 🚨 @PATCH : 2026-11-03 — [표 열 비율 0.1% 저장] 소수점 비율도 문서 저장·재열기 지원
 * 🚨 @PATCH : 2026-11-03 — [표 열 비율 수동 지정] 표 앞 Markdown 주석을 표 속성으로 읽고 편집 후 저장
 * 🚨 @PATCH : **2026-10-27** — [빈 문단 엔터 입력 시 중복 <br> 생성 및 비정상 행간 벌어짐·원복 결함 수정]:
 *             1) visualSerializer의 인위적 <br> 삽입 paragraph 직렬화기를 제거하고 표준 MarkdownSerializer로 복원하여, 엔터 입력 시 중복 hard_break 및 과도한 행간 벌어짐/위로 튀는 현상 원천 차단
 * 🚨 @PATCH : **2026-10-26** — [HWP/문서 가져오기 체크박스(<input type="checkbox">) 위지윅 네이티브 렌더링 및 무손실 직렬화 연동]:
 *             1) visualSchema.nodes에 visual_checkbox 인라인 원자(atom) 노드 신설 (id, label, checked 속성 지원)
 *             2) visualTokenizer에서 마크다운 표 및 일반 문단 내부의 <input type="checkbox" ... /> 태그를 checkbox_inline 토큰으로 분할 파싱
 *             3) visualParser 및 visualSerializer에 visual_checkbox 양방향 매핑을 등록하여 100% 무손실 라운드트립 보장
 *             4) safeRaw 전처리에서 <input> 태그를 안전하게 통과시켜 체크박스 포함 문단이 source_block(HTML 편집창)으로 오분기되는 결함 원천 차단
 * 🚨 @PATCH : **2026-11-07** — [리스트 내 중첩 코드블록 독립 컨트롤(code_block) 보장 및 태그 오탐 방지]:
 *             1) textWithoutCode에 인라인 태그/꺽쇠 표기(<[^>\n]+>) 마스킹을 추가하여 <figcaption> 등 설명용 HTML 태그로 인한 unsupportedSyntax 오탐 차단
 *             2) plainList 조건을 추가하여 리스트/중첩 리스트 내부에 코드블록이 있는 경우 source_block으로 격리되지 않고 독립 편집 컨트롤(visual-code-block)로 100% 정상 렌더링되도록 개선
 * 🚨 @PATCH : **2026-11-07** — [리스트 내 코드블록 및 따옴표 설명 예시로 인한 source_block 뭉침 결함 완전 해결]:
 *             1) textWithoutCode 정제 시 작은따옴표('...') 및 큰따옴표("...") 속 예시 구문('<figcaption>', '![설명]<경로>' 등)을 마스킹하여 설명 텍스트로 인한 오탐 차단
 *             2) 단순 /!\[/ 정규식을 실제 이미지 마크다운 문법(/!\[[^\]]*\]\([^)]+\)/)으로 정밀화하여 리스트 내 코드블록이 통짜 source_block으로 뭉치지 않고 각각 독립된 컨트롤(리스트 및 visual-code-block)로 렌더링되도록 개선
 * 🚨 @PATCH : **2026-11-07** — [리스트 내 코드블록 예시 문법 오탐으로 인한 source_block 뭉침 결함 완전 해결]:
 *             1) createVisualDocumentCodec에서 미지원 문법(unsupportedSyntax 및 !\[) 검사 시 코드블록(```...```) 및 인라인 코드(`...`) 내부 텍스트를 마스킹하여, 코드블록 내부의 마크다운 예시(이미지, HTML 등)로 인해 리스트 전체가 source_block으로 오탐되는 결함 원천 해결
 * 🚨 @PATCH : **2026-10-25** — [인라인 서식(굵게, 기울임, 밑줄, 취소선, 인라인코드) 끝 연속 타이핑 서식 유지 보장 (inclusive: true)]:
 *             1) visualSchema.marks에서 strong, em, strike, underline, code의 inclusive: false 제약을 제거하여 기본 inclusive: true로 복원
 *             2) 서식 텍스트 끝에 커서를 두고 연속 타이핑 시 서식이 끊기며 일반 텍스트로 분기되던 결함 원천 해결
 *             3) 서식 해제는 Ctrl+B/I/U/E 등 단축키 토글(toggleMark) 또는 툴바/버블 메뉴 조작을 통해 표준 위지윅 방식으로 깔끔하게 제어
 * 🚨 @PATCH : **2026-10-25** — [이미지 캡션 대괄호([]) 파싱 누락 및 상단 유령 기호("\[") 노출 결함 해결]:
 *             1) visualParser에서 image 토큰 파싱 시 defaultMarkdownParser가 alt를 첫 토큰(tok.children[0])만 취해 대괄호([그림 1])가 '['로 잘리고 '\['로 직렬화되던 결함 수정 (tok.children 전체를 안전 결합)
 *             2) visualImageDetails에서 stray bracket/backslash 단독 찌꺼기(/^[\\\[\]\s]+$/) 자동 정제
 * 🚨 @PATCH : **2026-10-25** — [문서 끝 정상 개행 문자(\n)의 유령 hard_break 오분기 차단 및 타이핑 시 커서 위로 튀는 결함 완전 해결]:
 *             1) visualTokenizer에서 파일 끝 1개 개행(\n)은 표준 EOF 개행으로 처리하여 마지막 문단 끝에 불필요한 hard_break(<br>)가 주입되는 현상 차단
 *             2) 2개 이상의 연속 개행(\n\n 이상)일 때만 실제 의도된 빈 줄(rawTrailing - 1)로 정확히 변환하여 문서 끝에서 2줄 아래(49px)로 커서가 뚝 떨어져 대기하다가 타이핑 시 훅 올라가던 레이아웃 시프트 및 커서 점프 원천 박멸
 * 🚨 @PATCH : **2026-10-25** — [목록 첫 번째 항목 Tab 전체 들여쓰기 지원을 위한 bullet_list/ordered_list indentPx 속성 및 직렬화 연동]:
 *             1) visualSchema.nodes.bullet_list 및 ordered_list에 indentPx 속성, data-onrivi-list-indent, margin-left toDOM/parseDOM 등록
 *             2) visualSerializer에서 <!-- onrivi:list-indent=... --> 직렬화 및 createVisualDocumentCodec 역직렬화 무손실 라운드트립 연동
 * 🚨 @PATCH : **2026-10-24** — [클립보드 HTML 이미지 블록(<figure class="visual-image-block">) 위지윅 파싱(parseDOM) 지원]:
 *             1) visualSchema.nodes.visual_image에 parseDOM(figure.visual-image-block)을 등록하여 복사된 서식 HTML 붙여넣기 시 이미지 노드가 무손실로 온전히 파싱되도록 개선
 * 🚨 @PATCH : **2026-10-24** — [하이퍼링크 복사/붙여넣기 시 가상 툴팁 문구((클릭하여 새 창으로 열기)) 마크다운 Title 오염 결함 원천 해소]:
 *             1) toDOM에서 사용자 미지정 가상 툴팁((클릭하여 새 창으로 열기))을 DOM title 속성에 임의 주입하던 결함 제거
 *             2) parseDOM 및 visualSerializer에서 가상 툴팁 및 자동 인코딩된 URL 제목 문자열이 마크다운 링크 Title 문법으로 직렬화되는 현상 3중 원천 차단
 *             3) mark.type.create()를 통한 정식 ProseMirror Mark 인스턴스 생성으로 TypeScript 빌드 타입 에러 해결
 * 🚨 @PATCH : **2026-10-21** — [마크다운 역슬래시(\\) 과도한 이스케이프 차단 및 특수문자 직렬화 정돈]:
 *             1) visualSerializer의 text 노드 직렬화 시 escape: false를 지정하여 백틱(\  \)과 대괄호([]) 앞에 불필요한 역슬래시(\\)가 강제 삽입되던 결함 해결
 *             2) normalizeVisualMarkdownSpacing에서 기존 문서에 잔존하는 불필요한 이스케이프(\\\, \\[, \\], \\-)를 자동 소거하여 순수 마크다운으로 복원
 * 🚨 @PATCH : **2026-10-20** — [빈 문단 HTML 태그(<p></p>) 마크다운 직렬화 오염 차단 및 순수 개행 정돈]:
 *             1) 위지윅 문서보기에서 엔터 입력 시 빈 문단이 <p></p> HTML 태그로 무조건 직렬화되어 에디터에 노출되던 결함 해결
 *             2) 오직 연속된 두 리스트 사이의 분리 보존(isBetweenLists)을 제외한 모든 일반 본문, 헤딩, 수평선 뒤 등의 빈 문단은 <p></p> 대신 순수 마크다운 개행(\n\n)으로 깔끔하게 직렬화
 *             3) 기존 문서에 잔존하는 불필요한 <p></p> 태그도 편집 시 순수 마크다운 개행으로 자동 정돈
 * 🚨 @PATCH : **2026-10-20** — [createVisualDocumentCodec 진입 시 고아/비정상 워터마크 메타데이터 자동 정돈 및 압축]:
 *             1) 프론트매터 파싱 전 compactLegacyPrintMetadata를 선행 호출하여 본문 상단에 노출된 고아 워터마크 메타 찌꺼기 자동 제거
 *             2) onrivi_print 내 잔존하는 base64 data: URL 이미지 바이너리 자동 축소로 노드 파싱 오류 및 본문 텍스트 오염 원천 방어
 * 🚨 @PATCH : **2026-10-18** — [마크다운 자동 링크(<http(s)://...>, <이메일>) 포함 목록/본문이 source_block(읽기 전용 박스)으로 오분기되던 결함 완전 해소]:
 *             1) safeRaw 전처리 단계에서 표준 마크다운 자동 링크(<scheme:...>, <user@domain>)를 사전 제거하여 unsupported 태그 오탐 방지
 *             2) 자동 링크가 포함된 순서 있는 목록(ordered_list) 및 글머리 기호 목록(bullet_list)이 네이티브 노드로 온전히 파싱되어 본문에서 직접 편집 가능하도록 개선
 *             3) 목록 및 자동 링크에 대한 100% 무손실 양방향 직렬화(round-trip) 보장
 * 🚨 @PATCH : **2026-10-14** — [참조 링크 정의 정규식 엄격화 및 체크리스트/콜아웃 박스형(source_block) 오분기 결함 완전 해소]:
 *             1) hasReferenceDefinitions 정규식을 각주([^^...]:)를 제외한 순수 참조 링크(/^[^\S\r\n]*\[(?!\^)[^\]]+\]:\s*\S/m)로 엄격화
 *             2) unsupported 검사에서 체크리스트(- [ ], - [x]), 콜아웃([!NOTE]), 각주 등이 source_block(점선 박스/편집창)으로 오분기되던 현상 원천 차단
 *             3) source_block의 toDOM에서 불필요한 'Markdown에서 편집하는 블록' 배너 텍스트 제거
 * 🚨 @PATCH : **2026-10-14** — [각주(Footnote) 본문 참조(visual_footnote_ref) 및 정의 블록(visual_footnote_def) 네이티브 렌더링 지원]:
 *             1) visualSchema.nodes에 visual_footnote_ref(인라인 위첨자 뱃지 노드) 및 visual_footnote_def(하단 각주 정의 블록 노드) 등록
 *             2) visualTokenizer에서 [^1] 등 인라인 각주 참조를 footnote_ref 토큰으로 자동 분할 파싱 및 visualParser 연동
 *             3) [^1]: 각주 설명 블록을 감지하여 visual_footnote_def 노드로 직접 렌더링하고, unsupported 검사에서 각주 정규식을 제거하여 본문/각주가 source_block(편집창)으로 오분기되는 결함 완전 해소
 *             4) visualSerializer 및 serialize에서 각주 참조([^1])와 정의 블록([^1]: 내용)을 100% 무손실로 양방향 직렬화 보장
 * 🚨 @PATCH : **2026-10-14** — [저장(Ctrl+S) 및 마크다운 직렬화 시 커서 아래 빈 행 강제 생성 및 최상단 유령 개행 결함 완전 해소]:
 *             1) 문서 최상단 헤딩 편집 시 불필요하게 맨 앞에 빈 행(\n)이 자동 주입되어 저장할 때마다 상단 빈 줄이 무한 증식하던 결함 해소
 *             2) 원본 문서의 각 블록별 후행 개행 패턴(단일 \n vs 이중 \n\n)을 rawSuffixes로 온전히 추적·보존하여, 제목(Heading)이나 본문 수정 후 저장(Ctrl+S) 시 커서 아래(헤딩-본문 간)에 원치 않는 빈 행(\n\n)이 강제 삽입되던 결함 완전 해결
 * 🚨 @PATCH : **2026-10-14** — [프론트매터(Frontmatter) 후행 개행 정규화 및 본문 앞 유령 빈 행 누적 결함 해결]:
 *             1) 프론트매터(---...---)와 본문(제목 등) 사이에 불필요하게 5~6줄 이상 빈 행이 계속 누적되던 현상을 해결하기 위해 프론트매터 후행 개행을 표준 1개 빈 행(\n\n)으로 정규화
 *             2) 본문 시작점의 leadingBlank를 프론트매터 접두사(prefix)에 영구 병합하지 않고 깔끔하게 분리하여 마크다운 직렬화 시 과도한 빈 줄 생성 방어
 * 🚨 @PATCH : **2026-10-14** — [수식 블록($$...$$) 및 직후 본문 문단 독립 분할 청킹 개선]:
 *             1) $$ 블록의 시작 줄과 블록 닫힘 직후 본문 시작 줄을 starts 분할 인덱스에 명시 등록하여, $$ 수식 블록 뒤에 빈 줄 없이 본문 텍스트가 바로 이어져도 visual_math와 본문 paragraph가 각각 독립 노드로 온전히 분할 파싱되도록 개선
 *             2) 수식 블록 아래에 곧바로 일반 본문 글을 작성하거나 읽을 수 있도록 블록 경계 완벽 보장
 * 🚨 @PATCH : **2026-10-14** — [인라인 수식(visual_inline_math) 네이티브 인라인 노드 등록 및 양방향 직렬화 지원]:
 *             1) visualSchema.nodes에 visual_inline_math(group: inline, inline: true, atom: true) 등록
 *             2) visualTokenizer에서 $latex$ 구문을 감지하여 math_inline 토큰으로 파싱 및 visualParser 연동
 *             3) visualSerializer에서 visual_inline_math를 $latex$ 인라인 수식으로 무손실 직렬화
 *             4) unsupported 검사에서 인라인 달러($...$) 정규식을 제거하여 인라인 수식 문단이 source_block으로 오분기되는 결함 완전 해소
 * 🚨 @PATCH : **2026-10-14** — [수식(visual_math) 네이티브 블록 노드 등록 및 일반 태그 렌더링 지원]:
 *             1) visualSchema.nodes에 visual_math 노드를 등록하여 수식을 코드블록이 아닌 네이티브 수식 요소로 취급
 *             2) 마크다운 직렬화 시 표준 문법($$\n수식\n$$)으로 직렬화 및 파싱 연동
 *             3) unsupported 검사에서 수식 기호($$)를 제외하여 source_block 오분기 차단
 * 🚨 @PATCH : **2026-10-13** — [마크다운 표(Table) 셀 내 달러($), 각주([^]), 링크, 부등호 기호 등 포함 시 source_block(편집창) 오분기 결함 완전 해소]:
 *             1) nativeTable 판별 조건에서 과도하게 걸려있던 특수기호 차단 정규식(!/!\[|<|\[\^|\$/)을 제거
 *             2) 수식 기호($), 각주 문법([^1]), 링크, 부등호 등이 셀에 포함된 모든 정상 마크다운 표가 네이티브 table 노드로 렌더링되도록 보장
 * 🚨 @PATCH : **2026-10-13** — [하이퍼링크(<a>) 새 창 열기 속성(target="_blank", rel="noopener noreferrer") 및 친절 툴팁 연동]:
 *             1) visualSchema.marks.link의 toDOM에 target="_blank", rel="noopener noreferrer" 속성 명시
 *             2) title 속성이 없을 때도 `${href} (클릭하여 새 창으로 열기)` 안내 툴팁 기본 제공
 * 🚨 @PATCH : **2026-10-13** — [밑줄(<u>) 네이티브 인라인 마크(underline) 지원 및 source_block 오분기 방지]:
 *             1) visualSchema.marks에 underline(tag: 'u') 마크를 정식 등록하여 에디터 본문에서 직접 밑줄 렌더링 및 편집 보장
 *             2) visualTokenizer/visualParser에서 <u>...</u> 태그를 파싱하여 underline 마크로 직접 매핑
 *             3) visualSerializer에서 underline 마크를 <u>...</u>로 무손실 양방향 직렬화
 *             4) unsupported 태그 검사에서 <u>를 제외하여 밑줄 문단이 별도 편집창(source_block)으로 격리되지 않고 본문에서 직접 편집되도록 개선
 */
import { mediaDetails } from './mediaMarkup';
import { bulletNumbersAsText } from './bulletNumberText';
import { Fragment, Node as DocumentNode, Schema } from 'prosemirror-model';
import { defaultMarkdownParser, defaultMarkdownSerializer, MarkdownParser, MarkdownSerializer, schema as markdownSchema } from 'prosemirror-markdown';

// Unsupported syntax remains an immutable source block. Never round-trip a whole
// existing document through a generic Markdown serializer.
// 🚨 @PATCH : **2026-10-21** — [마크다운 <p></p> 완전 소거 및 이중 불릿(- - ) 단일 불릿 자동 치유]:
//             1) 직렬화 시 빈 문단 <p></p> 생성을 완전 배제하고 순수 마크다운 개행으로 통일
//             2) 이중 불릿(- - ) 패턴을 단일 불릿(- )으로 정규화하여 볼트 2개 노출 현상 자동 치유
export const visualSchema = new Schema({
  nodes: markdownSchema.spec.nodes.update('image', {
    ...markdownSchema.spec.nodes.get('image'),
    toDOM: (node: any) => {
      let rawSrc = node.attrs.src || '';
      rawSrc = rawSrc.replace(/^[<"']|[>"']$/g, '').trim();
      return ['img', { ...node.attrs, src: rawSrc }];
    }
  }).update('list_item',{...markdownSchema.spec.nodes.get('list_item'),attrs:{checked:{default:null}},toDOM:node=>['li',{'data-task-checked':node.attrs.checked===null?undefined:String(node.attrs.checked)},0]}).update('doc', { ...markdownSchema.spec.nodes.get('doc'), attrs: { frontmatter: { default: '' } } }).update('paragraph', {
    ...markdownSchema.spec.nodes.get('paragraph'),
    attrs: { indentPx: { default: null } },
    parseDOM: [
      {
        tag: 'p',
        getAttrs: dom => {
          const val = (dom as HTMLElement).getAttribute('data-onrivi-para-indent');
          return { indentPx: val === null ? null : Math.max(0, Math.min(4096, Number(val) || 0)) };
        },
      },
    ],
    toDOM: node => [
      'p',
      {
        'data-onrivi-para-indent': node.attrs.indentPx ?? undefined,
        style: node.attrs.indentPx ? `text-indent:${node.attrs.indentPx}px!important;` : undefined,
      },
      0,
    ],
  }).update('blockquote', { ...markdownSchema.spec.nodes.get('blockquote'), attrs:{alertType:{default:null},indentPx:{default:null}},parseDOM:[{tag:'blockquote',getAttrs:dom=>{const value=(dom as HTMLElement).getAttribute('data-onrivi-quote-indent');return {alertType:(dom as HTMLElement).getAttribute('data-alert-type'),indentPx:value===null?null:Math.max(0,Math.min(4096,Number(value)||0))};}}], toDOM:node=>{
    const tag=String(node.attrs.alertType || '').trim().toUpperCase();
    const aliases:Record<string,string>={'참고':'NOTE','참조':'NOTE','메모':'NOTE','알림':'NOTE','팁':'TIP','도움말':'TIP','중요':'IMPORTANT','필독':'IMPORTANT','주의':'WARNING','경고':'CAUTION','위험':'CAUTION'};
    const palette:Record<string,[string,string]>={NOTE:['#eff6ff','#3b82f6'],TIP:['#ecfdf5','#10b981'],IMPORTANT:['#faf5ff','#a855f7'],WARNING:['#fffbeb','#f59e0b'],CAUTION:['#fff1f2','#f43f5e']};
    const colors=palette[aliases[tag] || tag];
    const indent=node.attrs.indentPx===null?'':`margin-left:${node.attrs.indentPx}px!important;`;
    return ['blockquote',{'data-alert-type':node.attrs.alertType || undefined,'data-onrivi-quote-indent':node.attrs.indentPx ?? undefined,style:indent+(colors?`background-color:${colors[0]}!important;border-left:4px solid ${colors[1]}!important;color:inherit!important;font-style:normal!important;padding:12px!important`:'') || undefined},0];
  } }).update('bullet_list', {
    ...markdownSchema.spec.nodes.get('bullet_list'),
    attrs: { indentPx: { default: null } },
    parseDOM: [
      {
        tag: 'ul',
        getAttrs: dom => {
          const val = (dom as HTMLElement).getAttribute('data-onrivi-list-indent');
          return { indentPx: val === null ? null : Math.max(0, Math.min(4096, Number(val) || 0)) };
        },
      },
    ],
    toDOM: node => {
      const indentPx = Number(node.attrs.indentPx) || 0;
      const level = indentPx >= 50 ? '3' : indentPx > 0 ? '2' : undefined;
      return [
        'ul',
        {
          'data-onrivi-list-indent': node.attrs.indentPx ?? undefined,
          'data-onrivi-list-level': level,
          style: node.attrs.indentPx ? `margin-left:${node.attrs.indentPx}px!important;` : undefined,
        },
        0,
      ];
    },
  }).update('ordered_list', {
    ...markdownSchema.spec.nodes.get('ordered_list'),
    attrs: { order: { default: 1 }, indentPx: { default: null } },
    parseDOM: [
      {
        tag: 'ol',
        getAttrs: dom => {
          const val = (dom as HTMLElement).getAttribute('data-onrivi-list-indent');
          const order = (dom as HTMLElement).hasAttribute('start') ? Number((dom as HTMLElement).getAttribute('start')) : 1;
          return { order, indentPx: val === null ? null : Math.max(0, Math.min(4096, Number(val) || 0)) };
        },
      },
    ],
    toDOM: node => {
      const indentPx = Number(node.attrs.indentPx) || 0;
      const level = indentPx >= 50 ? '3' : indentPx > 0 ? '2' : undefined;
      return [
        'ol',
        {
          start: node.attrs.order === 1 ? undefined : node.attrs.order,
          'data-onrivi-list-indent': node.attrs.indentPx ?? undefined,
          'data-onrivi-list-level': level,
          style: node.attrs.indentPx ? `margin-left:${node.attrs.indentPx}px!important;` : undefined,
        },
        0,
      ];
    },
  }).addToEnd('page_break', {
    group:'block',atom:true,selectable:true,
    toDOM:()=>['div',{'data-onrivi-page-break':'true',class:'onrivi-page-break',contenteditable:'false','aria-label':'페이지 나누기'}],
    parseDOM:[{tag:'div[data-onrivi-page-break]'}],
  }).addToEnd('source_block', {
    group: 'block', atom: true, selectable: true,
    attrs: { source: { default: '' } },
    toDOM: node => ['div', { class: 'visual-source-block', contenteditable: 'false' },
      ['pre', {}, node.attrs.source]],
    parseDOM: [],
  }).addToEnd('visual_image', {
    group: 'block', atom: true, selectable: true, draggable: true,
    attrs: { source: { default: '' } },
    toDOM: node => {
      let rawSrc = node.attrs.source.match(/\]\((.*)\)/)?.[1] || '';
      rawSrc = rawSrc.replace(/^[<"']|[>"']$/g, '').trim();
      return ['figure', { class: 'visual-image-block', contenteditable: 'false' }, ['img', { src: rawSrc, alt: '' }]];
    },
    parseDOM: [
      {
        tag: 'figure.visual-image-block',
        getAttrs: dom => {
          const img = (dom as HTMLElement).querySelector('img');
          const src = img?.getAttribute('src') || '';
          const alt = img?.getAttribute('alt') || '';
          return { source: `![${alt}](${src})` };
        },
      },
    ],
  }).addToEnd('visual_media', {
    group:'block', atom:true, selectable:true, draggable:true,
    attrs:{source:{default:''},kind:{default:'video'}},
    toDOM: node => ['div', {class:'visual-media-block',contenteditable:'false'}, ['pre',{},node.attrs.source]],
    parseDOM:[],
  }).addToEnd('visual_math', {
    group: 'block', atom: true, selectable: true, draggable: true,
    attrs: { latex: { default: '' } },
    toDOM: node => ['div', { class: 'visual-math-node', 'data-latex': node.attrs.latex, contenteditable: 'false' }, node.attrs.latex],
    parseDOM: [{ tag: 'div[data-latex]', getAttrs: dom => ({ latex: (dom as HTMLElement).getAttribute('data-latex') || '' }) }],
  }).addToEnd('visual_inline_math', {
    group: 'inline', inline: true, atom: true, selectable: true,
    attrs: { latex: { default: '' } },
    toDOM: node => ['span', { class: 'visual-inline-math', 'data-latex': node.attrs.latex, contenteditable: 'false' }, `$${node.attrs.latex}$`],
    parseDOM: [{ tag: 'span[data-latex]', getAttrs: dom => ({ latex: (dom as HTMLElement).getAttribute('data-latex') || '' }) }],
  }).addToEnd('visual_footnote_ref', {
    group: 'inline', inline: true, atom: true, selectable: true,
    attrs: { label: { default: '' } },
    toDOM: node => ['sup', {
      class: 'visual-footnote-ref',
      'data-footnote-ref': node.attrs.label,
      style: 'font-size: 0.75em; vertical-align: super; line-height: 0; padding: 0 3px; color: #1d4ed8; font-weight: 700; user-select: none; cursor: pointer;'
    }, `[${node.attrs.label}]`],
    parseDOM: [{ tag: 'sup[data-footnote-ref]', getAttrs: dom => ({ label: (dom as HTMLElement).getAttribute('data-footnote-ref') || '' }) }],
  }).addToEnd('visual_footnote_def', {
    group: 'block', atom: true, selectable: true,
    attrs: { label: { default: '' }, content: { default: '' } },
    toDOM: node => ['div', {
      class: 'visual-footnote-def my-1.5 px-3 py-2 bg-slate-100/70 dark:bg-slate-800/50 border-l-4 border-blue-600 dark:border-blue-500 rounded text-sm text-slate-700 dark:text-slate-300',
      'data-footnote-def': node.attrs.label
    },
      ['span', { style: 'font-weight: 700; color: #1d4ed8; margin-right: 6px;' }, `[^${node.attrs.label}]:`],
      ['span', { class: 'visual-footnote-body' }, node.attrs.content]
    ],
    parseDOM: [{
      tag: 'div[data-footnote-def]',
      getAttrs: dom => ({
        label: (dom as HTMLElement).getAttribute('data-footnote-def') || '',
        content: (dom as HTMLElement).querySelector('.visual-footnote-body')?.textContent || ''
      })
    }],
  }).addToEnd('table', {group:'block',content:'table_row+',isolating:true,attrs:{widths:{default:null}},toDOM:()=>['table',{class:'visual-editable-table'},['tbody',0]],parseDOM:[{tag:'table'}]})
    .addToEnd('table_row',{content:'(table_header | table_cell)+',toDOM:()=>['tr',0],parseDOM:[{tag:'tr'}]})
    .addToEnd('table_header',{content:'paragraph',isolating:true,attrs:{align:{default:'left'}},toDOM:()=>['th',{style:'text-align:center!important'},0],parseDOM:[{tag:'th'}]})
    .addToEnd('table_cell',{content:'paragraph',isolating:true,attrs:{align:{default:'left'}},toDOM:node=>['td',{style:`text-align:${node.attrs.align}`},0],parseDOM:[{tag:'td',getAttrs:dom=>({align:(dom as HTMLElement).style.textAlign || 'left'})}]})
    .addToEnd('visual_checkbox', {
      group: 'inline',
      inline: true,
      atom: true,
      selectable: true,
      attrs: { id: { default: '' }, checked: { default: false }, label: { default: '' } },
      toDOM: node => ['input', {
        type: 'checkbox',
        class: 'onrivi-inline-checkbox align-middle cursor-pointer',
        ...(node.attrs.id ? { 'data-import-checkbox': node.attrs.id } : {}),
        ...(node.attrs.label ? { 'aria-label': node.attrs.label } : {}),
        ...(node.attrs.checked ? { checked: 'checked' } : {}),
        style: 'vertical-align: middle; margin: 0 4px 0 0; cursor: pointer;',
        contenteditable: 'false',
      }],
      parseDOM: [{
        tag: 'input[type="checkbox"]',
        getAttrs: dom => {
          const el = dom as HTMLInputElement;
          return {
            id: el.getAttribute('data-import-checkbox') || el.id || '',
            checked: el.checked || el.hasAttribute('checked'),
            label: el.getAttribute('aria-label') || '',
          };
        },
      }],
    }),
  marks: markdownSchema.spec.marks.addToEnd('strike', {
    parseDOM:[{tag:'s'},{tag:'del'},{style:'text-decoration=line-through'}], toDOM:()=>['s',0],
  }).addToEnd('underline', {
    parseDOM:[{tag:'u'},{style:'text-decoration=underline'}], toDOM:()=>['u',0],
  })
    // Code must be the innermost mark. HTML/Markdown delimiters inside a code
    // span are literal characters and cannot represent underline/strike marks.
    .remove('code').addToEnd('code', {
      ...markdownSchema.spec.marks.get('code')!,
      excludes: '',
    })
    .update('link', {
    ...markdownSchema.spec.marks.get('link'),
    inclusive: false,
    parseDOM: [{ tag: 'a[href]', getAttrs: dom => {
      const element = dom as HTMLElement;
      const href = element.getAttribute('href') || '';
      if (/^[a-z][a-z0-9+.-]*:/i.test(href) && !/^(https?:|mailto:|tel:|file:\/\/\/|[a-z]:[\/\\])/i.test(href)) return false;
      let rawTitle = element.getAttribute('title') || '';
      if (rawTitle && (rawTitle.includes('클릭하여') || rawTitle.includes(href) || (href && rawTitle.includes(decodeURI(href))))) {
        rawTitle = '';
      }
      return { href, title: rawTitle || undefined };
    } }],
    toDOM(node) {
      const { href, title } = node.attrs;
      return ['a', {
        href,
        title: title || undefined,
        target: '_blank',
        rel: 'noopener noreferrer'
      }, 0];
    },
  }),
});

const tokenizer = defaultMarkdownParser.tokenizer.enable(['table','strikethrough']).disable('code');
const validateOriginalLink = tokenizer.validateLink.bind(tokenizer);
tokenizer.validateLink = href => /^file:\/\/\/[^\r\n]*\.(?:md|markdown)(?:[?#]|$)/i.test(href) || validateOriginalLink(href);
const strongClosingPunctuation = new RegExp('[\\p{Pe}\\p{Pf}\x27"`:;.!?%…]', 'u');
const strongFollowingLetter = new RegExp('[\\p{L}\\p{N}]', 'u');
// Korean particles may immediately follow punctuation at the end of bold text.
tokenizer.inline.ruler.before('emphasis', 'onrivi_strong_particle', (state: any, silent: boolean) => {
  const start = state.pos;
  if (silent || state.src.slice(start, start + 2) !== '**' || state.src[start + 2] === '*'
    || !strongClosingPunctuation.test(state.src[start - 1] || '') || !strongFollowingLetter.test(state.src[start + 2] || '')
    || !state.delimiters.some((delimiter: any) => delimiter.marker === 42 && delimiter.open)) return false;
  for (let i = 0; i < 2; i++) {
    state.push('text', '', 0).content = '*';
    state.delimiters.push({ marker: 42, length: 2, token: state.tokens.length - 1, end: -1, open: false, close: true });
  }
  state.pos += 2;
  return true;
});
const visualTokenizer = Object.create(tokenizer) as typeof tokenizer;
visualTokenizer.parse = (source,environment) => {
  const result = [];
  let tailMarker='ONRIVITAILWHITESPACEPLACEHOLDER';
  while(source.includes(tailMarker))tailMarker+='X';
  // A parser normally drops whitespace/breaks at EOF. Keep them as inline
  // content while parsing, then remove only the temporary marker.
  const rawTrailingNewlines = environment?.preserveTrailingNewlines ? (source.match(/\n+$/)?.[0].length || 0) : 0;
  // 표준 텍스트 파일의 단일 EOF 개행(\n 1개)은 일반 문단 끝이므로 hard_break 주입 대상에서 제외하고, 명시적 공백 개행(2칸 이상 공백/역슬래시) 또는 2개 이상의 연속 개행(\n\n 이상)일 때만 의도된 개행으로 보존
  const hasIntentionalBreak = /(?:[ \t]{2,}|\\)\r?\n+$/.test(source) || rawTrailingNewlines > 1;
  const trailingNewlines = environment?.preserveTrailingNewlines && hasIntentionalBreak ? rawTrailingNewlines : 0;
  const parseSource = rawTrailingNewlines ? source.slice(0, -rawTrailingNewlines) : source;
  const prepared=parseSource.replace(/(\\\r?\n)(\s*)$/, '$1'+tailMarker+'$2').replace(/([^\n]*\S[ \t]+)(\r?\n*)$/, '$1'+tailMarker+'$2');
  let pendingParaIndent: number | null = null;
  for(const token of tokenizer.parse(prepared,environment)) {
    if (token.type === 'html_block') {
      const paraMatch = token.content.trim().match(/^<!--\s*onrivi:para-indent=(\d+(?:\.\d+)?)\s*-->$/);
      if (paraMatch) {
        pendingParaIndent = Math.max(0, Math.min(4096, Number(paraMatch[1])));
        continue;
      }
    }
    if (token.type === 'paragraph_open' && pendingParaIndent !== null) {
      token.attrSet('data-onrivi-para-indent', String(pendingParaIndent));
      pendingParaIndent = null;
    } else if (token.type !== 'paragraph_open' && token.type !== 'inline' && token.type !== 'paragraph_close') {
      pendingParaIndent = null;
    }
    if(token.type==='inline' && token.children)for(const child of token.children)if(child.type==='text')child.content=child.content.replaceAll(tailMarker,'');
    const constructor = token.constructor as any;
    if(token.type==='th_close'||token.type==='td_close')result.push(new constructor('paragraph_close','p',-1));
    if (token.type === 'inline' && token.children) {
      token.children = token.children.flatMap(child => {
        if (child.type === 'html_inline' && /^<input\b[^>]*\/?>/i.test(child.content)) {
          const cbTok = new constructor('checkbox_inline', '', 0);
          cbTok.content = child.content;
          return [cbTok];
        }
        if (child.type !== 'text' || !/(<br\s*\/?\s*>|<\/?u[^>]*>|\$(?!\$)[^\n$]+(?<!\$)\$|\[\^[^\]]+\]|<input\b[^>]*\/?>)/i.test(child.content)) return [child];
        const parts = child.content.split(/(<br\s*\/?\s*>|<\/?u[^>]*>|\$(?!\$)[^\n$]+(?<!\$)\$|\[\^[^\]]+\]|<input\b[^>]*\/?>)/i);
        const tokens = [];
        for (const part of parts) {
          if (!part) continue;
          if (/^<br/i.test(part)) tokens.push(new constructor('hardbreak', '', 0));
          else if (/^<u\b/i.test(part)) tokens.push(new constructor('u_open', 'u', 1));
          else if (/^<\/u>/i.test(part)) tokens.push(new constructor('u_close', 'u', -1));
          else if (/^\$(?!\$)[^\n$]+(?<!\$)\$/.test(part)) {
            const mathTok = new constructor('math_inline', '', 0);
            mathTok.content = part.slice(1, -1);
            tokens.push(mathTok);
          } else if (/^\[\^([^\]]+)\]$/.test(part)) {
            const match = part.match(/^\[\^([^\]]+)\]$/);
            const fnTok = new constructor('footnote_ref', '', 0);
            fnTok.content = match ? match[1] : '';
            tokens.push(fnTok);
          } else if (/^<input\b/i.test(part)) {
            const cbTok = new constructor('checkbox_inline', '', 0);
            cbTok.content = part;
            tokens.push(cbTok);
          } else {
            const next = new constructor('text', '', 0);
            next.content = part;
            tokens.push(next);
          }
        }
        return tokens;
      });
    }
    result.push(token);
    if(token.type==='th_open'||token.type==='td_open')result.push(new constructor('paragraph_open','p',1));
  }
  if(trailingNewlines){
    const inline=[...result].reverse().find(token=>token.type==='inline' && token.level===1);
    const index=inline?result.indexOf(inline):-1;
    if(inline?.children && result[index-1]?.type==='paragraph_open')for(let i=0;i<trailingNewlines;i++)inline.children.push(new (inline.constructor as any)('hardbreak','br',0));
  }
  return result;
};
const visualParser = new MarkdownParser(visualSchema,visualTokenizer,{
  ...defaultMarkdownParser.tokens,
  image:{node:'image',getAttrs:(tok: any)=>({src:tok.attrGet('src'),title:tok.attrGet('title')||null,alt:tok.children?tok.children.map((c: any)=>c.content).join(''):(tok.content||null)})},
  softbreak:{node:'hard_break'},s:{mark:'strike'},u:{mark:'underline'},
  paragraph:{block:'paragraph',getAttrs:(tok: any)=>{const v=tok.attrGet('data-onrivi-para-indent');return v===null?{}:{indentPx:Math.max(0,Math.min(4096,Number(v)||0))};}},
  math_inline:{node:'visual_inline_math',getAttrs:(token: any)=>({latex: token.content})},
  footnote_ref:{node:'visual_footnote_ref',getAttrs:(token: any)=>({label: token.content})},
  checkbox_inline:{node:'visual_checkbox',getAttrs:(token: any)=>{
    const raw = token.content || '';
    const id = raw.match(/data-import-checkbox=["']([^"']+)["']/i)?.[1] || raw.match(/id=["']([^"']+)["']/i)?.[1] || '';
    const label = raw.match(/aria-label=["']([^"']+)["']/i)?.[1] || '';
    const checked = /\bchecked\b/i.test(raw);
    return { id, label, checked };
  }},
  table:{block:'table'},tr:{block:'table_row'},
  th:{block:'table_header',getAttrs:token=>({align:token.attrGet('style')?.match(/text-align:\s*(\w+)/)?.[1] || 'left'})},
  td:{block:'table_cell',getAttrs:token=>({align:token.attrGet('style')?.match(/text-align:\s*(\w+)/)?.[1] || 'left'})},
  thead:{ignore:true},tbody:{ignore:true},
});
export const visualSerializer = new MarkdownSerializer({
  ...defaultMarkdownSerializer.nodes,
  page_break(state){state.write('<!-- onrivi:page-break -->');state.closeBlock(visualSchema.nodes.page_break.create());},
  text(state,node,parent,index) {
    if(node.marks.some(mark=>mark.type.name==='code')){defaultMarkdownSerializer.nodes.text(state,node,parent,index);return;}
    const value=node.text||'';let offset=0;
    for(const match of Array.from(value.matchAll(new RegExp('\\[@([\\p{L}\\p{N}_:\\-.+]+)\\]','gu')))){
      state.text(value.slice(offset,match.index), false);state.write(match[0]);offset=match.index!+match[0].length;
    }
    state.text(value.slice(offset), false);
  },
  hard_break(state) { state.write('\n'); },
  paragraph(state, node, parent, index) {
    if (node.attrs.indentPx && Number(node.attrs.indentPx) > 0 && parent?.type !== visualSchema.nodes.list_item) {
      state.write(`<!-- onrivi:para-indent=${node.attrs.indentPx} -->\n`);
    }
    defaultMarkdownSerializer.nodes.paragraph(state, node, parent, index);
  },
  bullet_list(state,node) {
    if(node.attrs.indentPx && Number(node.attrs.indentPx) > 0 && !(state as any).delim)state.write(`<!-- onrivi:list-indent=${node.attrs.indentPx} -->\n`);
    state.renderList(node.type.create({...node.attrs,tight:true},node.content),'  ',()=>'- ');
  },
  ordered_list(state,node) {
    if(node.attrs.indentPx && Number(node.attrs.indentPx) > 0 && !(state as any).delim)state.write(`<!-- onrivi:list-indent=${node.attrs.indentPx} -->\n`);
    const start=node.attrs.order || 1;const width=String(start+node.childCount-1).length;
    state.renderList(node.type.create({...node.attrs,tight:true},node.content),' '.repeat(width+2),index=>String(start+index).padStart(width,' ')+'. ');
  },
  list_item(state,node) { if(node.attrs.checked!==null)state.write(node.attrs.checked?'[x] ':'[ ] ');state.renderContent(node); },
  blockquote(state,node) {
    if(node.attrs.indentPx!==null)state.write(`<!-- onrivi:quote-indent=${node.attrs.indentPx} -->\n`);
    state.wrapBlock('> ',null,node,()=>{
      if(node.attrs.alertType){state.write(`[!${node.attrs.alertType}]`);state.ensureNewLine();}
      state.renderContent(node);
    });
  },
  table(state,node) {
    const rawWidths = node.attrs.widths;
    if (Array.isArray(rawWidths) && rawWidths.length === node.firstChild?.childCount) {
      const widths = rawWidths.map((w: number) => Math.round(Number(w) * 10) / 10);
      if (widths.every((value: number) => Number.isFinite(value) && value > 0)
        && Math.abs(widths.reduce((sum: number, value: number) => sum + value, 0) - 100) < 0.1) {
        state.write('<!-- onrivi:table-widths=' + widths.join(',') + ' -->\n');
      }
    }
    const rows: string[][] = [];
    node.forEach(row=>{
      const cells: string[]=[];
      row.forEach(cell=>{
        const cellSerializer = new MarkdownSerializer({...visualSerializer.nodes, hard_break(state) { state.write('<br>'); }}, visualSerializer.marks);
        const text = cellSerializer.serialize(visualSchema.nodes.doc.create(null,cell.content)).trim();
        cells.push(text.replace(/(?<!\\)\|/g,'\\|').replace(/\n/g,' '));
      }); rows.push(cells);
    });
    const header = node.firstChild!;
    const dividers:string[]=[];header.forEach(cell=>dividers.push(cell.attrs.align==='right'?'---:':cell.attrs.align==='center'?':---:':':---'));
    state.write('| '+rows[0].join(' | ')+' |\n');
    state.write('| '+dividers.join(' | ')+' |\n');
    rows.slice(1).forEach(row=>state.write('| '+row.join(' | ')+' |\n'));
    state.closeBlock(node);
  },
  source_block(state,node){state.write(node.attrs.source);state.closeBlock(node);},
  visual_image(state,node){state.write(node.attrs.source);state.closeBlock(node);},
  visual_media(state,node){state.write(node.attrs.source);state.closeBlock(node);},
  visual_math(state,node){state.write(`\n$$\n${(node.attrs.latex || '').trim()}\n$$\n\n`);state.closeBlock(node);},
  visual_inline_math(state,node){state.write(`$${(node.attrs.latex || '').trim()}$`);},
  visual_footnote_ref(state,node){state.write(`[^${node.attrs.label}]`);},
  visual_footnote_def(state,node){state.write(`[^${node.attrs.label}]: ${node.attrs.content}\n`);state.closeBlock(node);},
  visual_checkbox(state,node){
    const idAttr = node.attrs.id ? ` data-import-checkbox="${node.attrs.id}"` : '';
    const labelAttr = node.attrs.label ? ` aria-label="${node.attrs.label}"` : '';
    const checkedAttr = node.attrs.checked ? ' checked' : '';
    state.write(`<input type="checkbox"${idAttr}${labelAttr}${checkedAttr} />`);
  },
},{...defaultMarkdownSerializer.marks,
  link: {
    ...defaultMarkdownSerializer.marks.link,
    close(state, mark, parent, index) {
      const href = String(mark.attrs.href || '');
      let rawTitle = String(mark.attrs.title || '');
      if (rawTitle && (rawTitle.includes('클릭하여') || rawTitle.includes(href) || (href && rawTitle.includes(decodeURI(href))))) {
        rawTitle = '';
      }
      if (/^(?:https?:|mailto:|tel:)/i.test(href) || !/\.(?:md|markdown)(?:[?#]|$)/i.test(href)) {
        const cleanMark = mark.type.create({ ...mark.attrs, title: rawTitle || undefined });
        const close = defaultMarkdownSerializer.marks.link.close;
        return typeof close === 'function' ? close(state, cleanMark, parent, index) : close;
      }
      let readable = href;
      try { readable = decodeURI(href); } catch {}
      readable = readable.replace(/</g,'%3C').replace(/>/g,'%3E').replace(/\r/g,'%0D').replace(/\n/g,'%0A');
      const title = rawTitle ? ` "${rawTitle.replace(/\\/g,'\\\\').replace(/"/g,'\\"')}"` : '';
      return `](<${readable}>${title})`;
    },
  },
  strike:{open:'~~',close:'~~',mixable:true,expelEnclosingWhitespace:true},underline:{open:'<u>',close:'</u>',mixable:true,expelEnclosingWhitespace:true}});

function normalizeQuotes(node: DocumentNode): DocumentNode {
  if(node.isLeaf)return node;
  const children:DocumentNode[]=[];node.forEach(child=>children.push(normalizeQuotes(child)));
  // Markdown parsers can omit the empty leading paragraph of an item whose
  // only content is a nested list. Keep a real caret/Enter target for it.
  // 🛡️ 문단 없는 list_item에 빈 문단을 강제 주입하면 이중 볼트(• •)가 발생하므로 하위 리스트를 정규화하도록 위임
  if(node.type.name==='list_item' && children[0] && ['bullet_list','ordered_list'].includes(children[0].type.name)){
    // 빈 문단을 unshift하지 않음
  }
  let attrs=node.attrs;
  if(node.type.name==='blockquote' && children[0]?.type.name==='paragraph') {
    const match=children[0].textContent.match(/^\[!([^\]\r\n]+)\][ \t]*(?:\n[ \t]*)?/);
    if(match){attrs={...attrs,alertType:match[1]};children[0]=children[0].copy(children[0].content.cut(match[0].length));if(children[0].firstChild?.type===visualSchema.nodes.hard_break)children[0]=children[0].copy(children[0].content.cut(1));if(!children[0].content.size && children.length>1)children.shift();}
  }
  if(node.type.name==='list_item' && children[0]?.type.name==='paragraph') {
    const match=children[0].textContent.match(/^\[([ xX])\](?:[ \t]+|$)/);
    if(match){attrs={...attrs,checked:match[1].toLowerCase()==='x'};children[0]=children[0].copy(children[0].content.cut(match[0].length));}
  }
  return node.type.create(attrs,children,node.marks);
}
function cleanCorruptWatermarkMetadata(source: string): string {
  const patterns = [
    /^(?:\uFEFF)?[A-Za-z0-9+/=]{10,}[\s\S]*?(?:"opacity":\s*-?\d+|"rotation":\s*-?\d+|"position":\s*"[^"]+"|"excludeFirst":\s*(?:true|false))[\s\S]*?\}\s*\r?\n---\s*(\r?\n|$)/,
    /^(?:\uFEFF)?onrivi_print:\s*\{[\s\S]*?\}\s*\r?\n---\s*(\r?\n|$)/,
    /^(?:\uFEFF)?---[^\S\r\n]*\r?\n[A-Za-z0-9+/=]{10,}[\s\S]*?(?:"opacity":\s*-?\d+|"rotation":\s*-?\d+|"position":\s*"[^"]+"|"excludeFirst":\s*(?:true|false))[\s\S]*?\}\s*\r?\n---\s*(\r?\n|$)/
  ];
  for (const pattern of patterns) {
    if (pattern.test(source)) {
      source = source.replace(pattern, '');
    }
  }
  return source;
}

export function createVisualDocumentCodec(markdown: string) {
  markdown = cleanCorruptWatermarkMetadata(markdown);
  markdown = bulletNumbersAsText(normalizeVisualMarkdownSpacing(markdown));
  const originals = new WeakMap<DocumentNode, string>();
  const rawSuffixes: string[] = [];
  const meta = markdown.match(/^(?:\uFEFF)?---[^\S\r\n]*\r?\n[\s\S]*?\r?\n---[^\S\r\n]*(?:\r?\n|$)/);
  let prefix = meta?.[0] || '';
  let body = markdown.slice(prefix.length);
  const leadingBlank = body.match(/^(?:[^\S\r\n]*\r?\n)+/)?.[0] || '';
  prefix += leadingBlank;
  body = body.slice(leadingBlank.length);
  const lines = body.match(/[^\n]*\n|[^\n]+$/g) || [];
  const offsets = [0];
  lines.forEach(line => offsets.push(offsets[offsets.length - 1] + line.length));
  const nodes: DocumentNode[] = [];
  const tokenizer = defaultMarkdownParser.tokenizer;
  const referenceEnvironment: { references?: Record<string, unknown> } = {};
  const tokens = tokenizer.parse(body, referenceEnvironment);
  // [^1]: ... 형태의 각주 정의가 CommonMark 참조 링크([label]: url)로 오인식되어 본문 [^1]·[텍스트][^2]가 링크로 변환되는 현상 차단
  const references = Object.fromEntries(
    Object.entries(referenceEnvironment.references || {}).filter(([key]) => !key.startsWith('^'))
  );
  const starts = Array.from(new Set(tokens.filter(token => token.level === 0 && token.map).map(token => token.map![0])));
  lines.forEach((line, index) => {
    const footnote = /^\s*\[\^[^\]]+\]:/.test(line);
    const definition = /^\s*\[[^\]]+\]:/.test(line)
      && !tokens.some(token => token.map && token.map[0] <= index && index < token.map[1]);
    if ((footnote || definition) && !starts.includes(index)) starts.push(index);
    // 🛡️ HTML 표 태그(<table... 및 </table>) 경계 분할: 일반 문단과 뭉치지 않고 독립 블록으로 분리
    if (/^\s*<table\b/i.test(line) && !starts.includes(index)) starts.push(index);
    if (/<\/table>\s*$/i.test(line) && index + 1 < lines.length && lines[index + 1].trim() && !starts.includes(index + 1)) starts.push(index + 1);
    // 🛡️ 빈 문단(<p></p>) 경계 분할: 연속된 빈 행이 뭉치지 않고 각각 독립 빈 문단 노드로 100% 복원
    if (/^\s*<p\b[^>]*>\s*<\/p>/i.test(line) && !starts.includes(index)) starts.push(index);
    // 🛡️ 페이지 나누기 마커(\pagebreak, \newpage, <!-- pagebreak -->, hr.page-break) 경계 명시 분할
    if (/^\s*(?:<!--\s*(?:onrivi:page-break|pagebreak|\[page-break\])\s*-->|<hr\s+class=["']page-break["']\s*\/?>|\\pagebreak|\\newpage)\s*$/i.test(line)) {
      if (!starts.includes(index)) starts.push(index);
      if (index + 1 < lines.length && lines[index + 1].trim() && !starts.includes(index + 1)) starts.push(index + 1);
    }
    // 🛡️ onrivi 전용 주석 마커(list-indent, list-boundary, para-indent, quote-indent, table-widths) 경계 명시 분할
    if (/^\s*<!--\s*onrivi:(?:list-indent|list-boundary|para-indent|quote-indent|table-widths)\b/i.test(line)) {
      if (!starts.includes(index)) starts.push(index);
      if (index + 1 < lines.length && lines[index + 1].trim() && !starts.includes(index + 1)) starts.push(index + 1);
    }
  });
  let inMathBlock = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!inMathBlock && /^\s*\$\$/.test(line)) {
      if (!starts.includes(i)) starts.push(i);
      if (/^\s*\$\$[\s\S]*?\$\$\s*$/.test(line.trim())) {
        if (i + 1 < lines.length && !starts.includes(i + 1)) starts.push(i + 1);
      } else {
        inMathBlock = true;
      }
    } else if (inMathBlock && /\$\$\s*$/.test(line.trim())) {
      inMathBlock = false;
      if (i + 1 < lines.length && !starts.includes(i + 1)) starts.push(i + 1);
    }
  }

  // ✍️ [서명/발신인 블록 경계 분할]: <div align="left|right|center">부터 </div>까지를 단일 블록으로 묶어 분리
  // markdown-it tokenizer가 내부 빈 행으로 인해 임의로 쪼갠 starts 인덱스들을 서명 블록 내부에서 완전 제거
  const signatureRanges: [number, number][] = [];
  let sigStart = -1;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (sigStart === -1 && /^\s*<div\s+align=["'](left|right|center)["']/i.test(line)) {
      sigStart = i;
    } else if (sigStart !== -1 && /<\/div>\s*$/i.test(line.trim())) {
      signatureRanges.push([sigStart, i]);
      sigStart = -1;
    }
  }

  signatureRanges.forEach(([start, end]) => {
    // start 초과 end 이하의 모든 인덱스를 starts에서 제거하여 내부 문단 분할 방지
    for (let k = starts.length - 1; k >= 0; k--) {
      if (starts[k] > start && starts[k] <= end) {
        starts.splice(k, 1);
      }
    }
    if (!starts.includes(start)) starts.push(start);
    if (end + 1 < lines.length && !starts.includes(end + 1)) starts.push(end + 1);
  });

  starts.sort((a, b) => a - b);
  // Scene delimiters must stay together until the scene editor is implemented.
  const syntaxLines = [...lines];
  tokens.filter(token => token.type === 'fence' || token.type === 'code_block').forEach(token => {
    if (token.map) for (let line = token.map[0]; line < token.map[1]; line++) syntaxLines[line] = '\n';
  });
  const ranges = /(^|\n)\s*:::/.test(syntaxLines.join('')) ? [0] : starts;
  if (ranges.length && ranges[0] > 0) ranges.unshift(0);
  let quoteIndent: {value:number;raw:string}|null=null;
  let listIndent: {value:number;raw:string}|null=null;
  let paraIndent: {value:number;raw:string}|null=null;
  let tableWidths: {value:number[];raw:string}|null=null;
  for (let i = 0; i < ranges.length; i++) {
    let raw = body.slice(offsets[ranges[i]], i + 1 < ranges.length ? offsets[ranges[i + 1]] : body.length);
    const paraIndentMarker = raw.trim().match(/^<!--\s*onrivi:para-indent=(\d+(?:\.\d+)?)\s*-->$/);
    if (paraIndentMarker && i + 1 < ranges.length) {
      paraIndent = { value: Math.max(0, Math.min(4096, Number(paraIndentMarker[1]))), raw };
      continue;
    }
    const indentMarker=raw.trim().match(/^<!--\s*onrivi:quote-indent=(\d+(?:\.\d+)?)\s*-->$/);
    if(indentMarker && i+1<ranges.length && /^\s*>/.test(lines[ranges[i+1]])){
      quoteIndent={value:Math.max(0,Math.min(4096,Number(indentMarker[1]))),raw};continue;
    }
    const listIndentMarker=raw.trim().match(/^<!--\s*onrivi:list-indent=(\d+(?:\.\d+)?)\s*-->$/);
    if(listIndentMarker && i+1<ranges.length && /^\s*(?:[-*+]|\d+\.)\s/.test(lines[ranges[i+1]])){
      listIndent={value:Math.max(0,Math.min(4096,Number(listIndentMarker[1]))),raw};continue;
    }
    if (/^<!--\s*onrivi:list-boundary\s*-->$/.test(raw.trim())) {
      continue;
    }
    const tableMarker = raw.trim().match(/^<!--\s*onrivi:table-widths=([\d.,]+)\s*-->$/);
    if (tableMarker && i + 1 < ranges.length && /^\s*\|/.test(lines[ranges[i + 1]])) {
      tableWidths = { value: tableMarker[1].split(',').map(Number), raw };
      continue;
    }
    const inlineMarker = raw.match(/^(\s*<!--\s*onrivi:table-widths=([\d.,]+)\s*-->\s*\n)(?=\s*\|)/);
    if (inlineMarker) {
      tableWidths = { value: inlineMarker[2].split(',').map(Number), raw: inlineMarker[1] };
      raw = raw.slice(inlineMarker[1].length);
    }
    let node: DocumentNode;
    const footnoteDefMatch = raw.trim().match(/^\[\^([^\]]+)\]:[ \t]*([\s\S]*)$/);
    const mathMatch = raw.trim().match(/^\$\$([\s\S]*?)\$\$$/);
    const codeMathMatch = raw.trim().match(/^```(?:math|latex)\s*([\s\S]*?)```$/i);
    const isHtmlTable = /^\s*(?:<!--[\s\S]*?-->\s*)*<table\b[\s\S]*<\/table>\s*$/i.test(raw.trim());
    const isSignature = /^\s*<div\s+align=["'](left|right|center)["'][^>]*>[\s\S]*?<\/div>\s*$/i.test(raw.trim());
    if (/^(?:<!--\s*(?:onrivi:page-break|pagebreak|\[page-break\])\s*-->|<hr\s+class=["']page-break["']\s*\/?>|\\pagebreak|\\newpage)$/i.test(raw.trim())) {
      node = visualSchema.nodes.page_break.create();
    } else if (/^<p\b[^>]*>\s*<\/p>$/i.test(raw.trim())) {
      node = visualSchema.nodes.paragraph.create();
    } else if (footnoteDefMatch) {
      node = visualSchema.nodes.visual_footnote_def.create({
        label: footnoteDefMatch[1].trim(),
        content: footnoteDefMatch[2].trim()
      });
    } else if (mathMatch || codeMathMatch) {
      const latexContent = (mathMatch ? mathMatch[1] : codeMathMatch![1]).trim();
      node = visualSchema.nodes.visual_math.create({ latex: latexContent });
    } else if (isHtmlTable || isSignature) {
      node = visualSchema.nodes.source_block.create({ source: raw.trim() });
    } else {
      const safeRaw = raw
        .replace(/<br\s*\/?\s*>/gi, '')
        .replace(/<\/?u[^>]*>/gi, '')
        .replace(/<input\b[^>]*\/?>/gi, '')
        .replace(/<[a-zA-Z][a-zA-Z0-9+.-]*:[^<>\s]+>/g, '')
        .replace(/<[^<>\s]+@[^<>\s]+>/g, '');
      // 코드블록(```...```) 및 인라인 코드(`...`), 작은따옴표('...'), 큰따옴표("...") 내부 텍스트 및 <태그> 설명 표기를 마스킹하여,
      // 예시 이미지 문법(![...])이나 설명용 HTML 태그(<figcaption> 등)로 인해 리스트 전체가 source_block으로 오탐되는 결함 원천 방어
      const textWithoutCode = safeRaw
        .replace(/```[\s\S]*?```/g, '')
        .replace(/`[^`\n]+`/g, '')
        .replace(/'[^'\n]+'/g, '')
        .replace(/"[^"\n]+"/g, '')
        .replace(/<[^>\n]+>/g, '');
      const rawReferenceEnvironment: { references?: Record<string, unknown> } = {};
      const rawTokens=tokenizer.parse(textWithoutCode, rawReferenceEnvironment);
      // Inspect actual syntax rather than URL destinations/code contents. A
      // query value containing "==" is not a highlight extension, and an
      // autolink is not an unsupported HTML element.
      const unsupportedInline=rawTokens.some(token=>token.children?.some(inline=>
        inline.type==='html_inline' || (inline.type==='text' && /==/.test(inline.content))));
      const unsupportedSyntax = /(^|\n)\s*(:::|\|)/m.test(textWithoutCode)
        || /<\/?(?![a-zA-Z][a-zA-Z0-9+.-]*:)[a-zA-Z][a-zA-Z0-9-]*(?=[\s/>])[^>]*>/m.test(textWithoutCode)
        || Object.keys(rawReferenceEnvironment.references || {}).some(key => !key.startsWith('^'))
        || unsupportedInline
        || /^\s*```\s*mermaid/m.test(safeRaw);
      const unsupported = unsupportedSyntax || /!\[[^\]]*\]\([^)]+\)/.test(textWithoutCode);
      try {
        // Reference-style URLs are ordinary editable links too. Supply the
        // document's definitions while parsing this individual list/paragraph.
        const parsed = normalizeQuotes(visualParser.parse(raw,{references:{...references},preserveTrailingNewlines:i===ranges.length-1}));
        const plainCode = parsed.childCount === 1 && parsed.firstChild?.type.name === 'code_block'
          && !/^mermaid(?:\s|$)/i.test(parsed.firstChild.attrs.params || '');
        const nativeTable = parsed.childCount === 1 && parsed.firstChild?.type.name === 'table' && !/(^|\n)\s*(:::|```)/m.test(raw);
        const plainList = parsed.childCount === 1 && ['ordered_list','bullet_list'].includes(parsed.firstChild!.type.name)
          && !/(^|\n)\s*(:::|```\s*mermaid)/m.test(raw);
        const media = mediaDetails(raw);
        const isImageParagraph = (child: DocumentNode): boolean => {
          if (child.type.name !== 'paragraph' || child.firstChild?.type.name !== 'image') return false;
          let onlyImage = true;
          child.forEach((inline, _offset, index) => {
            if (index > 0 && inline.type.name !== 'hard_break' && !(inline.isText && !inline.text?.trim())) onlyImage = false;
          });
          return onlyImage;
        };
        const standaloneImage = parsed.childCount === 1 && isImageParagraph(parsed.firstChild!);
        let hasImage = false, mixedImageParagraph = false;
        parsed.descendants(child => {
          if (child.type.name === 'image') hasImage = true;
          let containsImage = false; child.forEach(inline => { if (inline.type.name === 'image') containsImage = true; });
          if (child.isTextblock && containsImage
            && !isImageParagraph(child)) mixedImageParagraph = true;
        });
        const imageList = !unsupportedSyntax && hasImage && !mixedImageParagraph && parsed.childCount === 1
          && ['ordered_list','bullet_list'].includes(parsed.firstChild!.type.name);
        const separateImages = (child: DocumentNode): DocumentNode => {
          if (isImageParagraph(child)) {
            const imageSource = visualSerializer.serialize(visualSchema.nodes.doc.create(null, [child]));
            return visualSchema.nodes.visual_image.create({source:imageSource});
          }
          const children: DocumentNode[] = []; child.forEach(item => children.push(separateImages(item)));
          return child.isLeaf ? child : child.copy(Fragment.fromArray(children));
        };
        node = imageList ? separateImages(parsed.firstChild!) : media ? visualSchema.nodes.visual_media.create({source:raw,kind:media.kind}) : standaloneImage ? visualSchema.nodes.visual_image.create({ source: raw }) : (plainCode || nativeTable || plainList || (!unsupported)) && parsed.childCount === 1
          ? visualSchema.nodeFromJSON(parsed.firstChild!.toJSON())
          : visualSchema.nodes.source_block.create({ source: raw });
      } catch {
        node = visualSchema.nodes.source_block.create({ source: raw });
      }
    }
    if(quoteIndent){
      raw=quoteIndent.raw+raw;
      if(node.type===visualSchema.nodes.blockquote)node=node.type.create({...node.attrs,indentPx:quoteIndent.value},node.content,node.marks);
      else node=visualSchema.nodes.source_block.create({source:raw});
      quoteIndent=null;
    }
    if(listIndent){
      raw=listIndent.raw+raw;
      if(node.type===visualSchema.nodes.bullet_list || node.type===visualSchema.nodes.ordered_list){
        node=node.type.create({...node.attrs,indentPx:listIndent.value},node.content,node.marks);
      } else {
        node=visualSchema.nodes.source_block.create({source:raw});
      }
      listIndent=null;
    }
    if (paraIndent) {
      raw = paraIndent.raw + raw;
      if (node.type === visualSchema.nodes.paragraph) {
        node = node.type.create({ ...node.attrs, indentPx: paraIndent.value }, node.content, node.marks);
      } else {
        node = visualSchema.nodes.source_block.create({ source: raw });
      }
      paraIndent = null;
    }
    if (tableWidths) {
      const original = tableWidths.raw + raw;
      const rawValues = tableWidths.value;
      const values = Array.isArray(rawValues) ? rawValues.map(v => Math.round(Number(v) * 10) / 10) : [];
      if (node.type === visualSchema.nodes.table && values.length === node.firstChild?.childCount
        && values.every(value => Number.isFinite(value) && value > 0)
        && Math.abs(values.reduce((sum, value) => sum + value, 0) - 100) < 0.1) {
        node = node.type.create({ ...node.attrs, widths: values }, node.content, node.marks);
      } else {
        node = visualSchema.nodes.source_block.create({ source: original });
      }
      raw = original;
      tableWidths = null;
    }
    originals.set(node, raw);
    rawSuffixes.push(raw.match(/\n+$/)?.[0] || '\n');
    nodes.push(node);
  }
  // Whitespace-only documents also preserve their exact bytes until edited.
  if (!nodes.length) {
    const empty = body.trim() ? visualSchema.nodes.source_block.create({ source: body }) : visualSchema.nodes.paragraph.create();
    originals.set(empty, body);
    rawSuffixes.push(body.match(/\n+$/)?.[0] || '\n');
    nodes.push(empty);
  }
  // Keep exactly one editable line after the final content block. Markdown-it
  // represents trailing blank lines as hard breaks inside the final paragraph;
  // those breaks expand the empty line until the user starts typing.
  const finalNode = nodes[nodes.length - 1];
  if (finalNode?.type === visualSchema.nodes.paragraph && finalNode.content.size > 0) {
    const trailingNewlines = body.match(/\n+$/)?.[0].length || 0;
    if (trailingNewlines > 1) {
      let hardBreaks = 0;
      for (let index = finalNode.childCount - 1; index >= 0 && hardBreaks < trailingNewlines; index--) {
        if (finalNode.child(index).type !== visualSchema.nodes.hard_break) break;
        hardBreaks++;
      }
      if (hardBreaks) {
        nodes[nodes.length - 1] = finalNode.copy(finalNode.content.cut(0, finalNode.content.size - hardBreaks));
      }
    }
  }
  if (nodes[nodes.length - 1]?.type !== visualSchema.nodes.paragraph || nodes[nodes.length - 1].content.size > 0) {
    nodes.push(visualSchema.nodes.paragraph.create());
  }
  return {
    doc: visualSchema.nodes.doc.create({ frontmatter: prefix }, nodes),
    originalSource(node: DocumentNode) { return originals.get(node); },
    rawSuffix(index: number) { return rawSuffixes[index]; },
    adopt(other: { doc: DocumentNode; originalSource: (node: DocumentNode) => string | undefined; rawSuffix?: (index: number) => string | undefined }) {
      other.doc.forEach((node, _offset, idx) => {
        const source = other.originalSource(node);
        if (source !== undefined) originals.set(node, source);
        if (rawSuffixes[idx] === undefined && other.rawSuffix) {
          const suffix = other.rawSuffix(idx);
          if (suffix !== undefined) rawSuffixes[idx] = suffix;
        }
      });
    },
    serialize(doc: DocumentNode): string {
      let changed=false;doc.forEach(node=>{if(originals.get(node)===undefined)changed=true;});
      let result = doc.attrs.frontmatter || '';
      if(changed && result){result=result.replace(/\n{3,}$/,'\n\n');}
      let previousOriginal = true;
      let previousNode: DocumentNode | null = null;
      const isListType = (name?: string) => name === 'bullet_list' || name === 'ordered_list' || name === 'task_list';
      doc.forEach((node, _offset, index) => {
        const nextNode = index + 1 < doc.childCount ? doc.child(index + 1) : null;
        const isListAdjacent = isListType(previousNode?.type.name) || isListType(nextNode?.type.name);

        let original = originals.get(node);

        if(changed && node.type.name==='heading'){
          if(result && !result.endsWith('\n\n')) result += result.endsWith('\n') ? '\n' : '\n\n';
        }
        if (index && !(previousOriginal && original !== undefined) && result) {
          const prevSuffix = rawSuffixes[index - 1];
          // Positional suffixes belong to the old source blocks. After a list
          // is split into paragraphs, its old single newline must not merge
          // the first two newly created paragraphs on the next parse.
          const isPrevList = isListType(previousNode?.type.name);
          const isCurList = isListType(node.type.name);
          const sep = (previousNode?.type.name === 'paragraph' && node.type.name === 'paragraph')
            || previousNode?.type.name === 'blockquote' || node.type.name === 'blockquote'
            || previousNode?.type.name === 'page_break' || node.type.name === 'page_break'
            || isPrevList || isCurList
            || (node.type.name==='paragraph' && !node.content.size)
            || (previousNode?.type.name==='paragraph' && !previousNode.content.size)
            ? '\n\n' : prevSuffix !== undefined ? prevSuffix : (previousNode?.type.name === 'heading' ? '\n' : '\n\n');
          if (sep === '\n') {
            if (!result.endsWith('\n')) result += '\n';
          } else {
            if (!result.endsWith('\n\n')) result += result.endsWith('\n') ? '\n' : '\n\n';
          }
        }

        // 🛡️ [인접 리스트 자동 병합 방지]: 들여쓰기(indentPx)나 체크박스 서식이 다른 인접 리스트 사이에 경계 마커 삽입
        const isPrevList = isListType(previousNode?.type.name);
        const isCurList = isListType(node.type.name);
        if (isPrevList && isCurList) {
          const curIndent = Number(node.attrs.indentPx) || 0;
          const prevIndent = Number(previousNode?.attrs.indentPx) || 0;
          const prevIsTask = previousNode?.firstChild?.attrs?.checked !== null && previousNode?.firstChild?.attrs?.checked !== undefined;
          const curIsTask = node.firstChild?.attrs?.checked !== null && node.firstChild?.attrs?.checked !== undefined;
          if ((curIndent !== prevIndent && curIndent <= 0) || (prevIsTask !== curIsTask && curIndent <= 0)) {
            result += '<!-- onrivi:list-boundary -->\n\n';
          }
        }

        // Blank lines alone cannot encode an empty paragraph adjacent to a list:
        // Markdown merges lists on the next parse. A standard empty HTML paragraph preserves the editable exit position through save/reload.
        const isEmptyPara = node.type.name === 'paragraph' && node.content.size === 0;
        const isTrailingLastEmpty = index === doc.childCount - 1 && isEmptyPara;
        result += original ?? (isEmptyPara
          ? (isTrailingLastEmpty ? '' : '<p></p>')
          : ['source_block', 'visual_image', 'visual_media'].includes(node.type.name)
          ? node.attrs.source
          : node.type.name === 'visual_math'
          ? `\n$$\n${(node.attrs.latex || '').trim()}\n$$\n\n`
          : node.type.name === 'visual_footnote_def'
          ? `[^${node.attrs.label}]: ${node.attrs.content}\n`
          : visualSerializer.serialize(visualSchema.nodes.doc.create(null,node)));
        previousOriginal = original !== undefined;
        previousNode = node;
      });
      return normalizeVisualMarkdownSpacing(result);
    },
  };
}

/** Remove accidental long blank runs between blocks, never code/math/metadata. */
export function normalizeVisualMarkdownSpacing(source: string): string {
  // 🛡️ 이중 불릿(- - , * - 등) 패턴을 단일 불릿으로 자동 치유
  source = source.replace(/^([ \t]*[-*+])[ \t]+[-*+][ \t]+/gm, '$1 ');
  // 🛡️ 불필요하게 역슬래시로 이스케이프된 백틱(`), 대괄호([ ]), 목록 하이픈(\-) 자동 소거
  source = source.replace(/\\(`)/g, '$1').replace(/\\(\[|\])/g, '$1').replace(/(^|\s)\\([-*+])(\s)/gm, '$1$2$3');
  // 🛡️ 중첩 리스트 내부의 잘못된 onrivi:list-indent 주석 및 undefined/null/0 주석 자동 정제
  source = source.replace(/^[ \t]+<!--\s*onrivi:list-indent=(?:undefined|null|\d+(?:\.\d+)?)\s*-->[ \t]*\r?\n?/gm, '');
  source = source.replace(/^<!--\s*onrivi:list-indent=(?:undefined|null|0)\s*-->[ \t]*\r?\n?/gm, '');
  const lines = source.match(/[^\n]*\n|[^\n]+$/g) || [];
  const output: string[] = [];
  let blanks: string[] = [], fence = '', fenceLength = 0, math = false, pre = false;
  let metadata = false, wasIndented = false;
  lines.forEach((line, index) => {
    const text = line.replace(/\r?\n$/, '');
    if (index === 0 && /^\uFEFF?---[ \t]*$/.test(text)) metadata = true;
    const boundary = text.match(/^ {0,3}(`{3,}|~{3,})/);
    const indented = /^(?: {4}|\t)\S/.test(text);
    const protectedLine = metadata || !!fence || math || pre || indented || wasIndented;
    if (/^[ \t]*$/.test(text) && !protectedLine) { blanks.push(line); return; }
    if (blanks.length) { output.push(...(protectedLine || blanks.length < 3 ? blanks : [blanks[0]])); blanks = []; }
    output.push(line);
    if (metadata) { if (index > 0 && /^(?:---|\.\.\.)[ \t]*$/.test(text)) metadata = false; return; }
    if (boundary) {
      if (!fence) { fence = boundary[1][0]; fenceLength = boundary[1].length; }
      else if (boundary[1][0] === fence && boundary[1].length >= fenceLength && /^ {0,3}(?:`+|~+)[ \t]*$/.test(text)) fence = '';
    }
    if (!fence && /^\s*\$\$/.test(text)) { if (!/^\s*\$\$.*\$\$\s*$/.test(text)) math = !math; }
    if (!fence && /<(?:pre|script|style)\b/i.test(text)) pre = true;
    if (/<\/(?:pre|script|style)>/i.test(text)) pre = false;
    wasIndented = indented;
  });
  output.push(...blanks); // Preserve deliberate Enter presses at the document end.
  return output.join('');
}

export function visualImageDetails(source: string) {
  const parsed = visualParser.parse(source);
  const node = parsed.firstChild?.firstChild;
  if (node?.type.name !== 'image') return { path: '', alt: '', title: '' };
  const rawAlt = String(node.attrs.alt || '');
  const cleanAlt = /^[\\\[\]\s]+$/.test(rawAlt) ? '' : rawAlt;
  return { path: String(node.attrs.src || ''), alt: cleanAlt, title: String(node.attrs.title || '') };
}
