/* =====================================================
   GamePortal - login.js  (Đăng Nhập / Đăng Ký)
   Dữ liệu tài khoản chỉ lưu ở trình duyệt để demo, không có server.
   ===================================================== */
GP.start(function () {
    'use strict';

    var loginForm = document.getElementById('login-form');
    var signupForm = document.getElementById('signup-form');
    if (!loginForm || !signupForm) { return; }

    // Đã đăng nhập thì không cần ở trang này
    if (GP.getUser()) { location.replace('index.html'); return; }

    function messageBox(form) {
        var box = document.createElement('p');
        box.className = 'form-msg';
        box.setAttribute('role', 'alert');
        form.insertBefore(box, form.querySelector('button[type="submit"]'));
        return box;
    }
    function show(box, text, ok) {
        box.textContent = text;
        box.className = 'form-msg ' + (ok ? 'ok' : 'error');
    }

    var loginMsg = messageBox(loginForm);
    var signupMsg = messageBox(signupForm);

    // Đổi tab thì xóa thông báo cũ
    ['tab-login', 'tab-signup'].forEach(function (id) {
        var radio = document.getElementById(id);
        if (radio) {
            radio.addEventListener('change', function () {
                loginMsg.textContent = ''; loginMsg.className = 'form-msg';
                signupMsg.textContent = ''; signupMsg.className = 'form-msg';
            });
        }
    });

    signupForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var result = GP.register(
            document.getElementById('signup-username').value,
            document.getElementById('signup-email').value,
            document.getElementById('signup-password').value
        );
        if (!result.ok) { show(signupMsg, result.message, false); return; }

        signupForm.reset();
        signupMsg.textContent = '';
        signupMsg.className = 'form-msg';
        document.getElementById('tab-login').checked = true;
        document.getElementById('login-email').value = result.username;
        show(loginMsg, 'Đăng ký thành công. Hãy nhập mật khẩu để đăng nhập.', true);
        document.getElementById('login-password').focus();
    });

    loginForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var result = GP.login(
            document.getElementById('login-email').value,
            document.getElementById('login-password').value
        );
        if (!result.ok) { show(loginMsg, result.message, false); return; }
        location.href = GP.popNextPage();
    });
});
