// Teeno file pages ka saajha code
firebase.initializeApp(window.firebaseConfig);
const db = firebase.database(), auth = firebase.auth(), $ = id => document.getElementById(id);
const MAX = 5 * 1024 * 1024;
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const size = n => n ? (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.ceil(n / 1024) + ' KB') : '';
const readFile = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); });

// Sirf admin: Database mein admins/UID = true hona chahiye
function adminOnly(start) {
  auth.onAuthStateChanged(async u => {
    const ok = u && (await db.ref('admins/' + u.uid).get().catch(() => null))?.val() === true;
    $('gate').hidden = !!ok; $('app').hidden = !ok;
    if (u && !ok) $('gmsg').textContent = 'Ye account admin nahi hai. UID: ' + u.uid;
    if (ok) start();
  });
  $('glogin').onclick = () => auth.signOut()
    .then(() => auth.signInWithEmailAndPassword($('gemail').value.trim(), $('gpass').value))
    .catch(() => $('gmsg').textContent = 'Login nahi hua');
}
