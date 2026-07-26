// --- ISOLATED SUBSYSTEM MODULE ENGINE ---

export let macroScope = { m1: "", m2: "", m3: "" };

/**
 * Sets macro values when hitting ENTER on a number sequence (e.g., "125m1" + ENTER)
 * @param {string} expr - Current text in the screen input
 * @param {HTMLElement} displayEl - Status display element for messages
 * @returns {boolean} True if a setting sequence was captured and executed
 */

export function checkAndSetMacro(expr, displayEl) {
    let match = expr.trim().match(/^(\d+)(m1|m2|m3)$/i);
    if (match) { 
        let digits = match[1];
        let target = match[2].toLowerCase();
        macroScope[target] = digits;
        displayEl.innerText = `${target.toUpperCase()} IS SET`;
        return true;
    }
    return false;
}

/**
 * Swaps custom active macro labels for their cached number definitions
 */
export function expandMacroScope(expr) {
    let processed = expr;
    Object.keys(macroScope).forEach(key => {
        let regex = new RegExp(key, 'gi');
        // FIX: Makes the scan case-insensitive so it catches both 'M1' and 'm1'
        if (processed.toLowerCase().includes(key.toLowerCase()) && macroScope[key] !== "") {
            processed = processed.replace(regex, `(${macroScope[key]})`);
        }
    });
    return processed;
}

/**
 * High-Precision 2D functional plotter with Interactive Axis Markings
 */
export function plotGraph(expr, canvas, resDisplay, translationCallback) {
    if (!expr.toLowerCase().includes('x')) {
        resDisplay.innerText = "PLOT REQUIRES 'X'";
        canvas.parentElement.style.display = 'none'; // Target the wrapper
        return false;
    }
    
    if (canvas.parentElement.style.display !== 'block') {
        canvas.dataset.zoom = "1";
    }
    canvas.parentElement.style.display = 'block'; 
    
    // --- 1. INITIALIZE INTERACTIVITY ---
    if (canvas.dataset.interactivityBound !== "true") {
        canvas.dataset.interactivityBound = "true";
        
        canvas.addEventListener('wheel', (e) => {
            e.preventDefault(); 
            let currentZoom = parseFloat(canvas.dataset.zoom || 1);
            let zoomFactor = e.deltaY < 0 ? 1.15 : 0.85; 
            canvas.dataset.zoom = Math.max(0.05, Math.min(currentZoom * zoomFactor, 100));
            plotGraph(canvas.dataset.lastExpr, canvas, resDisplay, translationCallback); 
        }, { passive: false });

        let initialDistance = 0, initialZoom = 1;
        canvas.addEventListener('touchstart', (e) => {
            if (e.touches.length === 2) {
                e.preventDefault();
                let dx = e.touches[0].clientX - e.touches[1].clientX;
                let dy = e.touches[0].clientY - e.touches[1].clientY;
                initialDistance = Math.sqrt(dx * dx + dy * dy);
                initialZoom = parseFloat(canvas.dataset.zoom || 1);
            }
        }, { passive: false });

        canvas.addEventListener('touchmove', (e) => {
            if (e.touches.length === 2 && initialDistance > 0) {
                e.preventDefault();
                let dx = e.touches[0].clientX - e.touches[1].clientX;
                let dy = e.touches[0].clientY - e.touches[1].clientY;
                let scale = Math.sqrt(dx * dx + dy * dy) / initialDistance;
                canvas.dataset.zoom = Math.max(0.05, Math.min(initialZoom * scale, 100));
                plotGraph(canvas.dataset.lastExpr, canvas, resDisplay, translationCallback);
            }
        }, { passive: false });

        canvas.addEventListener('touchend', (e) => { if (e.touches.length < 2) initialDistance = 0; });
    }

    canvas.dataset.lastExpr = expr;

    // --- 2. SETUP CANVAS ---
    const ctx = canvas.getContext('2d');
    let w = canvas.offsetWidth;
    let h = canvas.offsetHeight;
    
    const dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);
    
    // --- 3. CALCULATE COORDINATES & SCALING ---
    let hasTrig = /(sin|cos|tan)/i.test(expr);
    let rangeX = hasTrig ? 360 : 40; 
    let rangeY = hasTrig ? 4 : 40; 
    
    let currentZoom = parseFloat(canvas.dataset.zoom || 1);
    let scaleX = w / (rangeX / currentZoom); 
    let scaleY = h / (rangeY / currentZoom); 

    // Draw Axis lines grids
    ctx.strokeStyle = "rgba(0, 229, 255, 0.3)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
    ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h);
    ctx.stroke();

    // --- 4. DRAW AXIS MARKINGS (IF ENABLED BY BUTTON) ---
    if (canvas.dataset.marking === "true") {
        ctx.fillStyle = "rgba(0, 229, 255, 0.9)";
        ctx.font = "11px 'Open Sans'";
        let xMax = (rangeX / currentZoom) / 2;
        let yMax = (rangeY / currentZoom) / 2;

        // Custom Pi Formatter: Translates degree bounds into clean Pi fractions
        function formatXLabel(val) {
            if (!hasTrig) return val.toFixed(1); // Standard decimals for Algebra
            if (val === 0) return "0";
            
            let piFraction = val / 180;
            let absPi = Math.abs(piFraction);
            let sign = piFraction < 0 ? "-" : "";
            
            // Clean fractions for standard zoom levels
            if (absPi === 1) return sign + "π";
            if (absPi === 0.5) return sign + "π/2";
            if (absPi === 1.5) return sign + "3π/2";
            if (absPi === 2) return sign + "2π";
            
            // Fallback for custom zoom levels (e.g., "0.83π")
            let rounded = parseFloat(piFraction.toFixed(2));
            if (rounded === 1) return sign + "π";
            if (rounded === -1) return "-π";
            return rounded + "π";
        }

        // X-Axis Labels (Uses Pi if Trig, Decimals if Algebra)
        ctx.textAlign = "center"; ctx.textBaseline = "top";
        ctx.fillText("0", w/2 - 8, h/2 + 5);
        ctx.fillText(formatXLabel(xMax), w - 25, h/2 + 5); 
        ctx.fillText(formatXLabel(-xMax), 25, h/2 + 5);  

        // Y-Axis Labels (Always Decimals, represents Amplitude)
        ctx.textAlign = "right"; ctx.textBaseline = "middle";
        ctx.fillText(yMax.toFixed(1), w/2 - 5, 15);     
        ctx.fillText((-yMax).toFixed(1), w/2 - 5, h - 15); 
    }

    // --- 5. RENDER MATH PATH ---
    ctx.strokeStyle = "#00e5ff";
    ctx.lineWidth = 1.5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();

    let compiled;
    try {
        let safeExpr = expr;
        let open = (safeExpr.match(/\(/g) || []).length;
        let close = (safeExpr.match(/\)/g) || []).length;
        while (open > close) { safeExpr += ')'; close++; }
        
        let formattedString = translationCallback(safeExpr);
        compiled = math.compile(formattedString);
    } catch(e) {
        resDisplay.innerText = "AWAITING VALID EQUATION...";
        return true; 
    }
    
    let step = 0.25; 
    let firstPoint = true;
    let lastY = null;

    for (let px = 0; px <= w; px += step) {
        let x = (px - w / 2) / scaleX;
        try {
            let y = compiled.evaluate({ x: x });
            
            if (y && y.isComplex) { firstPoint = true; continue; }
            if (typeof y !== 'number' || isNaN(y) || !isFinite(y)) { firstPoint = true; continue; }

            let py = h / 2 - (y * scaleY);
            
            let asymptoteThreshold = 50 * currentZoom; 
            if (lastY !== null && Math.abs(y - lastY) > asymptoteThreshold) {
                firstPoint = true;
            }
            
            if (firstPoint) {
                ctx.moveTo(px, py);
                firstPoint = false;
            } else {
                ctx.lineTo(px, py);
            }
            lastY = y;
        } catch (e) {
            firstPoint = true;
        }
    }
    ctx.stroke();
    
    resDisplay.innerText = "GRAPHING LIVE";
    return true;
}

/**
 * Polynomial equation automatic parser solver logic
 */
export function solveEquation(expr, resDisplay, translationCallback) {
    let cleanExpr = expr.trim();
    if (!cleanExpr) { resDisplay.innerText = "0"; return; }
    
    if (cleanExpr.includes('=')) {
        let sides = cleanExpr.split('=');
        cleanExpr = `(${sides[0]}) - (${sides[1]})`;
    }
    
    try {
        let standardString = translationCallback(cleanExpr).replace(/(\d+)x/gi, '$1*x');
        const node = math.parse(standardString);
        const coeffs = math.rationalize(math.simplify(node), {}, true).coefficients;
        
        if (coeffs.length === 2) {
            resDisplay.innerText = `x = ${math.format(-coeffs[0] / coeffs[1], { precision: 6 })}`;
        } else if (coeffs.length === 3) {
            let c = coeffs[0], b = coeffs[1], a = coeffs[2];
            let disc = (b * b) - (4 * a * c);
            if (disc < 0) {
                resDisplay.innerText = `x = ${(-b / (2 * a)).toFixed(3)} ± ${(Math.sqrt(-disc) / (2 * a)).toFixed(3)}i`;
            } else {
                let x1 = (-b + Math.sqrt(disc)) / (2 * a);
                let x2 = (-b - Math.sqrt(disc)) / (2 * a);
                resDisplay.innerText = `x = ${math.format(x1, { precision: 4 })}, ${math.format(x2, { precision: 4 })}`;
            }
        } else {
            resDisplay.innerText = "Degree > 2";
        }
    } catch (e) {
        resDisplay.innerText = "_";
    }
}