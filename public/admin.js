/* dedicated admin entrance: sign-in only, then straight to the users panel */
(function () {
  var MSG = {
    'bad-credentials': 'البريد أو كلمة المرور غير صحيحة.',
    'not-admin': 'هذا الحساب ليس حساب مشرف، ولا يمكنه الدخول من هنا.',
    'bad-code': 'رمز التهيئة غير صحيح أو منتهي أو استُخدم من قبل.',
    'account-disabled': 'هذا الحساب موقوف. تواصل مع مشرف آخر.',
    'too-many-attempts': 'محاولات كثيرة. انتظر قليلًا ثم حاول مرة أخرى.',
    'rate-limited': 'محاولات كثيرة. انتظر قليلًا ثم حاول مرة أخرى.'
  };
  var f = document.getElementById('f');
  var err = document.getElementById('err');
  var go = document.getElementById('go');
  if (!f || !err || !go) return;
  f.addEventListener('submit', function (ev) {
    ev.preventDefault();
    err.style.display = 'none';
    go.disabled = true;
    go.textContent = 'جارٍ الدخول…';
    fetch('/api/admin/signin', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: document.getElementById('e').value,
        password: document.getElementById('p').value,
        code: (document.getElementById('c') || {}).value || ''
      })
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (res.ok) { location.replace('/#/users'); return; }
        err.textContent = MSG[data.error] || 'تعذّر الدخول. جرّب مرة أخرى.';
        err.style.display = 'block';
        go.disabled = false;
        go.textContent = 'دخول';
      });
    }).catch(function () {
      err.textContent = 'تعذّر الاتصال. جرّب مرة أخرى.';
      err.style.display = 'block';
      go.disabled = false;
      go.textContent = 'دخول';
    });
  });
})();
