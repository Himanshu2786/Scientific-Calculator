import { checkAndSetMacro, expandMacroScope, plotGraph, solveEquation, macroScope } from './modules.js';

// =========================================================================
// 📱 MOBILE OPTIMIZATION CONFIGURATION MODULE
// Future me mobile se related koi bhi tweaks karni ho, aap yahi kar sakte hain.
// =========================================================================
const MOBILE_OPTIMIZATIONS = {
    enableTouchGlowTracking: false, // Mobile par heavy JS touch-move tracking disable (Cures 100% lag)
    enableAdvancedHaptics: true,    // Crisp mechanical vibration pattern
};

// --- INSTANT RESPONSE TOUCH & TAPTIC ENGINE ---
const triggerHaptic = (btn) => {
    if (!navigator.vibrate) return;
    if (btn.classList.contains('btn-pink') || btn.classList.contains('btn-op') || btn.classList.contains('d-pad-btn')) {
        navigator.vibrate([16, 25, 8]); // Heavy satisfying double-click for action keys
    } else {
        navigator.vibrate(10);  // Crisp single pulse for numbers
    }
};

document.querySelectorAll('button').forEach(btn => {
    // pointerdown registers immediately on skin-to-glass contact (0.0s perception)
    btn.addEventListener('pointerdown', (e) => {
        btn.classList.add('active-press');
        triggerHaptic(btn);
        
        const removePress = () => {
            btn.classList.remove('active-press');
            btn.removeEventListener('pointerup', removePress);
            btn.removeEventListener('pointercancel', removePress);
            btn.removeEventListener('pointerleave', removePress);
        };
        
        // Instantly clears the press state the millisecond your finger lifts
        btn.addEventListener('pointerup', removePress);
        btn.addEventListener('pointercancel', removePress);
        btn.addEventListener('pointerleave', removePress);
    }, { passive: true });
});

// --- MAIN CONTROLLER SYSTEM DRIVE ---
math.import({
    sin: (x) => Math.sin(x * Math.PI / 180),
    cos: (x) => Math.cos(x * Math.PI / 180),
    tan: (x) => Math.tan(x * Math.PI / 180),
    asin: (x) => Math.asin(x) * 180 / Math.PI,
    acos: (x) => Math.acos(x) * 180 / Math.PI,
    atan: (x) => Math.atan(x) * 180 / Math.PI,
    toRad: (x) => x * Math.PI / 180,
    
    log: (x) => Math.log10(x), 
    ln: (x) => Math.log(x),    
    
    Pol: (x, y) => {
        let r = Math.sqrt(x*x + y*y);
        let theta = Math.atan2(y, x) * 180 / Math.PI;
        return math.matrix([math.round(r, 4), math.round(theta, 4)]); 
    },
    Rec: (r, theta) => {
        let rad = theta * Math.PI / 180;
        let x = r * Math.cos(rad);
        let y = r * Math.sin(rad);
        return math.matrix([math.round(x, 4), math.round(y, 4)]);
    },
    combinations: (n, r) => {
        if (r > n || n < 0 || r < 0) return 0;
        let num = 1, den = 1;
        for (let i = 1; i <= r; i++) { num *= (n - i + 1); den *= i; }
        return num / den;
    },
    permutations: (n, r) => {
        if (r > n || n < 0 || r < 0) return 0;
        let ans = 1;
        for (let i = 1; i <= r; i++) { ans *= (n - i + 1); }
        return ans;
    }
}, { override: true });

let isShift = false, isAlpha = false, isOff = false, isSolverMode = false, isGraphing = false, isInsertMode = false;
let previousAnswer = "0", historyIndex = -1;
let pendingSTO = false, pendingRCL = false;
let isLightMode = false;

const varScope = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, M: 0, X: 0, Y: 0, Z: 0 };
const VAR_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'M', 'X', 'Y', 'Z'];

const resDisp = document.getElementById('res-display');
const indShift = document.getElementById('ind-shift'), indAlpha = document.getElementById('ind-alpha');
const indMath = document.getElementById('ind-math'), indConv = document.getElementById('ind-conv');
const screenInput = document.getElementById('screen-input');
const canvas = document.getElementById('hologram');

window.addEventListener('DOMContentLoaded', () => {
    screenInput.focus();
    renderHistory();
    applyStoredTheme();
    applyStoredProfile();

    const fsBtn = document.getElementById('fs-btn');
    if (fsBtn && window.innerWidth >= 768) {
        fsBtn.style.display = 'none';
    }

    window.addEventListener('resize', () => {
        if (fsBtn) {
            if (window.innerWidth >= 768) {
                fsBtn.style.display = 'none';
                if (document.fullscreenElement) document.exitFullscreen();
            } else {
                fsBtn.style.display = 'flex';
            }
        }
    });
});

document.querySelector('.screen').addEventListener('click', () => { if (!isOff) screenInput.focus(); });
document.querySelector('.screen').addEventListener('touchend', (e) => { if (!isOff) { e.preventDefault(); screenInput.focus(); } });

// --- DESKTOP PROXIMITY GLOW (Lightweight & Cached for PC only) ---
let buttonCache = [];
const cacheButtonBounds = () => {
    buttonCache = Array.from(document.querySelectorAll('.winui-reveal')).map(el => ({
        element: el,
        rect: el.getBoundingClientRect()
    }));
};

window.addEventListener('DOMContentLoaded', cacheButtonBounds);
window.addEventListener('resize', cacheButtonBounds);

const updateGlow = (e) => {
    // Mobile par yeh loop run hi nahi hoga, isliye phone par zero lag aayega!
    if (window.innerWidth < 768 && !MOBILE_OPTIMIZATIONS.enableTouchGlowTracking) return;

    requestAnimationFrame(() => {
        const clientX = e.clientX;
        const clientY = e.clientY;
        if (clientX === undefined || clientY === undefined) return;
        
        for (let i = 0; i < buttonCache.length; i++) {
            const item = buttonCache[i];
            const r = item.rect;
            item.element.style.setProperty('--x', `${clientX - r.left}px`);
            item.element.style.setProperty('--y', `${clientY - r.top}px`);
        }
    });
};

document.addEventListener('mousemove', updateGlow, { passive: true });

// --- INSTANT INSTANT-RESPONSE HAPTIC & TOUCH ENGINE ---
document.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('pointerdown', () => {
        btn.classList.add('active-press');
        
        // Trigger haptics instantly
        triggerHaptic(btn);
        
        const clearPress = () => {
            btn.classList.remove('active-press');
            btn.removeEventListener('pointerup', clearPress);
            btn.removeEventListener('pointercancel', clearPress);
            btn.removeEventListener('pointerleave', clearPress);
        };
        
        btn.addEventListener('pointerup', clearPress);
        btn.addEventListener('pointercancel', clearPress);
        btn.addEventListener('pointerleave', clearPress);
    }, { passive: true });
});

// --- STANDARD CALCULATOR FUNCTIONS ---
function insertRaw(text) {
    screenInput.focus();
    let start = screenInput.selectionStart, end = screenInput.selectionEnd;
    screenInput.value = screenInput.value.slice(0, start) + text + screenInput.value.slice(end);
    screenInput.setSelectionRange(start + text.length, start + text.length);
    if (isSolverMode) triggerLiveSolver();
    if (isGraphing) plotGraph(screenInput.value, canvas, resDisp, prepareMathString);
}

export function input(normalVal, shiftVal = null, alphaVal = null) {
    if (isOff) return;

    if (isAlpha && alphaVal && VAR_LETTERS.includes(alphaVal)) {
        if (pendingSTO) {
            varScope[alphaVal] = parseFloat(previousAnswer) || 0;
            resDisp.innerText = `${alphaVal} = ${varScope[alphaVal]}`;
            pendingSTO = false; resetModifiers(); return;
        }
        if (pendingRCL) {
            insertRaw(String(varScope[alphaVal]));
            pendingRCL = false; resetModifiers(); return;
        }
    }

    let val = (isShift && shiftVal) ? shiftVal : ((isAlpha && alphaVal) ? alphaVal : normalVal);
    if (val === 'BACKSPACE') { del(); resetModifiers(); return; }

    if (val === ' + M' || val === ' - M') {
        if (val === ' - M') isShift = true; 
        handleMemory();
        resetModifiers();
        return;
    }

    if (typeof isHyp !== 'undefined' && isHyp) {
        val = val.replace('sin', 'sinh').replace('cos', 'cosh').replace('tan', 'tanh');
        isHyp = false; 
    }
    
    screenInput.focus();
    let start = screenInput.selectionStart, end = screenInput.selectionEnd;
    
    let trimmedVal = val.trim();
    if (/^[+\-*/×÷]$/.test(trimmedVal)) {
        let textBefore = screenInput.value.slice(0, start);
        let endOpMatch = textBefore.match(/([+\-*/×÷]+)\s*$/); 
        if (endOpMatch) {
            let cutLength = endOpMatch[0].length;
            screenInput.value = textBefore.slice(0, -cutLength) + screenInput.value.slice(end);
            start -= cutLength; 
            end = start;
        }
    }
    
    let cursorOffset = val.length; 
    if (val.endsWith('(')) { val += ')'; }
    
    screenInput.value = screenInput.value.slice(0, start) + val + screenInput.value.slice(end);
    screenInput.setSelectionRange(start + cursorOffset, start + cursorOffset);
    
    resetModifiers();
    if (isSolverMode) triggerLiveSolver();
}

export function del() {
    if (isOff) return;
    screenInput.focus();
    let start = screenInput.selectionStart, end = screenInput.selectionEnd;
    if (start !== end) screenInput.value = screenInput.value.slice(0, start) + screenInput.value.slice(end);
    else if (start > 0) screenInput.value = screenInput.value.slice(0, start - 1) + screenInput.value.slice(start);
    screenInput.setSelectionRange(Math.max(0, start - 1), Math.max(0, start - 1));
    if (isSolverMode) triggerLiveSolver();
    if (isGraphing) plotGraph(screenInput.value, canvas, resDisp, prepareMathString);
}

export function ac() {
    if (isOff) return;
    screenInput.value = ""; resDisp.innerText = "0"; historyIndex = -1;
    pendingSTO = false; pendingRCL = false;
    resetModifiers(); screenInput.focus();
}

export function systemAC() { isOff = false; ac(); document.getElementById('indicators').style.opacity = '1'; }
export function powerOff() { isOff = true; screenInput.value = ""; resDisp.innerText = ""; document.getElementById('indicators').style.opacity = '0'; resetModifiers(); }

export function toggleShift() { if (isOff) return; isShift = !isShift; if (isShift) isAlpha = false; updateModifierIndicators(); }
export function toggleAlpha() { if (isOff) return; isAlpha = !isAlpha; if (isAlpha) isShift = false; updateModifierIndicators(); }
export let isHyp = false;
export function toggleHyp() {
    if (isOff) return;
    isHyp = !isHyp;
    flashButton(`button[onclick*="toggleHyp"]`);
}
window.toggleHyp = toggleHyp;
function resetModifiers() { isShift = false; isAlpha = false; updateModifierIndicators(); }
function updateModifierIndicators() {
    indShift.style.visibility = isShift ? 'visible' : 'hidden';
    indAlpha.style.visibility = isAlpha ? 'visible' : 'hidden';
    indHyp.style.visibility = isHyp ? 'visibility' : 'hidden';
}

export function moveLeft() { flashButton('.d-left'); screenInput.focus(); let p = screenInput.selectionStart; if (p > 0) screenInput.setSelectionRange(p - 1, p - 1); }
export function moveRight() { flashButton('.d-right'); screenInput.focus(); let p = screenInput.selectionStart; if (p < screenInput.value.length) screenInput.setSelectionRange(p + 1, p + 1); }
export function moveUp() {
    flashButton('.d-up');
    let hist = JSON.parse(localStorage.getItem('calcHistory') || '[]'); if (!hist.length) return;
    historyIndex = historyIndex === -1 ? hist.length - 1 : Math.max(0, historyIndex - 1);
    screenInput.value = hist[historyIndex].expr;
}
export function moveDown() {
    flashButton('.d-down');
    let hist = JSON.parse(localStorage.getItem('calcHistory') || '[]'); if (!hist.length || historyIndex === -1) return;
    if (historyIndex < hist.length - 1) { historyIndex++; screenInput.value = hist[historyIndex].expr; }
    else { historyIndex = -1; screenInput.value = ""; }
}

function flashButton(selector) {
    const btn = document.querySelector(selector);
    if (btn) { btn.classList.add('active-press'); setTimeout(() => btn.classList.remove('active-press'), 120); }
}

export function toggleHologram() {
    if (isOff) return;
    if (isGraphing) {
        isGraphing = false;
        canvas.parentElement.style.display = 'none';
        resDisp.innerText = previousAnswer;
    } else {
        isGraphing = true;
        if (!plotGraph(screenInput.value, canvas, resDisp, prepareMathString)) {
            isGraphing = false; 
            canvas.parentElement.style.display = 'none';
        }
    }
}

export function toggleMarking() {
    if (!isGraphing) return;
    let current = canvas.dataset.marking === "true";
    canvas.dataset.marking = !current;
    plotGraph(screenInput.value, canvas, resDisp, prepareMathString);
}

export function toggleSolverMode(btnElement) {
    if (isOff) return;
    isSolverMode = !isSolverMode;
    document.querySelectorAll('.tool-btn').forEach(btn => btn.classList.remove('active-tool'));
    if (isSolverMode) {
        if (btnElement) btnElement.classList.add('active-tool');
        indMath.style.display = 'none'; indConv.style.display = 'inline-block';
        triggerLiveSolver();
    } else {
        indMath.style.display = 'inline-block'; indConv.style.display = 'none';
    }
}
function triggerLiveSolver() { solveEquation(screenInput.value, resDisp, prepareMathString); }

function prepareMathString(expr) {
    let s = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/π/g, 'pi');
    s = s.replace(/Ans/gi, `(${previousAnswer})`);
    s = s.replace(/(\d+(?:\.\d+)?)[°]\s*(\d+(?:\.\d+)?)[°']\s*(\d+(?:\.\d+)?)[°"]?/g, '($1 + $2/60 + $3/3600)');
    s = s.replace(/(\d+(?:\.\d+)?)[°]\s*(\d+(?:\.\d+)?)[°']?/g, '($1 + $2/60)');
    s = s.replace(/(\d+(?:\.\d+)?)[°]/g, '($1)');
    s = s.replace(/pol\(/gi, 'Pol(').replace(/rec\(/gi, 'Rec(');
    s = s.replace(/log\(/gi, 'log(').replace(/ln\(/gi, 'ln(');
    s = s.replace(/sinh⁻¹\(/g, 'asinh(').replace(/cosh⁻¹\(/g, 'acosh(').replace(/tanh⁻¹\(/g, 'atanh(');
    s = s.replace(/sin⁻¹\(/g, 'asin(').replace(/cos⁻¹\(/g, 'acos(').replace(/tan⁻¹\(/g, 'atan(');

    const comboRegex = /(\d+(?:\.\d+)?|[a-fA-FXYMxym])\s*c\s*(\d+(?:\.\d+)?|[a-fA-FXYMxym])/gi;
    const permRegex = /(\d+(?:\.\d+)?|[a-fA-FXYMxym])\s*p\s*(\d+(?:\.\d+)?|[a-fA-FXYMxym])/gi;
    s = s.replace(comboRegex, 'combinations($1, $2)');
    s = s.replace(permRegex, 'permutations($1, $2)');
    
    s = s.replace(/(\d)\s*\(/g, '$1*(').replace(/\)\s*(\d)/g, ')*$1').replace(/\)\s*\(/g, ')*(');    
    s = s.replace(/(\d)\s*([a-zA-Z])/g, '$1*$2');

    const rootRegex = /([a-fA-FXYMxym]|\d+(?:\.\d+)?|\([^)]+\))\s*ˣ√\s*([a-fA-FXYMxym]|\d+(?:\.\d+)?|\([^)]+\))/gi;
    s = s.replace(rootRegex, 'nthRoot($2, $1)');
    s = s.replace(/\b([a-fA-FXYMxym])\s*\(/gi, '$1*(');
    s = s.replace(/\^(\)|\s|$)/g, '^1$1');
    return s;
}

export function calculate() {
    if (isSolverMode) { triggerLiveSolver(); return; }
    let rawExpr = screenInput.value.trim();
    if (!rawExpr) return;

    let saveToMacro = null;
    let macroMatch = rawExpr.match(/(.*[a-z0-9)])\s*(m[123])$/i); 
    if (macroMatch) {
        rawExpr = macroMatch[1].trim(); 
        saveToMacro = macroMatch[2].toUpperCase(); 
    }

    try {
        let expandedExpr = typeof expandMacroScope === 'function' ? expandMacroScope(rawExpr) : rawExpr;
        let activeScope = { ...varScope };
        
        VAR_LETTERS.forEach(v => { 
            if (v === 'E') {
                activeScope['E'] = varScope['E']; 
            } else {
                activeScope[v.toLowerCase()] = varScope[v]; 
            }
        });
        activeScope['e'] = Math.E; 
        
        ['M1', 'M2', 'M3'].forEach(m => { 
            activeScope[m.toLowerCase()] = varScope[m] || 0; 
        });
        
        let evaluatedValue = math.evaluate(prepareMathString(expandedExpr), activeScope);
        let rawResult = math.format(evaluatedValue, { 
            notation: 'auto',
            precision: 12, 
            upperExp: 10,  
            lowerExp: -10  
        });
        
        let displayResult = String(rawResult).replace(/e([+-]?\d+)/i, 'E$1');
        
        if (/(sin⁻¹|cos⁻¹|tan⁻¹)/i.test(rawExpr) && !isNaN(rawResult)) { displayResult += "°"; }
        else if (/pol\(/i.test(rawExpr) && displayResult.startsWith('[')) { displayResult = displayResult.replace(/\]$/, '°]'); }

        if (saveToMacro) {
            varScope[saveToMacro] = parseFloat(rawResult);
            displayResult += `  ➔ ${saveToMacro}`; 
        }

        resDisp.innerText = displayResult; 
        saveHistory(rawExpr, displayResult); 
        previousAnswer = rawResult; 
        
        if (!isGraphing) { screenInput.value = ""; historyIndex = -1; }
    } catch (e) { resDisp.innerText = "Syntax ERROR"; }
}

export function handleMacro(n) {
    if (isOff) return;
    const key = 'm' + n;
    if (isShift) {
        macroScope[key] = screenInput.value.trim();
        resDisp.innerText = `${key.toUpperCase()} IS SET`;
        resetModifiers();
    } else {
        insertRaw(key);
    }
}

export function clearMemory() {
    VAR_LETTERS.forEach(v => varScope[v] = 0);
    macroScope.m1 = ""; macroScope.m2 = ""; macroScope.m3 = "";
    resDisp.innerText = "MEMORY CLEARED";
    resetModifiers();
}

export function stoMode() {
    if (isOff) return;
    pendingSTO = true; pendingRCL = false;
    resDisp.innerText = "STO: PRESS A VAR KEY";
    isAlpha = true; isShift = false; updateModifierIndicators();
}

export function rclMode() {
    if (isOff) return;
    pendingRCL = true; pendingSTO = false;
    resDisp.innerText = "RCL: PRESS A VAR KEY";
    isAlpha = true; isShift = false; updateModifierIndicators();
}

export function toggleInsert() {
    isInsertMode = !isInsertMode;
    resDisp.innerText = isInsertMode ? "INSERT MODE ON" : "INSERT MODE OFF";
    resetModifiers();
}

export function toggleSidebar() { document.getElementById('sidebar').classList.toggle('open'); }

export function switchTab(tab) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active-content'));
    document.getElementById('tab-' + tab).classList.add('active');
    document.getElementById(tab + 'Section').classList.add('active-content');
}

export function toggleTheme() {
    isLightMode = !isLightMode;
    document.body.classList.toggle('light-mode', isLightMode);
    document.getElementById('theme-btn').innerText = isLightMode ? '🌙' : '☀️';
    localStorage.setItem('calcTheme', isLightMode ? 'light' : 'dark');
}
function applyStoredTheme() {
    isLightMode = localStorage.getItem('calcTheme') === 'light';
    document.body.classList.toggle('light-mode', isLightMode);
    document.getElementById('theme-btn').innerText = isLightMode ? '🌙' : '☀️';
}

export function login() {
    document.getElementById('loginSection').style.display = 'none';
    document.getElementById('historyControls').style.display = 'block';
    document.getElementById('profileSection').style.display = 'flex';
}
export function logout() {
    document.getElementById('loginSection').style.display = 'block';
    document.getElementById('historyControls').style.display = 'none';
    document.getElementById('profileSection').style.display = 'none';
}
export function changeName() {
    const el = document.getElementById('ui-profile-name');
    const name = prompt("Enter display name:", el.innerText);
    if (name) { el.innerText = name.toUpperCase(); localStorage.setItem('calcUserName', el.innerText); }
}
function applyStoredProfile() {
    const stored = localStorage.getItem('calcUserName');
    if (stored) document.getElementById('ui-profile-name').innerText = stored;
}
export function triggerImageUpload() { document.getElementById('avatar-upload').click(); }
export function handleImageChange(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => { document.getElementById('sidebar-avatar').src = e.target.result; };
    reader.readAsDataURL(file);
}

export function clearAllHistory() {
    localStorage.setItem('calcHistory', '[]');
    renderHistory();
}
export function clearLastHistory() {
    let hist = JSON.parse(localStorage.getItem('calcHistory') || '[]');
    hist.pop();
    localStorage.setItem('calcHistory', JSON.stringify(hist));
    renderHistory();
}

window.input = input; window.del = del; window.ac = ac; window.systemAC = systemAC;
window.toggleShift = toggleShift; window.toggleAlpha = toggleAlpha;
window.moveLeft = moveLeft; window.moveRight = moveRight; window.moveUp = moveUp; window.moveDown = moveDown;
window.toggleHologram = toggleHologram; window.toggleMarking = toggleMarking; window.toggleSolverMode = toggleSolverMode; window.calculate = calculate;
window.handleMacro = handleMacro; window.clearMemory = clearMemory; window.stoMode = stoMode; window.rclMode = rclMode;
window.toggleInsert = toggleInsert; window.toggleSidebar = toggleSidebar; window.switchTab = switchTab;
window.toggleTheme = toggleTheme; window.login = login; window.logout = logout; window.changeName = changeName;
window.triggerImageUpload = triggerImageUpload; window.handleImageChange = handleImageChange;
window.clearAllHistory = clearAllHistory; window.clearLastHistory = clearLastHistory;

Object.defineProperty(window, 'isShift', { get: () => isShift, set: (val) => { isShift = val; } });
Object.defineProperty(window, 'isAlpha', { get: () => isAlpha, set: (val) => { isAlpha = val; } });
Object.defineProperty(window, 'isOff', { get: () => isOff, set: (val) => { isOff = val; } });
Object.defineProperty(window, 'isSolverMode', { get: () => isSolverMode, set: (val) => { isSolverMode = val; } });
Object.defineProperty(window, 'isGraphing', { get: () => isGraphing, set: (val) => { isGraphing = val; } });
Object.defineProperty(window, 'isInsertMode', { get: () => isInsertMode, set: (val) => { isInsertMode = val; } });

function saveHistory(expr, res) {
    let hist = JSON.parse(localStorage.getItem('calcHistory') || '[]');
    hist.push({ expr, res }); localStorage.setItem('calcHistory', JSON.stringify(hist));
    renderHistory();
}
function renderHistory() {
    const list = document.getElementById('historyList'); if (!list) return;
    let hist = JSON.parse(localStorage.getItem('calcHistory') || '[]');
    list.innerHTML = hist.map(h => `<div class="history-card"><div class="history-item-text"><span>${h.expr}</span><br><b style="color:var(--accent-cyan)">= ${h.res}</b></div></div>`).reverse().join('');
}

const ACTION_WORDS = ['solve', 'sto', 'rcl', 'ins', 'clr', 'on', 'ac', 'del', 'eng', 'plot'];
const SHIFT_WORDS = ['hsin', 'hcos', 'htan', 'sin', 'cos', 'tan', 'log', 'ln', 'pol', 'rec', 'sqrt', 'cbrt', 'ncr', 'npr'];

const ACTION_HANDLERS = {
    solve: () => toggleSolverMode(document.querySelector('[data-word="solve"]')),
    sto: () => stoMode(),
    rcl: () => rclMode(),
    ins: () => toggleInsert(),
    clr: () => clearMemory(),
    on: () => systemAC(),
    ac: () => ac(),
    del: () => del(),
    eng: () => input(' * 10^'),
    plot: () => toggleHologram()
};

const SHIFT_HANDLERS = {
    sin: () => input('sin(', 'sin⁻¹(', 'D'),
    cos: () => input('cos(', 'cos⁻¹(', 'E'),
    tan: () => input('tan(', 'tan⁻¹(', 'F'),
    log: () => input('log(', '10^'),
    ln: () => input('ln(', 'e^(', 'e'),
    pol: () => input('Pol(', 'Rec('),
    rec: () => input('Rec('),
    sqrt: () => input('sqrt('),
    cbrt: () => input('cbrt('),
    ncr: () => input(' C '), 
    npr: () => input(' P '),
    hsin: () => input('sinh(', 'sinh⁻¹('),
    hcos: () => input('cosh(', 'cosh⁻¹('),
    htan: () => input('tanh(', 'tanh⁻¹('),
};

function resetWordBuffer() {}
function flushWordBuffer() {}
function armWordTimer() {}

export function executeButton(word) {
    if (isOff) return false;
    const btn = document.querySelector(`[data-word="${word}"]`);
    if (btn) { flashButton(`[data-word="${word}"]`); btn.click(); return true; }
    if (ACTION_HANDLERS[word]) { ACTION_HANDLERS[word](); return true; }
    return false;
}
window.executeButton = executeButton;

function executeWord(word) {
    flashButton(`[data-word="${word}"]`);
    if (ACTION_HANDLERS[word]) ACTION_HANDLERS[word]();
    else if (SHIFT_HANDLERS[word]) SHIFT_HANDLERS[word]();
}

function handleLetterKey(rawKey) {
    insertRaw(rawKey);
    let pos = screenInput.selectionStart;
    let textBeforeCursor = screenInput.value.slice(0, pos).toLowerCase();
    let allCommands = ACTION_WORDS.concat(SHIFT_WORDS);
    
    for (let cmd of allCommands) {
        if (textBeforeCursor.endsWith(cmd)) {
            screenInput.value = screenInput.value.slice(0, pos - cmd.length) + screenInput.value.slice(pos);
            screenInput.setSelectionRange(pos - cmd.length, pos - cmd.length);
            executeWord(cmd);
            return; 
        }
    }
}

document.addEventListener('keydown', function (e) {
    if (isOff) {
        if (e.key.length === 1 && /[a-z]/i.test(e.key)) {
            e.preventDefault();
            const L = e.key.toLowerCase();
            if (L === 'o' || L === 'n') { systemAC(); }
        }
        return;
    }
    
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    let key = e.key;
    if (key === 'Shift') { e.preventDefault(); flashButton('#btn-shift'); }
    if (key.toLowerCase() === 'a') { flashButton(`button[onclick*="(-)"]`); }
    
    if (key === '^') {
        e.preventDefault();
        if (typeof isShift !== 'undefined' && isShift) {
            input(' ˣ√ '); 
            flashButton(`button[onclick*="ˣ√"]`);
        } else {
            input('^'); 
            flashButton(`button[onclick*="^"]`);
        }
        return;
    }

    if (key === 'ArrowLeft') { e.preventDefault(); moveLeft(); return; }
    if (key === 'ArrowRight') { e.preventDefault(); moveRight(); return; }
    if (key === 'ArrowUp') { e.preventDefault(); moveUp(); return; }
    if (key === 'ArrowDown') { e.preventDefault(); moveDown(); return; }
    if (key === 'Escape') { e.preventDefault(); flashButton('.btn-pink[onclick*="ac"]'); ac(); return; }
    if (key === 'Backspace') { e.preventDefault(); flashButton('.btn-pink[onclick*="del"]'); del(); return; }
    if (key === 'Tab') { return; }

    if (e.shiftKey && (key === 'S' || key === 's')) { e.preventDefault(); flashButton('#btn-shift'); toggleShift(); return; }
    if (e.shiftKey && (key === 'A' || key === 'a')) { e.preventDefault(); toggleAlpha(); return; }

    if (key === 'Enter') {
        e.preventDefault();
        let rawVal = screenInput.value.trim();
        if (checkAndSetMacro(rawVal, resDisp)) {
            screenInput.value = ""; 
            return; 
        }
        flashButton('button[onclick*="calculate"]');
        calculate();
        return;
    }

    if (/^[0-9.+\-*/()%_,=]$/.test(key)) {
        e.preventDefault(); 
        let btnSelector = `button[onclick*="input('${key}'"]`; 
        if (['+', '-', '*', '/'].includes(key)) {
            btnSelector = `button.btn-op[onclick*="input('${key}')"], button.btn-op[onclick*="input(' ${key} ')"]`;
        } else if (key === '=') {
            btnSelector = `button[onclick*="calculate"]`; 
        }
        flashButton(btnSelector);
        if (key === '=') { calculate(); } else { input(key); }
        setTimeout(() => { if (isSolverMode) triggerLiveSolver(); }, 15);
        return;
    }

    if (key.length === 1 && key.toLowerCase() === 'x' && !isAlpha) {
        e.preventDefault();
        flashButton(`button[onclick*="input('x')"]`);
        insertRaw('x');
        setTimeout(() => { if (isSolverMode) triggerLiveSolver(); }, 15);
        return;
    }

    if (isAlpha && key.length === 1 && VAR_LETTERS.includes(key.toUpperCase())) {
        e.preventDefault();
        input('', '', key.toUpperCase());
        return;
    }

    if (key.length === 1 && /[a-z]/i.test(key)) {
        e.preventDefault();
        handleLetterKey(key);
        return;
    }
});

export function handleDMS() {
    if (isOff) return;
    if (screenInput.value === "" && typeof previousAnswer !== 'undefined' && previousAnswer !== null) {
        let val = parseFloat(previousAnswer);
        if (isNaN(val)) return;

        if (resDisp.innerText.includes('°') && resDisp.innerText.includes("'")) {
            resDisp.innerText = String(math.round(val, 10));
        } else {
            let isNeg = val < 0;
            val = Math.abs(val);
            let d = Math.floor(val);
            let mFloat = (val - d) * 60;
            let m = Math.floor(mFloat);
            let s = Math.round((mFloat - m) * 60 * 100) / 100; 
            if (s >= 60) { s = 0; m++; }
            if (m >= 60) { m = 0; d++; }
            resDisp.innerText = `${isNeg ? '-' : ''}${d}° ${m}' ${s}"`;
        }
        return;
    }
    input('°');
}
window.handleDMS = handleDMS;

export function toggleRCL() {
    if (isOff) return;
    if (typeof isShift !== 'undefined' && isShift) {
        pendingSTO = true; 
        pendingRCL = false;
        resDisp.innerText = "STO: PRESS A VAR KEY";
    } else {
        pendingRCL = true; 
        pendingSTO = false;
        resDisp.innerText = "RCL: PRESS A VAR KEY";
    }
    isAlpha = true; 
    isShift = false; 
    if (typeof updateModifierIndicators === 'function') {
        updateModifierIndicators();
    } else {
        document.getElementById('ind-alpha').style.visibility = 'visible';
        document.getElementById('ind-shift').style.visibility = 'hidden';
    }
}
window.toggleRCL = toggleRCL;

export function handleMode() {
    if (isOff) return;
    if (typeof isShift !== 'undefined' && isShift) {
        if (typeof VAR_LETTERS !== 'undefined') VAR_LETTERS.forEach(v => varScope[v] = 0);
        ['M1', 'M2', 'M3'].forEach(m => varScope[m] = 0);
        resDisp.innerText = "Memory Cleared";
        if (typeof toggleShift === 'function') toggleShift();
    } else {
        resDisp.innerText = "COMP MODE";
    }
    setTimeout(() => { 
        if (resDisp.innerText === "Memory Cleared" || resDisp.innerText === "COMP MODE") {
            resDisp.innerText = typeof previousAnswer !== 'undefined' ? String(previousAnswer) : "0"; 
        }
    }, 1200);
}
window.handleMode = handleMode;

export function handleMemory() {
    if (isOff) return;
    if (screenInput.value.trim() !== "") calculate(); 
    let val = parseFloat(previousAnswer) || 0;
    varScope['M'] = (varScope['M'] || 0);

    if (typeof isShift !== 'undefined' && isShift) {
        varScope['M'] -= val; 
        if (typeof toggleShift === 'function') toggleShift();
    } else {
        varScope['M'] += val; 
    }
    resDisp.innerText = `M = ${varScope['M']}`;
    screenInput.value = ""; 
}
window.handleMemory = handleMemory;

export function toggleFullScreenApp() {
    if (window.innerWidth >= 768) return;
    const calc = document.querySelector('.calculator');
    const fsBtn = document.getElementById('fs-btn');
    
    if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen();
        } else if (document.documentElement.webkitRequestFullscreen) { 
            document.documentElement.webkitRequestFullscreen();
        }
        calc.classList.add('fullscreen-active');
        fsBtn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-red)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"></path></svg>`;
    } else {
        if (document.exitFullscreen) {
            document.exitFullscreen();
        } else if (document.webkitExitFullscreen) { 
            document.webkitExitFullscreen();
        }
        calc.classList.remove('fullscreen-active');
        fsBtn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"></path></svg>`;
    }
}
window.toggleFullScreenApp = toggleFullScreenApp;

document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) {
        document.querySelector('.calculator').classList.remove('fullscreen-active');
        document.getElementById('fs-btn').innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"></path></svg>`;
    }
});