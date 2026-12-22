/* Live pieces.
   Each box starts as a still. With a mouse the prototype loads when
   the box comes near the screen and is dropped again away from it, so
   only a few run at once. On touch screens a live slider under the
   thumb would catch the page's scroll, so there it waits for "Try it".

   data-frame is "W H x y w": the prototype is laid out W by H and the
   box shows the part of it that starts at x, y and is w wide. The
   frame itself does not scroll, so the wheel goes on moving this page.

   A box without data-frame holds a piece kept on this site. It fills
   the box and sends the height it needs as it unfolds. */
(function () {
    var touch = matchMedia('(hover: none)').matches;
    var boxes = Array.from(document.querySelectorAll('.live'));

    function fit(box) {
        var f = box.querySelector('iframe');
        if (!f || !box.dataset.frame) return;
        var n = box.dataset.frame.split(' ').map(Number), k = box.clientWidth / n[4];
        f.style.transform = 'translate(' + -n[2] * k + 'px,' + -n[3] * k + 'px) scale(' + k + ')';
    }
    function start(box) {
        if (box.querySelector('iframe')) return;
        var f = document.createElement('iframe');
        f.setAttribute('aria-label', box.dataset.title); /* title would pop up on hover */
        f.setAttribute('scrolling', 'no');
        if (box.dataset.frame) {
            var n = box.dataset.frame.split(' ');
            f.style.width = n[0] + 'px';
            f.style.height = n[1] + 'px';
        }
        f.addEventListener('load', function () { box.classList.add('is-live'); });
        f.src = box.dataset.src;
        box.appendChild(f);
        fit(box);
    }
    function stop(box) {
        var f = box.querySelector('iframe');
        if (f) { f.remove(); box.classList.remove('is-live', 'is-open'); }
    }

    var size = new ResizeObserver(function (es) { es.forEach(function (e) { fit(e.target); }); });
    boxes.forEach(function (b) { size.observe(b); });

    function offer(box) {
        if (box.querySelector('button, iframe')) return;
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', 'Try it. ' + box.dataset.title);
        b.innerHTML = '<span>Try it</span>';
        b.addEventListener('click', function () {
            b.remove();
            start(box);
            box.querySelector('iframe').focus();
        });
        box.appendChild(b);
    }

    var near = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
            var box = e.target;
            if (!e.isIntersecting) stop(box);
            if (touch && box.dataset.frame) offer(box);
            else if (e.isIntersecting) start(box);
        });
    }, { rootMargin: '15% 0px' });

    addEventListener('message', function (e) {
        if (e.origin !== location.origin || !e.data || e.data.playground !== 'height') return;
        boxes.forEach(function (box) {
            var f = box.querySelector('iframe');
            if (f && f.contentWindow === e.source && !box.dataset.frame) box.style.height = e.data.height + 'px';
        });
    });

    /* A piece that unfolds when used gets a taller box from the first
       click or key inside it. The page cannot see into the frame, only
       that it has the focus. */
    boxes.filter(function (b) { return 'opens' in b.dataset; }).forEach(function (box) {
        var watching;
        function look() {
            var a = document.activeElement;
            if (a && a.tagName === 'IFRAME' && box.contains(a)) { box.classList.add('is-open'); clearInterval(watching); }
        }
        addEventListener('blur', function () { setTimeout(look); });
        box.addEventListener('mouseenter', function () { clearInterval(watching); watching = setInterval(look, 120); });
        box.addEventListener('mouseleave', function () { clearInterval(watching); });
    });

    /* Stills first, so the page never opens on empty boxes. */
    function watch() { boxes.forEach(function (b) { near.observe(b); }); }
    if (document.readyState === 'complete') watch();
    else addEventListener('load', watch);
})();
