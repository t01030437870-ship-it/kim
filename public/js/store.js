// Firebase 로그인과 notices 컬렉션 읽기·쓰기
window.Store = (function () {
  const config = window.FIREBASE_CONFIG || {};
  const configured = Boolean(config.apiKey && config.projectId);
  const loaded = typeof firebase !== 'undefined' && Boolean(firebase.firestore && firebase.auth);
  const PAGE = 20, TIMEOUT = 15000;
  let auth, db, cursor = null;

  if (configured && loaded) {
    firebase.initializeApp(config);
    auth = firebase.auth();
    db = firebase.firestore();
  }

  // 인터넷이 끊기면 Firestore는 끝없이 기다리므로 시간을 정해 둔다.
  function limited(promise) {
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(Object.assign(new Error('timeout'), { code: 'timeout' })), TIMEOUT);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
  }

  const str = (v) => (typeof v === 'string' ? v : '');

  function toNotice(doc) {
    const d = doc.data(), info = d.eventInfo || {};
    return {
      id: doc.id,
      category: str(d.category), themeId: str(d.themeId), borderId: str(d.borderId),
      title: str(d.title), verse: str(d.verse), body: str(d.body), closing: str(d.closing),
      eventInfo: { dateText: str(info.dateText), place: str(info.place) },
      mine: d.authorId === auth.currentUser.uid,
      createdAt: d.createdAt && d.createdAt.toDate ? d.createdAt.toDate() : null
    };
  }

  return {
    configured,
    loaded,
    onUser: (callback) => auth.onAuthStateChanged(callback),
    signIn: (email, password) => limited(auth.signInWithEmailAndPassword(email, password)),
    resetPassword: (email) => limited(auth.sendPasswordResetEmail(email)),
    signOut: () => auth.signOut(),

    // users 컬렉션에서 담당자 정보를 읽는다. 등록되지 않은 계정이면 null
    async getProfile() {
      const user = auth.currentUser;
      const doc = await limited(db.collection('users').doc(user.uid).get({ source: 'server' }));
      if (!doc.exists) return null;
      const d = doc.data();
      return { uid: user.uid, email: str(d.email) || user.email || '', department: str(d.department), role: str(d.role) };
    },

    // 최신순으로 20개씩. more가 참이면 다음 20개가 있을 수 있다.
    async list(next) {
      let query = db.collection('notices').orderBy('createdAt', 'desc').limit(PAGE);
      if (next && cursor) query = query.startAfter(cursor);
      const result = await limited(query.get({ source: 'server' }));
      if (result.docs.length) cursor = result.docs[result.docs.length - 1];
      return { items: result.docs.map(toNotice), more: result.docs.length === PAGE };
    },

    // 항상 새 문서를 만든다. 기존 문서를 고치는 함수는 일부러 두지 않았다.
    create(data) {
      const now = firebase.firestore.FieldValue.serverTimestamp();
      return limited(db.collection('notices').add(Object.assign({}, data, {
        authorId: auth.currentUser.uid, createdAt: now, updatedAt: now
      })));
    },

    remove: (id) => limited(db.collection('notices').doc(id).delete())
  };
})();