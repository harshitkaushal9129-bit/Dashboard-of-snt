// Teeno file pages ka saajha code
firebase.initializeApp(window.firebaseConfig);
const db = firebase.database(), auth = firebase.auth(), $ = id => document.getElementById(id);
const MAX = 5 * 1024 * 1024;
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const size = n => n ? (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.ceil(n / 1024) + ' KB') : '';
const readFile = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });

// Sirf yahi Gmail upload aur edit kar sakta hai
const ADMIN = 'harshitkaushal9129@gmail.com';
function adminOnly(start) {
  const gate = $('gate');
  gate.innerHTML = `<div id="login"><h2>Admin sign in</h2>
    <div class="cap"><canvas id="cimg" width="200" height="64" role="img" aria-label="Captcha code"></canvas><button id="cnew" aria-label="Naya captcha">↻</button></div>
    <input id="cin" placeholder="Upar wala code likhein" autocomplete="off" autocapitalize="characters" maxlength="5">
    <button id="glogin" class="main wide">Gmail se sign in karein</button></div>
    <div id="who" hidden><img class="face" src="kaushalji.png" alt="Kaushalji"><h2>Namaste, Kaushalji</h2>
    <button id="yes" class="main">Haan, main hoon</button><button id="no">Sign out</button></div>
    <p id="gmsg" role="status"></p>`;
  let code = '';
  const say = t => $('gmsg').textContent = t;
  const captcha = () => {
    const set = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', c = $('cimg').getContext('2d');
    const rnd = n => Math.floor(Math.random() * n);
    code = Array.from({ length: 5 }, () => set[rnd(set.length)]).join('');
    c.clearRect(0, 0, 200, 64);
    for (let i = 0; i < 8; i++) { c.strokeStyle = `hsl(${rnd(360)} 70% 60%)`; c.beginPath(); c.moveTo(rnd(200), rnd(64)); c.lineTo(rnd(200), rnd(64)); c.stroke(); }
    c.font = 'bold 34px monospace'; c.fillStyle = '#14103a';
    [...code].forEach((ch, i) => { c.save(); c.translate(24 + i * 35, 44); c.rotate((rnd(9) - 4) / 12); c.fillText(ch, -10, 0); c.restore(); });
    $('cin').value = '';
  };
  captcha();
  $('cnew').onclick = captcha;
  let started = false;
  const open = () => { gate.hidden = true; $('app').hidden = false; if (!started) { started = true; start(); } };
  auth.onAuthStateChanged(u => {
    const ok = u?.email === ADMIN && u.emailVerified;
    $('login').hidden = ok; $('who').hidden = !ok;
    if (ok && sessionStorage.getItem('kj') === u.uid) return open();
    gate.hidden = false; $('app').hidden = true;
  });
  $('yes').onclick = () => { sessionStorage.setItem('kj', auth.currentUser.uid); open(); };
  $('no').onclick = () => { sessionStorage.removeItem('kj'); say(''); auth.signOut().then(captcha); };
  $('glogin').onclick = () => {
    if ($('cin').value.trim().toUpperCase() !== code) { captcha(); return say('Captcha galat tha. Naya code likhein.'); }
    say('');
    const google = new firebase.auth.GoogleAuthProvider();
    google.setCustomParameters({ prompt: 'select_account' });
    auth.signInWithPopup(google).then(async r => {
      if (r.user.email !== ADMIN) { await auth.signOut(); say('Is Gmail ko upload ki ijazat nahi hai.'); }
      captcha();
    }).catch(e => { captcha(); say('Sign in nahi hua (' + e.code + ')'); });
  };
}
