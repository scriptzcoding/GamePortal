/* =====================================================
   GamePortal - featured.js  (Game Nổi Bật)
   Tìm kiếm (không phân biệt dấu), lọc theo thể loại, sắp xếp.
   Bộ lọc được ghi lên URL (?category=...&q=...&sort=...) nên có thể chia sẻ.
   ===================================================== */
GP.start(function () {
    'use strict';

    var grid = document.querySelector('.grid-container');
    if (!grid) { return; }

    /* ----- Gắn dữ liệu cho từng thẻ game ----- */
    var items = [];
    Array.prototype.slice.call(grid.querySelectorAll('.card')).forEach(function (el, i) {
        var link = el.querySelector('a.btn-outline');
        var buy = el.querySelector('.btn-buy-sm');
        var game = link && GP.byId(GP.idFromHref(link.getAttribute('href')));
        if (!game || !buy) { return; }

        GP.bindGame(game, buy);
        var desc = el.querySelector('p');
        items.push({
            el: el,
            index: i,
            game: game,
            cat: GP.categoryOf(game.tag),
            text: GP.normalize(game.name + ' ' + game.tag + ' ' + (desc ? desc.textContent : ''))
        });
    });
    if (!items.length) { return; }

    /* ----- Thanh công cụ: tìm kiếm + sắp xếp + lọc thể loại ----- */
    var bar = document.createElement('div');
    bar.className = 'toolbar';
    bar.innerHTML =
        '<div class="toolbar-row">' +
            '<input type="search" id="game-search" placeholder="Tìm game theo tên hoặc thể loại..." aria-label="Tìm game">' +
            '<select id="game-sort" aria-label="Sắp xếp">' +
                '<option value="default">Sắp xếp: Mặc định</option>' +
                '<option value="price-asc">Giá: thấp đến cao</option>' +
                '<option value="price-desc">Giá: cao đến thấp</option>' +
                '<option value="name">Tên: A đến Z</option>' +
            '</select>' +
        '</div>' +
        '<div class="chips" id="game-chips"></div>' +
        '<p class="result-count" id="result-count" role="status"></p>';
    grid.parentNode.insertBefore(bar, grid);

    var noResult = document.createElement('p');
    noResult.className = 'no-result';
    noResult.textContent = 'Không tìm thấy game phù hợp. Hãy thử từ khóa hoặc thể loại khác.';
    noResult.hidden = true;
    grid.parentNode.insertBefore(noResult, grid.nextSibling);

    var searchInput = document.getElementById('game-search');
    var sortSelect = document.getElementById('game-sort');
    var chipBox = document.getElementById('game-chips');
    var countEl = document.getElementById('result-count');

    /* ----- Trạng thái ban đầu đọc từ URL ----- */
    var params = new URLSearchParams(location.search);
    var state = { q: params.get('q') || '', cat: 'all', sort: 'default' };

    var wantedCat = params.get('category');
    if (wantedCat && GP.categories.some(function (c) { return c.key === wantedCat; })) { state.cat = wantedCat; }
    var wantedSort = params.get('sort');
    if (wantedSort && sortSelect.querySelector('option[value="' + wantedSort + '"]')) { state.sort = wantedSort; }

    searchInput.value = state.q;
    sortSelect.value = state.sort;

    [{ key: 'all', label: 'Tất cả' }].concat(GP.categories).forEach(function (c) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip';
        b.setAttribute('data-cat', c.key);
        b.textContent = c.label;
        chipBox.appendChild(b);
    });

    function syncUrl() {
        var p = new URLSearchParams();
        if (state.cat !== 'all') { p.set('category', state.cat); }
        if (state.q.trim()) { p.set('q', state.q.trim()); }
        if (state.sort !== 'default') { p.set('sort', state.sort); }
        var qs = p.toString();
        try { history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '')); } catch (e) { /* bỏ qua */ }
    }

    function apply() {
        var q = GP.normalize(state.q.trim());
        var list = items.filter(function (it) {
            return (state.cat === 'all' || it.cat === state.cat) && (!q || it.text.indexOf(q) !== -1);
        });

        list.sort(function (a, b) {
            if (state.sort === 'price-asc') { return a.game.price - b.game.price; }
            if (state.sort === 'price-desc') { return b.game.price - a.game.price; }
            if (state.sort === 'name') { return a.game.name.localeCompare(b.game.name); }
            return a.index - b.index;
        });

        items.forEach(function (it) { it.el.style.display = 'none'; });
        list.forEach(function (it) { it.el.style.display = ''; grid.appendChild(it.el); });

        noResult.hidden = list.length > 0;
        countEl.textContent = 'Hiển thị ' + list.length + ' / ' + items.length + ' game';
        Array.prototype.forEach.call(chipBox.querySelectorAll('.chip'), function (c) {
            var on = c.getAttribute('data-cat') === state.cat;
            c.classList.toggle('active', on);
            c.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        syncUrl();
    }

    searchInput.addEventListener('input', function (e) { state.q = e.target.value; apply(); });
    sortSelect.addEventListener('change', function (e) { state.sort = e.target.value; apply(); });
    chipBox.addEventListener('click', function (e) {
        var chip = e.target.closest('.chip');
        if (chip) { state.cat = chip.getAttribute('data-cat'); apply(); }
    });

    apply();
});
