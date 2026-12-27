(() => {
  // Saare links yahin badlein
  const L = window.SNT_LINKS = [
    ['YouTube', 'https://youtube.com/@devil_king.01r?si=3QkN826bob8v7rWs', 'fab fa-youtube'],
    ['Instagram', 'https://www.instagram.com/kaushalji.011', 'fab fa-instagram'],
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
