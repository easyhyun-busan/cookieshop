/* =========================================================
 * Cookie Shop — 데이터 (문구는 이 파일에서만 관리)
 * 화면 코드(app.js)에는 쿠키 관련 문구를 하드코딩하지 않는다.
 * ========================================================= */

/**
 * @typedef {Object} Cookie
 * @property {string}  id        - 고유 키 ("essential" | "functional" | "analytics" | "ads")
 * @property {number}  order     - 메뉴판 표시 순서 (1~4)
 * @property {string}  flavor    - 가게에서 보이는 이름 (예: "오리지널 맛")
 * @property {string}  en        - 메뉴판 카드 영문 제목
 * @property {string}  tagline   - 메뉴판 한 줄 맛 설명 (개인정보 언급 금지)
 * @property {string}  realName  - 실제 의미 (예: "필수 쿠키") — 성분표·영수증에서만 노출
 * @property {string}  summary   - 영수증용 한 줄 설명 (실제 의미)
 * @property {boolean} required  - true면 자동 담김 + 뺄 수 없음
 * @property {string}  image     - 이미지 상대 경로
 * @property {Nutrition} nutrition
 * @property {{retentionMonths:number, thirdParty:boolean}} stats - 영수증 요약 계산용
 */

/**
 * @typedef {Object} Nutrition
 * @property {string[]} ingredients - 주요 성분 = 수집하는 개인정보 항목
 * @property {string}   purpose     - 용도
 * @property {string}   expiry      - 유통기한 = 보관 기간
 * @property {string}   maker       - 제조·유통 = 누가 정보를 갖는지
 * @property {string}   allergy     - 알레르기 정보 = 거부하면 생기는 일
 */

/** @type {Cookie[]} */
const COOKIES = [
  {
    id: "essential",
    order: 1,
    flavor: "오리지널 맛",
    en: "ORIGINAL",
    tagline: "바삭하고 고소한 클래식 초코칩 쿠키",
    realName: "필수 쿠키",
    summary: "로그인·장바구니처럼 사이트가 작동하는 데 꼭 필요한 정보를 저장해요.",
    required: true,
    image: "./images/cookie-original.png",
    nutrition: {
      ingredients: ["로그인 상태", "장바구니 내용", "보안 인증 정보", "쿠키 동의 여부"],
      purpose: "사이트가 정상적으로 작동하게 합니다 (로그인 유지, 결제, 보안).",
      expiry: "브라우저를 닫을 때까지 ~ 최대 1년",
      maker: "방문한 사이트 (자사)",
      allergy: "거부할 수 없어요. 이 쿠키가 없으면 사이트가 제대로 작동하지 않아요.",
    },
    stats: { retentionMonths: 12, thirdParty: false },
  },
  {
    id: "functional",
    order: 2,
    flavor: "그린티 맛",
    en: "GREEN TEA",
    tagline: "쌉쌀한 말차와 달콤한 화이트초코의 조화",
    realName: "기능 쿠키",
    summary: "언어 설정, 화면 설정 등을 기억해 편리하게 이용할 수 있게 해요.",
    required: false,
    image: "./images/cookie-greentea.png",
    nutrition: {
      ingredients: ["언어·지역 설정", "글자 크기·화면 설정", "최근 본 항목", "채팅 상담 기록"],
      purpose: "다시 방문했을 때 내 설정을 기억해 더 편하게 쓰게 합니다.",
      expiry: "수개월 ~ 1년",
      maker: "방문한 사이트, 일부는 외부 서비스(지도, 채팅, 동영상 등)",
      allergy: "거부해도 사이트는 쓸 수 있어요. 설정을 매번 다시 해야 할 수 있어요.",
    },
    stats: { retentionMonths: 12, thirdParty: true },
  },
  {
    id: "analytics",
    order: 3,
    flavor: "더블 초콜릿 맛",
    en: "DOUBLE CHOCOLATE",
    tagline: "진한 초콜릿의 달콤한 유혹",
    realName: "분석 쿠키",
    summary: "방문한 페이지, 머문 시간, 클릭 기록 등을 모아 이용 패턴을 분석해요.",
    required: false,
    image: "./images/cookie-chocolate.png",
    nutrition: {
      ingredients: ["방문한 페이지", "머문 시간", "클릭·스크롤 기록", "유입 경로", "기기·브라우저 정보", "대략적인 위치(IP 기반)"],
      purpose: "사람들이 사이트를 어떻게 쓰는지 분석해 서비스를 개선합니다.",
      expiry: "최대 2년",
      maker: "방문한 사이트 + 분석 도구 회사 (예: 웹 통계 서비스)",
      allergy: "거부해도 사이트 이용에 문제없어요.",
    },
    stats: { retentionMonths: 24, thirdParty: true },
  },
  {
    id: "ads",
    order: 4,
    flavor: "스트로베리 맛",
    en: "STRAWBERRY",
    tagline: "상큼한 딸기와 부드러운 화이트초코",
    realName: "광고(마케팅) 쿠키",
    summary: "관심사, 검색·방문 기록 등을 활용해 나를 따라다니는 맞춤 광고를 보여줘요.",
    required: false,
    image: "./images/cookie-strawberry.png",
    nutrition: {
      ingredients: ["관심사·검색 기록", "다른 사이트 방문 기록", "광고 클릭 기록", "기기 식별자", "구매 이력"],
      purpose: "나를 따라다니며 맞춤 광고를 보여주고, 광고 효과를 측정합니다.",
      expiry: "수개월 ~ 2년 (업체마다 다름)",
      maker: "방문한 사이트 + 여러 광고 회사(제3자). 정보가 다른 회사와 공유될 수 있어요.",
      allergy: "거부해도 사이트 이용에 문제없어요. 광고는 계속 보이지만 덜 '맞춤형'이 돼요.",
    },
    stats: { retentionMonths: 24, thirdParty: true },
  },
];

/** 화면 안내 문구 (쿠키 관련) */
const UI_TEXT = {
  requiredToast: "오리지널 쿠키는 가게 운영에 꼭 필요해서 기본으로 들어가요",
  addedToast: (flavor) => `${flavor} 쿠키를 담았어요`,
  removedToast: (flavor) => `${flavor} 쿠키를 뺐어요`,
  nutritionNote: "쿠키는 단순한 간식이 아니에요.\n당신의 소중한 정보를 담고 있어요.",
  loadingSteps: ["쿠키를 굽고 있어요...", "영수증을 출력하고 있어요..."],
};

/** 영수증 문구 */
const RECEIPT_TEXT = {
  shopName: "COOKIE SHOP",
  tagline: "당신의 소중한 선택이\n더 안전한 디지털 세상을 만듭니다.",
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
