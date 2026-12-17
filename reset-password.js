// Trang chuyển hướng cho link đặt lại mật khẩu của Vitex.
//
// Link trong thư: /reset-password#token_hash=<hex>&type=recovery
// Trang chỉ đọc token ở fragment (#), không đọc query (?). Fragment không được
// trình duyệt gửi lên máy chủ.
//
// Trang không tự mở app khi tải. Chỉ khi người dùng bấm nút thì trình duyệt mới
// mở app.vitex://auth/reset-password?token_hash=...&type=recovery.
//
// Trang không gọi máy chủ nào, không lưu gì xuống trình duyệt, và không đưa dữ
// liệu từ URL vào HTML (chỉ gán href sau khi mã đã qua kiểm tra hex).
//
// Sau khi đọc, trang xoá query và fragment khỏi lịch sử (history.replaceState).
// Trang bị nhúng trong iframe thì ra "link hỏng", không hiện nút.
(function () {
  'use strict';

  // token_hash do máy chủ auth sinh ra là 56 ký tự hex; nhận 32 đến 128 để không phụ
  // thuộc đúng một độ dài.
  var HEX = /^[0-9a-fA-F]{32,128}$/;
  var APP_LINK = 'app.vitex://auth/reset-password';

  // Trang bị nhúng trong iframe (clickjacking) thì không hiện nút. Không đọc
  // được window.top (khác nguồn) cũng tính là bị nhúng.
  function isFramed() {
    try {
      return window.top !== window.self;
    } catch (e) {
      return true;
    }
  }

  // Xoá query và fragment khỏi thanh địa chỉ và lịch sử, để token không nằm lại
  // trong lịch sử trình duyệt. Tải lại trang sau đó sẽ ra "link hỏng".
  function clearUrl() {
    if (!window.location.hash && !window.location.search) return;
    try {
      window.history.replaceState(null, '', window.location.pathname);
    } catch (e) {
      // Không xoá được thì bỏ qua; trang vẫn chạy như thường.
    }
  }

  // Trả về token hợp lệ, hoặc null khi link hỏng.
  function readToken() {
    // Token ở query bị coi là link hỏng.
    var query = new URLSearchParams(window.location.search);
    if (query.has('token_hash') || query.has('type')) return null;

    var hash = window.location.hash;
    if (!hash || hash.length < 2) return null;
    var params = new URLSearchParams(hash.slice(1));

    var tokens = params.getAll('token_hash');
    var types = params.getAll('type');
    if (tokens.length !== 1 || types.length !== 1) return null;
    if (types[0] !== 'recovery') return null;
    if (!HEX.test(tokens[0])) return null;
    return tokens[0];
  }

  function show(id) {
    document.getElementById('state-nojs').hidden = true;
    document.getElementById(id).hidden = false;
  }

  function init() {
    var token = readToken();
    clearUrl();
    if (token === null || isFramed()) {
      show('state-invalid');
      return;
    }
    var href = APP_LINK + '?token_hash=' + encodeURIComponent(token) +
      '&type=recovery';
    document.getElementById('open-app').setAttribute('href', href);
    show('state-valid');
  }

  init();
})();
