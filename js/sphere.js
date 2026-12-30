/* Desk Buddy: a turning sphere of the desk computer's 31 screens.
   In its box on the board the sphere turns slowly and grows a little
   under the pointer. A click opens it over the whole window, where it
   can be turned and zoomed. A chosen screen stays part of the sphere:
   the sphere turns until it faces front, and it grows where it is.

   One canvas serves both: it is lent to the dialog while that is open.
   Opening is drawn, not laid out: the dialog is uncovered from the box
   outward while the sphere moves from the box's middle to the window's.
   On the way the sphere turns, and its screens lift off it and settle
   again one after another; the other boxes step back, and the words
   arrive last.
   The screens themselves (js/desk-buddy-screens.js) and their fonts are
   fetched only when the box comes near.
   Seven of the screens are glass shapes, filmed in advance because glass is
   too heavy to draw live. One video holds all seven side by side for the
   sphere; the chosen one plays from its own, sharper video. */
(function () {
    var box = document.querySelector('.orb'), sheet = document.querySelector('.orb-sheet');
    if (!box || !sheet || !sheet.showModal || !('IntersectionObserver' in window)) return;
    var opener = box.querySelector('.orb-open'), stage = sheet.querySelector('.orb-stage');
    var note = sheet.querySelector('.orb-note'), title = note.firstElementChild, line = note.lastElementChild;
    var words = [title.textContent, line.textContent];
    var calm = matchMedia('(prefers-reduced-motion: reduce)');
    var FONTS = 'https://fonts.googleapis.com/css2?family=Inter:wght@100;200;300;400;500;600;700;800;900&family=JetBrains+Mono:wght@100;400;500&family=VT323&family=Jost:wght@200;300;400;500;700&family=Unbounded:wght@600;700&family=Archivo+Narrow:wght@700&family=Gabarito:wght@400;500&display=swap';
    /* Order on the sphere, so that neighbours come from different sets and no two glass ones touch. */
    var ABOUT = {
F1: ['Breathe', 'The green core swells with each breath. The waves draw further as the sit goes on.'],
        A1: ['Halftone weather', 'A halftone cloud drifts and shimmers.'],
        'prism-mobius': ['Prism Möbius', 'Glass panels slide along a ribbon with a half twist while the ribbon turns.'],
        C1: ['Word clock', 'The time in words.'],
        H1: ['Pixel weather', 'A lime blob that slowly wriggles.'],
        'water-orb': ['Water orb', 'A drop of water that never settles.'],
        F2: ['Focus rings', 'Six rings of dashes fill, each from its own starting point.'],
        A2: ['Two clocks', 'Seoul on top, Los Angeles below.'],
        C2: ['Giant hour', 'A cropped orange hour drifts.'],
        H2: ['Pixel time', 'A dark blob around the live time.'],
        F3: ['Calm pulse', 'The color field beats like a slow heart while ticks walk around the edge.'],
        A3: ['Dot watch', 'Dot digits rebuild when the minute turns.'],
        'prism-orbit': ['Prism orbit', 'Glass rings spin against each other while the whole tumbles like a gyroscope.'],
        C3: ['Vertical date', 'Light passes down the tall weekday.'],
        H5: ['Status chips', 'Word chips pop in to build a sentence.'],
        F4: ['Rising tide', 'Blue light spreads up from the bottom. How far it glows shows the time.'],
        A5: ['Sunrise and sunset', 'A 24-hour sun dial.'],
        'soft-cube': ['Soft cube', 'Eight soft glass blocks turn on one corner.'],
        C4: ['Weekday', 'Two giant staggered lines.'],
        H6: ['Bar clock', 'Bars wipe open to spell the time.'],
        F5: ['Bloom cells', 'One droplet divides like a cell, again and again.'],
        'crystal-bloom': ['Crystal bloom', 'Glass petals overlap, bending and splitting the light.'],
        A6: ['World clocks', 'Los Angeles, Seoul and London on navy, red and yellow.'],
        G5: ['Dot bloom', 'Warm dots switch on from the center outward.'],
        'living-cell': ['Living cell', 'A milky core drifts inside a rippling clear wall.'],
        A7: ['Big hour', 'A big hour with the next sunrise or sunset.'],
        F8: ['Release light', 'Forty light tubes ripple in place.'],
        D2: ['Terminal', 'A status command types itself out.'],
        'capsule-star': ['Capsule star', 'Glass rods grow and shrink as if breathing.'],
        G6: ['Growing lines', 'Thin lines grow up from the floor like grass.'],
        E3: ['Year progress', 'One dot per day. Today pulses red.']
    };
    /* The glass screens, in their order in the shared video: rows of four, each 336 by 392. */
    var GLASS = ['prism-mobius', 'prism-orbit', 'capsule-star', 'crystal-bloom', 'soft-cube', 'living-cell', 'water-orb'];
    var COUNT = 96, MIN = 0.7, MAX = 5;
    var CARD = 0.2, PICKED = 0.5;             /* a screen's width, against the sphere's radius */
    var cv = document.createElement('canvas'), ctx = cv.getContext('2d');
    var screens = [], points = [], ready = false, asked = false, near = false;
    var W = 0, H = 0, D = 1;                  /* canvas size in CSS pixels, and its density */
    var turn = 0, tilt = -0.25, vTurn = 0, vTilt = 0, zoom = 1, zoomTo = 1;
    var speed = { turn: 0, tilt: 0, lift: 0, grow: 0, zoom: 0 }; /* of the moves made by glide() */
    var OPEN = 1.05, CLOSE = 0.8;             /* seconds */
    var grow = 0, wide = 0, goal = 0, from = null; /* wide: 0 in the box, 1 over the window */
    var clock = calm.matches ? 10 : 0, last = 0, queued = 0, beat = 0;
    var mouse = null, hit = -1, over = false;
    var pick = -1, lift = 0, close = document.createElement('canvas'); /* the chosen screen; how far the rest have faded */

    function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
    function mix(a, b, k) { return a + (b - a) * k; }
    /* Moves x toward a goal like a spring without bounce: it gathers speed
       and slows down, and a change of goal on the way never jerks. */
    function glide(name, x, to, pace, dt) {
        if (calm.matches) { speed[name] = 0; return to; }
        var d = x - to, j = (speed[name] + pace * d) * dt, e = Math.exp(-pace * dt);
        speed[name] = (speed[name] - pace * j) * e;
        return to + (d + j) * e;
    }
    /* Slow to leave, long to settle. */
    function ease(w) { w = Math.pow(w, 0.8); return w * w * w * (w * (6 * w - 15) + 10); }

    /* ---------- The glass screens ---------- */
    var still = new Image(), reel = film(), sharp = film(), sharpId = '', refused = false;
    function film() {
        var v = document.createElement('video');
        v.muted = v.loop = v.playsInline = true;
        v.preload = 'auto';
        return v;
    }
    function play(v) {
        if (!calm.matches && !refused && v.paused && v.src) v.play().catch(function (e) { if (e.name === 'NotAllowedError') refused = true; });
    }
    function glass(id) {
        var n = GLASS.indexOf(id), x = n % 4 * 336, y = (n >> 2) * 392;
        return function (c) {
            if (id === sharpId && c.canvas === close && sharp.readyState > 1 && !sharp.seeking) { c.drawImage(sharp, 0, 0, 240, 280); return; }
            var from = reel.readyState > 1 ? reel : still.complete && still.naturalWidth ? still : null;
            /* One pixel in from the edge, so that a neighbour never shows. */
            if (from) c.drawImage(from, x + 1, y + 1, 334, 390, 0, 0, 240, 280);
            else { c.fillStyle = '#000'; c.fillRect(0, 0, 240, 280); }
        };
    }
    /* The sharper video joins at the moment the shared one is showing. */
    function sharpen(id) {
        if (calm.matches || id === sharpId || (id && GLASS.indexOf(id) < 0)) return;
        sharpId = id;
        sharp.pause();
        if (id) sharp.src = box.dataset.glass + id + '.mp4?v=1'; else sharp.removeAttribute('src');
        sharp.load();
    }
    sharp.addEventListener('loadedmetadata', function () { sharp.currentTime = reel.currentTime; play(sharp); });

    /* ---------- Getting ready ---------- */
    function load() {
        if (asked) return;
        asked = true;
        var css = document.createElement('link');
        css.rel = 'stylesheet';
        css.href = FONTS;
        document.head.appendChild(css);
        still.src = box.dataset.still;
        if (!calm.matches) reel.src = box.dataset.glass + 'all.mp4?v=1';
        var js = document.createElement('script');
        js.src = box.dataset.screens;
        js.onload = function () {
            var made = {};
            window.REG.forEach(function (r) { made[r.id] = r.draw; });
            GLASS.forEach(function (id) { made[id] = glass(id); });
            screens = Object.keys(ABOUT).filter(function (id) { return made[id]; }).map(function (id) {
                var c = document.createElement('canvas');
                return { id: id, name: ABOUT[id][0], text: ABOUT[id][1], draw: made[id], cv: c, ctx: c.getContext('2d') };
            });
            for (var i = 0; i < COUNT; i++) {
                var y = 1 - (i + 0.5) / COUNT * 2, r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5));
                points.push({ x: Math.cos(a) * r, y: y, z: Math.sin(a) * r, s: i * 7 % screens.length, up: 0, v: 0 });
            }
            ready = true;
            size();
            box.classList.add('is-live');
            ask();
        };
        document.body.appendChild(js);
    }

    function size() {
        var r = cv.parentNode.getBoundingClientRect();
        W = r.width; H = r.height;
        D = Math.min(2, devicePixelRatio || 1);
        cv.width = Math.round(W * D);
        cv.height = Math.round(H * D);
        ask();
    }

    /* ---------- Drawing ---------- */
    function paint(s, c, res, now) {
        var w = Math.round(240 * res), h = Math.round(280 * res);
        if (c.canvas.width !== w) { c.canvas.width = w; c.canvas.height = h; }
        c.setTransform(res, 0, 0, res, 0, 0);
        c.globalAlpha = 1;
        c.shadowBlur = 0;
        c.letterSpacing = '0px';
        s.draw(c, now, clock);
    }
    function spin(x, y, z) {
        var a = x * Math.cos(turn) + z * Math.sin(turn), b = z * Math.cos(turn) - x * Math.sin(turn);
        return { x: a, y: y * Math.cos(tilt) - b * Math.sin(tilt), z: y * Math.sin(tilt) + b * Math.cos(tilt) };
    }

    function ask() { if (!queued) queued = requestAnimationFrame(frame); }
    function frame(t) {
        queued = 0;
        if (!ready || document.hidden || (!near && !sheet.open)) { last = 0; reel.pause(); sharp.pause(); return; }
        play(reel);
        if (sharpId) play(sharp);
        var dt = last ? Math.min(0.1, (t - last) / 1000) : 0, k = 1 - Math.exp(-dt * 9), now = Date.now();
        last = t;
        if (!calm.matches) clock += dt;
        if (pick >= 0) {
            var pp = points[pick], a = Math.atan2(-pp.x, pp.z) - turn;
            a -= Math.PI * 2 * Math.round(a / (Math.PI * 2));          /* the shorter way round */
            turn = glide('turn', turn, turn + a, 6.5, dt);
            tilt = glide('tilt', tilt, Math.asin(pp.y), 6.5, dt);
            vTurn = vTilt = 0;
        } else if (!drag) {
            turn += (calm.matches ? 0 : 0.12 * dt) + vTurn;
            tilt += vTilt;
            if (Math.abs(tilt) > 1.2) tilt = mix(tilt, clamp(tilt, -1.2, 1.2), k || 1);
            vTurn *= 0.94;
            vTilt *= 0.9;
        }
        lift = glide('lift', lift, +(pick >= 0), 7, dt);
        points.forEach(function (p, i) {
            if (i !== pick && !p.up) return;
            speed.up = p.v;
            p.up = glide('up', p.up, +(i === pick), 8, dt);
            p.v = speed.up;
            if (i !== pick && p.up < 0.004) p.up = p.v = 0;
        });
        if (!sheet.open) grow = glide('grow', grow, +over, 10, dt);
        zoom = glide('zoom', zoom, zoomTo, 11, dt);
        var before = ease(wide);
        if (sheet.open) {
            wide = calm.matches ? goal : clamp(wide + (goal ? dt / OPEN : -dt / CLOSE), 0, 1);
            if (wide === 1) grow = 0;
            if (goal && wide > 0.72) sheet.classList.add('is-open');
            if (!calm.matches) turn += Math.abs(ease(wide) - before) * 1.8;
            if (!goal && wide === 0) { shut(); return; }
        }

        var e = ease(wide), cx = W / 2, cy = H / 2, small = Math.min(W, H) * 0.4 * (1 + grow * 0.08);
        var R = small;
        if (sheet.open) {
            var b = from;
            cx = mix(b.left + b.width / 2, W / 2, e);
            cy = mix(b.top + b.height / 2, H / 2, e);
            R = mix(Math.min(b.width, b.height) * 0.4 * (1 + grow * 0.08), Math.min(W, H) * 0.42 * zoom, e);
            sheet.style.clipPath = wide < 1 ? 'inset(' + [b.top, W - b.left - b.width, H - b.top - b.height, b.left].map(function (v) {
                return (Math.max(0, v) * (1 - e)).toFixed(1) + 'px';
            }).join(' ') + ')' : '';
        }

        var cards = points.map(function (p, i) { return { i: i, p: p, q: spin(p.x, p.y, p.z) }; })
            .filter(function (o) { return o.q.z > -0.05; }).sort(function (a, b) { return a.q.z - b.q.z; });
        var scale = R * CARD / 240, base = Math.min(W, H) * 0.42 * PICKED / 240;
        /* Each screen is drawn as large as it is seen, and only every other
           frame, half of them at a time. */
        var res = clamp(Math.ceil((wide > 0 && wide < 1 ? Math.min(W, H) * 0.42 * CARD / 240 : scale) * D * 4) / 4, 0.5, 2), seen = {};
        cards.forEach(function (o) {
            /* Lifted off the sphere on the way, each a little after another. */
            var off = wide > 0 && wide < 1 ? Math.sin(Math.PI * clamp(wide * 1.3 - (o.i * 7 % 12) / 40, 0, 1)) * 0.2 : 0;
            var x = cx + o.q.x * R * (1 + off), y = cy - o.q.y * R * (1 + off), m = 160 * scale;
            o.x = x; o.y = y;
            o.off = x < -m || y < -m || x > W + m || y > H + m;
            if (!o.off) seen[o.p.s] = true;
        });
        beat++;
        screens.forEach(function (s, i) {
            if (seen[i] && ((i + beat) % 2 || s.res !== res)) { s.res = res; paint(s, s.ctx, res, now); }
        });

        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, cv.width, cv.height);
        hit = -1;
        var marks = null;
        cards.sort(function (a, b) { return a.p.up - b.p.up; }).forEach(function (o) {
            if (o.off) return;
            var p = o.p, l = Math.hypot(p.x, p.z) || 1;
            var right = spin(p.z / l, 0, -p.x / l);
            var up = spin(-p.x * p.y / l, l, -p.z * p.y / l);
            var top = p.up > 0, z = top ? mix(scale, Math.max(base, scale * 1.15), p.up) : scale;
            var a = right.x * z, b = -right.y * z, c = -up.x * z, d = up.y * z, det = a * d - b * c;
            if (mouse && wide === 1 && o.q.z > 0.15 && det) {
                var mx = mouse.x - o.x, my = mouse.y - o.y;
                if (Math.abs((d * mx - c * my) / det) < 120 && Math.abs((a * my - b * mx) / det) < 140) { hit = o.i; marks = o.i === pick ? null : [a, b, c, d, o.x, o.y]; }
            }
            ctx.setTransform(a * D, b * D, c * D, d * D, o.x * D, o.y * D);
            ctx.globalAlpha = clamp(o.q.z * 3, 0, 1) * (1 - lift * 0.55 * (1 - p.up));
            ctx.save();
            ctx.beginPath();
            ctx.roundRect(-120, -140, 240, 280, 28);
            ctx.clip();
            if (top) paint(screens[p.s], close.getContext('2d'), clamp(Math.ceil(z * D * 4) / 4, 0.5, 3), now);
            ctx.drawImage(top ? close : screens[p.s].cv, -120, -140, 240, 280);
            ctx.restore();
        });
        ctx.globalAlpha = 1;
        if (marks) {
            ctx.setTransform(marks[0] * D, marks[1] * D, marks[2] * D, marks[3] * D, marks[4] * D, marks[5] * D);
            ctx.strokeStyle = '#16181b';
            ctx.lineWidth = 1.5 / scale;
            ctx.beginPath();
            ctx.roundRect(-126, -146, 252, 292, 34);
            ctx.stroke();
        }
        stage.style.cursor = drag ? 'grabbing' : hit >= 0 ? 'pointer' : 'grab';
        ask();
    }

    /* ---------- In the box ---------- */
    new IntersectionObserver(function (es) {
        near = es[0].isIntersecting;
        if (near) { load(); ask(); }
    }, { rootMargin: '15% 0px' }).observe(box);
    document.addEventListener('visibilitychange', ask);
    new ResizeObserver(function () { if (ready && !sheet.open) size(); }).observe(box);
    addEventListener('resize', function () { if (sheet.open) { from = box.getBoundingClientRect(); size(); } });
    opener.addEventListener('pointerenter', function (e) { over = e.pointerType !== 'touch'; });
    opener.addEventListener('pointerleave', function () { over = false; });
    box.insertBefore(cv, opener);

    /* ---------- Opening and closing ---------- */
    opener.addEventListener('click', function () {
        if (!ready || sheet.open) return;
        from = box.getBoundingClientRect();
        over = false;
        refused = false;    /* a phone saving power lets videos start on a tap */
        goal = 1; wide = 0; zoom = zoomTo = 1;
        document.documentElement.style.scrollbarGutter = 'stable';
        document.documentElement.style.overflow = 'hidden';
        sheet.style.clipPath = 'inset(50%)';
        sheet.showModal();
        stage.appendChild(cv);
        document.body.classList.add('is-away');
        stage.focus();
        size();
        now();
    });
    /* Draws at once, so that no frame shows the canvas empty after its move. */
    function now() { cancelAnimationFrame(queued); frame(performance.now()); }
    function leave() {
        hide();
        goal = 0;
        mouse = null;
        from = box.getBoundingClientRect();
        sheet.classList.remove('is-open');
        document.body.classList.remove('is-away');
        ask();
    }
    function shut() {
        sheet.close();
        sheet.style.clipPath = '';
        document.documentElement.style.overflow = document.documentElement.style.scrollbarGutter = '';
        box.insertBefore(cv, opener);
        zoom = zoomTo = 1;
        speed.zoom = 0;
        sharpen('');
        sheet.classList.remove('is-near', 'is-open');
        document.body.classList.remove('is-away');
        last = 0;
        size();
        now();
        opener.focus({ preventScroll: true });
    }
    sheet.addEventListener('cancel', function (e) {
        e.preventDefault();
        if (pick >= 0) hide(); else leave();
    });
    /* A browser may close the dialog by itself on a second Escape. */
    sheet.addEventListener('close', function () { if (cv.parentNode === stage) { hide(); goal = wide = 0; shut(); } });
    sheet.querySelector('.orb-back').addEventListener('click', function () { if (pick >= 0) hide(); else leave(); });

    /* ---------- One screen, brought to the front ---------- */
    function show(i) {
        if (pick < 0) { speed.turn = calm.matches ? 0 : 0.12; speed.tilt = 0; }
        run = 'spent';      /* a swipe still gliding must not let go of it */
        pick = i;
        var s = screens[points[i].s];
        sharpen(s.id);
        title.textContent = s.name;
        line.textContent = s.text;
        sheet.classList.add('is-one');
    }
    function hide() {
        if (pick < 0) return;
        pick = -1;
        title.textContent = words[0];
        line.textContent = words[1];
        sheet.classList.remove('is-one');
    }
    /* Of the copies of a screen, the one nearest the front. */
    function nearest(s) {
        var best = -1, far = -2;
        points.forEach(function (p, i) {
            var z = spin(p.x, p.y, p.z).z;
            if ((s < 0 || p.s === s) && z > far) { far = z; best = i; }
        });
        return best;
    }
    function step(d) { show(nearest(pick < 0 ? -1 : (points[pick].s + d + screens.length) % screens.length)); }

    /* ---------- Turning and zooming ---------- */
    function zoomBy(k) {
        zoomTo = clamp(zoomTo * k, MIN, MAX);
        sheet.classList.toggle('is-near', zoomTo > 1.15);
    }
    /* A trackpad swipe turns the sphere and a pinch zooms. A mouse wheel has
       no pinch, so it zooms. The first event of a run tells them apart: a
       wheel moves in whole notches (120) and never sideways. */
    var run = '', lastWheel = 0;
    sheet.addEventListener('wheel', function (e) {
        e.preventDefault();
        if (e.ctrlKey) { zoomBy(Math.exp(-clamp(e.deltaY, -40, 40) * 0.01)); return; }
        var notch = Math.abs(e.wheelDeltaY || 0);
        if (e.timeStamp - lastWheel > 180) {
            run = e.deltaMode === 1 || (!e.deltaX && notch >= 120 && notch % 120 === 0) ? 'wheel' : 'swipe';
        }
        lastWheel = e.timeStamp;
        if (run === 'wheel') { zoomBy(Math.exp(-e.deltaY * (e.deltaMode === 1 ? 30 : 1) * 0.0015)); return; }
        if (run !== 'swipe') return;
        if (wide < 1) { run = 'spent'; return; }   /* the page was still gliding when the sphere opened */
        hide();
        var rate = 0.004 / Math.max(1, zoom);
        vTurn = vTilt = 0;
        turn -= e.deltaX * rate;
        tilt = clamp(tilt - e.deltaY * rate, -1.2, 1.2);
    }, { passive: false });
    /* Safari reports a trackpad pinch in its own way. Fingers on a touch
       screen come through the pointer events below. */
    var pinch = 1;
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (n) {
        sheet.addEventListener(n, function (e) {
            e.preventDefault();
            if (fingers.size) return;
            if (n === 'gesturechange') zoomBy(e.scale / pinch);
            pinch = n === 'gestureend' ? 1 : e.scale;
        });
    });

    var drag = null, fingers = new Map(), gap = 0;
    function apart() {
        var f = Array.from(fingers.values());
        return Math.hypot(f[0].x - f[1].x, f[0].y - f[1].y);
    }
    stage.addEventListener('pointerdown', function (e) {
        fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        stage.setPointerCapture(e.pointerId);
        mouse = { x: e.clientX, y: e.clientY };
        if (fingers.size === 2) { gap = apart(); drag.moved = 99; }
        else if (fingers.size === 1) drag = { x: e.clientX, y: e.clientY, moved: 0 };
        vTurn = vTilt = 0;
    });
    stage.addEventListener('pointermove', function (e) {
        mouse = { x: e.clientX, y: e.clientY };
        if (!fingers.has(e.pointerId)) return;
        fingers.set(e.pointerId, mouse);
        if (fingers.size === 2) { var g = apart(); zoomBy(g / (gap || g)); zoom = zoomTo; speed.zoom = 0; gap = g; return; }
        if (!drag) return;
        var rate = 0.006 / Math.max(1, zoom), dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        drag.x = e.clientX; drag.y = e.clientY;
        drag.moved += Math.abs(dx) + Math.abs(dy);
        if (drag.moved < 6) return;           /* still a click */
        hide();
        turn += vTurn = dx * rate;
        tilt = clamp(tilt + (vTilt = dy * rate), -1.2, 1.2);
    });
    function up(e) {
        fingers.delete(e.pointerId);
        if (fingers.size) { drag = null; return; }
        var d = drag;
        drag = null;
        if (calm.matches) vTurn = vTilt = 0;
        if (e.type === 'pointerup' && d && d.moved < 6 && wide === 1) {
            /* A tap has no pointer resting there first, so find the card now. */
            mouse = { x: e.clientX, y: e.clientY };
            now();
            if (hit >= 0 && hit !== pick) show(hit); else hide();
        }
        if (e.pointerType === 'touch') mouse = null;
    }
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
    stage.addEventListener('pointerleave', function () { if (!fingers.size) mouse = null; });

    sheet.addEventListener('keydown', function (e) {
        var x = { ArrowLeft: -1, ArrowRight: 1 }[e.key] || 0, y = { ArrowUp: -1, ArrowDown: 1 }[e.key] || 0;
        if (pick >= 0 && x) { step(x); e.preventDefault(); return; }
        if (x || y) { hide(); vTurn = x * 0.03; vTilt = y * 0.03; e.preventDefault(); }
        else if (e.key === '+' || e.key === '=') zoomBy(1.35);
        else if (e.key === '-') zoomBy(1 / 1.35);
        else if (e.key === 'Enter' && e.target === stage) {
            show(nearest(-1));
        }
    });
})();
