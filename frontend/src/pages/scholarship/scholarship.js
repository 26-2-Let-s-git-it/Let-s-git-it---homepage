// src/pages/scholarship/scholarship.js
// 홈 화면(장학금 목록)과 장학금 상세 화면 스크립트

import { formatNumber, formatDate, escapeHTML, getUser, goToLogin } from "../../common/common.js"; // 공통 함수 가져오기
import { apiRequest, API_PATHS } from "../../common/api.js"; // 서버 요청 함수 가져오기

// 상태

let currentItems = []; // 화면에 그려진 장학금 목록 (북마크 상태 확인용)
const LIST_AMOUNT_UNIT = 10000; // 장학금 목록 응답의 금액 단위 (만원 → 원)

// 카드

// 글자 배열을 ", "로 이어 붙이기 (값이 없거나 비어 있으면 "-")
// list: 글자 배열 (예: ["재학생", "평점 3.0 이상"])
function joinList(list) {
  if (list === null || list === undefined || list.length === 0) {
    return "-";
  }

  return list.join(", ");
}

// 금액 표시 (원 단위)
function createAmountText(amount) {
  if (amount === null || amount === undefined) {
    return "-";
  }

  return `₩${formatNumber(amount)}`;
}

// 목록 응답의 금액(만원 단위)을 원 단위로 바꾸기 (값이 없으면 null)
function toWon(amount) {
  if (amount === null || amount === undefined) {
    return null;
  }

  return amount * LIST_AMOUNT_UNIT;
}

// 마감까지 남은 날 표시 (예: "D-3", "D-Day", "마감")
// dDay: 마감까지 남은 일수 (마감일이 지났으면 음수, 마감일이 없으면 null)
function createDDayText(dDay) {
  if (dDay === null || dDay === undefined) {
    return "";
  }

  if (dDay < 0) {
    return "마감";
  }

  if (dDay === 0) {
    return "D-Day";
  }

  return `D-${dDay}`;
}

// 마감일 표시 (예: "~ 2026.11.30 (D-Day)")
// endDate: 마감 날짜, dDay: 마감까지 남은 일수
function createDeadlineText(endDate, dDay) {
  if (endDate === null || endDate === undefined) {
    return "-";
  }

  const dDayText = createDDayText(dDay);

  if (dDayText === "") {
    return `~ ${formatDate(endDate)}`;
  }

  return `~ ${formatDate(endDate)} (${dDayText})`;
}

// 북마크 별 글자 (저장했으면 ★, 아니면 ☆)
// saved: 북마크 여부 (true 또는 false)
function getStarText(saved) {
  if (saved) {
    return "★";
  }

  return "☆";
}

// 장학금 1개를 카드 HTML 문자열로 만들기
// item: 장학금 목록의 항목 ({ id, name, requiredDocuments, eligibilities, headcount, amount, endDate, dDay, isBookmarked })
function createCardHTML(item) {
  return `
    <article class="scholarship-card">
      <header class="scholarship-card__header">
        <div class="scholarship-card__heading">
          <h3>${escapeHTML(item.name)}</h3>
        </div>

        <button
          type="button"
          id="bookmark-${item.id}"
          class="scholarship-card__bookmark"
          aria-label="Save scholarship"
          aria-pressed="${item.isBookmarked}"
        >
          ${getStarText(item.isBookmarked)}
        </button>
      </header>

      <dl class="scholarship-card__details">
        <div class="scholarship-card__item">
          <dt>Qualification</dt>
          <dd>${escapeHTML(joinList(item.eligibilities))}</dd>
        </div>

        <div class="scholarship-card__item">
          <dt>Required Documents</dt>
          <dd>${escapeHTML(joinList(item.requiredDocuments))}</dd>
        </div>

        <div class="scholarship-card__item">
          <dt>Number of selections</dt>
          <dd>${formatNumber(item.headcount)}</dd>
        </div>

        <div class="scholarship-card__item">
          <dt>Support amount</dt>
          <dd>${createAmountText(toWon(item.amount))}</dd>
        </div>

        <div class="scholarship-card__item">
          <dt>Deadline</dt>
          <dd>${createDeadlineText(item.endDate, item.dDay)}</dd>
        </div>
      </dl>

      <a href="/src/pages/scholarship/detail.html?id=${item.id}" class="scholarship-card__detail-link">
        SEE MORE
      </a>
    </article>
  `;
}

// 북마크

// 북마크 별 모양 바꾸기
// button: 별 버튼 요소, saved: 북마크 여부 (true 또는 false)
function renderBookmarkButton(button, saved) {
  button.textContent = getStarText(saved);
  button.setAttribute("aria-pressed", `${saved}`);
}

// 북마크 상태 바꾸기 (서버에 등록 / 해제 요청, 성공하면 item.isBookmarked를 바꿈)
// item: 장학금 객체 ({ id, isBookmarked })
async function toggleBookmark(item) {
  if (item.isBookmarked) {
    try {
      await apiRequest("DELETE", API_PATHS.bookmark(item.id));
    } catch (err) {
      // 이미 해제된 상태라면 해제된 것으로 처리
      if (err.code !== "BOOKMARK_NOT_FOUND") {
        throw err;
      }
    }

    item.isBookmarked = false;
  } else {
    try {
      await apiRequest("POST", API_PATHS.bookmark(item.id));
    } catch (err) {
      // 이미 저장된 상태라면 저장된 것으로 처리
      if (err.code !== "ALREADY_BOOKMARKED") {
        throw err;
      }
    }

    item.isBookmarked = true;
  }
}

// 북마크 별 클릭 연결 (비회원이 누르면 로그인 페이지로 이동)
// selector: 별 버튼 선택자, item: 장학금 객체 ({ id, isBookmarked })
function bindBookmarkButton(selector, item) {
  const button = document.querySelector(selector);

  if (button === null) {
    return;
  }

  button.addEventListener("click", async () => {
    if (getUser() === null) {
      goToLogin();
      return;
    }

    try {
      await toggleBookmark(item);
      renderBookmarkButton(button, item.isBookmarked);
    } catch (err) {
      // 로그인이 만료되었으면 로그인 페이지로 이동
      if (err.status === 401) {
        goToLogin();
        return;
      }

      alert(err.message);
    }
  });
}

// 장학금 목록

// 장학금 목록 화면 그리기 (카드와 북마크 별 연결)
// list: 장학금 목록 (배열)
function renderList(list) {
  const listElement = document.querySelector("#scholarship-list");

  currentItems = list;
  listElement.innerHTML = list.map((item) => createCardHTML(item)).join("");

  for (let i = 0; i < list.length; i++) {
    bindBookmarkButton(`#bookmark-${list[i].id}`, list[i]);
  }
}

// 장학금 목록을 서버에서 불러오기
// keyword: 검색어 (없으면 빈 글자)
async function fetchScholarshipList(keyword) {
  const query = {};

  if (keyword !== "") {
    query.keyword = keyword;
  }

  const result = await apiRequest("GET", API_PATHS.scholarships, { query: query });

  return result.items;
}

// 검색 결과 화면 그리기 (결과가 없으면 안내 문구와 추천 목록 표시)
// keyword: 검색어 (없으면 빈 글자)
async function showScholarships(keyword) {
  const emptyMessage = document.querySelector("#scholarship-empty-message");
  const result = await fetchScholarshipList(keyword);

  if (result.length === 0) {
    let recommended = result;

    // 추천 목록 (추천 기준이 정해지기 전까지는 전체 목록)
    if (keyword !== "") {
      recommended = await fetchScholarshipList("");
    }

    renderList(recommended);
    emptyMessage.hidden = false;
    return;
  }

  renderList(result);
  emptyMessage.hidden = true;
}

// 검색 폼 이벤트 연결
function bindSearchForm() {
  const searchForm = document.querySelector("#scholarship-search-form");
  const keywordInput = document.querySelector("#scholarship-keyword");

  if (searchForm === null || keywordInput === null) {
    return;
  }

  searchForm.addEventListener("submit", async (event) => {
    event.preventDefault(); // 페이지 새로고침 방지

    try {
      await showScholarships(keywordInput.value.trim());
    } catch (err) {
      document.querySelector("#scholarship-list").textContent = err.message;
    }
  });
}

// 상세

// 선발 절차 단계 이름 규칙 (단계 이름 규칙이 정해지면 이 키워드만 수정)
const INTERVIEW_KEYWORDS = ["면접", "interview"]; // 면접 일정으로 보여 줄 단계
const RESULT_KEYWORDS = ["발표", "결과", "result", "announce"]; // 결과 발표 일정으로 보여 줄 단계

// 주소(?id=3)에서 장학금 id 읽기 (없으면 null)
function getScholarshipIdFromUrl() {
  const params = new URLSearchParams(location.search);

  return params.get("id");
}

// 모집 기간 표시
// startAt: 모집 시작 날짜, endAt: 모집 마감 날짜
function createPeriodText(startAt, endAt) {
  const hasStart = startAt !== null && startAt !== undefined;
  const hasEnd = endAt !== null && endAt !== undefined;

  if (hasStart && hasEnd) {
    return `${formatDate(startAt)} ~ ${formatDate(endAt)}`;
  }

  if (hasStart) {
    return `${formatDate(startAt)} ~`;
  }

  if (hasEnd) {
    return `~ ${formatDate(endAt)}`;
  }

  return "-";
}

// 항목 목록 HTML 만들기 (제출 서류, 기타 장학금 정보 등)
// list: 글자 배열 (예: ["신청서", "성적증명서"])
function createListHTML(list) {
  if (list === null || list === undefined || list.length === 0) {
    return "<li>-</li>";
  }

  return list.map((text) => `<li>${escapeHTML(text)}</li>`).join("");
}

// 공식 공고 링크 연결 (링크가 없으면 숨김)
// applyUrl: 장학금 기관 사이트 주소
function renderOfficialLink(applyUrl) {
  const officialLink = document.querySelector("#scholarship-official-link");

  if (applyUrl === null || applyUrl === undefined) {
    officialLink.hidden = true;
  } else {
    officialLink.href = applyUrl;
    officialLink.hidden = false;
  }
}

// 선발 절차 단계 날짜 표시 (마감일만 있으면 그 날짜 하나만 표시)
// startAt: 단계 시작 날짜, endAt: 단계 마감 날짜
function createStepDateText(startAt, endAt) {
  const hasStart = startAt !== null && startAt !== undefined;
  const hasEnd = endAt !== null && endAt !== undefined;

  if (hasStart && hasEnd) {
    if (formatDate(startAt) === formatDate(endAt)) {
      return formatDate(endAt);
    }

    return `${formatDate(startAt)} ~ ${formatDate(endAt)}`;
  }

  if (hasEnd) {
    return formatDate(endAt);
  }

  if (hasStart) {
    return formatDate(startAt);
  }

  return "-";
}

// 선발 절차 이름 표시 (예: "서류 심사 → 면접 → 최종 발표")
// procedure: 선발 절차 배열 (예: [{ step: "면접", startAt: null, endAt: "2026-12-01" }])
function createProcedureText(procedure) {
  if (procedure === null || procedure === undefined || procedure.length === 0) {
    return "-";
  }

  return procedure.map((item) => item.step).join(" → ");
}

// 단계 이름에 키워드가 들어 있는 선발 절차만 골라내기
// procedure: 선발 절차 배열
// keywords: 찾을 키워드 배열 (예: ["면접", "interview"])
function findStepsByKeywords(procedure, keywords) {
  if (procedure === null || procedure === undefined) {
    return [];
  }

  return procedure.filter((item) => {
    const name = item.step.toLowerCase();

    for (let i = 0; i < keywords.length; i++) {
      if (name.includes(keywords[i])) {
        return true;
      }
    }

    return false;
  });
}

// 단계별 일정 HTML 만들기 (예: "1차 면접: 2026.12.01")
// steps: 선발 절차 배열
function createScheduleHTML(steps) {
  if (steps.length === 0) {
    return "-";
  }

  return steps
    .map((item) => `${escapeHTML(item.step)}: ${createStepDateText(item.startAt, item.endAt)}`)
    .join("<br>");
}

// 있는 화면 요소에만 HTML 넣기 (HTML에 아직 없는 구역은 건너뜀)
// selector: 요소 선택자 (예: "#scholarship-result")
// html: 넣을 HTML 글자
function setHTMLIfExists(selector, html) {
  const element = document.querySelector(selector);

  if (element === null) {
    return;
  }

  element.innerHTML = html;
}

// 장학금 상세 화면 그리기
// item: 장학금 상세 응답 객체
function renderDetail(item) {
  document.querySelector("#scholarship-name").textContent = item.name;
  document.querySelector("#scholarship-organization").textContent = item.organizationName;
  document.querySelector("#scholarship-qualification").textContent = joinList(item.eligibilities);
  document.querySelector("#scholarship-headcount").textContent = formatNumber(item.headCount);
  document.querySelector("#scholarship-amount").textContent = createAmountText(item.amount);
  document.querySelector("#scholarship-period").textContent = createPeriodText(
    item.startAt,
    item.endAt
  );
  document.querySelector("#scholarship-documents").innerHTML = createListHTML(
    item.requiredDocuments
  );
  document.querySelector("#scholarship-procedure").textContent = createProcedureText(
    item.procedure
  );

  // 면접, 결과 발표 일정은 선발 절차에서 단계 이름으로 찾음
  setHTMLIfExists(
    "#scholarship-interview",
    createScheduleHTML(findStepsByKeywords(item.procedure, INTERVIEW_KEYWORDS))
  );
  setHTMLIfExists(
    "#scholarship-result",
    createScheduleHTML(findStepsByKeywords(item.procedure, RESULT_KEYWORDS))
  );
  setHTMLIfExists("#scholarship-additional", createListHTML(item.additionalInfo));

  renderOfficialLink(item.applyUrl);

  // 후기 링크에 장학금 id 붙이기 (이 장학금의 후기만 보기 위함)
  const reviewLink = document.querySelector("#scholarship-review-link");
  reviewLink.href = `${reviewLink.href}?scholarship=${item.id}`;

  // 북마크 별 표시와 클릭 연결
  renderBookmarkButton(document.querySelector("#scholarship-bookmark"), item.isBookmarked);
  bindBookmarkButton("#scholarship-bookmark", item);
}

// 상세 화면 오류 표시 (장학금이 없거나 불러오지 못했을 때)
function showDetailError() {
  document.querySelector("#scholarship-detail-error").hidden = false;
  document.querySelector("#scholarship-detail-content").hidden = true;
}

// 시작
// 장학금 상세 화면 초기화
async function initScholarshipDetailPage() {
  const id = getScholarshipIdFromUrl();

  if (id === null || id === "") {
    showDetailError();
    return;
  }

  try {
    const item = await apiRequest("GET", API_PATHS.scholarship(id));

    renderDetail(item);
  } catch (err) {
    showDetailError();
  }
}

// 시작
// 장학금 목록 화면 초기화
async function initScholarshipPage() {
  const listElement = document.querySelector("#scholarship-list");

  try {
    await showScholarships("");
    bindSearchForm();
  } catch (err) {
    listElement.textContent = err.message;
  }
}

// 현재 페이지에 맞는 화면만 시작 (홈: 목록 화면, 상세: 상세 화면)
if (document.querySelector("#scholarship-list") !== null) {
  initScholarshipPage();
}

if (document.querySelector("#scholarship-detail-content") !== null) {
  initScholarshipDetailPage();
}
