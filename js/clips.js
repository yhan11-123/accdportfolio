/* Short silent recordings, shared by the pages that have them.
   Nothing is downloaded until a recording is about to be seen. It plays
   while it is on screen and starts again from the top when it comes back.

   <video data-clip>        waits on its poster picture.
   <img data-clip="…">      is a still that loads lazily; a video takes its
                            place the first time it plays. If the video
                            cannot play, the still stays.

   With reduced motion on, nothing plays until the recording is clicked. */
(function () {
    var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

    function start(v) {
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
    }
    function stop(v) {
        v.pause();
        if (v.readyState) v.currentTime = 0;
    }

    var io = !still && 'IntersectionObserver' in window && new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
            var el = e.target, on = e.isIntersecting;
            if (el.tagName === 'IMG') { if (on) swap(el); }
            else if (on) start(el);
            else stop(el);
        });
    }, { threshold: 0.35 });

    function ready(v) {
        v.addEventListener('click', function () { if (v.paused) start(v); else stop(v); });
        if (io) io.observe(v);
    }

    /* The video takes over only once its first frame is there. */
    function swap(img) {
        if (img.dataset.busy) return;
        img.dataset.busy = '1';
        var v = document.createElement('video');
        v.muted = v.loop = v.playsInline = true;
        v.preload = 'auto';
        ['width', 'height'].forEach(function (k) { v.setAttribute(k, img.getAttribute(k)); });
        v.setAttribute('role', 'img');
        v.setAttribute('aria-label', img.alt);
        v.addEventListener('loadeddata', function () {
            v.className = img.className;
            v.style.cssText = img.style.cssText;
            if (io) io.unobserve(img);
            img.replaceWith(v);
            ready(v);
            if (!io) start(v);
        }, { once: true });
        v.addEventListener('error', function () { delete img.dataset.busy; });
        v.src = img.dataset.clip;
        v.load();
    }

    document.querySelectorAll('video[data-clip]').forEach(ready);
    document.querySelectorAll('img[data-clip]').forEach(function (img) {
        img.addEventListener('click', function () { swap(img); });
        if (io) io.observe(img);
    });
})();
