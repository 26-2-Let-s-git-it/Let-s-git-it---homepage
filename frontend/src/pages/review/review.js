// src/pages/review/review.js
// 후기 게시판 화면 스크립트 (후기 목록, 후기 상세, 댓글, 후기 작성)

import { getUser, formatDate, formatNumber, escapeHTML, goToLogin } from "../../common/common.js";
import { apiRequest, API_PATHS } from "../../common/api.js";

// 상태

let currentPage = 1; // 현재 페이지 번호
let currentKeyword = ""; // 현재 검색어 (장학금 이름)
let currentScholarship = null; // 주소(?scholarship=12)로 받은 장학금 id (없으면 null)
let pendingDeleteAction = null; // 삭제 확인 모달에서 "YES"를 누르면 실행할 동작 (없으면 null)
let editingCommentIds = []; // 지금 수정 중인 댓글 id 목록
let editingReviewId = null; // 지금 수정 중인 후기 id (새로 쓰는 중이면 null)

const REVIEW_LIST_PAGE = "/src/pages/review/list.html"; // 후기 목록 페이지 경로
const REVIEW_WRITE_PAGE = "/src/pages/review/write.html"; // 후기 작성(수정) 페이지 경로
const COMMENT_MAX_LENGTH = 1000; // 댓글 최대 글자 수
const REVIEW_DETAIL_PAGE = "/src/pages/review/detail.html"; // 후기 상세 페이지 경로
const TITLE_MAX_LENGTH = 100; // 후기 제목 최대 글자 수
const CONTENT_MAX_LENGTH = 5000; // 후기 내용 최대 글자 수
const QUALIFICATION_MAX_LENGTH = 500; // 지원 자격/스펙 최대 글자 수
const AMOUNT_MAX_DIGITS = 12; // 장학금액 최대 자릿수
const WRITE_ERROR_NAMES = [
  "title",
  "scholarship",
  "application-date",
  "qualification",
  "amount",
  "content",
]; // 오류 문구(#review-이름-error)가 있는 입력 항목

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
    query.scholarshipId = currentScholarship;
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

// 글자 표시 (값이 없거나 비어 있으면 "-")
// text: 표시할 글자 (null일 수 있음)
function createTextOrDash(text) {
  if (text === null || text === undefined || text === "") {
    return "-";
  }

  return text;
}

// 금액 표시 (원 단위, 값이 없으면 "-")
function createAmountText(amount) {
  if (amount === null || amount === undefined) {
    return "-";
  }

  return `₩${formatNumber(amount)}`;
}

// 사용자가 쓴 글을 화면용 HTML로 바꾸기 (특수문자는 안전하게 바꾸고, 줄바꿈은 <br>로 표시)
// text: 사용자가 쓴 글
function convertLineBreaks(text) {
  const safeText = escapeHTML(text);
  let html = "";

  for (let i = 0; i < safeText.length; i++) {
    if (safeText[i] === "\n") {
      html = html + "<br>";
    } else if (safeText[i] !== "\r") {
      html = html + safeText[i];
    }
  }

  return html;
}

// 사용자가 쓴 글을 문단 HTML로 바꾸기
// text: 사용자가 쓴 글
function createParagraphHTML(text) {
  return `<p>${convertLineBreaks(text)}</p>`;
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
  document.querySelector("#review-qualification").textContent = createTextOrDash(
    review.applicantQualification
  );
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

  // NO를 누르면 대기 중인 삭제 동작을 비움 (모달은 HTML 폼이 닫음)
  const cancelButton = document.querySelector("#review-delete-cancel");

  if (cancelButton !== null) {
    cancelButton.addEventListener("click", () => {
      pendingDeleteAction = null;
    });
  }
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

// 댓글

// 댓글에 보여 줄 날짜 고르기 (수정된 댓글은 작성일 대신 수정일)
// comment: 댓글 응답 객체
function getCommentDate(comment) {
  if (comment.updatedAt !== comment.createdAt) {
    return comment.updatedAt;
  }

  return comment.createdAt;
}

// hidden 속성 글자 만들기 (숨길 때만 " hidden")
// hidden: 숨길지 여부 (true 또는 false)
function getHiddenAttribute(hidden) {
  if (hidden) {
    return " hidden";
  }

  return "";
}

// 댓글 1개를 HTML 문자열로 만들기 (수정, 삭제 버튼은 내가 쓴 댓글에만 보임)
// comment: 댓글 응답 객체 ({ id, authorNickname, content, isMine, createdAt, updatedAt })
function createCommentHTML(comment) {
  const date = getCommentDate(comment);

  return `
    <article class="review-comment">
      <header class="review-comment__header">
        <span class="review-comment__nickname">${escapeHTML(comment.authorNickname)}</span>

        <div class="review-comment__actions"${getHiddenAttribute(!comment.isMine)}>
          <button type="button" id="comment-edit-${comment.id}" class="review-comment__edit">EDIT</button>
          <button type="button" id="comment-delete-${comment.id}" class="review-comment__delete">DELETE</button>
        </div>
      </header>

      <p class="review-comment__body" id="comment-body-${comment.id}">${convertLineBreaks(comment.content)}</p>

      <div class="review-comment__meta">
        <span>DATE</span>
        <time class="review-comment__date" datetime="${escapeHTML(date)}">${formatDate(date)}</time>
      </div>
    </article>
  `;
}

// 댓글 목록 화면 그리기 (HTML의 예시 댓글은 지워지고, 내 댓글의 수정·삭제 버튼이 연결됨)
// reviewId: 후기 id, comments: 댓글 배열
function renderComments(reviewId, comments) {
  document.querySelector("#review-comment-list").innerHTML = comments
    .map((comment) => createCommentHTML(comment))
    .join("");

  // 목록을 새로 그렸으니 수정 중이던 댓글은 없음
  editingCommentIds = [];
  bindCommentButtons(reviewId, comments);
}

// 댓글을 서버에서 불러와 화면에 그리기 (실패해도 후기 내용은 그대로 보여 줌)
// reviewId: 후기 id
async function loadComments(reviewId) {
  const listElement = document.querySelector("#review-comment-list");

  if (listElement === null) {
    return;
  }

  try {
    const result = await apiRequest("GET", API_PATHS.comments(reviewId));

    renderComments(reviewId, result.items);
  } catch (err) {
    listElement.textContent = err.message;
  }
}

// 댓글 내용 검사 (문제가 있으면 안내 문구, 없으면 빈 글자)
// content: 앞뒤 공백을 지운 댓글 내용
function getCommentContentError(content) {
  if (content === "") {
    return "댓글 내용을 입력해 주세요.";
  }

  if (content.length > COMMENT_MAX_LENGTH) {
    return `댓글은 ${COMMENT_MAX_LENGTH}자까지 쓸 수 있습니다.`;
  }

  return "";
}

// 댓글 입력창 표시 (로그인 전에도 보이고, 등록할 때 로그인 여부를 확인함)
function renderCommentForm() {
  const form = document.querySelector("#review-comment-form");

  if (form === null) {
    return;
  }

  form.hidden = false;
}

// 댓글 등록 폼 이벤트 연결 (등록하면 댓글 목록을 다시 불러옴)
// reviewId: 후기 id
function bindCommentForm(reviewId) {
  const form = document.querySelector("#review-comment-form");
  const input = document.querySelector("#review-comment-input");
  const addButton = document.querySelector("#review-comment-add");

  if (form === null || input === null || addButton === null) {
    return;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault(); // 페이지 새로고침 방지

    // 로그인하지 않았으면 로그인 페이지로 이동
    if (getUser() === null) {
      alert("로그인이 필요합니다.");
      goToLogin();
      return;
    }

    // 등록 중에는 다시 등록하지 않음
    if (addButton.disabled) {
      return;
    }

    const content = input.value.trim();
    const contentError = getCommentContentError(content);

    if (contentError !== "") {
      alert(contentError);
      return;
    }

    addButton.disabled = true;

    try {
      await apiRequest("POST", API_PATHS.comments(reviewId), { body: { content: content } });
    } catch (err) {
      addButton.disabled = false;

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

    input.value = "";
    addButton.disabled = false;

    await loadComments(reviewId);
  });
}

// 댓글 수정 입력칸 닫기 (원래 댓글 내용을 다시 보여 줌)
// comment: 댓글 응답 객체
function cancelCommentEdit(comment) {
  editingCommentIds = editingCommentIds.filter((id) => id !== comment.id);
  document.querySelector(`#comment-body-${comment.id}`).innerHTML = convertLineBreaks(
    comment.content
  );
}

// 수정한 댓글 저장 (성공하면 댓글 목록을 다시 불러옴)
// reviewId: 후기 id, comment: 댓글 응답 객체
async function saveComment(reviewId, comment) {
  const input = document.querySelector(`#comment-edit-input-${comment.id}`);
  const saveButton = document.querySelector(`#comment-save-${comment.id}`);

  // 저장 중에는 다시 저장하지 않음
  if (saveButton.disabled) {
    return;
  }

  const content = input.value.trim();
  const contentError = getCommentContentError(content);

  if (contentError !== "") {
    alert(contentError);
    return;
  }

  saveButton.disabled = true;

  try {
    await apiRequest("PATCH", API_PATHS.comment(reviewId, comment.id), {
      body: { content: content },
    });
  } catch (err) {
    saveButton.disabled = false;

    // 로그인이 만료되었으면 로그인 페이지로 이동
    if (err.status === 401) {
      goToLogin();
      return;
    }

    alert(err.message);

    // 이미 지워진 댓글이라면 목록을 새로 불러옴
    if (err.status === 404) {
      await loadComments(reviewId);
    }

    return;
  }

  await loadComments(reviewId);
}

// 댓글 수정 입력칸 열기 (댓글 내용 자리에 입력칸과 SAVE, CANCEL 버튼 표시)
// reviewId: 후기 id, comment: 댓글 응답 객체
function startCommentEdit(reviewId, comment) {
  // 이미 수정 중이면 입력 중인 내용을 지우지 않음
  if (editingCommentIds.includes(comment.id)) {
    return;
  }

  editingCommentIds[editingCommentIds.length] = comment.id;

  document.querySelector(`#comment-body-${comment.id}`).innerHTML = `
    <textarea id="comment-edit-input-${comment.id}" class="review-comment__input" aria-label="Edit comment"></textarea>
    <button type="button" id="comment-save-${comment.id}" class="review-comment__save">SAVE</button>
    <button type="button" id="comment-cancel-${comment.id}" class="review-comment__cancel">CANCEL</button>
  `;

  // 내용은 HTML이 아니라 값으로 넣어서 특수문자가 그대로 보이게 함
  document.querySelector(`#comment-edit-input-${comment.id}`).value = comment.content;

  document.querySelector(`#comment-save-${comment.id}`).addEventListener("click", () => {
    saveComment(reviewId, comment);
  });

  document.querySelector(`#comment-cancel-${comment.id}`).addEventListener("click", () => {
    cancelCommentEdit(comment);
  });
}

// 댓글 삭제 (성공하면 댓글 목록을 다시 불러옴)
// reviewId: 후기 id, commentId: 삭제할 댓글 id
async function deleteComment(reviewId, commentId) {
  try {
    await apiRequest("DELETE", API_PATHS.comment(reviewId, commentId));
  } catch (err) {
    // 로그인이 만료되었으면 로그인 페이지로 이동
    if (err.status === 401) {
      goToLogin();
      return;
    }

    alert(err.message);

    // 이미 지워진 댓글이라면 목록을 새로 불러옴
    if (err.status === 404) {
      await loadComments(reviewId);
    }

    return;
  }

  await loadComments(reviewId);
}

// 내가 쓴 댓글의 수정, 삭제 버튼 연결
// reviewId: 후기 id, comments: 댓글 배열
function bindCommentButtons(reviewId, comments) {
  for (let i = 0; i < comments.length; i++) {
    const comment = comments[i];

    if (!comment.isMine) {
      continue;
    }

    document.querySelector(`#comment-edit-${comment.id}`).addEventListener("click", () => {
      startCommentEdit(reviewId, comment);
    });

    document.querySelector(`#comment-delete-${comment.id}`).addEventListener("click", () => {
      openDeleteDialog(() => deleteComment(reviewId, comment.id));
    });
  }
}

// 후기 작성, 수정

// 숫자(0~9)로만 이루어진 글자인지 확인 (빈 글자는 false)
// text: 확인할 글자
function isDigits(text) {
  if (text.length === 0) {
    return false;
  }

  for (let i = 0; i < text.length; i++) {
    if (text[i] < "0" || text[i] > "9") {
      return false;
    }
  }

  return true;
}

// 지원일이 "2026-08" 형식(년-월)인지 확인
// text: 확인할 글자
function isMonthText(text) {
  if (text.length !== 7 || text[4] !== "-") {
    return false;
  }

  const year = text[0] + text[1] + text[2] + text[3];
  const month = text[5] + text[6];

  if (!isDigits(year) || !isDigits(month)) {
    return false;
  }

  return month * 1 >= 1 && month * 1 <= 12;
}

// 입력창에 쓴 값 읽기 (글자 입력은 앞뒤 공백을 지움)
function readWriteForm() {
  return {
    title: document.querySelector("#review-title").value.trim(),
    scholarshipId: document.querySelector("#review-scholarship").value,
    appliedDate: document.querySelector("#review-application-date").value,
    applicantQualification: document.querySelector("#review-qualification").value.trim(),
    amountText: document.querySelector("#review-amount").value.trim(),
    content: document.querySelector("#review-content").value.trim(),
  };
}

// 잘못 입력한 항목 찾기 (항목 이름 배열, 문제가 없으면 빈 배열)
// values: readWriteForm()이 읽은 값
// needScholarship: 장학금 선택이 필요하면 true (새로 쓸 때만, 수정할 때는 장학금을 바꾸지 않음)
function findWriteErrors(values, needScholarship) {
  const errors = [];

  if (values.title === "") {
    errors[errors.length] = "title";
  }

  if (needScholarship && values.scholarshipId === "") {
    errors[errors.length] = "scholarship";
  }

  if (!isMonthText(values.appliedDate)) {
    errors[errors.length] = "application-date";
  }

  if (values.applicantQualification === "") {
    errors[errors.length] = "qualification";
  }

  if (!isDigits(values.amountText) || values.amountText.length > AMOUNT_MAX_DIGITS) {
    errors[errors.length] = "amount";
  }

  if (values.content === "") {
    errors[errors.length] = "content";
  }

  return errors;
}

// 오류 문구 표시 (errors에 있는 항목만 보이고 나머지는 숨김)
// errors: 잘못 입력한 항목 이름 배열
function renderWriteErrors(errors) {
  for (let i = 0; i < WRITE_ERROR_NAMES.length; i++) {
    const element = document.querySelector(`#review-${WRITE_ERROR_NAMES[i]}-error`);

    if (element !== null) {
      element.hidden = !errors.includes(WRITE_ERROR_NAMES[i]);
    }
  }
}

// 글자 수가 너무 많으면 안내 문구 돌려주기 (문제가 없으면 빈 글자)
// values: readWriteForm()이 읽은 값
function getWriteLengthError(values) {
  if (values.title.length > TITLE_MAX_LENGTH) {
    return `제목은 ${TITLE_MAX_LENGTH}자까지 쓸 수 있습니다.`;
  }

  if (values.applicantQualification.length > QUALIFICATION_MAX_LENGTH) {
    return `지원 자격은 ${QUALIFICATION_MAX_LENGTH}자까지 쓸 수 있습니다.`;
  }

  if (values.content.length > CONTENT_MAX_LENGTH) {
    return `후기 내용은 ${CONTENT_MAX_LENGTH}자까지 쓸 수 있습니다.`;
  }

  return "";
}

// 장학금 선택 목록 채우기 (새로 쓸 때: 서버의 장학금 이름 목록)
async function fillScholarshipSelect() {
  const result = await apiRequest("GET", API_PATHS.scholarshipNames);
  const options = result.items
    .map((item) => `<option value="${item.id}">${escapeHTML(item.name)}</option>`)
    .join("");

  document.querySelector("#review-scholarship").innerHTML =
    `<option value="" disabled selected>SELECT</option>${options}`;
}

// 입력창에 넣을 글자 만들기 (값이 없으면 빈 글자)
// value: 서버가 준 값 (null일 수 있음)
function createInputText(value) {
  if (value === null || value === undefined) {
    return "";
  }

  return `${value}`;
}

// 수정할 후기의 기존 내용을 입력창에 채우기 (장학금은 바꿀 수 없어서 선택지를 하나만 둠)
// review: 후기 상세 응답 객체
function fillWriteForm(review) {
  let scholarshipValue = "";

  if (review.scholarshipId !== null) {
    scholarshipValue = review.scholarshipId;
  }

  document.querySelector("#review-title").value = review.title;
  document.querySelector("#review-scholarship").innerHTML =
    `<option value="${scholarshipValue}" selected>${escapeHTML(review.scholarshipName)}</option>`;
  document.querySelector("#review-application-date").value = review.appliedDate;
  document.querySelector("#review-qualification").value = createInputText(
    review.applicantQualification
  );
  document.querySelector("#review-amount").value = createInputText(review.receivedAmount);
  document.querySelector("#review-content").value = review.content;
}

// 후기를 서버에 저장하고 후기 id 돌려주기 (새로 쓰면 등록, 수정 중이면 수정)
// values: readWriteForm()이 읽은 값
async function saveReview(values) {
  const body = {
    title: values.title,
    appliedDate: values.appliedDate,
    applicantQualification: values.applicantQualification,
    receivedAmount: values.amountText * 1,
    content: values.content,
  };

  if (editingReviewId !== null) {
    await apiRequest("PATCH", API_PATHS.review(editingReviewId), { body: body });

    return editingReviewId;
  }

  body.scholarshipId = values.scholarshipId * 1;

  const review = await apiRequest("POST", API_PATHS.reviews, { body: body });

  return review.id;
}

// 후기 작성 폼 이벤트 연결 (저장하면 후기 상세 페이지로 이동)
function bindWriteForm() {
  const form = document.querySelector("#review-write-form");
  const submitButton = document.querySelector("#review-submit-button");

  if (form === null || submitButton === null) {
    return;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault(); // 페이지 새로고침 방지

    // 저장 중에는 다시 저장하지 않음
    if (submitButton.disabled) {
      return;
    }

    const values = readWriteForm();
    const errors = findWriteErrors(values, editingReviewId === null);

    renderWriteErrors(errors);

    if (errors.length > 0) {
      return;
    }

    const lengthError = getWriteLengthError(values);

    if (lengthError !== "") {
      alert(lengthError);
      return;
    }

    submitButton.disabled = true;

    let reviewId;

    try {
      reviewId = await saveReview(values);
    } catch (err) {
      submitButton.disabled = false;

      // 로그인이 만료되었으면 로그인 페이지로 이동
      if (err.status === 401) {
        goToLogin();
        return;
      }

      alert(err.message);

      // 수정하려던 후기가 이미 지워졌다면 목록으로 이동
      if (editingReviewId !== null && err.code === "REVIEW_NOT_FOUND") {
        location.href = REVIEW_LIST_PAGE;
      }

      return;
    }

    location.href = `${REVIEW_DETAIL_PAGE}?id=${reviewId}`;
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
    renderCommentForm();
    bindCommentForm(review.id);
    await loadComments(review.id);
  } catch (err) {
    showReviewDetailError();
  }
}

// 시작
// 후기 작성 화면 초기화 (주소에 ?id=가 있으면 그 후기를 수정하는 화면)
async function initReviewWritePage() {
  // 로그인한 사용자만 후기를 쓸 수 있음
  if (getUser() === null) {
    goToLogin();
    return;
  }

  const rawId = new URLSearchParams(location.search).get("id");
  const id = getReviewIdFromUrl();

  // 주소에 id가 있는데 올바르지 않으면 수정할 후기가 없는 것
  if (rawId !== null && id === null) {
    alert("수정할 후기를 찾을 수 없습니다.");
    location.href = REVIEW_LIST_PAGE;
    return;
  }

  try {
    if (id === null) {
      await fillScholarshipSelect();
    } else {
      const review = await apiRequest("GET", API_PATHS.review(id));

      // 요청하는 동안 로그인이 만료되었다면 로그인 페이지로 이동
      if (getUser() === null) {
        goToLogin();
        return;
      }

      if (!review.isMine) {
        alert("본인이 쓴 글만 수정할 수 있습니다.");
        location.href = `${REVIEW_DETAIL_PAGE}?id=${id}`;
        return;
      }

      editingReviewId = review.id;
      fillWriteForm(review);
    }
  } catch (err) {
    alert(err.message);

    // 수정하려던 후기를 못 불러오면 목록으로 이동
    if (id !== null) {
      location.href = REVIEW_LIST_PAGE;
    }

    return;
  }

  bindWriteForm();
}

// 현재 페이지에 맞는 화면만 시작 (목록: 후기 목록, 상세: 후기 상세, 작성: 후기 작성·수정)
if (document.querySelector("#review-list") !== null) {
  initReviewListPage();
}

if (document.querySelector("#review-detail-content") !== null) {
  initReviewDetailPage();
}

if (document.querySelector("#review-write-form") !== null) {
  initReviewWritePage();
}
