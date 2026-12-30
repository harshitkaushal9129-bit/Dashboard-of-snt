        import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
        import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
        import { getDatabase, ref, onValue, get, push, set } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";
        // config: firebase-config.js
        const app = initializeApp(firebaseConfig);
        const auth = getAuth(app);
        const db = getDatabase(app);

        const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

        window.toggleTheme = () => {
            document.body.classList.toggle('light-mode');
            const icon = document.querySelector('#theme-toggle i');
            if(document.body.classList.contains('light-mode')) { icon.className = 'fas fa-sun'; localStorage.setItem('snt-theme', 'light'); }
            else { icon.className = 'fas fa-moon'; localStorage.setItem('snt-theme', 'dark'); }
        };
        const savedTheme = localStorage.getItem('snt-theme');
        if (savedTheme === 'light') {
            document.body.classList.add('light-mode');
            setTimeout(() => { const icon = document.querySelector('#theme-toggle i'); if(icon) icon.className = 'fas fa-sun'; }, 100);
        }
        onAuthStateChanged(auth, async (user) => {
            if (user && await allowed(user)) {
                document.getElementById('auth-container').classList.add('hidden');
                document.getElementById('dashboard').classList.remove('hidden');
                document.getElementById('navbar').classList.remove('hidden');
                document.getElementById('ai-assistant-ui').classList.remove('hidden');
                const hr = new Date().getHours();
                document.getElementById('greeting-msg').innerText = hr < 12 ? "Good Morning" : hr < 17 ? "Good Afternoon" : "Good Evening";
                onValue(ref(db, 'students'), (snapshot) => {
                    if (snapshot.exists()) {
                        const sData = Object.values(snapshot.val()).find(s => clean(s.email) === clean(user.email));
                        if (sData) {
                            document.getElementById('user-name-home').innerText = sData.name;
                            document.getElementById('user-email-home').innerText = user.email;
                            document.getElementById('user-img-home').src = sData.profilePic || sData.profilePicture || user.photoURL;
                            
                            // Real-time Dynamic Bakaya Fees Calculation Logic Embedded Here
                            const history = sData.paymentHistory || [];
                            let totalPending = 0;
                            let regDateStr = sData.admissionDate || sData.registrationDate || sData.date;
                            let regDate = regDateStr ? new Date(regDateStr) : new Date();
                            if(isNaN(regDate.getTime())) regDate = new Date();

                            let checkDate = new Date(regDate.getFullYear(), regDate.getMonth(), 1);
                            let currentDate = new Date();

                            while(checkDate <= currentDate) {
                                let mName = MONTHS[checkDate.getMonth()];
                                let isPaid = history.find(p => p.month === mName);
                                if(!isPaid) {
                                    totalPending += 500; // Agar paid nahi hai toh ₹500 add hoga
                                }
                                checkDate.setMonth(checkDate.getMonth() + 1);
                            }

                            if (document.getElementById('user-pending-fees')) { 
                                document.getElementById('user-pending-fees').innerText = "₹" + totalPending; 
                            }

                            document.getElementById('user-name-profile').innerText = sData.name;
                            document.getElementById('user-img-profile').src = sData.profilePic || sData.profilePicture || user.photoURL;
                            document.getElementById('user-roll-profile').innerText = "ID: " + (sData.studentId || "NEW");
                            document.getElementById('p-father').innerText = sData.fatherName || '---';
                            document.getElementById('p-gender').innerText = sData.gender || '---';
                            document.getElementById('p-dob').innerText = sData.dob || '---';
                            document.getElementById('p-phone').innerText = sData.mobile || sData.phone || '---';
                            document.getElementById('p-course').innerText = Array.isArray(sData.courses) ? sData.courses.join(', ') : (sData.courses || '---');
                            document.getElementById('p-batch').innerText = Array.isArray(sData.batches) ? sData.batches.join(', ') : (sData.batches || '---');
                            document.getElementById('p-adm').innerText = sData.admissionDate || '---';
                            document.getElementById('p-addr').innerText = sData.address || '---';
                            const statusEl = document.getElementById('user-status-profile');
                            if (statusEl) { statusEl.innerText = sData.registrationStatus || "Guest"; statusEl.style.borderColor = sData.registrationStatus === "Active" ? "#10b981" : "#64748b"; statusEl.style.color = sData.registrationStatus === "Active" ? "#10b981" : "#64748b"; }
                        }
                    }
                });
                onValue(ref(db, 'notifications'), snapshot => {
                    const notifs = Object.values(snapshot.val() || {}).filter(n => !n.expiry || new Date(n.expiry) > new Date()).reverse();
                    const list = document.getElementById('notif-list');
                    list.innerHTML = notifs.map(n => `<div class="notif-item"><p class="text-white text-[12px] font-bold mb-1">${esc(n.title || 'Official Update')}</p><p class="text-slate-400 text-[11px]">${esc(n.message)}</p><p class="text-sky-500 text-[9px] font-black mt-2">${n.timestamp ? new Date(n.timestamp).toLocaleString('en-IN') : ''}</p></div>`).join('') || '<p class="text-slate-500 text-center text-[11px] py-10">No recent announcements.</p>';
                    latest = notifs.reduce((m, n) => n.timestamp > m ? n.timestamp : m, '');
                    const unseen = notifs.filter(n => n.timestamp > (localStorage.getItem('snt-seen') || ''));
                    document.getElementById('notif-badge').classList.toggle('hidden', !unseen.length);
                    lastUnseen = unseen[0];
                    phoneAlert();
                });
                renderMenu();
            }
        });
        const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
        let latest = '', lastUnseen = null;
        async function phoneAlert() {
            const n = lastUnseen;
            if (!n || !('Notification' in window) || Notification.permission !== 'granted' || n.timestamp <= (localStorage.getItem('snt-alerted') || '')) return;
            localStorage.setItem('snt-alerted', n.timestamp);
            const reg = await navigator.serviceWorker.ready;
            reg.showNotification('SNT Official Update', { body: n.message || '', icon: './SNT.jpg', image: n.imageUrl || undefined, tag: 'snt-' + n.timestamp });
        }
        window.enableAlerts = async () => {
            if (!('Notification' in window)) return alert('Is browser mein notification support nahi hai. iPhone par pehle app ko Home Screen par add karein.');
            const p = await Notification.requestPermission();
            if (p === 'granted') { document.getElementById('alert-btn').classList.add('hidden'); phoneAlert(); }
            else alert('Notification band hai. Browser ki site settings mein Allow karein.');
        };
        if ('Notification' in window && Notification.permission === 'granted') document.getElementById('alert-btn').classList.add('hidden');
        // Face match: developer.png वाले चेहरे से live camera का मिलान
        const FACE_LIB = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15';
        let faceOK = false, faceRef = null, faceBusy = false, faceLock = null;
        // Lock: Firebase 'faceLock' node. Khali ho to developer.png aur purana password
        const cleanPass = t => t.toLowerCase().replace(/[^a-z\u0900-\u097f]/g, '');
        const hashPass = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(cleanPass(t))))].map(b => b.toString(16).padStart(2, '0')).join('');
        const checkPass = async t => faceLock ? await hashPass(t) === faceLock.pass : /(kaushalji|koshalji|कौशलजी)/.test(cleanPass(t));
        const lockPhoto = () => faceLock?.photo || './developer.png';
        async function loadLock() {
            faceLock = (await get(ref(db, 'faceLock'))).val();
            faceRef = null;
            document.querySelectorAll('#face-ref img, #face-result img:not(#face-shot)').forEach(i => i.src = lockPhoto());
        }
        async function loadFace() {
            const api = await import(FACE_LIB + '/dist/face-api.esm.js');
            const models = FACE_LIB + '/model';
            await Promise.all([api.nets.tinyFaceDetector, api.nets.faceLandmark68Net, api.nets.faceRecognitionNet].map(n => n.loadFromUri(models)));
            const opts = new api.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.4 });
            const scan = el => api.detectSingleFace(el, opts).withFaceLandmarks().withFaceDescriptor();
            if (!faceRef) {
                const found = await scan(await api.fetchImage(lockPhoto()));
                if (!found) throw new Error('Lock wali photo mein chehra nahi mila');
                faceRef = found.descriptor;
            }
            return { api, scan };
        }
        function verifyFace() {
            return new Promise(resolve => {
                const video = $('face-video'), preview = $('face-preview'), input = $('face-file');
                const status = t => $('face-status').innerText = t;
                let stream = null, run = 0, models = null, mic = null;
                const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
                const stopMic = () => { if (mic) { mic.onend = mic.onresult = mic.onerror = null; mic.abort(); mic = null; } window.speechSynthesis?.cancel(); };
                const say = text => { if (!window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(text); u.lang = 'hi-IN'; speechSynthesis.speak(u); };
                const askPassword = src => {
                    $('face-mic').hidden = false;
                    status('Ye wahi main photo hai. Password bolkar batayein.');
                    say('यह वही फोटो है। बटन दबाकर पासवर्ड बोलें।');
                    $('face-mic').onclick = () => {
                        if (!Speech) return status('Is browser mein voice support nahi hai. Chrome mein kholein.');
                        stopMic();
                        window.isAssistantEnabled = false;
                        mic = new Speech();
                        mic.lang = 'en-IN';
                        mic.maxAlternatives = 5;
                        mic.onresult = async e => {
                            const ok = (await Promise.all([...e.results[0]].map(r => checkPass(r.transcript)))).includes(true);
                            stopMic();
                            if (ok) success(src);
                            else status('Password galat hai. Dobara bolein.');
                        };
                        mic.onerror = e => status(e.error === 'not-allowed' ? 'Mic permission Allow karein.' : 'Awaaz nahi suni. Dobara bolein.');
                        mic.onend = () => { if ($('face-status').innerText === 'Sun raha hoon...') status('Awaaz nahi suni. Dobara bolein.'); };
                        try { mic.start(); status('Sun raha hoon...'); } catch (e) { status('Mic shuru nahi hua. Dobara dabayein.'); }
                    };
                };
                const getModels = () => models ||= loadFace().catch(e => { models = null; throw e; });
                const stopCamera = () => { stream?.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; };
                const finish = ok => { run++; stopCamera(); stopMic(); $('face-modal').style.display = 'none'; resolve(ok); };
                const fail = e => status(e.name === 'NotAllowedError' ? 'Camera permission band hai. Settings mein Allow karein ya photo upload karein.' : 'Error: ' + e.message);
                const matches = (api, found) => found && api.euclideanDistance(faceRef, found.descriptor) < 0.5;
                const success = (src, byCamera) => {
                    $('face-change').hidden = !byCamera; // lock sirf live camera verify ke baad badlega
                    run++; stopCamera(); stopMic();
                    $('face-mic').hidden = true;
                    $('face-shot').src = src;
                    $('face-scan').hidden = $('face-tabs').hidden = true;
                    $('face-ref').hidden = true;
                    $('face-result').hidden = $('face-open').hidden = false;
                    status('✅ Face verify ho gaya');
                };
                const setTab = cam => {
                    stopMic();
                    $('face-mic').hidden = true;
                    $('face-tab-cam').classList.toggle('active', cam);
                    $('face-tab-up').classList.toggle('active', !cam);
                    video.hidden = !cam;
                    $('face-pick').hidden = cam;
                    preview.hidden = true;
                    input.value = '';
                };
                const useCamera = async () => {
                    const id = ++run;
                    stopCamera(); setTab(true);
                    try {
                        status('Camera khul raha hai...');
                        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
                        if (id !== run) return s.getTracks().forEach(t => t.stop());
                        stream = video.srcObject = s;
                        await video.play();
                        status('Face model load ho raha hai...');
                        const { api, scan } = await getModels();
                        if (id !== run) return;
                        status('Camera ki taraf seedha dekhein');
                        const end = Date.now() + 30000;
                        let hits = 0;
                        while (id === run && Date.now() < end) {
                            const found = await scan(video);
                            if (id !== run) return;
                            if (matches(api, found)) hits++;
                            else { hits = 0; if (found) status('Chehra match nahi ho raha...'); }
                            if (hits >= 3) {
                                const c = document.createElement('canvas');
                                c.width = video.videoWidth; c.height = video.videoHeight;
                                c.getContext('2d').drawImage(video, 0, 0);
                                return success(c.toDataURL('image/jpeg'), true);
                            }
                            await new Promise(r => setTimeout(r, 200));
                        }
                        if (id === run) { stopCamera(); status('Match nahi hua. Camera tab dabakar dobara try karein.'); }
                    } catch (e) { if (id === run) { stopCamera(); fail(e); } }
                };
                const useUpload = () => { run++; stopCamera(); setTab(false); status('Apni saaf photo chunein'); };
                input.onchange = async () => {
                    const file = input.files[0];
                    if (!file) return;
                    const id = ++run;
                    stopMic();
                    $('face-mic').hidden = true;
                    try {
                        status('Photo check ho rahi hai...');
                        const { api, scan } = await getModels();
                        const img = await api.bufferToImage(file);
                        if (id !== run) return;
                        preview.src = img.src; preview.hidden = false;
                        const found = await scan(img);
                        if (id !== run) return;
                        const same = found && api.euclideanDistance(faceRef, found.descriptor) < 0.2;
                        if (same) askPassword(img.src);
                        else if (matches(api, found)) success(img.src);
                        else status(found ? 'Chehra match nahi hua' : 'Photo mein chehra nahi mila');
                    } catch (e) { if (id === run) fail(e); }
                    input.value = '';
                };
                $('face-tab-cam').onclick = useCamera;
                $('face-tab-up').onclick = useUpload;
                $('face-cancel').onclick = () => finish(false);
                $('face-open').onclick = () => finish(true);
                $('face-change').hidden = true;
                $('face-change').onclick = () => $('face-new').click();
                $('face-new').onchange = async () => {
                    const file = $('face-new').files[0];
                    $('face-new').value = '';
                    if (!file) return;
                    try {
                        const old = prompt('Purana password likhein');
                        if (old === null) return;
                        if (!await checkPass(old)) return status('Purana password galat hai');
                        status('Nayi photo check ho rahi hai...');
                        const { api, scan } = await getModels();
                        const img = await api.bufferToImage(file);
                        const k = Math.min(1, 600 / Math.max(img.width, img.height));
                        const c = document.createElement('canvas');
                        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
                        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
                        if (!await scan(c)) return status('Nayi photo mein chehra nahi mila. Saaf photo chunein.');
                        const pass = prompt('Naya password (ek aasaan English shabd)');
                        if (pass === null) return;
                        if (cleanPass(pass).length < 4) return status('Password mein kam se kam 4 akshar rakhein');
                        if (prompt('Naya password dobara likhein') !== pass) return status('Dono password match nahi hue');
                        await set(ref(db, 'faceLock'), { photo: c.toDataURL('image/jpeg', 0.85), pass: await hashPass(pass) });
                        faceOK = false;
                        finish(false);
                        alert('✅ Lock badal gaya. Ab nayi photo se verify karein.');
                    } catch (e) { status('Lock nahi badla: ' + e.message); }
                };
                $('face-result').hidden = $('face-open').hidden = true;
                $('face-scan').hidden = $('face-tabs').hidden = false;
                $('face-ref').hidden = false;
                $('face-modal').style.display = 'flex';
                status('Lock load ho raha hai...');
                loadLock().then(useCamera).catch(fail);
            });
        }
        window.handleAdminNavigation = async () => {
            if (faceBusy) return;
            faceBusy = true;
            try {
                if (!faceOK) faceOK = await verifyFace();
                if (!faceOK) return;
                switchTab('admin', document.getElementById('admin-nav'));
                window.scrollTo(0, 0);
            } catch (e) {
                alert('Admin nahi khula: ' + e.message);
            } finally {
                faceBusy = false;
            }
        };
        window.renderMenu = () => {
            const menuItems = [
                { name: 'Dashboard', url: 'https://harshitkaushal9129-bit.github.io/snt-institute/index.html', icon: 'fa-chart-pie', color: 'text-sky-400', isProtected: false },
                { name: 'Attendance', url: 'https://harshitkaushal9129-bit.github.io/Dashboard-of-snt/attendence.html', icon: 'fa-calendar-check', color: 'text-green-400', isProtected: false },
                { name: 'PDF Center', url: 'https://harshitkaushal9129-bit.github.io/Dashboard-of-snt/pdf.html', icon: 'fa-file-pdf', color: 'text-red-500', isProtected: false },
                { name: 'Receipt', url: 'https://harshitkaushal9129-bit.github.io/snt-institute/receipt.html', icon: 'fa-file-invoice-dollar', color: 'text-orange-400', isProtected: false },
                { name: 'Display', url: 'https://harshitkaushal9129-bit.github.io/Dashboard-of-snt/display.html', icon: 'fa-desktop', color: 'text-pink-400', isProtected: false },
                { name: 'Calendar', url: 'https://harshitkaushal9129-bit.github.io/Dashboard-of-snt/calendar.html', icon: 'fa-calendar-alt', color: 'text-blue-400', isProtected: false },
                { name: 'Results', url: './result-history.html', icon: 'fa-history', color: 'text-orange-400', isProtected: false },
                { name: 'Help Desk', url: './Query-box.html', icon: 'fa-headset', color: 'text-pink-400', isProtected: false },
                { name: 'Fee Status', url: './Fee-history.html', icon: 'fa-receipt', color: 'text-emerald-400', isProtected: false },
                { name: 'Rankings', url: './ranking.html', icon: 'fa-trophy', color: 'text-yellow-400', isProtected: false }
              ];
            const grid = document.getElementById('app-grid');
            grid.innerHTML = menuItems.map(item => {
                const clickHandler = item.isProtected ? `handleAdminNavigation('${item.url}')` : `location.href='${item.url}'`;
                return `<div class="app-card p-4" onclick="${clickHandler}"><i class="fas ${item.icon} text-3xl mb-3 ${item.color}"></i><p class="text-[9px] font-black uppercase text-slate-300 text-center">${item.name}</p></div>`;
            }).join('');
            document.getElementById('appSearch').addEventListener('input', (e) => {
                const term = e.target.value.toLowerCase();
                document.querySelectorAll('.app-card').forEach(card => card.style.display = card.querySelector('p').innerText.toLowerCase().includes(term) ? 'flex' : 'none');
            });
        };
        const $ = id => document.getElementById(id);
        const msg = (t, ok) => {
            const p = $('l-msg'); p.innerText = t; p.style.display = t ? 'block' : 'none';
            p.style.color = p.style.borderColor = ok ? '#4ade80' : '#fde047';
        };
        window.$ = $;
        window.setMode = m => {
            const show = { login:['l-sid','l-pass'], register:['l-email','l-pass','l-pass2','l-sid','l-name','l-dob'], change:['l-sid','l-name','l-dob','l-new'] }[m];
            ['l-email','l-pass','l-pass2','l-sid','l-name','l-dob','l-new'].forEach(id => {
                const el = $(id), row = el.parentElement.style.gap ? el.parentElement : el;
                row.style.display = show.includes(id) ? (row === el ? '' : 'flex') : 'none';
            });
            $('l-reset').style.display = $('l-change').style.display = m === 'login' ? '' : 'none';
            $('l-title').innerText = { login:'🔐 LOGIN', register:'📝 NAYA ACCOUNT (REGISTRATION)', change:'📨 GMAIL CHANGE REQUEST' }[m];
            $('l-go').innerText = { login:'⚡ LOGIN', register:'✨ ACCOUNT BANAYEIN', change:'📨 REQUEST BHEJEIN' }[m];
            $('l-switch').innerText = m === 'login' ? '✨ PEHLI BAAR? ACCOUNT BANAYEIN' : '⬅️ LOGIN PAR WAPAS';
            $('l-switch').onclick = () => setMode(m === 'login' ? 'register' : 'login');
            $('l-go').onclick = async () => { $('l-go').disabled = true; try { await (m === 'change' ? changeGmail() : doAuth(m)); } finally { $('l-go').disabled = false; } };
            msg('');
        };
        const emailOf = async sid => {
            const snap = await get(ref(db, 'students'));
            const st = Object.values(snap.val() || {}).find(x => clean(x.studentId) === clean(sid));
            return String(st?.email || '').includes('@') ? st.email.trim().toLowerCase() : '';
        };
        setMode('login');
        const val = id => $(id).value.trim();
        const clean = t => String(t || '').trim().toUpperCase().replace(/\s+/g, ' ');
        let captcha = '', pending = null, registering = false;
        window.newCaptcha = () => {
            captcha = Array.from({length:5}, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.random()*31|0]).join('');
            const c = $('l-cap').getContext('2d'); c.fillStyle = '#111827'; c.fillRect(0,0,200,50);
            [...captcha].forEach((ch,i) => { c.font = 'bold 30px monospace'; c.fillStyle = `hsl(${i*72},100%,65%)`; c.fillText(ch, 20+i*34, 30+Math.random()*12); });
            $('l-code').value = '';
        };
        newCaptcha();
        const captchaOk = () => { const ok = val('l-code').toUpperCase() === captcha; if (!ok) msg('Captcha galat hai'); newCaptcha(); return ok; };
        const dobSame = (saved, iso) => {
            const [d, m, y] = String(saved || '').split('/'); const [iy, im, id] = iso.split('-').map(Number);
            const mon = Number(m) || MONTHS.findIndex(x => x.toLowerCase().startsWith(String(m).slice(0,3).toLowerCase())) + 1;
            return +y === iy && mon === im && +d === id;
        };
        window.doAuth = async mode => {
            let email = val('l-email').toLowerCase(); const pass = $('l-pass').value;
            const info = { sid: val('l-sid'), name: val('l-name'), dob: val('l-dob') };
            if (!info.sid || !pass || (mode === 'register' && (!email || !info.name || !info.dob))) return msg(mode === 'login' ? 'Student ID aur password likhein' : 'Sab details bharein');
            if (mode === 'register' && pass !== $('l-pass2').value) return msg('Dono password alag hain');
            if (mode === 'register' && pass.length < 6) return msg('Password kam se kam 6 akshar ka rakhein');
            if (!captchaOk()) return;
            msg('Check ho raha hai...'); pending = info;
            try {
                if (mode === 'register') {
                    registering = true;
                    const { user } = await createUserWithEmailAndPassword(auth, email, pass);
                    await sendEmailVerification(user); await signOut(auth);
                    setMode('login'); msg('✅ Verification link bheja gaya. Inbox/Spam mein click karke LOGIN karein.', true);
                } else {
                    email = await emailOf(info.sid);
                    if (!email) { pending = null; return msg('Is Student ID par koi Gmail record mein nahi hai'); }
                    await signInWithEmailAndPassword(auth, email, pass);
                }
            } catch (e) {
                msg(e.code === 'auth/email-already-in-use' ? 'Account pehle se hai. "Password set karein" dabayein.' : 'Login nahi hua. Details aur password check karein.');
            } finally { registering = false; }
        };
        async function allowed(user) {
            if (registering) return false;
            const info = pending;
            const fail = async t => { msg(t); await signOut(auth); return false; };
            if (!user.emailVerified) {
                if (!info) return fail('Pehle Gmail verify karein');
                await sendEmailVerification(user).catch(() => {});
                return fail('Gmail verify nahi hai. Inbox/Spam mein link dekhein.');
            }
            const snap = await get(ref(db, 'students'));
            const st = Object.values(snap.val() || {}).find(x => clean(x.email) === clean(user.email));
            if (!st) return fail('Ye Gmail institute ke record mein nahi hai');
            if (info && (clean(st.studentId) !== clean(info.sid) || (info.name && clean(st.name) !== clean(info.name)) || (info.dob && !dobSame(st.dob, info.dob)))) return fail('ID, naam ya DOB match nahi hua');
            pending = null; return true;
        }
        window.resetPass = async () => {
            const link = $('l-reset');
            if (!val('l-sid')) return msg('Pehle upar Student ID likhein');
            const email = await emailOf(val('l-sid')).catch(() => '');
            if (!email) return msg('Is Student ID par koi Gmail record mein nahi hai');
            if (link.dataset.wait) return;
            link.dataset.wait = 1; msg('Link bheja ja raha hai...');
            try {
                await sendPasswordResetEmail(auth, email);
                msg('✅ Agar account bana hai to reset link record wale Gmail par bhej diya gaya. Inbox aur Spam dono dekhein.', true);
            } catch (e) { delete link.dataset.wait; return msg('Link nahi gaya. Gmail aur internet check karein.'); }
            let n = 60;
            const t = setInterval(() => {
                link.innerText = n > 0 ? `✅ Link bheja gaya, dobara ${n--}s baad` : 'Password bhool gaye / set karein';
                if (link.innerText.startsWith('Password')) { clearInterval(t); delete link.dataset.wait; }
            }, 1000);
        };
        window.changeGmail = async () => {
            if (!val('l-sid') || !val('l-name') || !val('l-dob') || !val('l-new')) return msg('Student ID, naam, DOB aur naya Gmail bharein');
            if (!captchaOk()) return;
            try {
                await push(ref(db, 'emailChangeRequests'), { studentId: val('l-sid'), name: val('l-name'), dob: val('l-dob'), newEmail: val('l-new'), time: new Date().toISOString() });
                msg('✅ Request bhej di. Admin pehchaan check karke Gmail badlega.', true);
            } catch (e) { msg('Request nahi gayi. Institute se sampark karein.'); }
        };
        window.logout = () => signOut(auth).then(() => location.reload());
        window.switchTab = (tab, el) => {
            document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
            document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
            document.getElementById(tab + '-tab').classList.remove('hidden');
            if(el) el.classList.add('active');
            else {
                const targets = {"home": 0, "academics": 1, "profile": 2};
                const idx = targets[tab];
                if (idx !== undefined) document.querySelectorAll('.nav-item')[idx].classList.add('active');
            }
        };
        window.switchView = (mode) => { document.getElementById('main-body').className = mode; };
        window.openNotifications = () => { document.getElementById('notif-modal').style.display = "flex"; document.getElementById('notif-badge').classList.add('hidden'); if (latest) localStorage.setItem('snt-seen', latest); };
        window.closeNotifications = () => { document.getElementById('notif-modal').style.display = "none"; };
        window.openPaymentQR = (type) => {
            const modal = document.getElementById('payment-modal');
            const progress = document.getElementById('qr-progress');
            const qrImg = modal.querySelector('img');
            const upiIdText = modal.querySelector('p.font-mono');
            const title = modal.querySelector('h3');
            let upiLink = "";
            if(type === 'snt') { title.innerText = "SNT REGISTRATION"; upiIdText.innerText = "sandeeprajput@upi"; upiLink = "upi://pay?pa=sandeeprajput@upi&pn=SNT%20Institute&am=100&cu=INR"; } 
            else if(type === 'fees') { title.innerText = "SNT MONTHLY FEES"; upiIdText.innerText = "sandeeprajput@upi"; upiLink = "upi://pay?pa=sandeeprajput@upi&pn=SNT%20Institute&am=600&cu=INR"; } 
            else if(type === 'support') { title.innerText = "SUPPORT HARSHIT KAUSHAL"; upiIdText.innerText = "mandavikaushal913@okaxis"; upiLink = "upi://pay?pa=mandavikaushal913@okaxis&pn=Harshit%20Kaushal"; }
            else { title.innerText = "MY QR (KAUSHAL JI)"; upiIdText.innerText = "mandavikaushal913@okaxis"; upiLink = "upi://pay?pa=mandavikaushal913@okaxis&pn=SNT%20Institute"; }
            qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(upiLink)}`;
            modal.style.display = "flex"; progress.style.width = "100%";
            setTimeout(() => { progress.style.width = "0%"; }, 100);
            setTimeout(() => { modal.style.display = "none"; }, 5000);
        };
            
        let pScore = 0, aScore = 0;
        window.openArcadeZone = () => {
            document.getElementById('game-modal').style.display = "flex";
            window.showArcadeMainMenu();
        };
        window.closeArcadeZone = () => {
            document.getElementById('game-modal').style.display = "none";
            if(window.brickInterval) clearInterval(window.brickInterval);
        };
        window.showArcadeMainMenu = () => {
            if(window.brickInterval) clearInterval(window.brickInterval);
            document.querySelectorAll('.game-sub-tab').forEach(t => t.classList.add('hidden'));
            document.getElementById('arcade-main-menu').classList.remove('hidden');
        };
        window.switchGameTab = (game) => {
            document.getElementById('arcade-main-menu').classList.add('hidden');
            document.querySelectorAll('.game-sub-tab').forEach(t => t.classList.add('hidden'));
            if(game === 'ttt-ai') {
                document.getElementById('tab-ttt-ai').classList.remove('hidden');
                window.resetTTTAI();
            } else if(game === 'ttt-friend') {
                document.getElementById('tab-ttt-friend').classList.remove('hidden');
                window.resetTTTFriend();
            } else if(game === 'rps') {
                document.getElementById('tab-rps').classList.remove('hidden');
            } else if(game === 'brickbreaker') {
                document.getElementById('tab-brickbreaker').classList.remove('hidden');
                window.brickLevel = 1;
                window.initBrickBreaker();
            } else if(game === 'memory') {
                document.getElementById('tab-memory').classList.remove('hidden');
                window.memoryCurrentLevel = 1;
                window.initMemoryGame();
            }
        };
        let tttAIBoard = ["", "", "", "", "", "", "", "", ""];
        let isTttAIActive = true;
        const winPatterns = [[0,1,2], [3,4,5], [6,7,8], [0,3,6], [1,4,7], [2,5,8], [0,4,8], [2,4,6]];
        window.playTTTAI = (index) => {
            if (tttAIBoard[index] !== "" || !isTttAIActive) return;
            tttAIBoard[index] = "X"; updateTTTAIBoard();
            if (checkTTTWin(tttAIBoard, "X")) { document.getElementById('ttt-ai-match-result').innerText = "🏆 YOU WIN!"; isTttAIActive = false; return; }
            if (!tttAIBoard.includes("")) { document.getElementById('ttt-ai-match-result').innerText = "🤝 DRAW!"; isTttAIActive = false; return; }
            isTttAIActive = false; document.getElementById('ttt-ai-status').innerText = "AI thinking...";
            setTimeout(() => {
                let aiMove = getBestTTTMove();
                if (aiMove !== null) { tttAIBoard[aiMove] = "O"; updateTTTAIBoard(); if (checkTTTWin(tttAIBoard, "O")) { document.getElementById('ttt-ai-match-result').innerText = "💥 AI WINS!"; document.getElementById('ttt-ai-status').innerText = "Game Over"; return; } }
                if (!tttAIBoard.includes("")) document.getElementById('ttt-ai-match-result').innerText = "🤝 DRAW!";
                else { isTttAIActive = true; document.getElementById('ttt-ai-status').innerText = "Your Turn (X)"; }
            }, 500);
        };
        function getBestTTTMove() {
            for (let p of winPatterns) { let c = p.filter(i => tttAIBoard[i] === "O").length; let e = p.find(i => tttAIBoard[i] === ""); if (c === 2 && e !== undefined) return e; }
            for (let p of winPatterns) { let c = p.filter(i => tttAIBoard[i] === "X").length; let e = p.find(i => tttAIBoard[i] === ""); if (c === 2 && e !== undefined) return e; }
            if (tttAIBoard[4] === "") return 4;
            let em = tttAIBoard.map((v, i) => v === "" ? i : null).filter(v => v !== null); return em.length > 0 ? em[Math.floor(Math.random() * em.length)] : null;
        }
        function checkTTTWin(b, p) { return winPatterns.some(pat => pat.every(i => b[i] === p)); }
        window.updateTTTAIBoard = () => {
            document.querySelectorAll('.ttt-ai-cell').forEach((c, i) => { c.innerText = tttAIBoard[i]; c.className = `ttt-ai-cell bg-slate-800/80 border border-white/5 aspect-square rounded-xl text-2xl font-black flex items-center justify-center h-16 active:scale-90 transition-all ${tttAIBoard[i] === 'X' ? 'text-sky-400' : 'text-amber-400'}`; });
        };
        window.resetTTTAI = () => { tttAIBoard = ["", "", "", "", "", "", "", "", ""]; isTttAIActive = true; document.getElementById('ttt-ai-status').innerText = "Your Turn (X)"; document.getElementById('ttt-ai-match-result').innerText = ""; window.updateTTTAIBoard(); };
        let tttFriendBoard = ["", "", "", "", "", "", "", "", ""];
        let friendTurn = "X"; let isTttFriendActive = true;
        window.playTTTFriend = (index) => {
            if (tttFriendBoard[index] !== "" || !isTttFriendActive) return;
            tttFriendBoard[index] = friendTurn; updateTTTFriendBoard();
            if (checkTTTWin(tttFriendBoard, friendTurn)) { document.getElementById('ttt-friend-match-result').innerText = `🏆 PLAYER (${friendTurn}) WINS!`; isTttFriendActive = false; return; }
            if (!tttFriendBoard.includes("")) { document.getElementById('ttt-friend-match-result').innerText = "🤝 GAME DRAW!"; isTttFriendActive = false; return; }
            friendTurn = friendTurn === "X" ? "O" : "X"; document.getElementById('ttt-friend-status').innerText = `Player ${friendTurn === 'X' ? '1' : '2'} Turn (${friendTurn})`;
        };
        function updateTTTFriendBoard() {
            document.querySelectorAll('.ttt-friend-cell').forEach((c, i) => { c.innerText = tttFriendBoard[i]; c.className = `ttt-friend-cell bg-slate-800/80 border border-white/5 aspect-square rounded-xl text-2xl font-black flex items-center justify-center h-16 active:scale-90 transition-all ${tttFriendBoard[i] === 'X' ? 'text-sky-400' : 'text-amber-400'}`; });
        }
        window.resetTTTFriend = () => { tttFriendBoard = ["", "", "", "", "", "", "", "", ""]; friendTurn = "X"; isTttFriendActive = true; document.getElementById('ttt-friend-status').innerText = "Player 1 Turn (X)"; document.getElementById('ttt-friend-match-result').innerText = ""; updateTTTFriendBoard(); };
        const rpsIcons = { stone: '👊 Stone', paper: '✋ Paper', scissors: '✌️ Scissors' };
        window.playRPS = (playerPick) => {
            const options = ['stone', 'paper', 'scissors']; const aiPick = options[Math.floor(Math.random() * 3)];
            document.getElementById('rps-player-pick').innerText = rpsIcons[playerPick]; document.getElementById('rps-ai-pick').innerText = rpsIcons[aiPick];
            let msg = ""; let col = "";
            if (playerPick === aiPick) { msg = "🤝 MATCH DRAW!"; col = "text-slate-400"; }
            else if ((playerPick === 'stone' && aiPick === 'scissors') || (playerPick === 'paper' && aiPick === 'stone') || (playerPick === 'scissors' && aiPick === 'paper')) { msg = "🏆 YOU WIN!"; col = "text-green-400"; pScore++; } 
            else { msg = "💥 AI WINS!"; col = "text-red-400"; aScore++; }
            document.getElementById('player-score').innerText = pScore; document.getElementById('ai-score').innerText = aScore;
            const res = document.getElementById('rps-match-result'); res.innerText = msg; res.className = `text-[11px] font-black uppercase tracking-widest mt-4 h-4 ${col}`;
        };
        window.resetRPS = () => { pScore = 0; aScore = 0; document.getElementById('player-score').innerText = 0; document.getElementById('ai-score').innerText = 0; document.getElementById('rps-player-pick').innerText = "-"; document.getElementById('rps-ai-pick').innerText = "-"; document.getElementById('rps-match-result').innerText = ""; };
        let bCanvas, bCtx, paddleX, ballX, ballY, dx, dy, bricks, bScoreNum, bLives;
        window.brickLevel = 1;
        const bPaddleWidth = 60, bPaddleHeight = 8, bBallRadius = 5, bRowCount = 3, bColCount = 5, bBrickWidth = 52, bBrickHeight = 12, bBrickPadding = 6, bOffsetTop = 15, bOffsetLeft = 15;
        let leftPressed = false, rightPressed = false;
        window.initBrickBreaker = () => {
            bCanvas = document.getElementById("brickCanvas"); if(!bCanvas) return; bCtx = bCanvas.getContext("2d");
            paddleX = (bCanvas.width - bPaddleWidth) / 2; ballX = bCanvas.width / 2; ballY = bCanvas.height - 30;
            let speedMultiplier = 1 + (window.brickLevel - 1) * 0.4;
            dx = 2 * speedMultiplier; dy = -2 * speedMultiplier;
            bScoreNum = 0; bLives = 3;
            document.getElementById("brick-score").innerText = bScoreNum;
            document.getElementById("brick-level").innerText = window.brickLevel;
            document.getElementById("brick-lives").innerText = bLives;
            bricks = [];
            for(let c=0; c<bColCount; c++) {
                bricks[c] = [];
                for(let r=0; r<bRowCount; r++) { bricks[c][r] = { x: 0, y: 0, status: 1 }; }
            }
            drawBrickFrameStatic();
        };
        window.startBrickGame = () => {
            if(window.brickInterval) clearInterval(window.brickInterval);
            window.initBrickBreaker();
            window.brickInterval = setInterval(drawBrickEngine, 16);
        };
        window.movePaddleLeft = (isPressed) => { leftPressed = isPressed; };
        window.movePaddleRight = (isPressed) => { rightPressed = isPressed; };
        function drawBrickFrameStatic() {
            bCtx.clearRect(0,0,bCanvas.width,bCanvas.height);
            bCtx.fillStyle = "#0f172a"; bCtx.fillRect(0,0,bCanvas.width,bCanvas.height);
            bCtx.fillStyle = "#fbbf24"; bCtx.fillRect(paddleX, bCanvas.height - bPaddleHeight - 5, bPaddleWidth, bPaddleHeight);
            bCtx.beginPath(); bCtx.arc(ballX, ballY, bBallRadius, 0, Math.PI*2); bCtx.fillStyle = "#ffffff"; bCtx.fill(); bCtx.closePath();
            for(let c=0; c<bColCount; c++) {
                for(let r=0; r<bRowCount; r++) {
                    if(bricks[c][r].status === 1) {
                        let brickX = (c*(bBrickWidth+bBrickPadding))+bOffsetLeft; let brickY = (r*(bBrickHeight+bBrickPadding))+bOffsetTop;
                        bricks[c][r].x = brickX; bricks[c][r].y = brickY; bCtx.fillStyle = "#ef4444"; bCtx.fillRect(brickX, brickY, bBrickWidth, bBrickHeight);
                    }
                }
            }
        }
        function drawBrickEngine() {
            bCtx.clearRect(0,0,bCanvas.width,bCanvas.height);
            bCtx.fillStyle = "#090d16"; bCtx.fillRect(0,0,bCanvas.width,bCanvas.height);
            for(let c=0; c<bColCount; c++) {
                for(let r=0; r<bRowCount; r++) {
                    if(bricks[c][r].status === 1) {
                        let brickX = (c*(bBrickWidth+bBrickPadding))+bOffsetLeft; let brickY = (r*(bBrickHeight+bBrickPadding))+bOffsetTop;
                        bricks[c][r].x = brickX; bricks[c][r].y = brickY; 
                        bCtx.fillStyle = window.brickLevel === 1 ? "#38bdf8" : window.brickLevel === 2 ? "#a855f7" : "#f43f5e";
                        bCtx.fillRect(brickX, brickY, bBrickWidth, bBrickHeight);
                    }
                }
            }
            bCtx.fillStyle = "#fbbf24"; bCtx.fillRect(paddleX, bCanvas.height - bPaddleHeight - 5, bPaddleWidth, bPaddleHeight);
            bCtx.beginPath(); bCtx.arc(ballX, ballY, bBallRadius, 0, Math.PI*2); bCtx.fillStyle = "#ffffff"; bCtx.fill(); bCtx.closePath();
            for(let c=0; c<bColCount; c++) {
                for(let r=0; r<bRowCount; r++) {
                    let b = bricks[c][r];
                    if(b.status === 1) {
                        if(ballX > b.x && ballX < b.x+bBrickWidth && ballY > b.y && ballY < b.y+bBrickHeight) {
                            dy = -dy; b.status = 0; bScoreNum++; document.getElementById("brick-score").innerText = bScoreNum;
                            if(bScoreNum === bRowCount*bColCount) { 
                                clearInterval(window.brickInterval); 
                                if(window.brickLevel < 3) {
                                    alert(`🎉 Level ${window.brickLevel} Cleared! Ready for Level ${window.brickLevel + 1}?`);
                                    window.brickLevel++;
                                    window.startBrickGame();
                                } else {
                                    alert("🏆 ULTIMATE CHAMPION! You cleared all Brick Breaker Levels!");
                                    window.brickLevel = 1;
                                    window.initBrickBreaker();
                                }
                                return; 
                            }
                        }
                    }
                }
            }
            if(ballX + dx > bCanvas.width-bBallRadius || ballX + dx < bBallRadius) { dx = -dx; }
            if(ballY + dy < bBallRadius) { dy = -dy; } 
            else if(ballY + dy > bCanvas.height - bBallRadius - 5 - bPaddleHeight) {
                if(ballX > paddleX && ballX < paddleX + bPaddleWidth) { dy = -dy; } 
                else if(ballY + dy > bCanvas.height - bBallRadius) {
                    bLives--; document.getElementById("brick-lives").innerText = bLives;
                    if(!bLives) { clearInterval(window.brickInterval); alert("GAME OVER! Better Luck Next Time."); return; } 
                    else { ballX = bCanvas.width/2; ballY = bCanvas.height-30; let speedMultiplier = 1 + (window.brickLevel - 1) * 0.4; dx = 2 * speedMultiplier; dy = -2 * speedMultiplier; paddleX = (bCanvas.width-bPaddleWidth)/2; }
                }
            }
            if(rightPressed && paddleX < bCanvas.width-bPaddleWidth) { paddleX += 4; }
            else if(leftPressed && paddleX > 0) { paddleX -= 4; }
            ballX += dx; ballY += dy;
        }
        let level1Items = ['💻', '💻', '🚀', '🚀', '🧠', '🧠', '⚡', '⚡']; 
        let level2Items = ['💻', '💻', '🚀', '🚀', '🧠', '🧠', '⚡', '⚡', '🤖', '🤖', '🎓', '🎓']; 
        let level3Items = ['💻', '💻', '🚀', '🚀', '🧠', '🧠', '⚡', '⚡', '🤖', '🤖', '🎓', '🎓', '📱', '📱', '🔥', '🔥']; 
        let currentLevelItems = [];
        window.memoryCurrentLevel = 1;
        let chosenCards = [], chosenCardsId = [], matchedCards = [], flipCounter = 0;
        let isPeeking = false;
        window.initMemoryGame = () => {
            const grid = document.getElementById("memory-grid"); if(!grid) return;
            grid.innerHTML = ""; flipCounter = 0; chosenCards = []; chosenCardsId = []; matchedCards = []; isPeeking = true;
            document.getElementById("memory-flips").innerText = flipCounter;
            document.getElementById("memory-level").innerText = window.memoryCurrentLevel;
            if(window.memoryCurrentLevel === 1) { currentLevelItems = [...level1Items]; grid.className = "grid grid-cols-4 gap-2 max-w-[280px] mx-auto my-2"; }
            else if(window.memoryCurrentLevel === 2) { currentLevelItems = [...level2Items]; grid.className = "grid grid-cols-4 gap-2 max-w-[280px] mx-auto my-2"; }
            else { currentLevelItems = [...level3Items]; grid.className = "grid grid-cols-4 gap-2 max-w-[280px] mx-auto my-2"; }
            currentLevelItems.sort(() => 0.5 - Math.random());
            for (let i = 0; i < currentLevelItems.length; i++) {
                let card = document.createElement('div');
                card.setAttribute('class', 'memory-card flipped'); 
                card.setAttribute('data-id', i);
                card.addEventListener('click', flipMemoryCard);
                card.innerHTML = `<div class="memory-card-front"><i class="fas fa-question text-xs"></i></div><div class="memory-card-back">${currentLevelItems[i]}</div>`;
                grid.appendChild(card);
            }
            setTimeout(() => {
                document.querySelectorAll('.memory-card').forEach(card => {
                    card.classList.remove('flipped');
                });
                isPeeking = false;
            }, 1500);
        };
        function flipMemoryCard() {
            if(isPeeking) return;
            let cardId = this.getAttribute('data-id');
            if (chosenCardsId.length === 2 || chosenCardsId.includes(cardId) || matchedCards.includes(cardId)) return;
            this.classList.add('flipped');
            chosenCards.push(currentLevelItems[cardId]);
            chosenCardsId.push(cardId);
            if (chosenCards.length === 2) {
                flipCounter++; document.getElementById("memory-flips").innerText = flipCounter;
                setTimeout(checkMemoryMatch, 600);
            }
        }
        function checkMemoryMatch() {
            let cards = document.querySelectorAll('.memory-card');
            let firstId = chosenCardsId[0]; let secondId = chosenCardsId[1];
            if (chosenCards[0] === chosenCards[1]) {
                matchedCards.push(firstId, secondId);
                if (matchedCards.length === currentLevelItems.length) { 
                    if(window.memoryCurrentLevel < 3) {
                        alert(`🎉 Level ${window.memoryCurrentLevel} Cleared! Moving to Level ${window.memoryCurrentLevel + 1}`);
                        window.memoryCurrentLevel++;
                        window.initMemoryGame();
                    } else {
                        alert(`🏆 BRAVO! You defeated the entire Memory Game Grid in grand style.`);
                        window.memoryCurrentLevel = 1;
                        window.initMemoryGame();
                    }
                }
            } else {
                cards[firstId].classList.remove('flipped');
                cards[secondId].classList.remove('flipped');
            }
            chosenCards = []; chosenCardsId = [];
        }
        window.resetMemoryWholeGame = () => {
            window.memoryCurrentLevel = 1;
            window.initMemoryGame();
        };
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            const recognition = new SpeechRecognition();
            recognition.lang = 'en-US'; recognition.continuous = true; recognition.interimResults = false;
            window.startAssistant = () => { 
                window.isAssistantEnabled = true; 
                try { recognition.start(); updateUI(true); } catch (e) { console.log('Speech pipeline hot.'); } 
            };
            function updateUI(isActive) {
                const txt = document.getElementById('ai-status-text'); const wave = document.getElementById('ai-wave');
                if(isActive) { if(txt) { txt.classList.remove('opacity-0'); txt.innerText = "Listening..."; } if(wave) wave.classList.remove('hidden'); } 
                else { if(txt) txt.innerText = "Paused..."; }
            }
            recognition.onresult = (event) => {
                const command = event.results[event.results.length - 1][0].transcript.toLowerCase();
                if(command.includes("profile")) { window.switchTab('profile', document.querySelectorAll('.nav-item')[2]); }
                else if(command.includes("home") || command.includes("portal")) { window.switchTab('home', document.querySelectorAll('.nav-item')[0]); }
                else if(command.includes("desk") || command.includes("academic")) { window.switchTab('academics', document.querySelectorAll('.nav-item')[1]); }
                else if(command.includes("logout") || command.includes("exit")) { window.logout(); }
            };
            recognition.onerror = (err) => { console.error(err); updateUI(false); };
            recognition.onend = () => { if(window.isAssistantEnabled) try { recognition.start(); } catch(e){} };
        } else {
            window.startAssistant = () => alert("Voice API is not supported in this browser version container.");
        }

    window.shareApp = async () => {
    const shareData = {
        title: 'SNT Institute - Official Student Portal',
        text: 'Hey! SNT Institute ka official student portal check karo. Yahan se aap Attendance, Fees, ID Card, aur CBT Exams directly access kar sakte hain!',
        url: window.location.href // Yeh automatically aapki live website ka current URL le lega
    };

    try {
        // Agar browser native sharing support karta hai (mostly mobile browsers mein)
        if (navigator.share) {
            await navigator.share(shareData);
            console.log('App shared successfully!');
        } else {
            // Agar browser support nahi karta (jaise desktop Chrome), to link clipboard par copy ho jayegi
            await navigator.clipboard.writeText(window.location.href);
            alert('Share link clipboard par copy ho gayi hai! Aap ise kisi ko bhi send kar sakte hain.');
        }
    } catch (err) {
        console.error('Error sharing:', err);
    }
};

    
    
