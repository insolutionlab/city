// 불 꺼진 도시 · 세 화면이 함께 쓰는 조각(2026-12-07 SOL)
// 서버 자리 · 깃허브 페이지(insolutionlab.github.io/city)에서 열면 맥미니 공개 주소의 /city 길로 묻고,
// 맥미니에서 /city 아래로 열면 같은 자리로, 127.0.0.1:8793 에서 바로 열면 같은 서버로 묻습니다(정글지도 draw.js 서버바탕() 과 같은 꼴)
const 맥미니서버 = 'https://mini.tail54b5c5.ts.net/city';
function 서버바탕() {
  if (/\.github\.io$/.test(location.hostname)) return 맥미니서버;
  return location.pathname.startsWith('/city') ? '/city' : '';
}
// 몸이 없으면 GET, 있으면 POST JSON · 실패면 {오류, 상태코드}
async function api(길, 몸) {
  try {
    const 설정 = 몸 === undefined ? { cache: 'no-store' }
      : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(몸) };
    const r = await fetch(`${서버바탕()}/api/${길}`, 설정);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return Object.assign({}, j, { 오류: j.오류 || '처리하지 못했습니다', 상태코드: r.status });
    return j;
  } catch (e) {
    return { 오류: '연결이 잠깐 끊겼습니다. 조금 뒤에 다시 눌러 주세요', 상태코드: 0 };
  }
}
function 글안전(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
