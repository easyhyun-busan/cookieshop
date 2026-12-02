# DATA_SPEC — 데이터·상태·라우팅 명세

> **API 명세서는 필요 없습니다.**
> 이 사이트에는 서버가 없고, 외부와 아무 데이터도 주고받지 않습니다 (캠페인 메시지상 그래야 합니다).
> 대신 Claude Code가 일관되게 구현할 수 있도록 **쿠키 데이터 구조, 앱 상태, 라우팅 규칙, 함수 인터페이스**를 이 문서에 정의합니다.

---

## 1. 파일 구성

```
cookieshop/
├── index.html          # 화면 5개 section + 모달 1개
├── css/style.css
├── js/data.js          # 쿠키 데이터, 영수증 문구 (내용만)
├── js/app.js           # 상태, 라우팅, 렌더링, 이벤트
├── images/             # 쿠키·로고·장식 이미지, og-image.png
├── fonts/              # 직접 넣은 웹폰트 (woff2)
├── favicon.png
├── design/             # 디자인 시안 (참고용, 배포 영향 없음)
├── docs/
└── CLAUDE.md
```

`index.html`에서 `data.js`를 `app.js`보다 먼저 불러온다. (`<script src="./js/data.js" defer>`, `<script src="./js/app.js" defer>`)

## 2. 쿠키 데이터 (`js/data.js`)

### 2-1. 타입

```js
/**
 * @typedef {Object} Cookie
 * @property {string}  id          - 고유 키 ("essential" | "functional" | "analytics" | "ads")
 * @property {number}  order       - 메뉴판 표시 순서 (1~4)
 * @property {string}  flavor      - 가게에서 보이는 이름 (예: "오리지널 맛")
 * @property {string}  en          - 메뉴판 카드 영문 제목 (예: "ORIGINAL") — 시안 반영으로 추가
 * @property {string}  tagline     - 메뉴판 한 줄 맛 설명 (개인정보 언급 금지)
 * @property {string}  realName    - 실제 의미 (예: "필수 쿠키")
 * @property {string}  summary     - 영수증용 한 줄 설명 (실제 의미) — 추가
 * @property {{retentionMonths:number, thirdParty:boolean}} stats - 영수증 요약(보관 기간·제3자 공유) 계산용 — 추가
 * @property {boolean} required    - true면 자동 담김 + 뺄 수 없음
 * @property {string}  image       - 이미지 상대 경로
 * @property {Nutrition} nutrition - 성분표 내용
 */

/**
 * @typedef {Object} Nutrition
 * @property {string[]} ingredients - 주요 성분 = 수집하는 개인정보 항목 (성분표에 반드시 표시)
 * @property {string}   purpose     - 용도
 * @property {string}   expiry      - 유통기한 = 보관 기간
 * @property {string}   maker       - 제조·유통 = 누가 정보를 갖는지
 * @property {string}   allergy     - 알레르기 정보 = 거부하면 생기는 일
 */
```

### 2-2. 데이터 (초안 — 문구는 자유롭게 다듬어도 됨)

```js
const COOKIES = [
  {
    id: "essential",
    order: 1,
    flavor: "오리지널 맛",
    tagline: "기본에 충실한 버터 쿠키",
    realName: "필수 쿠키",
    required: true,
    image: "./images/cookie-original.png",
    nutrition: {
      ingredients: ["로그인 상태", "장바구니 내용", "보안 인증 정보", "쿠키 동의 여부"],
      purpose: "사이트가 정상적으로 작동하게 합니다 (로그인 유지, 결제, 보안).",
      expiry: "브라우저를 닫을 때까지 ~ 최대 1년",
      maker: "방문한 사이트 (자사)",
      allergy: "거부할 수 없어요. 이 쿠키가 없으면 사이트가 제대로 작동하지 않아요.",
    },
  },
  {
    id: "functional",
    order: 2,
    flavor: "그린티 맛",
    tagline: "은은하고 편안한 녹차 쿠키",
    realName: "기능 쿠키",
    required: false,
    image: "./images/cookie-greentea.png",
    nutrition: {
      ingredients: ["언어·지역 설정", "글자 크기·화면 설정", "최근 본 항목", "채팅 상담 기록"],
      purpose: "다시 방문했을 때 내 설정을 기억해 더 편하게 쓰게 합니다.",
      expiry: "수개월 ~ 1년",
      maker: "방문한 사이트, 일부는 외부 서비스(지도, 채팅, 동영상 등)",
      allergy: "거부해도 사이트는 쓸 수 있어요. 설정을 매번 다시 해야 할 수 있어요.",
    },
  },
  {
    id: "analytics",
    order: 3,
    flavor: "더블 초콜릿 맛",
    tagline: "진하고 묵직한 초코 듬뿍 쿠키",
    realName: "분석 쿠키",
    required: false,
    image: "./images/cookie-chocolate.png",
    nutrition: {
      ingredients: ["방문한 페이지", "머문 시간", "클릭·스크롤 기록", "유입 경로", "기기·브라우저 정보", "대략적인 위치(IP 기반)"],
      purpose: "사람들이 사이트를 어떻게 쓰는지 분석해 서비스를 개선합니다.",
      expiry: "최대 2년",
      maker: "방문한 사이트 + 분석 도구 회사 (예: 웹 통계 서비스)",
      allergy: "거부해도 사이트 이용에 문제없어요.",
    },
  },
  {
    id: "ads",
    order: 4,
    flavor: "스트로베리 맛",
    tagline: "달콤해서 자꾸 손이 가는 딸기 쿠키",
    realName: "광고(마케팅) 쿠키",
    required: false,
    image: "./images/cookie-strawberry.png",
    nutrition: {
      ingredients: ["관심사·검색 기록", "다른 사이트 방문 기록", "광고 클릭 기록", "기기 식별자", "구매 이력"],
      purpose: "나를 따라다니며 맞춤 광고를 보여주고, 광고 효과를 측정합니다.",
      expiry: "수개월 ~ 2년 (업체마다 다름)",
      maker: "방문한 사이트 + 여러 광고 회사(제3자). 정보가 다른 회사와 공유될 수 있어요.",
      allergy: "거부해도 사이트 이용에 문제없어요. 광고는 계속 보이지만 덜 '맞춤형'이 돼요.",
    },
  },
];
```

> 구현본(`js/data.js`)에서는 시안에 맞춰 맛 설명(tagline)을 다듬었고, 위 필드(en, summary, stats)와
> 화면 안내 문구 `UI_TEXT`(필수 쿠키 안내 토스트, 담기/빼기 토스트, 로딩 문구 등)를 추가했다.

### 2-3. 영수증 문구

```js
const RECEIPT_TEXT = {
  shopName: "COOKIE SHOP",
  notices: [
    "‘모두 허용’ 한 번이면 위의 쿠키가 전부 담깁니다.",
    "필수 쿠키를 뺀 나머지는 거부해도 사이트를 이용할 수 있어요.",
    "광고·분석 쿠키의 정보는 다른 회사와 공유될 수 있어요.",
    "동의는 브라우저 설정이나 사이트의 쿠키 설정에서 언제든 철회할 수 있어요.",
    "이 사이트는 실제로 어떤 정보도 수집하지 않습니다. 🍪",
  ],
  closing: "쿠키처럼 소중한 정보도\n꼼꼼히 확인하면서 선택합시다.",
  disclaimer: "※ 성분표는 일반적인 예시이며, 실제 내용은 사이트마다 다릅니다.",
};
```

## 3. 앱 상태 (`js/app.js`)

메모리에만 저장한다. **localStorage / sessionStorage / document.cookie 사용 금지.**

```js
const state = {
  cart: new Set(["essential"]), // 담긴 쿠키 id. 필수 쿠키는 항상 포함
  ordered: false,               // [주문하기]를 눌렀는지 (loading/receipt 접근 허용 여부)
  order: null,                  // 주문 시점의 스냅샷 (아래 참고)
  started: false,               // 메뉴판·장바구니에 들어갔는지 (헤더 쿠키 아이콘 숫자 표시). resetAll()에서 false
};

/**
 * @typedef {Object} Order
 * @property {string}   orderNo   - 랜덤 4자리 문자열 (예: "0427")
 * @property {Date}     orderedAt - 주문 시각
 * @property {string[]} items     - 주문 시점 cart의 id 배열 (order 순 정렬)
 * @property {number}   count     - items.length = "수집된 개인정보 N개"의 N
 */
```

### 상태 규칙
- `cart`에서 `required: true`인 쿠키는 절대 제거되지 않는다.
- 영수증은 `state.order` 스냅샷으로 그린다 (주문 뒤 장바구니가 바뀌어도 영수증 고정).
- `#receipt`에 도착하면 장바구니를 초기화한다 (`resetCart()`, 필수 쿠키만). 주문 한 번에 한 번만 실행 (`order.cartCleared`).
- "수집된 개인정보 N개" = `order.count` = 고른 쿠키 수 (최소 1, 최대 4).

## 4. 함수 인터페이스 (구현 가이드)

| 함수 | 설명 |
|---|---|
| `addToCart(id)` | cart에 추가 후 `render()` |
| `removeFromCart(id)` | 필수 쿠키면 안내 토스트만 띄우고 종료, 아니면 제거 후 `render()` |
| `toggleCart(id)` | 담김 여부에 따라 add/remove |
| `getCartItems()` | cart의 쿠키 객체 배열을 `order` 순으로 반환 |
| `placeOrder()` | `state.order` 스냅샷 생성, `ordered = true`, `navigate("loading")` |
| `resetCart()` | cart만 `["essential"]`로 (영수증 도착 시) |
| `resetAll()` | cart를 `["essential"]`로, `ordered=false`, `order=null`, `started=false` |
| `navigate(route, {replace})` | `location.hash` 변경 (replace면 `location.replace`) |
| `onRouteChange()` | `hashchange` 핸들러. 가드 적용 후 해당 화면만 보이게 하고 `render()` |
| `render()` | 현재 화면에 맞게 메뉴판 카드 상태, 장바구니 목록·개수, 영수증 내용 갱신 |
| `openNutrition(id)` / `closeNutrition()` | 성분표 모달 열기/닫기, 포커스 관리 |
| `showToast(message)` | 2초간 짧은 안내 메시지 |

## 5. 라우팅 명세

| 해시 | 화면 | 진입 조건 (가드) | 가드 실패 시 |
|---|---|---|---|
| `#home` 또는 없음 | 홈 | 없음 | — |
| `#menu` | 메뉴판 | 없음 | — |
| `#cart` | 장바구니 | 없음 | — |
| `#loading` | 로딩 | `state.ordered === true` | `#home`으로 replace |
| `#receipt` | 영수증 | `state.order !== null` | `#home`으로 replace |
| 그 외 | — | — | `#home`으로 replace |

### 전환 동작
- `#loading` 진입 시 2000ms 타이머 → `navigate("receipt", { replace: true })` (뒤로가기 기록에서 로딩 제거)
- 로딩 화면을 벗어나면 타이머를 취소한다
- [홈으로 가기]: `resetAll()` → `navigate("home")`
- 화면 전환 시 스크롤을 맨 위로 (`window.scrollTo(0, 0)`)
- `prefers-reduced-motion: reduce`면 전환 애니메이션 생략

## 6. 메타 태그 (`index.html` `<head>`)

```html
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>COOKIE SHOP 🍪 쿠키 고르실래요?</title>
<meta name="description" content="오늘의 쿠키를 골라보세요.">
<meta property="og:type" content="website">
<meta property="og:title" content="COOKIE SHOP 🍪">
<meta property="og:description" content="오늘 갓 구운 쿠키, 골라 담아 보세요!">
<meta property="og:image" content="https://<아이디>.github.io/<저장소>/images/og-image.png">
<meta property="og:url" content="https://<아이디>.github.io/<저장소>/">
<link rel="icon" href="./favicon.png">
```
- `og:image`, `og:url`만 예외적으로 **절대 URL**이어야 한다 (배포 주소 확정 후 채움).
- og-image 권장 크기: 1200×630px.
