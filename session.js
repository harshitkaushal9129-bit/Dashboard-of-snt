// Student login session (Student ID + DOB)
window.SNT_KEY = 'snt-student';
window.sntUser = () => {
    try {
        const s = JSON.parse(localStorage.getItem(SNT_KEY));
        return s && s.sid ? { sid: s.sid, email: s.email, uid: 'sid_' + s.sid.replace(/[.#$\[\]\/]/g, '_'), displayName: s.name, photoURL: './SNT.jpg' } : null;
    } catch (e) { return null; }
};
