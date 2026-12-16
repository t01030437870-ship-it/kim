(function () {
  const W = 1080;
  const { categories, borders, draw } = window.CHURCH_DESIGNS;
  const FIELDS = ['title', 'verse', 'body', 'dateText', 'place', 'closing'];
  const LABELS = { title: '제목', dateText: '일시', body: '본문', closing: '맺음말·부서명' };

  // 글이 길면 앞에서부터 차례로 시도한다. 본문은 34px 아래로 줄이지 않는다.
  const CARD_SIZES = [
    { title: 88, verse: 36, body: 46, info: 38, closing: 40, gap: 36 },
    { title: 76, verse: 34, body: 42, info: 36, closing: 38, gap: 30 },
    { title: 66, verse: 33, body: 38, info: 34, closing: 36, gap: 24 },
    { title: 56, verse: 32, body: 34, info: 32, closing: 34, gap: 18 }
  ];
  const LETTER_SIZES = [
    { title: 66, verse: 36, body: 42, info: 38, closing: 40, gap: 34 },
    { title: 60, verse: 34, body: 38, info: 36, closing: 38, gap: 28 },
    { title: 54, verse: 32, body: 34, info: 34, closing: 36, gap: 20 }
  ];

  const $ = (id) => document.getElementById(id);
  const form = $('form'), card = $('card');
  const out = (name) => card.querySelector(`[data-out="${name}"]`);

  // 화면 상태. 문구는 종류나 배경을 바꿔도 그대로 남는다.
  const state = {
    category: 'card',
    themes: Object.fromEntries(categories.map((c) => [c.id, c.themes[0].id])), // 종류마다 고른 배경을 기억
    border: 'none',
    text: Object.fromEntries(FIELDS.map((n) => [n, '']))
  };

  const category = () => categories.find((c) => c.id === state.category);
  const theme = () => category().themes.find((t) => t.id === state.themes[state.category]);
  const border = () => borders.find((b) => b.id === state.border);

  function options(box, name, items, selected, picture) {
    box.innerHTML = items.map((item) =>
      `<label class="pick"><input type="radio" name="${name}" value="${item.id}"${item.id === selected ? ' checked' : ''}><span>${picture ? picture(item) : ''}<b>${item.name.replace('크리스마스카드', '크리스마스<wbr>카드')}</b></span></label>`).join('');
  }

  function renderCategory() {
    const c = category();
    options($('themes'), 'theme', c.themes, theme().id, (t) => draw(t, borders[0], c.height, `t-${t.id}-`));
    form.elements.body.maxLength = c.bodyMax;
    form.elements.title.placeholder = `예: ${c.sample.title}`;
    form.elements.body.placeholder = c.sample.body;
    form.elements.closing.placeholder = `예: ${c.sample.closing}`;
    $('dateReq').hidden = !c.dateRequired;
    card.dataset.category = c.id;
    card.style.height = c.height + 'px';
    resize();
  }

  function renderDesign() {
    const t = theme();
    for (const key of ['title', 'text', 'sub', 'line']) card.style.setProperty('--' + key, t[key]);
    $('cardArt').innerHTML = draw(t, border(), category().height, 'p-');
  }

  function renderText() {
    const c = category();
    for (const name of FIELDS) {
      const value = state.text[name].trim(), sample = value ? '' : c.sample[name] || '';
      const el = out(name);
      el.textContent = value || sample;
      el.hidden = !el.textContent;
      el.classList.toggle('sample', Boolean(sample));
      const max = form.elements[name].maxLength, count = document.querySelector(`[data-count="${name}"]`);
      count.textContent = `${state.text[name].length}/${max}`;
      count.classList.toggle('over', state.text[name].length > max);
    }
    $('cardInfo').hidden = out('dateText').hidden && out('place').hidden;
    renderStatus(fit());
    if (!saving) setSaveStatus('');
  }

  function fit() {
    for (const s of state.category === 'letter' ? LETTER_SIZES : CARD_SIZES) {
      $('cardInner').style.gap = s.gap + 'px';
      for (const name of ['title', 'verse', 'body', 'closing']) out(name).style.fontSize = s[name] + 'px';
      $('cardInfo').style.fontSize = s.info + 'px';
      if ($('cardInner').offsetHeight <= $('cardBox').clientHeight) return true;
    }
    return false;
  }

  // 저장을 막는 문제가 있으면 { text, kind, field }, 없으면 null
  function findProblem(fits) {
    const c = category();
    const required = ['title', ...(c.dateRequired ? ['dateText'] : []), 'body', 'closing'];
    const missing = required.filter((n) => !state.text[n].trim());
    if (state.text.body.length > c.bodyMax) return { text: `${c.name} 본문은 ${c.bodyMax}자까지입니다. 본문을 줄여 주세요.`, kind: 'error', field: 'body' };
    if (!fits) return { text: '글이 한 장보다 깁니다. 문구나 줄 수를 줄여 주세요.', kind: 'error', field: 'body' };
    if (missing.length) return { text: `남은 항목: ${missing.map((n) => LABELS[n]).join(', ')}`, kind: 'todo', field: missing[0] };
    return null;
  }

  function renderStatus(fits) {
    const problem = findProblem(fits);
    $('status').textContent = problem ? problem.text : '필요한 문구를 모두 입력했습니다.';
    $('status').className = `status ${problem ? problem.kind : ''}`;
  }

  /* ---------- 저장 공통 ---------- */
  let saving = false;

  function setSaveStatus(text, isError) {
    $('saveStatus').textContent = text;
    $('saveStatus').className = `status ${isError ? 'error' : ''}`;
  }

  // 글꼴과 입력 내용을 확인한 뒤 action을 실행한다. 그동안 입력과 다른 저장을 막는다.
  async function run(button, label, action) {
    if (saving) return;
    saving = true;
    const name = button.textContent, buttons = [$('save'), $('store')];
    buttons.forEach((b) => { b.disabled = true; });
    button.textContent = label;
    form.inert = true;
    let problem = null;
    try {
      setSaveStatus('글꼴을 확인하고 있습니다.');
      await PngExport.waitForFonts(card.textContent);
      renderText(); // 글꼴이 준비된 상태로 줄바꿈과 크기를 다시 맞춘다
      problem = findProblem(fit());
      if (problem) setSaveStatus(problem.text, true);
      else await action(setSaveStatus);
    } catch (e) {
      console.error(e);
      setSaveStatus(e.message === 'FONT' ? '글꼴을 불러오지 못해 저장하지 않았습니다. 다시 눌러 주세요.' : '이미지를 만들지 못했습니다. 다시 눌러 주세요.', true);
    }
    form.inert = false;
    saving = false;
    buttons.forEach((b) => { b.disabled = false; });
    button.textContent = name;
    if (problem) form.elements[problem.field].focus();
  }

  /* ---------- PNG 저장 ---------- */
  async function savePng(say) {
    say('이미지를 만들고 있습니다.');
    const blob = await PngExport.toPng(card);
    const name = PngExport.fileName(category().name, state.text.title);
    const inKakao = /KAKAOTALK/i.test(navigator.userAgent); // 카카오톡 안에서는 내려받기가 막힐 수 있다
    if (!inKakao) PngExport.download(blob, name);
    if (inKakao || matchMedia('(pointer: coarse)').matches) showResult(blob, inKakao);
    say(inKakao ? '이미지를 만들었습니다.' : `내려받기를 시작했습니다: ${name}`);
  }
  // 휴대폰: 자동 저장이 안 될 때 길게 눌러 저장할 수 있게 완성 이미지를 보여 준다.
  function showResult(blob, inKakao) {
    const reader = new FileReader();
    reader.onload = () => {
      $('resultImg').src = reader.result;
      $('resultText').textContent = '이미지가 저장되지 않았다면 아래 이미지를 길게 눌러 저장하세요.' +
        (inKakao ? ' 그래도 안 되면 크롬이나 사파리에서 이 앱을 열어 주세요.' : '');
      $('result').showModal();
    };
    reader.readAsDataURL(blob);
  }

  function resize() {
    const H = category().height;
    const desktop = matchMedia('(min-width: 1024px)').matches;
    const maxH = desktop ? window.innerHeight - 124 : Infinity; // PC에서는 한눈에 다 보이게
    const scale = Math.min($('preview').clientWidth / W, Math.max(maxH, 360) / H);
    $('stage').style.width = W * scale + 'px';
    $('stage').style.height = H * scale + 'px';
    $('scaler').style.transform = `scale(${scale})`;
  }

  form.addEventListener('input', (event) => {
    const { name, value } = event.target;
    if (name === 'category') { state.category = value; renderCategory(); renderDesign(); }
    else if (name === 'theme') { state.themes[state.category] = value; renderDesign(); setSaveStatus(''); return; }
    else if (name === 'border') { state.border = value; renderDesign(); setSaveStatus(''); return; }
    else state.text[name] = value;
    renderText();
  });
  form.addEventListener('submit', (event) => event.preventDefault());
  $('save').addEventListener('click', () => run($('save'), '저장 중', savePng));
  $('resultClose').addEventListener('click', () => $('result').close());
  window.addEventListener('resize', resize);
  new IntersectionObserver(([entry]) => $('jump').classList.toggle('hide', entry.isIntersecting)).observe($('stage'));

  const fontStyle = document.createElement('style');
  fontStyle.textContent = window.CARD_FONT_CSS;
  document.head.appendChild(fontStyle);

  /* ---------- 작업물과 화면 상태 주고받기 ---------- */
  function getData() {
    const t = (name) => state.text[name].trim();
    return {
      category: state.category, themeId: theme().id, borderId: state.border,
      title: t('title'), verse: t('verse'), eventInfo: { dateText: t('dateText'), place: t('place') },
      body: t('body'), closing: t('closing')
    };
  }

  let saved = ''; // 마지막으로 저장했거나 불러온 내용
  const markSaved = (data) => { saved = JSON.stringify(data); };

  function load(data) {
    const c = categories.find((x) => x.id === data.category) || categories[0];
    state.category = c.id;
    state.themes[c.id] = (c.themes.find((t) => t.id === data.themeId) || c.themes[0]).id;
    state.border = (borders.find((b) => b.id === data.borderId) || borders[0]).id;
    Object.assign(state.text, { title: data.title, verse: data.verse, body: data.body, closing: data.closing }, data.eventInfo);
    for (const name of FIELDS) form.elements[name].value = state.text[name];
    options($('categories'), 'category', categories, state.category);
    options($('borders'), 'border', borders, state.border);
    refresh();
    markSaved(getData());
  }

  function refresh() {
    renderCategory();
    renderDesign();
    renderText();
  }

  const reset = () => load({ category: 'card', title: '', verse: '', body: '', closing: '', eventInfo: { dateText: '', place: '' } });

  window.Editor = { getData, load, reset, refresh, run, markSaved, isBusy: () => saving, isDirty: () => JSON.stringify(getData()) !== saved };

  reset();
  // 글꼴이 바뀌면 줄바꿈도 달라지므로 다시 맞춘다.
  Promise.all(['400 40px "Gowun Batang"', '700 40px "Gowun Batang"', '400 40px "Gowun Dodum"'].map((f) => document.fonts.load(f, '가A'))).then(renderText, renderText);
})();