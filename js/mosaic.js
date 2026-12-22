/* Starts the Wellchosen mosaic when it is first seen, and rests it when it is not. */
document.querySelectorAll('.mosaic').forEach(function (box) {
    if (!('IntersectionObserver' in window)) return box.classList.add('is-in', 'is-running');
    new IntersectionObserver(function (entries) {
        var seen = entries[entries.length - 1].isIntersecting;
        if (seen) box.classList.add('is-in');
        box.classList.toggle('is-running', seen);
    }, { threshold: 0.3 }).observe(box);
});
