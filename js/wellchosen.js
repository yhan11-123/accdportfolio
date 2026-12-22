/* Wellchosen: the step-by-step diagrams, the film, the live app
   and the pages shown inside this one.
   Without this script the diagrams show every step at once and the
   film keeps the browser's own controls. */
(function () {
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- Diagrams ---------- */
    document.querySelectorAll('.wc-diagram').forEach(function (box) {
        var arch = box.querySelector('.arch');
        var buttons = Array.from(box.querySelectorAll('.wc-steps button'));
        var say = box.querySelector('.wc-say');
        var hint = say.textContent;

        /* Nothing is dimmed until a step is pressed; pressing it again shows everything. */
        function show(i, move) {
            var off = buttons[i].getAttribute('aria-pressed') === 'true';
            if (off) arch.removeAttribute('data-step');
            else arch.dataset.step = i + 1;
            buttons.forEach(function (b, k) { b.setAttribute('aria-pressed', !off && k === i); });
            say.textContent = off ? hint : buttons[i].dataset.say;
            say.classList.toggle('is-on', !off);
            if (off) return;
            if (!move || arch.scrollWidth <= arch.clientWidth) return;
            /* On a phone the diagram is wider than the screen: bring the step into view. */
            var left = Infinity, right = -Infinity;
            arch.querySelectorAll('.node.s' + (i + 1)).forEach(function (n) {
                var r = n.getBoundingClientRect();
                left = Math.min(left, r.left);
                right = Math.max(right, r.right);
            });
            var frame = arch.getBoundingClientRect();
            var wide = right - left > frame.width - 32;
            var by = wide ? right - frame.right + 16 : (left + right) / 2 - (frame.left + frame.right) / 2;
            arch.scrollBy({ left: by, behavior: calm ? 'auto' : 'smooth' });
        }

        box.classList.add('is-live');
        buttons.forEach(function (b, i) { b.addEventListener('click', function () { show(i, true); }); });
    });

    /* ---------- Films ----------
       The launch film (data-auto) plays by itself, silent and looping,
       while it is on screen; browsers only allow that without sound.
       Its button starts it again from the top with sound. */
    var films = Array.from(document.querySelectorAll('.wc-film video'));
    films.forEach(function (film) {
        var play = film.parentNode.querySelector('.wc-play');
        var auto = 'auto' in film.dataset && !calm && 'IntersectionObserver' in window;
        film.controls = false;
        play.hidden = false;

        function taken() {           /* the visitor has pressed play */
            auto = false;
            play.hidden = true;
            film.controls = true;
            films.forEach(function (other) { if (other !== film) other.pause(); });
        }

        play.addEventListener('click', function () {
            if (auto) film.currentTime = 0;
            auto = false;
            film.muted = film.loop = false;
            film.play();
            film.focus();
            taken();
        });
        film.addEventListener('play', function () { if (!auto) taken(); });

        if (!auto) return;
        film.muted = film.loop = true;
        play.firstElementChild.textContent = 'Play with sound';
        new IntersectionObserver(function (entries) {
            if (!auto) return;
            if (entries[entries.length - 1].isIntersecting) film.play().catch(function () {});
            else film.pause();
        }, { threshold: 0.4 }).observe(film);
    });

    /* ---------- Pages shown inside this one ----------
       They are laid out at a comfortable width, then scaled to their frame. */
    function fit(box, width) {
        new ResizeObserver(function () {
            if (box.clientWidth) box.style.setProperty('--zoom', width(box.clientWidth));
        }).observe(box);
    }
    document.querySelectorAll('.wc-web').forEach(function (box) {
        fit(box, function (w) { return w > 700 ? Math.min(1, w / 1280) : 1; });
        if (!('calm' in box.dataset)) return;

        /* A long page would catch the scroll wheel of anyone passing by, so the
           frame sleeps while this page scrolls. A real mouse move or a tap wakes it. */
        function sleep() { box.classList.add('is-calm'); }
        function wake() { box.classList.remove('is-calm'); }
        sleep();
        box.addEventListener('mousemove', function (e) { if ((e.movementX || e.movementY) && performance.now() - began > 900) wake(); });
        box.addEventListener('click', wake);
        if (window.matchMedia('(hover: hover)').matches) window.addEventListener('scroll', sleep, { passive: true });
        new IntersectionObserver(function (entries) {
            if (!entries[entries.length - 1].isIntersecting) sleep();
        }).observe(box);
    });

    /* ---------- The app ----------
       The real app, running on sample data kept in this tab. Each button
       sets up its scene first, so the parts work in any order. */
    var demo = document.getElementById('wc-demo');
    var frame = demo.querySelector('iframe');
    var now = demo.querySelector('.wc-now');
    var list = demo.querySelector('.wc-chapters');
    var parts = Array.from(list.querySelectorAll('[data-part]'));
    var shop = 'https://www.apple.com/shop/buy-airpods/airpods-max-2/starlight';
    var SAYS = {
        home: ['Home', 'Maya’s goals, her saved items and this week’s spending, in one place.'],
        goals: ['Goals', 'What Maya is saving for. Every purchase is weighed against it.'],
        spending: ['Spending', 'Where the money goes, checked against her monthly budget.'],
        save: ['Save', 'A link, photo, barcode or chat fills this in. Maya says why she wants it, and saves it instead of buying it.'],
        decide: ['Decide', 'Our take weighs her budget and the Kyoto trip. Then she can buy it, pause or pass.'],
        pause: ['Pause', 'She picks how long to wait. Then the headphones come back.'],
        reflect: ['Reflect', 'Three weeks after buying them: were they worth it? A low score makes the app more careful with the next buy like it.']
    };
    var turn = 0;

    fit(demo.querySelector('.wc-glass'), function (w) { return w / 402; });
    list.hidden = false;

    function say(part) {
        parts.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.part === part); });
        now.children[0].textContent = SAYS[part][0];
        now.children[1].textContent = SAYS[part][1];
    }

    function scene(part, app) {
        var data = app.wcDemo.data, id = 'demo-headphones', day = 864e5;
        function ago(n) { return new Date(Date.now() - n * day).toISOString(); }
        function without(name, key) {
            data[name] = (data[name] || []).filter(function (row) { return row[key] !== id; });
        }
        without('saved_item', 'id');
        without('decision', 'item_id');
        without('reflection', 'item_id');
        if (part === 'decide' || part === 'pause' || part === 'reflect') {
            data.photos[id] = '/presentation/maya/airpods-max-2-starlight.jpg'; /* a name inside the app, not a link */
            data.saved_item.push({
                id: id, user_id: 'maya-presentation', name: 'AirPods Max 2 · Starlight', product_title: 'AirPods Max 2 · Starlight',
                price: 549, store: 'Apple', url: shop, photo: id, why: 'treat', category: 'shopping', wait_until: null,
                status: part === 'reflect' ? 'bought' : 'ready', created_at: ago(part === 'reflect' ? 24 : 0)
            });
        }
        if (part === 'reflect') {
            data.decision.push({ id: 'demo-bought', user_id: 'maya-presentation', item_id: id, choice: 'buy', decided_at: ago(21), price_at_decision: 549 });
        }
        app.wcDemo.save();
        return {
            goals: 'goals', spending: 'spending', save: 'save-item?url=' + encodeURIComponent(shop),
            decide: 'item/' + id, pause: 'item/' + id, reflect: 'reflect/' + id
        }[part];
    }

    /* Runs `then` as soon as `ready` finds something, unless another part was picked meanwhile. */
    function when(ready, then) {
        var mine = turn, tries = 0;
        (function look() {
            var found = mine === turn && ready();
            if (found) then(found);
            else if (mine === turn && tries++ < 100) setTimeout(look, 100);
        })();
    }

    function open(part) {
        turn++;
        say(part);
        when(function () {
            var app = frame.contentWindow;
            return app.wcDemo && app.document.body.innerText.trim().length > 20 && app;
        }, function (app) {
            app.history.replaceState(null, '', app.wcBase + '/' + scene(part, app));
            app.dispatchEvent(new app.PopStateEvent('popstate', { state: null }));
            if (part !== 'pause') return;
            when(function () {
                return Array.from(app.document.querySelectorAll('[role="button"], button')).find(function (b) {
                    return b.innerText.trim() === 'Pause' && b.getBoundingClientRect().width;
                });
            }, function (button) { button.click(); });
        });
    }

    parts.forEach(function (b) { b.addEventListener('click', function () { open(b.dataset.part); }); });
    list.querySelector('.wc-again button').addEventListener('click', function () {
        var app = frame.contentWindow;
        turn++;
        say('home');
        try { app.sessionStorage.removeItem('wellchosen.presentation.maya.v2'); } catch (e) {}
        app.location.replace(frame.src);
    });

    /* When someone finds their own way through the app, the buttons follow. */
    frame.addEventListener('load', function () {
        var app = frame.contentWindow;
        app.document.addEventListener('click', function (e) {
            if (!e.isTrusted) return;
            setTimeout(function () {
                var path = app.location.pathname.slice(app.wcBase.length);
                var hit = [[/^\/goal/, 'goals'], [/^\/spending/, 'spending'], [/^\/save/, 'save'], [/^\/item/, 'decide'], [/^\/reflect/, 'reflect']]
                    .find(function (r) { return r[0].test(path); });
                if (path === '/' || path === '') say('home');
                else if (hit && !(hit[1] === 'decide' && list.querySelector('[data-part="pause"]').getAttribute('aria-pressed') === 'true')) say(hit[1]);
            }, 500);
        }, true);
    });

    /* ---------- Frames ----------
       The page is read one full screen at a time. A small push of the wheel
       turns to the next frame, which always comes to rest filling the screen. */
    var root = document.documentElement;
    var page = document.querySelector('.wc-page');
    var frames = Array.from(page.querySelectorAll('.wc-sec'));
    var mouse = window.matchMedia('(hover: hover)').matches;
    var fixes = Array.from(page.querySelectorAll('.wc-fixes li'));
    var stops = [], edges = [], run = 0, began = 0, target = 0, rest = 0;

    /* The fills wait for their frame. */
    if (!calm && 'IntersectionObserver' in window) {
        page.classList.add('is-live');
        page.querySelectorAll('.wc-bars, .wc-lanes').forEach(function (group) {
            group.querySelectorAll('.wc-lane, dd').forEach(function (el, i) { el.style.setProperty('--i', i); });
        });
        var seen = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) { if (e.isIntersecting) e.target.classList.add('is-in'); });
        }, { rootMargin: '-35% 0px' });
        frames.forEach(function (f) { seen.observe(f); });
    }

    /* On a short screen a frame is made smaller until all of it shows. */
    function measure() {
        /* A phone keeps its text at full size: a frame with much to read may be
           taller than the screen and is then scrolled through. Only frames
           that are one picture are made smaller there. */
        var phone = fixes[1].offsetTop > fixes[0].offsetTop;
        frames.forEach(function (f) {
            f.classList.remove('is-split');
            var picture = f.matches('.wc-cover') || f.querySelector('.wc-demo, .wc-film, .wc-web');
            var least = phone ? (picture ? 0.75 : 0.95) : mouse ? 0.5 : 0.85;
            var fit = 1, css = getComputedStyle(f), room = parseFloat(css.minHeight), slack = parseFloat(css.paddingBottom) - parseFloat(css.paddingTop), pad = 2 * parseFloat(css.paddingTop) + slack;
            f.style.removeProperty('--fit');
            for (var n = 0; n < 10 && f.offsetHeight > room + 1 && fit > least; n++) {
                fit = Math.max(least, fit * (room - pad) / (f.offsetHeight - pad) - 0.005);
                f.style.setProperty('--fit', fit.toFixed(3));
            }
            var tall = phone && !picture && f.offsetHeight > room + 1;
            if (tall) f.style.removeProperty('--fit');
            f.classList.toggle('is-tall', tall);
            /* The problem is two facts. A little too tall for the screen, its end
               would be flicked past, so each fact gets a whole screen instead. */
            var halves = f.querySelectorAll('.wc-proof > div');
            if (!tall || !halves.length) return;
            var head = halves[0].getBoundingClientRect().bottom - f.firstElementChild.getBoundingClientRect().top;
            f.style.setProperty('--space', Math.max(20, (room - slack - head) / 2) + 'px');
            f.classList.add('is-split');
        });
        var end = root.scrollHeight - window.innerHeight;
        var bar = window.innerWidth > 1024 ? 0 : document.querySelector('.shell-name').offsetHeight;
        stops = [];
        edges = [];   /* where every frame begins, and where a tall one ends */
        frames.forEach(function (f) {
            var top = Math.round(f.getBoundingClientRect().top + window.scrollY - bar), room = window.innerHeight - bar;
            stops.push(Math.min(end, top));
            edges.push(Math.min(end, top));
            /* A tall frame turns in steps that overlap a little, down to its end. */
            if (!f.classList.contains('is-tall')) return;
            var more = f.offsetHeight - room, times = f.classList.contains('is-split') ? 1 : Math.ceil(more / (room - 80));
            edges.push(Math.min(end, Math.round(top + f.offsetHeight - parseFloat(getComputedStyle(f).minHeight))));
            for (var k = 1; k <= times; k++) stops.push(Math.min(end, Math.round(top + more * k / times)));
        });
        if (end - stops[stops.length - 1] > 40) stops.push(end);   /* on a narrow window the project notes follow */
    }
    function nearest() {
        var y = window.scrollY;
        return stops.reduce(function (best, s, i) { return Math.abs(s - y) < Math.abs(stops[best] - y) ? i : best; }, 0);
    }
    function go(i) {
        i = Math.max(0, Math.min(stops.length - 1, i));
        var from = window.scrollY, to = stops[i], time = calm ? 0 : 650, mine = ++run;
        target = i;
        began = performance.now();
        if (Math.abs(to - from) < 1) { run = 0; return; }
        (function step() {
            if (mine !== run) return;
            var k = time ? Math.min(1, (performance.now() - began) / time) : 1;
            window.scrollTo({ top: from + (to - from) * (1 - Math.pow(1 - k, 4)), behavior: 'instant' });
            if (k < 1) requestAnimationFrame(step);
            else run = 0;
        })();
    }
    var last = 0, sum = 0, spent = false, way = 0, recent = [], low = Infinity;
    function fresh() { sum = 0; spent = false; recent = []; low = Infinity; }
    /* One push, one frame. A trackpad starts softly, speeds up, and keeps
       sending after the fingers have left, not always evenly. All of that is
       the same push. A new one is: a pause first, the other direction, or a
       clear and lasting rise after the old push has died down. */
    function push(e) {
        if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        e.preventDefault();
        var now = performance.now(), s = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 40 : 1), dir = e.deltaY > 0 ? 1 : -1;
        if (!s) return;
        if (now - last > (now - began < 1500 ? 220 : 120)) fresh();
        else if (spent && now - began > 650) {
            recent.push(s);
            if (recent.length > 5) recent.shift();
            if (dir !== way) fresh();
            else if (recent.length === 5) {
                var least = Math.min.apply(null, recent), most = Math.max.apply(null, recent);
                var steady = least === most && s >= 60 && now - began > 900;   /* a mouse wheel kept turning */
                if (least > low * 1.6 + 12 || steady) fresh();
                else low = Math.min(low, most);
            }
        }
        last = now;
        if (spent) return;
        if (run && now - began < 400) { sum = 0; return; }
        sum += dir * s;
        if (Math.abs(sum) < 24) return;
        spent = true;
        way = dir;
        go((run ? target : nearest()) + dir);
    }

    measure();
    target = nearest();
    window.addEventListener('load', function () { measure(); target = nearest(); });
    if (document.fonts) document.fonts.ready.then(measure);
    var wide = window.innerWidth, tall = window.innerHeight;
    window.addEventListener('resize', function () {
        if (!mouse && wide === window.innerWidth) return;   /* a phone's address bar */
        var i = nearest();
        wide = window.innerWidth; tall = window.innerHeight;
        measure();
        if (mouse) { run = 0; window.scrollTo({ top: stops[Math.min(i, stops.length - 1)], behavior: 'instant' }); }
    });

    /* A very hard flick can run past the next stop. It is held there. */
    if (!mouse) {
        var held = true, above = 0, below = 0, touching = false, rest, loose;
        var free = function () {
            clearTimeout(rest);
            held = true;
            if (!root.classList.contains('is-held')) return;
            root.style.overflow = '';
            clearTimeout(loose);
            loose = setTimeout(function () {
                var y = window.scrollY, tries = 0;
                root.classList.remove('is-held');
                frames.forEach(function (f) { f.classList.remove('is-stop', 'is-stop-end'); });
                /* Safari moves on once the other stops are back. It is kept here. */
                (function stay() {
                    if (touching) return;
                    if (Math.abs(window.scrollY - y) > 2) window.scrollTo({ top: y, behavior: 'instant' });
                    if (++tries < 12) requestAnimationFrame(stay);
                })();
            }, 300);
        };
        window.addEventListener('touchstart', function () {
            var y = window.scrollY;
            touching = true;
            free();
            above = Math.max.apply(null, edges.filter(function (s) { return s < y - 8; }).concat(0));
            below = Math.min.apply(null, edges.filter(function (s) { return s > y + 8; }).concat(root.scrollHeight));
        }, { passive: true });
        window.addEventListener('touchend', function (e) { held = touching = e.touches.length > 0; }, { passive: true });
        window.addEventListener('scroll', function () {
            if (held || run) return;
            clearTimeout(rest);
            rest = setTimeout(free, 200);
            var y = window.scrollY, to = y > below + 2 ? below : y < above - 2 ? above : y;
            if (to === y) return;
            /* The browser still has a later stop in mind, so for now this is the only one. */
            var bar = document.querySelector('.shell-name').offsetHeight;
            clearTimeout(loose);
            root.classList.add('is-held');
            frames.forEach(function (f) {
                var top = Math.round(f.getBoundingClientRect().top + y - bar), begins = Math.abs(top - to) < 3;
                f.classList.toggle('is-stop', begins);
                f.classList.toggle('is-stop-end', !begins && top < to && top + f.offsetHeight > to + 3);
            });
            root.style.overflow = 'hidden';   /* ends the momentum */
            window.scrollTo({ top: to, behavior: 'instant' });
        }, { passive: true });
    }

    if (!mouse) return;
    /* A finger may rest anywhere in a frame taller than the screen. */
    function inside() {
        return frames.some(function (f) {
            if (!f.classList.contains('is-tall')) return false;
            var r = f.getBoundingClientRect(), bar = window.innerWidth > 1024 ? 0 : document.querySelector('.shell-name').offsetHeight;
            return r.height > window.innerHeight - bar + 2 && r.top <= bar + 2 && r.bottom >= window.innerHeight - 2;
        });
    }
    window.addEventListener('wheel', push, { passive: false });
    window.addEventListener('keydown', function (e) {
        if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT|VIDEO)$/.test(e.target.tagName)) return;
        if (e.key === ' ' && /^(A|BUTTON)$/.test(e.target.tagName)) return;
        var here = run ? target : nearest();
        var to = { ArrowDown: here + 1, PageDown: here + 1, ' ': here + (e.shiftKey ? -1 : 1), ArrowUp: here - 1, PageUp: here - 1, Home: 0, End: stops.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        go(to);
    });
    /* Moved some other way (scroll bar, Tab, a link): come to rest on a frame. */
    window.addEventListener('scroll', function () {
        clearTimeout(rest);
        if (!run) rest = setTimeout(function () {
            if (run || (!mouse && inside())) return;
            var i = nearest(), moved = window.scrollY - stops[target];
            if (i === target && Math.abs(moved) > 24) i += moved > 0 ? 1 : -1;   /* a small move is enough here too */
            go(i);
        }, 120);
    }, { passive: true });

    /* Over the app the wheel scrolls the app, and turns the page only when
       there is nothing left to scroll there. */
    function overApp() {
        var app = frame.contentWindow;
        app.addEventListener('wheel', function (e) {
            for (var el = e.target; el && el.nodeType === 1; el = el.parentElement) {
                var space = el.scrollHeight - el.clientHeight;
                if (space > 1 && /auto|scroll/.test(app.getComputedStyle(el).overflowY) &&
                    (e.deltaY > 0 ? el.scrollTop < space - 1 : el.scrollTop > 1)) {
                    last = performance.now(); spent = true; way = e.deltaY > 0 ? 1 : -1;
                    return;
                }
            }
            push(e);
        }, { passive: false });
    }
    frame.addEventListener('load', overApp);
    if (frame.contentDocument && frame.contentDocument.readyState === 'complete' && frame.contentWindow.location.href !== 'about:blank') overApp();
})();
