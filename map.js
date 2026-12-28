// 불 꺼진 도시 · 도식형 도시 지도(SVG) · 2026-12-07 SOL
// 구역 2~10개를 타원 둘레에 같은 간격으로 놓고, 칸 크기는 어느 두 칸도 겹치지 않게 줄여 맞춥니다.
// 사람 모양 · 사람 기호는 그리지 않습니다(공통규칙 말과 글 6).
// 도시지도(요소, 보기, 옵션) · 옵션 {크기:'작게'|'크게', 라벨:true|false}
const 지도틀 = { 너비: 1000, 높이: 720, 중심x: 500, 중심y: 360, 반x: 370, 반y: 262, 칸w: 240, 칸h: 150 };

// 구역 n 개의 자리와 칸 크기 · 시험(시험/지도배치시험.js)도 이 함수를 씁니다
function 지도배치(n) {
  const t = 지도틀;
  const 시작 = -90 - 180 / n;   // 4구역이면 네 모서리(사각형), 2구역이면 왼쪽 · 오른쪽
  const 자리 = [];
  for (let i = 0; i < n; i++) {
    const 각 = (시작 + (360 * i) / n) * Math.PI / 180;
    자리.push({ x: t.중심x + t.반x * Math.cos(각), y: t.중심y + t.반y * Math.sin(각) });
  }
  // 두 칸이 겹치지 않을 배율 k · 두 칸은 가로 차 ≥ w 또는 세로 차 ≥ h 이면 안 겹침
  let k = 1;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const dx = Math.abs(자리[i].x - 자리[j].x), dy = Math.abs(자리[i].y - 자리[j].y);
    k = Math.min(k, 0.92 * Math.max(dx / t.칸w, dy / t.칸h));
  }
  return { 자리, w: t.칸w * k, h: t.칸h * k, k };
}

function 도시지도(요소, 보기, 옵션) {
  옵션 = 옵션 || {};
  if (!요소 || !보기 || !Array.isArray(보기.구역목록)) return;
  const 이전 = 요소._도시지도;
  const 받은때 = 이전 && 이전.보기 === 보기 ? 이전.받은때 : Date.now();
  요소._도시지도 = { 보기, 옵션, 받은때 };
  if (이전 && 이전.타이머) clearTimeout(이전.타이머);

  const 서버지금 = (보기.서버시각 || Date.now()) + (Date.now() - 받은때);
  const 깜빡때 = 4000;
  const 최근 = (보기.사건 || []).filter(e => (e.종류 === '차단기' || e.종류 === '시험송전') && 서버지금 - e.때 < 깜빡때);
  const 깜빡구역 = new Set(최근.map(e => e.구역).filter(Boolean));
  const 깜빡간선 = new Set(최근.map(e => e.간선).filter(Boolean));

  const 구역들 = 보기.구역목록;
  const n = 구역들.length;
  const 배치 = 지도배치(n);
  const 자리 = {};
  구역들.forEach((z, i) => { 자리[z.id] = 배치.자리[i]; });
  const w = 배치.w, h = 배치.h, s = 배치.k;
  const 이스 = typeof 글안전 === 'function' ? 글안전 : (x => String(x));

  const 조각 = [];
  조각.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${지도틀.너비} ${지도틀.높이}" preserveAspectRatio="xMidYMid meet" style="width:100%;height:100%;display:block" role="img" aria-label="도시 지도">`);
  조각.push(`<defs>
    <radialGradient id="밤" cx="50%" cy="50%" r="70%"><stop offset="0" stop-color="#16213b"/><stop offset="1" stop-color="#070b16"/></radialGradient>
    <filter id="불빛" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <style>
      @keyframes 점멸 { 0%,100% { opacity: 1 } 50% { opacity: .2 } }
      .끊김 { animation: 점멸 1s infinite }
      .깜빡 { animation: 점멸 .45s infinite }
    </style></defs>`);
  조각.push(`<rect x="0" y="0" width="${지도틀.너비}" height="${지도틀.높이}" rx="18" fill="url(#밤)"/>`);

  // 간선 · 칸 아래에 먼저 그림
  const 간선들 = 보기.간선목록 || [];
  const 이동표 = [];
  간선들.forEach((e, i) => {
    const a = 자리[e.끝[0]], b = 자리[e.끝[1]];
    if (!a || !b) return;
    const 끊김 = e.열림 === false;
    const 깜빡 = 깜빡간선.has(e.id);
    const 색 = 끊김 ? '#ff4d4d' : 깜빡 ? '#ff8a4d' : '#4f78b8';
    const 굵기 = Math.max(4, 9 * s);
    조각.push(`<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="${색}" stroke-width="${굵기.toFixed(1)}" stroke-linecap="round"${끊김 ? ` stroke-dasharray="${(굵기 * 2.2).toFixed(1)} ${(굵기 * 1.6).toFixed(1)}" class="끊김"` : 깜빡 ? ' class="깜빡"' : ''}/>`);
    // 이동량 표시(강사 · 프로젝터 보기에만 있음) · 두 칸 사이 보이는 선분의 가운데에, 칸을 그린 뒤 위에 그림
    // 가운데를 지나는 대각선 여러 줄이 한 점에 겹치지 않게 간선마다 조금씩 비켜 놓음
    if (typeof e.이동량 === 'number') {
      const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
      const 나감 = Math.min(dx ? (w / 2) / Math.abs(dx) : Infinity, dy ? (h / 2) / Math.abs(dy) : Infinity);
      const t0 = Math.min(0.5, 나감), t1 = Math.max(0.5, 1 - 나감);
      const t = (t0 + t1) / 2 + ((i % 3) - 1) * 0.18 * (t1 - t0);
      const 보임 = (t1 - t0) * L;
      const r = Math.max(9, Math.min(Math.max(13, 20 * s), 보임 / 2 - 2));
      이동표.push({ x: a.x + dx * t, y: a.y + dy * t, r, 색, 수: e.이동량 });
    }
  });

  // 구역 칸
  구역들.forEach(z => {
    const p = 자리[z.id];
    const x0 = p.x - w / 2, y0 = p.y - h / 2;
    const 다켜짐 = !!z.점등;
    const 깜빡 = 깜빡구역.has(z.id);
    const 테두리 = 깜빡 ? '#ff4d4d' : z.경고 ? '#ff4d4d' : 다켜짐 ? '#ffd34d' : '#3a4a70';
    조각.push(`<g>`);
    조각.push(`<rect x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(14 * s).toFixed(1)}" fill="${다켜짐 ? '#3b3212' : '#18223a'}" stroke="${테두리}" stroke-width="${(깜빡 || z.경고 ? 6 : 3) * Math.max(s, 0.6)}"${깜빡 ? ' class="깜빡"' : ''}${다켜짐 ? ' filter="url(#불빛)"' : ''}/>`);
    const 이름크기 = Math.min(28 * s, (w * 0.9) / Math.max(4, String(z.이름).length));
    조각.push(`<text x="${p.x.toFixed(1)}" y="${(y0 + h * 0.22).toFixed(1)}" text-anchor="middle" font-size="${이름크기.toFixed(1)}" font-weight="700" fill="#f2f5ff">${이스(z.이름)}</text>`);
    if (z.팀 != null) 조각.push(`<text x="${p.x.toFixed(1)}" y="${(y0 + h * 0.37).toFixed(1)}" text-anchor="middle" font-size="${(17 * s).toFixed(1)}" fill="#9fb0d6">${이스(z.팀)}팀</text>`);
    if (z.경고) 조각.push(`<text x="${(x0 + w - 8 * s).toFixed(1)}" y="${(y0 + 22 * s).toFixed(1)}" text-anchor="end" font-size="${(16 * s).toFixed(1)}" font-weight="700" fill="#ff6b6b">경고</text>`);
    // 시설 창 · 점등이면 노란 불빛
    const 시설 = z.시설 || [];
    const 칸너비 = w / Math.max(1, 시설.length);
    const 창 = Math.min(38 * s, 칸너비 * 0.45);
    시설.forEach((f, j) => {
      const cx = x0 + 칸너비 * (j + 0.5);
      const cy = y0 + h * 0.52;
      조각.push(`<rect x="${(cx - 창 / 2).toFixed(1)}" y="${(cy - 창 / 2).toFixed(1)}" width="${창.toFixed(1)}" height="${창.toFixed(1)}" rx="${(5 * s).toFixed(1)}" fill="${f.점등 ? '#ffd34d' : '#2a3550'}" stroke="${f.점등 ? '#fff1b8' : '#4a5a80'}" stroke-width="2"${f.점등 ? ' filter="url(#불빛)"' : ''}/>`);
      // 시설 이름 · 앞에 구역 이름이 붙어 있으면 떼고 짧게
      let 이름 = String(f.이름 || '');
      const 앞 = String(z.id) + ' ';
      if (이름.startsWith(앞)) 이름 = 이름.slice(앞.length);
      const 글크기 = Math.min(16 * s, (칸너비 * 0.92) / Math.max(3, 이름.length));
      조각.push(`<text x="${cx.toFixed(1)}" y="${(cy + 창 / 2 + 글크기 * 1.25).toFixed(1)}" text-anchor="middle" font-size="${글크기.toFixed(1)}" fill="#cfd8ee">${이스(이름)}</text>`);
      if (옵션.라벨 && f.확정방법 && f.점등) { // 2026-12-13 오류 고침 · 회수로 꺼진 시설에는 방법 라벨을 두지 않습니다
        조각.push(`<text x="${cx.toFixed(1)}" y="${(cy + 창 / 2 + 글크기 * 2.5).toFixed(1)}" text-anchor="middle" font-size="${(글크기 * 0.95).toFixed(1)}" font-weight="700" fill="#ffd34d">방법 ${f.확정방법}</text>`);
      }
    });
    조각.push(`</g>`);
  });
  이동표.forEach(m => {
    조각.push(`<circle cx="${m.x.toFixed(1)}" cy="${m.y.toFixed(1)}" r="${m.r.toFixed(1)}" fill="#0d1424" stroke="${m.색}" stroke-width="3"/>`);
    조각.push(`<text x="${m.x.toFixed(1)}" y="${(m.y + m.r * 0.38).toFixed(1)}" text-anchor="middle" font-size="${(m.r * 1.05).toFixed(1)}" font-weight="700" fill="#e8eefc">${m.수}</text>`);
  });
  조각.push(`</svg>`);
  요소.innerHTML = 조각.join('');

  // 깜빡임이 끝나는 때 한 번 더 그려 깜빡임을 끔
  if (최근.length) {
    const 남음 = Math.min(...최근.map(e => 깜빡때 - (서버지금 - e.때)));
    요소._도시지도.타이머 = setTimeout(() => { const d = 요소._도시지도; if (d && d.보기 === 보기) 도시지도(요소, 보기, 옵션); }, Math.max(50, 남음 + 30));
  }
}
if (typeof module !== 'undefined') module.exports = { 지도배치, 도시지도, 지도틀 };
