// --- LIVE EQUATION SOLVER MODULE ---
let isSolverMode = false;

function toggleSolverMode(btnElement) {
    if (isOff) return;
    
    const indConv = document.getElementById('ind-conv');
    const indMath = document.getElementById('ind-math');

    // Toggle the mode state
    isSolverMode = !isSolverMode;

    // Turn off converter mode if it was active
    activeConverter = null;

    // Reset toolbar button active classes
    document.querySelectorAll('.tool-btn').forEach(btn => btn.classList.remove('active-tool'));

    if (isSolverMode) {
        btnElement.classList.add('active-tool');
        if (indMath) indMath.style.display = 'inline-block';
        indConv.style.display = 'inline-block';
        indConv.innerText = "SOLVE FOR X";
        indConv.style.color = "var(--accent-red)"; // Distinct color for solver mode
    } else {
        indMath.style.display = 'inline-block';
        indConv.style.display = 'none';
    }

    liveSolverUpdate();
    if (typeof focusScreenIfDesktop === 'function') focusScreenIfDesktop();
    else screenInput.focus();
}

function liveSolverUpdate() {
    if (!isSolverMode) return;
    
    let expr = screenInput.value.trim();
    if (expr === "") {
        resDisp.innerText = "0";
        return;
    }

    // Standardize the equation format to ax^2 + bx + c = 0
    // If the user types "x^2 + 5x = -6", rewrite it internally to "x^2 + 5x + 6 = 0"
    if (expr.includes('=')) {
        let sides = expr.split('=');
        if (sides.length > 2) {
            resDisp.innerText = "_";
            return;
        }
        let leftSide = sides[0].trim();
        let rightSide = sides[1].trim();
        if (leftSide === "") {
            resDisp.innerText = "_";
            return;
        }
        if (rightSide !== "0" && rightSide !== "") {
            expr = `(${leftSide}) - (${rightSide})`;
        } else {
            expr = leftSide;
        }
    }

    try {
        if (typeof validateMathExpression === 'function') validateMathExpression(expr);
        // Clean mathematical implicit multiplication (e.g., 5x -> 5*x, )( -> )*(, x( -> x*()
        let processedExpr = expr
            .replace(/(\d+)\s*x/gi, '$1*x')
            .replace(/\)\s*\(/g, ')*(')
            .replace(/x\s*\(/gi, 'x*(')
            .replace(/\)\s*x/gi, ')*x')
            .replace(/(^|[+\-*/(])\s*-\s*x\b/gi, '$1(-1)*x');

        // Compile the equation with math.js to find the polynomial coefficients
        const node = math.parse(processedExpr);
        let rat;
        try {
            rat = math.rationalize(node, {}, true);
        } catch (err) {
            const simplified = math.simplify(node);
            rat = math.rationalize(simplified, {}, true);
        }
        const coeffs = rat.coefficients;

        if (coeffs.length === 0) {
            const constVal = Number(rat.expression.evaluate({ x: 0 }));
            resDisp.innerText = Math.abs(constVal) < 1e-12 ? "Infinite solutions" : "No solution";
        } else if (coeffs.length === 1) {
            resDisp.innerText = Math.abs(coeffs[0]) < 1e-12 ? "Infinite solutions" : "No solution";
        } else if (coeffs.length === 2) {
            // Linear Equation: c + bx = 0 -> x = -c/b
            let c = coeffs[0];
            let b = coeffs[1];
            if (Math.abs(b) < 1e-12) {
                resDisp.innerText = Math.abs(c) < 1e-12 ? "Infinite solutions" : "No solution";
                return;
            }
            let x = -c / b;
            if (Math.abs(x) < 1e-12) x = 0;
            resDisp.innerText = `x = ${math.format(x, {precision: 6})}`;
        } 
        else if (coeffs.length === 3) {
            // Quadratic Equation: c + bx + ax^2 = 0
            let c = coeffs[0];
            let b = coeffs[1];
            let a = coeffs[2];

            // Quadratic formula: (-b ± sqrt(b^2 - 4ac)) / 2a
            let discriminant = (b * b) - (4 * a * c);

            if (discriminant < 0) {
                // Complex / Imaginary roots (always positive imaginary magnitude)
                let realPart = -b / (2 * a);
                if (Math.abs(realPart) < 1e-12) realPart = 0;
                let imagPart = Math.sqrt(-discriminant) / Math.abs(2 * a);
                resDisp.innerText = `x = ${realPart.toFixed(3)} ± ${imagPart.toFixed(3)}i`;
            } else if (discriminant === 0) {
                // One repeated real root
                let x = -b / (2 * a);
                if (Math.abs(x) < 1e-12) x = 0;
                resDisp.innerText = `x = ${math.format(x, {precision: 6})}`;
            } else {
                // Two distinct real roots
                let x1 = (-b + Math.sqrt(discriminant)) / (2 * a);
                let x2 = (-b - Math.sqrt(discriminant)) / (2 * a);
                if (Math.abs(x1) < 1e-12) x1 = 0;
                if (Math.abs(x2) < 1e-12) x2 = 0;
                resDisp.innerText = `x = ${math.format(x1, {precision: 4})}, ${math.format(x2, {precision: 4})}`;
            }
        } else {
            resDisp.innerText = "Degree too high";
        }
    } catch (e) {
        // Suppress parsing feedback text while typing incomplete expressions
        resDisp.innerText = "_";
    }
}