import { checkAndSetMacro, expandMacroScope, plotGraph, solveEquation, macroScope } from './modules.js';

// --- MAIN CONTROLLER SYSTEM DRIVE ---
math.import({
    sin: (x) => Math.sin(x * Math.PI / 180),
    cos: (x) => Math.cos(x * Math.PI / 180), 
    tan: (x) => Math.tan(x * Math.PI / 180),
    asin: (x) => Math.asin(x) * 180 / Math.PI,
    acos: (x) => Math.acos(x) * 180 / Math.PI,
    atan: (x) => Math.atan(x) * 180 / Math.PI,
    toRad: (x) => x * Math.PI / 180,
    
    // --- FIX 1: Natively teach the engine Casio-style Logs ---
    log: (x) => Math.log10(x), // Standard Base-10 Log
    ln: (x) => Math.log(x),    // Natural Log (Base e)
    // ---------------------------------------------------------
    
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

// Variable memory scope for A-F, M, X, Y, Z so expressions referencing them never error out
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

    // --- NEW: Bulletproof Hardware Screen Detector ---
    const fsBtn = document.getElementById('fs-btn');
    
    // 1. Hide on initial load if on a laptop/desktop
    if (fsBtn && window.innerWidth >= 768) {
        fsBtn.style.display = 'none';
    }

    // 2. Actively monitor if the user resizes the browser window
    window.addEventListener('resize', () => {
        if (fsBtn) {
            if (window.innerWidth >= 768) {
                fsBtn.style.display = 'none'; // Hide on large screens
                
                // Safety: Force exit fullscreen if they drag the window to desktop size
                if (document.fullscreenElement) document.exitFullscreen();
            } else {
                fsBtn.style.display = 'flex'; // Show on mobile screens
            }
        }
    });
});

document.querySelector('.screen').addEventListener('click', () => { if (!isOff) screenInput.focus(); });
document.querySelector('.screen').addEventListener('touchend', (e) => { if (!isOff) { e.preventDefault(); screenInput.focus(); } });

// --- HIGH-PERFORMANCE CACHED WINUI GLOW ENGINE ---
let isGlowScheduled = false;
let buttonCache = [];

// 1. Pre-calculate button boundaries once to eliminate live layout thrashing
const cacheButtonBounds = () => {
    buttonCache = Array.from(document.querySelectorAll('.winui-reveal')).map(el => ({
        element: el,
        rect: el.getBoundingClientRect()
    }));
};

window.addEventListener('DOMContentLoaded', cacheButtonBounds);
window.addEventListener('resize', cacheButtonBounds);
window.addEventListener('orientationchange', () => setTimeout(cacheButtonBounds, 200));

const getCoordinates = (e) => {
    if (e.touches && e.touches.length > 0) {
        return { clientX: e.touches[0].clientX, clientY: e.touches[0].clientY };
    } else if (e.changedTouches && e.changedTouches.length > 0) {
        return { clientX: e.changedTouches[0].clientX, clientY: e.changedTouches[0].clientY };
    }
    return { clientX: e.clientX, clientY: e.clientY };
};

const updateGlow = (e) => {
    if (isGlowScheduled) return;
    isGlowScheduled = true;
    
    requestAnimationFrame(() => {
        const { clientX, clientY } = getCoordinates(e);
        if (clientX === undefined || clientY === undefined) {
            isGlowScheduled = false;
            return;
        }
        
        // 2. Loop through pre-calculated bounds (Zero DOM reflow overhead!)
        for (let i = 0; i < buttonCache.length; i++) {
            const item = buttonCache[i];
            const r = item.rect;
            
            // Fast mathematical lookup for proximity/touch tracking
            item.element.style.setProperty('--x', `${clientX - r.left}px`);
            item.element.style.setProperty('--y', `${clientY - r.top}px`);
        }
        
        isGlowScheduled = false;
    });
};

// Bind lightweight listeners
document.addEventListener('mousemove', updateGlow, { passive: true });
document.addEventListener('pointermove', updateGlow, { passive: true });
document.addEventListener('touchstart', (e) => {
    updateGlow(e);
    if (typeof triggerHaptic === 'function') triggerHaptic(e);
}, { passive: true });
document.addEventListener('touchmove', updateGlow, { passive: true });


// APPLE-STYLE TAPTIC ENGINE
const triggerHaptic = (e) => {
    if (!navigator.vibrate) return;
    
    const btn = e.target.closest('button');
    if (!btn) return;
    
    // Premium haptics are incredibly short and sharp. 
    if (btn.classList.contains('btn-pink') || btn.classList.contains('btn-op') || btn.classList.contains('d-pad-btn')) {
        // Heavy, satisfying click for operators, AC, DEL, and D-PAD
        navigator.vibrate(12); 
    } else {
        // Ultra-light, crisp click for standard numbers and scientific keys
        navigator.vibrate(5); 
    }
};

// --- RAW INSERTION HELPER (bypasses shift/alpha routing, used by keyboard word-buffer flush) ---
function insertRaw(text) {
    screenInput.focus();
    let start = screenInput.selectionStart, end = screenInput.selectionEnd;
    screenInput.value = screenInput.value.slice(0, start) + text + screenInput.value.slice(end);
    screenInput.setSelectionRange(start + text.length, start + text.length);
    if (isSolverMode) triggerLiveSolver();
    // Inside insertRaw() and del() in main.js, ensure this is at the bottom:
if (isGraphing) plotGraph(screenInput.value, canvas, resDisp, prepareMathString);
}

// --- INTERFACE INPUT HANDLING ---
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

// --- ULTIMATE M+ / M- BUG FIX ---
    // Intercepts the legacy HTML button string so you don't even need to edit index.html!
    if (val === ' + M' || val === ' - M') {
        if (val === ' - M') isShift = true; // Forces the engine into subtract mode
        handleMemory();
        resetModifiers();
        return;
    }
    // --------------------------------

    // --- NEW: The 'hyp' Modifier Interceptor ---
    if (typeof isHyp !== 'undefined' && isHyp) {
        val = val.replace('sin', 'sinh').replace('cos', 'cosh').replace('tan', 'tanh');
        isHyp = false; 
    }
    
    screenInput.focus();
    let start = screenInput.selectionStart, end = screenInput.selectionEnd;
    
// --- THE ULTIMATE OPERATOR REPLACEMENT FIX ---
    let trimmedVal = val.trim();
    if (/^[+\-*/×÷]$/.test(trimmedVal)) {
        let textBefore = screenInput.value.slice(0, start);
        
        // FIX: Notice the '+' added inside the group! 
        // This makes it greedy, so it catches and deletes stacked operators like "+/-" all at once!
        let endOpMatch = textBefore.match(/([+\-*/×÷]+)\s*$/); 
        
        if (endOpMatch) {
            let cutLength = endOpMatch[0].length;
            screenInput.value = textBefore.slice(0, -cutLength) + screenInput.value.slice(end);
            start -= cutLength; 
            end = start;
        }
    }
    // ---------------------------------------------
    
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
    indHyp.style.visibility = isHyp ? 'visible' : 'hidden';
}

// --- D-PAD MOVEMENT CONTROLS ---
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

// --- EXPLICIT HARDWARE TRIGGERS WRAPPERS ---
export function toggleHologram() {
    if (isOff) return;
    
    if (isGraphing) {
        // Hide the container, not just the canvas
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

// NEW: Handles the marking toggle logic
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
    
    // Support the "Ans" button natively
    s = s.replace(/Ans/gi, `(${previousAnswer})`);

    // --- NEW: DMS (Degrees, Minutes, Seconds) Converter ---
    // Converts 12°30°20° into (12 + 30/60 + 20/3600)
    s = s.replace(/(\d+(?:\.\d+)?)[°]\s*(\d+(?:\.\d+)?)[°']\s*(\d+(?:\.\d+)?)[°"]?/g, '($1 + $2/60 + $3/3600)');
    
    // Converts 12°30° into (12 + 30/60)
    s = s.replace(/(\d+(?:\.\d+)?)[°]\s*(\d+(?:\.\d+)?)[°']?/g, '($1 + $2/60)');
    
    // Converts solo degrees like 45° into pure numbers so math.js doesn't crash
    s = s.replace(/(\d+(?:\.\d+)?)[°]/g, '($1)');
    // ------------------------------------------------------
    
    // Normalize coordinates
    s = s.replace(/pol\(/gi, 'Pol(').replace(/rec\(/gi, 'Rec(');
    
    // --- FIX 2: Stop renaming log/ln, just enforce lowercase so it matches our import! ---
    s = s.replace(/log\(/gi, 'log(').replace(/ln\(/gi, 'ln(');
    // -------------------------------------------------------------------------------------

    // --- NEW: Translate Inverse Hyperbolic symbols for the engine ---
    s = s.replace(/sinh⁻¹\(/g, 'asinh(').replace(/cosh⁻¹\(/g, 'acosh(').replace(/tanh⁻¹\(/g, 'atanh(');
    // ----------------------------------------------------------------
    
    s = s.replace(/sin⁻¹\(/g, 'asin(').replace(/cos⁻¹\(/g, 'acos(').replace(/tan⁻¹\(/g, 'atan(');

    // Combinations (nCr) & Permutations (nPr)
    const comboRegex = /(\d+(?:\.\d+)?|[a-fA-FXYMxym])\s*c\s*(\d+(?:\.\d+)?|[a-fA-FXYMxym])/gi;
    const permRegex = /(\d+(?:\.\d+)?|[a-fA-FXYMxym])\s*p\s*(\d+(?:\.\d+)?|[a-fA-FXYMxym])/gi;
    s = s.replace(comboRegex, 'combinations($1, $2)');
    s = s.replace(permRegex, 'permutations($1, $2)');
    
    // Casio Implicit Multiplication Engine
    s = s.replace(/(\d)\s*\(/g, '$1*(').replace(/\)\s*(\d)/g, ')*$1').replace(/\)\s*\(/g, ')*(');    
    s = s.replace(/(\d)\s*([a-zA-Z])/g, '$1*$2');

    // --- THE BULLETPROOF CUSTOM ROOT FIX ---
    // Uses Math.js native nthRoot() instead of exponents, and now supports brackets!
    // e.g., 3 ˣ√ 8 -> nthRoot(8, 3)
    const rootRegex = /([a-fA-FXYMxym]|\d+(?:\.\d+)?|\([^)]+\))\s*ˣ√\s*([a-fA-FXYMxym]|\d+(?:\.\d+)?|\([^)]+\))/gi;
    s = s.replace(rootRegex, 'nthRoot($2, $1)');
    // ---------------------------------------
    
    // FIX 2: Added '\b' (Word Boundary) so it only multiplies single, isolated variables
    // This stops it from ripping the 'c' out of the word 'Rec('
    s = s.replace(/\b([a-fA-FXYMxym])\s*\(/gi, '$1*(');

    s = s.replace(/\^(\)|\s|$)/g, '^1$1');
    
    return s;
}

export function calculate() {
    if (isSolverMode) { triggerLiveSolver(); return; }
    let rawExpr = screenInput.value.trim();
    if (!rawExpr) return;

    // --- FIX 1: Smarter Macro Saver ---
    let saveToMacro = null;
    // Only intercepts as a macro save if the character right before m1/m2/m3 is a number, letter, or bracket.
    // This stops it from accidentally ripping the "m2" out of an equation like "m1+m2"
    let macroMatch = rawExpr.match(/(.*[a-z0-9)])\s*(m[123])$/i); 
    if (macroMatch) {
        rawExpr = macroMatch[1].trim(); 
        saveToMacro = macroMatch[2].toUpperCase(); 
    }

    try {
        let expandedExpr = typeof expandMacroScope === 'function' ? expandMacroScope(rawExpr) : rawExpr;
        let activeScope = { ...varScope };
        
        // --- FIX 1: Protect the mathematical constant 'e' ---
        VAR_LETTERS.forEach(v => { 
            if (v === 'E') {
                activeScope['E'] = varScope['E']; // Keeps your memory variable as capital E
            } else {
                activeScope[v.toLowerCase()] = varScope[v]; 
            }
        });
        activeScope['e'] = Math.E; // Forces lowercase 'e' to always be Euler's number!
        // ----------------------------------------------------
        
['M1', 'M2', 'M3'].forEach(m => { 
            activeScope[m.toLowerCase()] = varScope[m] || 0; 
        });
        
        // --- ULTIMATE 10-DIGIT SCIENTIFIC NOTATION FIX ---
        // upperExp: 10 prevents scientific notation until the number is 11 digits long
        // lowerExp: -10 prevents it for tiny decimals until they exceed 10 decimal places
        let evaluatedValue = math.evaluate(prepareMathString(expandedExpr), activeScope);
        let rawResult = math.format(evaluatedValue, { 
            notation: 'auto',
            precision: 12, 
            upperExp: 10,  
            lowerExp: -10  
        });
        
        // Capitalizes the 'e' into 'E' to perfectly match physical hardware LCDs
        let displayResult = String(rawResult).replace(/e([+-]?\d+)/i, 'E$1');
        // -------------------------------------------------
        
        if (/(sin⁻¹|cos⁻¹|tan⁻¹)/i.test(rawExpr) && !isNaN(rawResult)) { displayResult += "°"; }
        else if (/pol\(/i.test(rawExpr) && displayResult.startsWith('[')) { displayResult = displayResult.replace(/\]$/, '°]'); }

        // Save and print the confirmation to the screen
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

// --- MEMORY / MACRO SUPPORT FUNCTIONS ---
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

// --- SIDEBAR / THEME / PROFILE UI ---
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

// Bind handlers to browser globally for layouts click maps
window.input = input; window.del = del; window.ac = ac; window.systemAC = systemAC;
window.toggleShift = toggleShift; window.toggleAlpha = toggleAlpha;
window.moveLeft = moveLeft; window.moveRight = moveRight; window.moveUp = moveUp; window.moveDown = moveDown;
window.toggleHologram = toggleHologram; window.toggleMarking = toggleMarking; window.toggleSolverMode = toggleSolverMode; window.calculate = calculate;
window.handleMacro = handleMacro; window.clearMemory = clearMemory; window.stoMode = stoMode; window.rclMode = rclMode;
window.toggleInsert = toggleInsert; window.toggleSidebar = toggleSidebar; window.switchTab = switchTab;
window.toggleTheme = toggleTheme; window.login = login; window.logout = logout; window.changeName = changeName;
window.triggerImageUpload = triggerImageUpload; window.handleImageChange = handleImageChange;
window.clearAllHistory = clearAllHistory; window.clearLastHistory = clearLastHistory;

// Expose global state variables for inline onclick handlers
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

// ==========================================================
// PHYSICAL HARDWARE KEYBOARD ROUTING MANAGER
// Every button is reachable from the keyboard. Digits and
// operator symbols insert directly (native text behaviour).
// Action-only commands (no textual meaning) and shift-only
// function words are intercepted via a small word buffer so
// letters never leak into the display unless the user is
// genuinely typing a math expression (e.g. sin(x), sqrt(9)).
// ==========================================================

// Words that always act as commands (no math-text meaning of their own)
const ACTION_WORDS = ['solve', 'sto', 'rcl', 'ins', 'clr', 'on', 'ac', 'del', 'eng', 'plot'];
// Words that only act as commands while SHIFT is toggled on (their un-shifted
// spelling is valid literal math text, e.g. typing "sin(" normally)
// The 'h' versions MUST come before 'sin', 'cos', 'tan' to prevent collisions!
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

let wordBuffer = '';
let wordTimer = null;

// Allow users to type math words natively without needing to press the SHIFT key
function candidateWords() {
    return ACTION_WORDS.concat(SHIFT_WORDS);
}

// The timer now only resets the background tracker since typing renders instantly
function resetWordBuffer() {
    wordBuffer = '';
    if (wordTimer) { clearTimeout(wordTimer); wordTimer = null; }
}

function flushWordBuffer() {
    resetWordBuffer();
}

function armWordTimer() {
    if (wordTimer) clearTimeout(wordTimer);
    wordTimer = setTimeout(resetWordBuffer, 650);
}

// Central single-entry dispatcher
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
    // 1. Instantly render the key to the screen
    insertRaw(rawKey);

    // 2. Read what is actually on the screen right behind your cursor
    let pos = screenInput.selectionStart;
    let textBeforeCursor = screenInput.value.slice(0, pos).toLowerCase();

    // 3. Check if the letters you just typed form a math command
    let allCommands = ACTION_WORDS.concat(SHIFT_WORDS);
    
    for (let cmd of allCommands) {
        if (textBeforeCursor.endsWith(cmd)) {
            // MATCH FOUND! 
            // First, delete the raw letters you just typed
            screenInput.value = screenInput.value.slice(0, pos - cmd.length) + screenInput.value.slice(pos);
            screenInput.setSelectionRange(pos - cmd.length, pos - cmd.length);
            
            // Then, execute the formatted command (inserts 'sin()' with cursor inside)
            executeWord(cmd);
            return; 
        }
    }
}

document.addEventListener('keydown', function (e) {
    // While powered off, only the "on" word (or the physical ON button) can wake it back up
    if (isOff) {
        if (e.key.length === 1 && /[a-z]/i.test(e.key)) {
            e.preventDefault();
            const L = e.key.toLowerCase();
            let tentative = wordBuffer + L;
            if ('on'.startsWith(tentative)) {
                wordBuffer = tentative;
                if (tentative === 'on') { systemAC(); resetWordBuffer(); }
                else armWordTimer();
            } else {
                resetWordBuffer();
            }
        }
        return;
    }
    
    // Let native browser shortcuts (copy/paste/select-all/refresh) through untouched
    if (e.ctrlKey || e.metaKey || e.altKey) {
        return;
    }

    let key = e.key;

    // --- RESTORED: Hardware Shift & Alpha Catchers ---
    if (key === 'Shift') { e.preventDefault(); flashButton('#btn-shift'); }
    if (key.toLowerCase() === 'a') { flashButton(`button[onclick*="(-)"]`); }
    
    // --- RESTORED: Hardware Custom Root Catcher ---
    if (key === '^') {
        e.preventDefault();
        if (wordBuffer) flushWordBuffer();
        
        if (typeof isShift !== 'undefined' && isShift) {
            input(' ˣ√ '); // Types the root symbol
            flashButton(`button[onclick*="ˣ√"]`);
        } else {
            input('^'); // Standard exponent
            flashButton(`button[onclick*="^"]`);
        }
        return;
    }

    if (key === 'ArrowLeft') { e.preventDefault(); flushWordBuffer(); moveLeft(); return; }
    if (key === 'ArrowRight') { e.preventDefault(); flushWordBuffer(); moveRight(); return; }
    if (key === 'ArrowUp') { e.preventDefault(); flushWordBuffer(); moveUp(); return; }
    if (key === 'ArrowDown') { e.preventDefault(); flushWordBuffer(); moveDown(); return; }
    if (key === 'Escape') { e.preventDefault(); resetWordBuffer(); flashButton('.btn-pink[onclick*="ac"]'); ac(); return; }
    if (key === 'Backspace') { e.preventDefault(); flushWordBuffer(); flashButton('.btn-pink[onclick*="del"]'); del(); return; }
    if (key === ' ') { 
    e.preventDefault(); 
    flushWordBuffer(); // Ensures any typing like 'sin' finishes first
    insertRaw(' ');    // Injects the space into your screen
    return; 
}
    if (key === 'Tab') { return; }

    if (e.shiftKey && (key === 'S' || key === 's')) { e.preventDefault(); resetWordBuffer(); flashButton('#btn-shift'); toggleShift(); return; }
    if (e.shiftKey && (key === 'A' || key === 'a')) { e.preventDefault(); resetWordBuffer(); toggleAlpha(); return; }

    // Updated Unified Enter Routing Channel
    if (key === 'Enter') {
        e.preventDefault();
        flushWordBuffer();
        let rawVal = screenInput.value.trim();

        // Check if the current command sequence is a Macro Store command
        if (checkAndSetMacro(rawVal, resDisp)) {
            screenInput.value = ""; // Clear input immediately upon successful store
            return; 
        }

        flashButton('button[onclick*="calculate"]');
        calculate();
        return;
    }

    if (/^[0-9.+\-*/()%_,=]$/.test(key)) {
        // 1. THIS IS MANDATORY: It stops the native browser typing completely!
        e.preventDefault(); 
        
        if (wordBuffer) flushWordBuffer();
        
        let btnSelector = `button[onclick*="input('${key}'"]`; 
        
        if (['+', '-', '*', '/'].includes(key)) {
            btnSelector = `button.btn-op[onclick*="input('${key}')"], button.btn-op[onclick*="input(' ${key} ')"]`;
        } else if (key === '=') {
            btnSelector = `button[onclick*="calculate"]`; 
        }
        
        flashButton(btnSelector);
        
        // 2. THIS IS MANDATORY: It pushes the physical key into the greedy input() engine!
        if (key === '=') {
            calculate();
        } else {
            input(key); 
        }
        
        setTimeout(() => { if (isSolverMode) triggerLiveSolver(); }, 15);
        return;
    }

    // Single-character 'x' variable always inserts immediately (common plot/solve variable)
    if (key.length === 1 && key.toLowerCase() === 'x' && !isAlpha) {
        e.preventDefault();
        if (wordBuffer) flushWordBuffer();
        
        // FIX: Manually trigger the flash for the dedicated 'x' key logic
        flashButton(`button[onclick*="input('x')"]`);
        
        insertRaw('x');
        setTimeout(() => { if (isSolverMode) triggerLiveSolver(); }, 15);
        return;
    }

    // Alpha-mode variable letters (A-F, M, X, Y, Z) map straight to the variable system
    if (isAlpha && key.length === 1 && VAR_LETTERS.includes(key.toUpperCase())) {
        e.preventDefault();
        input('', '', key.toUpperCase());
        return;
    }

    // Everything else alphabetic goes through the command word buffer
    if (key.length === 1 && /[a-z]/i.test(key)) {
        e.preventDefault();
        handleLetterKey(key);
        return;
    }
});

// --- DMS (Degrees, Minutes, Seconds) SMART TOGGLE ---
export function handleDMS() {
    if (isOff) return;

    // 1. If screen is clear but we have a previous answer, TOGGLE THE RESULT!
    if (screenInput.value === "" && typeof previousAnswer !== 'undefined' && previousAnswer !== null) {
        let val = parseFloat(previousAnswer);
        if (isNaN(val)) return;

        // If it's already showing DMS, toggle back to Decimal
        if (resDisp.innerText.includes('°') && resDisp.innerText.includes("'")) {
            resDisp.innerText = String(math.round(val, 10));
        } else {
            // Convert Decimal to DMS format
            let isNeg = val < 0;
            val = Math.abs(val);
            let d = Math.floor(val);
            let mFloat = (val - d) * 60;
            let m = Math.floor(mFloat);
            // Round seconds to 2 decimal places to prevent messy trailing numbers
            let s = Math.round((mFloat - m) * 60 * 100) / 100; 

            // Handle overflow rounding (e.g., 60 seconds becomes 1 minute)
            if (s >= 60) { s = 0; m++; }
            if (m >= 60) { m = 0; d++; }

            resDisp.innerText = `${isNeg ? '-' : ''}${d}° ${m}' ${s}"`;
        }
        return;
    }

    // 2. If the user is actively typing, just insert the degree symbol!
    input('°');
}
window.handleDMS = handleDMS; // Exposes it to the HTML




// --- SYSTEM CONTROLLERS (MODE, MEMORY, STO/RCL) ---
// (Note: pendingRCL and pendingSTO are already declared globally at the top of the file)

export function toggleRCL() {
    if (isOff) return;
    if (typeof isShift !== 'undefined' && isShift) {
        // SHIFT + RCL = STO (Store Mode)
        pendingSTO = true; 
        pendingRCL = false;
        resDisp.innerText = "STO: PRESS A VAR KEY";
    } else {
        // Standard RCL (Recall Mode)
        pendingRCL = true; 
        pendingSTO = false;
        resDisp.innerText = "RCL: PRESS A VAR KEY";
    }
    
    // Automatically engage Alpha mode so the next button press drops a variable
    isAlpha = true; 
    isShift = false; 
    
    // Check if function exists to prevent any potential scoping errors
    if (typeof updateModifierIndicators === 'function') {
        updateModifierIndicators();
    } else {
        // Fallback UI update if the function is out of scope
        document.getElementById('ind-alpha').style.visibility = 'visible';
        document.getElementById('ind-shift').style.visibility = 'hidden';
    }
}
window.toggleRCL = toggleRCL;

export function handleMode() {
    if (isOff) return;
    if (typeof isShift !== 'undefined' && isShift) {
        // SHIFT + MODE = CLR (Clear all variables!)
        if (typeof VAR_LETTERS !== 'undefined') VAR_LETTERS.forEach(v => varScope[v] = 0);
        ['M1', 'M2', 'M3'].forEach(m => varScope[m] = 0);
        resDisp.innerText = "Memory Cleared";
        if (typeof toggleShift === 'function') toggleShift();
    } else {
        // Standard MODE tap (Cycles modes, or just resets screen)
        resDisp.innerText = "COMP MODE";
    }
    
    // Smoothly wipe the message after 1 second
    setTimeout(() => { 
        if (resDisp.innerText === "Memory Cleared" || resDisp.innerText === "COMP MODE") {
            resDisp.innerText = typeof previousAnswer !== 'undefined' ? String(previousAnswer) : "0"; 
        }
    }, 1200);
}
window.handleMode = handleMode;

export function handleMemory() {
    if (isOff) return;
    
    // If there is an equation typed, calculate it FIRST before saving!
    if (screenInput.value.trim() !== "") {
        calculate(); 
    }
    
    let val = parseFloat(previousAnswer) || 0;
    varScope['M'] = (varScope['M'] || 0);

    if (typeof isShift !== 'undefined' && isShift) {
        // SHIFT + M+ = M- (Subtracts from memory)
        varScope['M'] -= val; 
        if (typeof toggleShift === 'function') toggleShift();
    } else {
        // Standard M+ (Adds to memory)
        varScope['M'] += val; 
    }
    
    // Print the global memory buffer to the screen
    resDisp.innerText = `M = ${varScope['M']}`;
    screenInput.value = ""; // Clear input for the next equation
}
window.handleMemory = handleMemory;

// --- NATIVE FULLSCREEN CONTROLLER ---
export function toggleFullScreenApp() {

    if (window.innerWidth >= 768) return;

    const calc = document.querySelector('.calculator');
    const fsBtn = document.getElementById('fs-btn');
    
    if (!document.fullscreenElement) {
        // 1. Ask the browser to hide the UI (URL bar, battery, etc.)
        if (document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen();
        } else if (document.documentElement.webkitRequestFullscreen) { /* Safari */
            document.documentElement.webkitRequestFullscreen();
        }
        
        // 2. Snap the calculator chassis to the screen edges
        calc.classList.add('fullscreen-active');
        
        // 3. Swap icon to "Minimize" (Red)
        fsBtn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-red)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"></path></svg>`;
    } else {
        // 1. Exit browser fullscreen
        if (document.exitFullscreen) {
            document.exitFullscreen();
        } else if (document.webkitExitFullscreen) { /* Safari */
            document.webkitExitFullscreen();
        }
        
        // 2. Restore normal floating calculator UI
        calc.classList.remove('fullscreen-active');
        
        // 3. Swap icon to "Expand" (Cyan)
        fsBtn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"></path></svg>`;
    }
}
window.toggleFullScreenApp = toggleFullScreenApp;

// Failsafe: If the user presses the 'Escape' key on a keyboard or swipes back to exit fullscreen natively, 
// this ensures our CSS and Icons stay perfectly synced.
document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) {
        document.querySelector('.calculator').classList.remove('fullscreen-active');
        document.getElementById('fs-btn').innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cyan)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"></path></svg>`;
    }
});

// --- ZERO-LATENCY IOS CLICK SOUND ENGINE ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playPremiumClick() {
    // Resume audio context if the browser suspended it
    if (audioCtx.state === 'suspended') audioCtx.resume();
    
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    // "Sine" wave provides a clean, dull thud just like physical plastic
    oscillator.type = 'sine';
    
    // Start pitch high, drop it instantly to simulate a mechanical switch
    oscillator.frequency.setValueAtTime(600, audioCtx.currentTime); 
    oscillator.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.03);
    
    // Volume curve: sharp start, quick fade out so it doesn't ring
    gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime); 
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.03);
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.03);
}

// --- GLOBAL BUTTON CLICK/TOUCH FLASH BINDER ---
document.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('pointerdown', () => {
        // Instantly adds the premium active-press flash effect to any button pressed
        btn.classList.add('active-press');
        setTimeout(() => {
            btn.classList.remove('active-press');
        }, 120);
    });
});