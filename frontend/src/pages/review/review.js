// src/pages/review/review.js
// 후기 게시판 화면 스크립트 (후기 목록, 후기 상세)

import { getUser, formatDate, formatNumber, escapeHTML, goToLogin } from "../../common/common.js";
import { apiRequest, API_PATHS } from "../../common/api.js";

// 상태

let currentPage = 1; // 현재 페이지 번호
let currentKeyword = ""; // 현재 검색어 (장학금 이름)
let currentScholarship = null; // 주소(?scholarship=12)로 받은 장학금 id (없으면 null)
let pendingDeleteAction = null; // 삭제 확인 모달에서 "YES"를 누르면 실행할 동작 (없으면 null)

const REVIEW_LIST_PAGE = "/src/pages/review/list.html"; // 후기 목록 페이지 경로
const REVIEW_WRITE_PAGE = "/src/pages/review/write.html"; // 후기 작성(수정) 페이지 경로

// 후기 목록

// 후기 1개를 목록 항목 HTML 문자열로 만들기
// item: 후기 목록의 항목 ({ id, title, scholarshipName, contentPreview, authorNickname, createdAt })
function createReviewItemHTML(item) {
  return `
    <article class="review-item">
      <h2 class="review-item__title">
        <a href="/src/pages/review/detail.html?id=${item.id}" class="review-item__link">
          ${escapeHTML(item.title)}
        </a>
      </h2>

      <p class="review-item__scholarship">${escapeHTML(item.scholarshipName)}</p>
      <p class="review-item__preview">${escapeHTML(item.contentPreview)}</p>

      <div class="review-item__meta">
        <span class="review-item__nickname">${escapeHTML(item.authorNickname)}</span>

        <time class="review-item__date" datetime="${escapeHTML(item.createdAt)}">${formatDate(item.createdAt)}</time>
      </div>
    </article>
  `;
}

// 페이지 번호 버튼과 이전/다음 버튼 그리기 (현재 페이지 주변 최대 5개 번호만 표시)
// page: 현재 페이지 번호, totalPages: 전체 페이지 수
function renderPagination(page, totalPages) {
  const numbers = document.querySelector("#review-page-numbers");
  const prevButton = document.querySelector("#review-prev-page");
  const nextButton = document.querySelector("#review-next-page");

  // 결과가 없어도 1페이지는 보여 줌
  let lastPage = totalPages * 1;

  if (!(lastPage >= 1)) {
    lastPage = 1;
  }

  let first = page - 2;

  if (first < 1) {
    first = 1;
  }

  let last = first + 4;

  if (last > lastPage) {
    last = lastPage;
    first = last - 4;

    if (first < 1) {
      first = 1;
    }
  }

  let html = "";

  for (let number = first; number <= last; number++) {
    if (number === page) {
      html =
        html +
        `<button type="button" id="review-page-${number}" class="review-pagination__number" aria-current="page">${number}</button>`;
    } else {
      html =
        html +
        `<button type="button" id="review-page-${number}" class="review-pagination__number">${number}</button>`;
    }
  }

  numbers.innerHTML = html;

  // 새로 그린 번호 버튼마다 클릭 연결
  for (let number = first; number <= last; number++) {
    document.querySelector(`#review-page-${number}`).addEventListener("click", () => {
      loadReviewList(number);
    });
  }

  prevButton.disabled = page <= 1;
  nextButton.disabled = page >= lastPage;
}

// 후기 목록을 서버에서 불러와 화면에 그리기
// page: 보여 줄 페이지 번호
async function loadReviewList(page) {
  const listElement = document.querySelector("#review-list");
  const emptyMessage = document.querySelector("#review-empty-message");

  // 서버에 보낼 값 (값이 있는 항목만 넣음)
  const query = { page: page };

  if (currentKeyword !== "") {
    query.keyword = currentKeyword;
  }

  if (currentScholarship !== null) {
    query.scholarship = currentScholarship;
  }

  try {
    const result = await apiRequest("GET", API_PATHS.reviews, { query: query });

    // 지워진 글 때문에 없는 페이지가 되었다면 1페이지부터 다시 보여 줌
    if (result.items.length === 0 && page > 1) {
      await loadReviewList(1);
      return;
    }

    currentPage = page;
    listElement.innerHTML = result.items.map((item) => createReviewItemHTML(item)).join("");
    emptyMessage.hidden = result.items.length > 0;
    renderPagination(currentPage, result.totalPages);
  } catch (err) {
    listElement.textContent = err.message;
    emptyMessage.hidden = true;
  }
}

// 글쓰기 링크 표시 (로그인한 사용자에게만 보임)
function renderWriteLink() {
  const writeLink = document.querySelector("#review-write-link");

  writeLink.hidden = getUser() === null;
}

// 주소(?scholarship=12)에서 장학금 id 읽기 (장학금 상세의 "후기 보러가기"로 들어온 경우)
function readScholarshipFromUrl() {
  const params = new URLSearchParams(location.search);
  const scholarship = params.get("scholarship");

  if (scholarship !== null && scholarship !== "") {
    currentScholarship = scholarship;
  }
}

// 검색 폼 이벤트 연결 (검색하면 1페이지부터 다시 보여 줌)
function bindSearchForm() {
  const searchForm = document.querySelector("#review-search-form");
  const keywordInput = document.querySelector("#review-keyword");

  searchForm.addEventListener("submit", (event) => {
    event.preventDefault(); // 페이지 새로고침 방지

    currentKeyword = keywordInput.value.trim();
    loadReviewList(1);
  });
}

// 이전/다음 버튼 클릭 이벤트 연결
function bindPageButtons() {
  document.querySelector("#review-prev-page").addEventListener("click", () => {
    loadReviewList(currentPage - 1);
  });

  document.querySelector("#review-next-page").addEventListener("click", () => {
    loadReviewList(currentPage + 1);
  });
}

// 후기 상세

// 주소(?id=3)에서 후기 id 읽기 (없거나 숫자가 아니면 null)
function getReviewIdFromUrl() {
  const params = new URLSearchParams(location.search);
  const id = params.get("id");

  if (id === null || id === "") {
    return null;
  }

  // 숫자만 있는 경우만 사용 (다른 주소로 요청이 바뀌는 것 방지)
  for (let i = 0; i < id.length; i++) {
    if (id[i] < "0" || id[i] > "9") {
      return null;
    }
  }

  return id;
}

// 금액 표시 (원 단위, 값이 없으면 "-")
function createAmountText(amount) {
  if (amount === null || amount === undefined) {
    return "-";
  }

  return `₩${formatNumber(amount)}`;
}

// 사용자가 쓴 글을 문단 HTML로 바꾸기 (특수문자는 안전하게 바꾸고, 줄바꿈은 <br>로 표시)
// text: 사용자가 쓴 글
function createParagraphHTML(text) {
  const safeText = escapeHTML(text);
  let html = "";

  for (let i = 0; i < safeText.length; i++) {
    if (safeText[i] === "\n") {
      html = html + "<br>";
    } else if (safeText[i] !== "\r") {
      html = html + safeText[i];
    }
  }

  return `<p>${html}</p>`;
}

// 시간 요소에 날짜 표시 (화면에는 2026.11.18, datetime 속성에는 원래 값)
// selector: time 요소 선택자, dateText: 날짜 글자 (예: "2026-11-18T21:10:02+09:00")
function renderDate(selector, dateText) {
  const element = document.querySelector(selector);

  element.textContent = formatDate(dateText);
  element.setAttribute("datetime", dateText);
}

// 후기 상세 화면 그리기
// review: 후기 상세 응답 객체
function renderReviewDetail(review) {
  document.querySelector("#review-post-title").textContent = review.title;
  document.querySelector("#review-post-nickname").textContent = review.authorNickname;
  renderDate("#review-created-date", review.createdAt);

  // 수정된 글이면 수정 날짜도 표시
  const isEdited = review.updatedAt !== review.createdAt;

  document.querySelector("#review-edited-info").hidden = !isEdited;

  if (isEdited) {
    renderDate("#review-edited-date", review.updatedAt);
  }

  // 내가 쓴 글이면 수정, 삭제 버튼 표시
  document.querySelector("#review-post-actions").hidden = !review.isMine;

  document.querySelector("#review-scholarship-name").textContent = review.scholarshipName;
  renderDate("#review-application-date", review.appliedDate);
  document.querySelector("#review-qualification").textContent = review.applicantQualification;
  document.querySelector("#review-amount").textContent = createAmountText(review.receivedAmount);
  document.querySelector("#review-post-body").innerHTML = createParagraphHTML(review.content);
}

// 후기 상세 화면 오류 표시 (후기가 없거나 불러오지 못했을 때)
function showReviewDetailError() {
  document.querySelector("#review-detail-error").hidden = false;
  document.querySelector("#review-detail-content").hidden = true;
}

// 후기 삭제, 수정

// 삭제 확인 모달 열기 (후기 삭제와 댓글 삭제에서 함께 사용)
// action: "YES"를 눌렀을 때 실행할 함수
function openDeleteDialog(action) {
  const dialog = document.querySelector("#review-delete-dialog");

  if (dialog === null) {
    return;
  }

  pendingDeleteAction = action;
  dialog.showModal();
}

// 삭제 확인 모달의 YES 버튼 연결 (NO 버튼은 HTML 폼이 모달을 닫음)
function bindDeleteDialog() {
  const dialog = document.querySelector("#review-delete-dialog");
  const confirmButton = document.querySelector("#review-delete-confirm");

  if (dialog === null || confirmButton === null) {
    return;
  }

  confirmButton.addEventListener("click", async () => {
    if (pendingDeleteAction === null) {
      return;
    }

    // 두 번 눌러도 한 번만 실행되도록 먼저 비움
    const action = pendingDeleteAction;

    pendingDeleteAction = null;
    dialog.close();

    await action();
  });
}

// 후기 삭제 (성공하면 목록 페이지로 이동)
// reviewId: 삭제할 후기 id
async function deleteReview(reviewId) {
  try {
    await apiRequest("DELETE", API_PATHS.review(reviewId));
  } catch (err) {
    // 로그인이 만료되었으면 로그인 페이지로 이동
    if (err.status === 401) {
      goToLogin();
      return;
    }

    alert(err.message);

    // 이미 지워진 후기라면 목록으로 이동
    if (err.status === 404) {
      location.href = REVIEW_LIST_PAGE;
    }

    return;
  }

  alert("글이 삭제되었습니다.");
  location.href = REVIEW_LIST_PAGE;
}

// 후기 수정, 삭제 버튼 연결 (내가 쓴 글에만 보이는 버튼)
// review: 후기 상세 응답 객체
function bindReviewActions(review) {
  if (!review.isMine) {
    return;
  }

  document.querySelector("#review-edit-button").addEventListener("click", () => {
    location.href = `${REVIEW_WRITE_PAGE}?id=${review.id}`;
  });

  document.querySelector("#review-delete-button").addEventListener("click", () => {
    openDeleteDialog(() => deleteReview(review.id));
  });
}

// 시작
// 후기 목록 화면 초기화
async function initReviewListPage() {
  readScholarshipFromUrl();
  renderWriteLink();
  bindSearchForm();
  bindPageButtons();

  await loadReviewList(1);
}

// 시작
// 후기 상세 화면 초기화
async function initReviewDetailPage() {
  const id = getReviewIdFromUrl();

  if (id === null) {
    showReviewDetailError();
    return;
  }

  try {
    const review = await apiRequest("GET", API_PATHS.review(id));

    renderReviewDetail(review);
    bindReviewActions(review);
    bindDeleteDialog();
  } catch (err) {
    showReviewDetailError();
  }
}

// 현재 페이지에 맞는 화면만 시작 (목록: 후기 목록, 상세: 후기 상세)
if (document.querySelector("#review-list") !== null) {
  initReviewListPage();
}

if (document.querySelector("#review-detail-content") !== null) {
  initReviewDetailPage();
}
