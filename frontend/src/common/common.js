// src/common/common.js

// 공통 영역 불러오기 (header, footer)
// selector: 불러온 HTML을 넣을 요소 선택자
async function loadPartial(selector, path) {
  const target = document.querySelector(selector);

  if (target === null) {
    return;
  }

  try {
    const response = await fetch(path);

    if (!response.ok) {
      throw new Error(`공통 영역을 불러오지 못했습니다. (${path}, 상태 코드: ${response.status})`);
    }

    target.innerHTML = await response.text();
  } catch (err) {
    target.textContent = err.message;
  }
}

// 데이터 불러오기

const DATA_PATH = "/src/assets/data/"; // 데이터 파일 경로

// fileName: 불러올 JSON 파일 이름 (예: "scholarships.json")
export async function fetchJSON(fileName) {
  const response = await fetch(`${DATA_PATH}${fileName}`);

  if (!response.ok) {
    throw new Error(`데이터를 불러오지 못했습니다. (${fileName}, 상태 코드: ${response.status})`);
  }

  return await response.json();
}

// 화면 표시용 변환 (홈, 장학금 목록, 장학금 상세 등에서 공통으로 쓰는 함수)

// 숫자를 3자리마다 콤마(,)를 넣은 문자열로 변환
// value: 변환할 숫자 (예: 1000000)
export function formatNumber(value) {
  if (value === null || value === undefined) {
    return "-";
  }

  const text = `${value}`;
  let result = "";

  for (let i = 0; i < text.length; i++) {
    result = result + text[i];

    const remaining = text.length - 1 - i;
    if (remaining > 0 && remaining % 3 === 0) {
      result = result + ",";
    }
  }

  return result;
}

// 날짜를 YYYY.MM.DD 형식으로 변환
// dateText: 변환할 날짜 문자열 (예: "2023-05-01")
export function formatDate(dateText) {
  if (dateText === null || dateText === undefined) {
    return "-";
  }

  let result = "";

  for (let i = 0; i < 10 && i < dateText.length; i++) {
    if (dateText[i] === "-") {
      result = result + ".";
    } else {
      result = result + dateText[i];
    }
  }

  return result;
}

// 화면에 넣어도 안전한 글자로 바꾸기 (innerHTML에 넣는 글자에 들어 있는 특수문자 처리)
// text: 바꿀 글자
export function escapeHTML(text) {
  const value = `${text}`;
  let result = "";

  for (let i = 0; i < value.length; i++) {
    const char = value[i];

    if (char === "&") {
      result = result + "&amp;";
    } else if (char === "<") {
      result = result + "&lt;";
    } else if (char === ">") {
      result = result + "&gt;";
    } else if (char === '"') {
      result = result + "&quot;";
    } else if (char === "'") {
      result = result + "&#39;";
    } else {
      result = result + char;
    }
  }

  return result;
}

// 로그인 전/후 메뉴 전환

const USER_KEY = "scholarMap:user"; // localStorage에 로그인 상태를 저장할 때 사용할 키

// 로그인 상태 가져오기
export function getUser() {
  try {
    const saved = localStorage.getItem(USER_KEY);

    if (saved === null) {
      return null;
    }

    return JSON.parse(saved);
  } catch (err) {
    return null;
  }
}

// 로그인 상태에서 액세스 토큰 가져오기 (로그인 전이면 null)
// 로그인 성공 시 { accessToken, refreshToken, user: { id, nickname, role } } 모양으로 setUser에 저장한다는 전제 (auth.js 참고)
export function getAccessToken() {
  const user = getUser();

  if (user === null || user.accessToken === undefined) {
    return null;
  }

  return user.accessToken;
}

// 로그인 상태에서 회원 id 가져오기 (로그인 전이면 null)
// 후기, 댓글 API가 개발용 임시 헤더(X-Debug-User-Id)로 회원을 구분하는 동안 사용
export function getUserId() {
  const user = getUser();

  if (user === null || user.user === undefined || typeof user.user.id !== "number") {
    return null;
  }

  return user.user.id;
}

// 로그인 상태 저장
export function setUser(user) {
  try {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch (err) {
    alert("로그인 상태를 저장하지 못했습니다.");
    return;
  }

  updateAuthMenu();
}

// 로그아웃 처리 (저장해 둔 로그인 정보를 지움)
// 돌려주는 값: 성공하면 true, 실패하면 false
export function logout() {
  try {
    localStorage.removeItem(USER_KEY);
  } catch (err) {
    alert("로그아웃 처리 중 문제가 생겼습니다.");
    return false;
  }

  updateAuthMenu();

  return true;
}

// 액세스 토큰(JWT) 안의 만료 시각(exp)으로 이미 만료되었는지 확인
// 토큰을 읽지 못하면 만료되지 않은 것으로 보고, 서버의 판단(401)에 맡김
// token: 액세스 토큰
function isTokenExpired(token) {
  try {
    const payload = token.split(".")[1];
    let base64 = payload.replace(/-/g, "+").replace(/_/g, "/");

    while (base64.length % 4 !== 0) {
      base64 = base64 + "=";
    }

    const exp = JSON.parse(atob(base64)).exp;

    if (typeof exp !== "number") {
      return false;
    }

    return exp * 1000 <= Date.now();
  } catch (err) {
    return false;
  }
}

// 저장된 액세스 토큰이 이미 만료되었으면 처음부터 로그아웃 상태로 시작
function clearExpiredLogin() {
  const token = getAccessToken();

  if (token !== null && isTokenExpired(token)) {
    logout();
  }
}

// 로그인 상태에 따라 메뉴 표시
function updateAuthMenu() {
  const loginLink = document.querySelector(".site-header__login");
  const logoutButton = document.querySelector(".site-header__logout");

  if (loginLink === null || logoutButton === null) {
    return;
  }

  if (getUser() === null) {
    loginLink.style.display = "";
    logoutButton.style.display = "none";
  } else {
    loginLink.style.display = "none";
    logoutButton.style.display = "inline-block";
  }
}

// 로그아웃 버튼 클릭 이벤트 연결
function bindLogoutButton() {
  const logoutButton = document.querySelector(".site-header__logout");

  if (logoutButton === null) {
    return;
  }

  // 로그아웃하면 홈으로 이동 (로그인 상태로 보이던 화면이 남지 않게 함)
  logoutButton.addEventListener("click", () => {
    if (logout()) {
      location.href = HOME_PAGE;
    }
  });
}

// 페이지 이동

const HOME_PAGE = "/index.html"; // 홈 페이지 경로
const LOGIN_PAGE = "/src/pages/auth/login.html"; // 로그인 페이지 경로

// 로그인 페이지로 이동
export function goToLogin() {
  location.href = LOGIN_PAGE;
}

// 시작
// 공통 영역 불러오기, 로그인 상태 표시
async function initCommon() {
  // 다른 요청이 나가기 전에, 이미 만료된 로그인 정보는 먼저 지움
  clearExpiredLogin();

  await loadPartial("#site-header", "/src/common/header.html");
  updateAuthMenu();
  bindLogoutButton();

  await loadPartial("#site-footer", "/src/common/footer.html");
}

initCommon();