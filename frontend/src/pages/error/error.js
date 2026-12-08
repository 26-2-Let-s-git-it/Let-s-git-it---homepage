// src/pages/error/error.js
// 오류 코드에 따라 오류 안내 화면 표시

// 오류 코드별 제목과 안내 메시지
const ERROR_MESSAGES = {
  400: {
    title: "Bad Request.",
    message: "Please check your request and try again.",
  },
  401: {
    title: "Login Required.",
    message: "Please log in to continue.",
  },
  403: {
    title: "Access Denied.",
    message: "You do not have permission to access this page.",
  },
  404: {
    title: "Page Not Found.",
    message: "The requested page could not be found.",
  },
  500: {
    title: "Internal Server Error.",
    message: "An unexpected server error occurred. Please try again later.",
  },
  503: {
    title: "Service Unavailable.",
    message: "The service is temporarily unavailable. Please try again later.",
  },
  0: {
    title: "Connection Error.",
    message: "Please check your connection and try again.",
  },
};

// 오류 페이지 초기화
function initErrorPage() {
  const codeElement = document.getElementById("error-code");
  const titleElement = document.getElementById("error-title");
  const messageElement = document.getElementById("error-message");

  // 필요한 HTML 요소가 없으면 실행 중단
  if (codeElement === null || titleElement === null || messageElement === null) {
    return;
  }

  // URL에서 오류 코드 가져오기
  const params = new URLSearchParams(location.search);
  const code = params.get("code");

  // 오류 코드가 없거나 지원하지 않는 코드이면
  // 기존 HTML의 기본 오류 메시지 유지
  if (code === null || !Object.hasOwn(ERROR_MESSAGES, code)) {
    return;
  }

  const error = ERROR_MESSAGES[code];

  // 네트워크 오류(0)는 HTTP 상태 코드가 아니므로 표시하지 않음
  if (code !== "0") {
    codeElement.textContent = code;
    codeElement.hidden = false;
  }

  // 오류 제목과 안내 메시지 표시
  titleElement.textContent = error.title;
  messageElement.textContent = error.message;
}

// 오류 페이지 실행
initErrorPage();
