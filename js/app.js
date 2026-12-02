/* =========================================================
 * Cookie Shop — 상태, 라우팅, 렌더링, 이벤트
 * 상태는 메모리(JS 변수)에만 둔다. 쿠키·localStorage·sessionStorage 사용 금지.
 * ========================================================= */
"use strict";

/* ---------- 유틸 ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/** HTML 문자열에 넣을 텍스트 이스케이프 */
function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]
  ));
}
/** 줄바꿈(\n)을 <br>로 */
const nl2br = (text) => esc(text).replace(/\n/g, "<br>");
/** 아이콘 SVG */
const icon = (name, cls = "") => `<svg class="ic ${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;

const COOKIE_LIST = [...COOKIES].sort((a, b) => a.order - b.order);
const COOKIE_BY_ID = Object.fromEntries(COOKIE_LIST.map((c) => [c.id, c]));
const REQUIRED_IDS = COOKIE_LIST.filter((c) => c.required).map((c) => c.id);

/* ---------- 상태 ---------- */
const state = {
  cart: new Set(REQUIRED_IDS), // 담긴 쿠키 id. 필수 쿠키는 항상 포함
  ordered: false,              // [주문하기]를 눌렀는지
  started: false,              // 메뉴판·장바구니에 들어갔는지 (헤더 쿠키 아이콘 숫자 표시 여부)
  order: null,                 // 주문 시점 스냅샷 { orderNo, orderedAt, items, count }
};

/* ---------- 장바구니 ---------- */
function addToCart(id) {
  if (!COOKIE_BY_ID[id] || state.cart.has(id)) return;
  state.cart.add(id);
  render();
  bump(id);
  showToast(UI_TEXT.addedToast(COOKIE_BY_ID[id].flavor));
}

function removeFromCart(id) {
  const cookie = COOKIE_BY_ID[id];
  if (!cookie) return;
  if (cookie.required) {
    showToast(UI_TEXT.requiredToast);
    return;
  }
  if (!state.cart.delete(id)) return;
  render();
  showToast(UI_TEXT.removedToast(cookie.flavor));
}

function toggleCart(id) {
  if (state.cart.has(id)) removeFromCart(id);
  else addToCart(id);
}

/** cart의 쿠키 객체 배열 (order 순) */
function getCartItems() {
  return COOKIE_LIST.filter((c) => state.cart.has(c.id));
}

function placeOrder() {
  const items = getCartItems().map((c) => c.id);
  state.order = {
    orderNo: String(Math.floor(Math.random() * 10000)).padStart(4, "0"),
    orderedAt: new Date(),
    items,
    count: items.length,
  };
  state.ordered = true;
  navigate("loading");
}

/** 장바구니를 필수 쿠키만 담긴 상태로 */
function resetCart() {
  state.cart = new Set(REQUIRED_IDS);
}

function resetAll() {
  resetCart();
  state.ordered = false;
  state.order = null;
  state.started = false;
}

/* ---------- 라우팅 ---------- */
const ROUTES = ["home", "menu", "cart", "loading", "receipt"];
/** 앱 안 뒤로가기 버튼이 history.back() 대신 갈 곳 (사이트 첫 화면일 때) */
const PARENT_ROUTE = { menu: "home", cart: "menu", receipt: "cart" };
const LOADING_MS = 2000;

let currentRoute = null;
let loadingTimers = [];
let pendingReplace = false;
/** 현재 history 항목의 사이트 내 순번 (0 = 사이트에 처음 들어온 항목) */
let historyIndex = 0;

function navigate(route, { replace = false } = {}) {
  const hash = `#${route}`;
  if (location.hash === hash) {
    onRouteChange();
    return;
  }
  if (replace) {
    pendingReplace = true;
    location.replace(hash);
  } else {
    location.hash = hash;
  }
}

/** 화면 안 [←] 버튼: 사이트 안에서 왔으면 브라우저 뒤로가기, 아니면 상위 화면 */
function goBack() {
  if (historyIndex > 0) history.back();
  else navigate(PARENT_ROUTE[currentRoute] || "home", { replace: true });
}

/** history 항목마다 사이트 내 순번을 기록해 둔다 (앱 안 뒤로가기 판단용) */
function syncHistoryIndex() {
  const saved = history.state && typeof history.state.i === "number" ? history.state.i : null;
  if (saved !== null) {
    historyIndex = saved; // 뒤로/앞으로 이동한 경우
  } else {
    if (currentRoute !== null && !pendingReplace) historyIndex += 1; // 새 항목
    history.replaceState({ i: historyIndex }, "");
  }
  pendingReplace = false;
}

function onRouteChange() {
  syncHistoryIndex();

  const route = location.hash.slice(1) || "home";

  // 가드
  if (!ROUTES.includes(route)) return navigate("home", { replace: true });
  if (route === "loading" && !state.ordered) return navigate("home", { replace: true });
  if (route === "receipt" && !state.order) return navigate("home", { replace: true });

  if (route === currentRoute) {
    render();
    return;
  }

  const prev = currentRoute;
  currentRoute = route;
  if (route === "menu" || route === "cart") state.started = true;

  if (prev === "loading") stopLoading();
  closeNutrition({ restoreFocus: false });
  $("#toast").classList.remove("is-visible");

  $("#app").dataset.route = route;
  $$(".screen").forEach((el) => {
    const active = el.dataset.screen === route;
    el.hidden = !active;
    el.classList.toggle("is-entering", active);
  });

  render();
  window.scrollTo(0, 0);

  // 화면 제목으로 포커스 이동 (스크린리더 사용자에게 화면 전환 알림)
  if (prev !== null) {
    const heading = $(`#screen-${route} [data-focus]`);
    if (heading) heading.focus({ preventScroll: true });
  }

  if (route === "loading") startLoading();

  // 영수증을 받으면 장바구니를 비운다 (필수 쿠키만 남김). 영수증은 state.order 스냅샷으로 그려서 그대로 보인다.
  // 주문 한 번에 한 번만 — 앞으로가기로 영수증에 다시 와도 그 사이 새로 담은 쿠키는 지우지 않는다.
  if (route === "receipt" && !state.order.cartCleared) {
    state.order.cartCleared = true;
    resetCart();
    render();
  }
}

/* ---------- 렌더링 ---------- */
/** 화면별 렌더 함수를 등록해 두는 곳 (아래 화면 구현부에서 채운다) */
const renderers = {};
/** 시작할 때 한 번 실행할 화면 준비 함수들 (템플릿 그리기 등) */
const setupFns = [];

function render() {
  renderHeader();
  const fn = renderers[currentRoute];
  if (fn) fn();
  if (openCookieId && renderers.modal) renderers.modal();
}

function renderHeader() {
  $$('[data-bind="cart-count"]').forEach((el) => { el.textContent = state.cart.size; });
  // 헤더 쿠키 아이콘 숫자: 쇼핑을 시작한 뒤에만 보이고, [홈으로 가기]로 초기화하면 사라진다
  $(".cart-shortcut__count").hidden = !state.started;
  $(".cart-shortcut .sr-only").textContent = state.started ? `장바구니 보기, ${state.cart.size}개 담김` : "장바구니 보기";
  $$(".nav-link").forEach((el) => {
    if (el.dataset.route === currentRoute) el.setAttribute("aria-current", "page");
    else el.removeAttribute("aria-current");
  });
  $(".back-btn").hidden = !(currentRoute in PARENT_ROUTE);
  $(".site-header").hidden = currentRoute === "loading";
}

/** 담았을 때 살짝 튀는 효과 */
function bump(id) {
  $$(`[data-bump="${id}"]`).forEach((el) => {
    el.classList.remove("is-bumped");
    void el.offsetWidth; // 애니메이션 재시작
    el.classList.add("is-bumped");
  });
}

/* ---------- 로딩 ---------- */
function startLoading() {
  stopLoading();
  if (renderers.loadingStart) renderers.loadingStart();
  loadingTimers.push(setTimeout(() => navigate("receipt", { replace: true }), LOADING_MS));
}
function stopLoading() {
  loadingTimers.forEach(clearTimeout);
  loadingTimers = [];
}

/* ---------- 성분표 모달 ---------- */
let openCookieId = null;
let lastFocused = null;

function openNutrition(id) {
  if (!COOKIE_BY_ID[id] || !renderers.modal) return;
  lastFocused = document.activeElement;
  openCookieId = id;
  renderers.modal();
  const modal = $("#nutrition-modal");
  modal.hidden = false;
  document.body.classList.add("is-modal-open");
  $(".modal__panel", modal).focus();
}

function closeNutrition({ restoreFocus = true } = {}) {
  if (!openCookieId) return;
  openCookieId = null;
  $("#nutrition-modal").hidden = true;
  document.body.classList.remove("is-modal-open");
  if (restoreFocus && lastFocused && document.contains(lastFocused)) lastFocused.focus();
  lastFocused = null;
}

/** 모달 안에서 Tab 포커스가 밖으로 나가지 않게 */
function trapFocus(event) {
  const panel = $("#nutrition-modal .modal__panel");
  const focusables = $$('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])', panel)
    .filter((el) => !el.hidden && el.offsetParent !== null);
  if (!focusables.length) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

/* ---------- 토스트 ---------- */
let toastTimer = null;
function showToast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2000);
}

/* ---------- 이벤트 (위임) ---------- */
const ACTIONS = {
  go: (el) => navigate(el.dataset.route),
  back: () => goBack(),
  toggle: (el) => toggleCart(el.dataset.id),
  remove: (el) => removeFromCart(el.dataset.id),
  nutrition: (el) => openNutrition(el.dataset.id),
  "close-modal": () => closeNutrition(),
  order: () => placeOrder(),
  reset: () => { resetAll(); navigate("home"); },
};

function onClick(event) {
  const el = event.target.closest("[data-action]");
  if (!el) return;
  const action = ACTIONS[el.dataset.action];
  if (action) {
    event.preventDefault();
    action(el);
  }
}

function onKeydown(event) {
  if (!openCookieId) return;
  if (event.key === "Escape") {
    event.preventDefault();
    closeNutrition();
  } else if (event.key === "Tab") {
    trapFocus(event);
  }
}

/* =========================================================
 * 화면 구현부 — 화면별 템플릿과 renderers.* 등록
 * ========================================================= */

/* ---------- 메뉴판 ---------- */
setupFns.push(() => {
  $("#menu-grid").innerHTML = COOKIE_LIST.map((c) => `
    <li class="card" data-cookie="${c.id}" data-card="${c.id}">
      <span class="sticker" data-role="sticker" data-bump="${c.id}" hidden></span>
      <img class="card__img" src="${esc(c.image)}" alt="${esc(c.flavor)} 쿠키" width="320" height="320">
      <h2 class="card__en">${esc(c.en)}</h2>
      <p class="card__flavor">${esc(c.flavor)}</p>
      <p class="card__tagline">${esc(c.tagline)}</p>
      <div class="card__actions">
        <button type="button" class="pill" data-action="nutrition" data-id="${c.id}" aria-label="${esc(c.flavor)} 성분 보기">
          <span class="pill__inner">${icon("cookie")}성분${icon("chevron", "ic--chev")}</span>
        </button>
        <button type="button" class="add-btn" data-action="toggle" data-id="${c.id}" data-role="toggle"></button>
      </div>
    </li>`).join("");
});

/** 담기 버튼 상태(필수 / 담김 / 안 담김)를 버튼 요소에 반영 — 메뉴판 카드와 모달이 함께 사용 */
function paintToggle(btn, cookie, { long = false } = {}) {
  const inCart = state.cart.has(cookie.id);
  btn.classList.toggle("is-on", inCart);
  btn.classList.toggle("is-required", cookie.required);
  if (cookie.required) {
    btn.setAttribute("aria-disabled", "true");
    btn.setAttribute("aria-label", `${cookie.flavor}: 기본 포함, 뺄 수 없어요`);
    btn.innerHTML = long
      ? `${icon("check")}<span>기본 포함 · 뺄 수 없어요</span>`
      : `<span class="add-btn__dot">${icon("check")}</span><span>필수</span>`;
  } else {
    btn.removeAttribute("aria-disabled");
    btn.setAttribute("aria-label", inCart ? `${cookie.flavor} 빼기` : `${cookie.flavor} 담기`);
    btn.innerHTML = long
      ? (inCart ? `${icon("close")}<span>장바구니에서 빼기</span>` : `${icon("cart")}<span>장바구니에 담기</span>`)
      : `<span class="add-btn__dot">${inCart ? icon("check") : ""}</span><span>${inCart ? "빼기" : "담기"}</span>`;
  }
}

renderers.menu = () => {
  COOKIE_LIST.forEach((c) => {
    const card = $(`[data-card="${c.id}"]`);
    const inCart = state.cart.has(c.id);
    card.classList.toggle("is-in-cart", inCart);
    const sticker = $('[data-role="sticker"]', card);
    sticker.hidden = !inCart;
    sticker.textContent = c.required ? "기본 포함" : "담김";
    paintToggle($('[data-role="toggle"]', card), c);
  });
};

/* ---------- 성분표 모달 ---------- */
renderers.modal = () => {
  const c = COOKIE_BY_ID[openCookieId];
  if (!c) return;
  const body = $("#nut-body");
  const panel = $("#nutrition-modal .modal__panel");
  panel.dataset.cookie = c.id;

  if (body.dataset.id !== c.id) {
    body.dataset.id = c.id;
    const n = c.nutrition;
    const row = (ic, label, sub, value) => `
      <div class="nut-row">
        <dt>${icon(ic)}<span>${label}<small>${sub}</small></span></dt>
        <dd>${esc(value)}</dd>
      </div>`;
    body.innerHTML = `
      <p class="nut-kicker">성분표 · NUTRITION FACTS</p>
      <div class="nut-head">
        <span class="nut-sticker" aria-hidden="true">${esc(c.en)}</span>
        <img class="nut-head__img" src="${esc(c.image)}" alt="${esc(c.flavor)} 쿠키 (${esc(c.realName)})" width="320" height="320">
        <div class="nut-head__text">
          <span class="tag">${esc(c.realName)}</span>
          <h2 class="nut-title" id="nut-title">${esc(c.flavor)}<span class="sr-only"> · ${esc(c.realName)}</span></h2>
          <p class="nut-tagline">${esc(c.tagline)}</p>
        </div>
      </div>
      <section class="nut-box" aria-labelledby="nut-ing-title">
        <h3 class="nut-box__title" id="nut-ing-title">${icon("cookie")}수집하는 개인정보 <small>(주요 성분)</small></h3>
        <ul class="nut-chips">${n.ingredients.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        <dl class="nut-table">
          ${row("target", "용도", "왜 모으나요?", n.purpose)}
          ${row("clock", "유통기한", "보관 기간", n.expiry)}
          ${row("building", "제조·유통", "정보를 갖는 곳", n.maker)}
          ${row("alert", "알레르기 정보", "거부하면?", n.allergy)}
        </dl>
        <p class="nut-status" data-role="nut-status"></p>
      </section>
      <section class="nut-note">
        <h3 class="nut-note__title">${icon("sprout")}이런 정보도 포함돼요!</h3>
        <p class="nut-note__box"><img src="./images/cookie-original.png" alt="" width="44" height="44">${nl2br(UI_TEXT.nutritionNote)}</p>
      </section>
      <p class="nut-disclaimer">${esc(RECEIPT_TEXT.disclaimer)}</p>
      <div class="nut-actions">
        <button type="button" class="btn btn--primary nut-toggle" data-action="toggle" data-id="${c.id}" data-role="nut-toggle"></button>
      </div>`;
    panel.scrollTop = 0;
  }

  // 담김 상태에 따라 바뀌는 부분
  const inCart = state.cart.has(c.id);
  const status = $('[data-role="nut-status"]', body);
  status.innerHTML = c.required
    ? `${icon("check")}이 쿠키는 기본 포함이라 뺄 수 없어요.`
    : inCart ? `${icon("check")}지금 장바구니에 담겨 있어요.` : "아직 장바구니에 담지 않았어요.";
  status.classList.toggle("is-on", c.required || inCart);
  const toggle = $('[data-role="nut-toggle"]', body);
  paintToggle(toggle, c, { long: true });
  toggle.classList.toggle("btn--secondary", inCart && !c.required);
  toggle.classList.toggle("btn--primary", !(inCart && !c.required));
};

/* ---------- 장바구니 ---------- */
renderers.cart = () => {
  const items = getCartItems();
  $("#cart-list").innerHTML = items.map((c) => `
    <li class="cart-item" data-cookie="${c.id}">
      <img class="cart-item__img" src="${esc(c.image)}" alt="${esc(c.flavor)} 쿠키" width="320" height="320">
      <div class="cart-item__body">
        <span class="tag">${esc(c.en)}</span>
        <h2 class="cart-item__name">${esc(c.flavor)}</h2>
        <p class="cart-item__tagline">${esc(c.tagline)}</p>
        <button type="button" class="pill" data-action="nutrition" data-id="${c.id}" aria-label="${esc(c.flavor)} 성분 보기">
          <span class="pill__inner">${icon("cookie")}성분 보기${icon("chevron", "ic--chev")}</span>
        </button>
      </div>
      <div class="cart-item__side">
        <span class="qty" aria-label="수량 1개"><span aria-hidden="true">수량</span> <b aria-hidden="true">1</b></span>
        ${c.required
          ? `<span class="chip-required">필수</span>`
          : `<button type="button" class="icon-btn trash-btn" data-action="remove" data-id="${c.id}" aria-label="${esc(c.flavor)} 빼기">${icon("trash")}</button>`}
      </div>
    </li>`).join("");

  const required = items.filter((c) => c.required).length;
  $('[data-bind="cart-breakdown"]').textContent = `(기본 ${required}개 + 추가 ${items.length - required}개)`;
};

/* 장바구니에서 뺀 줄이 사라지면 포커스를 제목으로 옮긴다 */
ACTIONS.remove = (el) => {
  const wasInCartList = !!el.closest("#cart-list");
  removeFromCart(el.dataset.id);
  if (wasInCartList) $("#screen-cart [data-focus]").focus({ preventScroll: true });
};

/* ---------- 로딩 ---------- */
renderers.loadingStart = () => {
  const text = $('[data-bind="loading-text"]');
  const [first, second] = UI_TEXT.loadingSteps;
  text.textContent = first;
  // 진행 바 애니메이션 처음부터 다시
  const bar = $(".progress__bar");
  bar.classList.remove("is-running");
  void bar.offsetWidth;
  bar.classList.add("is-running");
  if (second) loadingTimers.push(setTimeout(() => { text.textContent = second; }, LOADING_MS / 2));
};

/* ---------- 영수증 ---------- */
const pad2 = (n) => String(n).padStart(2, "0");
function formatDateTime(d) {
  return `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
function formatRetention(months) {
  return months % 12 === 0 ? `최대 ${months / 12}년` : `최대 ${months}개월`;
}

renderers.receipt = () => {
  const order = state.order;
  const el = $("#receipt-paper");
  if (!order) return;
  if (el.dataset.orderNo === order.orderNo + order.orderedAt.getTime()) return; // 같은 주문이면 다시 그리지 않음
  el.dataset.orderNo = order.orderNo + order.orderedAt.getTime();

  const items = order.items.map((id) => COOKIE_BY_ID[id]);
  const ingredientCount = items.reduce((sum, c) => sum + c.nutrition.ingredients.length, 0);
  const maxRetention = Math.max(...items.map((c) => c.stats.retentionMonths));
  const thirdParty = items.filter((c) => c.stats.thirdParty).length;

  el.innerHTML = `
    <header class="rc-head">
      ${icon("cookie", "rc-head__icon")}
      <p class="rc-shop">${esc(RECEIPT_TEXT.shopName)}</p>
      <p class="rc-tagline">${nl2br(RECEIPT_TEXT.tagline)}</p>
    </header>
    <dl class="rc-meta">
      <div><dt>주문번호</dt><dd>No. ${esc(order.orderNo)}</dd></div>
      <div><dt>주문일시</dt><dd>${formatDateTime(order.orderedAt)}</dd></div>
    </dl>

    <h2 class="rc-section">주문한 쿠키</h2>
    <ul class="rc-items">
      ${items.map((c, i) => `
        <li class="rc-item" data-cookie="${c.id}" style="--i:${i}">
          <img src="${esc(c.image)}" alt="${esc(c.flavor)} 쿠키 (${esc(c.realName)})" width="320" height="320">
          <div class="rc-item__body">
            <p class="rc-reveal">
              <span class="rc-flavor">${esc(c.flavor)}</span>
              <span class="rc-dots" aria-hidden="true"></span>
              <span class="sr-only">의 실제 의미는</span>
              <span class="tag rc-real">${esc(c.realName)}</span>
            </p>
            <p class="rc-summary">${esc(c.summary)}</p>
          </div>
          <span class="rc-qty">1개</span>
        </li>`).join("")}
    </ul>
    <p class="rc-total"><span>합계</span><span>쿠키 ${order.count}개</span></p>

    <section class="rc-collected" aria-label="수집된 개인정보 ${order.count}개">
      <p class="rc-collected__label">수집된 개인정보</p>
      <p class="rc-collected__num" aria-hidden="true"><strong>${order.count}</strong>개</p>
      <ul class="rc-stats">
        <li>${icon("list")}<span>세부 항목<b>${ingredientCount}개</b></span></li>
        <li>${icon("clock")}<span>보관 기간<b>${formatRetention(maxRetention)}</b></span></li>
        <li>${icon("share")}<span>제3자 공유<b>${thirdParty ? `${thirdParty}종 있음` : "없음"}</b></span></li>
      </ul>
    </section>

    <section class="rc-notices">
      <h2 class="rc-section">유의사항</h2>
      <ul>${RECEIPT_TEXT.notices.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
    </section>

    <p class="rc-closing">${nl2br(RECEIPT_TEXT.closing)}</p>
    <p class="rc-disclaimer">${esc(RECEIPT_TEXT.disclaimer)}</p>
    <div class="rc-barcode" aria-hidden="true"></div>
    <p class="rc-barcode-no" aria-hidden="true">COOKIE-${esc(order.orderNo)}</p>`;
};

/* ---------- 시작 ---------- */
function init() {
  setupFns.forEach((fn) => fn());
  document.addEventListener("click", onClick);
  document.addEventListener("keydown", onKeydown);
  window.addEventListener("hashchange", onRouteChange);
  onRouteChange();
}
document.addEventListener("DOMContentLoaded", init);
