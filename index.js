/* =====================================================
   GamePortal - index.js  (Trang Chủ)
   Banner quảng cáo: tự chuyển mỗi 5 giây, bấm chấm tròn để chọn,
   tạm dừng khi rê chuột / focus / ẩn tab, tôn trọng "giảm chuyển động".
   ===================================================== */
GP.start(function () {
    'use strict';

    var box = document.querySelector('.promo-slider');
    if (!box) { return; }

    var slides = Array.prototype.slice.call(box.querySelectorAll('.promo-slide'));
    var dots = Array.prototype.slice.call(box.querySelectorAll('.promo-dot'));
    if (slides.length < 2) { return; }

    var DELAY = 5000;
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var current = 0, timer = null;

    function show(i) {
        current = (i + slides.length) % slides.length;
        slides.forEach(function (s, k) {
            var on = k === current;
            s.classList.toggle('active', on);
            s.setAttribute('aria-hidden', on ? 'false' : 'true');
            s.tabIndex = on ? 0 : -1;   // slide ẩn không nhận Tab
        });
        dots.forEach(function (d, k) {
            d.classList.toggle('active', k === current);
            d.setAttribute('aria-current', k === current ? 'true' : 'false');
        });
    }

    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function start() {
        stop();
        if (reduceMotion || document.hidden) { return; }
        timer = setInterval(function () { show(current + 1); }, DELAY);
    }

    dots.forEach(function (d, k) {
        d.addEventListener('click', function () { show(k); start(); });
    });

    // Phím mũi tên trái/phải khi đang focus trong banner
    box.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { show(current + 1); start(); }
        else if (e.key === 'ArrowLeft') { show(current - 1); start(); }
    });

    box.addEventListener('mouseenter', stop);
    box.addEventListener('mouseleave', start);
    box.addEventListener('focusin', stop);
    box.addEventListener('focusout', start);
    document.addEventListener('visibilitychange', function () { if (document.hidden) { stop(); } else { start(); } });

    show(0);
    start();
});
