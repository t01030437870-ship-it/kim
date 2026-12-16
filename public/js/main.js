// 화면 전환(로그인, 작업물 목록, 편집)과 저장·불러오기·삭제
(function () {
  const $ = (id) => document.getElementById(id);
  const { categories, borders, draw } = window.CHURCH_DESIGNS;
  let signedIn = false, stale = true, listRun = 0;

  function message(error) {
    switch (error && error.code) {
      case 'auth/invalid-credential': case 'auth/invalid-login-credentials': case 'auth/wrong-password': case 'auth/user-not-found':
        return '이메일이나 비밀번호가 맞지 않습니다.';
      case 'auth/invalid-email': return '이메일 주소를 다시 확인해 주세요.';
      case 'auth/user-disabled': return '사용이 중지된 계정입니다. 계정 관리자에게 문의해 주세요.';
      case 'auth/too-many-requests': return '여러 번 실패해 잠시 막혔습니다. 조금 뒤에 다시 시도해 주세요.';
      case 'auth/api-key-not-valid.-please-pass-a-valid-api-key.': case 'auth/invalid-api-key': return 'Firebase 설정값이 올바르지 않습니다. js/firebase-config.js를 확인해 주세요.';
      case 'permission-denied': return '권한이 없습니다. 담당자 등록과 보안 규칙을 확인해 주세요.';
      case 'resource-exhausted': return '오늘의 무료 사용량을 모두 썼습니다. 내일 다시 시도해 주세요.';
      case 'timeout': case 'unavailable': case 'auth/network-request-failed': return '서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.';
      default: return '문제가 생겼습니다. 다시 시도해 주세요.';
    }
  }

  function setStatus(id, text, isError) {
    $(id).textContent = text;
    $(id).className = `status ${isError ? 'error' : ''}`;
  }

  /* ---------- 화면 전환 ---------- */
  const route = () => (location.hash === '#edit' ? 'edit' : 'list');

  function show() {
    // Firebase 설정값이 비어 있으면 편집과 PNG 저장만 쓴다.
    // 설정값을 채우면 로그인 전에는 어떤 주소로 와도 로그인 화면만 보인다.
    const view = !Store.configured ? 'edit' : signedIn ? route() : 'login';
    $('viewLogin').hidden = view !== 'login';
    $('viewList').hidden = view !== 'list';
    $('viewEdit').hidden = view !== 'edit';
    $('nav').hidden = !signedIn;
    $('store').hidden = !Store.configured;
    $('jump').hidden = view !== 'edit';
    for (const a of $('nav').querySelectorAll('a')) a.toggleAttribute('aria-current', a.hash === '#' + view);
    if (view === 'edit') Editor.refresh();
    if (view === 'list' && stale) loadList(false);
  }

  function go(name) {
    if (location.hash === '#' + name) show();
    else location.hash = name;
    window.scrollTo(0, 0);
  }

  const mayDiscard = () => !Editor.isDirty() || confirm('편집 중인 내용이 저장되지 않았습니다. 버리고 계속할까요?');

  /* ---------- 작업물 목록 ---------- */
  function row(item) {
    const c = categories.find((x) => x.id === item.category) || categories[0];
    const t = c.themes.find((x) => x.id === item.themeId) || c.themes[0];
    const b = borders.find((x) => x.id === item.borderId) || borders[0];
    const li = document.createElement('li');
    li.innerHTML = `<div class="thumb">${draw(t, b, c.height, `n-${item.id}-`)}</div>
      <div class="about"><h3></h3><p></p></div>
      <div class="buttons"><button type="button" data-do="load">불러오기</button></div>`;
    // 사용자가 쓴 글은 HTML로 해석되지 않도록 textContent로만 넣는다.
    li.querySelector('h3').textContent = item.title || '제목 없음';
    li.querySelector('p').textContent = [c.name, item.createdAt && item.createdAt.toLocaleDateString('ko-KR', { dateStyle: 'medium' }), item.mine && '내 작업물'].filter(Boolean).join(' · ');
    li.querySelector('[data-do="load"]').addEventListener('click', () => {
      if (!mayDiscard()) return;
      Editor.load(item);
      $('source').hidden = false;
      $('source').textContent = `불러온 작업물: ${item.title || '제목 없음'}. 새로 저장해도 원본은 그대로 남습니다.`;
      go('edit');
    });
    if (item.mine) {
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'danger';
      del.textContent = '삭제';
      del.addEventListener('click', () => remove(item, li, del));
      li.querySelector('.buttons').append(del);
    }
    return li;
  }

  async function loadList(next) {
    const run = ++listRun;
    $('more').disabled = true;
    if (!next) { $('items').replaceChildren(); $('more').hidden = true; }
    setStatus('listStatus', '목록을 불러오고 있습니다.');
    try {
      const { items, more } = await Store.list(next);
      if (run !== listRun) return; // 그사이 새로 요청했거나 로그아웃함
      $('items').append(...items.map(row));
      $('more').hidden = !more;
      stale = false;
      setStatus('listStatus', $('items').children.length ? '' : '아직 저장된 작업물이 없습니다. 새로 만들기를 눌러 시작해 주세요.');
    } catch (e) {
      if (run !== listRun) return;
      console.error(e);
      setStatus('listStatus', message(e), true);
    }
    $('more').disabled = false;
  }

  async function remove(item, li, button) {
    if (!confirm(`“${item.title || '제목 없음'}”을(를) 삭제할까요? 삭제하면 되돌릴 수 없습니다.`)) return;
    button.disabled = true;
    try {
      await Store.remove(item.id);
      li.remove();
      setStatus('listStatus', '삭제했습니다.');
    } catch (e) {
      console.error(e);
      button.disabled = false;
      setStatus('listStatus', `삭제가 확인되지 않았습니다. ${message(e)}`, true);
    }
  }

  /* ---------- 새로 저장하기 ---------- */
  $('store').addEventListener('click', () => Editor.run($('store'), '저장 중', async (say) => {
    if (!Editor.isDirty()) return say('바뀐 내용이 없어 새로 저장하지 않았습니다.');
    say('작업물을 저장하고 있습니다.');
    const data = Editor.getData();
    try {
      await Store.create(data);
      Editor.markSaved(data);
      stale = true;
      $('source').hidden = true;
      say('새 작업물로 저장했습니다. 작업물 목록에서 볼 수 있습니다.');
    } catch (e) {
      console.error(e);
      stale = true; // 늦게라도 저장됐을 수 있으니 목록을 다시 읽게 한다
      say(e.code === 'timeout' ? '저장됐는지 확인하지 못했습니다. 인터넷 연결을 확인하고, 다시 저장하기 전에 작업물 목록을 먼저 봐 주세요.' : `저장하지 못했습니다. ${message(e)}`, true);
    }
  }));

  /* ---------- 로그인 ---------- */
  async function loginAction(text, action) {
    const buttons = $('loginForm').querySelectorAll('button');
    buttons.forEach((b) => { b.disabled = true; });
    setStatus('loginStatus', text);
    try {
      setStatus('loginStatus', (await action()) || '');
    } catch (e) {
      console.error(e);
      setStatus('loginStatus', message(e), true);
    }
    buttons.forEach((b) => { b.disabled = false; });
  }

  $('loginForm').addEventListener('submit', (event) => {
    event.preventDefault();
    loginAction('로그인하고 있습니다.', async () => {
      await Store.signIn($('email').value.trim(), $('password').value);
      $('password').value = '';
      return '담당자 정보를 확인하고 있습니다.';
    });
  });

  $('reset').addEventListener('click', () => {
    if (!$('email').reportValidity()) return;
    loginAction('메일을 보내고 있습니다.', async () => {
      await Store.resetPassword($('email').value.trim());
      return '등록된 이메일이라면 비밀번호 재설정 메일이 갑니다. 메일함을 확인해 주세요.';
    });
  });

  $('logout').addEventListener('click', () => {
    if (Editor.isBusy() || !mayDiscard()) return;
    Store.signOut();
  });

  function showProfile(profile) {
    $('whoRole').textContent = [profile.department, profile.role].filter(Boolean).join(' · ');
    $('whoEmail').textContent = profile.email;
  }

  function closeSession() {
    signedIn = false;
    showProfile({ email: '' });
    stale = true;
    listRun++;
    $('items').replaceChildren();
    Editor.reset(); // 함께 쓰는 컴퓨터에 내용이 남지 않게 한다
    $('source').hidden = true;
  }

  /* ---------- 시작 ---------- */
  $('newItem').addEventListener('click', () => {
    if (!mayDiscard()) return;
    Editor.reset();
    $('source').hidden = true;
    go('edit');
  });
  $('more').addEventListener('click', () => loadList(true));
  $('jump').addEventListener('click', () => $('preview').scrollIntoView());
  window.addEventListener('hashchange', () => {
    if (Editor.isBusy()) { history.replaceState(null, '', '#edit'); return; } // 저장 중에는 편집 화면을 유지
    show();
  });
  window.addEventListener('beforeunload', (event) => { if (Editor.isDirty()) event.preventDefault(); });

  show();
  if (Store.configured && !Store.loaded) {
    $('loginForm').querySelectorAll('button').forEach((b) => { b.disabled = true; });
    setStatus('loginStatus', 'Firebase를 불러오지 못했습니다. 인터넷 연결을 확인하고 새로고침해 주세요.', true);
  } else if (Store.configured) {
    setStatus('loginStatus', '로그인 상태를 확인하고 있습니다.');
    let rejected = '';
    Store.onUser(async (user) => {
      if (!user) {
        closeSession();
        show();
        setStatus('loginStatus', rejected, Boolean(rejected));
        rejected = '';
        return;
      }
      try {
        const profile = await Store.getProfile();
        if (profile) {
          signedIn = true;
          showProfile(profile);
          setStatus('loginStatus', '');
          show();
          return;
        }
        rejected = '담당자로 등록되지 않은 계정입니다. 계정 관리자에게 문의해 주세요.';
      } catch (e) {
        console.error(e);
        rejected = message(e);
      }
      Store.signOut();
    });
  }
})();