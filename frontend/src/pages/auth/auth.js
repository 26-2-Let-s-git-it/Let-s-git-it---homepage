import { apiRequest, API_PATHS } from "../../common/api.js";
import { setUser, getAccessToken } from "../../common/common.js";

const HOME_PAGE = "/index.html";
const SUCCESS_PAGE = "/src/pages/auth/register-success.html";

// 오류 메시지 표시
function showError(id, message) {
  const element = document.getElementById(id);

  if (element === null) {
    console.warn(`오류 메시지를 표시할 요소가 없습니다. (#${id})`);
    return;
  }

  element.textContent = message;
  element.hidden = false;
}

// 오류 메시지 숨기기
function hideError(id) {
  const element = document.getElementById(id);

  if (element !== null) {
    element.hidden = true;
  }
}

// 로그인
function initLogin() {
  const form = document.getElementById("login-form");
  const button = document.getElementById("login-submit");

  if (form === null) return;

  form.noValidate = true;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (button.disabled) return;

    hideError("login-error");

    const loginId = document.getElementById("login-id").value.trim();
    const password = document.getElementById("login-password").value;

    // 필수 입력값 검사
    if (loginId === "" || password === "") {
      showError("login-error", "Please enter your ID and password.");
      return;
    }

    // 중복 요청 방지
    button.disabled = true;

    try {
      // 로그인 API 요청
      const data = await apiRequest("POST", API_PATHS.login, {
        body: { loginId, password },
      });

      // 로그인 응답 검증
      if (!data || !data.accessToken || typeof data.userId !== "number") {
        throw new Error("Invalid login response");
      }

      // 공통 JS 및 Mock API가 사용하는 사용자 정보 구조로 변환
      setUser({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        user: {
          id: data.userId,
          nickname: data.userNickname,
          role: data.userRole,
        },
      });

      // 로그인 정보 저장 확인
      if (getAccessToken() !== data.accessToken) {
        showError("login-error", "Could not save your login session.");
        return;
      }

      // 로그인 성공 시 홈으로 이동
      location.href = HOME_PAGE;
    } catch (error) {
      if (error.code === "INVALID_CREDENTIALS") {
        showError("login-error", "Invalid ID or password.");
      } else {
        showError("login-error", "Login failed. Please try again.");
      }
    } finally {
      button.disabled = false;
    }
  });
}

// 전체 동의와 개별 동의 연동
function initAgreements() {
  const all = document.getElementById("agree-all");
  const terms = document.getElementById("agree-terms");
  const privacy = document.getElementById("agree-privacy");

  // 개별 동의 상태에 따라 전체 동의 상태 변경
  function syncAll() {
    all.checked = terms.checked && privacy.checked;
    all.indeterminate = terms.checked !== privacy.checked;

    if (all.checked) {
      hideError("register-submit-error");
    }
  }

  // 전체 동의 체크박스 변경
  all.addEventListener("change", () => {
    terms.checked = all.checked;
    privacy.checked = all.checked;
    syncAll();
  });

  // 개별 동의 체크박스 변경
  terms.addEventListener("change", syncAll);
  privacy.addEventListener("change", syncAll);

  // 약관 모달 이벤트 연결
  function bindDialog(name, checkbox) {
    const dialog = document.getElementById(`${name}-dialog`);

    document.getElementById(`view-${name}`).addEventListener("click", () => {
      dialog.returnValue = "";
      dialog.showModal();
    });

    // I Agree 버튼을 누른 경우에만 체크 상태 변경
    dialog.addEventListener("close", () => {
      if (dialog.returnValue === "agree") {
        checkbox.checked = true;
        syncAll();
      }
    });
  }

  bindDialog("terms", terms);
  bindDialog("privacy", privacy);

  syncAll();
}

// 회원가입
function initRegister() {
  const form = document.getElementById("register-form");

  if (form === null) return;

  const button = document.getElementById("register-submit");

  // 필수 입력 항목
  const fields = ["email", "id", "password", "confirm-password", "nickname"];

  // 브라우저 기본 오류 메시지 대신 직접 검증
  form.noValidate = true;

  // 약관 동의 기능 초기화
  initAgreements();

  // 입력값 변경 시 기존 오류 메시지 숨기기
  for (const field of fields) {
    const input = document.getElementById(`register-${field}`);

    input.addEventListener("input", () => {
      hideError(`register-${field}-error`);
      input.removeAttribute("aria-invalid");
    });
  }

  // 입력 항목별 오류 메시지 표시
  function fieldError(field, message) {
    showError(`register-${field}-error`, message);

    document.getElementById(`register-${field}`).setAttribute("aria-invalid", "true");
  }

  // 비밀번호와 비밀번호 확인이 다르면 입력하는 동안 바로 안내
  function checkPasswordMatch() {
    const passwordValue = document.getElementById("register-password").value;
    const confirmInput = document.getElementById("register-confirm-password");

    if (confirmInput.value !== "" && passwordValue !== confirmInput.value) {
      fieldError("confirm-password", "Passwords do not match.");
    } else {
      hideError("register-confirm-password-error");
      confirmInput.removeAttribute("aria-invalid");
    }
  }

  document.getElementById("register-password").addEventListener("input", checkPasswordMatch);
  document
    .getElementById("register-confirm-password")
    .addEventListener("input", checkPasswordMatch);

  // 회원가입 폼 제출
  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (button.disabled) return;

    // 기존 오류 메시지 초기화
    hideError("register-submit-error");

    for (const field of fields) {
      hideError(`register-${field}-error`);

      document.getElementById(`register-${field}`).removeAttribute("aria-invalid");
    }

    // 입력값 가져오기
    const email = document.getElementById("register-email");
    const loginId = document.getElementById("register-id").value.trim();
    const password = document.getElementById("register-password").value;
    const confirm = document.getElementById("register-confirm-password").value;
    const nickname = document.getElementById("register-nickname").value.trim();
    const university = document.getElementById("register-school").value.trim();
    const major = document.getElementById("register-major").value.trim();

    const terms = document.getElementById("agree-terms").checked;
    const privacy = document.getElementById("agree-privacy").checked;

    let valid = true;

    // 이메일 검증 (서버는 비어 있지 않은 값만 요구하고, 형식은 브라우저가 확인)
    if (email.value.trim() === "" || !email.validity.valid) {
      fieldError("email", "Please enter a valid email address.");
      valid = false;
    }

    // ID 검증
    if (loginId === "") {
      fieldError("id", "Please enter your ID.");
      valid = false;
    }

    // 비밀번호 검증: 8자 이상, 영문 및 숫자 포함
    if (!/^(?=.*[A-Za-z])(?=.*[0-9]).{8,}$/.test(password)) {
      fieldError("password", "Use at least 8 characters, including letters and numbers.");

      valid = false;
    }

    // 비밀번호 확인
    if (confirm === "" || password !== confirm) {
      fieldError("confirm-password", "Passwords do not match.");
      valid = false;
    }

    // 닉네임 검증
    if (nickname === "") {
      fieldError("nickname", "Please enter your nickname.");
      valid = false;
    }

    // 필수 약관 동의 여부 확인
    if (!terms || !privacy) {
      showError("register-submit-error", "Please accept both required agreements.");

      valid = false;
    }

    // 입력값 검증 실패 시 API 요청 중단
    if (!valid) return;

    // 중복 요청 방지
    button.disabled = true;

    try {
      // ID 중복 확인 API 요청
      const result = await apiRequest("GET", API_PATHS.checkLoginId, {
        query: { loginId },
      });

      // 중복 확인 응답 검증
      if (!result || typeof result.available !== "boolean") {
        throw new Error("Invalid ID check response");
      }

      // 중복된 ID인 경우
      if (!result.available) {
        fieldError("id", "This ID is already in use.");
        return;
      }

      // 회원가입 API 요청
      // 약관 동의 여부는 서버로 보내지 않음 (백엔드 요청 필드에 없음)
      const data = await apiRequest("POST", API_PATHS.signup, {
        body: {
          loginId,
          password,
          email: email.value.trim(),
          nickname,
          university,
          major,
        },
      });

      // 회원가입 응답 검증
      if (!data || typeof data.id !== "number") {
        throw new Error("Invalid signup response");
      }

      // 회원가입 성공 페이지로 이동
      location.href = SUCCESS_PAGE;
    } catch (error) {
      if (error.code === "DUPLICATE_LOGIN_ID") {
        fieldError("id", "This ID is already in use.");
      } else {
        showError("register-submit-error", "Sign-up failed. Please try again.");
      }
    } finally {
      button.disabled = false;
    }
  });
}

// 현재 페이지에 해당하는 인증 기능 실행
initLogin();
initRegister();
