/* =====================================================
   GamePortal - common.js
   Phần lõi dùng chung cho MỌI trang (JS thuần, không thư viện).
   Dữ liệu lưu bằng localStorage (chỉ để demo, không có server).

   Gồm: thanh điều hướng, tài khoản, giỏ hàng + mã giảm giá,
   thư viện game, ngăn kéo (drawer), toast, xử lý ảnh lỗi, chatbot.

   Mỗi trang có một file JS riêng (index.js, featured.js, ...) và
   gọi GP.start(function () { ... }) để chạy phần riêng của trang đó.
   Thứ tự nạp:  games-data.js  ->  common.js  ->  <trang>.js
   ===================================================== */
(function () {
    'use strict';

    var GAMES = window.GP_GAMES || [];
    var CATS = window.GP_CATEGORIES || [];

    /* ---------- Cấu hình ---------- */
    var KEY = {
        users: 'gp_users',
        session: 'gp_session',
        cart: 'gp_cart',
        coupon: 'gp_coupon',
        library: 'gp_library_',   // + tên đăng nhập
        next: 'gp_next',          // trang cần quay lại sau khi đăng nhập
        chat: 'gp_chat',
        chatOpen: 'gp_chat_open'
    };

    // Mã giảm giá demo: mã -> tỉ lệ giảm
    var COUPONS = { GAMEPORTAL10: 0.1, WELCOME20: 0.2 };

    /* ---------- Hàm tiện ích ---------- */
    function $(sel, root) { return (root || document).querySelector(sel); }
    function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

    function load(key, fallback, store) {
        try {
            var raw = (store || localStorage).getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch (e) { return fallback; }
    }
    function save(key, value, store) {
        try { (store || localStorage).setItem(key, JSON.stringify(value)); } catch (e) { /* bộ nhớ đầy hoặc bị chặn */ }
    }
    function remove(key, store) {
        try { (store || localStorage).removeItem(key); } catch (e) { /* bỏ qua */ }
    }

    function esc(str) {
        return String(str).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function formatPrice(n) {
        return n === 0 ? 'Miễn Phí' : n.toLocaleString('vi-VN') + '₫';
    }

    function parsePrice(text) {
        var digits = String(text).replace(/\D/g, '');
        return digits ? parseInt(digits, 10) : 0;   // "Miễn Phí" -> 0
    }

    // Bỏ dấu tiếng Việt để tìm kiếm không phân biệt dấu
    function normalize(str) {
        return String(str).toLowerCase()
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd');
    }

    // Băm mật khẩu đơn giản để không lưu chữ thô. CHỈ DÙNG CHO DEMO,
    // web thật phải xử lý mật khẩu ở server.
    function hashPassword(s) {
        var h = 5381;
        for (var i = 0; i < s.length; i++) { h = ((h << 5) + h + s.charCodeAt(i)) | 0; }
        return (h >>> 0).toString(36) + ':' + s.length;
    }

    function currentPage() {
        return location.pathname.split('/').pop() || 'index.html';
    }

    /* ---------- Tra cứu game ---------- */
    function byId(id) {
        return GAMES.filter(function (g) { return g.id === id; })[0] || null;
    }

    function idFromHref(href) {
        var m = String(href || '').match(/chi-tiet-([^\/?#]+)\.html/);
        return m ? m[1] : null;
    }

    function categoryOf(tag) {
        for (var i = 0; i < CATS.length; i++) {
            if (CATS[i].tags.indexOf(tag) !== -1) { return CATS[i].key; }
        }
        return 'other';
    }

    function gamesByTags(tags) {
        return GAMES.filter(function (g) { return tags.indexOf(g.tag) !== -1; });
    }

    /* ---------- Thông báo (toast) ---------- */
    var toastWrap;
    function toast(message, type) {
        if (!toastWrap) {
            toastWrap = document.createElement('div');
            toastWrap.className = 'toast-wrap';
            document.body.appendChild(toastWrap);
        }
        var t = document.createElement('div');
        t.className = 'toast' + (type ? ' toast-' + type : '');
        t.setAttribute('role', 'status');
        t.textContent = message;
        toastWrap.appendChild(t);
        setTimeout(function () { t.classList.add('hide'); }, 2800);
        setTimeout(function () { if (t.parentNode) { t.parentNode.removeChild(t); } }, 3200);
    }

    /* ---------- Tài khoản ---------- */
    function getUser() { return load(KEY.session, null); }

    function getLibrary() {
        var u = getUser();
        return u ? load(KEY.library + u.username, []) : [];
    }
    function saveLibrary(list) {
        var u = getUser();
        if (u) { save(KEY.library + u.username, list); }
    }
    function isOwned(id) {
        return getLibrary().some(function (g) { return g.id === id; });
    }

    function requireLogin() {
        if (getUser()) { return true; }
        save(KEY.next, currentPage(), sessionStorage);
        toast('Vui lòng đăng nhập để tiếp tục.', 'info');
        setTimeout(function () { location.href = 'login.html'; }, 700);
        return false;
    }

    function logout() {
        remove(KEY.session);
        location.reload();
    }

    // Đăng ký. Trả về { ok, message }
    function register(username, email, password) {
        username = String(username).trim();
        email = String(email).trim().toLowerCase();

        if (!/^[A-Za-z0-9_.]{3,20}$/.test(username)) {
            return { ok: false, message: 'Tên đăng nhập gồm 3–20 ký tự: chữ cái, số, dấu _ hoặc dấu chấm.' };
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return { ok: false, message: 'Email không hợp lệ.' };
        }
        if (password.length < 6) {
            return { ok: false, message: 'Mật khẩu cần ít nhất 6 ký tự.' };
        }

        var users = load(KEY.users, []);
        if (users.some(function (u) { return u.username.toLowerCase() === username.toLowerCase(); })) {
            return { ok: false, message: 'Tên đăng nhập này đã được sử dụng.' };
        }
        if (users.some(function (u) { return u.email === email; })) {
            return { ok: false, message: 'Email này đã được đăng ký.' };
        }

        users.push({ username: username, email: email, pass: hashPassword(password) });
        save(KEY.users, users);
        return { ok: true, username: username };
    }

    // Đăng nhập bằng tên đăng nhập hoặc email. Trả về { ok, message }
    function login(identifier, password) {
        var id = String(identifier).trim().toLowerCase();
        var pass = hashPassword(password);
        var user = load(KEY.users, []).filter(function (u) {
            return (u.username.toLowerCase() === id || u.email === id) && u.pass === pass;
        })[0];

        if (!user) { return { ok: false, message: 'Sai tên đăng nhập/email hoặc mật khẩu.' }; }
        save(KEY.session, { username: user.username, email: user.email });
        return { ok: true };
    }

    // Trang cần quay lại sau khi đăng nhập (chỉ nhận tên file .html, tránh redirect lạ)
    function popNextPage() {
        var next = load(KEY.next, null, sessionStorage);
        remove(KEY.next, sessionStorage);
        return (next && /^[\w-]+\.html$/.test(next)) ? next : 'index.html';
    }

    /* ---------- Giỏ hàng & mã giảm giá ---------- */
    function getCart() { return load(KEY.cart, []); }
    function setCart(list) { save(KEY.cart, list); }
    function inCart(id) { return getCart().some(function (g) { return g.id === id; }); }

    // Mã giảm giá được lưu lại, nên không mất khi chuyển trang
    function getCoupon() {
        var c = load(KEY.coupon, null);
        return (c && COUPONS[c]) ? c : null;
    }
    function setCoupon(code) {
        if (code) { save(KEY.coupon, code); } else { remove(KEY.coupon); }
    }

    function toCartItem(game) {
        return { id: game.id, name: game.name, price: game.price, tag: game.tag, href: game.href, image: game.image || '' };
    }

    function addToCart(game, announce) {
        if (isOwned(game.id)) {
            toast('Bạn đã sở hữu "' + game.name + '".', 'info');
            return false;
        }
        if (inCart(game.id)) {
            if (announce) { toast('"' + game.name + '" đã có trong giỏ hàng.', 'info'); }
            return false;
        }
        var cart = getCart();
        cart.push(toCartItem(game));
        setCart(cart);
        refreshStates();
        if (announce) { toast('Đã thêm "' + game.name + '" vào giỏ hàng.', 'success'); }
        return true;
    }

    function removeFromCart(id) {
        setCart(getCart().filter(function (g) { return g.id !== id; }));
        refreshStates();
    }

    function cartTotals() {
        var code = getCoupon();
        var subtotal = getCart().reduce(function (s, g) { return s + g.price; }, 0);
        var rate = code ? COUPONS[code] : 0;
        var discount = Math.round(subtotal * rate);
        return { subtotal: subtotal, discount: discount, total: subtotal - discount, rate: rate, code: code };
    }

    function addToLibrary(lib, game, paid, now) {
        if (!lib.some(function (x) { return x.id === game.id; })) {
            var item = toCartItem(game);
            item.paid = paid;
            item.date = now;
            lib.push(item);
        }
    }

    // Game miễn phí: nhận thẳng vào thư viện (cần đăng nhập)
    function claimFree(game) {
        if (!requireLogin()) { return; }
        var lib = getLibrary();
        addToLibrary(lib, game, 0, new Date().toISOString());
        saveLibrary(lib);
        setCart(getCart().filter(function (g) { return g.id !== game.id; }));
        refreshStates();
        toast('Đã thêm "' + game.name + '" vào thư viện của bạn.', 'success');
    }

    function buyNow(game) {
        if (isOwned(game.id)) { return; }
        if (game.price === 0) { claimFree(game); return; }
        addToCart(game, false);
        openDrawer('cart');
    }

    function checkout() {
        if (!requireLogin()) { return; }
        var cart = getCart();
        if (!cart.length) { return; }

        var btn = $('#checkout-btn', drawer);
        if (btn) { btn.disabled = true; btn.textContent = 'Đang xử lý...'; }

        setTimeout(function () {
            var rate = cartTotals().rate;
            var lib = getLibrary();
            var now = new Date().toISOString();
            cart.forEach(function (g) { addToLibrary(lib, g, Math.round(g.price * (1 - rate)), now); });
            saveLibrary(lib);
            setCart([]);
            setCoupon(null);
            drawerView = 'library';
            refreshStates();
            toast('Thanh toán thành công (mô phỏng). Game đã được thêm vào thư viện!', 'success');
        }, 800);
    }

    /* ---------- Ngăn kéo giỏ hàng / thư viện ---------- */
    var overlay, drawer, drawerView = null, lastFocus = null;

    function buildDrawer() {
        overlay = document.createElement('div');
        overlay.className = 'drawer-overlay';

        drawer = document.createElement('aside');
        drawer.className = 'drawer';
        drawer.setAttribute('role', 'dialog');
        drawer.setAttribute('aria-modal', 'true');
        drawer.setAttribute('aria-labelledby', 'drawer-title');
        drawer.innerHTML =
            '<div class="drawer-head">' +
                '<h3 id="drawer-title"></h3>' +
                '<button type="button" class="drawer-close" aria-label="Đóng">&times;</button>' +
            '</div>' +
            '<div class="drawer-body"></div>';

        document.body.appendChild(overlay);
        document.body.appendChild(drawer);

        overlay.addEventListener('click', closeDrawer);
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') { closeDrawer(); }
        });

        drawer.addEventListener('click', function (e) {
            var t = e.target;
            if (t.closest('.drawer-close')) { closeDrawer(); return; }

            var rm = t.closest('[data-remove]');
            if (rm) { removeFromCart(rm.getAttribute('data-remove')); return; }

            if (t.closest('#apply-coupon')) { applyCoupon(); return; }
            if (t.closest('#checkout-btn')) { checkout(); return; }

            var play = t.closest('[data-play]');
            if (play) { toast('Đang tải "' + play.getAttribute('data-play') + '"... (mô phỏng)', 'info'); return; }
        });

        // Nhấn Enter trong ô mã giảm giá = bấm "Áp dụng"
        drawer.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' && e.target.id === 'coupon-input') { e.preventDefault(); applyCoupon(); }
        });
    }

    function openDrawer(view) {
        lastFocus = document.activeElement;
        drawerView = view;
        renderDrawer();
        overlay.classList.add('open');
        drawer.classList.add('open');
        document.body.style.overflow = 'hidden';
        var close = $('.drawer-close', drawer);
        if (close) { close.focus(); }
    }

    function closeDrawer() {
        if (!drawer || !drawer.classList.contains('open')) { return; }
        overlay.classList.remove('open');
        drawer.classList.remove('open');
        document.body.style.overflow = '';
        drawerView = null;
        if (lastFocus && lastFocus.focus) { lastFocus.focus(); }
    }

    function renderDrawer() {
        if (drawerView === 'cart') { renderCart(); }
        else if (drawerView === 'library') { renderLibrary(); }
    }

    function thumb(game) {
        var src = game.image || ('images/' + game.id + '.jpg');
        return '<img class="drawer-thumb" src="' + esc(src) + '" alt="">';
    }

    function renderCart() {
        var body = $('.drawer-body', drawer);
        $('#drawer-title', drawer).textContent = 'Giỏ Hàng';
        var cart = getCart();

        if (!cart.length) {
            body.innerHTML =
                '<p class="drawer-empty">Giỏ hàng của bạn đang trống.</p>' +
                '<a class="btn drawer-btn" href="featured.html">Xem Game Nổi Bật</a>';
            return;
        }

        var t = cartTotals();
        var items = cart.map(function (g) {
            return '<li class="drawer-item">' + thumb(g) +
                '<div class="drawer-info">' +
                    '<a href="' + esc(g.href) + '">' + esc(g.name) + '</a>' +
                    '<span class="drawer-sub">' + esc(g.tag) + '</span>' +
                '</div>' +
                '<span class="drawer-price">' + formatPrice(g.price) + '</span>' +
                '<button type="button" class="drawer-remove" data-remove="' + esc(g.id) + '" aria-label="Xóa ' + esc(g.name) + '">&times;</button>' +
            '</li>';
        }).join('');

        body.innerHTML =
            '<ul class="drawer-list">' + items + '</ul>' +
            '<div class="coupon-row">' +
                '<input type="text" id="coupon-input" placeholder="Mã giảm giá" aria-label="Mã giảm giá" value="' + esc(t.code || '') + '">' +
                '<button type="button" class="btn-outline" id="apply-coupon">Áp dụng</button>' +
            '</div>' +
            '<p class="coupon-msg" id="coupon-msg" role="status">' + (t.code ? 'Đang áp dụng mã ' + esc(t.code) + ' (-' + Math.round(t.rate * 100) + '%)' : '') + '</p>' +
            '<div class="drawer-summary">' +
                '<div><span>Tạm tính</span><span>' + formatPrice(t.subtotal) + '</span></div>' +
                (t.discount ? '<div><span>Giảm giá</span><span>-' + formatPrice(t.discount) + '</span></div>' : '') +
                '<div class="drawer-total"><span>Tổng cộng</span><span>' + formatPrice(t.total) + '</span></div>' +
            '</div>' +
            '<button type="button" class="btn drawer-btn" id="checkout-btn">Thanh Toán</button>' +
            '<p class="purchase-note">Thanh toán ở chế độ mô phỏng, không có giao dịch thật.</p>';
    }

    function applyCoupon() {
        var input = $('#coupon-input', drawer);
        var code = input.value.trim().toUpperCase();
        if (!code) { setCoupon(null); renderCart(); return; }
        if (!COUPONS[code]) {
            var msg = $('#coupon-msg', drawer);
            msg.textContent = 'Mã giảm giá không hợp lệ.';
            msg.className = 'coupon-msg error';
            return;
        }
        setCoupon(code);
        renderCart();
    }

    function renderLibrary() {
        var body = $('.drawer-body', drawer);
        $('#drawer-title', drawer).textContent = 'Thư Viện Của Tôi';
        var lib = getLibrary();

        if (!getUser()) {
            body.innerHTML =
                '<p class="drawer-empty">Đăng nhập để xem thư viện game của bạn.</p>' +
                '<a class="btn drawer-btn" href="login.html">Đăng Nhập</a>';
            return;
        }
        if (!lib.length) {
            body.innerHTML =
                '<p class="drawer-empty">Thư viện đang trống. Mua hoặc nhận một game để bắt đầu.</p>' +
                '<a class="btn drawer-btn" href="featured.html">Xem Game Nổi Bật</a>';
            return;
        }

        body.innerHTML = '<ul class="drawer-list">' + lib.map(function (g) {
            return '<li class="drawer-item">' + thumb(g) +
                '<div class="drawer-info">' +
                    '<a href="' + esc(g.href) + '">' + esc(g.name) + '</a>' +
                    '<span class="drawer-sub">Ngày thêm: ' + new Date(g.date).toLocaleDateString('vi-VN') + ' · ' + formatPrice(g.paid) + '</span>' +
                '</div>' +
                '<button type="button" class="btn-buy-sm" data-play="' + esc(g.name) + '">Tải</button>' +
            '</li>';
        }).join('') + '</ul>';
    }

    /* ---------- Thanh điều hướng ---------- */
    var cartBadge;

    function buildNavbar() {
        var list = $('.nav-links');
        if (!list) { return; }
        var user = getUser();

        // Nếu đã đăng nhập: "Đăng Nhập" -> "Đăng Xuất (tên)"
        var loginLink = $('a[href="login.html"]', list);
        if (user && loginLink) {
            loginLink.textContent = 'Đăng Xuất (' + user.username + ')';
            loginLink.setAttribute('href', '#');
            loginLink.addEventListener('click', function (e) { e.preventDefault(); logout(); });
        }

        if (user) {
            var libLi = document.createElement('li');
            libLi.innerHTML = '<button type="button" class="nav-btn">Thư Viện</button>';
            $('button', libLi).addEventListener('click', function () { openDrawer('library'); });
            list.appendChild(libLi);
        }

        var cartLi = document.createElement('li');
        cartLi.innerHTML = '<button type="button" class="nav-btn">Giỏ Hàng <span class="cart-badge">0</span></button>';
        $('button', cartLi).addEventListener('click', function () { openDrawer('cart'); });
        list.appendChild(cartLi);
        cartBadge = $('.cart-badge', cartLi);
    }

    /* ---------- Ảnh lỗi: thử .svg, nếu vẫn lỗi thì hiện ô nền thay icon vỡ ---------- */
    function initImages() {
        function mark(img) { img.classList.add('img-missing'); }
        $$('img').forEach(function (img) {
            if (img.complete && img.naturalWidth === 0) { mark(img); }
        });
        document.addEventListener('error', function (e) {
            var img = e.target;
            if (!img || img.tagName !== 'IMG') { return; }
            if (!img.dataset.triedSvg && /\.jpe?g(?:$|\?)/i.test(img.getAttribute('src') || '')) {
                img.dataset.triedSvg = '1';
                img.src = img.src.replace(/\.jpe?g(?=$|\?)/i, '.svg');
                return;
            }
            mark(img);
        }, true);
    }

    /* ---------- Trạng thái các nút Mua / Giỏ hàng ---------- */
    var bindings = [];   // { game, buy, cart }

    // Gắn một game với nút "Mua Ngay/Tải Về" (và nút giỏ hàng nếu có)
    function bindGame(game, buy, cart) {
        buy.addEventListener('click', function () { buyNow(game); });
        if (cart) {
            cart.addEventListener('click', function () {
                if (inCart(game.id)) { openDrawer('cart'); } else { addToCart(game, true); }
            });
        }
        bindings.push({ game: game, buy: buy, cart: cart || null });
    }

    function refreshStates() {
        if (cartBadge) {
            var n = getCart().length;
            cartBadge.textContent = n;
            cartBadge.classList.toggle('empty', n === 0);
        }

        bindings.forEach(function (b) {
            var owned = isOwned(b.game.id);
            var free = b.game.price === 0;

            if (owned) {
                b.buy.textContent = 'Đã Sở Hữu';
                b.buy.disabled = true;
            } else {
                b.buy.textContent = free ? 'Tải Về' : 'Mua Ngay';
                b.buy.disabled = false;
            }

            if (b.cart) {
                b.cart.style.display = owned ? 'none' : '';
                b.cart.textContent = inCart(b.game.id) ? 'Đã Có Trong Giỏ — Xem Giỏ Hàng' : 'Thêm Vào Giỏ Hàng';
            }
        });

        if (drawerView) { renderDrawer(); }
    }

    /* ---------- Trang chi tiết game (dùng chung cho 12 file chi-tiet-*.js) ---------- */
    function initDetail(id) {
        var game = byId(id);
        var buy = $('.buy-btn');
        var cart = $('.cart-btn');
        if (!game || !buy) {
            if (window.console) { console.warn('GamePortal: không tìm thấy game "' + id + '" trong games-data.js'); }
            return;
        }

        // Cảnh báo (chỉ trong console) nếu giá trên HTML khác với dữ liệu
        var shown = $('.price-large');
        if (shown && parsePrice(shown.textContent) !== game.price && window.console) {
            console.warn('GamePortal: giá trên trang "' + id + '" khác với games-data.js');
        }

        bindGame(game, buy, cart);
    }

    /* ---------- Chatbot ---------- */
    // Từ khóa thể loại -> nhãn (tag). Mục cụ thể đặt trước mục chung.
    var TOPICS = [
        { re: /sci-?fi|khong gian|vu tru/,            tags: ['Sci-Fi'] },
        { re: /souls/,                                tags: ['Souls-like'] },
        { re: /dua xe|racing|\bdua\b/,                tags: ['Đua Xe'] },
        { re: /ban sung|shooter|fps/,                 tags: ['Tactical FPS', 'Bắn Súng'] },
        { re: /the thao|bong da|sport/,               tags: ['Thể Thao'] },
        { re: /chien thuat|mo phong|strategy/,        tags: ['Chiến Thuật', 'Sci-Fi'] },
        { re: /fantasy|phieu luu|nhap vai|rpg/,       tags: ['Fantasy', 'Hành Động RPG', 'Souls-like'] }
    ];

    function suggest(list) {
        return 'Gợi ý: ' + list.map(function (g) { return g.name + ' (' + formatPrice(g.price) + ')'; }).join(', ') + '.';
    }

    function replyTo(raw) {
        var q = normalize(raw.trim());
        if (!q) { return 'Bạn muốn hỏi về game, giá, thể loại hay mã giảm giá?'; }

        if (/^(hi|hello|chao|xin chao|hey)\b/.test(q)) {
            var user = getUser();
            return 'Chào ' + (user ? user.username : 'bạn') + '! Mình là trợ lý GamePortal. Hỏi mình tên game, giá, thể loại, hoặc mã giảm giá nhé.';
        }

        if (/ma giam|coupon|khuyen mai|giam gia/.test(q)) {
            var codes = Object.keys(COUPONS).map(function (c) { return c + ' giảm ' + Math.round(COUPONS[c] * 100) + '%'; });
            return 'Có ' + codes.length + ' mã giảm giá nhập trong giỏ hàng: ' + codes.join(', ') + '. Thanh toán trên web này là mô phỏng, không trừ tiền thật.';
        }

        if (/dang nhap|dang ky|tai khoan|mat khau/.test(q)) {
            return 'Vào trang Đăng Nhập để tạo tài khoản hoặc đăng nhập. Mua game và xem thư viện cần đăng nhập. Mật khẩu chỉ lưu trên trình duyệt của bạn để demo.';
        }

        if (/gio hang|thanh toan|mua game|mua ngay/.test(q)) {
            return 'Bấm Mua Ngay hoặc Thêm Vào Giỏ Hàng trên thẻ game. Mở Giỏ Hàng trên thanh menu, nhập mã nếu có, rồi bấm Thanh Toán. Game miễn phí thì bấm Tải Về để nhận vào thư viện.';
        }

        if (/mien phi|free/.test(q)) {
            var free = GAMES.filter(function (g) { return g.price === 0; });
            return free.length ? 'Game miễn phí hiện có: ' + free.map(function (g) { return g.name; }).join(', ') + '.'
                               : 'Hiện chưa có game miễn phí.';
        }

        // Hỏi đúng tên game
        var named = GAMES.filter(function (g) { return q.indexOf(normalize(g.name)) !== -1; });
        if (named.length) {
            return named.map(function (g) {
                return g.name + ' thuộc thể loại ' + g.tag + ', giá ' + formatPrice(g.price) + '.';
            }).join(' ');
        }

        // Hỏi theo tên thể loại ở trang Thể Loại
        var fromCats = [];
        CATS.forEach(function (c) {
            if (q.indexOf(normalize(c.label)) !== -1 || q.split(/\s+/).indexOf(c.key) !== -1) {
                gamesByTags(c.tags).forEach(function (g) { if (fromCats.indexOf(g) === -1) { fromCats.push(g); } });
            }
        });
        if (fromCats.length) { return suggest(fromCats); }

        // Hỏi theo từ khóa thể loại
        for (var i = 0; i < TOPICS.length; i++) {
            if (TOPICS[i].re.test(q)) {
                var found = gamesByTags(TOPICS[i].tags);
                if (found.length) { return suggest(found); }
            }
        }

        if (/the loai|loai game|category/.test(q)) {
            return 'Bốn thể loại: ' + CATS.map(function (c) { return c.label; }).join(', ') + '. Mở trang Thể Loại rồi bấm một thẻ để lọc game.';
        }

        if (/\bgia\b|bao nhieu|re nhat|dat nhat|thap nhat|cao nhat|price/.test(q)) {
            var sorted = GAMES.slice().sort(function (a, b) { return a.price - b.price; });
            var last = sorted[sorted.length - 1];
            if (/re nhat|thap nhat/.test(q)) { return 'Rẻ nhất là ' + sorted[0].name + ' (' + formatPrice(sorted[0].price) + ').'; }
            if (/dat nhat|cao nhat/.test(q)) { return 'Đắt nhất là ' + last.name + ' (' + formatPrice(last.price) + ').'; }
            return 'Cửa hàng đang có ' + GAMES.length + ' game, từ ' + formatPrice(sorted[0].price) + ' đến ' + formatPrice(last.price) + '.';
        }

        if (/game nao|danh sach|co gi|catalog|cua hang|tat ca/.test(q)) {
            return 'Đang có ' + GAMES.length + ' game: ' + GAMES.map(function (g) { return g.name; }).join(', ') + '.';
        }

        // Gõ một phần tên game
        var loose = GAMES.filter(function (g) {
            return normalize(g.name).split(/\s+/).some(function (w) { return w.length > 3 && q.indexOf(w) !== -1; });
        });
        if (loose.length) {
            return 'Có phải bạn đang tìm ' + loose.map(function (g) { return g.name + ' (' + formatPrice(g.price) + ', ' + g.tag + ')'; }).join('; ') + '?';
        }

        return 'Mình chưa hiểu câu đó. Thử hỏi "game rẻ nhất", "mã giảm giá", "game đua xe", hoặc tên một tựa game.';
    }

    function initChat() {
        var root = document.createElement('div');
        root.className = 'chat-widget';
        root.innerHTML =
            '<button type="button" class="chat-toggle" aria-expanded="false" aria-controls="chat-panel">' +
                '<span class="chat-toggle-icon" aria-hidden="true">💬</span>' +
                '<span>Trợ lý</span>' +
            '</button>' +
            '<section class="chat-panel" id="chat-panel" hidden aria-label="Trợ lý GamePortal">' +
                '<header class="chat-head">' +
                    '<div><strong>Trợ lý GamePortal</strong><p>Hỏi về game, giá và khuyến mãi</p></div>' +
                    '<button type="button" class="chat-close" aria-label="Đóng trò chuyện">&times;</button>' +
                '</header>' +
                '<div class="chat-log" role="log" aria-live="polite"></div>' +
                '<div class="chat-quick">' +
                    '<button type="button">Game rẻ nhất</button>' +
                    '<button type="button">Mã giảm giá</button>' +
                    '<button type="button">Game đua xe</button>' +
                '</div>' +
                '<form class="chat-form">' +
                    '<input type="text" maxlength="240" placeholder="Nhập câu hỏi..." aria-label="Tin nhắn">' +
                    '<button type="submit" class="btn">Gửi</button>' +
                '</form>' +
            '</section>';
        document.body.appendChild(root);

        var panel = $('.chat-panel', root);
        var toggle = $('.chat-toggle', root);
        var log = $('.chat-log', root);
        var form = $('.chat-form', root);
        var input = $('input', form);

        // Lịch sử trò chuyện giữ lại khi chuyển trang (chỉ trong phiên hiện tại)
        var history = load(KEY.chat, [], sessionStorage);

        function render(text, who) {
            var row = document.createElement('div');
            row.className = 'chat-msg chat-msg-' + who;
            var bubble = document.createElement('p');
            bubble.textContent = text;
            row.appendChild(bubble);
            log.appendChild(row);
            log.scrollTop = log.scrollHeight;
        }

        function addMsg(text, who) {
            render(text, who);
            history.push({ who: who, text: text });
            save(KEY.chat, history.slice(-40), sessionStorage);
        }

        function ask(text) {
            var message = text.trim();
            if (!message) { return; }
            addMsg(message, 'user');
            input.value = '';
            window.setTimeout(function () { addMsg(replyTo(message), 'bot'); }, 280);
        }

        function setOpen(open, focus) {
            panel.hidden = !open;
            toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
            root.classList.toggle('open', open);
            save(KEY.chatOpen, open, sessionStorage);
            if (open) {
                if (!history.length) {
                    addMsg('Xin chào! Mình có thể gợi ý game, báo giá và nhắc mã giảm giá.', 'bot');
                }
                if (focus !== false) { input.focus(); }
            }
        }

        history.forEach(function (m) { render(m.text, m.who); });
        if (load(KEY.chatOpen, false, sessionStorage)) { setOpen(true, false); }

        toggle.addEventListener('click', function () { setOpen(panel.hidden); });
        $('.chat-close', root).addEventListener('click', function () { setOpen(false); });
        root.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && !panel.hidden) { setOpen(false); toggle.focus(); }
        });
        form.addEventListener('submit', function (e) {
            e.preventDefault();
            ask(input.value);
        });
        $('.chat-quick', root).addEventListener('click', function (e) {
            var btn = e.target.closest('button');
            if (btn) { ask(btn.textContent); }
        });
    }

    /* ---------- Khởi động ---------- */
    // Mỗi trang gọi GP.start(fn): chạy phần chung, rồi fn (phần riêng của trang)
    function start(pageInit) {
        buildNavbar();
        buildDrawer();
        initImages();
        if (typeof pageInit === 'function') { pageInit(); }
        initChat();
        refreshStates();

        // Đồng bộ giữa các tab: giỏ hàng, thư viện, đăng nhập/đăng xuất
        window.addEventListener('storage', function (e) {
            if (e.key === KEY.session) { location.reload(); return; }
            refreshStates();
        });
    }

    /* ---------- API công khai cho các file riêng của từng trang ---------- */
    window.GP = {
        start: start,
        games: GAMES,
        categories: CATS,
        byId: byId,
        idFromHref: idFromHref,
        categoryOf: categoryOf,
        gamesByTags: gamesByTags,
        normalize: normalize,
        formatPrice: formatPrice,
        toast: toast,
        getUser: getUser,
        register: register,
        login: login,
        popNextPage: popNextPage,
        bindGame: bindGame,
        buyNow: buyNow,
        initDetail: initDetail
    };
})();
