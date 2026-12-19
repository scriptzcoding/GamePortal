/* =====================================================
   GamePortal - categories.js  (Thể Loại)
   Biến mỗi thẻ thể loại thành liên kết sang Game Nổi Bật đã lọc sẵn,
   kèm số lượng game trong thể loại đó.
   ===================================================== */
GP.start(function () {
    'use strict';

    var cards = Array.prototype.slice.call(document.querySelectorAll('.category-card'));

    cards.forEach(function (card) {
        var heading = card.querySelector('h3');
        if (!heading) { return; }
        var title = heading.textContent.trim();
        var cat = GP.categories.filter(function (c) { return c.label === title; })[0];
        if (!cat) { return; }

        var count = GP.gamesByTags(cat.tags).length;
        var url = 'featured.html?category=' + cat.key;

        var hint = document.createElement('span');
        hint.className = 'card-link';
        hint.textContent = 'Xem ' + count + ' game thể loại này';
        card.appendChild(hint);

        card.classList.add('clickable');
        card.setAttribute('role', 'link');
        card.setAttribute('tabindex', '0');
        card.setAttribute('aria-label', title + ': ' + count + ' game');

        function go() { location.href = url; }
        card.addEventListener('click', go);
        card.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); }
        });
    });
});
