(() => {
  const root = document.documentElement;
  const theme = document.querySelector('#theme');
  const language = document.querySelector('#language');
  const menu = document.querySelector('#menu');
  const nav = document.querySelector('#navigation');
  const header = document.querySelector('header');
  const links = Array.from(nav.querySelectorAll('a'));
  const sections = links.map(link => document.querySelector(link.hash));

  function save(key, value) {
    try { localStorage.setItem(key, value); } catch { /* Private browsing */ }
  }

  function renderPreferences() {
    const chinese = root.lang === 'zh-Hans';
    theme.setAttribute('aria-pressed', root.dataset.theme === 'night');
    language.setAttribute('aria-label', chinese ? 'Switch to English' : '切换到中文');
    document.querySelectorAll('[data-en]').forEach(el => {
      el.setAttribute('aria-label', chinese ? el.dataset.zh : el.dataset.en);
    });
    [theme, language, menu].forEach(el => { el.title = el.getAttribute('aria-label'); });
  }

  theme.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'night' ? 'day' : 'night';
    save('theme', root.dataset.theme);
    renderPreferences();
  });
  language.addEventListener('click', () => {
    root.lang = root.lang === 'en' ? 'zh-Hans' : 'en';
    save('language', root.lang);
    renderPreferences();
    updateSection();
  });

  function setMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', open);
  }
  menu.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    setMenu(open);
    if (open) links[0].focus({ preventScroll: true });
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) setMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!header.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  const mobile = matchMedia('(max-width: 800px)');
  mobile.addEventListener('change', () => setMenu(false));

  // Adjacent panels can share a row. Prefer the clicked anchor in that row.
  function updateSection() {
    const line = header.offsetHeight + 50;
    const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= root.scrollHeight - 2;
    const positions = sections.map(section => section.getBoundingClientRect().top);
    let active = 0;
    positions.forEach((top, index) => {
      if ((top < line || atEnd) && top > positions[active]) active = index;
    });
    const requested = links.findIndex(link => link.hash === location.hash);
    if (requested >= 0 && (positions[requested] === positions[active] ||
        (atEnd && positions[requested] > 0))) active = requested;
    const target = document.querySelector('.paper:target');
    if (atEnd && target && target.getBoundingClientRect().top > 0) {
      active = links.findIndex(link => link.hash === '#publications');
    }
    links.forEach((link, index) => {
      if (index === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', updateSection, { passive: true });
  window.addEventListener('resize', updateSection);
  window.addEventListener('hashchange', updateSection);

  document.querySelectorAll('.citation').forEach(box => {
    const button = box.querySelector('button');
    const text = box.querySelector('pre');
    const status = box.querySelector('[role="status"]');
    let timeout;
    button.hidden = false;
    button.addEventListener('click', async () => {
      const zh = root.lang === 'zh-Hans';
      try {
        await navigator.clipboard.writeText(text.textContent);
        status.textContent = zh ? '已复制' : 'Copied';
      } catch {
        // If clipboard access is blocked, leave the exact entry selected.
        const range = document.createRange();
        range.selectNodeContents(text);
        const selected = window.getSelection();
        selected.removeAllRanges();
        selected.addRange(range);
        status.textContent = zh ? '已选中，请手动复制' : 'Selected. Copy manually.';
      }
      clearTimeout(timeout);
      timeout = setTimeout(() => { status.textContent = ''; }, 3500);
    });
  });

  // Keep ordinary image URLs as the fallback for browsers without dialog.
  const viewer = document.querySelector('#viewer');
  const image = viewer.querySelector('img');
  if (viewer.showModal) {
    document.querySelectorAll('[data-preview]').forEach(link => {
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        image.src = link.href;
        image.alt = link.dataset.preview;
        viewer.querySelector('#caption').textContent = link.dataset.preview;
        viewer.showModal();
      });
    });
    viewer.addEventListener('click', event => {
      if (event.target === viewer) viewer.close();
    });
    viewer.addEventListener('close', () => image.removeAttribute('src'));
  }

  root.classList.add('js');
  document.querySelector('.controls').hidden = false;
  renderPreferences();
  updateSection();
})();
