import { getUser } from "../../common/common.js";

// 로그인 상태 확인
function checkAccess() {
  const content = document.getElementById("mypage-content");

  // 로그아웃 상태이면 로그인 페이지로 이동
  if (getUser() === null) {
    content.hidden = true;
    location.replace("/src/pages/auth/login.html");
    return;
  }

  // 로그인 상태이면 My Page 표시
  content.hidden = false;
}

// 페이지 접근 시 로그인 상태 확인
checkAccess();

// 뒤로 가기로 접근하는 경우에도 로그인 상태 확인
window.addEventListener("pageshow", checkAccess);

// My Page에서 로그아웃하는 경우 로그인 페이지로 이동
document.addEventListener("click", (event) => {
  if (event.target.closest(".site-header__logout")) {
    checkAccess();
  }
});
