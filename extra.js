setTimeout(()=>{if(!window.setMode){const p=document.getElementById('l-msg');p.style.display='block';p.innerText='⚠️ App load nahi hua. firebase-config.js upload aur internet check karein.'}},8000)

if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('./sw.js')
            .then(reg => console.log('SNT Service Worker Registered!', reg))
            .catch(err => console.error('Registration failed:', err));
        }
