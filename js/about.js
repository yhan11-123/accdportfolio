/* About: the list of skills. A press on a skill folds its work out right
   under it, one skill at a time. The work is a strip to swipe through,
   and a picture opens its project. */
(function () {
    var root = document.documentElement;
    var items = [].slice.call(document.querySelectorAll('.can li'));
    var calm = matchMedia('(prefers-reduced-motion: reduce)');
    var hold;

    function pick(el) {
        items.forEach(function (x) {
            x.classList.toggle('is-on', x === el);
            x.querySelector('.skill').setAttribute('aria-expanded', x === el);
        });
    }

    /* When a proof above closes, the rows under it move up. The page
       follows, so the tapped row stays under the finger, or glides up
       just as far as its proof needs to be seen whole. */
    function keep(link, proof) {
        var from = link.getBoundingClientRect().top, start = performance.now();
        var need = link.offsetHeight + (proof ? proof.scrollHeight : 0);
        var to = Math.max(Math.min(from, innerHeight - need), 16);
        if (!proof) to = from;
        cancelAnimationFrame(hold);
        (function frame() {
            var k = calm.matches ? 1 : Math.min(1, (performance.now() - start) / 500);
            var by = link.getBoundingClientRect().top - from - (to - from) * k * k * (3 - 2 * k);
            if (Math.abs(by) >= 1) scrollBy({ top: by, behavior: 'instant' });
            if (performance.now() - start < 600) hold = requestAnimationFrame(frame);
        })();
    }
    ['touchstart', 'wheel'].forEach(function (type) {
        addEventListener(type, function () { cancelAnimationFrame(hold); }, { passive: true });
    });

    items.forEach(function (el) {
        var link = el.querySelector('.skill'), bar = document.createElement('span');
        bar.className = 'skill--bar';
        bar.setAttribute('aria-hidden', 'true');
        bar.innerHTML = link.innerHTML;
        link.appendChild(bar);

        link.addEventListener('click', function () {
            var on = el.classList.contains('is-on');
            keep(link, on ? null : el.querySelector('.proof'));
            pick(on ? null : el);
        });

        turn(el.querySelector('.strip'), link.textContent);
    });

    /* A finger or a trackpad swipes the strip by itself. A mouse can
       drag it, or click the edge of the next picture. */
    function turn(strip, name) {
        var works = [].slice.call(strip.children), last = works.length - 1, now = 0;
        var from = null, start = 0, moved = false;
        strip.setAttribute('role', 'group');
        strip.setAttribute('aria-label', name + ', examples');

        function left(i) { return works[i].offsetLeft - works[0].offsetLeft; }
        /* A picture seen whole opens its project; a cut one comes into view first. */
        function whole(w) {
            var r = w.getBoundingClientRect();
            return r.left >= -1 && r.right <= root.clientWidth + 1;
        }
        function go(i) {
            i = Math.max(0, Math.min(last, i));
            strip.scrollTo({ left: left(i), behavior: calm.matches ? 'instant' : 'smooth' });
        }
        function read() {
            now = Math.min(last, Math.round(strip.scrollLeft / left(1)));
            works.forEach(function (w, i) { w.classList.toggle('is-now', i === now); });
        }
        strip.addEventListener('scroll', read, { passive: true });

        strip.addEventListener('dragstart', function (e) { e.preventDefault(); });
        strip.addEventListener('pointerdown', function (e) {
            moved = false;
            if (e.pointerType !== 'mouse' || e.button) return;
            from = e.clientX;
            start = strip.scrollLeft;
        });
        addEventListener('pointermove', function (e) {
            if (from === null) return;
            if (!moved && Math.abs(e.clientX - from) < 5) return;
            moved = true;
            strip.classList.add('is-held');
            strip.scrollLeft = start + from - e.clientX;
        });
        ['pointerup', 'pointercancel'].forEach(function (type) {
            addEventListener(type, function (e) {
                if (from === null) return;
                var by = from - e.clientX, was = Math.round(start / left(1));
                from = null;
                if (!moved) return;
                go(Math.abs(by) > 40 ? was + (by > 0 ? 1 : -1) : was);
                /* Snapping comes back once it has arrived. */
                setTimeout(function () { if (from === null) strip.classList.remove('is-held'); }, 600);
            });
        });
        strip.addEventListener('click', function (e) {
            if (moved) { e.preventDefault(); moved = false; return; }
            var i = works.indexOf(e.target.closest('figure'));
            if (i < 0 || i === now || whole(works[i]) || e.metaKey || e.ctrlKey || e.shiftKey) return;
            if (e.detail === 0) return; /* pressed from the keyboard */
            e.preventDefault();
            go(i);
        });
        read();
    }

    root.classList.add('is-fold');
    /* Desktop starts with the whole list closed, a phone with the first one open. */
    pick(matchMedia('(min-width: 901px)').matches ? null : items[0]);
})();
