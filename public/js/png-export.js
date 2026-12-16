// 미리보기 영역(#card)만 PNG로 바꾸고 저장한다.
window.PngExport = (function () {
  const SCALE = 2; // 1080px 너비를 2배인 2160px로 저장
  const FONT_TIMEOUT = 10000;
  const FONTS = ['400 40px "Gowun Batang"', '700 40px "Gowun Batang"', '400 40px "Gowun Dodum"'];

  // 글꼴이 모두 준비될 때까지 기다린다. 실패하면 다른 글꼴로 저장하지 않고 오류를 낸다.
  async function waitForFonts(text) {
    let timer;
    const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('FONT')), FONT_TIMEOUT); });
    try {
      const loaded = await Promise.race([Promise.all(FONTS.map((f) => document.fonts.load(f, text + '가A'))), timeout]);
      if (loaded.some((faces) => faces.length === 0)) throw new Error('FONT');
      await Promise.race([document.fonts.ready, timeout]);
    } catch (e) {
      throw new Error('FONT');
    } finally {
      clearTimeout(timer);
    }
  }

  async function toPng(element) {
    const options = { width: element.offsetWidth, height: element.offsetHeight, pixelRatio: SCALE, fontEmbedCSS: window.CARD_FONT_CSS };
    // 사파리는 첫 변환에서 글꼴이 빠질 수 있어 한 번 미리 변환한다.
    await htmlToImage.toBlob(element, options);
    const blob = await htmlToImage.toBlob(element, options);
    if (!blob) throw new Error('EMPTY');
    return blob;
  }

  // 예: 교회절기안내판_부활절연합예배_20270328.png
  function fileName(category, title) {
    const d = new Date(), two = (n) => String(n).padStart(2, '0');
    const clean = (s) => s.replace(/[\\/:*?"<>|.\s\u0000-\u001f]+/g, '');
    return [clean(category), clean(title), `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}`].filter(Boolean).join('_') + '.png';
  }

  function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  return { waitForFonts, toPng, fileName, download };
})();