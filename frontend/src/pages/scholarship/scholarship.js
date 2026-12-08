// src/pages/scholarship/scholarship.js
// 홈 화면(장학금 목록)과 장학금 상세 화면 스크립트

import { formatNumber, formatDate, escapeHTML, getUser, goToLogin } from "../../common/common.js"; // 공통 함수 가져오기
import { apiRequest, API_PATHS } from "../../common/api.js"; // 서버 요청 함수 가져오기

// 상태

let currentItems = []; // 화면에 그려진 장학금 목록 (북마크 상태 확인용)
let currentKeyword = ""; // 위쪽 검색창에서 적용한 검색어
let appliedFilters = createEmptyFilters(); // APPLY로 적용한 필터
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

// 필터

// 필터 항목 정보 (value: HTML 체크박스 값, label: 태그에 보여 줄 글자)
// grade: 서버에 보낼 학년 숫자, code: 서버에 보낼 카테고리 코드, min·max: 금액 구간(원, max가 null이면 상한 없음)
// ※ Operator(기관)는 서버에 기관 유형 필터가 없어서 아직 연결하지 않음
const FILTER_GROUPS = [
  {
    name: "grade",
    options: [
      { value: "freshman", label: "Freshman", grade: 1 },
      { value: "sophomore", label: "Sophomore", grade: 2 },
      { value: "junior", label: "Junior", grade: 3 },
      { value: "senior", label: "Senior", grade: 4 },
    ],
  },
  {
    name: "category",
    options: [
      { value: "academic", label: "Academic Excellence", code: "GRADE" },
      { value: "local-talent", label: "Local Talent", code: "REGION" },
      { value: "income-linked", label: "Income-Linked", code: "INCOME" },
      { value: "special-skills", label: "Special Skills", code: "SPECIAL" },
    ],
  },
  {
    name: "amount",
    options: [
      { value: "500000", label: "~ 500,000", min: 0, max: 500000 },
      { value: "1000000", label: "~ 1,000,000", min: 500001, max: 1000000 },
      { value: "3000000", label: "~ 3,000,000", min: 1000001, max: 3000000 },
      { value: "3000001-plus", label: "3,000,001 ~", min: 3000001, max: null },
    ],
  },
  {
    name: "state",
    options: [
      { value: "open", label: "In progress" },
      { value: "closed", label: "End" },
    ],
  },
];

// 아무것도 고르지 않은 필터 만들기 (항목마다 고른 값 배열, word: Filtering 입력창의 단어)
function createEmptyFilters() {
  return { grade: [], category: [], amount: [], state: [], word: "" };
}

// 필터를 하나라도 골랐는지 확인
// selected: 고른 필터
function hasSelectedFilters(selected) {
  return (
    selected.grade.length > 0 ||
    selected.category.length > 0 ||
    selected.amount.length > 0 ||
    selected.state.length > 0 ||
    selected.word !== ""
  );
}

// 필터 항목 정보 찾기 (없으면 null)
// groupName: 항목 이름 (예: "grade"), value: 체크박스 값 (예: "freshman")
function findFilterOption(groupName, value) {
  for (let i = 0; i < FILTER_GROUPS.length; i++) {
    if (FILTER_GROUPS[i].name !== groupName) {
      continue;
    }

    for (let j = 0; j < FILTER_GROUPS[i].options.length; j++) {
      if (FILTER_GROUPS[i].options[j].value === value) {
        return FILTER_GROUPS[i].options[j];
      }
    }
  }

  return null;
}

// 필터 체크박스 요소 찾기 (없으면 null)
function findCheckbox(groupName, value) {
  return document.querySelector(`input[name="${groupName}"][value="${value}"]`);
}

// 체크박스에서 고른 필터 읽기
function readSelectedFilters() {
  const selected = createEmptyFilters();

  for (let i = 0; i < FILTER_GROUPS.length; i++) {
    const group = FILTER_GROUPS[i];

    for (let j = 0; j < group.options.length; j++) {
      const checkbox = findCheckbox(group.name, group.options[j].value);

      if (checkbox !== null && checkbox.checked) {
        selected[group.name][selected[group.name].length] = group.options[j].value;
      }
    }
  }

  const wordInput = document.querySelector("#filter-keyword");

  if (wordInput !== null) {
    selected.word = wordInput.value.trim();
  }

  return selected;
}

// 서버에 보낼 값 만들기 (값이 있는 항목만 넣음: 검색어, 학년, 카테고리, 모집 중)
// keyword: 검색어, selected: 고른 필터
function createListQuery(keyword, selected) {
  const query = {};

  if (keyword !== "") {
    query.keyword = keyword;
  }

  if (selected.grade.length > 0) {
    const grades = [];

    for (let i = 0; i < selected.grade.length; i++) {
      grades[grades.length] = findFilterOption("grade", selected.grade[i]).grade;
    }

    query.grades = grades.join(",");
  }

  if (selected.category.length > 0) {
    const codes = [];

    for (let i = 0; i < selected.category.length; i++) {
      codes[codes.length] = findFilterOption("category", selected.category[i]).code;
    }

    query.categories = codes.join(",");
  }

  // "In progress"만 고르면 서버가 거름 (둘 다 고르면 거르지 않음)
  if (selected.state.includes("open") && !selected.state.includes("closed")) {
    query.recruiting = true;
  }

  return query;
}

// 글자 배열을 검색용 글자로 합치기 (없으면 빈 글자)
function listToText(list) {
  if (list === null || list === undefined) {
    return "";
  }

  return list.join(" ");
}

// 금액이 고른 금액 구간 중 하나에 들어가는지 확인 (금액이 없는 장학금은 false)
// item: 장학금 목록의 항목, selected: 고른 필터
function isInSelectedAmount(item, selected) {
  const won = toWon(item.amount);

  if (won === null) {
    return false;
  }

  for (let i = 0; i < selected.amount.length; i++) {
    const option = findFilterOption("amount", selected.amount[i]);

    if (won >= option.min && (option.max === null || won <= option.max)) {
      return true;
    }
  }

  return false;
}

// 서버가 처리하지 않는 필터(금액, 모집 완료, Filtering 단어)로 목록 거르기
// list: 장학금 목록 (배열), selected: 고른 필터
function applyClientFilters(list, selected) {
  const onlyClosed = selected.state.includes("closed") && !selected.state.includes("open");
  const word = selected.word.toLowerCase();

  return list.filter((item) => {
    if (selected.amount.length > 0 && !isInSelectedAmount(item, selected)) {
      return false;
    }

    // "End"만 고르면 마감일이 지난 장학금만 (마감일이 없으면 제외)
    if (onlyClosed && !(item.dDay !== null && item.dDay !== undefined && item.dDay < 0)) {
      return false;
    }

    const text =
      `${item.name} ${listToText(item.eligibilities)} ${listToText(item.requiredDocuments)}`.toLowerCase();

    if (word !== "" && !text.includes(word)) {
      return false;
    }

    return true;
  });
}

// 선택한 필터 태그 1개를 HTML 문자열로 만들기 (× 버튼 포함)
// id: × 버튼 id, label: 태그에 보여 줄 글자
function createFilterTagHTML(id, label) {
  return `
    <li class="active-filter">
      <span class="active-filter__label">${escapeHTML(label)}</span>
      <button type="button" id="${id}" class="active-filter__remove" aria-label="Remove filter ${escapeHTML(label)}">×</button>
    </li>
  `;
}

// 적용한 필터를 태그로 보여 주고 × 버튼 연결
// selected: 적용한 필터
function renderActiveFilters(selected) {
  const container = document.querySelector("#active-filters");

  if (container === null) {
    return;
  }

  let html = "";

  for (let i = 0; i < FILTER_GROUPS.length; i++) {
    const group = FILTER_GROUPS[i];

    for (let j = 0; j < selected[group.name].length; j++) {
      const value = selected[group.name][j];

      html =
        html +
        createFilterTagHTML(
          `filter-remove-${group.name}-${value}`,
          findFilterOption(group.name, value).label
        );
    }
  }

  if (selected.word !== "") {
    html = html + createFilterTagHTML("filter-remove-word", selected.word);
  }

  container.innerHTML = html;

  // 새로 그린 태그의 × 버튼마다 클릭 연결
  for (let i = 0; i < FILTER_GROUPS.length; i++) {
    const group = FILTER_GROUPS[i];

    for (let j = 0; j < selected[group.name].length; j++) {
      const value = selected[group.name][j];

      document
        .querySelector(`#filter-remove-${group.name}-${value}`)
        .addEventListener("click", () => {
          removeAppliedFilter(group.name, value);
        });
    }
  }

  if (selected.word !== "") {
    document.querySelector("#filter-remove-word").addEventListener("click", () => {
      removeAppliedFilter("word", "");
    });
  }
}

// 적용한 필터 하나 빼기 (체크도 풀고 목록을 다시 보여 줌, 아직 APPLY하지 않은 다른 체크는 그대로 둠)
// groupName: 항목 이름 (단어 필터는 "word"), value: 체크박스 값
async function removeAppliedFilter(groupName, value) {
  if (groupName === "word") {
    const wordInput = document.querySelector("#filter-keyword");

    appliedFilters.word = "";

    if (wordInput !== null) {
      wordInput.value = "";
    }
  } else {
    const checkbox = findCheckbox(groupName, value);

    appliedFilters[groupName] = appliedFilters[groupName].filter((item) => item !== value);

    if (checkbox !== null) {
      checkbox.checked = false;
    }
  }

  renderActiveFilters(appliedFilters);
  await refreshScholarships();
}

// 필터 폼 이벤트 연결 (APPLY를 누르면 고른 필터를 적용)
function bindFilterForm() {
  const filterForm = document.querySelector("#scholarship-filter-form");

  if (filterForm === null) {
    return;
  }

  filterForm.addEventListener("submit", async (event) => {
    event.preventDefault(); // 페이지 새로고침 방지

    appliedFilters = readSelectedFilters();
    renderActiveFilters(appliedFilters);
    await refreshScholarships();
  });
}

// 장학금 목록 불러오기

// 장학금 목록을 서버에서 불러온 뒤 서버가 처리하지 않는 필터를 적용
// keyword: 검색어 (없으면 빈 글자), selected: 적용할 필터
async function fetchScholarshipList(keyword, selected) {
  const result = await apiRequest("GET", API_PATHS.scholarships, {
    query: createListQuery(keyword, selected),
  });

  return applyClientFilters(result.items, selected);
}

// 검색어와 필터에 맞는 장학금 보여 주기 (결과가 없으면 안내 문구와 추천 목록 표시)
async function showScholarships() {
  const emptyMessage = document.querySelector("#scholarship-empty-message");
  const result = await fetchScholarshipList(currentKeyword, appliedFilters);

  if (result.length === 0) {
    let recommended = result;

    // 추천 목록 (추천 기준이 정해지기 전까지는 검색어·필터 없는 전체 목록)
    if (currentKeyword !== "" || hasSelectedFilters(appliedFilters)) {
      recommended = await fetchScholarshipList("", createEmptyFilters());
    }

    renderList(recommended);
    emptyMessage.hidden = false;
    return;
  }

  renderList(result);
  emptyMessage.hidden = true;
}

// 장학금 목록 보여 주기 (실패하면 목록 자리에 오류 문구)
async function refreshScholarships() {
  try {
    await showScholarships();
  } catch (err) {
    document.querySelector("#scholarship-list").textContent = err.message;
  }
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

    currentKeyword = keywordInput.value.trim();
    await refreshScholarships();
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

  // 브라우저가 새로고침 때 되살린 체크 상태도 적용된 것으로 맞춤
  appliedFilters = readSelectedFilters();
  renderActiveFilters(appliedFilters);

  try {
    await showScholarships();
    bindSearchForm();
    bindFilterForm();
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
