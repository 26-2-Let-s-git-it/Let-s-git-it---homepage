// src/pages/calendar/calendar.js
// 캘린더 화면 스크립트 (월별 장학금 일정)

import { escapeHTML, getUser, goToLogin } from "../../common/common.js"; // 공통 함수 가져오기
import { apiRequest, API_PATHS } from "../../common/api.js"; // 서버 요청 함수 가져오기

// 상태

let currentYear = 0; // 보고 있는 년도
let currentMonth = 0; // 보고 있는 월 (1~12)
let savedOnly = false; // "My Saved Events"를 보고 있는지 (false이면 "All Events")
let eventsByDay = []; // 보고 있는 달의 날짜별 일정 (eventsByDay[3]은 3일의 일정 배열)
let requestCounter = 0; // 서버 요청 번호 (가장 나중에 보낸 요청의 결과만 화면에 쓰기 위함)

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]; // 월 이름
const MAX_EVENTS_PER_DAY = 2; // 날짜 칸에 보여 줄 최대 일정 수 (나머지는 "+N more")
const RECRUITING_STEP = "모집"; // 서버가 모집 기간 일정에 쓰는 단계 이름 (명세 예시 기준)
const DETAIL_PAGE = "/src/pages/scholarship/detail.html"; // 장학금 상세 페이지 경로

// 날짜 계산

// 오늘 날짜 가져오기
function getToday() {
  const today = new Date();

  return { year: today.getFullYear(), month: today.getMonth() + 1, day: today.getDate() };
}

// 글자의 일부를 숫자로 바꾸기 (예: readNumber("2026-11-30", 5, 2) → 11)
// text: 글자, start: 시작 위치, length: 글자 수
function readNumber(text, start, length) {
  let part = "";

  for (let i = start; i < start + length; i++) {
    part = part + text[i];
  }

  return part * 1;
}

// 날짜 글자에서 날짜 부분(앞 10글자)만 꺼내기 (예: "2026-12-05T10:00:00+09:00" → "2026-12-05")
// 글자 그대로 자르기 때문에 서버가 한국 시간(+09:00)으로 보낸 날짜가 그대로 쓰임
function getDatePart(dateText) {
  let result = "";

  for (let i = 0; i < 10 && i < dateText.length; i++) {
    result = result + dateText[i];
  }

  return result;
}

// 그 달의 마지막 날짜 (예: 2026년 11월 → 30)
function getLastDay(year, month) {
  return new Date(year, month, 0).getDate();
}

// 일정

// 서버가 준 캘린더 항목 1개를 날짜별 일정으로 풀기
// 모집은 시작일에 "Opens", 마감일에 "Deadline"을 표시하고,
// 그 밖의 단계는 시작과 마감 날짜가 다르면 "단계 Start", "단계 End", 하루짜리면 단계 이름만 표시
// item: 캘린더 항목 ({ scholarshipId, scholarshipName, step, startAt, endAt })
function createEventsFromItem(item) {
  const hasStart = item.startAt !== null && item.startAt !== undefined;
  const hasEnd = item.endAt !== null && item.endAt !== undefined;
  const events = [];

  if (item.step === RECRUITING_STEP) {
    if (hasStart) {
      events[events.length] = { dateText: item.startAt, label: "Opens" };
    }

    if (hasEnd) {
      events[events.length] = { dateText: item.endAt, label: "Deadline" };
    }

    return events;
  }

  if (hasStart && hasEnd && getDatePart(item.startAt) !== getDatePart(item.endAt)) {
    events[events.length] = { dateText: item.startAt, label: `${item.step} Start` };
    events[events.length] = { dateText: item.endAt, label: `${item.step} End` };
  } else if (hasStart) {
    events[events.length] = { dateText: item.startAt, label: item.step };
  } else if (hasEnd) {
    events[events.length] = { dateText: item.endAt, label: item.step };
  }

  return events;
}

// 서버가 준 항목들을 보고 있는 달의 날짜별 일정으로 만들기 (그 달에 해당하는 날짜만)
// items: 캘린더 항목 배열, year: 년도, month: 월 (1~12)
function createEventsByDay(items, year, month) {
  const lastDay = getLastDay(year, month);
  const days = [];

  for (let day = 0; day <= lastDay; day++) {
    days[day] = [];
  }

  for (let i = 0; i < items.length; i++) {
    const events = createEventsFromItem(items[i]);

    for (let j = 0; j < events.length; j++) {
      const dateText = events[j].dateText;
      const day = readNumber(dateText, 8, 2);

      if (
        readNumber(dateText, 0, 4) === year &&
        readNumber(dateText, 5, 2) === month &&
        day >= 1 &&
        day <= lastDay
      ) {
        days[day][days[day].length] = {
          scholarshipId: items[i].scholarshipId,
          name: items[i].scholarshipName,
          label: events[j].label,
        };
      }
    }
  }

  return days;
}

// 화면 그리기

// 일정 1개를 링크(장학금 상세로 이동) HTML 문자열로 만들기
// event: 일정 ({ scholarshipId, name, label })
function createEventLinkHTML(event) {
  return `<a href="${DETAIL_PAGE}?id=${escapeHTML(event.scholarshipId)}">${escapeHTML(event.name)} - ${escapeHTML(event.label)}</a>`;
}

// 오늘 칸에 붙일 속성 글자 만들기
// isToday: 오늘인지 여부 (true 또는 false)
function getTodayAttribute(isToday) {
  if (isToday) {
    return ' aria-current="date"';
  }

  return "";
}

// 숫자를 두 자리 글자로 바꾸기 (예: 5 → "05")
function pad2(number) {
  if (number < 10) {
    return `0${number}`;
  }

  return `${number}`;
}

// 날짜 글자 만들기 (예: 2026년 11월 3일 → "2026-11-03")
// day: 날짜
function createDateText(day) {
  return `${currentYear}-${pad2(currentMonth)}-${pad2(day)}`;
}

// 날짜 칸 1개를 HTML 문자열(td)로 만들기 (일정은 최대 2개만 보이고 나머지는 "+N more" 버튼)
// day: 날짜, isToday: 오늘인지 여부
function createDayCellHTML(day, isToday) {
  const events = eventsByDay[day];
  const dateText = createDateText(day);
  let eventsHTML = "";

  for (let i = 0; i < events.length && i < MAX_EVENTS_PER_DAY; i++) {
    eventsHTML = eventsHTML + `<li class="calendar-event">${createEventLinkHTML(events[i])}</li>`;
  }

  if (eventsHTML !== "") {
    eventsHTML = `<ul class="calendar-event-list">${eventsHTML}</ul>`;
  }

  let moreHTML = "";

  if (events.length > MAX_EVENTS_PER_DAY) {
    moreHTML = `<button type="button" id="calendar-more-${day}" class="calendar-more-button" data-date="${dateText}" aria-haspopup="dialog" aria-controls="calendar-event-dialog">+${events.length - MAX_EVENTS_PER_DAY} more</button>`;
  }

  return `<td class="calendar-day" data-date="${dateText}"${getTodayAttribute(isToday)}><time datetime="${dateText}">${day}</time>${eventsHTML}${moreHTML}</td>`;
}

// 월 제목 표시 (예: "November 2026")
function renderTitle() {
  const title = document.querySelector("#calendar-month");

  if (title !== null) {
    title.textContent = `${MONTH_NAMES[currentMonth - 1]} ${currentYear}`;
  }
}

// All Events / My Saved Events 탭 표시
function renderTabs() {
  const allTab = document.querySelector("#calendar-all-events");
  const savedTab = document.querySelector("#calendar-saved-events");

  if (allTab !== null) {
    allTab.setAttribute("aria-pressed", `${!savedOnly}`);
  }

  if (savedTab !== null) {
    savedTab.setAttribute("aria-pressed", `${savedOnly}`);
  }
}

// 달력(날짜 칸들) 그리기: 첫 날 앞과 마지막 날 뒤는 빈 칸으로 채워 7칸씩 한 주(tr)를 맞춤
function renderGrid() {
  const grid = document.querySelector("#calendar-grid");

  if (grid === null) {
    return;
  }

  const firstWeekday = new Date(currentYear, currentMonth - 1, 1).getDay(); // 0: 일요일
  const lastDay = getLastDay(currentYear, currentMonth);
  const today = getToday();
  const emptyCell = '<td class="calendar-day calendar-day--empty"></td>';
  const cells = [];

  for (let i = 0; i < firstWeekday; i++) {
    cells[cells.length] = emptyCell;
  }

  for (let day = 1; day <= lastDay; day++) {
    const isToday = today.year === currentYear && today.month === currentMonth && today.day === day;

    cells[cells.length] = createDayCellHTML(day, isToday);
  }

  while (cells.length % 7 !== 0) {
    cells[cells.length] = emptyCell;
  }

  let html = "";

  for (let i = 0; i < cells.length; i++) {
    if (i % 7 === 0) {
      html = html + "<tr>";
    }

    html = html + cells[i];

    if (i % 7 === 6) {
      html = html + "</tr>";
    }
  }

  grid.innerHTML = html;

  // "+N more" 버튼마다 클릭 연결
  for (let day = 1; day <= lastDay; day++) {
    if (eventsByDay[day].length > MAX_EVENTS_PER_DAY) {
      document.querySelector(`#calendar-more-${day}`).addEventListener("click", () => {
        openDayDialog(day);
      });
    }
  }
}

// 그 날의 모든 일정을 창으로 보여 주기
// day: 날짜
function openDayDialog(day) {
  const dialog = document.querySelector("#calendar-event-dialog");
  const title = document.querySelector("#calendar-event-dialog-date");
  const list = document.querySelector("#calendar-event-dialog-list");

  if (dialog === null || title === null || list === null) {
    return;
  }

  title.innerHTML = `<time datetime="${createDateText(day)}">${day}, ${MONTH_NAMES[currentMonth - 1]} ${currentYear}</time>`;
  list.innerHTML = eventsByDay[day]
    .map((event) => `<li>${createEventLinkHTML(event)}</li>`)
    .join("");
  dialog.showModal();
}

// 서버에서 불러오기

// 보고 있는 달의 일정을 서버에서 불러와 화면에 그리기 (실패하면 오류 문구)
async function loadCalendar() {
  const myRequest = requestCounter + 1;
  const errorElement = document.querySelector("#calendar-error");
  const query = { year: currentYear, month: currentMonth };

  requestCounter = myRequest;
  renderTitle();

  // "My Saved Events"일 때만 보냄
  if (savedOnly) {
    query.bookmarkedOnly = true;
  }

  try {
    const result = await apiRequest("GET", API_PATHS.calendar, { query: query });

    // 그 사이 더 나중에 보낸 요청이 있으면 이 결과는 쓰지 않음
    if (myRequest !== requestCounter) {
      return;
    }

    eventsByDay = createEventsByDay(result.items, currentYear, currentMonth);
    renderGrid();

    if (errorElement !== null) {
      errorElement.hidden = true;
    }
  } catch (err) {
    if (myRequest !== requestCounter) {
      return;
    }

    // 로그인이 필요하거나 만료되었으면 로그인 페이지로 이동
    if (err.status === 401) {
      goToLogin();
      return;
    }

    // 실패해도 달력은 일정 없이 보여 줌
    eventsByDay = createEventsByDay([], currentYear, currentMonth);
    renderGrid();

    if (errorElement !== null) {
      errorElement.textContent = err.message;
      errorElement.hidden = false;
    }
  }
}

// 이벤트 연결

// 이전 달(-1), 다음 달(1)로 이동하고 그 달의 일정을 다시 불러오기
// step: -1 또는 1
function moveMonth(step) {
  currentMonth = currentMonth + step;

  if (currentMonth < 1) {
    currentMonth = 12;
    currentYear = currentYear - 1;
  }

  if (currentMonth > 12) {
    currentMonth = 1;
    currentYear = currentYear + 1;
  }

  loadCalendar();
}

// 이전 달, 다음 달 버튼 연결
function bindMonthButtons() {
  const prevButton = document.querySelector("#calendar-prev-month");
  const nextButton = document.querySelector("#calendar-next-month");

  if (prevButton !== null) {
    prevButton.addEventListener("click", () => {
      moveMonth(-1);
    });
  }

  if (nextButton !== null) {
    nextButton.addEventListener("click", () => {
      moveMonth(1);
    });
  }
}

// All Events / My Saved Events 탭 연결 (비회원이 My Saved Events를 누르면 로그인 페이지로 이동)
function bindTabs() {
  const allTab = document.querySelector("#calendar-all-events");
  const savedTab = document.querySelector("#calendar-saved-events");

  if (allTab !== null) {
    allTab.addEventListener("click", () => {
      savedOnly = false;
      renderTabs();
      loadCalendar();
    });
  }

  if (savedTab !== null) {
    savedTab.addEventListener("click", () => {
      if (getUser() === null) {
        goToLogin();
        return;
      }

      savedOnly = true;
      renderTabs();
      loadCalendar();
    });
  }
}

// 하루 일정 창의 닫기 버튼 연결
function bindDayDialog() {
  const dialog = document.querySelector("#calendar-event-dialog");
  const closeButton = document.querySelector("#calendar-event-dialog-close");

  if (dialog === null || closeButton === null) {
    return;
  }

  closeButton.addEventListener("click", () => {
    dialog.close();
  });
}

// 시작
// 캘린더 화면 초기화 (이번 달부터 보여 줌)
async function initCalendarPage() {
  const today = getToday();

  currentYear = today.year;
  currentMonth = today.month;

  bindTabs();
  bindMonthButtons();
  bindDayDialog();
  renderTabs();

  await loadCalendar();
}

// 캘린더 화면에서만 시작
if (document.querySelector("#calendar-grid") !== null) {
  initCalendarPage();
}