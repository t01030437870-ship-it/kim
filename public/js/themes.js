// 앱에 내장된 배경과 테두리. 외부 그림 없이 직접 그린 SVG만 사용한다.
// 글자가 놓이는 가운데는 비우고, 그림은 위쪽(250px까지)과 아래쪽(180px)에 둔다.
(function () {
  const W = 1080;

  /* ---------- 그림 조각 ---------- */

  // 같은 씨앗값이면 항상 같은 자리에 찍힌다.
  function scatter(seed, count, H, draw) {
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let s = '';
    for (let i = 0; i < count; i++) {
      const x = Math.round(rnd() * W), y = Math.round(rnd() * H), k = rnd();
      if (x > 80 && x < 1000 && y > 250 && y < H - 190) continue; // 글자 뒤는 비워 둔다
      s += draw(x, y, k);
    }
    return s;
  }

  const sky = (id, H, ...stops) =>
    `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map((c, i) =>
      `<stop offset="${i / (stops.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#${id})"/>`;

  const glow = (id, x, y, r, c, o = 0.6) =>
    `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset=".4" stop-color="${c}" stop-opacity="${o * 0.3}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs>
    <circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`;

  const mirror = (s) => `${s}<g transform="translate(${W} 0) scale(-1 1)">${s}</g>`;
  const at = (x, y, a, s) => `<g transform="translate(${x} ${y}) rotate(${a})">${s}</g>`;
  const dot = (x, y, r, c, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${o}"/>`;
  const stars = (seed, H) => scatter(seed, 260, H - 200, (x, y, k) => dot(x, y, (0.8 + k * 1.9).toFixed(1), '#fff', (0.2 + k * 0.5).toFixed(2)));

  const hill = (H, y1, y2, c) =>
    `<path d="M0 ${H - y1}Q270 ${H - y1 - 50} 560 ${H - (y1 + y2) / 2}T1080 ${H - y2}V${H}H0z" fill="${c}"/>`;

  const cross = (x, y, h, c) => {
    const w = h / 9;
    return `<path d="M${x - w / 2} ${y}h${w}v${h * 0.26}h${h * 0.24}v${w}h${-h * 0.24}V${y + h}h${-w}V${y + h * 0.26 + w}h${-h * 0.24}v${-w}h${h * 0.24}z" fill="${c}"/>`;
  };

  const star = (x, y, r, c) => {
    const q = r * 0.07, w = r * 0.72;
    return `<path d="M${x} ${y - r}Q${x + q} ${y - q} ${x + w} ${y}Q${x + q} ${y + q} ${x} ${y + r}Q${x - q} ${y + q} ${x - w} ${y}Q${x - q} ${y - q} ${x} ${y - r}z" fill="${c}"/>`;
  };

  const leaf = (x, y, l, a, c) => at(x, y, a, `<path d="M0 0Q${l * 0.5} ${-l * 0.36} ${l} 0Q${l * 0.5} ${l * 0.36} 0 0z" fill="${c}"/>`);

  const branch = (x, y, len, a, c, berry) => {
    let s = `<path d="M0 0H${len}" stroke="${c}" stroke-width="4" fill="none"/>`;
    for (let i = 0; i < 8; i++) {
      const p = (len * (i + 1)) / 8.5, l = 62 - i * 3.5;
      s += leaf(p, 0, l, i % 2 ? 42 : -42, c);
      if (berry && i % 3 === 1) s += dot(p, i % 2 ? -12 : 12, 10, berry) + dot(p + 18, i % 2 ? -16 : 16, 8, berry);
    }
    return at(x, y, a, s + leaf(len - 4, 0, 46, 0, c));
  };

  const flower = (x, y, r, c, mid) => {
    let s = '';
    for (let i = 0; i < 5; i++) s += `<ellipse cx="0" cy="${-r * 0.58}" rx="${r * 0.36}" ry="${r * 0.48}" fill="${c}" transform="rotate(${i * 72})"/>`;
    return at(x, y, x % 60, s + dot(0, 0, r * 0.2, mid));
  };

  const carnation = (x, y, r, c, dark) => {
    let s = '';
    for (const [n, k, col] of [[12, 1, c], [9, 0.68, dark], [6, 0.38, c]])
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        s += dot((Math.cos(t) * r * k * 0.72).toFixed(1), (Math.sin(t) * r * k * 0.72).toFixed(1), (r * 0.27).toFixed(1), col);
      }
    return at(x, y, 0, dot(0, 0, r * 0.75, c) + s);
  };

  const wheat = (x, y, h, lean, c) => {
    let s = `<path d="M0 0V${-h}" stroke="${c}" stroke-width="4"/><ellipse cx="0" cy="${-h - 8}" rx="7" ry="16" fill="${c}"/>`;
    for (let i = 0; i < 5; i++) for (const d of [-1, 1])
      s += `<ellipse cx="${d * 11}" cy="${-h + 14 + i * 17}" rx="7" ry="15" fill="${c}" transform="rotate(${d * 24} ${d * 11} ${-h + 14 + i * 17})"/>`;
    return at(x, y, lean, s);
  };

  const flame = (x, y, h, c, mid) => {
    const p = (k) => `M0 0C${-0.42 * h * k} ${-0.12 * h * k} ${-0.3 * h * k} ${-0.5 * h * k} ${0.04 * h * k} ${-h * k}C${0.08 * h * k} ${-0.66 * h * k} ${0.42 * h * k} ${-0.4 * h * k} 0 0z`;
    return at(x, y, 0, `<path d="${p(1)}" fill="${c}"/><path d="${p(0.55)}" fill="${mid}"/>`);
  };

  const tree = (x, y, w, h, c) => {
    let s = `<rect x="${x - w * 0.06}" y="${y - h * 0.12}" width="${w * 0.12}" height="${h * 0.14}" fill="#6b4a2f"/>`;
    for (const [b, t, k] of [[0.1, 0.55, 1], [0.35, 0.78, 0.78], [0.6, 1, 0.54]])
      s += `<path d="M${x - (w * k) / 2} ${y - h * b}H${x + (w * k) / 2}L${x} ${y - h * t}z" fill="${c}"/>`;
    return s;
  };

  const candle = (x, y, h, c, lit) =>
    `<rect x="${x - 20}" y="${y - h}" width="40" height="${h}" rx="4" fill="${c}"/><path d="M${x} ${y - h}v-12" stroke="#2a2036" stroke-width="3"/>` +
    (lit ? flame(x, y - h - 8, 44, '#ffc45a', '#fff3cf') : '');

  /* ---------- 배경 ---------- */
  // 색: title 제목, text 본문, sub 구절·일시, line 테두리

  const card = [
    { id: 'bethlehem-star', name: '성탄의 별', title: '#ffe9b0', text: '#fdf6e3', sub: '#d5e0f8', line: '#d9bd78',
      art: (p, H) => {
        const houses = [[300, 70, 52, 0], [362, 58, 78, 1], [416, 84, 46, 0], [496, 64, 92, 1], [556, 78, 58, 0], [630, 56, 74, 0], [682, 74, 50, 1], [752, 60, 40, 0]];
        return sky(p + 'sky', H, '#081230', '#16295c', '#40538c') + stars(1225, H) +
          `<defs><linearGradient id="${p}beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9b0" stop-opacity=".2"/><stop offset="1" stop-color="#ffe9b0" stop-opacity=".03"/></linearGradient></defs>
          <path d="M540 150L390 1290H690z" fill="url(#${p}beam)"/>` +
          glow(p + 'g', 540, 150, 230, '#ffe9b0') + star(540, 150, 94, '#fff3cf') + hill(H, 88, 134, '#1a2a58') +
          houses.map(([x, w, h, dome]) => `<g fill="#0b1636"><rect x="${x}" y="${1272 - h}" width="${w}" height="${h + 30}"/>${dome ? `<path d="M${x} ${1272 - h}a${w / 2} ${w / 2.4} 0 0 1 ${w} 0z"/>` : ''}</g>
            <rect x="${x + w / 2 - 5}" y="${1292 - h}" width="10" height="16" rx="5" fill="#ffd98a"/>`).join('') +
          hill(H, 44, 80, '#070e26');
      } },
    { id: 'manger', name: '구유', title: '#ffdf9c', text: '#fff4e0', sub: '#f3d3a4', line: '#c99a55',
      art: (p, H) => sky(p + 'sky', H, '#24140c', '#3d2415', '#5b3720') +
        mirror('<path d="M540 70L-20 262V216L540 24z" fill="#17100b"/>') +
        glow(p + 's', 540, 170, 130, '#ffe9b0') + star(540, 170, 56, '#fff3cf') +
        glow(p + 'g', 540, H - 120, 330, '#ffcf7a', 0.75) +
        `<path d="M0 ${H - 34}Q540 ${H - 64} 1080 ${H - 34}V${H}H0z" fill="#1c110a"/>
        <path d="M430 ${H - 26}L610 ${H - 122}M650 ${H - 26}L470 ${H - 122}" stroke="#2a180d" stroke-width="18" stroke-linecap="round"/>
        <path d="M412 ${H - 138}Q440 ${H - 178} 480 ${H - 156}Q540 ${H - 196} 600 ${H - 156}Q640 ${H - 178} 668 ${H - 138}z" fill="#f2c869"/>
        <path d="M400 ${H - 142}H680L640 ${H - 84}H440z" fill="#6b4022"/>` },
    { id: 'tree-wreath', name: '트리와 리스', title: '#9b241d', text: '#2c3a2c', sub: '#2f5c3c', line: '#b08a3c',
      art: (p, H) => `<rect width="${W}" height="${H}" fill="#f8f2e4"/>` +
        mirror(branch(-10, 40, 420, 12, '#2f6a45', '#b3261e') + branch(10, -10, 300, 48, '#487f58', '#b3261e')) +
        star(540, 120, 50, '#c99a3a') +
        `<path d="M0 ${H - 40}Q540 ${H - 80} 1080 ${H - 40}V${H}H0z" fill="#e6dcc2"/>` +
        [[80, 120, 150], [190, 90, 110], [290, 110, 130], [790, 110, 130], [890, 90, 110], [1000, 120, 150]].map(([x, w, h], i) => tree(x, H - 44, w, h, i % 2 ? '#487f58' : '#2f6a45')).join('') },
    { id: 'snowy-night', name: '눈 내리는 밤', title: '#ffffff', text: '#f2f7ff', sub: '#d3e4f7', line: '#a9c4e2',
      art: (p, H) => sky(p + 'sky', H, '#17304f', '#27486e', '#4d7196') +
        glow(p + 'm', 540, 140, 190, '#eaf3ff', 0.5) + dot(540, 140, 58, '#f4f8ff') +
        scatter(77, 260, H, (x, y, k) => dot(x, y, (2 + k * 6).toFixed(1), '#fff', (0.35 + k * 0.5).toFixed(2))) +
        hill(H, 110, 70, '#9db8d3') + tree(210, H - 96, 90, 120, '#1f4a52') + tree(290, H - 90, 70, 90, '#285a62') + tree(860, H - 76, 90, 120, '#1f4a52') +
        `<path d="M480 ${H - 70}v-60l54-38 54 38v60z" fill="#3a2c3a"/><path d="M460 ${H - 124}l74-54 74 54z" fill="#f4f8ff"/><rect x="525" y="${H - 112}" width="18" height="42" rx="9" fill="#ffd98a"/>` +
        cross(534, H - 218, 46, '#f4f8ff') + hill(H, 46, 84, '#f4f8ff') }
  ];

  const season = [
    { id: 'new-year', name: '신년', title: '#8f2d1b', text: '#3c2a24', sub: '#7a3d24', line: '#c8744a',
      art: (p, H) => sky(p + 'sky', H, '#fff6ea', '#ffe9d2', '#ffc9a0') +
        glow(p + 'g', 540, H - 110, 420, '#ff9a5a', 0.7) + dot(540, H - 96, 92, '#f0653a') +
        `<g fill="none" stroke="#b06a4c" stroke-width="5" stroke-linecap="round"><path d="M452 150q22-24 44 0q22-24 44 0"/><path d="M570 104q17-18 34 0q17-18 34 0"/><path d="M604 190q14-15 28 0q14-15 28 0"/></g>` +
        hill(H, 96, 60, '#c77a63') + hill(H, 36, 78, '#8d4a41') },
    { id: 'lent', name: '사순절·고난주간', title: '#f0dcff', text: '#f7f0fb', sub: '#dcc5ec', line: '#a284bd',
      art: (p, H) => {
        let thorns = '';
        for (let i = 0; i < 22; i++) {
          const t = (i / 22) * 360;
          thorns += `<path d="M0 -70l${i % 2 ? 8 : -8} ${i % 2 ? -26 : 24}" transform="rotate(${t})"/>`;
        }
        return sky(p + 'sky', H, '#24122f', '#45245a', '#7a4a78') + glow(p + 'g', 540, H - 150, 340, '#f2b8a0', 0.5) +
          at(540, 146, 0, `<g fill="none" stroke="#c9a6d8" stroke-width="5" stroke-linecap="round"><ellipse rx="72" ry="68"/><ellipse rx="66" ry="73" transform="rotate(30)"/><ellipse rx="66" ry="73" transform="rotate(-40)"/>${thorns}</g>`) +
          cross(540, H - 196, 150, '#1a0c22') + cross(390, H - 158, 106, '#1a0c22') + cross(690, H - 158, 106, '#1a0c22') + hill(H, 50, 50, '#1a0c22');
      } },
    { id: 'easter', name: '부활절', title: '#7a5200', text: '#3b3420', sub: '#6d5313', line: '#cfa640',
      art: (p, H) => {
        let rays = '';
        for (let i = 0; i < 24; i++) rays += `<path d="M0 0L-13 -310L13 -310z" transform="rotate(${i * 15})"/>`;
        return sky(p + 'sky', H, '#fff4c9', '#fffbea', '#eef6e0') +
          at(540, 140, 0, `<g fill="#ffd766" opacity=".35">${rays}</g>`) + glow(p + 'g', 540, 140, 200, '#fff', 0.95) + cross(540, 66, 150, '#b07d14') +
          hill(H, 104, 70, '#b5cf8d') +
          `<path d="M390 ${H - 30}a150 138 0 0 1 300 0z" fill="#a39a88"/><path d="M478 ${H - 30}v-34a62 62 0 0 1 124 0v34z" fill="#3d372e"/><circle cx="672" cy="${H - 74}" r="56" fill="#c3baa8" stroke="#8d8473" stroke-width="5"/>` +
          hill(H, 34, 44, '#86ad62') + [70, 170, 262, 800, 896, 1000].map((x, i) => `<path d="M${x} ${H - 20}v-60" stroke="#5f8a43" stroke-width="5"/>` + flower(x, H - 88 - (i % 2) * 14, 34, '#fff', '#e8b93a')).join('');
      } },
    { id: 'family', name: '어린이·어버이주일', title: '#a82c48', text: '#43333a', sub: '#8c3c50', line: '#d98a9b',
      art: (p, H) => sky(p + 'sky', H, '#fff3f2', '#fffaf5', '#eaf5ea') +
        mirror(leaf(120, 130, 110, 70, '#7fae7c') + leaf(190, 90, 110, 35, '#95bf8e') + carnation(100, 96, 66, '#e45c74', '#c93f5a') + carnation(214, 74, 46, '#f4a3b0', '#e57f92') + carnation(66, 206, 40, '#f4a3b0', '#e57f92')) +
        [60, 180, 300, 420, 540, 660, 780, 900, 1020].map((x, i) => `<path d="M${x} ${H}V${H - 90}" stroke="#7fae7c" stroke-width="7"/>` + leaf(x, H - 22, 56, -40, '#7fae7c') + leaf(x, H - 22, 56, -140, '#95bf8e') +
          carnation(x, H - 104 - (i % 2) * 18, 42, i % 2 ? '#e45c74' : '#f4a3b0', i % 2 ? '#c93f5a' : '#e57f92')).join('') },
    { id: 'pentecost', name: '성령강림절', title: '#ffe7a8', text: '#fff6ec', sub: '#ffdcb5', line: '#f0a860',
      art: (p, H) => sky(p + 'sky', H, '#6e1414', '#8a1f1a', '#a5331d') + glow(p + 'g', 540, 160, 260, '#ffc45a', 0.6) +
        flame(540, 244, 180, '#ff9d3c', '#ffe9a8') + flame(450, 236, 112, '#f57f2c', '#ffd27a') + flame(630, 236, 112, '#f57f2c', '#ffd27a') +
        Array.from({ length: 13 }, (_, i) => flame(i * 90, H + 12, 120 + (i % 3) * 32, i % 2 ? '#f57f2c' : '#d9531e', '#ffc45a')).join('') },
    { id: 'first-harvest', name: '맥추감사절', title: '#3f5f1d', text: '#33381f', sub: '#5a661f', line: '#a3ad55',
      art: (p, H) => sky(p + 'sky', H, '#e9f4f2', '#fbf8e2', '#f2e6ac') + glow(p + 'g', 540, 140, 190, '#ffd860', 0.5) + dot(540, 140, 62, '#f6c945') +
        hill(H, 84, 118, '#b9c56a') + hill(H, 44, 60, '#8fa244') +
        Array.from({ length: 27 }, (_, i) => wheat(i * 41 + 6, H + 10, 110 + ((i * 37) % 54), ((i * 23) % 17) - 8, i % 2 ? '#c99a2e' : '#dcb44c')).join('') },
    { id: 'thanksgiving', name: '추수감사절', title: '#8a3d12', text: '#402b1c', sub: '#7c4516', line: '#c48a45',
      art: (p, H) => {
        const persimmon = (x, r) => dot(x, H - 30 - r, r, '#e8772e') + dot(x - r * 0.3, H - 40 - r * 1.2, r * 0.2, '#f6a565') + [0, 90, 180, 270].map((a) => leaf(x, H - 28 - r * 2, r * 0.55, a + 45, '#5f7a36')).join('');
        const grapes = (x) => [[0, 0], [1, 0], [2, 0], [3, 0], [0.5, 1], [1.5, 1], [2.5, 1], [1, 2], [2, 2], [1.5, 3]].map(([a, b], i) => dot(x + a * 30, H - 140 + b * 27, 18, i % 2 ? '#6d3f7d' : '#80509a')).join('') + leaf(x + 45, H - 150, 64, -30, '#5f7a36');
        return sky(p + 'sky', H, '#fff5e2', '#fdeed2', '#f3d5a0') +
          mirror(leaf(40, 60, 130, 30, '#cf5a24') + leaf(150, 40, 110, 60, '#e09a35') + leaf(30, 170, 110, 10, '#b5472a') + leaf(250, 50, 90, 20, '#c97a2a') + wheat(330, 210, 130, -60, '#d0a03c')) +
          `<path d="M0 ${H - 46}Q540 ${H - 70} 1080 ${H - 46}V${H}H0z" fill="#a8692f"/>` +
          persimmon(390, 46) + persimmon(690, 46) + persimmon(590, 54) + persimmon(486, 50) + grapes(230) + grapes(766) +
          [70, 120, 170].map((x, i) => wheat(x, H - 20, 118, -14 + i * 14, '#c8922b') + wheat(W - x, H - 20, 118, 14 - i * 14, '#c8922b')).join('');
      } },
    { id: 'advent', name: '대림절·성탄절', title: '#ffe3a3', text: '#f8f1ff', sub: '#dccdf0', line: '#b59ad6',
      art: (p, H) => sky(p + 'sky', H, '#1a1238', '#2f2158', '#4d356f') + stars(412, H) + glow(p + 's', 540, 140, 170, '#ffe9b0', 0.5) + star(540, 140, 78, '#fff3cf') +
        glow(p + 'g', 540, H - 150, 380, '#ffc45a', 0.45) +
        candle(360, H - 50, 74, '#8f6cc0', true) + candle(480, H - 50, 88, '#8f6cc0', true) + candle(600, H - 50, 88, '#e59bb4', true) + candle(720, H - 50, 74, '#8f6cc0', true) +
        mirror(branch(560, H - 30, 320, 180, '#3f7a56', '#c9402f') + branch(560, H - 46, 290, 186, '#2f6a45')) }
  ];

  const letter = [
    { id: 'basic', name: '기본', title: '#1f3a5f', text: '#262c36', sub: '#3d5878', line: '#6f8bad',
      art: (p, H) => `<rect width="${W}" height="${H}" fill="#fdfcf8"/><rect width="${W}" height="150" fill="#1f3a5f"/><rect y="150" width="${W}" height="8" fill="#c9a24c"/>` + cross(540, 34, 92, '#f4e6c2') +
        `<rect y="${H - 74}" width="${W}" height="74" fill="#e8edf3"/>` },
    { id: 'spring', name: '봄 학기', title: '#3c6b3a', text: '#2f352b', sub: '#a0475f', line: '#93bb88',
      art: (p, H) => sky(p + 'sky', H, '#fdf1f2', '#fffdf8', '#eef7e8') +
        mirror(`<path d="M-10 150Q120 130 330 40" stroke="#8a6a52" stroke-width="9" fill="none"/>` + [[60, 126, 46], [150, 112, 40], [226, 76, 44], [306, 52, 34], [110, 194, 32], [200, 148, 28]].map(([x, y, r]) => flower(x, y, r, '#f4a9ba', '#d9667f')).join('')) +
        hill(H, 70, 96, '#bcd9a6') + hill(H, 34, 44, '#93bb78') + [90, 210, 330, 750, 870, 990].map((x, i) => `<path d="M${x} ${H}v-64" stroke="#5f8f52" stroke-width="5"/>` + flower(x, H - 76 - (i % 2) * 16, 30, i % 2 ? '#ffd45e' : '#fff', i % 2 ? '#d98a2a' : '#f2b93a')).join('') },
    { id: 'summer-school', name: '여름성경학교', title: '#0f5a86', text: '#1f343f', sub: '#a64b12', line: '#5fb0cf',
      art: (p, H) => {
        let rays = '';
        for (let i = 0; i < 12; i++) rays += `<path d="M-9 -78L0 -112L9 -78z" transform="rotate(${i * 30})"/>`;
        const wave = (y, c) => `<path d="M0 ${y}${Array.from({ length: 9 }, () => 'q30 -34 60 0t60 0').join('')}V${H}H0z" fill="${c}"/>`;
        const cloud = (x, y) => `<g fill="#fff"><circle cx="${x}" cy="${y}" r="38"/><circle cx="${x + 48}" cy="${y - 18}" r="48"/><circle cx="${x + 98}" cy="${y}" r="36"/><rect x="${x - 4}" y="${y}" width="106" height="38"/></g>`;
        return sky(p + 'sky', H, '#c4e9f7', '#f2fbfe', '#fffdf3') + at(540, 134, 0, `<g fill="#f7a928">${rays}</g>`) + dot(540, 134, 64, '#ffcb45') +
          cloud(120, 130) + cloud(830, 120) + wave(H - 116, '#a5dcec') + wave(H - 78, '#5fbcd8') + wave(H - 40, '#2d93b8') +
          `<path d="M720 ${H - 112}h150l-28 46h-94z" fill="#b5602c"/><path d="M790 ${H - 118}v-64l58 60z" fill="#fff" stroke="#d8e6ea" stroke-width="3"/>`;
      } },
    { id: 'autumn-winter', name: '가을·겨울 학기', title: '#7d3a1a', text: '#352c26', sub: '#4a5f3d', line: '#c19566',
      art: (p, H) => sky(p + 'sky', H, '#fbf0df', '#fffcf6', '#f3ebdf') +
        mirror(leaf(30, 50, 140, 28, '#d0702c') + leaf(150, 34, 110, 64, '#e0a03e') + leaf(20, 160, 110, 8, '#a8482a') + leaf(252, 40, 92, 30, '#b5652d') + dot(150, 170, 11, '#b3261e') + dot(174, 184, 11, '#b3261e')) +
        `<path d="M0 ${H - 50}Q540 ${H - 88} 1080 ${H - 50}V${H}H0z" fill="#e2d3bd"/>` +
        [[70, 110, 140], [170, 90, 106], [262, 70, 84], [818, 70, 84], [910, 90, 106], [1010, 110, 140]].map(([x, w, h], i) => tree(x, H - 50, w, h, i % 2 ? '#6f8a5c' : '#55724a')).join('') }
  ];

  /* ---------- 테두리 ---------- */
  const frame = (H, inset, c, w, extra = '') =>
    `<rect x="${inset}" y="${inset}" width="${W - inset * 2}" height="${H - inset * 2}" fill="none" stroke="${c}" stroke-width="${w}" ${extra}/>`;

  const borders = [
    { id: 'none', name: '없음', draw: () => '' },
    { id: 'line', name: '한 줄', draw: (H, c) => frame(H, 30, c, 4) },
    { id: 'double', name: '두 줄', draw: (H, c) => frame(H, 24, c, 7) + frame(H, 40, c, 2) },
    { id: 'round', name: '둥근 모서리', draw: (H, c) => frame(H, 30, c, 6, 'rx="44"') },
    { id: 'stitch', name: '바느질', draw: (H, c) => frame(H, 30, c, 5, 'rx="16" stroke-dasharray="22 14" stroke-linecap="round"') },
    { id: 'corner', name: '모서리 장식', draw: (H, c) => {
      const one = `<g fill="none" stroke="${c}" stroke-width="5"><path d="M30 190V30H190"/><path d="M50 130V50H130"/></g><path d="M50 72l22-22 22 22-22 22z" fill="${c}"/>`;
      const pair = mirror(one);
      return pair + `<g transform="translate(0 ${H}) scale(1 -1)">${pair}</g>`;
    } }
  ];

  window.CHURCH_DESIGNS = {
    borders,
    categories: [
      { id: 'card', name: '크리스마스카드', height: 1350, bodyMax: 150, dateRequired: false, themes: card,
        sample: { title: '기쁜 성탄을 축하합니다', body: '아기 예수님의 평안이\n가정마다 가득하시기를 기도합니다.', closing: '주일학교 교사 일동' } },
      { id: 'season', name: '교회 절기 안내판', height: 1350, bodyMax: 250, dateRequired: true, themes: season,
        sample: { title: '절기 예배 안내', body: '온 가족이 함께 드리는 예배에\n여러분을 초대합니다.', dateText: '○월 ○일 주일 오전 11시', closing: '예배부' } },
      { id: 'letter', name: '가정통신문', height: 1527, bodyMax: 350, dateRequired: false, themes: letter,
        sample: { title: '주일학교 가정통신문', body: '학부모님께\n주님의 이름으로 문안드립니다.\n전할 소식을 이곳에 적어 주세요.', closing: '주일학교 교사 일동' } }
    ],
    // prefix: 한 화면에 같은 배경을 여러 번 그려도 SVG id가 겹치지 않게 한다.
    draw(theme, border, H, prefix) {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" aria-hidden="true">${theme.art(prefix, H)}${border.draw(H, theme.line)}</svg>`;
    }
  };
})();
