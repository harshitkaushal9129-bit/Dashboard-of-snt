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
  auth.onAuthStateChanged(async u => {
    if (u) await u.reload().catch(() => {});
    const mine = u?.email === ADMIN, ok = mine && auth.currentUser.emailVerified;
    $('gate').hidden = !!ok; $('app').hidden = !ok;
    if (ok) return start();
    if (mine) { await u.sendEmailVerification().catch(() => {}); $('gmsg').textContent = 'Gmail par verification link dekhein (Spam bhi), phir dobara Login karein.'; }
    else if (u) $('gmsg').textContent = 'Is Gmail ko upload ki ijazat nahi hai.';
  });
  $('glogin').onclick = () => {
    const email = $('gemail').value.trim().toLowerCase(), pass = $('gpass').value;
    if (email !== ADMIN) return $('gmsg').textContent = 'Is Gmail ko upload ki ijazat nahi hai.';
    auth.signOut().then(() => auth.signInWithEmailAndPassword(email, pass)).catch(() => $('gmsg').textContent = 'Login nahi hua');
  };
}
