/* JUSOKU LP — コンセプト「充たす」の仕掛け
   1) ヘッダーの充足率メーター：読み進めた割合で黄が満ちる
   2) ヒーローの「JUSOKU」：空の文字が、スクロールで下から黄に充たされる
   3) 条件のチェック：見えたら1つずつ印が付く
   4) 組み合わせ：ピースを2つまで選ぶと、プランと月額が出る */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pad = n => String(Math.round(n)).padStart(3, '0');

  /* 1) メーター */
  const bar = $('.meter__bar i'), num = $('.meter__num');
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, scrollY / max) : 1;
    if (bar) bar.style.transform = `scaleX(${p})`;
    if (num) num.textContent = pad(p * 100) + '%';
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* 2) ヒーローの文字 */
  const word = $('[data-word]');
  // 画面の幅ぴったりに収める
  const fit = () => {
    if (!word) return;
    const e = $('.word__empty', word);
    word.style.fontSize = '100px';
    const w = e.scrollWidth;
    word.style.fontSize = (100 * word.clientWidth / w * 0.995) + 'px';
  };
  fit();
  addEventListener('resize', fit);
  if (document.fonts) document.fonts.ready.then(() => { fit(); window.ScrollTrigger && ScrollTrigger.refresh(); });
  if (word) {
    const full = $('.word__full', word), wn = $('[data-word-num]', word);
    const set = p => {
      full.style.setProperty('--fill-top', (100 - p) + '%');
      if (wn) wn.textContent = Math.round(p);
    };
    if (reduce || !window.gsap || !window.ScrollTrigger) { set(100); }
    else {
      const o = { p: 0 };
      set(0);
      // 読み込み直後に3割まで満ち、スクロールで100%へ
      gsap.to(o, { p: 30, duration: 1.6, delay: document.querySelector('[data-loader]') ? 1.4 : .4, ease: 'expo.out', onUpdate: () => set(o.p) });
      ScrollTrigger.create({
        trigger: word, start: 'top 85%', end: 'bottom 25%', scrub: true,
        onUpdate: s => { const p = 30 + s.progress * 70; if (p > o.p) { o.p = p; set(p); } }
      });
    }
  }

  /* 3) 条件のチェック */
  const checks = $('[data-checks]');
  if (checks) {
    const items = $$('li:not(.checks__head)', checks), cn = $('[data-checks-num]', checks);
    const tick = i => { items[i].classList.add('is-on'); if (cn) cn.textContent = i + 1; };
    if (reduce || !('IntersectionObserver' in window)) items.forEach((_, i) => tick(i));
    else new IntersectionObserver((es, ob) => es.forEach(e => {
      if (!e.isIntersecting) return;
      ob.disconnect();
      items.forEach((_, i) => setTimeout(() => tick(i), 250 + i * 320));
    }), { threshold: .5 }).observe(checks);
  }

  /* 4) 組み合わせ */
  const opts = $$('.opt');
  if (opts.length) {
    const slots = $$('[data-slot]'), name = $('[data-plan-name]'), price = $('[data-plan-price]'),
          unit = $('[data-plan-unit]'), note = $('[data-plan-note]');
    let picked = [];
    const showPrice = to => {
      if (reduce || !window.gsap) { price.textContent = to.toLocaleString(); return; }
      const from = parseInt(price.textContent.replace(/\D/g, '')) || 0, o = { v: from };
      gsap.to(o, { v: to, duration: .9, ease: 'expo.out', onUpdate: () => price.textContent = Math.round(o.v).toLocaleString() });
    };
    const render = () => {
      opts.forEach(b => b.setAttribute('aria-pressed', picked.includes(b.dataset.piece)));
      slots.forEach((s, i) => {
        const v = picked[i];
        s.textContent = v || '空き';
        s.classList.toggle('is-filled', !!v);
      });
      if (picked.length === 0) {
        name.textContent = 'ピースを選んでください'; price.textContent = '―'; unit.textContent = '';
        note.textContent = '選んだピースに合わせて、プランと月額が出ます。';
      } else if (picked.length === 1) {
        name.textContent = '個別プラン'; showPrice(198000); unit.textContent = '円／月';
        note.textContent = 'もう1つ選ぶと、ベースプラン（2ピース）になります。';
      } else {
        name.textContent = 'ベースプラン'; showPrice(298000); unit.textContent = '円／月';
        note.textContent = '2つのピースで、枠が充たされました。6か月の契約です。';
      }
    };
    opts.forEach(b => b.addEventListener('click', () => {
      const v = b.dataset.piece;
      if (picked.includes(v)) picked = picked.filter(x => x !== v);
      else if (picked.length < 2) picked.push(v);
      else { b.classList.remove('is-shake'); void b.offsetWidth; b.classList.add('is-shake'); note.textContent = '選べるのは2つまでです。どれかを外してください。'; return; }
      render();
    }));
    render();
  }
})();
