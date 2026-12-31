/* ============================================================
   LIVE 3D GOVERNANCE ENGINE & INTERACTIVE DEPTH CONTROLLER
   Zero-dependency real-time 3D perspective projection & tilt
   ============================================================ */

(function () {
    "use strict";

    // Respect reduced motion preference
    const prefersReducedMotion =
        window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let pointerX = 0;
    let pointerY = 0;
    let targetPointerX = 0;
    let targetPointerY = 0;

    window.addEventListener(
        "mousemove",
        function (e) {
            targetPointerX = (e.clientX / window.innerWidth - 0.5) * 2;
            targetPointerY = (e.clientY / window.innerHeight - 0.5) * 2;
        },
        { passive: true }
    );

    // ========================================================
    // 1. AMBIENT 3D PERSPECTIVE MESH (#bg3dCanvas)
    // ========================================================

    function initBackground3D() {
        const canvas = document.getElementById("bg3dCanvas");
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        let width = 0;
        let height = 0;
        let dpr = Math.min(window.devicePixelRatio || 1, 2);

        function resize() {
            width = window.innerWidth;
            height = window.innerHeight;
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = width * dpr;
            canvas.height = height * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        resize();
        window.addEventListener("resize", resize);

        const NODE_COUNT = 46;
        const nodes = [];
        for (let i = 0; i < NODE_COUNT; i++) {
            nodes.push({
                x: (Math.random() - 0.5) * 1400,
                y: (Math.random() - 0.5) * 900,
                z: Math.random() * 900 + 120,
                vx: (Math.random() - 0.5) * 0.35,
                vy: (Math.random() - 0.5) * 0.35,
                vz: (Math.random() - 0.5) * 0.45,
                r: Math.random() * 1.8 + 1.2
            });
        }

        function renderBg() {
            ctx.clearRect(0, 0, width, height);

            pointerX += (targetPointerX - pointerX) * 0.04;
            pointerY += (targetPointerY - pointerY) * 0.04;

            const fov = 560;
            const cx = width * 0.5 - pointerX * 36;
            const cy = height * 0.5 - pointerY * 24;

            const projected = [];

            for (let i = 0; i < nodes.length; i++) {
                const n = nodes[i];
                if (!prefersReducedMotion) {
                    n.x += n.vx;
                    n.y += n.vy;
                    n.z += n.vz;
                    if (n.x > 750 || n.x < -750) n.vx *= -1;
                    if (n.y > 500 || n.y < -500) n.vy *= -1;
                    if (n.z > 1050 || n.z < 100) n.vz *= -1;
                }

                const scale = fov / (fov + n.z);
                const sx = cx + n.x * scale;
                const sy = cy + n.y * scale;

                projected.push({ sx, sy, scale, z: n.z, r: n.r });
            }

            // Draw depth-attenuated edges
            for (let i = 0; i < projected.length; i++) {
                const a = projected[i];
                for (let j = i + 1; j < projected.length; j++) {
                    const b = projected[j];
                    const dx = a.sx - b.sx;
                    const dy = a.sy - b.sy;
                    const distSq = dx * dx + dy * dy;
                    if (distSq < 26000) {
                        const alpha = (1 - distSq / 26000) * 0.22 * Math.min(a.scale, b.scale);
                        ctx.strokeStyle = "rgba(20, 184, 166, " + alpha.toFixed(3) + ")";
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        ctx.moveTo(a.sx, a.sy);
                        ctx.lineTo(b.sx, b.sy);
                        ctx.stroke();
                    }
                }
            }

            // Draw nodes
            for (let i = 0; i < projected.length; i++) {
                const p = projected[i];
                const alpha = Math.min(0.85, 0.2 + p.scale * 0.65);
                ctx.fillStyle = i % 5 === 0
                    ? "rgba(56, 189, 248, " + alpha.toFixed(3) + ")"
                    : "rgba(20, 184, 166, " + alpha.toFixed(3) + ")";
                ctx.beginPath();
                ctx.arc(p.sx, p.sy, Math.max(1, p.r * p.scale * 1.4), 0, Math.PI * 2);
                ctx.fill();
            }

            requestAnimationFrame(renderBg);
        }

        requestAnimationFrame(renderBg);
    }

    // ========================================================
    // 2. LIVE 3D GOVERNANCE CORE (#telemetry3dCanvas)
    // ========================================================

    function initTelemetryCore3D() {
        const canvas = document.getElementById("telemetry3dCanvas");
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const W = 340;
        const H = 170;
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        // Fibonacci sphere vertices for 3D governance core
        const COUNT = 38;
        const points = [];
        const goldenAngle = Math.PI * (3 - Math.sqrt(5));
        for (let i = 0; i < COUNT; i++) {
            const y = 1 - (i / (COUNT - 1)) * 2;
            const radius = Math.sqrt(1 - y * y);
            const theta = goldenAngle * i;
            points.push({
                x: Math.cos(theta) * radius,
                y: y,
                z: Math.sin(theta) * radius,
                type: i % 9 === 0 ? "warn" : i % 13 === 0 ? "danger" : "safe"
            });
        }

        let angleY = 0;
        let angleX = 0.28;
        let hoverBoost = 0;

        canvas.addEventListener("mouseenter", function () {
            hoverBoost = 1;
        });
        canvas.addEventListener("mouseleave", function () {
            hoverBoost = 0;
        });

        function projectPoint(pt, r, rotY, rotX) {
            const cosY = Math.cos(rotY);
            const sinY = Math.sin(rotY);
            const cosX = Math.cos(rotX);
            const sinX = Math.sin(rotX);

            const x1 = pt.x * cosY - pt.z * sinY;
            const z1 = pt.z * cosY + pt.x * sinY;
            const y2 = pt.y * cosX - z1 * sinX;
            const z2 = z1 * cosX + pt.y * sinX;

            const fov = 3.2;
            const scale = fov / (fov - z2);
            return {
                sx: W * 0.5 + x1 * r * scale,
                sy: H * 0.5 + y2 * r * scale,
                z: z2,
                scale: scale,
                type: pt.type
            };
        }

        function drawCore(now) {
            ctx.clearRect(0, 0, W, H);

            if (!prefersReducedMotion) {
                angleY += 0.008 + hoverBoost * 0.012;
                angleX = 0.26 + Math.sin(now * 0.0007) * 0.12 + pointerY * 0.15;
            }

            const R = 56;

            // Orbiting policy rings
            for (let ring = 0; ring < 2; ring++) {
                ctx.beginPath();
                const tilt = ring === 0 ? 0.38 : -0.45;
                const rRot = angleY * (ring === 0 ? 1.2 : -0.9);
                for (let s = 0; s <= 48; s++) {
                    const a = (s / 48) * Math.PI * 2;
                    const rx = Math.cos(a) * 1.26;
                    const rz = Math.sin(a) * 1.26;
                    const ry = Math.sin(a + rRot) * tilt;
                    const p = projectPoint({ x: rx, y: ry, z: rz, type: "safe" }, R, angleY * 0.3, angleX);
                    if (s === 0) ctx.moveTo(p.sx, p.sy);
                    else ctx.lineTo(p.sx, p.sy);
                }
                ctx.strokeStyle = ring === 0
                    ? "rgba(20, 184, 166, 0.28)"
                    : "rgba(56, 189, 248, 0.22)";
                ctx.lineWidth = 1.1;
                ctx.stroke();
            }

            const proj = points.map(function (pt) {
                return projectPoint(pt, R, angleY, angleX);
            });

            // Connect neighboring 3D sphere nodes
            for (let i = 0; i < proj.length; i++) {
                for (let j = i + 1; j < proj.length; j++) {
                    const dx = proj[i].sx - proj[j].sx;
                    const dy = proj[i].sy - proj[j].sy;
                    const d2 = dx * dx + dy * dy;
                    if (d2 < 1250) {
                        const depthAlpha = ((proj[i].z + proj[j].z) * 0.25 + 0.55) * 0.34;
                        ctx.strokeStyle = "rgba(20, 184, 166, " + Math.max(0.04, depthAlpha).toFixed(3) + ")";
                        ctx.lineWidth = 0.9;
                        ctx.beginPath();
                        ctx.moveTo(proj[i].sx, proj[i].sy);
                        ctx.lineTo(proj[j].sx, proj[j].sy);
                        ctx.stroke();
                    }
                }
            }

            // Sort back-to-front for true 3D occlusion
            proj.sort(function (a, b) {
                return a.z - b.z;
            });

            for (let i = 0; i < proj.length; i++) {
                const p = proj[i];
                const alpha = Math.max(0.2, Math.min(1, (p.z + 1.2) / 2.2));
                let color = "rgba(20, 184, 166, " + alpha.toFixed(3) + ")";
                if (p.type === "warn") color = "rgba(245, 158, 11, " + alpha.toFixed(3) + ")";
                if (p.type === "danger") color = "rgba(239, 68, 68, " + alpha.toFixed(3) + ")";

                ctx.fillStyle = color;
                ctx.beginPath();
                ctx.arc(p.sx, p.sy, 2.1 * p.scale, 0, Math.PI * 2);
                ctx.fill();
            }

            requestAnimationFrame(drawCore);
        }

        requestAnimationFrame(drawCore);
    }

    // ========================================================
    // 3. INTERACTIVE 3D TILT & SPECULAR SHEEN ON CARDS
    // ========================================================

    function init3DCardTilt() {
        if (prefersReducedMotion) return;

        const TILT_SELECTOR = ".stat-card, .confusion-card, .evaluation-metric, .approval-summary-card";
        let activeCard = null;

        document.addEventListener(
            "mousemove",
            function (e) {
                const card = e.target.closest ? e.target.closest(TILT_SELECTOR) : null;

                if (activeCard && activeCard !== card) {
                    activeCard.style.setProperty("--rx", "0deg");
                    activeCard.style.setProperty("--ry", "0deg");
                }

                if (!card) {
                    activeCard = null;
                    return;
                }

                activeCard = card;
                const rect = card.getBoundingClientRect();
                const x = (e.clientX - rect.left) / rect.width;
                const y = (e.clientY - rect.top) / rect.height;

                const rx = (0.5 - y) * 7;
                const ry = (x - 0.5) * 9;

                card.style.setProperty("--rx", rx.toFixed(2) + "deg");
                card.style.setProperty("--ry", ry.toFixed(2) + "deg");
                card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
                card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
            },
            { passive: true }
        );

        document.addEventListener("mouseleave", function () {
            if (activeCard) {
                activeCard.style.setProperty("--rx", "0deg");
                activeCard.style.setProperty("--ry", "0deg");
                activeCard = null;
            }
        });
    }

    // Boot on DOM ready
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", function () {
            initBackground3D();
            initTelemetryCore3D();
            init3DCardTilt();
        });
    } else {
        initBackground3D();
        initTelemetryCore3D();
        init3DCardTilt();
    }
})();
