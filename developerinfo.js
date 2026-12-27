(() => {
  const cards = [['High School (10th)', '86% Marks', 'g'], ['Intermediate (12th)', '76% Marks', 'g'], ['ITI Certification', 'COPA Trade', 'b'], ['NIELIT Qualification', 'O-Level (IT)', 'b']];
  const skills = ['HTML5 / CSS3', 'JavaScript , angular javascript', 'Python', 'IOT', 'photo editing,AI', 'TallyERP9, Tallyprime', 'MS-Office'];
  document.body.insertAdjacentHTML('beforeend', `<div class="snt-modal" id="sntDev" role="dialog" aria-modal="true"><div class="snt-box">
    <div class="snt-head"><b>💻 DEVELOPER PROFILE</b><button type="button" data-close aria-label="Close">✕</button></div>
    <div class="snt-body">
      <div class="dev-id"><img class="snt-photo big" src="developer.png" alt="kaushalji"><div><h2>kaushalji</h2><h3>Full Stack Web Developer &amp; Tech Educator</h3><small>Senior Trainer @ SNT Computer Institute</small></div></div>
      <p class="dev-about">Passionate web developer and computer instructor dedicated to training students in IT, modern web technologies, and practical accounting systems.</p>
      <h4>🎓 ACADEMIC &amp; TECHNICAL CREDENTIALS</h4>
      <div class="dev-grid">${cards.map(([a, b, c]) => `<div class="dev-card">${a}<b class="${c}">${b}</b></div>`).join('')}</div>
      <div class="dev-card dev-special">Specialization:<b>Tally Prime with Adv. Excel</b></div>
      <h4>⚡ TECHNICAL EXPERTISE</h4>
      <div class="dev-skills">${skills.map(s => `<span>${s}</span>`).join('')}</div>
      ${window.sntLinks ? sntLinks() : ''}
    </div></div></div>`);
  const m = document.getElementById('sntDev');
  window.openDevInfo = () => m.classList.add('open');
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) m.classList.remove('open'); });
})();
