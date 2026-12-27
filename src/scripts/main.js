

// --- UNIFIED GLOBAL CALCULATOR STATES (FIXED COLLISION AT THE TOP) ---
if (typeof isShift === 'undefined') window.isShift = false;
if (typeof isAlpha === 'undefined') window.isAlpha = false;
if (typeof isOff === 'undefined') window.isOff = false;
if (typeof justCalculated === 'undefined') window.justCalculated = false;
if (typeof isOverwriteMode === 'undefined') window.isOverwriteMode = false;
if (typeof isSTO === 'undefined') window.isSTO = false;
if (typeof isRCL === 'undefined') window.isRCL = false;
if (typeof memoryScope === 'undefined') window.memoryScope = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, X: 0, Y: 0, M: 0 };
if (typeof macros === 'undefined') {
    try {
        const savedMacros = JSON.parse(localStorage.getItem('ultronMacros') || 'null');
        window.macros = (savedMacros && typeof savedMacros === 'object') ? { 1: String(savedMacros[1] || ""), 2: String(savedMacros[2] || ""), 3: String(savedMacros[3] || "") } : { 1: "", 2: "", 3: "" };
    } catch (e) {
        window.macros = { 1: "", 2: "", 3: "" };
    }
}
if (typeof expression === 'undefined') window.expression = "";
if (typeof previousAnswer === 'undefined') window.previousAnswer = "0";
if (typeof history === 'undefined') window.history = [];
if (typeof historyIndex === 'undefined') window.historyIndex = -1;
if (typeof cursorPosition === 'undefined') window.cursorPosition = 0;


function applyThemePreference(pref) {
    const meta = document.querySelector('meta[name="color-scheme"]');
    const selectEl = document.getElementById('setting-theme-select');
    if (selectEl) selectEl.value = pref;

    let useLight = false;
    if (pref === 'light') {
        useLight = true;
        if (meta) meta.content = 'light';
    } else if (pref === 'dark') {
        useLight = false;
        if (meta) meta.content = 'dark';
    } else {
        useLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
        if (meta) meta.content = 'light dark';
    }

    document.body.classList.toggle('light-mode', useLight);
    const themeBtn = document.getElementById('theme-btn');
    if (themeBtn) {
        themeBtn.setAttribute('aria-pressed', String(useLight));
        const label = useLight ? 'Switch to Dark Mode' : 'Switch to Light Mode';
        themeBtn.setAttribute('aria-label', label);
        themeBtn.setAttribute('title', label);
    }
}

function setThemePreference(pref) {
    try {
        if (pref === 'system') localStorage.removeItem('ultronThemePref');
        else localStorage.setItem('ultronThemePref', pref);
    } catch (e) { }
    applyThemePreference(pref);
}

function toggleTheme() {
    const currentlyLight = document.body.classList.contains('light-mode');
    const target = currentlyLight ? 'dark' : 'light';
    const systemIsLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    if ((target === 'light' && systemIsLight) || (target === 'dark' && !systemIsLight)) {
        setThemePreference('system');
    } else {
        setThemePreference(target);
    }
}

// --- AUTOMATIC IMMERSIVE LAYOUT + USER-TRIGGERED FULLSCREEN TOGGLE ---
let isUserFullscreen = false;

function getFullscreenElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
}

function syncFullscreenUI() {
    const nativeActive = Boolean(getFullscreenElement());
    const active = nativeActive || isUserFullscreen;
    document.body.classList.toggle('is-user-fullscreen', active);

    const btn = document.getElementById('fullscreen-btn');
    if (!btn) return;
    btn.classList.toggle('is-fullscreen', active);
    btn.setAttribute('aria-pressed', String(active));
    const label = active ? 'Exit Fullscreen' : 'Enter Fullscreen';
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
}

function activateImmersiveLayout() {
    document.body.classList.add('immersive-layout');
}

async function tryAutoFullscreenOnce() {
    activateImmersiveLayout();
    syncFullscreenUI();
}

async function toggleFullscreen() {
    const root = document.documentElement;
    const nativeSupported = Boolean(root.requestFullscreen || root.webkitRequestFullscreen);

    if (!nativeSupported) {
        isUserFullscreen = !isUserFullscreen;
        syncFullscreenUI();
        return;
    }

    try {
        if (!getFullscreenElement() && !isUserFullscreen) {
            isUserFullscreen = true;
            if (root.requestFullscreen) await root.requestFullscreen();
            else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
        } else {
            isUserFullscreen = false;
            if (getFullscreenElement()) {
                if (document.exitFullscreen) await document.exitFullscreen();
                else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
            }
        }
    } catch (err) {
        isUserFullscreen = !isUserFullscreen;
    }
    syncFullscreenUI();
}

document.addEventListener('fullscreenchange', () => {
    isUserFullscreen = Boolean(getFullscreenElement());
    syncFullscreenUI();
});
document.addEventListener('webkitfullscreenchange', () => {
    isUserFullscreen = Boolean(getFullscreenElement());
    syncFullscreenUI();
});
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isUserFullscreen && !getFullscreenElement()) {
        isUserFullscreen = false;
        syncFullscreenUI();
    }
});
document.addEventListener('DOMContentLoaded', () => {
    activateImmersiveLayout();
    syncFullscreenUI();
});

function setReducedMotion(enabled) {
    document.body.classList.toggle('reduced-motion', Boolean(enabled));
    try { localStorage.setItem('ultronReducedMotion', enabled ? '1' : '0'); } catch (e) { }
}

function toggleSiteNav() {
    const header = document.getElementById('siteHeader');
    const nav = document.getElementById('siteNav');
    const btn = document.getElementById('siteNavToggle');
    if (!nav) return;
    const isOpen = nav.classList.toggle('open');
    if (header) header.classList.toggle('nav-open', isOpen);
    if (btn) btn.setAttribute('aria-expanded', String(isOpen));
}

function openSiteDialog(id) {
    const dlg = document.getElementById(id);
    if (!dlg) return;
    const nav = document.getElementById('siteNav');
    if (nav && nav.classList.contains('open')) toggleSiteNav();
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
}

function closeSiteDialog(id) {
    const dlg = document.getElementById(id);
    if (!dlg) return;
    if (typeof dlg.close === 'function') dlg.close();
    else dlg.removeAttribute('open');
}

function exportHistory(format = 'json') {
    const hist = JSON.parse(localStorage.getItem('calcHistory') || '[]');
    if (hist.length === 0) {
        alert('No calculation history to export yet.');
        return;
    }
    let content = '';
    let mime = 'application/json';
    let ext = 'json';
    if (format === 'csv') {
        const csvSafe = (val) => {
            let s = String(val ?? '').replace(/"/g, '""');
            if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
            return `"${s}"`;
        };
        content = 'Expression,Result\n' + hist.map(h => `${csvSafe(h.expr)},${csvSafe(h.res)}`).join('\n');
        mime = 'text/csv;charset=utf-8;';
        ext = 'csv';
    } else {
        content = JSON.stringify({ exportedAt: new Date().toISOString(), app: '3.0', history: hist }, null, 2);
    }
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ultron-history.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

// Commercial architecture extension hook (guest-first; no fake auth/sync/payments)
window.ultronPlatform = Object.freeze({
    version: '3.0.0',
    mode: 'local-first',
    guestAccess: true,
    syncProvider: null,
    billingProvider: null
});

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;
    const isOpen = sidebar.classList.toggle('open');
    document.body.classList.toggle('sidebar-open', isOpen);
}

function toggleAdvancedPanel() {
    const panel = document.getElementById('advPanel');
    const btn = document.getElementById('advToggleBtn');
    if (!panel || !btn) return;
    const isOpen = panel.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(isOpen));
    panel.setAttribute('aria-hidden', String(!isOpen));
    if (typeof refreshRevealCache === 'function') refreshRevealCache();
}

function switchTab(tabId) {
    document.querySelectorAll('.sidebar-tabs .tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.sidebar .tab-content').forEach(c => c.classList.remove('active-content'));

    const tabEl = document.getElementById(`tab-${tabId}`);
    const secEl = document.getElementById(`${tabId}Section`);
    if (tabEl) tabEl.classList.add('active');
    if (secEl) secEl.classList.add('active-content');
}

function triggerImageUpload() { document.getElementById('avatar-upload').click(); }
function handleImageChange(event) {
    const file = event.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
        alert('Please select a valid image file.');
        return;
    }
    if (file.size > 2 * 1024 * 1024) {
        alert('Image must be 2 MB or smaller.');
        return;
    }
    const reader = new FileReader();
    reader.onload = function (e) {
        const imageData = e.target.result;
        document.getElementById('sidebar-avatar').src = imageData;
        try { localStorage.setItem('ultronUserAvatar', imageData); } catch (err) { }
    };
    reader.readAsDataURL(file);
}

let userLoggedIn = false;

function setAuthFeedback(msg, isSuccess = false) {
    const el = document.getElementById('auth-feedback');
    if (!el) return;
    if (!msg) {
        el.hidden = true;
        el.textContent = '';
        el.classList.remove('is-success');
        return;
    }
    el.hidden = false;
    el.textContent = msg;
    el.classList.toggle('is-success', isSuccess);
}

function switchAuthView(view) {
    setAuthFeedback('');
    const views = {
        login: document.getElementById('auth-view-login'),
        register: document.getElementById('auth-view-register'),
        forgot: document.getElementById('auth-view-forgot'),
        reset: document.getElementById('auth-view-reset')
    };
    Object.entries(views).forEach(([k, form]) => {
        if (form) form.hidden = (k !== view);
    });
}

function toggleAuthPwd(inputId, btn) {
    const inp = document.getElementById(inputId);
    if (!inp || !btn) return;
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    btn.textContent = show ? 'Hide' : 'Show';
    btn.setAttribute('aria-pressed', String(show));
    btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
}

function completeAuthSession(email, displayName, remember) {
    userLoggedIn = true;
    const finalName = (displayName && displayName.trim()) ? displayName.trim().toUpperCase() : email.split('@')[0].toUpperCase();
    document.getElementById('ui-profile-name').innerText = finalName;
    document.getElementById('ui-profile-email').innerText = email;
    document.getElementById('profileSection').style.display = 'flex';
    document.getElementById('loginSection').style.display = 'none';
    document.getElementById('historyControls').style.display = 'block';

    if (remember) {
        localStorage.setItem('ultronUserEmail', email);
        localStorage.setItem('ultronUserName', finalName);
    } else {
        localStorage.removeItem('ultronUserEmail');
        localStorage.removeItem('ultronUserName');
    }
    renderHistory();
    closeSiteDialog('dialog-auth');
}

function handleAuthLogin(event) {
    if (event) event.preventDefault();
    const email = (document.getElementById('auth-login-email')?.value || '').trim();
    const pwd = document.getElementById('auth-login-password')?.value || '';
    const remember = Boolean(document.getElementById('auth-remember-me')?.checked);

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setAuthFeedback('Authentication Failed: Please enter a valid email address.');
        return;
    }
    if (!pwd || pwd.length < 4) {
        setAuthFeedback('Authentication Failed: Password must be at least 4 characters.');
        return;
    }
    const storedPwd = localStorage.getItem(`ultronAuthPwd_${email.toLowerCase()}`);
    if (storedPwd && storedPwd !== pwd) {
        setAuthFeedback('Authentication Failed: Incorrect password for this email.');
        return;
    }
    const savedName = localStorage.getItem(`ultronAuthName_${email.toLowerCase()}`) || '';
    completeAuthSession(email, savedName, remember);
}

function handleAuthRegister(event) {
    if (event) event.preventDefault();
    const name = (document.getElementById('auth-reg-name')?.value || '').trim();
    const email = (document.getElementById('auth-reg-email')?.value || '').trim();
    const pwd = document.getElementById('auth-reg-password')?.value || '';
    const confirm = document.getElementById('auth-reg-confirm')?.value || '';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setAuthFeedback('Please enter a valid email address.');
        return;
    }
    if (pwd.length < 6) {
        setAuthFeedback('Password must be at least 6 characters.');
        return;
    }
    if (pwd !== confirm) {
        setAuthFeedback('Passwords do not match.');
        return;
    }
    localStorage.setItem(`ultronAuthPwd_${email.toLowerCase()}`, pwd);
    if (name) localStorage.setItem(`ultronAuthName_${email.toLowerCase()}`, name);
    completeAuthSession(email, name, true);
}

let pendingResetEmail = '';
function handleAuthForgot(event) {
    if (event) event.preventDefault();
    const email = (document.getElementById('auth-forgot-email')?.value || '').trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setAuthFeedback('Please enter a valid email address.');
        return;
    }
    pendingResetEmail = email.toLowerCase();
    switchAuthView('reset');
    setAuthFeedback('Email verified. Enter your new password below.', true);
}

function handleAuthReset(event) {
    if (event) event.preventDefault();
    const pwd = document.getElementById('auth-reset-password')?.value || '';
    const confirm = document.getElementById('auth-reset-confirm')?.value || '';
    if (pwd.length < 6) {
        setAuthFeedback('New password must be at least 6 characters.');
        return;
    }
    if (pwd !== confirm) {
        setAuthFeedback('Passwords do not match.');
        return;
    }
    if (pendingResetEmail) {
        localStorage.setItem(`ultronAuthPwd_${pendingResetEmail}`, pwd);
    }
    switchAuthView('login');
    const loginEmail = document.getElementById('auth-login-email');
    if (loginEmail && pendingResetEmail) loginEmail.value = pendingResetEmail;
    setAuthFeedback('Password updated! You can now sign in.', true);
}

function login() {
    switchAuthView('login');
    openSiteDialog('dialog-auth');
    setTimeout(() => {
        const emailEl = document.getElementById('auth-login-email');
        if (emailEl && !window.matchMedia('(pointer: coarse)').matches) emailEl.focus();
    }, 50);
}

function logout() {
    userLoggedIn = false;
    localStorage.removeItem('ultronUserEmail');
    localStorage.removeItem('ultronUserName');
    document.getElementById('profileSection').style.display = 'none';
    document.getElementById('loginSection').style.display = 'block';
    document.getElementById('historyControls').style.display = 'none';
    document.getElementById('ui-profile-name').innerText = "GUEST";
    document.getElementById('ui-profile-email').innerText = "Not logged in";
}

function changeName() {
    if (!userLoggedIn) return;
    let newName = prompt("Enter your new display name:");
    if (newName && newName.trim() !== "") {
        document.getElementById('ui-profile-name').innerText = newName.toUpperCase();
        localStorage.setItem('ultronUserName', newName.toUpperCase());
    }
}

window.addEventListener('DOMContentLoaded', () => {
    const savedAvatar = localStorage.getItem('ultronUserAvatar');
    if (savedAvatar) { document.getElementById('sidebar-avatar').src = savedAvatar; }

    const savedEmail = localStorage.getItem('ultronUserEmail');
    const savedName = localStorage.getItem('ultronUserName');

    if (savedEmail) {
        userLoggedIn = true;
        document.getElementById('ui-profile-name').innerText = savedName ? savedName : savedEmail.split('@')[0].toUpperCase();
        document.getElementById('ui-profile-email').innerText = savedEmail;
        document.getElementById('profileSection').style.display = 'flex';
        document.getElementById('loginSection').style.display = 'none';
        document.getElementById('historyControls').style.display = 'block';
    }
    renderHistory();

    // Apply saved or system theme preference & reduced motion
    try {
        const savedTheme = localStorage.getItem('ultronThemePref') || 'system';
        applyThemePreference(savedTheme);
        if (window.matchMedia) {
            window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => {
                if (!localStorage.getItem('ultronThemePref')) applyThemePreference('system');
            });
        }
        const savedMotion = localStorage.getItem('ultronReducedMotion') === '1';
        setReducedMotion(savedMotion);
        const motionCheckbox = document.getElementById('setting-reduced-motion');
        if (motionCheckbox) motionCheckbox.checked = savedMotion;
    } catch (e) { }

    // Fallback light-dismiss for <dialog closedby="any"> where unsupported (e.g. Safari)
    if (!('closedBy' in HTMLDialogElement.prototype)) {
        const outside = (e, dialog) => {
            const r = dialog.getBoundingClientRect();
            return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        };
        document.querySelectorAll('dialog[closedby="any"]').forEach(dialog => {
            let pressedOutside = false;
            dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, dialog); });
            dialog.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e, dialog)) dialog.close(); });
        });
    }

    // Restore persisted memory variables
    try {
        const savedMem = localStorage.getItem('ultronMemoryScope');
        if (savedMem) Object.assign(memoryScope, JSON.parse(savedMem));
    } catch (e) { }

    // Sync manual typing on screenInput with expression & live modes
    if (screenInput) {
        screenInput.addEventListener('input', () => {
            expression = screenInput.value;
            triggerLiveModes();
        });
    }

    // --- NEW: Force the Matrix inputs to build immediately on page load ---
    if (typeof renderMatrixConfig === "function") {
        renderMatrixConfig();
    }
});

function saveHistory(expr, res, meta = null) {
    let hist = JSON.parse(localStorage.getItem('calcHistory') || '[]');
    hist.push(meta ? { expr, res, meta } : { expr, res });
    if (hist.length > 200) hist = hist.slice(-200);
    localStorage.setItem('calcHistory', JSON.stringify(hist));
    if (typeof renderHistory === 'function') renderHistory();
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function renderHistory() {
    const list = document.getElementById('historyList');
    if (!list) return;
    let hist = JSON.parse(localStorage.getItem('calcHistory') || '[]');

    list.innerHTML = hist.map((h, index) => {
        let badge = index === (hist.length - 1) ? '<div class="recent-badge">RECENT</div>' : '';
        const safeExpr = escapeHtml(h.expr);
        const safeRes = escapeHtml(h.res);

        return `
                    <div class="history-card">
                        ${badge}
                        <div class="history-item-text">
                            <span style="color: var(--text-main); font-size: 1rem;">${safeExpr}</span>
                            <span style="color: var(--accent-cyan); font-size: 1.2rem; margin-top: 5px;">= ${safeRes}</span>
                        </div>
                        <button class="btn-select winui-reveal" data-expr="${safeExpr}" data-index="${index}" onclick="selectHistory(this.dataset.expr, Number(this.dataset.index))">
                            <span>SELECT</span>
                        </button>
                    </div>
                `;
    }).reverse().join('');
    if (typeof refreshRevealCache === 'function') refreshRevealCache();
}

function clearAllHistory() {
    localStorage.removeItem('calcHistory');
    renderHistory();
}

function clearLastHistory() {
    let hist = JSON.parse(localStorage.getItem('calcHistory') || '[]');
    hist.pop();
    localStorage.setItem('calcHistory', JSON.stringify(hist));
    renderHistory();
}

// --- MATH LOGIC ---
// --- CUSTOM SCIENTIFIC DEGREE WRAPPERS ---
const cleanTrigZero = (v) => (Math.abs(v) < 1e-12 ? 0 : v);
math.import({
    sin: function (x) { return cleanTrigZero(Math.sin(x * Math.PI / 180)); },
    cos: function (x) { return cleanTrigZero(Math.cos(x * Math.PI / 180)); },
    tan: function (x) { return cleanTrigZero(Math.tan(x * Math.PI / 180)); },
    asin: function (x) { return cleanTrigZero(Math.asin(x) * 180 / Math.PI); },
    acos: function (x) { return cleanTrigZero(Math.acos(x) * 180 / Math.PI); },
    atan: function (x) { return cleanTrigZero(Math.atan(x) * 180 / Math.PI); },
    toRad: function (x) { return x * Math.PI / 180; },
    Pol: function (x, y) {
        const r = Math.hypot(x, y);
        const theta = Math.atan2(y, x) * 180 / Math.PI;
        return `r=${Number(r.toFixed(6))}, θ=${Number(theta.toFixed(6))}°`;
    },
    Rec: function (r, theta) {
        const rad = theta * Math.PI / 180;
        const x = cleanTrigZero(r * Math.cos(rad));
        const y = cleanTrigZero(r * Math.sin(rad));
        return `x=${Number(x.toFixed(6))}, y=${Number(y.toFixed(6))}`;
    },
    sin_deg: function (x) { return cleanTrigZero(Math.sin(x * Math.PI / 180)); },
    cos_deg: function (x) { return cleanTrigZero(Math.cos(x * Math.PI / 180)); },
    tan_deg: function (x) { return cleanTrigZero(Math.tan(x * Math.PI / 180)); }
}, { override: true });

// let isShift = false, isAlpha = false, isOff = false, justCalculated = false, isOverwriteMode = false;
// let isSTO = false, isRCL = false;
// let memoryScope = { A:0, B:0, C:0, D:0, E:0, F:0, X:0, Y:0, M:0 };
// let macros = { 1: "", 2: "", 3: "" };
// let expression = "", previousAnswer = "0", history = [], historyIndex = -1, cursorPosition = 0;

const resDisp = document.getElementById('res-display');
const indShift = document.getElementById('ind-shift'), indAlpha = document.getElementById('ind-alpha');
const screenInput = document.getElementById('screen-input');

function syncModifierUI() {
    const btnShift = document.getElementById('btn-shift');
    const btnAlpha = document.getElementById('btn-alpha');
    const calcEl = document.querySelector('.calculator');

    if (indShift) {
        indShift.style.visibility = isShift ? 'visible' : 'hidden';
        indShift.classList.toggle('active-ind', isShift);
    }
    if (indAlpha) {
        indAlpha.style.visibility = isAlpha ? 'visible' : 'hidden';
        indAlpha.classList.toggle('active-ind', isAlpha);
    }
    if (btnShift) {
        btnShift.classList.toggle('shift-active', isShift);
        btnShift.setAttribute('aria-pressed', String(isShift));
    }
    if (btnAlpha) {
        btnAlpha.classList.toggle('alpha-active', isAlpha);
        btnAlpha.setAttribute('aria-pressed', String(isAlpha));
    }
    if (calcEl) {
        calcEl.classList.toggle('mode-shift', isShift);
        calcEl.classList.toggle('mode-alpha', isAlpha);
    }
}

function toggleShift() {
    if (isOff) return;
    isShift = !isShift;
    if (isShift) isAlpha = false;
    syncModifierUI();
}
function toggleAlpha() {
    if (isOff) return;
    isAlpha = !isAlpha;
    if (isAlpha) isShift = false;
    syncModifierUI();
}
function toggleInsert() { if (isOff) return; isOverwriteMode = !isOverwriteMode; resetModifiers(); }
function resetModifiers() {
    isShift = false;
    isAlpha = false;
    syncModifierUI();
}

function stoMode() { if (isOff) return; isSTO = true; isRCL = false; resetModifiers(); resDisp.innerText = "STO _"; }
function rclMode() { if (isOff) return; isRCL = true; isSTO = false; resetModifiers(); resDisp.innerText = "RCL _"; }

function toggleMemMenu(event) {
    if (event) event.stopPropagation();
    const menu = document.getElementById('utilMemMenu');
    const btn = document.getElementById('utilMemBtn');
    if (!menu || !btn) return;
    const isOpen = menu.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(isOpen));
    btn.classList.toggle('active-util', isOpen);
}

function closeMemMenu() {
    const menu = document.getElementById('utilMemMenu');
    const btn = document.getElementById('utilMemBtn');
    if (menu) menu.classList.remove('open');
    if (btn) {
        btn.setAttribute('aria-expanded', 'false');
        btn.classList.remove('active-util');
    }
}

document.addEventListener('click', (e) => {
    const wrap = document.querySelector('.util-mem-wrap');
    if (wrap && !wrap.contains(e.target)) closeMemMenu();
});

function handleMacro(num) {
    if (isOff) return;
    const currentExpr = screenInput ? screenInput.value : expression;
    if (isShift) {
        macros[num] = currentExpr;
        try { localStorage.setItem('ultronMacros', JSON.stringify(macros)); } catch (e) { }
        resDisp.innerText = `SAVED M${num}`;
        setTimeout(() => { resDisp.innerText = "0"; }, 1000);
    } else {
        if (macros[num] !== "") { input(macros[num]); }
    }
    resetModifiers();
}

// Helper function to check if a matrix is completely filled with zeros
function isMatrixEmpty(matrixArray) {
    if (!matrixArray) return true;
    return matrixArray.every(row => row.every(val => val === 0));
}

let isNativeKeyboardAllowed = false;
let kbdTogglePending = false;

function getActiveEditableTarget() {
    const mode = getActiveInputMode();
    if (mode === 'MATRIX') {
        return (focusedMatrixInput && focusedMatrixInput.element)
            || document.querySelector('#matrix-grid-container input');
    }
    if (mode === 'PLOT') {
        return document.getElementById('plot-expr-input');
    }
    return screenInput;
}

function syncNativeKeyboardButtons() {
    const label = isNativeKeyboardAllowed ? 'Hide Keyboard' : 'Show Keyboard';
    ['kbd-toggle-btn', 'matrix-kbd-btn'].forEach((id) => {
        const btn = document.getElementById(id);
        if (!btn) return;
        btn.setAttribute('aria-pressed', String(isNativeKeyboardAllowed));
        btn.setAttribute('aria-label', label);
        btn.setAttribute('title', label);
        btn.classList.toggle('active-kbd', isNativeKeyboardAllowed);
    });
}

function disableNativeKeyboardMode(targetEl) {
    isNativeKeyboardAllowed = false;
    const el = targetEl || getActiveEditableTarget();
    if (el) el.inputMode = 'none';
    syncNativeKeyboardButtons();
}

let _caretMeasureCtx = null;
function getCaretMeasureCtx() {
    if (!_caretMeasureCtx) {
        const c = document.createElement('canvas');
        _caretMeasureCtx = c.getContext('2d');
    }
    return _caretMeasureCtx;
}

function getTextMetricsForInput(el) {
    const cs = window.getComputedStyle(el);
    const ctx = getCaretMeasureCtx();
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const letterSpacing = parseFloat(cs.letterSpacing) || 0;
    const measureStr = (str) => {
        if (!str) return 0;
        return ctx.measureText(str).width + Math.max(0, str.length - 1) * letterSpacing;
    };
    const padL = parseFloat(cs.paddingLeft) || 0;
    const padR = parseFloat(cs.paddingRight) || 0;
    const contentW = Math.max(0, el.clientWidth - padL - padR);
    const totalW = measureStr(el.value || '');
    let alignOffset = 0;
    if (cs.textAlign === 'center') {
        alignOffset = Math.max(0, (contentW - totalW) / 2);
    } else if (cs.textAlign === 'right' || cs.textAlign === 'end') {
        alignOffset = Math.max(0, contentW - totalW);
    }
    return { cs, padL, contentW, totalW, alignOffset, measureStr };
}

function getCaretIndexFromPoint(el, clientX) {
    const text = el.value || '';
    if (!text.length) return 0;
    const rect = el.getBoundingClientRect();
    const { padL, alignOffset, measureStr } = getTextMetricsForInput(el);
    const targetX = clientX - rect.left - padL - alignOffset + (el.scrollLeft || 0);
    if (targetX <= 0) return 0;

    let bestIdx = text.length;
    let bestDiff = Infinity;
    for (let i = 0; i <= text.length; i++) {
        const w = measureStr(text.slice(0, i));
        const diff = Math.abs(w - targetX);
        if (diff < bestDiff) {
            bestDiff = diff;
            bestIdx = i;
        }
    }
    return bestIdx;
}

function getCaretOwnerAndId(el) {
    if (!el) return null;
    if (el === screenInput) {
        return { mode: 'NORMAL', id: 'normalVirtualCaret', owner: el.closest('.screen') };
    }
    if (el.id === 'plot-expr-input') {
        return { mode: 'PLOT', id: 'plotVirtualCaret', owner: el.closest('.plot-input-row') };
    }
    if (el.closest && el.closest('#matrix-grid-container')) {
        return { mode: 'MATRIX', id: 'matrixVirtualCaret', owner: el.closest('#matrix-grid-container') };
    }
    return null;
}

function resetInputCaretToStart(el) {
    if (!el) return;
    try { el.setSelectionRange(0, 0); } catch (e) { }
    if (!isNativeKeyboardAllowed && !el.disabled && el.offsetParent !== null) {
        updateVirtualCaret(el, 0);
    } else {
        hideVirtualCaret();
    }
}

function hideVirtualCaret(onlyId = null) {
    const ids = onlyId ? [onlyId] : ['normalVirtualCaret', 'plotVirtualCaret', 'matrixVirtualCaret'];
    ids.forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });
}

function updateVirtualCaret(targetEl, forcedIndex = null) {
    if (isNativeKeyboardAllowed) {
        hideVirtualCaret();
        return;
    }
    const mode = getActiveInputMode();
    const el = targetEl || getActiveEditableTarget();
    if (!el || el.disabled) {
        hideVirtualCaret();
        return;
    }
    const info = getCaretOwnerAndId(el);
    if (!info || !info.owner || info.mode !== mode) {
        hideVirtualCaret();
        return;
    }
    // Hide carets of inactive modes strictly
    ['normalVirtualCaret', 'plotVirtualCaret', 'matrixVirtualCaret'].forEach((id) => {
        if (id !== info.id) hideVirtualCaret(id);
    });

    const rect = el.getBoundingClientRect();
    const ownerRect = info.owner.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0 || ownerRect.width <= 0 || ownerRect.height <= 0) {
        hideVirtualCaret(info.id);
        return;
    }
    let caret = document.getElementById(info.id);
    if (!caret || caret.parentElement !== info.owner) {
        if (caret) caret.remove();
        caret = document.createElement('span');
        caret.id = info.id;
        caret.className = 'virtual-caret';
        info.owner.appendChild(caret);
    }
    const idx = forcedIndex !== null ? forcedIndex : (el.selectionStart ?? (el.value || '').length);
    const { cs, padL, alignOffset, measureStr } = getTextMetricsForInput(el);
    const textX = measureStr((el.value || '').slice(0, idx));
    let leftPx = (rect.left - ownerRect.left) + padL + alignOffset + textX - (el.scrollLeft || 0);
    const minLeft = (rect.left - ownerRect.left) + 2;
    const maxLeft = (rect.right - ownerRect.left) - 3;
    leftPx = Math.min(Math.max(leftPx, minLeft), maxLeft);
    const fontPx = parseFloat(cs.fontSize) || 16;
    const caretH = Math.min(Math.max(fontPx * 1.15, 14), rect.height - 4);
    caret.style.left = `${leftPx}px`;
    caret.style.top = `${(rect.top - ownerRect.top) + (rect.height - caretH) / 2}px`;
    caret.style.height = `${caretH}px`;
    caret.style.display = 'block';
}

function attachKbdInputGuards(el) {
    if (!el || el.dataset.kbdGuarded === '1') return;
    el.dataset.kbdGuarded = '1';
    el.inputMode = 'none';
    let touchStartX = 0, touchStartY = 0, touchMoved = false;

    el.addEventListener('touchstart', (e) => {
        if (!isNativeKeyboardAllowed) {
            e.preventDefault();
            if (e.touches && e.touches.length > 0) {
                touchStartX = e.touches[0].clientX;
                touchStartY = e.touches[0].clientY;
                touchMoved = false;
            }
        }
    }, { passive: false });

    el.addEventListener('touchmove', (e) => {
        if (!isNativeKeyboardAllowed && e.touches && e.touches.length > 0) {
            if (Math.abs(e.touches[0].clientX - touchStartX) > 8 || Math.abs(e.touches[0].clientY - touchStartY) > 8) {
                touchMoved = true;
            }
        }
    }, { passive: true });

    el.addEventListener('touchend', (e) => {
        if (!isNativeKeyboardAllowed && !touchMoved && e.changedTouches && e.changedTouches.length > 0) {
            const cx = e.changedTouches[0].clientX;
            const idx = getCaretIndexFromPoint(el, cx);
            try { el.setSelectionRange(idx, idx); } catch (err) { }
            updateVirtualCaret(el, idx);
        }
    }, { passive: true });

    el.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch' && !isNativeKeyboardAllowed) e.preventDefault();
    });
    el.addEventListener('focus', () => {
        if (!isNativeKeyboardAllowed && window.matchMedia('(pointer: coarse)').matches) {
            el.blur();
        }
    });
    el.addEventListener('blur', () => {
        if (kbdTogglePending) return;
        if (isNativeKeyboardAllowed) disableNativeKeyboardMode(el);
    });
}

function toggleNativeKeyboard(event) {
    if (event) event.stopPropagation();
    kbdTogglePending = false;
    if (typeof isOff !== 'undefined' && isOff) return;
    const target = getActiveEditableTarget();
    if (!target || target.disabled) return;

    if (isNativeKeyboardAllowed) {
        isNativeKeyboardAllowed = false;
        target.inputMode = 'none';
        target.blur();
        updateVirtualCaret(target);
    } else {
        isNativeKeyboardAllowed = true;
        target.inputMode = 'text';
        hideVirtualCaret();
        target.focus();
        const pos = target.selectionStart ?? target.value.length;
        try { target.setSelectionRange(pos, pos); } catch (e) { }
    }
    syncNativeKeyboardButtons();
}

document.addEventListener('DOMContentLoaded', () => {
    [document.getElementById('screen-input'), document.getElementById('plot-expr-input')].forEach(attachKbdInputGuards);

    ['kbd-toggle-btn', 'matrix-kbd-btn'].forEach((id) => {
        const btn = document.getElementById(id);
        if (!btn) return;
        btn.addEventListener('pointerdown', () => {
            kbdTogglePending = true;
            setTimeout(() => { kbdTogglePending = false; }, 300);
        });
    });

    ['mat-rows', 'mat-cols'].forEach((id) => {
        const dimEl = document.getElementById(id);
        if (!dimEl) return;
        dimEl.inputMode = 'none';
        dimEl.addEventListener('touchstart', (e) => {
            e.preventDefault();
            setActiveMatrixDimInput(dimEl);
        }, { passive: false });
        dimEl.addEventListener('pointerdown', (e) => {
            if (e.pointerType === 'touch') e.preventDefault();
            setActiveMatrixDimInput(dimEl);
        });
        dimEl.addEventListener('mousedown', () => setActiveMatrixDimInput(dimEl));
        dimEl.addEventListener('focus', () => {
            setActiveMatrixDimInput(dimEl);
            if (window.matchMedia('(pointer: coarse)').matches) dimEl.blur();
        });
    });

    if (window.visualViewport) {
        let maxVvh = window.visualViewport.height;
        window.visualViewport.addEventListener('resize', () => {
            const curH = window.visualViewport.height;
            if (curH > maxVvh) maxVvh = curH;
            // If Android Back dismissed the soft keyboard while keeping focus, sync button back to hidden
            if (isNativeKeyboardAllowed && curH >= maxVvh - 40 && window.matchMedia('(pointer: coarse)').matches) {
                disableNativeKeyboardMode();
            }
        });
    }
});

let savedNormalScreenExpr = null;

function getActiveInputMode() {
    if (typeof isMatrixOverlayActive !== 'undefined' && isMatrixOverlayActive) return 'MATRIX';
    if (typeof isGraphing !== 'undefined' && isGraphing) return 'PLOT';
    return 'NORMAL';
}

function lockNormalScreenForWorkspace() {
    hideVirtualCaret();
    if (!screenInput) return;
    if (savedNormalScreenExpr === null) {
        savedNormalScreenExpr = screenInput.value;
    }
    screenInput.disabled = true;
    screenInput.blur();
}

function restoreNormalScreenIfNormalMode() {
    if (getActiveInputMode() !== 'NORMAL' || !screenInput) return;
    hideVirtualCaret();
    screenInput.disabled = false;
    if (savedNormalScreenExpr !== null) {
        screenInput.value = savedNormalScreenExpr;
        expression = savedNormalScreenExpr;
        savedNormalScreenExpr = null;
    }
}

function focusScreenIfDesktop() {
    if (getActiveInputMode() !== 'NORMAL') return;
    if (typeof screenInput !== 'undefined' && screenInput && !window.matchMedia('(pointer: coarse)').matches) {
        screenInput.focus();
    }
}

function triggerLiveModes() {
    if (typeof activeConverter !== 'undefined' && activeConverter && typeof liveConversionUpdate === 'function') {
        liveConversionUpdate();
    }
    if (typeof isSolverMode !== 'undefined' && isSolverMode && typeof liveSolverUpdate === 'function') {
        liveSolverUpdate();
    }
}

function formatEng() {
    if (isOff) return;
    let valStr = resDisp.innerText.trim();
    if (!valStr || valStr === "Syntax ERROR" || valStr === "Math ERROR" || valStr === "Undefined") return;
    let num = parseFloat(valStr);
    if (isNaN(num)) return;
    if (num === 0) { resDisp.innerText = "0e+0"; return; }
    const exp = Math.floor(Math.log10(Math.abs(num)) / 3) * 3;
    const mantissa = num / Math.pow(10, exp);
    resDisp.innerText = `${Number(mantissa.toPrecision(8))}e${exp >= 0 ? '+' : ''}${exp}`;
}

// --- CORE INPUT FUNCTION ---
function input(normalVal, shiftVal = null, alphaVal = null) {
    if (typeof isOff !== 'undefined' && isOff) return;

    // 1. CRITICAL: CHECK FOR SMART ACTION KEY FIRST (Before cell entry)
    if (typeof isMatrixOverlayActive !== 'undefined' && isMatrixOverlayActive) {
        if (typeof activeMatrixDimInput !== 'undefined' && activeMatrixDimInput) {
            if (normalVal === '=') {
                handleMatrixDimsChange(true);
                clearActiveMatrixDimInput();
                if (typeof resetModifiers === 'function') resetModifiers();
                return;
            }
            if (normalVal === 'BACKSPACE') {
                del();
                if (typeof resetModifiers === 'function') resetModifiers();
                return;
            }
            if (/^[0-9]$/.test(normalVal)) {
                activeMatrixDimInput.value = normalVal;
                if (['1', '2', '3', '4', '5', '6', '7', '8'].includes(normalVal)) {
                    handleMatrixDimsChange(false);
                }
            }
            if (typeof resetModifiers === 'function') resetModifiers();
            return;
        }
        if (normalVal === '=') {
            if (typeof matrices !== 'undefined' && !isMatrixEmpty(matrices.B)) {
                executeMatrixOp('multiply');
            } else {
                executeMatrixOp('det');
            }
            if (typeof resetModifiers === 'function') resetModifiers();
            return;
        }
    }

    // 2. ROUTE TO MATRIX CELL ENTRIES (caret-aware)
    if (typeof isMatrixOverlayActive !== 'undefined' && isMatrixOverlayActive) {
        if (!focusedMatrixInput || !focusedMatrixInput.element || !focusedMatrixInput.element.isConnected) {
            const firstCell = document.querySelector('#matrix-grid-container input');
            if (firstCell) setActiveMatrixCell(firstCell, 0, 0, document.getElementById('matrix-select').value);
        }
    }
    if (typeof isMatrixOverlayActive !== 'undefined' && isMatrixOverlayActive && typeof focusedMatrixInput !== 'undefined' && focusedMatrixInput) {
        let el = focusedMatrixInput.element;
        if (normalVal === 'BACKSPACE') {
            del();
            if (typeof resetModifiers === 'function') resetModifiers();
            return;
        } else if (!['!', 'sin(', 'cos(', 'tan(', 'Pol('].includes(normalVal)) {
            if (el.value === "0" && normalVal !== '.') {
                el.value = normalVal;
                try { el.setSelectionRange(normalVal.length, normalVal.length); } catch (e) { }
            } else {
                const startPos = el.selectionStart ?? el.value.length;
                const endPos = el.selectionEnd ?? el.value.length;
                el.value = el.value.slice(0, startPos) + normalVal + el.value.slice(endPos);
                const nextPos = startPos + normalVal.length;
                try { el.setSelectionRange(nextPos, nextPos); } catch (e) { }
            }
            updateVirtualCaret(el);
        }
        if (typeof matrices !== 'undefined') {
            matrices[focusedMatrixInput.matrix][focusedMatrixInput.row][focusedMatrixInput.col] = parseFloat(el.value) || 0;
        }
        if (typeof resetModifiers === 'function') resetModifiers();
        return;
    }

    // 3. STO / RCL VARIABLE HANDLING
    const memVars = ['A', 'B', 'C', 'D', 'E', 'F', 'X', 'Y', 'M'];
    if ((isSTO || isRCL) && alphaVal && memVars.includes(alphaVal)) {
        if (isSTO) {
            let valToStore = 0;
            try {
                let exprToEval = screenInput.value.trim();
                if (exprToEval !== "") {
                    valToStore = math.evaluate(prepareMathString(exprToEval), memoryScope);
                } else {
                    valToStore = math.evaluate(previousAnswer || "0", memoryScope);
                }
                if (typeof valToStore === 'number' && isFinite(valToStore)) {
                    memoryScope[alphaVal] = valToStore;
                    localStorage.setItem('ultronMemoryScope', JSON.stringify(memoryScope));
                    resDisp.innerText = `${alphaVal} = ${math.format(valToStore, { precision: 10 })}`;
                } else {
                    resDisp.innerText = "Math ERROR";
                }
            } catch (e) {
                resDisp.innerText = "Syntax ERROR";
            }
            isSTO = false;
            resetModifiers();
            return;
        }
        if (isRCL) {
            let recalled = memoryScope[alphaVal] ?? 0;
            resDisp.innerText = `${alphaVal} = ${math.format(recalled, { precision: 10 })}`;
            isRCL = false;
            resetModifiers();
            return;
        }
    }

    // 4. M+ / M- MEMORY ACCUMULATOR (when not in Alpha mode)
    if (normalVal === 'M+' && !isAlpha) {
        try {
            let exprToEval = screenInput.value.trim();
            let val = exprToEval !== ""
                ? math.evaluate(prepareMathString(exprToEval), memoryScope)
                : math.evaluate(previousAnswer || "0", memoryScope);
            if (typeof val === 'number' && isFinite(val)) {
                memoryScope.M = (memoryScope.M || 0) + (isShift ? -val : val);
                localStorage.setItem('ultronMemoryScope', JSON.stringify(memoryScope));
                resDisp.innerText = `M = ${math.format(memoryScope.M, { precision: 10 })}`;
            }
        } catch (e) {
            resDisp.innerText = "Syntax ERROR";
        }
        resetModifiers();
        return;
    }

    // 5. RESOLVE NORMAL / SHIFT / ALPHA VALUE
    let valToAdd = normalVal;
    if (typeof isShift !== 'undefined' && isShift && shiftVal !== null) valToAdd = shiftVal;
    else if (typeof isAlpha !== 'undefined' && isAlpha && alphaVal !== null) valToAdd = alphaVal;

    if (valToAdd === 'BACKSPACE') {
        del();
        resetModifiers();
        return;
    }

    // 5B. EXCLUSIVE PLOT INPUT ROUTING (Normal mini display stays disabled & untouched)
    if (getActiveInputMode() === 'PLOT') {
        const plotInput = document.getElementById('plot-expr-input');
        if (plotInput) {
            const startPos = plotInput.selectionStart ?? plotInput.value.length;
            const endPos = plotInput.selectionEnd ?? plotInput.value.length;
            if (isOverwriteMode && startPos === endPos && startPos < plotInput.value.length) {
                plotInput.value = plotInput.value.slice(0, startPos) + valToAdd + plotInput.value.slice(startPos + 1);
            } else {
                plotInput.value = plotInput.value.slice(0, startPos) + valToAdd + plotInput.value.slice(endPos);
            }
            const nextPos = startPos + valToAdd.length;
            try { plotInput.setSelectionRange(nextPos, nextPos); } catch (e) { }
            expression = plotInput.value;
            updateVirtualCaret(plotInput, nextPos);
        }
        if (typeof resetModifiers === 'function') resetModifiers();
        return;
    }

    // 6. FALLBACK: NATIVE MAIN CALCULATOR LAYOUT RENDERING ENGINE (NORMAL MODE ONLY)
    if (typeof screenInput !== 'undefined' && screenInput && !screenInput.disabled) {
        focusScreenIfDesktop();
        const startPos = screenInput.selectionStart ?? screenInput.value.length;
        const endPos = screenInput.selectionEnd ?? screenInput.value.length;

        if (isOverwriteMode && startPos === endPos && startPos < screenInput.value.length) {
            screenInput.value = screenInput.value.slice(0, startPos) + valToAdd + screenInput.value.slice(startPos + 1);
        } else {
            screenInput.value = screenInput.value.slice(0, startPos) + valToAdd + screenInput.value.slice(endPos);
        }
        const nextPos = startPos + valToAdd.length;
        screenInput.setSelectionRange(nextPos, nextPos);
        expression = screenInput.value;
        justCalculated = false;
        triggerLiveModes();
        updateVirtualCaret(screenInput, nextPos);
    }

    if (typeof resetModifiers === 'function') resetModifiers();
}

// --- UPDATED: ROUTE VIRTUALLY CLICKED DEL BUTTON ---
function del() {
    if (typeof isOff !== 'undefined' && isOff) return;

    if (typeof isMatrixOverlayActive !== 'undefined' && isMatrixOverlayActive && typeof activeMatrixDimInput !== 'undefined' && activeMatrixDimInput) {
        activeMatrixDimInput.value = activeMatrixDimInput.value.slice(0, -1);
        handleMatrixDimsChange(false);
        return;
    }

    // --- SMART MATRIX INDIVIDUAL ELEMENT DELETION (caret-aware) ---
    if (typeof isMatrixOverlayActive !== 'undefined' && isMatrixOverlayActive && typeof focusedMatrixInput !== 'undefined' && focusedMatrixInput) {
        let el = focusedMatrixInput.element;
        const pos = el.selectionStart ?? el.value.length;
        const selectionEnd = el.selectionEnd ?? el.value.length;
        const text = el.value;

        if (pos !== selectionEnd) {
            el.value = text.slice(0, pos) + text.slice(selectionEnd);
            try { el.setSelectionRange(pos, pos); } catch (e) { }
        } else if (pos > 0) {
            el.value = text.slice(0, pos - 1) + text.slice(pos);
            try { el.setSelectionRange(pos - 1, pos - 1); } catch (e) { }
        }

        if (el.value === "" || el.value === "-") {
            el.value = "0";
            try { el.setSelectionRange(1, 1); } catch (e) { }
        }
        updateVirtualCaret(el);

        if (typeof matrices !== 'undefined') {
            matrices[focusedMatrixInput.matrix][focusedMatrixInput.row][focusedMatrixInput.col] = parseFloat(el.value) || 0;
        }
        return; // EXIT EARLY: Prevents it from deleting text off your main LCD calculator screen
    }

    // --- EXCLUSIVE PLOT INPUT DELETION ---
    if (getActiveInputMode() === 'PLOT') {
        const plotInput = document.getElementById('plot-expr-input');
        if (plotInput) {
            const pos = plotInput.selectionStart ?? plotInput.value.length;
            const selectionEnd = plotInput.selectionEnd ?? plotInput.value.length;
            const text = plotInput.value;
            if (pos !== selectionEnd) {
                plotInput.value = text.slice(0, pos) + text.slice(selectionEnd);
                try { plotInput.setSelectionRange(pos, pos); } catch (e) { }
            } else if (pos > 0) {
                plotInput.value = text.slice(0, pos - 1) + text.slice(pos);
                try { plotInput.setSelectionRange(pos - 1, pos - 1); } catch (e) { }
            }
            expression = plotInput.value;
            updateVirtualCaret(plotInput);
        }
        return;
    }

    // --- YOUR ORIGINAL CORE CALCULATOR LCD SCREEN DELETION ENGINE ---
    if (typeof screenInput !== 'undefined' && screenInput && !screenInput.disabled) {
        focusScreenIfDesktop();
        const pos = screenInput.selectionStart ?? screenInput.value.length;
        const selectionEnd = screenInput.selectionEnd ?? screenInput.value.length;
        const text = screenInput.value;

        if (pos !== selectionEnd) {
            screenInput.value = text.slice(0, pos) + text.slice(selectionEnd);
            screenInput.setSelectionRange(pos, pos);
        } else if (pos > 0) {
            screenInput.value = text.slice(0, pos - 1) + text.slice(pos);
            screenInput.setSelectionRange(pos - 1, pos - 1);
        }
        if (typeof expression !== 'undefined') expression = screenInput.value;
        if (typeof justCalculated !== 'undefined') justCalculated = false;
        triggerLiveModes();
        updateVirtualCaret(screenInput);
    }
}

// --- UPDATED: ROUTE VIRTUALLY CLICKED AC BUTTON ---
function ac() {
    if (typeof isOff !== 'undefined' && isOff) return;

    // --- SMART MATRIX ALL-CLEAR WORKFLOW ---
    if (typeof isMatrixOverlayActive !== 'undefined' && isMatrixOverlayActive) {
        if (typeof activeMatrixDimInput !== 'undefined' && activeMatrixDimInput) {
            activeMatrixDimInput.value = "";
            if (typeof resetModifiers === 'function') resetModifiers();
            return;
        }
        if (typeof matrices !== 'undefined') {
            matrices.A = matrices.A.map(row => row.map(() => 0));
            matrices.B = matrices.B.map(row => row.map(() => 0));
            matrices.Ans = matrices.Ans.map(row => row.map(() => 0));
            if (typeof renderMatrixConfig === 'function') renderMatrixConfig();
        }
        if (typeof resDisp !== 'undefined') resDisp.innerText = "0";
        const matBar = document.getElementById('matrix-result-bar');
        if (matBar) matBar.innerText = "0";
        hideVirtualCaret('matrixVirtualCaret');
        historyIndex = -1; // Reset index
        if (typeof resetModifiers === 'function') resetModifiers();
        return;
    }

    // --- EXCLUSIVE PLOT ALL-CLEAR WORKFLOW ---
    if (getActiveInputMode() === 'PLOT') {
        const plotInput = document.getElementById('plot-expr-input');
        if (plotInput) {
            plotInput.value = '';
            resetInputCaretToStart(plotInput);
        }
        if (typeof clearPlotFunctions === 'function') clearPlotFunctions();
        if (typeof resetModifiers === 'function') resetModifiers();
        return;
    }

    // --- ORIGINAL ALL-CLEAR ENGINE LOGIC ---
    if (typeof screenInput !== 'undefined' && screenInput) {
        screenInput.value = "";
        resetInputCaretToStart(screenInput);
    }
    if (typeof expression !== 'undefined') expression = "";
    if (typeof previousAnswer !== 'undefined') previousAnswer = "0";
    if (typeof resDisp !== 'undefined' && resDisp) resDisp.innerText = "0";
    historyIndex = -1; // CRITICAL CRASH FIX: Reset tracking index upon clear screen
    if (typeof resetModifiers === 'function') resetModifiers();

    if (typeof activeConverter !== 'undefined') activeConverter = null;
    if (typeof isSolverMode !== 'undefined') isSolverMode = false;

    const indMath = document.getElementById('ind-math');
    const indConv = document.getElementById('ind-conv');
    if (indMath) indMath.style.display = 'inline-block';
    if (indConv) indConv.style.display = 'none';

    document.querySelectorAll('.tool-btn').forEach(btn => btn.classList.remove('active-tool'));
    focusScreenIfDesktop();
}

function clearMemory() {
    if (isOff) return;
    history = [];
    historyIndex = -1;
    previousAnswer = "0";
    expression = "";
    if (screenInput) screenInput.value = "";
    memoryScope = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, X: 0, Y: 0, M: 0 };
    localStorage.removeItem('ultronMemoryScope');
    macros = { 1: "", 2: "", 3: "" };
    try { localStorage.removeItem('ultronMacros'); } catch (e) { }
    cursorPosition = 0;
    justCalculated = false;
    resDisp.innerText = "0";
    resetInputCaretToStart(screenInput);
    resetModifiers();
}

function systemAC() { isOff = false; expression = ""; if (screenInput) { screenInput.value = ""; resetInputCaretToStart(screenInput); } cursorPosition = 0; justCalculated = false; resDisp.innerText = "0"; document.getElementById('indicators').style.opacity = '1'; }
function powerOff() { isOff = true; expression = ""; if (screenInput) screenInput.value = ""; cursorPosition = 0; justCalculated = false; resDisp.innerText = ""; document.getElementById('indicators').style.opacity = '0'; hideVirtualCaret(); resetModifiers(); }

function validateMathExpression(expr) {
    if (typeof expr !== 'string' || expr.length > 500) {
        throw new Error('Expression too long');
    }
    if (/\b(__proto__|constructor|prototype|import|evaluate|createUnit|compile)\b/i.test(expr)) {
        throw new Error('Unsafe expression token');
    }
}

function prepareMathString(expr) {
    validateMathExpression(expr);
    let mathStr = expr.replace(/(\d+)\s*C\s*(\d+)/gi, 'combinations($1,$2)')
        .replace(/(\d+)\s*P\s*(\d+)/gi, 'permutations($1,$2)');
    mathStr = mathStr.replace(/(?<![a-zA-Z_])Ans\b/g, '(' + previousAnswer + ')').replace(/E(?=[+-]?\d)/g, '*10^');
    mathStr = mathStr.replace(/°/g, '');
    mathStr = mathStr.replace(/(\d)\s*\(/g, '$1*(').replace(/\)\s*(\d)/g, ')*$1').replace(/\)\s*\(/g, ')*(');
    mathStr = mathStr.replace(/([A-FXYM])\s*\(/g, '$1*(').replace(/(\d)\s*([A-FXYM])/g, '$1*$2');

    // Hyperbolic & Inverse Trig mappings
    mathStr = mathStr.replace(/hypsin⁻¹\(/gi, 'asinh(')
        .replace(/hypcos⁻¹\(/gi, 'acosh(')
        .replace(/hyptan⁻¹\(/gi, 'atanh(')
        .replace(/hypsin\(/gi, 'sinh(')
        .replace(/hypcos\(/gi, 'cosh(')
        .replace(/hyptan\(/gi, 'tanh(');
    mathStr = mathStr.replace(/sin⁻¹\(/g, 'asin(').replace(/cos⁻¹\(/g, 'acos(').replace(/tan⁻¹\(/g, 'atan(');

    // Casio log( is base-10, ln( is natural log (math.js log)
    mathStr = mathStr.replace(/\blog\s*\(/gi, '__LOG10__(')
        .replace(/\bln\s*\(/gi, 'log(')
        .replace(/__LOG10__\(/g, 'log10(');

    mathStr = mathStr.replace(/(^|[+\-(])\s*(\d+(?:\.\d+)?)\s*([+-])\s*(\d+(?:\.\d+)?)%/g, '$1$2 $3 ($2 * $4 / 100)').replace(/(\d+(?:\.\d+?)?)%/g, '($1/100)');
    mathStr = mathStr.replace(/(\d+(?:\.\d+)?|\([^)]+\))\s*ˣ√\s*(\d+(?:\.\d+)?|\([^)]+\))/g, 'nthRoot($2,$1)');
    mathStr = mathStr.replace(/Ran#/g, `(${Math.random().toFixed(3)})`).replace(/Rnd\(/g, 'round(');

    let open = (mathStr.match(/\(/g) || []).length, close = (mathStr.match(/\)/g) || []).length;
    while (open > close) { mathStr += ')'; close++; }

    return mathStr;
}

function calculate() {
    // --- 1. SMART MATRIX INTERCEPTOR ---
    if (typeof isMatrixOverlayActive !== 'undefined' && isMatrixOverlayActive) {
        if (typeof matrices !== 'undefined') {
            const isBEmpty = matrices.B.every(row => row.every(val => val === 0));
            if (!isBEmpty) {
                executeMatrixOp('multiply');
            } else {
                executeMatrixOp('det');
            }
        }
        if (typeof resetModifiers === 'function') resetModifiers();
        return;
    }

    // --- 1B. SMART PLOT INTERCEPTOR ---
    if (getActiveInputMode() === 'PLOT') {
        addOrPlotFunction();
        if (typeof resetModifiers === 'function') resetModifiers();
        return;
    }

    // --- 2. ORIGINAL EXPRESSION ENGINE ---
    let expr = screenInput.value;
    if (expr === "") return;

    isDecimalView = true;
    lastNumericResult = null;

    try {
        let mathStr = prepareMathString(expr);
        let result = math.evaluate(mathStr, memoryScope);

        // Floating point tan(90)/tan(270) boundary check
        if (typeof result === 'number' && Math.abs(result) > 1e15 && (expr.toLowerCase().includes('tan') || mathStr.includes('tan'))) {
            resDisp.innerText = "Undefined";
            previousAnswer = "0";
            screenInput.value = "";
            expression = "";
            historyIndex = -1; // Reset index
            resetInputCaretToStart(screenInput);
            return;
        }

        // Division by zero (Infinity / -Infinity) & domain errors (NaN)
        if (typeof result === 'number' && !Number.isFinite(result)) {
            resDisp.innerText = "Math ERROR";
            previousAnswer = "0";
            historyIndex = -1;
            return;
        }

        // String outputs (e.g., Pol/Rec) should display without surrounding quotes
        if (typeof result === 'string') {
            resDisp.innerText = result;
            saveHistory(expr, result);
            screenInput.value = "";
            expression = "";
            justCalculated = true;
            historyIndex = -1;
            resetInputCaretToStart(screenInput);
            return;
        }

        result = math.format(result, { precision: 12, upperExp: 12, lowerExp: -9 });
        resDisp.innerText = result;
        previousAnswer = result;

        saveHistory(expr, result);
        screenInput.value = "";
        expression = "";
        justCalculated = true;
        historyIndex = -1; // CRITICAL CRASH FIX: Reset tracking index upon evaluation
        resetInputCaretToStart(screenInput);
    } catch (e) {
        resDisp.innerText = "Syntax ERROR";
        historyIndex = -1;
    }
}

function decodeSteps() {
    const expr = screenInput ? screenInput.value : expression;
    if (isOff || expr === "") return;
    const panel = document.getElementById('decodePanel');
    const content = document.getElementById('decodeContent');
    const isOpen = panel.style.display !== "block";
    panel.style.display = isOpen ? "block" : "none";
    const decBtn = document.getElementById('utilDecBtn');
    if (decBtn) {
        decBtn.classList.toggle('active-util', isOpen);
        decBtn.setAttribute('aria-pressed', String(isOpen));
    }
    if (!isOpen) return;
    try {
        let parsed = prepareMathString(expr);
        let simplified = math.simplify(parsed).toString();
        let derivative = expr.includes('x') ? math.derivative(parsed, 'x').toString() : "N/A";
        content.innerHTML = `
                    <div class="step"><span class="step-label">RAW INPUT:</span><br>${escapeHtml(expr)}</div>
                    <div class="step"><span class="step-label">PARSER READ:</span><br>${escapeHtml(parsed)}</div>
                    <div class="step"><span class="step-label">ALGEBRAIC SIMPLIFY:</span><br>${escapeHtml(simplified)}</div>
                    <div class="step"><span class="step-label">d/dx DERIVATIVE:</span><br>${escapeHtml(derivative)}</div>
                `;
    } catch (e) { content.innerHTML = `<div style="color:var(--accent-red)">ERROR: Cannot parse sequence for decode. Ensure variables are strictly mathematical.</div>`; }
}

// --- COMPLETE PLOT OVERLAY WORKSPACE ---
let isGraphing = false;
const PLOT_COLORS = ['#29C5F6', '#fcd34d', '#ef4444', '#34d399', '#a78bfa'];
let plotFunctions = [];
let plotView = { xMin: -10, xMax: 10, yMin: -10, yMax: 10 };

function syncPlotRangeInputs() {
    const fmt = (v) => Number(v.toPrecision(6));
    const xmin = document.getElementById('plot-xmin');
    const xmax = document.getElementById('plot-xmax');
    const ymin = document.getElementById('plot-ymin');
    const ymax = document.getElementById('plot-ymax');
    if (xmin) xmin.value = fmt(plotView.xMin);
    if (xmax) xmax.value = fmt(plotView.xMax);
    if (ymin) ymin.value = fmt(plotView.yMin);
    if (ymax) ymax.value = fmt(plotView.yMax);
}

function showPlotError(msg) {
    const errEl = document.getElementById('plot-error');
    if (!errEl) return;
    if (!msg) {
        errEl.style.display = 'none';
        errEl.textContent = '';
    } else {
        errEl.textContent = msg;
        errEl.style.display = 'block';
    }
}

function resetPlotSessionState() {
    const exprInput = document.getElementById('plot-expr-input');
    plotFunctions = [];
    plotView = { xMin: -10, xMax: 10, yMin: -10, yMax: 10 };
    expression = '';
    showPlotError('');
    if (exprInput) {
        exprInput.value = '';
        exprInput.defaultValue = '';
        resetInputCaretToStart(exprInput);
    }
    syncPlotRangeInputs();
    renderPlotFnList();
    drawGraph();
}

function openPlotOverlay() {
    if (isOff) return;
    // Close Matrix cleanly without restoring normal screen yet if switching directly
    if (isMatrixOverlayActive) {
        isMatrixOverlayActive = false;
        document.documentElement.classList.remove('matrix-active');
        document.body.classList.remove('matrix-mode');
        const mPanel = document.getElementById('matrixOverlayPanel');
        if (mPanel) mPanel.style.display = '';
        focusedMatrixInput = null;
        clearActiveMatrixDimInput();
        toggleMatrixSelectMenu(false);
        document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active-tool'));
    }
    hideVirtualCaret();

    const exprInput = document.getElementById('plot-expr-input');
    const plotBtn = document.getElementById('utilPlotBtn');

    // Preserve & lock normal display without carrying its expression into PLOT
    lockNormalScreenForWorkspace();
    isGraphing = true;
    document.documentElement.classList.add('plot-active');
    document.body.classList.add('plot-mode');
    if (plotBtn) {
        plotBtn.classList.add('active-util');
        plotBtn.setAttribute('aria-pressed', 'true');
    }

    resetPlotSessionState();
    if (exprInput && !window.matchMedia('(pointer: coarse)').matches) {
        exprInput.focus();
    }
}

let isPlotFullscreen = false;

function togglePlotFullscreen(forceState) {
    isPlotFullscreen = typeof forceState === 'boolean' ? forceState : !isPlotFullscreen;
    document.documentElement.classList.toggle('plot-fullscreen', isPlotFullscreen);
    document.body.classList.toggle('plot-fullscreen', isPlotFullscreen);
    const btn = document.getElementById('plot-expand-btn');
    if (btn) {
        btn.classList.toggle('is-expanded', isPlotFullscreen);
        btn.setAttribute('aria-pressed', String(isPlotFullscreen));
        const label = isPlotFullscreen ? 'Small Screen Plot' : 'Full Screen Plot';
        btn.setAttribute('aria-label', label);
        btn.setAttribute('title', label);
        const span = btn.querySelector('.plot-expand-label');
        if (span) span.textContent = isPlotFullscreen ? 'Small' : 'Full';
    }
    if (isGraphing) {
        requestAnimationFrame(() => drawGraph());
    }
}

function closePlotOverlay(preserveNormalLock = false) {
    const plotBtn = document.getElementById('utilPlotBtn');
    const exprInput = document.getElementById('plot-expr-input');
    isGraphing = false;
    plotFunctions = [];
    renderedPlotCurves = [];
    togglePlotFullscreen(false);
    showPlotError('');
    if (exprInput) exprInput.value = '';
    document.documentElement.classList.remove('plot-active');
    document.body.classList.remove('plot-mode');
    if (plotBtn) {
        plotBtn.classList.remove('active-util');
        plotBtn.setAttribute('aria-pressed', 'false');
    }
    if (typeof disableNativeKeyboardMode === 'function') disableNativeKeyboardMode();
    if (!preserveNormalLock) restoreNormalScreenIfNormalMode();
    if (window.scrollY > 0) window.scrollTo(0, 0);
}

function toggleHologram() {
    if (isOff) return;
    if (isGraphing) closePlotOverlay();
    else openPlotOverlay();
}

function preparePlotExpression(raw) {
    if (typeof raw !== 'string') throw new Error('Enter a valid mathematical function.');
    let s = raw.trim();
    if (!s) throw new Error('Enter a function to plot (e.g. y=x^2 or sin(x)).');

    s = s.replace(/^(?:y|f\s*\(\s*x\s*\))\s*=/i, '').trim();
    if (!s) throw new Error('Enter an expression after "=".');
    if (s.includes('=')) throw new Error('Use only one "=" (e.g. y=x^2).');

    validateMathExpression(s);

    const openCount = (s.match(/\(/g) || []).length;
    const closeCount = (s.match(/\)/g) || []).length;
    if (openCount !== closeCount) throw new Error('Mismatched parentheses in expression.');

    s = s.replace(/hypsin⁻¹\(/gi, 'asinh(')
        .replace(/hypcos⁻¹\(/gi, 'acosh(')
        .replace(/hyptan⁻¹\(/gi, 'atanh(')
        .replace(/hypsin\(/gi, 'sinh(')
        .replace(/hypcos\(/gi, 'cosh(')
        .replace(/hyptan\(/gi, 'tanh(')
        .replace(/sin⁻¹\(/gi, 'asin(')
        .replace(/cos⁻¹\(/gi, 'acos(')
        .replace(/tan⁻¹\(/gi, 'atan(');

    s = s.replace(/(\d+(?:\.\d+)?|\([^)]+\))\s*ˣ√\s*(\d+(?:\.\d+)?|\([^)]+\))/g, 'nthRoot($2,$1)');
    s = s.replace(/(?<![a-zA-Z_])(\d)\s*\(/g, '$1*(')
        .replace(/\)\s*(\d)/g, ')*$1')
        .replace(/\)\s*\(/g, ')*(')
        .replace(/(?<![a-zA-Z_])(\d)\s*([a-zA-Z])/g, '$1*$2')
        .replace(/\bx\s*\(/gi, 'x*(')
        .replace(/\)\s*x/gi, ')*x');

    s = s.replace(/\blog\s*\(/gi, 'log10(')
        .replace(/\bln\s*\(/gi, 'log(');

    return s;
}

function compilePlotFunction(raw) {
    const parsed = preparePlotExpression(raw);
    const compiled = math.compile(parsed);
    const baseScope = {
        sin: Math.sin, cos: Math.cos, tan: Math.tan,
        asin: Math.asin, acos: Math.acos, atan: Math.atan,
        sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
        asinh: Math.asinh, acosh: Math.acosh, atanh: Math.atanh,
        log10: Math.log10, log: Math.log, ln: Math.log,
        sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs,
        e: Math.E, pi: Math.PI
    };
    compiled.evaluate({ ...baseScope, x: 1 });
    return {
        evalAt: (xVal) => compiled.evaluate({ ...baseScope, x: xVal })
    };
}

function renderPlotFnList() {
    const listEl = document.getElementById('plot-fn-list');
    if (!listEl) return;
    listEl.innerHTML = '';
    plotFunctions.forEach((fn, idx) => {
        const chip = document.createElement('span');
        chip.className = 'plot-fn-chip';
        const dot = document.createElement('span');
        dot.className = 'plot-fn-dot';
        dot.style.background = fn.color;
        const lbl = document.createElement('span');
        lbl.textContent = fn.label;
        const rm = document.createElement('button');
        rm.type = 'button';
        rm.className = 'plot-fn-remove';
        rm.textContent = '×';
        rm.setAttribute('aria-label', `Remove ${fn.label}`);
        rm.onclick = () => removePlotFunction(idx);
        chip.appendChild(dot);
        chip.appendChild(lbl);
        chip.appendChild(rm);
        listEl.appendChild(chip);
    });
}

function addOrPlotFunction() {
    const exprInput = document.getElementById('plot-expr-input');
    const raw = exprInput ? exprInput.value.trim() : expression;
    try {
        const compiledFn = compilePlotFunction(raw);
        showPlotError('');
        const label = /^(?:y|f\s*\(\s*x\s*\))\s*=/i.test(raw) ? raw : `y=${raw}`;
        const existing = plotFunctions.find(f => f.label === label);
        if (!existing) {
            const color = PLOT_COLORS[plotFunctions.length % PLOT_COLORS.length];
            plotFunctions.push({ label, raw, evalAt: compiledFn.evalAt, color });
        }
        expression = raw;
        renderedPlotCurves = [...plotFunctions];
        renderPlotFnList();
        drawGraph();
        if (typeof saveHistory === 'function') {
            const histExpr = plotFunctions.map(f => f.label).join(', ');
            saveHistory(histExpr, 'Plotted', {
                type: 'plot',
                equations: plotFunctions.map(f => ({ raw: f.raw, label: f.label, color: f.color })),
                view: { ...plotView }
            });
        }
        if (exprInput) {
            exprInput.value = '';
            resetInputCaretToStart(exprInput);
        }
        expression = '';
    } catch (e) {
        showPlotError(e.message || 'Invalid mathematical expression.');
    }
}

let renderedPlotCurves = [];

function removePlotFunction(idx) {
    plotFunctions.splice(idx, 1);
    renderedPlotCurves = [...plotFunctions];
    renderPlotFnList();
    drawGraph();
}

function clearPlotFunctions() {
    plotFunctions = [];
    const exprInput = document.getElementById('plot-expr-input');
    if (exprInput) {
        exprInput.value = '';
        resetInputCaretToStart(exprInput);
    }
    expression = '';
    showPlotError('');
    renderPlotFnList();
}

function resetPlotView() {
    plotView = { xMin: -10, xMax: 10, yMin: -10, yMax: 10 };
    showPlotError('');
    syncPlotRangeInputs();
    drawGraph();
}

function zoomPlotAt(factor, normX = 0.5, normY = 0.5) {
    const spanX = plotView.xMax - plotView.xMin;
    const spanY = plotView.yMax - plotView.yMin;
    const anchorX = plotView.xMin + normX * spanX;
    const anchorY = plotView.yMax - normY * spanY;
    const newW = Math.min(Math.max(spanX * factor, 2e-3), 2e5);
    const newH = Math.min(Math.max(spanY * factor, 2e-3), 2e5);
    plotView.xMin = anchorX - normX * newW;
    plotView.xMax = plotView.xMin + newW;
    plotView.yMax = anchorY + normY * newH;
    plotView.yMin = plotView.yMax - newH;
    syncPlotRangeInputs();
    drawGraph();
}

function zoomPlot(factor) {
    zoomPlotAt(factor, 0.5, 0.5);
}

function panPlot(dxDir, dyDir) {
    const spanX = plotView.xMax - plotView.xMin;
    const spanY = plotView.yMax - plotView.yMin;
    const shiftX = dxDir * spanX * 0.2;
    const shiftY = dyDir * spanY * 0.2;
    plotView.xMin += shiftX;
    plotView.xMax += shiftX;
    plotView.yMin += shiftY;
    plotView.yMax += shiftY;
    syncPlotRangeInputs();
    drawGraph();
}

function applyPlotRanges() {
    const xMin = parseFloat(document.getElementById('plot-xmin')?.value);
    const xMax = parseFloat(document.getElementById('plot-xmax')?.value);
    const yMin = parseFloat(document.getElementById('plot-ymin')?.value);
    const yMax = parseFloat(document.getElementById('plot-ymax')?.value);
    if (![xMin, xMax, yMin, yMax].every(Number.isFinite) || xMin >= xMax || yMin >= yMax) {
        showPlotError('Invalid axis range: min must be less than max.');
        return;
    }
    showPlotError('');
    plotView = { xMin, xMax, yMin, yMax };
    drawGraph();
}

function niceStep(span) {
    const rough = span / 6;
    const pow = Math.pow(10, Math.floor(Math.log10(rough)));
    const norm = rough / pow;
    if (norm < 1.5) return 1 * pow;
    if (norm < 3.5) return 2 * pow;
    if (norm < 7.5) return 5 * pow;
    return 10 * pow;
}

function drawGraph() {
    const canvas = document.getElementById('hologram');
    if (!canvas) return;
    const width = canvas.clientWidth || 360;
    const height = canvas.clientHeight || 220;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, width, height);

    const { xMin, xMax, yMin, yMax } = plotView;
    const spanX = xMax - xMin;
    const spanY = yMax - yMin;
    const toPxX = (x) => ((x - xMin) / spanX) * width;
    const toPxY = (y) => height - ((y - yMin) / spanY) * height;
    const isLight = document.body.classList.contains('light-mode');

    const stepX = niceStep(spanX);
    const stepY = niceStep(spanY);
    ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(41, 197, 246, 0.1)';
    ctx.lineWidth = 1;
    ctx.font = '10px monospace';
    ctx.fillStyle = isLight ? 'rgba(30, 41, 59, 0.65)' : 'rgba(156, 163, 175, 0.75)';

    const startX = Math.ceil(xMin / stepX) * stepX;
    for (let gx = startX; gx <= xMax; gx += stepX) {
        const px = toPxX(gx);
        ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, height); ctx.stroke();
        if (Math.abs(gx) > stepX * 0.01) {
            const axisY = Math.min(Math.max(toPxY(0) + 11, 12), height - 4);
            ctx.fillText(Number(gx.toPrecision(4)).toString(), px + 2, axisY);
        }
    }

    const startY = Math.ceil(yMin / stepY) * stepY;
    for (let gy = startY; gy <= yMax; gy += stepY) {
        const py = toPxY(gy);
        ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(width, py); ctx.stroke();
        if (Math.abs(gy) > stepY * 0.01) {
            const axisX = Math.min(Math.max(toPxX(0) + 4, 4), width - 28);
            ctx.fillText(Number(gy.toPrecision(4)).toString(), axisX, py - 2);
        }
    }

    ctx.strokeStyle = isLight ? 'rgba(9, 132, 227, 0.45)' : 'rgba(41, 197, 246, 0.35)';
    ctx.lineWidth = 1.5;
    if (xMin <= 0 && xMax >= 0) {
        const ax = toPxX(0);
        ctx.beginPath(); ctx.moveTo(ax, 0); ctx.lineTo(ax, height); ctx.stroke();
    }
    if (yMin <= 0 && yMax >= 0) {
        const ay = toPxY(0);
        ctx.beginPath(); ctx.moveTo(0, ay); ctx.lineTo(width, ay); ctx.stroke();
    }

    const curvesToDraw = plotFunctions.length > 0 ? plotFunctions : renderedPlotCurves;
    for (const fn of curvesToDraw) {
        ctx.save();
        ctx.strokeStyle = fn.color;
        ctx.lineWidth = 2;
        ctx.shadowBlur = isLight ? 0 : 8;
        ctx.shadowColor = fn.color;
        ctx.beginPath();

        let penDown = false;
        let prevPy = null;
        for (let px = 0; px <= width; px++) {
            const x = xMin + (px / width) * spanX;
            let y;
            try {
                y = fn.evalAt(x);
            } catch (e) {
                penDown = false;
                prevPy = null;
                continue;
            }
            if (typeof y !== 'number' || !Number.isFinite(y)) {
                penDown = false;
                prevPy = null;
                continue;
            }
            const py = toPxY(y);
            if (penDown && prevPy !== null && Math.abs(py - prevPy) > height * 0.85 && (py < 0 || py > height || prevPy < 0 || prevPy > height)) {
                penDown = false;
            }
            if (!penDown) {
                ctx.moveTo(px, py);
                penDown = true;
            } else {
                ctx.lineTo(px, py);
            }
            prevPy = py;
        }
        ctx.stroke();
        ctx.restore();
    }
}

let cachedRevealEls = null;
let glowRafPending = false;
let lastGlowX = -1000;
let lastGlowY = -1000;

function refreshRevealCache() {
    cachedRevealEls = document.querySelectorAll('.winui-reveal');
}

function flushGlowPosition() {
    glowRafPending = false;
    if (!cachedRevealEls) refreshRevealCache();
    cachedRevealEls.forEach(el => {
        const rect = el.getBoundingClientRect();
        el.style.setProperty('--x', `${lastGlowX - rect.left}px`);
        el.style.setProperty('--y', `${lastGlowY - rect.top}px`);
    });
}

function updateGlowPosition(e) {
    lastGlowX = e.touches ? e.touches[0].clientX : e.clientX;
    lastGlowY = e.touches ? e.touches[0].clientY : e.clientY;
    if (!glowRafPending) {
        glowRafPending = true;
        requestAnimationFrame(flushGlowPosition);
    }
}
document.addEventListener('mousemove', updateGlowPosition);
document.addEventListener('touchstart', updateGlowPosition, { passive: true });
document.addEventListener('touchmove', updateGlowPosition, { passive: true });

document.addEventListener('DOMContentLoaded', () => {
    const guideContent = document.getElementById('guide-content');
    if (guideContent) {
        guideContent.addEventListener('scroll', () => {
            const topBtn = document.getElementById('guide-back-top');
            if (topBtn) topBtn.hidden = guideContent.scrollTop < 180;
            const sections = Array.from(guideContent.querySelectorAll('.guide-section:not([hidden])'));
            let currentId = sections[0] ? sections[0].id : null;
            for (const sec of sections) {
                if (sec.offsetTop - guideContent.scrollTop <= 40) {
                    currentId = sec.id;
                }
            }
            if (currentId) {
                document.querySelectorAll('#guide-nav-list .guide-nav-item').forEach((btn) => {
                    btn.classList.toggle('is-active', btn.dataset.target === currentId);
                });
            }
        }, { passive: true });
    }
});

function toggleGuideMobileNav(forceState) {
    const sidebar = document.getElementById('guide-sidebar');
    const btn = document.getElementById('guide-mobile-toc-btn');
    if (!sidebar || !btn) return;
    const nextOpen = typeof forceState === 'boolean' ? forceState : !sidebar.classList.contains('is-open');
    sidebar.classList.toggle('is-open', nextOpen);
    btn.setAttribute('aria-expanded', String(nextOpen));
}

function guideSelectSection(targetId) {
    const content = document.getElementById('guide-content');
    const target = document.getElementById(targetId);
    if (content && target) {
        target.hidden = false;
        content.scrollTo({ top: Math.max(0, target.offsetTop - 12), behavior: 'smooth' });
    }
    document.querySelectorAll('#guide-nav-list .guide-nav-item').forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.target === targetId);
    });
    toggleGuideMobileNav(false);
}

function guideFilterSections(query) {
    const q = String(query || '').trim().toLowerCase();
    const sections = Array.from(document.querySelectorAll('#guide-content .guide-section'));
    const navItems = Array.from(document.querySelectorAll('#guide-nav-list .guide-nav-item'));
    let visibleCount = 0;

    sections.forEach((sec) => {
        const match = !q || sec.innerText.toLowerCase().includes(q);
        sec.hidden = !match;
        if (match) visibleCount++;
        const navBtn = navItems.find(b => b.dataset.target === sec.id);
        if (navBtn) navBtn.hidden = !match;
    });

    const emptyEl = document.getElementById('guide-empty-state');
    if (emptyEl) emptyEl.hidden = visibleCount > 0;
}

function guideScrollTop() {
    const content = document.getElementById('guide-content');
    if (content) content.scrollTo({ top: 0, behavior: 'smooth' });
}

if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').then(() => console.log("Core Cached."));
}

function cloneMatrixArray(mat) {
    return Array.isArray(mat) ? mat.map(row => Array.isArray(row) ? [...row] : []) : [];
}

function closeHistorySidebar() {
    const sidebar = document.getElementById('sidebar');
    if (sidebar) sidebar.classList.remove('open');
    document.body.classList.remove('sidebar-open');
}

function openMatrixWorkspaceWithoutReset() {
    if (isGraphing) closePlotOverlay(true);
    lockNormalScreenForWorkspace();
    isMatrixOverlayActive = true;
    document.documentElement.classList.add('matrix-active');
    document.body.classList.add('matrix-mode');
    const panel = document.getElementById('matrixOverlayPanel');
    if (panel) panel.style.display = '';
    const matBtn = document.querySelector('[onclick="toggleMatrixOverlay()"]');
    if (matBtn) matBtn.classList.add('active-tool');
}

function parseMatrixResultFallback(resStr) {
    try {
        if (typeof resStr !== 'string' || !resStr.trim().startsWith('[[')) return null;
        const parsed = JSON.parse(resStr.replace(/(-?\d+)\/(\d+)/g, (_, n, d) => String(Number(n) / Number(d))));
        if (Array.isArray(parsed) && parsed.length > 0 && Array.isArray(parsed[0])) {
            return parsed.map(row => row.map(v => Number(v) || 0));
        }
    } catch (e) { }
    return null;
}

function selectHistory(expressionText, histIndex = null) {
    let hist = [];
    try { hist = JSON.parse(localStorage.getItem('calcHistory') || '[]'); } catch (e) { }
    let entry = (histIndex !== null && Number.isFinite(histIndex) && hist[histIndex]) ? hist[histIndex] : null;
    if (!entry && expressionText) {
        for (let i = hist.length - 1; i >= 0; i--) {
            if (hist[i] && hist[i].expr === expressionText) { entry = hist[i]; break; }
        }
    }
    const exprStr = String((entry && entry.expr !== undefined) ? entry.expr : (expressionText || '')).trim();
    const resStr = (entry && entry.res !== undefined && entry.res !== null) ? String(entry.res) : '0';

    const isMatrixEntry = Boolean(
        (entry && entry.meta && entry.meta.type === 'matrix') ||
        /^MatA×MatB$|^(?:det|inv)\(Mat(?:A|B|Ans)\)$/i.test(exprStr)
    );
    const isPlotEntry = Boolean(
        (entry && entry.meta && entry.meta.type === 'plot') ||
        /^(?:y|f\s*\(\s*x\s*\))\s*=/i.test(exprStr)
    );

    closeHistorySidebar();

    if (isMatrixEntry) {
        const meta = entry && entry.meta ? entry.meta : null;
        if (meta) {
            if (Array.isArray(meta.A) && meta.A.length && Array.isArray(meta.A[0])) {
                matrices.A = cloneMatrixArray(meta.A);
            }
            if (Array.isArray(meta.B) && meta.B.length && Array.isArray(meta.B[0])) {
                matrices.B = cloneMatrixArray(meta.B);
            }
            if (Array.isArray(meta.Ans) && meta.Ans.length && Array.isArray(meta.Ans[0])) {
                matrices.Ans = cloneMatrixArray(meta.Ans);
            } else {
                const fallbackAns = parseMatrixResultFallback(meta.resultText !== undefined ? meta.resultText : resStr);
                if (fallbackAns) matrices.Ans = fallbackAns;
            }
        } else {
            const fallbackAns = parseMatrixResultFallback(resStr);
            if (fallbackAns) matrices.Ans = fallbackAns;
        }

        const opType = meta ? meta.op : (/^MatA×MatB$/i.test(exprStr) ? 'multiply' : (/^inv\(/i.test(exprStr) ? 'inv' : 'det'));
        const selectEl = document.getElementById('matrix-select');
        if (selectEl) {
            selectEl.value = (opType === 'multiply' || opType === 'inv') ? 'Ans' : ((meta && meta.target) || 'A');
        }

        if (!isMatrixOverlayActive) {
            openMatrixWorkspaceWithoutReset();
        }
        handleMatrixSelectChange();

        const resultText = (meta && meta.resultText !== undefined) ? String(meta.resultText) : resStr;
        if (screenInput) screenInput.value = exprStr;
        expression = exprStr;
        resDisp.innerText = resultText;
        const matBar = document.getElementById('matrix-result-bar');
        if (matBar) matBar.innerText = resultText;
        return;
    }

    if (isPlotEntry) {
        if (!isGraphing && typeof openPlotOverlay === 'function') {
            openPlotOverlay();
        }
        const meta = entry && entry.meta ? entry.meta : null;
        const eqs = (meta && Array.isArray(meta.equations) && meta.equations.length)
            ? meta.equations
            : [{ raw: exprStr, label: exprStr, color: PLOT_COLORS[0] }];
        plotFunctions = [];
        eqs.forEach((item, idx) => {
            try {
                const compiled = compilePlotFunction(item.raw || item.label);
                plotFunctions.push({
                    label: item.label || `y=${item.raw}`,
                    raw: item.raw || item.label,
                    evalAt: compiled.evalAt,
                    color: item.color || PLOT_COLORS[idx % PLOT_COLORS.length]
                });
            } catch (e) { }
        });
        if (meta && meta.view) {
            plotView = { ...meta.view };
        }
        renderedPlotCurves = [...plotFunctions];
        renderPlotFnList();
        syncPlotRangeInputs();
        drawGraph();
        const plotInput = document.getElementById('plot-expr-input');
        const displayEq = eqs.map(e => e.label || e.raw).join(', ');
        if (plotInput) {
            plotInput.value = eqs[eqs.length - 1].raw || '';
            const len = plotInput.value.length;
            try { plotInput.setSelectionRange(len, len); } catch (e) { }
        }
        if (screenInput) screenInput.value = displayEq;
        expression = displayEq;
        resDisp.innerText = resStr;
        requestAnimationFrame(() => drawGraph());
        return;
    }

    if (isMatrixOverlayActive && typeof toggleMatrixOverlay === 'function') {
        toggleMatrixOverlay();
    }
    if (isGraphing && typeof closePlotOverlay === 'function') {
        closePlotOverlay();
    }

    screenInput.value = exprStr;
    expression = exprStr;
    focusScreenIfDesktop();
    try { screenInput.setSelectionRange(exprStr.length, exprStr.length); } catch (e) { }
    resDisp.innerText = resStr;
    if (resStr && resStr !== '0' && !resStr.includes('ERROR')) {
        previousAnswer = resStr;
    }
    justCalculated = false;
    updateVirtualCaret(screenInput, exprStr.length);
}

// --- LIVE UNIT CONVERTER LOGIC ---
let activeConverter = null;
let convIsReversed = false;

const convData = {
    length: { u1: 'm', u2: 'ft', factor: 3.28084 },
    mass: { u1: 'kg', u2: 'lb', factor: 2.20462 },
    temp: { u1: '°C', u2: '°F', isTemp: true },
    energy: { u1: 'J', u2: 'cal', factor: 0.239006 }
};

function toggleConversionMode(type, btnElement) {
    if (isOff) return;
    if (typeof isSolverMode !== 'undefined') isSolverMode = false;

    const indConv = document.getElementById('ind-conv');
    const indMath = document.getElementById('ind-math');

    if (activeConverter === type) {
        convIsReversed = !convIsReversed;
    } else {
        activeConverter = type;
        convIsReversed = false;
    }

    document.querySelectorAll('.tool-btn').forEach(btn => btn.classList.remove('active-tool'));
    btnElement.classList.add('active-tool');

    const data = convData[type];
    if (indMath) indMath.style.display = 'inline-block';
    indConv.style.display = 'inline-block';
    indConv.style.color = 'var(--accent-yellow)';
    indConv.innerText = convIsReversed ? `${data.u2} ➔ ${data.u1}` : `${data.u1} ➔ ${data.u2}`;

    liveConversionUpdate();
    focusScreenIfDesktop();
}

function liveConversionUpdate() {
    if (!activeConverter) return;

    let expr = screenInput.value;
    if (expr === "") {
        resDisp.innerText = "0";
        return;
    }

    try {
        let mathStr = prepareMathString(expr);
        let baseValue = math.evaluate(mathStr, memoryScope);

        const data = convData[activeConverter];
        let result;

        if (data.isTemp) {
            if (!convIsReversed) result = (baseValue * 9 / 5) + 32;
            else result = (baseValue - 32) * 5 / 9;
        } else {
            if (!convIsReversed) result = baseValue * data.factor;
            else result = baseValue / data.factor;
        }

        let finalUnit = convIsReversed ? data.u1 : data.u2;
        resDisp.innerText = `${math.format(result, { precision: 6 })} ${finalUnit}`;
    } catch (e) {
        resDisp.innerText = "_";
    }
}

// --- S ↔ D FRACTION TO DECIMAL TOGGLE LOGIC ---
let isDecimalView = true;
let lastNumericResult = null;

function toggleFractionDecimal() {
    if (isOff) return;

    // Grab the current value showing on the screen output row
    let currentRes = resDisp.innerText.trim();
    if (currentRes === "0" || currentRes === "" || currentRes === "Syntax ERROR" || currentRes === "Math ERROR" || currentRes === "Undefined") return;

    try {
        // If we just calculated a new equation, grab the raw numeric value
        if (justCalculated && previousAnswer !== "0") {
            lastNumericResult = math.evaluate(previousAnswer);
        } else if (!lastNumericResult) {
            // Fallback: strip any trailing text/units to parse cleanly
            lastNumericResult = math.evaluate(currentRes.split(' ')[0]);
        }

        isDecimalView = !isDecimalView;

        if (isDecimalView) {
            // 1. Switch back to standard Decimal view format
            resDisp.innerText = math.format(lastNumericResult, { precision: 12 });
        } else {
            // 2. Convert raw value to a beautiful fractional format string (e.g., 0.5 -> 1/2)
            let fraction = math.fraction(lastNumericResult);

            if (fraction.d === 1) {
                resDisp.innerText = fraction.n;
            } else if (isShift && fraction.n > fraction.d) {
                const whole = Math.floor(fraction.n / fraction.d);
                const rem = fraction.n % fraction.d;
                resDisp.innerText = `${fraction.s < 0 ? '-' : ''}${whole} ${rem}/${fraction.d}`;
            } else {
                resDisp.innerText = `${fraction.s < 0 ? '-' : ''}${fraction.n}/${fraction.d}`;
            }
        }
    } catch (e) {
        // If conversion fails gracefully preserve original screen printing
        isDecimalView = true;
    }
    resetModifiers();
}

// --- HEADS-UP DISPLAY MATRIX WORKSPACE LOGIC ---
// --- HEADS-UP DISPLAY MATRIX LOGIC WITH KEYPAD ROUTING ---
let isMatrixOverlayActive = false;
// --- GLOBAL MATRIX STORAGE ---
let matrices = {
    A: [[0, 0, 0], [0, 0, 0], [0, 0, 0]],
    B: [[0, 0, 0], [0, 0, 0], [0, 0, 0]],
    Ans: [[0, 0, 0], [0, 0, 0], [0, 0, 0]]
};
let focusedMatrixInput = null; // Tracks which cell a student clicks
let activeMatrixDimInput = null; // Tracks #mat-rows or #mat-cols when tapped

function setActiveMatrixDimInput(dimEl) {
    if (!dimEl) return;
    document.querySelectorAll('.matrix-overlay-dims input.matrix-dim-active')
        .forEach((el) => el.classList.remove('matrix-dim-active'));
    dimEl.classList.add('matrix-dim-active');
    activeMatrixDimInput = dimEl;
}

function clearActiveMatrixDimInput() {
    activeMatrixDimInput = null;
    document.querySelectorAll('.matrix-overlay-dims input.matrix-dim-active')
        .forEach((el) => el.classList.remove('matrix-dim-active'));
}

function toggleMatrixOverlay() {
    if (isOff) return;
    const panel = document.getElementById('matrixOverlayPanel');
    const nextState = !isMatrixOverlayActive;

    if (nextState) {
        if (isGraphing) closePlotOverlay(true);
        lockNormalScreenForWorkspace();
        isMatrixOverlayActive = true;
        document.documentElement.classList.add('matrix-active');
        document.body.classList.add('matrix-mode');
        if (panel) panel.style.display = '';
        const matBtn = document.querySelector('[onclick="toggleMatrixOverlay()"]');
        if (matBtn) matBtn.classList.add('active-tool');

        renderMatrixConfig();

        // AUTOMATICALLY SELECT FIRST CELL ON WORKSPACE OPEN (focus on desktop only)
        setTimeout(() => {
            const firstInput = document.getElementById('matrix-grid-container').querySelector('input');
            if (firstInput) {
                const target = document.getElementById('matrix-select').value;
                focusedMatrixInput = { element: firstInput, row: 0, col: 0, matrix: target };
                if (!window.matchMedia('(pointer: coarse)').matches) {
                    firstInput.focus();
                    const len = firstInput.value.length;
                    try { firstInput.setSelectionRange(len, len); } catch (e) { }
                }
            }
        }, 50);
    } else {
        if (typeof disableNativeKeyboardMode === 'function') disableNativeKeyboardMode();
        hideVirtualCaret();
        isMatrixOverlayActive = false;
        document.documentElement.classList.remove('matrix-active');
        document.body.classList.remove('matrix-mode');
        if (panel) panel.style.display = '';
        focusedMatrixInput = null;
        clearActiveMatrixDimInput();
        toggleMatrixSelectMenu(false);
        document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active-tool'));
        restoreNormalScreenIfNormalMode();
        if (window.scrollY > 0) window.scrollTo(0, 0);
    }
}

function setActiveMatrixCell(inputEl, row, col, matrix) {
    if (!inputEl) return;
    clearActiveMatrixDimInput();
    document.querySelectorAll('#matrix-grid-container input.matrix-cell-active')
        .forEach((el) => el.classList.remove('matrix-cell-active'));
    inputEl.classList.add('matrix-cell-active');
    focusedMatrixInput = { element: inputEl, row, col, matrix };
}

function syncMatrixSelectUI() {
    const selectEl = document.getElementById('matrix-select');
    const labelEl = document.getElementById('matrix-select-label');
    if (!selectEl || !labelEl) return;
    const val = selectEl.value;
    const labels = { A: 'Matrix A', B: 'Matrix B', Ans: 'Matrix Ans' };
    labelEl.innerText = labels[val] || `Matrix ${val}`;
    document.querySelectorAll('#matrix-select-menu .matrix-select-option').forEach((opt) => {
        const selected = opt.dataset.value === val;
        opt.classList.toggle('is-selected', selected);
        opt.setAttribute('aria-selected', String(selected));
    });
}

function toggleMatrixSelectMenu(forceState) {
    const menu = document.getElementById('matrix-select-menu');
    const trigger = document.getElementById('matrix-select-trigger');
    if (!menu || !trigger) return;
    const isOpen = !menu.hasAttribute('hidden');
    const nextOpen = typeof forceState === 'boolean' ? forceState : !isOpen;
    if (nextOpen) {
        syncMatrixSelectUI();
        menu.removeAttribute('hidden');
        trigger.setAttribute('aria-expanded', 'true');
    } else {
        menu.setAttribute('hidden', '');
        trigger.setAttribute('aria-expanded', 'false');
    }
}

function selectMatrixOption(val) {
    const selectEl = document.getElementById('matrix-select');
    if (selectEl) selectEl.value = val;
    toggleMatrixSelectMenu(false);
    handleMatrixSelectChange();
}

document.addEventListener('pointerdown', (e) => {
    const wrap = document.getElementById('matrix-select-wrap');
    const menu = document.getElementById('matrix-select-menu');
    if (wrap && menu && !menu.hasAttribute('hidden') && !wrap.contains(e.target)) {
        toggleMatrixSelectMenu(false);
    }
});

function handleMatrixSelectChange() {
    syncMatrixSelectUI();
    const target = document.getElementById('matrix-select').value;
    const rowsEl = document.getElementById('mat-rows');
    const colsEl = document.getElementById('mat-cols');
    if (matrices[target] && matrices[target].length > 0 && Array.isArray(matrices[target][0])) {
        if (rowsEl) rowsEl.value = matrices[target].length;
        if (colsEl) colsEl.value = matrices[target][0].length;
    }
    renderMatrixConfig();
}

function handleMatrixDimsChange(commit) {
    const rowsEl = document.getElementById('mat-rows');
    const colsEl = document.getElementById('mat-cols');
    const rawR = parseInt(rowsEl ? rowsEl.value : '', 10);
    const rawC = parseInt(colsEl ? colsEl.value : '', 10);
    if (!commit && (Number.isNaN(rawR) || Number.isNaN(rawC))) return;
    if (!commit && (rawR < 1 || rawR > 8 || rawC < 1 || rawC > 8)) return;
    const rows = Math.max(1, Math.min(8, Number.isNaN(rawR) ? 3 : rawR));
    const cols = Math.max(1, Math.min(8, Number.isNaN(rawC) ? 3 : rawC));
    if (commit) {
        if (rowsEl) rowsEl.value = rows;
        if (colsEl) colsEl.value = cols;
    }
    renderMatrixConfig();
}

function renderMatrixConfig() {
    syncMatrixSelectUI();
    const target = document.getElementById('matrix-select').value;
    const rows = Math.max(1, Math.min(8, parseInt(document.getElementById('mat-rows').value, 10) || 3));
    const cols = Math.max(1, Math.min(8, parseInt(document.getElementById('mat-cols').value, 10) || 3));
    const container = document.getElementById('matrix-grid-container');

    const prevRow = focusedMatrixInput ? Math.min(focusedMatrixInput.row, rows - 1) : 0;
    const prevCol = focusedMatrixInput ? Math.min(focusedMatrixInput.col, cols - 1) : 0;

    container.classList.remove('mat-grid-medium', 'mat-grid-dense');
    if (cols >= 7 || rows >= 7) container.classList.add('mat-grid-dense');
    else if (cols >= 5 || rows >= 5) container.classList.add('mat-grid-medium');

    container.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
    container.innerHTML = '';

    if (!matrices[target] || matrices[target].length !== rows || matrices[target][0].length !== cols) {
        matrices[target] = Array(rows).fill(0).map((_, r) =>
            Array(cols).fill(0).map((__, c) => (matrices[target] && matrices[target][r] && matrices[target][r][c] !== undefined) ? matrices[target][r][c] : 0)
        );
    }

    let cellToActivate = null;
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            let val = matrices[target][r][c];
            let inputEl = document.createElement('input');
            inputEl.type = 'text';
            inputEl.value = val; // Displays beautifully as "1/3", "8", etc.
            attachKbdInputGuards(inputEl);

            const activate = () => setActiveMatrixCell(inputEl, r, c, target);
            inputEl.addEventListener('touchstart', activate, { passive: true });
            inputEl.addEventListener('mousedown', activate);
            inputEl.addEventListener('focus', activate);

            inputEl.oninput = (e) => {
                try {
                    // Automatically handles evaluation of typed/inserted fraction bounds safely
                    matrices[target][r][c] = math.evaluate(e.target.value) || 0;
                } catch (err) {
                    matrices[target][r][c] = 0;
                }
            };
            container.appendChild(inputEl);
            if (r === prevRow && c === prevCol) cellToActivate = inputEl;
        }
    }

    if (cellToActivate) {
        const preservedDim = activeMatrixDimInput;
        setActiveMatrixCell(cellToActivate, prevRow, prevCol, target);
        if (preservedDim) setActiveMatrixDimInput(preservedDim);
    }
}


// Matrix input/ac routing is handled directly inside input(), del(), and ac() above.

// --- SMART MULTI-REPRESENTATION FRACTION FORMATTER ---
// --- HIGH-PRECISION SMART CALCULATOR REPRESENTATION FORMATTER ---
function formatMatrixCell(val) {
    if (typeof val !== 'number') return val;

    // 1. SMART INT INTERCEPTOR: Agar value integer ke bohot kareeb hai, toh direct pure number banao
    // (e.g., 1.9992 -> 2, 3.987 -> 4 if within precision tolerance bounds)
    let nearestInt = Math.round(val);
    if (Math.abs(val - nearestInt) < 1e-2) {
        return nearestInt;
    }

    // 2. Clear micro-noise decimals safely
    let rounded = Math.round(val * 1e6) / 1e6;
    if (Math.abs(rounded) < 1e-5) return 0;

    try {
        // 3. Try fractional conversion for recurring sequences (e.g., 0.333333 -> 1/3)
        let frac = math.fraction(rounded);
        if (frac.d <= 50) {
            return `${frac.s < 0 ? '-' : ''}${frac.n}/${frac.d}`;
        }
    } catch (e) { }

    // 4. Return standard short float if it's a genuine random decimal (e.g., -0.1621)
    return parseFloat(rounded.toFixed(4));
}

function executeMatrixOp(op) {
    if (typeof isOff !== 'undefined' && isOff) return;
    const matBar = document.getElementById('matrix-result-bar');
    try {
        const target = document.getElementById('matrix-select').value;
        const inputA = cloneMatrixArray(matrices.A);
        const inputB = cloneMatrixArray(matrices.B);
        let res;

        const checkSquare = (mat) => {
            if (!mat || !mat.length || !Array.isArray(mat[0]) || mat.length !== mat[0].length) {
                throw new Error('Dimension ERROR (Square required)');
            }
        };
        const checkMultiply = (a, b) => {
            if (!a || !b || !a.length || !b.length || !Array.isArray(a[0]) || a[0].length !== b.length) {
                throw new Error('Dimension ERROR (A cols ≠ B rows)');
            }
        };

        // Smart '=' Routing Logic
        if (op === 'smart_equals') {
            if (!isMatrixEmpty(matrices.B)) {
                checkMultiply(matrices.A, matrices.B);
                res = math.multiply(matrices.A, matrices.B);
                op = 'multiply';
            } else {
                checkSquare(matrices.A);
                res = math.det(matrices.A);
                op = 'det';
            }
        } else if (op === 'multiply') {
            checkMultiply(matrices.A, matrices.B);
            res = math.multiply(matrices.A, matrices.B);
        } else if (op === 'det') {
            checkSquare(matrices[target]);
            res = math.det(matrices[target]);
        } else if (op === 'inv') {
            checkSquare(matrices[target]);
            const detVal = math.det(matrices[target]);
            if (Math.abs(detVal) < 1e-12) {
                throw new Error('Math ERROR (Singular matrix)');
            }
            res = math.inv(matrices[target]);
        }

        // Handle Matrix Array Results
        if (Array.isArray(res) || (res && res.data && Array.isArray(res.data))) {
            let dataArray = res.data || res;

            // Map values to your updated smart tracking dynamic formatter rows
            let cleanedDataArray = dataArray.map(row =>
                row.map(val => formatMatrixCell(val))
            );

            let formattedRows = cleanedDataArray.map(row =>
                "[" + row.join(",") + "]"
            );
            resDisp.innerText = "[" + formattedRows.join(",") + "]";

            // Sync values back to backend matrices collections
            matrices.Ans = cleanedDataArray.map(row =>
                row.map(val => typeof val === 'string' ? math.evaluate(val) : val)
            );

            const selectEl = document.getElementById('matrix-select');
            selectEl.value = "Ans";
            const rowsEl = document.getElementById('mat-rows');
            const colsEl = document.getElementById('mat-cols');
            if (rowsEl && matrices.Ans.length) rowsEl.value = matrices.Ans.length;
            if (colsEl && matrices.Ans[0]) colsEl.value = matrices.Ans[0].length;
            renderMatrixConfig(); // Re-render the UI grid view inputs cleanly

        } else {
            // Handle Single Number Results (Like Determinants)
            let cleanNum = formatMatrixCell(res);
            resDisp.innerText = cleanNum;
        }

        let historyExpr = op === 'multiply' ? 'MatA×MatB' : `${op}(Mat${target})`;
        saveHistory(historyExpr, resDisp.innerText, {
            type: 'matrix',
            op,
            target,
            A: inputA,
            B: inputB,
            Ans: (op === 'multiply' || op === 'inv') ? cloneMatrixArray(matrices.Ans) : null,
            resultText: String(resDisp.innerText)
        });
        if (matBar) matBar.innerText = resDisp.innerText;

    } catch (err) {
        const msg = (err && err.message && err.message.includes('ERROR')) ? err.message : 'Dimension ERROR';
        resDisp.innerText = msg;
        if (matBar) matBar.innerText = msg;
    }
}


function insertMatrixToScreen() {
    const target = document.getElementById('matrix-select').value;
    const matJson = JSON.stringify(matrices[target]);
    toggleMatrixOverlay();
    input(matJson);
}



// --- THE ULTIMATE DEFINITIVE KEYBOARD INTEGRATION ENGINE ---

// --- D-PAD BUTTON ARROW CLICK FUNCTIONS ---
function moveLeft() {
    if (typeof isOff !== 'undefined' && isOff) return;
    const mode = getActiveInputMode();
    const target = mode === 'MATRIX'
        ? (focusedMatrixInput && focusedMatrixInput.element)
        : (mode === 'PLOT' ? document.getElementById('plot-expr-input') : document.getElementById('screen-input'));
    if (!target || target.disabled) return;
    if (mode === 'NORMAL') focusScreenIfDesktop();
    let pos = target.selectionStart ?? target.value.length;
    if (pos > 0) {
        try { target.setSelectionRange(pos - 1, pos - 1); } catch (e) { }
        updateVirtualCaret(target, pos - 1);
    }
}

function moveRight() {
    if (typeof isOff !== 'undefined' && isOff) return;
    const mode = getActiveInputMode();
    const target = mode === 'MATRIX'
        ? (focusedMatrixInput && focusedMatrixInput.element)
        : (mode === 'PLOT' ? document.getElementById('plot-expr-input') : document.getElementById('screen-input'));
    if (!target || target.disabled) return;
    if (mode === 'NORMAL') focusScreenIfDesktop();
    let pos = target.selectionStart ?? target.value.length;
    if (pos < target.value.length) {
        try { target.setSelectionRange(pos + 1, pos + 1); } catch (e) { }
        updateVirtualCaret(target, pos + 1);
    }
}

// D-Pad moveUp/moveDown defined below with window.historyIndex


// --- THE ULTIMATE UNIFIED NAVIGATION, MACRO & SHORTCUT MATRIX ENGINE ---
document.addEventListener('keydown', function (event) {
    if (!event.key) return;

    const key = event.key;
    const activeEl = document.activeElement;

    // SAFEGUARD: Agar background fields active hain aur matrix nahi khula, toh keyboard inputs change mat karo
    if (activeEl && activeEl.id !== 'screen-input' && activeEl.tagName === 'INPUT' && !isMatrixOverlayActive) {
        return;
    }

    // MULTI-ALT BALANCER: Explicitly tracking strict state triggers for Alt layouts
    const isAltPressed = event.altKey || key === 'Alt' || key === 'AltGraph';

    // PHYSICAL ARROW KEY CONTROLS FOR D-PAD INTEGRATION
    if (key === 'ArrowLeft') { event.preventDefault(); moveLeft(); return; }
    if (key === 'ArrowRight') { event.preventDefault(); moveRight(); return; }
    if (key === 'ArrowUp') { event.preventDefault(); moveUp(); return; }
    if (key === 'ArrowDown') { event.preventDefault(); moveDown(); return; }

    // 1. NATIVE HARDWARE MODIFIERS
    if (event.shiftKey && (key === 'S' || key === 's')) {
        event.preventDefault();
        if (typeof toggleShift === 'function') toggleShift();
        return;
    }
    if (isAltPressed && (key === 'A' || key === 'a')) {
        event.preventDefault();
        if (typeof toggleAlpha === 'function') toggleAlpha();
        return;
    }
    if (event.ctrlKey && (key === 'M' || key === 'm')) {
        event.preventDefault();
        if (typeof toggleMatrixOverlay === 'function') toggleMatrixOverlay();
        return;
    }

    // 2. UTILITY CALCULATOR OPERATIONAL KEYS (ESCAPE FIXED FOR MATRIX)
    if (key === 'Escape') {
        event.preventDefault();
        if (isMatrixOverlayActive) {
            const matMenu = document.getElementById('matrix-select-menu');
            if (matMenu && !matMenu.hasAttribute('hidden')) {
                toggleMatrixSelectMenu(false);
                return;
            }
            if (typeof matrices !== 'undefined') {
                matrices.A = matrices.A.map(row => row.map(() => 0));
                matrices.B = matrices.B.map(row => row.map(() => 0));
                matrices.Ans = matrices.Ans.map(row => row.map(() => 0));
                if (typeof renderMatrixConfig === 'function') renderMatrixConfig();
            }
            if (typeof resDisp !== 'undefined') resDisp.innerText = "0";
            if (typeof screenInput !== 'undefined') screenInput.value = "";
            if (typeof expression !== 'undefined') expression = "";
            focusedMatrixInput = null;
            if (typeof resetModifiers === 'function') resetModifiers();
        } else {
            if (typeof ac === 'function') ac();
        }
        return;
    }
    if (key === 'Backspace') {
        if (isMatrixOverlayActive) {
            if (activeEl && (activeEl.id === 'mat-rows' || activeEl.id === 'mat-cols')) return;
            if (activeEl && activeEl.tagName === 'INPUT' && activeEl.closest('#matrix-grid-container')) return;
            event.preventDefault();
            if (typeof del === 'function') del();
            return;
        }
        event.preventDefault();
        if (typeof del === 'function') del();
        return;
    }

    // 3. ENTER KEY BLOCK WITH EXCLUSIVE MATRIX COMBINATIONS
    if (key === 'Enter') {
        event.preventDefault();

        if (isMatrixOverlayActive) {
            // PRIORITY A: ALT + ENTER -> CALCULATE INVERSE
            if (isAltPressed) {
                if (typeof executeMatrixOp === 'function') executeMatrixOp('inv');
                if (typeof resetModifiers === 'function') resetModifiers();
                return;
            }

            // PRIORITY B: SHIFT + ENTER -> CALCULATE DETERMINANT
            if (event.shiftKey) {
                if (typeof executeMatrixOp === 'function') executeMatrixOp('det');
                if (typeof resetModifiers === 'function') resetModifiers();
                return;
            }

            // PRIORITY C: NORMAL ENTER -> MATRIX CELL JUMP SEQUENTIAL FLOW
            const selectEl = document.getElementById('matrix-select');
            const container = document.getElementById('matrix-grid-container');
            const inputs = Array.from(container.querySelectorAll('input'));

            if (activeEl && activeEl.tagName === 'INPUT' && inputs.includes(activeEl)) {
                let currentIndex = inputs.indexOf(activeEl);

                if (currentIndex < inputs.length - 1) {
                    const nextEl = inputs[currentIndex + 1];
                    nextEl.focus();
                    const len = nextEl.value.length;
                    try { nextEl.setSelectionRange(len, len); } catch (e) { }
                } else {
                    if (selectEl.value === 'A') {
                        selectEl.value = 'B';
                        renderMatrixConfig();
                        setTimeout(() => {
                            const newInputs = container.querySelectorAll('input');
                            if (newInputs[0]) {
                                newInputs[0].focus();
                                const len = newInputs[0].value.length;
                                try { newInputs[0].setSelectionRange(len, len); } catch (e) { }
                            }
                        }, 10);
                    } else {
                        if (typeof calculate === 'function') calculate();
                    }
                }
                return;
            } else {
                if (typeof calculate === 'function') calculate();
                return;
            }
        }

        // Standard Main Display Calculations Execution
        if (screenInput.value === "") return;
        if (screenInput.value.toLowerCase().includes('m1')) screenInput.value = screenInput.value.replace(/m1/gi, `(${macros[1] || 0})`);
        if (screenInput.value.toLowerCase().includes('m2')) screenInput.value = screenInput.value.replace(/m2/gi, `(${macros[2] || 0})`);
        if (screenInput.value.toLowerCase().includes('m3')) screenInput.value = screenInput.value.replace(/m3/gi, `(${macros[3] || 0})`);

        if (typeof calculate === 'function') calculate();
        return;
    }

    // 4. HARDWARE MACRO SAVING TRIGGERS
    if (typeof isShift !== 'undefined' && isShift && ['1', '2', '3'].includes(key) && !isMatrixOverlayActive) {
        event.preventDefault();
        let num = parseInt(key);
        let currentExpr = screenInput.value.trim();
        if (currentExpr !== "") {
            macros[num] = currentExpr;
            try { localStorage.setItem('ultronMacros', JSON.stringify(macros)); } catch (e) { }
            resDisp.innerText = `SAVED M${num}`;
            screenInput.value = "";
            if (typeof expression !== 'undefined') expression = "";
        }
        if (typeof resetModifiers === 'function') resetModifiers();
        return;
    }

    // 5. MATRIX LAYOUT AUTOMATIC FOCUS INPUT ENTRY REDIRECTION
    if (isMatrixOverlayActive) {
        if (activeEl && (activeEl.id === 'mat-rows' || activeEl.id === 'mat-cols' || activeEl.id === 'matrix-select')) {
            return;
        }
        const container = document.getElementById('matrix-grid-container');
        const inputs = Array.from(container.querySelectorAll('input'));
        const validMatrixChars = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '-'];

        if (activeEl && inputs.includes(activeEl)) {
            if (validMatrixChars.includes(key)) {
                if (activeEl.value === '0' && key !== '.' && activeEl.selectionStart === activeEl.selectionEnd) {
                    event.preventDefault();
                    input(key);
                }
                return;
            }
            if (key === 'Tab') return;
            event.preventDefault();
            return;
        }

        if (validMatrixChars.includes(key)) {
            event.preventDefault();
            if (!focusedMatrixInput || !focusedMatrixInput.element || !focusedMatrixInput.element.isConnected) {
                if (inputs[0]) setActiveMatrixCell(inputs[0], 0, 0, document.getElementById('matrix-select').value);
            }
            input(key);
            return;
        }

        if (key === 'Tab') return;
        event.preventDefault();
        return;
    }

    // 6. DIRECT SCIENTIFIC KEYPAD ROUTINGS
    if (key === '=' && !isMatrixOverlayActive) {
        event.preventDefault();
        if (typeof isShift !== 'undefined' && isShift) {
            input(null, '%');
        } else if (typeof calculate === 'function') {
            calculate();
        }
        return;
    }
    if (key === '%' && !isMatrixOverlayActive) {
        event.preventDefault();
        input('%');
        return;
    }
    if (key.toLowerCase() === 's') { event.preventDefault(); input('sin('); return; }
    if (key.toLowerCase() === 'c') { event.preventDefault(); input('cos('); return; }
    if (key.toLowerCase() === 't') { event.preventDefault(); input('tan('); return; }
    if (key.toLowerCase() === 'p') { event.preventDefault(); input('Pol('); return; }

    // Fallback alphanumeric characters redirector
    if (document.activeElement !== screenInput) {
        if (/^[a-zA-Z0-9#+\-*/()._]$/.test(key)) {
            event.preventDefault();
            screenInput.focus();
            input(key);
        }
    }
});

// --- FIXED D-PAD NAVIGATION LOGIC ---
function moveUp() {
    if (typeof isOff !== 'undefined' && isOff) return;
    if (getActiveInputMode() !== 'NORMAL') return;
    let hist = JSON.parse(localStorage.getItem('calcHistory') || '[]');
    if (hist.length === 0) return;
    const screenInput = document.getElementById('screen-input');
    if (!screenInput || screenInput.disabled) return;

    // Direct window global manipulation to prevent let block caps
    if (window.historyIndex === -1) {
        window.historyIndex = hist.length - 1;
    } else if (window.historyIndex > 0) {
        window.historyIndex--;
    }

    screenInput.value = hist[window.historyIndex].expr;
    if (typeof expression !== 'undefined') expression = screenInput.value;
    const len = screenInput.value.length;
    try { screenInput.setSelectionRange(len, len); } catch (e) { }
    triggerLiveModes();
    updateVirtualCaret(screenInput, len);
}

function moveDown() {
    if (typeof isOff !== 'undefined' && isOff) return;
    if (getActiveInputMode() !== 'NORMAL') return;
    let hist = JSON.parse(localStorage.getItem('calcHistory') || '[]');
    if (hist.length === 0 || window.historyIndex === -1) return;
    const screenInput = document.getElementById('screen-input');
    if (!screenInput || screenInput.disabled) return;

    if (window.historyIndex < hist.length - 1) {
        window.historyIndex++;
        screenInput.value = hist[window.historyIndex].expr;
    } else {
        window.historyIndex = -1;
        screenInput.value = "";
    }
    if (typeof expression !== 'undefined') expression = screenInput.value;
    const len = screenInput.value.length;
    try { screenInput.setSelectionRange(len, len); } catch (e) { }
    triggerLiveModes();
    updateVirtualCaret(screenInput, len);
}


// --- VERTICAL ONLY DRAG AND DROP ENGINE FOR MATRIX OVERLAY (MOUSE + TOUCH SUPPORT) ---
document.addEventListener('DOMContentLoaded', () => {
    const dragHeader = document.getElementById('matrixDragHeader');
    const matrixPanel = document.getElementById('matrixOverlayPanel');

    if (!dragHeader || !matrixPanel) return;

    let isDragging = false;
    let startY = 0;
    let initialTop = 0;

    // --- A. COMMON INITIALIZATION HANDLER ---
    function startDrag(clientY, target) {
        if (target.tagName === 'SELECT') return;

        isDragging = true;
        startY = clientY;
        initialTop = parseInt(window.getComputedStyle(matrixPanel).top) || 210;

        document.body.style.userSelect = 'none';
        document.body.style.touchAction = 'none'; // Prevents mobile browser pull-to-refresh glitches
        dragHeader.style.background = 'rgba(41, 197, 246, 0.05)';
    }

    // --- B. COMMON MOVE HANDLER ---
    function moveDrag(clientY) {
        if (!isDragging) return;

        let deltaY = clientY - startY;
        let newTop = initialTop + deltaY;

        // Safety viewport constraints boundaries
        if (newTop < 50) newTop = 50;
        if (newTop > window.innerHeight - 150) newTop = window.innerHeight - 150;

        // Strict vertical calculation displacement rule (Left property untouched!)
        matrixPanel.style.top = newTop + 'px';
    }

    // --- C. COMMON STOP HANDLER ---
    function stopDrag() {
        if (isDragging) {
            isDragging = false;
            document.body.style.userSelect = '';
            document.body.style.touchAction = '';
            dragHeader.style.background = '';
        }
    }

    // --- 1. MOUSE CONTROLS ---
    dragHeader.addEventListener('mousedown', (e) => startDrag(e.clientY, e.target));
    document.addEventListener('mousemove', (e) => moveDrag(e.clientY));
    document.addEventListener('mouseup', stopDrag);

    // --- 2. MOBILE TOUCH CONTROLS ---
    dragHeader.addEventListener('touchstart', function (e) {
        // e.touches[0] represents the active finger layout coordinate matrix
        if (e.touches && e.touches.length > 0) {
            startDrag(e.touches[0].clientY, e.target);
        }
    }, { passive: true });

    document.addEventListener('touchmove', function (e) {
        if (!isDragging) return;
        if (e.touches && e.touches.length > 0) {
            // Stop mobile from scrolling behind layers while user is moving the matrix panel
            if (e.cancelable) e.preventDefault();
            moveDrag(e.touches[0].clientY);
        }
    }, { passive: false }); // False is mandatory to allow preventDefault layout blocks

    document.addEventListener('touchend', stopDrag);
});

// --- INLINE PLOT CANVAS PAN/ZOOM & ENTER-TO-PLOT ---
document.addEventListener('DOMContentLoaded', () => {
    const plotInput = document.getElementById('plot-expr-input');
    const canvas = document.getElementById('hologram');

    if (plotInput) {
        plotInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                e.stopPropagation();
                addOrPlotFunction();
            }
        });
    }

    window.addEventListener('resize', () => {
        if (isGraphing) drawGraph();
    });

    if (canvas) {
        let panning = false;
        let panX = 0, panY = 0;
        canvas.addEventListener('mousedown', (e) => { panning = true; panX = e.clientX; panY = e.clientY; });
        document.addEventListener('mousemove', (e) => {
            if (!panning) return;
            const dx = e.clientX - panX;
            const dy = e.clientY - panY;
            panX = e.clientX; panY = e.clientY;
            const w = canvas.width || 360, h = canvas.height || 220;
            const shiftX = -(dx / w) * (plotView.xMax - plotView.xMin);
            const shiftY = (dy / h) * (plotView.yMax - plotView.yMin);
            plotView.xMin += shiftX; plotView.xMax += shiftX;
            plotView.yMin += shiftY; plotView.yMax += shiftY;
            syncPlotRangeInputs();
            drawGraph();
        });
        document.addEventListener('mouseup', () => { panning = false; });

        let pinchDist = 0;
        let pinchMidX = 0, pinchMidY = 0;
        const getTouchPair = (touches) => {
            const dx = touches[1].clientX - touches[0].clientX;
            const dy = touches[1].clientY - touches[0].clientY;
            return {
                dist: Math.hypot(dx, dy),
                midX: (touches[0].clientX + touches[1].clientX) / 2,
                midY: (touches[0].clientY + touches[1].clientY) / 2
            };
        };

        canvas.addEventListener('touchstart', (e) => {
            if (e.cancelable) e.preventDefault();
            if (!e.touches) return;
            if (e.touches.length === 1) {
                panning = true;
                pinchDist = 0;
                panX = e.touches[0].clientX;
                panY = e.touches[0].clientY;
            } else if (e.touches.length >= 2) {
                panning = false;
                const pair = getTouchPair(e.touches);
                pinchDist = pair.dist;
                pinchMidX = pair.midX;
                pinchMidY = pair.midY;
            }
        }, { passive: false });

        canvas.addEventListener('touchmove', (e) => {
            if (e.cancelable) e.preventDefault();
            if (!e.touches) return;
            const rect = canvas.getBoundingClientRect();
            const w = rect.width || canvas.width || 360;
            const h = rect.height || canvas.height || 220;

            if (e.touches.length >= 2) {
                const pair = getTouchPair(e.touches);
                if (pinchDist > 4 && pair.dist > 4) {
                    const factor = pinchDist / pair.dist;
                    const normX = Math.min(Math.max((pair.midX - rect.left) / w, 0), 1);
                    const normY = Math.min(Math.max((pair.midY - rect.top) / h, 0), 1);
                    const midDx = pair.midX - pinchMidX;
                    const midDy = pair.midY - pinchMidY;
                    const shiftX = -(midDx / w) * (plotView.xMax - plotView.xMin);
                    const shiftY = (midDy / h) * (plotView.yMax - plotView.yMin);
                    plotView.xMin += shiftX; plotView.xMax += shiftX;
                    plotView.yMin += shiftY; plotView.yMax += shiftY;
                    zoomPlotAt(factor, normX, normY);
                }
                pinchDist = pair.dist;
                pinchMidX = pair.midX;
                pinchMidY = pair.midY;
                return;
            }

            if (panning && e.touches.length === 1) {
                const dx = e.touches[0].clientX - panX;
                const dy = e.touches[0].clientY - panY;
                panX = e.touches[0].clientX; panY = e.touches[0].clientY;
                const shiftX = -(dx / w) * (plotView.xMax - plotView.xMin);
                const shiftY = (dy / h) * (plotView.yMax - plotView.yMin);
                plotView.xMin += shiftX; plotView.xMax += shiftX;
                plotView.yMin += shiftY; plotView.yMax += shiftY;
                syncPlotRangeInputs();
                drawGraph();
            }
        }, { passive: false });

        canvas.addEventListener('touchend', (e) => {
            if (e.touches && e.touches.length === 1) {
                pinchDist = 0;
                panning = true;
                panX = e.touches[0].clientX;
                panY = e.touches[0].clientY;
            } else {
                panning = false;
                pinchDist = 0;
            }
        });

        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            zoomPlot(e.deltaY > 0 ? 1.2 : 0.82);
        }, { passive: false });
    }
});