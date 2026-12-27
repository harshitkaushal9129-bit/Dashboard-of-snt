// Teeno file pages ka saajha code
firebase.initializeApp(window.firebaseConfig);
const db = firebase.database(), auth = firebase.auth(), $ = id => document.getElementById(id);
const MAX = 5 * 1024 * 1024;
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const size = n => n ? (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.ceil(n / 1024) + ' KB') : '';
const readFile = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });

// Sirf yahi Gmail upload aur edit kar sakta hai
const ADMIN = 'harshitkaushal9129@gmail.com';
// Official Google logo, Google ke apne server se
const GLOGO = 'https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg';
// Chehra milaan: sab kuch phone ke andar hota hai, photo kahin nahi bheji jati
const FACE = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/';
const LIMIT = 0.5; // jitna kam, utni sakht jaanch
let faceReady;
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
async function faces(src) {
  const all = await faceapi.detectAllFaces(await loadImg(src), new faceapi.TinyFaceDetectorOptions({ inputSize: 416 })).withFaceLandmarks().withFaceDescriptors();
  return all.map(f => f.descriptor);
}
function loadFace() {
  return faceReady ||= (async () => {
    await new Promise((ok, no) => { const s = document.createElement('script'); s.src = FACE + 'dist/face-api.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    await Promise.all(['tinyFaceDetector', 'faceLandmark68Net', 'faceRecognitionNet'].map(n => faceapi.nets[n].loadFromUri(FACE + 'model')));
    const [ref] = await faces('kaushalji.png');
    if (!ref) throw new Error('reference');
    return ref;
  })().catch(e => { faceReady = null; throw e; });
}
function adminOnly(start) {
  const gate = $('gate');
  gate.innerHTML = `
    <div id="s-login"><button id="glogin" class="gbtn" aria-label="Gmail se sign in karein"><img src="${GLOGO}" alt=""></button><h2>Gmail se sign in karein</h2></div>
    <div id="s-photo" hidden><h2 id="title"></h2>
      <div class="pair"><figure><img class="face" src="kaushalji.png" alt="Kaushalji"><figcaption>Kaushalji</figcaption></figure>
      <figure><img class="face" id="mine" alt="Aapki photo" hidden><div class="face empty" id="empty">?</div><figcaption>Aapki photo</figcaption></figure></div>
      <div id="choose"><label class="btn">🤳 Selfie lein<input type="file" accept="image/*" capture="user" hidden></label>
        <label class="btn">🖼️ File se chunein<input type="file" accept="image/*" hidden></label>
        <p>Photo ek hi baar lagani hai. Ye sirf isi phone mein save hogi.</p>
        <button id="send" class="main wide" disabled>Submit karein</button></div>
      <button id="next" class="main wide" hidden>Aage badhein</button></div>
    <div id="s-cap" hidden><h2>Captcha bharein</h2>
      <div class="cap"><canvas id="cimg" width="200" height="64" role="img" aria-label="Captcha code"></canvas><button id="cnew" aria-label="Naya captcha">↻</button></div>
      <input id="cin" placeholder="Upar wala code likhein" autocomplete="off" autocapitalize="characters" maxlength="5">
      <button id="save" class="main wide">Photo pakki save karein</button><button id="back">Wapas</button></div>
    <p id="gmsg" role="status"></p>`;
  const say = t => $('gmsg').textContent = t;
  const step = id => ['s-login', 's-photo', 's-cap'].forEach(x => $(x).hidden = x !== id);
  let code = '', photo = '', started = false, turn = 0;
  // Photo sirf isi phone/browser mein rehti hai, Firebase mein nahi
  const KEY = 'kj-photo-matched';
  const load = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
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
  const show = src => { $('mine').src = src; $('mine').hidden = false; $('empty').hidden = true; };
  const saved = src => {
    photo = src; show(src); step('s-photo');
    $('title').textContent = 'Namaste, Kaushalji';
    $('choose').hidden = true; $('next').hidden = false;
  };
  const open = () => {
    $('profile').innerHTML = `<div class="disco me"><img alt="Profile photo"><div><b>Kaushalji</b><small>${esc(ADMIN)}</small></div><button id="out">Sign out</button></div>`;
    $('profile').querySelector('img').src = photo;
    $('out').onclick = () => { sessionStorage.removeItem('kj'); auth.signOut().then(() => location.reload()); };
    gate.hidden = true; $('app').hidden = false;
    if (!started) { started = true; start(); }
  };
  auth.onAuthStateChanged(u => {
    gate.hidden = false; $('app').hidden = true; say('');
    if (!(u?.email === ADMIN && u.emailVerified)) return step('s-login');
    const src = load();
    if (src) { saved(src); if (sessionStorage.getItem('kj') === u.uid) open(); }
    else { step('s-photo'); $('title').textContent = 'Confirmation ke liye apni photo lagayein'; }
  });
  $('glogin').onclick = () => {
    say('');
    const google = new firebase.auth.GoogleAuthProvider();
    google.setCustomParameters({ prompt: 'select_account' });
    auth.signInWithPopup(google).then(async r => {
      if (r.user.email !== ADMIN) { await auth.signOut(); say('Is Gmail ko ijazat nahi hai.'); }
    }).catch(e => say('Sign in nahi hua (' + e.code + ')'));
  };
  gate.querySelectorAll('input[type=file]').forEach(input => input.onchange = () => {
    const file = input.files[0]; if (!file) return;
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = img.width * k; c.height = img.height * k;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const data = c.toDataURL('image/jpeg', 0.85); URL.revokeObjectURL(url);
      const my = ++turn;
      photo = ''; $('send').disabled = true; show(data); say('Chehra milaya ja raha hai…');
      loadFace().then(async ref => {
        const found = await faces(data);
        if (my !== turn) return;
        if (found.length !== 1) return say(found.length ? '❌ Photo mein sirf ek chehra hona chahiye.' : '❌ Chehra nahi dikha. Saaf roshni mein dobara lein.');
        if (faceapi.euclideanDistance(ref, found[0]) > LIMIT) return say('❌ Photo match nahi hui. Aage nahi badh sakte.');
        photo = data; $('send').disabled = false; say('✅ Photo match ho gayi. Submit karein.');
      }).catch(() => { if (my === turn) say('Jaanch shuru nahi hui. Internet check karke photo dobara chunein.'); });
    };
    img.onerror = () => { URL.revokeObjectURL(url); say('Ye photo nahi khuli. Dusri chunein.'); };
    img.src = url; input.value = '';
  });
  $('send').onclick = () => { say(''); captcha(); step('s-cap'); };
  $('cnew').onclick = captcha;
  $('back').onclick = () => { say(''); step('s-photo'); };
  $('save').onclick = () => {
    if ($('cin').value.trim().toUpperCase() !== code) { captcha(); return say('Captcha galat tha. Naya code likhein.'); }
    try { localStorage.setItem(KEY, photo); say(''); saved(photo); }
    catch (e) { say('Photo save nahi hui. Private/Incognito mode band karein.'); }
  };
  $('next').onclick = () => { sessionStorage.setItem('kj', auth.currentUser.uid); open(); };
}
