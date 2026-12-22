/* The time where I am, in the first line of the page. */
(function () {
    var el = document.querySelector('.clock');
    var time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Los_Angeles' });
    function tick() {
        el.textContent = time.format(new Date()) + ' (LA)';
        setTimeout(tick, 60000 - Date.now() % 60000);
    }
    tick();
    el.hidden = false;
})();
