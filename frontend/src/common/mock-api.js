// src/common/mock-api.js
// 가짜 서버 (백엔드가 준비되기 전까지 api.js가 사용하고, 준비되면 이 파일은 삭제)
// 서버 명세와 같은 모양으로 응답하고, 기본 데이터는 src/assets/data의 JSON 파일에서 읽어 localStorage에 보관

import { getUser, getAccessToken, fetchJSON } from "./common.js";

// 설정

const MOCK_KEY = "scholarMap:mock"; // 가짜 서버 데이터를 보관할 때 사용할 키
const MOCK_VERSION = 2; // 기본 데이터 구조가 바뀌면 숫자를 올림 (저장된 옛 데이터를 새로 만들기 위함)
const PAGE_SIZE = 10; // 후기 목록 한 페이지 개수
const MOCK_TODAY = "2026-11-30"; // 가짜 서버의 오늘 날짜 (진짜 서버는 실제 날짜로 계산)
const INVALID_INPUT_MESSAGE = "입력값이 올바르지 않습니다."; // 입력 오류 메시지

// 장학금 카테고리 코드와 데이터(JSON)에 적힌 이름 (명세에는 GRADE, INCOME만 있어서 REGION, SPECIAL은 가정한 코드)
const CATEGORY_LABELS = { GRADE: "성적", INCOME: "소득", REGION: "지역", SPECIAL: "특기" };

// 응답 만들기

// status: 상태 코드, data: 서버가 보내는 내용 (없으면 null)
function respond(status, data) {
  return { status: status, data: data };
}

// 오류 응답 만들기
// code: 오류 코드 (예: "REVIEW_NOT_FOUND"), message: 오류 메시지
function fail(status, code, message) {
  return respond(status, { code: code, message: message });
}

// 데이터 보관

// 목록에서 가장 큰 id 찾기
// list: id가 있는 객체 배열
function findMaxId(list) {
  let max = 0;

  for (let i = 0; i < list.length; i++) {
    if (list[i].id > max) {
      max = list[i].id;
    }
  }

  return max;
}

// 처음 한 번만 만드는 기본 데이터 (src/assets/data의 JSON 파일 사용)
async function createSeedData() {
  const scholarships = await fetchJSON("scholarships.json");
  const reviews = await fetchJSON("reviews.json");
  const comments = await fetchJSON("comments.json");

  return {
    version: MOCK_VERSION,
    scholarships: scholarships,
    reviews: reviews,
    comments: comments,
    bookmarks: [{ userId: 1, scholarshipId: 15 }], // 테스트 사용자(id 1)가 이화복지장학금을 북마크해 둔 상태
    nextReviewId: findMaxId(reviews) + 1,
    nextCommentId: findMaxId(comments) + 1,
    clock: 0,
  };
}

// 가짜 서버 데이터 불러오기 (없거나 옛 구조면 JSON 파일로 새로 만들어 저장)
async function loadData() {
  try {
    const saved = localStorage.getItem(MOCK_KEY);

    if (saved !== null) {
      const parsed = JSON.parse(saved);

      if (parsed.version === MOCK_VERSION) {
        return parsed;
      }
    }
  } catch (err) {
    // 저장된 값이 깨졌으면 기본 데이터로 다시 시작
  }

  const data = await createSeedData();
  saveData(data);

  return data;
}

// 가짜 서버 데이터 저장
// data: 가짜 서버 데이터 객체
function saveData(data) {
  localStorage.setItem(MOCK_KEY, JSON.stringify(data));
}

// 숫자를 두 자리 글자로 바꾸기 (예: 5 → "05")
function pad2(number) {
  if (number < 10) {
    return `0${number}`;
  }

  return `${number}`;
}

// 현재 시각 글자 만들기 (진짜 시계 대신 호출할 때마다 1초씩 늘어나는 가짜 시계)
// data: 가짜 서버 데이터 객체
function now(data) {
  data.clock = data.clock + 1;

  const second = data.clock % 60;
  const minute = (data.clock - second) / 60;

  return `${MOCK_TODAY}T12:${pad2(minute)}:${pad2(second)}+09:00`;
}

// 도우미

// 경로를 "/" 기준으로 나누기 (예: "/reviews/3" → ["reviews", "3"])
function splitPath(path) {
  const parts = [];
  let current = "";

  for (let i = 0; i < path.length; i++) {
    if (path[i] === "/") {
      if (current !== "") {
        parts[parts.length] = current;
        current = "";
      }
    } else {
      current = current + path[i];
    }
  }

  if (current !== "") {
    parts[parts.length] = current;
  }

  return parts;
}

// 로그인한 사용자 가져오기 (로그인 전이면 null)
function getCurrentUser() {
  if (getAccessToken() === null) {
    return null;
  }

  const saved = getUser();

  if (saved === null || saved.user === undefined) {
    return null;
  }

  return saved.user;
}

// 비어 있는 값인지 확인 (없음, null, 공백만 있는 글자)
function isBlank(value) {
  if (value === undefined || value === null) {
    return true;
  }

  return `${value}`.trim() === "";
}

// 날짜 계산

// 글자의 일부를 숫자로 바꾸기 (예: readNumber("2026-11-30", 5, 2) → 11)
// text: 글자, start: 시작 위치, length: 글자 수
function readNumber(text, start, length) {
  let part = "";

  for (let i = start; i < start + length; i++) {
    part = part + text[i];
  }

  return part * 1;
}

// 윤년인지 확인
function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

// 2000년 1월 1일부터 며칠째인지 계산 (날짜끼리 빼면 남은 일수가 됨)
function toDayNumber(year, month, day) {
  const monthDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let total = 0;

  for (let y = 2000; y < year; y++) {
    total = total + 365;

    if (isLeapYear(y)) {
      total = total + 1;
    }
  }

  for (let m = 1; m < month; m++) {
    total = total + monthDays[m - 1];

    if (m === 2 && isLeapYear(year)) {
      total = total + 1;
    }
  }

  return total + day;
}

// "2026-12-15T23:59:59+09:00" 같은 글자의 날짜 부분이 며칠째인지 계산
function getDayNumber(dateText) {
  return toDayNumber(
    readNumber(dateText, 0, 4),
    readNumber(dateText, 5, 2),
    readNumber(dateText, 8, 2)
  );
}

// 날짜 글자에서 날짜 부분(앞 10글자)만 꺼내기 (없으면 null)
function dateOnly(dateText) {
  if (dateText === null || dateText === undefined) {
    return null;
  }

  let result = "";

  for (let i = 0; i < 10 && i < dateText.length; i++) {
    result = result + dateText[i];
  }

  return result;
}

// 마감까지 남은 일수 (오늘이 마감일이면 0, 지났으면 음수, 마감일이 없으면 null)
// endAt: 모집 마감 날짜 글자
function calcDDay(endAt) {
  if (endAt === null || endAt === undefined) {
    return null;
  }

  return getDayNumber(endAt) - getDayNumber(MOCK_TODAY);
}

// 응답 모양으로 바꾸기 (장학금)

// 장학금 행 찾기 (없으면 null)
// id: 장학금 id (숫자)
function findScholarship(data, id) {
  for (let i = 0; i < data.scholarships.length; i++) {
    if (data.scholarships[i].id === id) {
      return data.scholarships[i];
    }
  }

  return null;
}

// 장학금 id로 장학금 이름 찾기 (없으면 null)
function findScholarshipName(data, id) {
  const row = findScholarship(data, id);

  if (row === null) {
    return null;
  }

  return row.name;
}

// 로그인한 사용자가 북마크한 장학금인지 확인 (비회원은 항상 false)
// user: 로그인한 사용자 (없으면 null)
function isBookmarked(data, user, scholarshipId) {
  if (user === null) {
    return false;
  }

  for (let i = 0; i < data.bookmarks.length; i++) {
    if (data.bookmarks[i].userId === user.id && data.bookmarks[i].scholarshipId === scholarshipId) {
      return true;
    }
  }

  return false;
}

// 장학금 목록의 한 항목
function toScholarshipListItem(data, user, row) {
  return {
    id: row.id,
    name: row.name,
    requiredDocuments: row.requiredDocuments,
    eligibilities: row.eligibilities,
    headcount: row.headCount,
    amount: row.amount,
    endDate: dateOnly(row.endAt),
    dDay: calcDDay(row.endAt),
    isBookmarked: isBookmarked(data, user, row.id),
  };
}

// 장학금 상세
function toScholarshipDetail(data, user, row) {
  return {
    id: row.id,
    name: row.name,
    organizationName: row.organizationName,
    headCount: row.headCount,
    amount: row.amount,
    grades: row.grades,
    categories: row.categories,
    eligibilities: row.eligibilities,
    requiredDocuments: row.requiredDocuments,
    startAt: row.startAt,
    endAt: row.endAt,
    procedure: row.procedure,
    additionalInfo: row.additionalInfo,
    applyUrl: row.applyUrl,
    isBookmarked: isBookmarked(data, user, row.id),
  };
}

// 지금 모집 중인지 확인 (시작일 전이거나 마감일이 지났으면 false, 날짜가 없으면 제한 없음)
function isRecruiting(row) {
  const today = getDayNumber(MOCK_TODAY);

  if (row.startAt !== null && getDayNumber(row.startAt) > today) {
    return false;
  }

  if (row.endAt !== null && getDayNumber(row.endAt) < today) {
    return false;
  }

  return true;
}

// 글자 배열을 검색용 글자로 합치기 (없으면 빈 글자)
function listToText(list) {
  if (list === null || list === undefined) {
    return "";
  }

  return list.join(" ");
}

// 장학금 검색 대상 글자 (이름, 기관, 내용)
function createScholarshipSearchText(row) {
  const text = `${row.name} ${row.organizationName} ${listToText(row.eligibilities)} ${listToText(row.requiredDocuments)} ${listToText(row.additionalInfo)}`;

  return text.toLowerCase();
}

// "1, 2" 같은 글자를 숫자 배열로 바꾸기 (예: "1, 2" → [1, 2])
function parseNumberList(value) {
  const text = `${value}`;
  const numbers = [];
  let current = "";

  for (let i = 0; i <= text.length; i++) {
    if (i === text.length || text[i] === ",") {
      if (current.trim() !== "") {
        numbers[numbers.length] = current.trim() * 1;
      }

      current = "";
    } else {
      current = current + text[i];
    }
  }

  return numbers;
}

// "GRADE, INCOME" 같은 글자를 글자 배열로 바꾸기 (예: → ["GRADE", "INCOME"])
function parseTextList(value) {
  const text = `${value}`;
  const items = [];
  let current = "";

  for (let i = 0; i <= text.length; i++) {
    if (i === text.length || text[i] === ",") {
      if (current.trim() !== "") {
        items[items.length] = current.trim();
      }

      current = "";
    } else {
      current = current + text[i];
    }
  }

  return items;
}

// 장학금 카테고리에 찾는 카테고리(코드)가 하나라도 있는지 확인 (카테고리가 없는 장학금은 false)
// codes: 찾는 카테고리 코드 배열 (예: ["GRADE", "INCOME"])
function hasAnyCategory(row, codes) {
  if (row.categories === null) {
    return false;
  }

  for (let i = 0; i < codes.length; i++) {
    const label = CATEGORY_LABELS[codes[i]];

    if (label !== undefined && row.categories.includes(label)) {
      return true;
    }
  }

  return false;
}

// 장학금 대상 학년에 찾는 학년이 하나라도 있는지 확인 (학년 제한이 없으면 항상 true)
// grades: 찾는 학년 숫자 배열
function hasAnyGrade(row, grades) {
  if (row.grades === null) {
    return true;
  }

  for (let i = 0; i < grades.length; i++) {
    if (row.grades.includes(grades[i])) {
      return true;
    }
  }

  return false;
}

// 응답 모양으로 바꾸기 (후기, 댓글)

// 내용 앞 20글자 (후기 목록의 한 줄 미리보기)
function createPreview(content) {
  let preview = "";

  for (let i = 0; i < content.length && i < 20; i++) {
    preview = preview + content[i];
  }

  return preview;
}

// 후기 목록의 한 항목
function toListItem(review) {
  return {
    id: review.id,
    title: review.title,
    scholarshipName: review.scholarshipName,
    contentPreview: createPreview(review.content),
    authorNickname: review.authorNickname,
    createdAt: review.createdAt,
  };
}

// 후기 상세 (isMine: 로그인한 사용자가 쓴 글인지)
// user: 로그인한 사용자 (없으면 null)
function toReviewResponse(review, user) {
  return {
    id: review.id,
    title: review.title,
    authorNickname: review.authorNickname,
    scholarshipId: review.scholarshipId,
    scholarshipName: review.scholarshipName,
    appliedDate: review.appliedDate,
    applicantQualification: review.applicantQualification,
    receivedAmount: review.receivedAmount,
    content: review.content,
    isMine: user !== null && review.authorId === user.id,
    createdAt: review.createdAt,
    updatedAt: review.updatedAt,
  };
}

// 댓글
function toCommentResponse(comment, user) {
  return {
    id: comment.id,
    authorNickname: comment.authorNickname,
    content: comment.content,
    isMine: user !== null && comment.authorId === user.id,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
  };
}

// id가 같은 후기 찾기 (없으면 null)
// id: 후기 id (숫자)
function findReview(data, id) {
  for (let i = 0; i < data.reviews.length; i++) {
    if (data.reviews[i].id === id) {
      return data.reviews[i];
    }
  }

  return null;
}

// id가 같은 댓글 찾기 (없으면 null)
// reviewId: 후기 id (숫자), commentId: 댓글 id (숫자)
function findComment(data, reviewId, commentId) {
  for (let i = 0; i < data.comments.length; i++) {
    if (data.comments[i].reviewId === reviewId && data.comments[i].id === commentId) {
      return data.comments[i];
    }
  }

  return null;
}

// 댓글 id로 그 댓글이 달린 후기 id 찾기 (없으면 0)
function findCommentReviewId(data, commentId) {
  for (let i = 0; i < data.comments.length; i++) {
    if (data.comments[i].id === commentId) {
      return data.comments[i].reviewId;
    }
  }

  return 0;
}

// 입력값 검사

// 후기 입력값 검사 (문제가 있으면 true)
// input: 보낸 내용 객체
// isCreate: 등록이면 true (모든 항목 필수), 수정이면 false (보낸 항목만 검사)
function hasInvalidReviewInput(input, isCreate) {
  const textRules = [
    { name: "title", max: 100 },
    { name: "appliedDate", max: 7 },
    { name: "applicantQualification", max: 200 },
    { name: "content", max: 5000 },
  ];

  for (let i = 0; i < textRules.length; i++) {
    const value = input[textRules[i].name];

    if (value === undefined) {
      if (isCreate) {
        return true;
      }

      continue;
    }

    if (isBlank(value) || `${value}`.length > textRules[i].max) {
      return true;
    }
  }

  const amount = input.receivedAmount;

  if (amount === undefined) {
    if (isCreate) {
      return true;
    }
  } else if (amount !== amount * 1 || amount % 1 !== 0 || amount < 0) {
    // 숫자(0 이상의 정수)가 아니면 오류
    return true;
  }

  return false;
}

// 요청 처리 (장학금)

// 장학금 목록 조회 (keyword: 이름·기관·내용 검색, recruiting: 모집 중만, grades: 학년, categories: 카테고리)
// 같은 필터 안에서는 하나라도 맞으면 통과, 다른 필터끼리는 모두 맞아야 통과
// 그 밖의 필터(organization, amount)는 아직 처리하지 않음
function handleScholarshipList(data, user, query) {
  let keyword = "";
  let recruiting = false;
  let grades = [];
  let categories = [];

  if (query !== null) {
    if (query.keyword !== undefined) {
      keyword = `${query.keyword}`.trim().toLowerCase();
    }

    if (query.recruiting !== undefined) {
      recruiting = `${query.recruiting}` === "true";
    }

    if (query.grades !== undefined) {
      grades = parseNumberList(query.grades);
    }

    if (query.categories !== undefined) {
      categories = parseTextList(query.categories);
    }
  }

  const items = [];

  // 최근에 등록된 장학금이 먼저 (저장 순서의 반대)
  for (let i = data.scholarships.length - 1; i >= 0; i--) {
    const row = data.scholarships[i];

    if (keyword !== "" && !createScholarshipSearchText(row).includes(keyword)) {
      continue;
    }

    if (recruiting && !isRecruiting(row)) {
      continue;
    }

    if (grades.length > 0 && !hasAnyGrade(row, grades)) {
      continue;
    }

    if (categories.length > 0 && !hasAnyCategory(row, categories)) {
      continue;
    }

    items[items.length] = toScholarshipListItem(data, user, row);
  }

  return respond(200, { items: items });
}

// 장학금 상세 조회
function handleScholarshipGet(data, user, scholarshipId) {
  const row = findScholarship(data, scholarshipId);

  if (row === null) {
    return fail(404, "SCHOLARSHIP_NOT_FOUND", "장학금을 찾을 수 없습니다.");
  }

  return respond(200, toScholarshipDetail(data, user, row));
}

// 장학금 이름만 조회
function handleScholarshipNames(data) {
  const items = [];

  for (let i = 0; i < data.scholarships.length; i++) {
    items[items.length] = { id: data.scholarships[i].id, name: data.scholarships[i].name };
  }

  return respond(200, { items: items });
}

// 북마크 등록
function handleBookmarkAdd(data, user, scholarshipId) {
  if (user === null) {
    return fail(401, "UNAUTHORIZED", "로그인이 필요합니다.");
  }

  const row = findScholarship(data, scholarshipId);

  if (row === null) {
    return fail(404, "SCHOLARSHIP_NOT_FOUND", "장학금을 찾을 수 없습니다.");
  }

  if (isBookmarked(data, user, scholarshipId)) {
    return fail(409, "ALREADY_BOOKMARKED", "이미 저장한 장학금입니다.");
  }

  data.bookmarks[data.bookmarks.length] = { userId: user.id, scholarshipId: scholarshipId };
  saveData(data);

  return respond(201, {
    scholarshipId: scholarshipId,
    scholarshipName: row.name,
    isBookmarked: true,
  });
}

// 북마크 해제
function handleBookmarkRemove(data, user, scholarshipId) {
  if (user === null) {
    return fail(401, "UNAUTHORIZED", "로그인이 필요합니다.");
  }

  if (findScholarship(data, scholarshipId) === null) {
    return fail(404, "SCHOLARSHIP_NOT_FOUND", "장학금을 찾을 수 없습니다.");
  }

  if (!isBookmarked(data, user, scholarshipId)) {
    return fail(404, "BOOKMARK_NOT_FOUND", "저장하지 않은 장학금입니다.");
  }

  data.bookmarks = data.bookmarks.filter(
    (item) => !(item.userId === user.id && item.scholarshipId === scholarshipId)
  );
  saveData(data);

  return respond(204, null);
}

// 요청 처리 (캘린더)

// 그 달의 마지막 날짜 (예: 2026년 11월 → 30)
function getMonthLastDay(year, month) {
  const monthDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  if (month === 2 && isLeapYear(year)) {
    return 29;
  }

  return monthDays[month - 1];
}

// 시작일~마감일이 그 달과 겹치는지 확인 (둘 중 하나만 있으면 그 날짜 하루로 봄, 둘 다 없으면 false)
// startAt, endAt: 날짜 글자 (없으면 null)
function overlapsMonth(startAt, endAt, year, month) {
  const hasStart = startAt !== null && startAt !== undefined;
  const hasEnd = endAt !== null && endAt !== undefined;

  if (!hasStart && !hasEnd) {
    return false;
  }

  let first = startAt;
  let last = endAt;

  if (!hasStart) {
    first = endAt;
  }

  if (!hasEnd) {
    last = startAt;
  }

  const monthFirstNumber = toDayNumber(year, month, 1);
  const monthLastNumber = toDayNumber(year, month, getMonthLastDay(year, month));

  return getDayNumber(first) <= monthLastNumber && getDayNumber(last) >= monthFirstNumber;
}

// 캘린더 항목 1개 만들기
function createCalendarItem(row, step, startAt, endAt) {
  return {
    scholarshipId: row.id,
    scholarshipName: row.name,
    step: step,
    startAt: startAt,
    endAt: endAt,
  };
}

// 월별 일정 조회 (year, month: 보고 싶은 달, bookmarkedOnly: true이면 내가 저장한 장학금만)
// 모집 기간은 step "모집", 선발 절차는 procedure의 단계 이름을 step으로 돌려줌
function handleCalendar(data, user, query) {
  let year = 0;
  let month = 0;
  let bookmarkedOnly = false;

  if (query !== null) {
    if (query.year !== undefined) {
      year = query.year * 1;
    }

    if (query.month !== undefined) {
      month = query.month * 1;
    }

    if (query.bookmarkedOnly !== undefined) {
      bookmarkedOnly = `${query.bookmarkedOnly}` === "true";
    }
  }

  if (!(year >= 2000) || !(month >= 1 && month <= 12) || month % 1 !== 0 || year % 1 !== 0) {
    return fail(400, "INVALID_INPUT", INVALID_INPUT_MESSAGE);
  }

  if (bookmarkedOnly && user === null) {
    return fail(401, "UNAUTHORIZED", "로그인이 필요합니다.");
  }

  const items = [];

  for (let i = 0; i < data.scholarships.length; i++) {
    const row = data.scholarships[i];

    if (bookmarkedOnly && !isBookmarked(data, user, row.id)) {
      continue;
    }

    if (overlapsMonth(row.startAt, row.endAt, year, month)) {
      items[items.length] = createCalendarItem(row, "모집", row.startAt, row.endAt);
    }

    const procedure = row.procedure;

    if (procedure === null || procedure === undefined) {
      continue;
    }

    for (let j = 0; j < procedure.length; j++) {
      if (overlapsMonth(procedure[j].startAt, procedure[j].endAt, year, month)) {
        items[items.length] = createCalendarItem(
          row,
          procedure[j].step,
          procedure[j].startAt,
          procedure[j].endAt
        );
      }
    }
  }

  return respond(200, { items: items });
}

// 요청 처리 (후기)

// 후기 목록 조회 (keyword: 장학금 이름 검색, scholarship: 장학금 id, page: 페이지 번호)
function handleReviewList(data, query) {
  let keyword = "";
  let scholarship = null;
  let page = 1;

  if (query !== null) {
    if (query.keyword !== undefined) {
      keyword = `${query.keyword}`.trim().toLowerCase();
    }

    if (query.scholarshipId !== undefined) {
      scholarship = query.scholarshipId * 1;
    }

    if (query.page !== undefined) {
      page = query.page * 1;
    }
  }

  if (!(page >= 1)) {
    page = 1;
  }

  // 조건에 맞는 후기를 최신순(저장 순서의 반대)으로 모으기
  const matched = [];

  for (let i = data.reviews.length - 1; i >= 0; i--) {
    const review = data.reviews[i];

    if (keyword !== "" && !review.scholarshipName.toLowerCase().includes(keyword)) {
      continue;
    }

    if (scholarship !== null && review.scholarshipId !== scholarship) {
      continue;
    }

    matched[matched.length] = review;
  }

  // 전체 페이지 수 계산 (나머지가 있으면 한 페이지 더)
  const totalCount = matched.length;
  const remainder = totalCount % PAGE_SIZE;
  let totalPages = (totalCount - remainder) / PAGE_SIZE;

  if (remainder > 0) {
    totalPages = totalPages + 1;
  }

  // 요청한 페이지의 후기만 꺼내기
  const items = [];
  const start = (page - 1) * PAGE_SIZE;

  for (let i = start; i < start + PAGE_SIZE && i < totalCount; i++) {
    items[items.length] = toListItem(matched[i]);
  }

  return respond(200, { items: items, page: page, totalPages: totalPages, totalCount: totalCount });
}

// 후기 등록
function handleReviewCreate(data, user, body) {
  if (user === null) {
    return fail(401, "UNAUTHORIZED", "로그인이 필요합니다.");
  }

  if (body === null || hasInvalidReviewInput(body, true)) {
    return fail(400, "INVALID_INPUT", INVALID_INPUT_MESSAGE);
  }

  // 장학금: 목록에 있는 장학금(id)이거나, id 없이 직접 입력한 이름
  let scholarshipId = null;
  let scholarshipName = null;

  if (body.scholarshipId === null || body.scholarshipId === undefined) {
    if (isBlank(body.scholarshipName)) {
      return fail(400, "INVALID_INPUT", INVALID_INPUT_MESSAGE);
    }

    scholarshipName = `${body.scholarshipName}`.trim();
  } else {
    scholarshipId = body.scholarshipId;
    scholarshipName = findScholarshipName(data, scholarshipId);

    if (scholarshipName === null) {
      return fail(404, "SCHOLARSHIP_NOT_FOUND", "장학금을 찾을 수 없습니다.");
    }
  }

  const time = now(data);
  const review = {
    id: data.nextReviewId,
    title: body.title,
    scholarshipId: scholarshipId,
    scholarshipName: scholarshipName,
    authorId: user.id,
    authorNickname: user.nickname,
    appliedDate: body.appliedDate,
    applicantQualification: body.applicantQualification,
    receivedAmount: body.receivedAmount,
    content: body.content,
    createdAt: time,
    updatedAt: time,
  };

  data.nextReviewId = data.nextReviewId + 1;
  data.reviews[data.reviews.length] = review;
  saveData(data);

  return respond(201, toReviewResponse(review, user));
}

// 후기 조회
function handleReviewGet(data, user, reviewId) {
  const review = findReview(data, reviewId);

  if (review === null) {
    return fail(404, "REVIEW_NOT_FOUND", "후기를 찾을 수 없습니다.");
  }

  return respond(200, toReviewResponse(review, user));
}

// 후기 수정 (보낸 항목만 바꿈)
function handleReviewUpdate(data, user, reviewId, body) {
  if (user === null) {
    return fail(401, "UNAUTHORIZED", "로그인이 필요합니다.");
  }

  const review = findReview(data, reviewId);

  if (review === null) {
    return fail(404, "REVIEW_NOT_FOUND", "후기를 찾을 수 없습니다.");
  }

  if (review.authorId !== user.id) {
    return fail(403, "FORBIDDEN", "권한이 없습니다.");
  }

  if (body === null || hasInvalidReviewInput(body, false)) {
    return fail(400, "INVALID_INPUT", INVALID_INPUT_MESSAGE);
  }

  const names = ["title", "appliedDate", "applicantQualification", "content", "receivedAmount"];

  for (let i = 0; i < names.length; i++) {
    if (body[names[i]] !== undefined) {
      review[names[i]] = body[names[i]];
    }
  }

  review.updatedAt = now(data);
  saveData(data);

  return respond(200, toReviewResponse(review, user));
}

// 후기 삭제 (그 후기의 댓글도 함께 삭제)
function handleReviewDelete(data, user, reviewId) {
  if (user === null) {
    return fail(401, "UNAUTHORIZED", "로그인이 필요합니다.");
  }

  const review = findReview(data, reviewId);

  if (review === null) {
    return fail(404, "REVIEW_NOT_FOUND", "후기를 찾을 수 없습니다.");
  }

  if (review.authorId !== user.id) {
    return fail(403, "FORBIDDEN", "권한이 없습니다.");
  }

  data.reviews = data.reviews.filter((item) => item.id !== reviewId);
  data.comments = data.comments.filter((item) => item.reviewId !== reviewId);
  saveData(data);

  return respond(204, null);
}

// 요청 처리 (댓글)

// 댓글 조회 (오래된 순, 페이지 나누기 없음)
function handleCommentList(data, user, reviewId) {
  if (findReview(data, reviewId) === null) {
    return fail(404, "REVIEW_NOT_FOUND", "후기를 찾을 수 없습니다.");
  }

  const items = [];

  for (let i = 0; i < data.comments.length; i++) {
    if (data.comments[i].reviewId === reviewId) {
      items[items.length] = toCommentResponse(data.comments[i], user);
    }
  }

  return respond(200, { items: items });
}

// 댓글이 올바른 내용인지 확인 (비어 있거나 1000자를 넘으면 문제)
function hasInvalidCommentBody(body) {
  return body === null || isBlank(body.content) || `${body.content}`.length > 1000;
}

// 댓글 등록
function handleCommentCreate(data, user, reviewId, body) {
  if (user === null) {
    return fail(401, "UNAUTHORIZED", "로그인이 필요합니다.");
  }

  if (findReview(data, reviewId) === null) {
    return fail(404, "REVIEW_NOT_FOUND", "후기를 찾을 수 없습니다.");
  }

  if (hasInvalidCommentBody(body)) {
    return fail(400, "INVALID_INPUT", INVALID_INPUT_MESSAGE);
  }

  const time = now(data);
  const comment = {
    id: data.nextCommentId,
    reviewId: reviewId,
    authorId: user.id,
    authorNickname: user.nickname,
    content: body.content,
    createdAt: time,
    updatedAt: time,
  };

  data.nextCommentId = data.nextCommentId + 1;
  data.comments[data.comments.length] = comment;
  saveData(data);

  return respond(201, toCommentResponse(comment, user));
}

// 댓글 수정
function handleCommentUpdate(data, user, reviewId, commentId, body) {
  if (user === null) {
    return fail(401, "UNAUTHORIZED", "로그인이 필요합니다.");
  }

  const comment = findComment(data, reviewId, commentId);

  if (comment === null) {
    return fail(404, "COMMENT_NOT_FOUND", "댓글을 찾을 수 없습니다.");
  }

  if (comment.authorId !== user.id) {
    return fail(403, "FORBIDDEN", "권한이 없습니다.");
  }

  if (hasInvalidCommentBody(body)) {
    return fail(400, "INVALID_INPUT", INVALID_INPUT_MESSAGE);
  }

  comment.content = body.content;
  comment.updatedAt = now(data);
  saveData(data);

  return respond(200, toCommentResponse(comment, user));
}

// 댓글 삭제
function handleCommentDelete(data, user, reviewId, commentId) {
  if (user === null) {
    return fail(401, "UNAUTHORIZED", "로그인이 필요합니다.");
  }

  const comment = findComment(data, reviewId, commentId);

  if (comment === null) {
    return fail(404, "COMMENT_NOT_FOUND", "댓글을 찾을 수 없습니다.");
  }

  if (comment.authorId !== user.id) {
    return fail(403, "FORBIDDEN", "권한이 없습니다.");
  }

  data.comments = data.comments.filter(
    (item) => !(item.reviewId === reviewId && item.id === commentId)
  );
  saveData(data);

  return respond(204, null);
}

// 요청 받기

// 가짜 서버에 요청 보내기 (api.js의 sendToServer와 같은 모양의 { status, data }를 돌려줌)
// method: 요청 방식, path: API 경로, query: 주소 뒤에 붙일 값 (없으면 null), body: 보낼 내용 (없으면 null)
// 테스트용: 토큰을 "expired-token"으로 저장해 두면 토큰 만료(401) 응답을 받음
export async function mockApi(method, path, query, body) {
  if (getAccessToken() === "expired-token") {
    return fail(401, "TOKEN_EXPIRED", "액세스 토큰이 만료되었습니다.");
  }

  const data = await loadData();
  const user = getCurrentUser();
  const parts = splitPath(path);

  if (parts[0] === "scholarships") {
    // /scholarships
    if (parts.length === 1 && method === "GET") {
      return handleScholarshipList(data, user, query);
    }

    // /scholarships/options
    if (parts.length === 2 && parts[1] === "options" && method === "GET") {
      return handleScholarshipNames(data);
    }

    // /scholarships/calendar
    if (parts.length === 2 && parts[1] === "calendar" && method === "GET") {
      return handleCalendar(data, user, query);
    }

    // /scholarships/{id}
    if (parts.length === 2 && method === "GET") {
      return handleScholarshipGet(data, user, parts[1] * 1);
    }
  }

  // /users/me/bookmarks/{scholarshipId}
  if (parts[0] === "users" && parts[1] === "me" && parts[2] === "bookmarks" && parts.length === 4) {
    if (method === "POST") {
      return handleBookmarkAdd(data, user, parts[3] * 1);
    }

    if (method === "DELETE") {
      return handleBookmarkRemove(data, user, parts[3] * 1);
    }
  }

  // /comments/{commentId}
  if (parts[0] === "comments" && parts.length === 2) {
    const commentId = parts[1] * 1;
    const reviewId = findCommentReviewId(data, commentId);

    if (method === "PATCH") {
      return handleCommentUpdate(data, user, reviewId, commentId, body);
    }

    if (method === "DELETE") {
      return handleCommentDelete(data, user, reviewId, commentId);
    }
  }

  if (parts[0] === "reviews") {
    // /reviews
    if (parts.length === 1) {
      if (method === "GET") {
        return handleReviewList(data, query);
      }

      if (method === "POST") {
        return handleReviewCreate(data, user, body);
      }
    }

    // /reviews/{id}
    if (parts.length === 2) {
      const reviewId = parts[1] * 1;

      if (method === "GET") {
        return handleReviewGet(data, user, reviewId);
      }

      if (method === "PATCH") {
        return handleReviewUpdate(data, user, reviewId, body);
      }

      if (method === "DELETE") {
        return handleReviewDelete(data, user, reviewId);
      }
    }

    // /reviews/{id}/comments
    if (parts.length === 3 && parts[2] === "comments") {
      const reviewId = parts[1] * 1;

      if (method === "GET") {
        return handleCommentList(data, user, reviewId);
      }

      if (method === "POST") {
        return handleCommentCreate(data, user, reviewId, body);
      }
    }
  }

  return fail(404, "NOT_FOUND", "존재하지 않는 요청입니다.");
}
