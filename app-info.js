(() => {
  // Saare links yahin badlein
  const L = window.SNT_LINKS = [
    ['YouTube', 'https://youtube.com/@devil_king.01r?si=3QkN826bob8v7rWs', 'fab fa-youtube'],
    ['Instagram', 'https://www.instagram.com/harshit_kumar_kaushal?avpt=N2FtM3R0NmFoZWRq', 'fab fa-instagram'],
    ['WhatsApp', 'https://wa.me/919129191898', 'fab fa-whatsapp'],
    ['Truecaller', 'https://www.truecaller.com/search/in/9129191898', 'fas fa-phone']
  ];
  window.sntLinks = () => '<div class="snt-links">' + L.map(([n, u, i]) => `<a href="${u}" target="_blank" rel="noopener noreferrer"><i class="${i}"></i>${n}</a>`).join('') + '</div>';
  document.body.insertAdjacentHTML('beforeend', `<div class="snt-modal" id="sntApp" role="dialog" aria-modal="true"><div class="snt-box">
    <div class="snt-head"><b>⚡ SYSTEM &amp; APP INFO</b><button type="button" data-close aria-label="Close">✕</button></div>
    <div class="snt-body">
      <div class="snt-stats"><div>🔋 BATTERY<b id="sntBat">—</b></div><div>🕒 CLOCK<b id="sntClock">—</b></div><div>📅 DATE<b id="sntDate">—</b></div></div>
      <h2>NIELIT O Level Master Portal</h2>
      <div class="snt-about"><p>Revision 5.1 study companion featuring structured JSON topics, quick notes, interactive SVG illustrations, practice quiz engine, and offline PWA support.</p><img class="snt-photo" id="sntPhoto" src="developer.png" alt="Developer profile kholein"></div>
      <small>Developed independently • Not affiliated with NIELIT.</small>
      ${sntLinks()}
    </div></div></div>`);
  const m = document.getElementById('sntApp'), $ = id => document.getElementById(id);
  let timer;
  const tick = () => { const d = new Date(); $('sntClock').textContent = d.toLocaleTimeString('en-GB'); $('sntDate').textContent = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }); };
  const close = () => { m.classList.remove('open'); clearInterval(timer); };
  window.openAppInfo = () => {
    m.classList.add('open'); tick(); clearInterval(timer); timer = setInterval(tick, 1000);
    navigator.getBattery?.().then(b => $('sntBat').textContent = Math.round(b.level * 100) + '%').catch(() => {});
  };
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) close(); });
  $('sntPhoto').addEventListener('click', () => { if (window.openDevInfo) { close(); openDevInfo(); } });
})();

// Quick Actions menu
(() => {
  let installEvent = null;
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; });
  const items = [['app', '⚡ App Info'], ['dev', '💻 Developer Info'], ['install', '📲 Install App'], ['share', '🔗 Share Portal']];
  document.body.insertAdjacentHTML('beforeend', `<div class="snt-modal" id="sntQuick" role="dialog" aria-modal="true"><div class="snt-box snt-small">
    <div class="snt-head"><b>📌 QUICK ACTIONS</b><button type="button" data-close aria-label="Close">✕</button></div>
    <div class="snt-body">${items.map(([a, t]) => `<button type="button" class="snt-act" data-act="${a}">${t}</button>`).join('')}</div></div></div>`);
  const m = document.getElementById('sntQuick'), close = () => m.classList.remove('open');
  window.openQuickActions = () => m.classList.add('open');
  const actions = {
    app: () => window.openAppInfo?.(),
    dev: () => window.openDevInfo?.(),
    install: async () => {
      if (matchMedia('(display-mode: standalone)').matches) return alert('App pehle se install hai.');
      if (!installEvent) return alert('Browser menu (⋮) mein "Install app" ya "Add to Home screen" dabayein.');
      installEvent.prompt(); await installEvent.userChoice; installEvent = null;
    },
    share: async () => {
      const url = new URL('index.html', location.href).href;
      try {
        if (navigator.share) await navigator.share({ title: 'SNT Institute Portal', text: 'SNT Institute ka student portal dekhein', url });
        else { await navigator.clipboard.writeText(url); alert('Link copy ho gaya'); }
      } catch (e) { if (e.name !== 'AbortError') alert('Share nahi hua: ' + url); }
    }
  };
  m.addEventListener('click', e => {
    if (e.target === m || e.target.closest('[data-close]')) return close();
    const b = e.target.closest('[data-act]');
    if (b) { close(); actions[b.dataset.act](); }
  });
})();
