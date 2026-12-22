/* Home reel.
   The browser does the scrolling: the page is a long run of short
   steps with scroll snapping, so wheel and trackpad momentum behave
   as usual. This file only reads the scroll position and draws the
   picture, the text and the mark in the list from it.

   The list shows every project and stands still, but the wheel has no
   end: after the last project comes the first. The projects repeat along the run of steps,
   and whenever the page comes to rest it is moved back near the
   middle by whole rounds, which looks the same and cannot be seen. */
(function () {
    var root = document.documentElement;
    var STEP = 180; /* under two wheel notches' worth, so one notch moves one project */
    var room = matchMedia('(min-width: 901px) and (min-height: 580px)');
    var calm = matchMedia('(prefers-reduced-motion: reduce)');
    var items = Array.from(document.querySelectorAll('.item'));
    var links = Array.from(document.querySelectorAll('.picker a'));
    /* The white-on-black copy of each row, uncovered as the row is chosen. */
    var bars = links.map(function (a) {
        var bar = a.querySelector('.row').cloneNode(true);
        bar.classList.add('row--bar');
        bar.setAttribute('aria-hidden', 'true');
        a.appendChild(bar);
        return bar;
    });
    var count = items.length;
    var ROUNDS = 41, MIDDLE = 20 * count;
    var steps, queued = false, target = null, quiet;
    var base = MIDDLE;  /* a step where the first item stands */
    var hop = null;     /* a move straight to an item that is not next door */
    var shown = 0;      /* the item in the middle */
    var opening = 0;    /* 1 to 0 as the page first arrives */
    var run = 0, began = 0; /* a move made by this file, not by the wheel */

    function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
    function wrap(v) { return ((v % count) + count) % count; }
    /* Steps from here to an item, by the shorter way round. */
    function offset(i, p, from) { return wrap(i + from - p + count / 2) - count / 2; }

    /* Ways for the middle picture to leave and arrive.
       Each gets the slide's style, h (0 shown, 1 gone, already eased)
       and side: -1 for a picture scrolled past, 1 for the one coming next,
       so a move down the list always reads as going up, and back as down. */
    var FX = {
        fade: function (s, h) {
            s.opacity = 1 - h;
            s.transform = '';
        },
        focus: function (s, h) {
            s.opacity = 1 - h;
            s.filter = h ? 'blur(' + (h * 28).toFixed(1) + 'px)' : '';
            s.transform = 'scale(' + (1 + h * 0.05) + ')';
        },
        depth: function (s, h, side) {
            s.opacity = 1 - h;
            s.transform = 'scale(' + (1 - side * h * 0.08) + ')';
        },
        wipe: function (s, h, side) {
            var cut = (h * 100).toFixed(2) + '%';
            s.clipPath = side < 0 ? 'inset(0 0 ' + cut + ' 0)' : 'inset(' + cut + ' 0 0 0)';
            s.transform = 'translateY(' + (side * h * 14) + '%)';
        },
        /* Top and bottom edges meet on the picture's own middle line, and the
           next one opens from there. The picture itself holds still. */
        shutter: function (s, h) {
            var cut = (h * 50).toFixed(2) + '%';
            s.clipPath = 'inset(' + cut + ' 0 ' + cut + ' 0)';
            s.transform = '';
        },
        blinds: function (s, h, side) {
            s.setProperty('--open', (1 - h).toFixed(3));
            s.transform = 'translateY(' + (side * h * 3) + '%)';
        }
    };
    var NAMES = Object.keys(FX);
    var fx = 'shutter';

    function useFx(name) {
        fx = name;
        root.dataset.fx = name;
        items.forEach(function (el) {
            var s = el.querySelector('.slide').style;
            ['opacity', 'filter', 'transform', 'clip-path', '--open'].forEach(function (k) { s.removeProperty(k); });
        });
        if (picker) picker.querySelectorAll('button').forEach(function (b) {
            b.setAttribute('aria-pressed', String(b.value === name));
        });
        if (picker) try { localStorage.setItem('reel-fx', name); } catch (e) {}
        ask();
    }

    /* Trying the ways side by side: add ?fx to the address for a small
       switch at the bottom right, or press 1 to 6. Not shown otherwise. */
    var picker = null;
    var asked = new URLSearchParams(location.search).get('fx');
    if (asked !== null) try { var kept = localStorage.getItem('reel-fx'); if (kept in FX) fx = kept; } catch (e) {}
    if (asked in FX) fx = asked;
    if (asked !== null) {
        picker = document.createElement('div');
        picker.className = 'fx-switch';
        picker.setAttribute('role', 'group');
        picker.setAttribute('aria-label', 'Picture change');
        picker.innerHTML = NAMES.map(function (n, i) {
            return '<button type="button" value="' + n + '"><kbd>' + (i + 1) + '</kbd>' + n + '</button>';
        }).join('');
        picker.addEventListener('click', function (e) {
            var b = e.target.closest('button');
            if (b) useFx(b.value);
        });
        document.body.appendChild(picker);
        addEventListener('keydown', function (e) {
            var n = NAMES[Number(e.key) - 1];
            if (n && !e.metaKey && !e.ctrlKey && !e.altKey) useFx(n);
        });
    }
    root.dataset.fx = fx;
    function at() { return scrollY / STEP; }

    /* A hop makes a far item the next one along, so going to it takes a
       single step. The order changes halfway, when nothing is shown. */
    function part(p) { return hop ? (p - hop.a) / (hop.b - hop.a) : 0; }
    function land(p) {
        if (hop && part(p) >= 0.5) base = hop.base;
        hop = null;
    }

    function draw() {
        queued = false;
        if (!root.classList.contains('is-reel')) return;
        var p = at();
        if (calm.matches) p = Math.round(p);
        if (hop && part(p) > 0.98) land(p);
        var t = part(p), from = hop && t >= 0.5 ? hop.base : base;
        var on = shown = wrap(Math.round(p) - from);

        items.forEach(function (el, i) {
            var d = offset(i, p, from), far = Math.abs(d);
            /* Half a step out, half a step in: the picture leaving is gone
               before the next one starts to come, so the two never share
               the frame. h is how far a picture is from being shown. */
            var h = Math.max(clamp(far * 2, 0, 1), opening);
            el.style.visibility = h < 1 ? 'visible' : 'hidden';
            el.classList.toggle('is-on', i === on);
            if (h >= 1) return;
            var slide = el.querySelector('.slide');
            h = h * h * (3 - 2 * h);
            FX[fx](slide.style, h, d < 0 ? -1 : 1);
            slide.style.setProperty('--h', h.toFixed(3));
            var info = el.querySelector('.info');
            info.style.opacity = clamp(1 - far * 2.5, 0, 1);
            info.style.transform = 'translateY(' + (d * 16) + 'px)';
        });

        links.forEach(function (a, i) {
            /* The bar runs on in the direction of travel: it leaves one row
               at the far end before it enters the next at the near end, in
               time with the pictures, so a hop never lights a row between. */
            if (i === on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
            /* It gets there a little ahead of the picture, which follows it. */
            var d = offset(i, p, from), h = clamp((Math.abs(d) - 0.07) / 0.43, 0, 1);
            if (opening) { h = Math.max(h, opening); d = 1; }
            h = h * h * (3 - 2 * h);
            var cut = (h * 100).toFixed(2) + '%';
            bars[i].style.clipPath = d < 0 ? 'inset(0 0 0 ' + cut + ')' : 'inset(0 ' + cut + ' 0 0)';
            a.style.setProperty('--in', (1 - h).toFixed(3));
        });
    }

    function ask() { if (!queued) { queued = true; requestAnimationFrame(draw); } }

    /* Moves are timed here and not by the browser, whose smooth scroll
       differs in length from one to the next. The curve is quick at
       first: the old picture is gone in a quarter of the time and the
       new one has the rest to open and settle. */
    function go(step, jump) {
        var from = scrollY, way = step * STEP - from, first;
        halt();
        target = step;
        began = performance.now();
        if (jump || calm.matches || Math.abs(way) < 1) {
            scrollTo({ top: step * STEP, behavior: 'instant' });
            return;
        }
        var time = Math.min(1200, 840 * Math.sqrt(Math.abs(way) / STEP));
        root.style.scrollSnapType = 'none';
        run = requestAnimationFrame(function frame(now) {
            if (first === undefined) first = now;
            var k = Math.min(1, (now - first) / time);
            scrollTo({ top: from + way * (1 - Math.pow(1 - k, 2.4)), behavior: 'instant' });
            if (k < 1) { run = requestAnimationFrame(frame); return; }
            halt();
            settle();
        });
    }
    function halt() {
        cancelAnimationFrame(run);
        run = 0;
        root.style.scrollSnapType = '';
    }
    /* One turn of the wheel or one swipe is one project, at the same pace
       as a click. A trackpad starts softly, speeds up, and keeps sending
       after the fingers have left, not always evenly. All of that is the
       same push. A new one is: a pause first, the other direction, or a
       clear and lasting rise after the old push has died down. */
    var last = 0, sum = 0, spent = false, way = 0, recent = [], low = Infinity;
    function fresh() { sum = 0; spent = false; recent = []; low = Infinity; }
    addEventListener('wheel', function (e) {
        if (!root.classList.contains('is-reel') || e.ctrlKey) return;
        e.preventDefault();
        var now = performance.now(), size = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 40 : 1), dir = e.deltaY > 0 ? 1 : -1;
        if (!size) return;
        if (now - last > (now - began < 1500 ? 220 : 120)) fresh();
        else if (spent && now - began > 650) {
            recent.push(size);
            if (recent.length > 5) recent.shift();
            if (dir !== way) fresh();
            else if (recent.length === 5) {
                var least = Math.min.apply(null, recent), most = Math.max.apply(null, recent);
                var steady = least === most && size >= 60 && now - began > 900; /* a mouse wheel kept turning */
                if (least > low * 1.6 + 12 || steady) fresh();
                else low = Math.min(low, most);
            }
        }
        last = now;
        if (spent) return;
        if (run && now - began < 400) { sum = 0; return; }
        sum += dir * size;
        if (Math.abs(sum) < 24) return;
        spent = true;
        way = dir;
        go((run ? target : Math.round(at())) + dir);
    }, { passive: false });

    /* Go to an item. A neighbour is one step of scroll away; anything
       further comes in as if it were next door, on the side
       it would have been reached from. */
    function goTo(i) {
        land(at());
        var here = Math.round(at()), d = offset(i, here, base);
        if (Math.abs(d) > 1) {
            /* Down the table is always forward, up is always back. */
            var way = i < wrap(here - base) ? -1 : 1;
            hop = { a: here, b: here + way, base: here + way - i };
            d = way;
        }
        go(here + d);
    }

    /* At rest: finish a hop, go back near the middle, and note the item
       so that coming back to this page returns to it. */
    function settle() {
        if (run) return;
        var p = at(), step = Math.round(p);
        target = null;
        if (!root.classList.contains('is-reel') || Math.abs(p - step) > 0.02) return;
        land(p);
        var item = wrap(step - base);
        base = MIDDLE;
        if (step !== MIDDLE + item) scrollTo({ top: (MIDDLE + item) * STEP, behavior: 'instant' });
        note(item);
        draw();
    }

    function note(item) {
        history.replaceState(Object.assign({}, history.state, { reel: item }), '');
    }
    /* Opened while the list is still moving, it is still the one to come back to. */
    items.forEach(function (el, i) {
        el.addEventListener('click', function (e) { if (e.target.closest('a')) note(i); });
    });

    function fromHash() {
        return items.findIndex(function (el) { return '#' + el.id === location.hash; });
    }

    function setUp() {
        var was = root.classList.contains('is-reel');
        if (room.matches === was) return;
        if (room.matches) {
            steps = document.createElement('div');
            steps.setAttribute('aria-hidden', 'true');
            steps.innerHTML = ('<div class="step" style="height:' + STEP + 'px"></div>').repeat(ROUNDS * count) +
                '<div style="height:100vh"></div>';
            document.body.appendChild(steps);
            root.classList.add('is-reel');
            items.forEach(function (el) { el.classList.remove('is-waiting'); });
            /* The browser's own memory is a number of pixels, which means
               nothing here, so the item is remembered instead. */
            history.scrollRestoration = 'manual';
            base = MIDDLE;
            hop = null;
            go(MIDDLE + shown, true);
            draw();
        } else {
            halt();
            root.classList.remove('is-reel');
            history.scrollRestoration = 'auto';
            steps.remove();
            items.forEach(function (el) {
                el.style.visibility = '';
                el.querySelector('.slide').removeAttribute('style');
                var info = el.querySelector('.info');
                info.removeAttribute('style');
            });
        }
    }

    /* Pointing at a row chooses it, after a short rest so that crossing
       the table does not set off every row on the way. */
    var over = -1, rest;
    links.forEach(function (a, i) {
        a.addEventListener('pointermove', function (e) {
            if (e.pointerType === 'touch' || over === i) return;
            over = i;
            clearTimeout(rest);
            rest = setTimeout(function () { goTo(i); }, 70);
        });
        a.addEventListener('pointerleave', function () { over = -1; clearTimeout(rest); });
        /* A pointed-at or chosen row opens its project. A tap on any other
           row, or one without a page, only shows it. */
        a.addEventListener('click', function (e) {
            if (e.metaKey || e.ctrlKey || e.shiftKey || !root.classList.contains('is-reel')) return;
            var opens = items[i].querySelector('a.slide');
            clearTimeout(rest);
            if (opens && (over === i || i === shown)) { note(i); return; }
            e.preventDefault();
            goTo(i);
        });
        a.addEventListener('focus', function () { if (a.matches(':focus-visible')) goTo(i); });
    });

    addEventListener('keydown', function (e) {
        if (!root.classList.contains('is-reel') || e.metaKey || e.ctrlKey || e.altKey) return;
        if (e.key === 'Home' || e.key === 'End') {
            e.preventDefault();
            goTo(e.key === 'Home' ? 0 : count - 1);
            return;
        }
        var by = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key];
        if (!by) return;
        e.preventDefault();
        /* Count from where a running move will end, so quick presses add up. */
        go((target === null ? Math.round(at()) : target) + by);
    });

    /* Where the browser can say that scrolling is over, wait for that:
       a pause between two slow frames is not a rest. */
    var tells = 'onscrollend' in window;
    addEventListener('scroll', function () {
        ask();
        if (tells) return;
        clearTimeout(quiet);
        quiet = setTimeout(settle, 140);
    }, { passive: true });
    if (tells) document.addEventListener('scrollend', settle);
    addEventListener('hashchange', function () { var h = fromHash(); if (h > -1 && room.matches) goTo(h); });
    room.addEventListener('change', setUp);
    calm.addEventListener('change', ask);
    /* Back from a project the browser may bring the page back as it was
       left, partway to the row that was opened: go straight to that row. */
    addEventListener('pageshow', function (e) {
        var last = history.state && history.state.reel;
        if (!e.persisted || !items[last] || !root.classList.contains('is-reel')) return;
        base = MIDDLE; hop = null; over = -1;
        go(MIDDLE + last, true);
        ask();
    });
    var before = history.state && history.state.reel;
    shown = items[before] ? before : Math.max(0, fromHash());
    setUp();
    useFx(fx);

    /* The first arrival, not the way back from a project. */
    var nav = performance.getEntriesByType('navigation')[0];
    if (room.matches && !calm.matches && !(nav && nav.type === 'back_forward')) {
        links.forEach(function (a, i) { a.parentNode.style.setProperty('--i', i); });
        root.classList.add('is-new');
        opening = 1;
        draw();
        var start;
        requestAnimationFrame(function frame(now) {
            if (start === undefined) start = now;
            var k = clamp((now - start - 400) / 1100, 0, 1);
            opening = Math.pow(1 - k, 2.4);
            draw();
            if (k < 1) requestAnimationFrame(frame);
            else root.classList.remove('is-new');
        });
    }

    /* The column on small screens: pictures open as they arrive, and a
       title turns black while its project is pressed. A tap lets the bar
       run to the end and rest for a moment, and only then goes on. */
    var leaving = false;
    items.forEach(function (el) {
        if (!el.querySelector('a.slide')) return;
        var bar = document.createElement('span'), press, release;
        bar.className = 'head head--bar';
        bar.setAttribute('aria-hidden', 'true');
        bar.innerHTML = el.querySelector('.head').innerHTML;
        el.querySelector('h2').appendChild(bar);

        function lift() { if (!leaving) el.classList.remove('is-pressed'); }
        /* A short wait, so that a finger that only came to scroll leaves no
           trace; the browser cancels the press once the page moves. */
        el.addEventListener('pointerdown', function (e) {
            if (!e.target.closest('a') || e.button || leaving) return;
            clearTimeout(release);
            press = setTimeout(function () { el.classList.add('is-pressed'); }, 70);
        });
        /* The tap itself is reported just after the finger is up. */
        ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (type) {
            el.addEventListener(type, function () {
                clearTimeout(press);
                clearTimeout(release);
                release = setTimeout(lift, type === 'pointercancel' ? 0 : 60);
            });
        });
        el.addEventListener('click', function (e) {
            var a = e.target.closest('a');
            if (!a || e.metaKey || e.ctrlKey || e.shiftKey || root.classList.contains('is-reel')) return;
            if (calm.matches || !bar.getAnimations) return;
            e.preventDefault();
            if (leaving) return;
            leaving = true;
            clearTimeout(press);
            clearTimeout(release);
            el.classList.add('is-pressed');
            var ends = bar.getAnimations().map(function (m) { return m.finished; });
            var late = new Promise(function (done) { setTimeout(done, 800); });
            Promise.race([Promise.allSettled(ends), late]).then(function () {
                setTimeout(function () { location.href = a.href; }, 120);
            });
        });
    });
    addEventListener('pageshow', function () {
        leaving = false;
        items.forEach(function (el) { el.classList.remove('is-pressed'); });
    });
    if ('IntersectionObserver' in window) {
        var come = new IntersectionObserver(function (es) {
            es.forEach(function (e) {
                if (!e.isIntersecting) return;
                e.target.classList.replace('is-waiting', 'has-come');
                come.unobserve(e.target);
            });
        }, { rootMargin: '0px 0px -18% 0px' });
        items.forEach(function (el) {
            if (calm.matches || room.matches) return;
            el.classList.add('is-waiting');
            come.observe(el);
        });
    }
})();
