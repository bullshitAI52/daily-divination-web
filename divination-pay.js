(function () {
  if (document.getElementById('div-pay-bar')) return;

  var PB = 'http://107.172.32.153:8090';
  var XPAY_API = '/xpay-api';
  var XPAY_PAGE = 'http://107.172.32.153:8888/wechat';
  var PRICE = '5.00';
  var WHITELIST = ['zwm64920093@gmail.com', '64920093@qq.com'];
  var LS_AUTH = 'divAuthV1', LS_ORDER = 'divOrderV1', LS_USAGE = 'divUsageV1';
  var ENTRIES = ['看自己', '问一件事', '选择行动', '看居住环境', '看长期趋势', '快速一抽', '开始抽牌', '五张牌阵'];

  var auth = null;      // {token, id, email}
  var isMember = false;
  var pollTimer = null;

  try { auth = JSON.parse(localStorage.getItem(LS_AUTH) || 'null'); } catch (e) { auth = null; }

  // ---------- usage (free: 1 entry per day) ----------
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  function getUsage() {
    try {
      var u = JSON.parse(localStorage.getItem(LS_USAGE) || 'null');
      if (u && u.date === todayStr()) return u;
    } catch (e) {}
    return { date: todayStr(), count: 0 };
  }
  function bumpUsage() {
    var u = getUsage();
    u.count += 1;
    try { localStorage.setItem(LS_USAGE, JSON.stringify(u)); } catch (e) {}
  }

  // ---------- top bar ----------
  var bar = document.createElement('div');
  bar.id = 'div-pay-bar';
  bar.style.cssText = 'position:fixed;top:10px;right:10px;z-index:9998;display:flex;gap:8px;align-items:center;font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif';
  document.body.appendChild(bar);

  function mkBtn(text, bg, onclick) {
    var b = document.createElement('button');
    b.textContent = text;
    b.style.cssText = 'background:' + bg + ';color:#fff;border:none;border-radius:20px;padding:9px 16px;font-size:14px;box-shadow:0 3px 10px rgba(0,0,0,.25);cursor:pointer';
    b.onclick = onclick;
    return b;
  }

  function renderBar() {
    bar.innerHTML = '';
    bar.appendChild(mkBtn('使用说明', '#6b7280', function () { openModal('help'); }));
    if (!auth) {
      bar.appendChild(mkBtn('登录 / 注册', '#f59e0b', function () { openModal('auth'); }));
    } else {
      var tag = document.createElement('span');
      tag.style.cssText = 'background:rgba(255,255,255,.92);border-radius:16px;padding:7px 12px;font-size:13px;color:#333;box-shadow:0 2px 8px rgba(0,0,0,.18)';
      tag.textContent = auth.email + (isMember ? ' · 会员' : '');
      bar.appendChild(tag);
      bar.appendChild(mkBtn('退出', '#9ca3af', function () {
        auth = null; isMember = false;
        localStorage.removeItem(LS_AUTH);
        renderBar();
      }));
    }
    if (!isMember) {
      bar.appendChild(mkBtn('开通完整版 ¥5', '#07c160', function () { openModal('plan'); }));
    }
  }

  // ---------- modal ----------
  var mask = document.createElement('div');
  mask.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.45);display:none;align-items:center;justify-content:center;font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif';
  mask.innerHTML = '<div id="div-pay-card" style="background:#fff;color:#222;width:min(92vw,380px);max-height:86vh;overflow:auto;border-radius:14px;padding:20px 18px;box-shadow:0 10px 40px rgba(0,0,0,.3)"></div>';
  document.body.appendChild(mask);
  var card = mask.querySelector('#div-pay-card');
  mask.addEventListener('click', function (e) { if (e.target === mask) closeModal(); });

  function openModal(view, arg) {
    mask.style.display = 'flex';
    if (view === 'help') renderHelp();
    else if (view === 'auth') renderAuth();
    else if (view === 'plan') renderPlan();
    else if (view === 'wait') renderWait(arg);
  }
  function closeModal() {
    mask.style.display = 'none';
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }
  function bigBtn(cls, text, bg) {
    return '<button class="' + cls + '" style="width:100%;background:' + bg + ';color:#fff;border:none;border-radius:10px;padding:12px;font-size:15px;cursor:pointer;margin-top:10px">' + text + '</button>';
  }
  function inp(id, ph, type) {
    return '<input id="' + id + '" type="' + (type || 'text') + '" placeholder="' + ph + '" style="width:100%;box-sizing:border-box;border:1px solid #ddd;border-radius:10px;padding:11px;font-size:15px;margin-bottom:10px">';
  }
  function msgEl() { return '<div class="dp-msg" style="min-height:20px;font-size:13px;color:#c00;margin-top:6px"></div>'; }
  function setMsg(t) { var m = card.querySelector('.dp-msg'); if (m) m.textContent = t || ''; }

  function renderHelp() {
    card.innerHTML =
      '<div style="font-size:17px;font-weight:700;margin-bottom:8px">使用说明</div>' +
      '<div style="font-size:13.5px;line-height:1.8;color:#333">' +
      '<b>这个站是干嘛的</b><br>日常占卜网页版：八字、紫微、梅花、六爻、奇门、六壬、占星、塔罗等十三种方法，排盘都在你手机本地算。<br>' +
      '<b>要注册吗</b><br>点右上角「登录 / 注册」，填邮箱和密码，免费。和背单词、数学站是同一个账号，注册一次三个站都能用。<br>' +
      '<b>不花钱能占多少</b><br>每天免费占 1 次（点一个入口开始算一次）。今日黄历、今日星象随便看，不算次数。<br>' +
      '<b>怎么开通完整版（¥5）</b><br>1. 先登录<br>2. 点「开通完整版 ¥5」，会打开付款页<br>3. 微信扫码付 5 元，<b>备注里填上你的订单标识号</b><br>4. 站长在邮箱里确认收款后自动开通，一般几分钟。开通跟账号走，换设备登录这个账号还是会员，会员不限次数。<br>' +
      '<b>付了钱没开通？</b><br>先等几分钟，在等待框点「刷新状态」；还不行，把订单标识号发给站长：QQ 邮箱 64920093@qq.com。<br>' +
      '<b>凌晨付不了款？</b><br>收款系统每天凌晨 1 点到早上 8 点休息，那段时间建不了单，白天再来就行。<br>' +
      '</div>' + bigBtn('dp-ok', '知道了', '#07c160');
    card.querySelector('.dp-ok').onclick = closeModal;
  }

  function renderAuth() {
    card.innerHTML =
      '<div style="font-size:17px;font-weight:700;margin-bottom:6px">登录 / 注册</div>' +
      '<div style="color:#888;font-size:12.5px;margin-bottom:12px">和背单词、数学站共用账号。注册免费，会员 ¥5 开通完整版。</div>' +
      inp('dp-email', '邮箱', 'email') +
      inp('dp-pass', '密码（至少 8 位）', 'password') +
      bigBtn('dp-login', '登录', '#f59e0b') +
      bigBtn('dp-reg', '没有账号？点这里注册', '#6b7280') +
      msgEl();
    card.querySelector('.dp-login').onclick = function () { doAuth(false); };
    card.querySelector('.dp-reg').onclick = function () { doAuth(true); };
  }

  function doAuth(isReg) {
    var email = card.querySelector('#dp-email').value.trim();
    var pass = card.querySelector('#dp-pass').value;
    if (!email || !pass) { setMsg('邮箱和密码都要填'); return; }
    setMsg(isReg ? '注册中…' : '登录中…');
    var url, body;
    if (isReg) {
      url = PB + '/api/collections/users/records';
      body = { email: email, password: pass, passwordConfirm: pass };
    } else {
      url = PB + '/api/collections/users/auth-with-password';
      body = { identity: email, password: pass };
    }
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok) {
          var m = (res.j && res.j.message) || '失败了';
          if (isReg && /already|exists|validation/i.test(JSON.stringify(res.j))) m = '这个邮箱可能已经注册过，直接点登录试试';
          if (!isReg) m = '登录失败：邮箱或密码不对，或账号还没注册';
          setMsg(m);
          return;
        }
        if (isReg) { setMsg('注册成功，正在自动登录…'); doLogin(email, pass); return; }
        afterLogin(res.j);
      })
      .catch(function () { setMsg('网络不通，稍后再试'); });
  }

  function doLogin(email, pass) {
    fetch(PB + '/api/collections/users/auth-with-password', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identity: email, password: pass })
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.token) afterLogin(j);
      else setMsg('注册好了，但自动登录失败，手动点登录');
    }).catch(function () { setMsg('网络不通，稍后再试'); });
  }

  function afterLogin(j) {
    auth = { token: j.token, id: j.record.id, email: j.record.email };
    localStorage.setItem(LS_AUTH, JSON.stringify(auth));
    loadAccount().then(function () {
      renderBar();
      closeModal();
      if (!isMember) openModal('plan');
    });
  }

  function loadAccount() {
    if (!auth) { isMember = false; return Promise.resolve(); }
    if (WHITELIST.indexOf(auth.email) >= 0) { isMember = true; return Promise.resolve(); }
    var f = encodeURIComponent('user="' + auth.id + '" && product="divination"');
    return fetch(PB + '/api/collections/memberships/records?perPage=1&filter=' + f, {
      headers: { 'Authorization': auth.token }
    }).then(function (r) { return r.json(); }).then(function (j) {
      isMember = !!(j && j.items && j.items.length > 0);
    }).catch(function () { isMember = false; });
  }

  function renderPlan() {
    card.innerHTML =
      '<div style="font-size:17px;font-weight:700;margin-bottom:6px">开通完整版 · ¥5</div>' +
      '<div style="font-size:13.5px;line-height:1.75;color:#333">' +
      '免费：每天占 1 次。完整版：<b>不限次数</b>，十三种方法随便换着用。<br>' +
      '一次性购买，不自动续费。开通跟账号走，换设备登录还是会员。' +
      '</div>' +
      '<div style="color:#888;font-size:12px;margin:8px 0 2px">付款后站长在邮件里人工确认收款，确认后自动开通，一般几分钟。</div>' +
      (auth ? '' : '<div style="color:#c00;font-size:12.5px;margin-top:6px">先登录再开通，会员才能记在你的账号上。</div>') +
      bigBtn('dp-buy', auth ? '去付款 ¥5' : '先去登录 / 注册', '#07c160') +
      msgEl();
    card.querySelector('.dp-buy').onclick = function () {
      if (!auth) { openModal('auth'); return; }
      createOrder();
    };
  }

  function createOrder() {
    setMsg('正在建单…');
    var fd = new FormData();
    fd.append('nickName', auth.email);
    fd.append('money', PRICE);
    fd.append('email', auth.email);
    fd.append('custom', 'false');
    fd.append('payType', 'wechat');
    fd.append('info', 'divination-member');
    fd.append('mobile', 'false');
    fd.append('device', 'mobile');
    fetch(XPAY_API + '/pay/add', { method: 'POST', body: fd })
      .then(function (r) { return r.text(); })
      .then(function (t) {
        var id = null;
        try { id = JSON.parse(t).id; } catch (e) {}
        if (!id) { setMsg(t && t.length < 120 ? t : '建单失败，稍后再试（凌晨 1–8 点收款休息）'); return; }
        localStorage.setItem(LS_ORDER, JSON.stringify({ id: id }));
        openPayPage(id);
      })
      .catch(function () { setMsg('网络不通，稍后再试'); });
  }

  function openPayPage(id) {
    fetch(XPAY_API + '/pay/state/' + id).then(function (r) { return r.json(); }).then(function (st) {
      var ck = 'payId=' + id + '; payNum=' + st.payNum + '; picName=' + st.picName + '; money=' + st.money + '; time=' + st.time + '; path=/';
      document.cookie = ck;
      window.open(XPAY_PAGE, '_blank');
      openModal('wait', { id: id, payNum: st.payNum, money: st.money });
    }).catch(function () { setMsg('打开付款页失败，稍后再试'); });
  }

  function renderWait(o) {
    card.innerHTML =
      '<div style="font-size:17px;font-weight:700;margin-bottom:6px">等待付款确认</div>' +
      '<div style="font-size:13.5px;line-height:1.75;color:#333">' +
      '付款页已经打开，扫码付 <b>¥' + o.money + '</b>，备注里填标识号 <b style="font-size:16px">' + o.payNum + '</b>。<br>' +
      '站长在邮件里确认收款后，这里会自动变成已开通。没跳出付款页的话，关掉这个框再点一次「开通完整版」。</div>' +
      bigBtn('dp-refresh', '刷新状态', '#07c160') +
      bigBtn('dp-later', '稍后再说', '#9ca3af') +
      msgEl();
    card.querySelector('.dp-later').onclick = closeModal;
    card.querySelector('.dp-refresh').onclick = function () { checkOrder(o.id, true); };
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(function () { checkOrder(o.id, false); }, 5000);
    checkOrder(o.id, false);
  }

  function checkOrder(id, manual) {
    fetch(XPAY_API + '/pay/state/' + id).then(function (r) { return r.json(); }).then(function (st) {
      if (st && (st.state === 1 || st.state === '1')) {
        if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
        localStorage.removeItem(LS_ORDER);
        grantMembership(id, st).then(function () {
          isMember = true;
          renderBar();
          card.innerHTML =
            '<div style="font-size:17px;font-weight:700;margin-bottom:6px">已开通完整版</div>' +
            '<div style="font-size:13.5px;line-height:1.75;color:#333">付款确认成功，会员已经记到你的账号上。不限次数，十三种方法随便用。</div>' +
            bigBtn('dp-done', '开始占卜', '#07c160');
          card.querySelector('.dp-done').onclick = closeModal;
        });
      } else if (manual) {
        setMsg('还没确认到账。付完款要等站长在邮件里点确认，一般几分钟，再刷新试试。');
      }
    }).catch(function () { if (manual) setMsg('网络不通，稍后再试'); });
  }

  function grantMembership(orderId, st) {
    if (!auth) return Promise.resolve();
    if (WHITELIST.indexOf(auth.email) >= 0) return Promise.resolve();
    return fetch(PB + '/api/collections/memberships/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': auth.token },
      body: JSON.stringify({
        user: auth.id, product: 'divination',
        orderId: String(orderId), payNum: String(st.payNum || ''), email: auth.email
      })
    }).then(function () {}).catch(function () {});
  }

  // ---------- gating: entry clicks count as one reading ----------
  function entryLabelOf(el) {
    var node = el, depth = 0;
    while (node && depth < 6) {
      var t = (node.textContent || '').replace(/\s+/g, ' ').trim();
      if (t && t.length <= 40) {
        for (var i = 0; i < ENTRIES.length; i++) {
          if (t.indexOf(ENTRIES[i]) >= 0) return ENTRIES[i];
        }
      }
      node = node.parentElement;
      depth++;
    }
    return null;
  }

  document.addEventListener('click', function (e) {
    if (isMember) return;
    if (e.target.closest && e.target.closest('#div-pay-bar')) return;
    var label = entryLabelOf(e.target);
    if (!label) return;
    var u = getUsage();
    if (u.count >= 1) {
      e.preventDefault();
      e.stopPropagation();
      openModal('plan');
    } else {
      bumpUsage();
    }
  }, true);

  // ---------- init ----------
  renderBar();
  loadAccount().then(renderBar);
  var pending = null;
  try { pending = JSON.parse(localStorage.getItem(LS_ORDER) || 'null'); } catch (e) {}
  if (pending && pending.id && auth) {
    fetch(XPAY_API + '/pay/state/' + pending.id).then(function (r) { return r.json(); }).then(function (st) {
      if (st && (st.state === 1 || st.state === '1') && !isMember) {
        grantMembership(pending.id, st).then(function () {
          localStorage.removeItem(LS_ORDER);
          isMember = true;
          renderBar();
        });
      }
    }).catch(function () {});
  }
})();
