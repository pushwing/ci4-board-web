# ci4-board-web

CI4 Board 사용자 프론트엔드 (Next.js)

CI4 Board API 서버(`ci4-board`)의 프론트 API(`/api/v1/*`)를 소비하는 Next.js 기반 사용자 향 웹사이트입니다.  
SSR/ISR을 통해 SEO를 지원하며, CMS에서 관리되는 배너·팝업·메뉴·페이지를 동적으로 렌더링합니다.

> 작성자: 웅파 (blumine@gmail.com), 불의회상 (hoksi3k@gmail.com)

---

## 기술 스택

| 항목 | 버전 / 라이브러리 |
|------|------------------|
| 프레임워크 | Next.js 16 (App Router) |
| 언어 | TypeScript |
| 스타일 | Tailwind CSS v4 |
| HTTP | fetch (Next.js 내장, `next.revalidate`) |
| 날짜 처리 | Day.js |

---

## 시작하기

### 요구 사항

- Node.js 18+
- CI4 Board API 서버 실행 중 (`http://localhost:8080`)

### 환경 변수 설정

```bash
cp .env.local.example .env.local  # 없으면 직접 생성
```

```ini
# .env.local
API_URL=http://localhost:8080          # 서버사이드 fetch 대상 (CI4 API)
NEXT_PUBLIC_API_URL=http://localhost:3000  # 클라이언트사이드 fetch 대상 (자신의 Next.js 서버)
```

### 설치 및 실행

```bash
# 의존성 설치
npm install

# 개발 서버 실행 (포트 3000)
npm run dev

# 프로덕션 빌드
npm run build && npm start
```

`/api/*` 요청은 `next.config.ts`의 rewrite 규칙에 의해 CI4 서버로 프록시됩니다.

---

## 라우팅

| 경로 | 렌더링 | 설명 |
|------|--------|------|
| `/` | ISR (60초) | 메인 페이지 — 배너 + 게시판 목록 |
| `/pages/[slug]` | SSR | CMS 정적 페이지 (이용약관, 소개 등) |
| `/boards/[bbsId]` | SSR | 게시글 목록 — 검색·페이지네이션 |
| `/boards/[bbsId]/[idx]` | SSR | 게시글 상세 — 본문·댓글·파일·태그 |

---

## CMS 연동

### 배너 (`BannerZone`)

**Server Component** — ISR revalidate 60초

```tsx
import BannerZone from '@/components/cms/BannerZone'

// position 코드는 어드민(ci4-board-admin)에서 배너 등록 시 선택한 값과 일치해야 합니다.
<BannerZone position="main_top" />
<BannerZone position="main_bottom" />
```

- 어드민에서 등록한 배너 중 `is_used=1`이고 현재 시각이 `start_at`~`end_at` 범위 내인 배너만 표시됩니다.
- 기간 미설정(`null`) 배너는 항상 노출됩니다.
- 배너를 클릭하면 `link_url`로 이동 (없으면 클릭 없음).
- 이미지 URL은 origin을 제거한 상대 경로(`/uploads/...`)로 저장되며, `next.config.ts`의 rewrite 규칙으로 CI4 서버에서 서빙됩니다.

#### 현재 사용 중인 위치 코드

| position | 노출 위치 | 권장 사이즈 |
|----------|-----------|-----------|
| `main_top` | 메인 페이지 상단 | 1200 × 300px |
| `main_bottom` | 메인 페이지 하단 | 1200 × 300px |

새 위치가 필요하면 어드민 `BannersPage.tsx`의 `POSITION_SIZES`에 항목을 추가하고, 원하는 페이지에 `<BannerZone position="새코드" />`를 추가합니다.

---

### 팝업 (`PopupZone`)

**Client Component** — 루트 레이아웃(`layout.tsx`)에서 전역으로 렌더링

```
layout.tsx
  └── getPopups() → 서버에서 활성 팝업 조회
       └── <PopupZone popups={popups} />  ← 클라이언트에서 렌더링
```

- 모든 페이지 진입 시 활성 팝업을 화면 중앙 오버레이로 표시합니다.
- 복수의 팝업이 있으면 세로로 쌓아 표시합니다.

#### 닫기 동작

| 버튼 | 동작 | 저장소 |
|------|------|--------|
| ✕ (닫기) | 현재 세션 내에서만 숨김. **새로고침하면 다시 표시됨** | 메모리(state)만 |
| 오늘 닫기 | 오늘 자정까지 표시하지 않음 | `localStorage` (날짜 기반 만료) |

---

### 네비게이션 (`Navigation`)

**Server Component** — ISR revalidate 300초

- CMS 메뉴 API(`GET /api/v1/cms/menus`)에서 트리 구조 메뉴를 가져옵니다.
- 최상위 메뉴는 가로 nav에 표시, 하위 메뉴는 hover 시 드롭다운으로 표시됩니다.
- 어드민 메뉴 관리에서 변경하면 최대 5분 후 반영됩니다.

---

### CMS 페이지 (`/pages/[slug]`)

이용약관, 개인정보처리방침, 소개 등 정적 콘텐츠 페이지입니다.

```
어드민에서 slug = "terms", 상태 = "발행" 으로 페이지 생성
  → 프론트에서 /pages/terms 접속 시 해당 내용 표시
```

- 어드민에서 **상태: 발행(1)**으로 설정된 페이지만 조회됩니다. 임시저장 상태는 404.
- 페이지를 찾을 수 없으면 Next.js `notFound()`를 호출합니다.
- 메뉴관리에서 URL을 `/pages/slug명`으로 등록하면 네비게이션에 자동 연결됩니다.

### 사이트 차단

어드민 **사이트 설정**에서 "사이트 차단 활성화"를 켜면 모든 페이지 대신 점검 안내 화면을 표시합니다.

```
layout.tsx → getSiteConfig() → site_block_used === '1'
  → 네비게이션/콘텐츠 대신 점검 화면 렌더링
  → site_block_contents 메시지 표시 (미입력 시 기본 문구)
```

- 차단 중에는 모든 URL에서 동일한 점검 화면이 표시됩니다.
- 설정 캐시(revalidate 60초) 반영까지 최대 1분 지연될 수 있습니다.

---

## 렌더링 전략

| 경로 | 전략 | 근거 |
|------|------|------|
| `/` | ISR 60초 | 게시판 목록·배너가 자주 바뀌지 않음 |
| `/pages/[slug]` | SSR | CMS 페이지는 SEO 중요, 즉시 반영 필요 |
| `/boards/[bbsId]` | SSR | 검색·페이지 파라미터 처리 필요 |
| `/boards/[bbsId]/[idx]` | SSR | 게시글은 SEO·조회수 즉시 반영 필요 |
| Navigation | ISR 300초 | 메뉴는 거의 변경 없음 |
| BannerZone | ISR 60초 | 배너 기간 변경 최대 1분 지연 허용 |

---

## 디렉토리 구조

```
ci4-board-web/
├── src/
│   ├── app/
│   │   ├── layout.tsx            루트 레이아웃 (Navigation + Footer + PopupZone)
│   │   ├── page.tsx              메인 페이지 (배너 + 게시판 목록)
│   │   ├── pages/
│   │   │   └── [slug]/page.tsx   CMS 페이지 상세
│   │   └── boards/
│   │       └── [bbsId]/
│   │           ├── page.tsx      게시글 목록
│   │           └── [idx]/page.tsx 게시글 상세
│   ├── components/
│   │   ├── cms/
│   │   │   ├── BannerZone.tsx    배너 렌더링 (Server Component)
│   │   │   └── PopupZone.tsx     팝업 렌더링 (Client Component)
│   │   └── layout/
│   │       ├── Navigation.tsx    CMS 메뉴 기반 네비게이션 (Server Component)
│   │       └── Footer.tsx
│   ├── lib/
│   │   └── api.ts               서버사이드 fetch 헬퍼 (revalidate 설정 포함)
│   └── types/
│       └── index.ts             TypeScript 타입 정의
├── next.config.ts               /api/* rewrite, 이미지 도메인 설정
└── .env.local                   API_URL 환경 변수
```

---

## API 프록시 구조

```
브라우저 → Next.js 서버 (/api/*) → CI4 API (http://localhost:8080/api/*)
```

`next.config.ts`의 `rewrites()`로 설정되어 있어 클라이언트에서 CI4 서버 주소를 직접 노출하지 않습니다.

---

## 3개 프로젝트 전체 구성

```
ci4-board/          ← CI4 API 서버 (PHP, :8080)
ci4-board-admin/    ← 어드민 SPA (React + Vite, :5173)
ci4-board-web/      ← 사용자 프론트 (Next.js, :3000)
```

```
# 개발 시 3개 서버 동시 실행
cd ci4-board       && php spark serve           # API 서버
cd ci4-board-admin && npm run dev               # 관리자
cd ci4-board-web   && npm run dev               # 사용자 프론트
```
