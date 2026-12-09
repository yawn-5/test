/* =========================================================
   卓玛 · 生日档案 互动逻辑
   流程：档案密码 → 人机验证（9图） → 生日海报 → 拆礼物（两个礼物柜） → 祝福页
   ========================================================= */
(function () {
  "use strict";

  var cfg = window.BIRTHDAY_CONFIG || {};
  var birthday = cfg.birthday || { month: 12, day: 11 };
  var captchaCfg = cfg.captcha || {};
  var captchaImages = captchaCfg.images || [];
  var gifts = cfg.gifts || [];

  // 解锁密码 = 生日（月 + 日），如 12月11日 → 1211
  var password = String(birthday.month).padStart(2, "0") + String(birthday.day).padStart(2, "0");

  var $ = function (sel) { return document.querySelector(sel); };
  var $all = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };

  /* ============ 屏幕切换（共 4 步） ============ */
  function goTo(id) {
    $all(".screen").forEach(function (s) { s.classList.add("hidden"); });
    $("#screen-" + id).classList.remove("hidden");
    window.scrollTo(0, 0);
  }

  /* ============ 背景粒子（粉色花瓣 / 彩带 / 爱心） ============ */
  var canvas = $("#fx-canvas");
  var ctx = canvas.getContext("2d");
  var particles = [];
  var COLORS = ["#ffb3cd", "#ff8fb5", "#ff6f9f", "#ffd1e2", "#f7b955", "#ff5c8a"];

  function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
  window.addEventListener("resize", resize);
  resize();

  function makePetal() {
    return {
      kind: "petal",
      x: Math.random() * canvas.width,
      y: -20,
      vx: (Math.random() - 0.5) * 1.2,
      vy: Math.random() * 1.4 + 0.6,
      size: Math.random() * 7 + 4,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.04,
      color: COLORS[Math.floor(Math.random() * 4)],
      life: 1
    };
  }
  function makeHeart(x, y) {
    return {
      kind: "heart",
      x: x, y: y,
      vx: (Math.random() - 0.5) * 5,
      vy: Math.random() * 2 + 0.5,
      size: Math.random() * 9 + 5,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.15,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      life: 1,
      decay: Math.random() * 0.008 + 0.005
    };
  }

  function drawHeart(x, y, s, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.35);
    ctx.bezierCurveTo(0, s * 0.1, -s * 0.5, -s * 0.1, -s * 0.5, -s * 0.35);
    ctx.bezierCurveTo(-s * 0.5, -s * 0.7, 0, -s * 0.8, 0, -s * 0.55);
    ctx.bezierCurveTo(0, -s * 0.8, s * 0.5, -s * 0.7, s * 0.5, -s * 0.35);
    ctx.bezierCurveTo(s * 0.5, -s * 0.1, 0, s * 0.1, 0, s * 0.35);
    ctx.fill();
    ctx.restore();
  }

  function burstHearts(n, x, y) {
    for (var i = 0; i < n; i++) {
      particles.push(makeHeart(
        x == null ? Math.random() * canvas.width : x,
        y == null ? Math.random() * canvas.height * 0.5 : y
      ));
    }
    if (particles.length > 400) particles.splice(0, particles.length - 400);
  }

  // 卡通礼花（彩色纸屑，向外喷出）
  var CONFETTI_COLORS = ["#ff6f9f", "#ffd166", "#7fd0ff", "#8ce08c", "#c58cff", "#ff9f6f", "#ff5c8a"];

  function makeConfetti(x, y) {
    return {
      kind: "confetti",
      x: x, y: y,
      vx: (Math.random() - 0.5) * 9,
      vy: -Math.random() * 7 - 2,
      size: Math.random() * 7 + 4,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.3,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      life: 1,
      decay: Math.random() * 0.012 + 0.008
    };
  }

  function burstFireworks(n, x, y) {
    for (var i = 0; i < n; i++) particles.push(makeConfetti(x, y));
    if (particles.length > 600) particles.splice(0, particles.length - 600);
  }

  // 大量礼花从画面顶部纷纷落下
  function rainConfetti() {
    var n = 150;
    for (var i = 0; i < n; i++) {
      particles.push({
        kind: "confetti",
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * 300,
        vx: (Math.random() - 0.5) * 2,
        vy: Math.random() * 2.5 + 1.5,
        size: Math.random() * 7 + 4,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.3,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        life: 1,
        decay: Math.random() * 0.004 + 0.002
      });
    }
    if (particles.length > 800) particles.splice(0, particles.length - 800);
  }

  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (Math.random() < 0.05 && particles.length < 60) particles.push(makePetal());

    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      if (p.kind === "petal") {
        p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.globalAlpha = 0.7;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (p.y > canvas.height + 30) particles.splice(i, 1);
      } else if (p.kind === "heart") {
        p.x += p.vx; p.y += p.vy; p.vy += 0.06; p.rot += p.vr;
        p.life -= p.decay;
        drawHeart(p.x, p.y, p.size, p.color, Math.max(0, p.life));
        if (p.life <= 0 || p.y > canvas.height + 40) particles.splice(i, 1);
      } else if (p.kind === "confetti") {
        p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.rot += p.vr;
        p.life -= p.decay;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
        ctx.restore();
        if (p.life <= 0 || p.y > canvas.height + 40) particles.splice(i, 1);
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  /* ============ ① 档案密码 ============ */
  var pwForm = $("#pw-form");
  var pwInput = $("#pw-input");
  var pwErr = $("#pw-err");

  pwForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var val = pwInput.value.replace(/\D/g, ""); // 只保留数字
    if (!val) { pwErr.textContent = "请输入生日日期"; return; }
    if (val === password) {
      pwErr.textContent = "";
      burstHearts(40);
      goTo("captcha");
    } else {
      pwErr.textContent = "密码不对哦，再想想她的生日～";
      pwInput.classList.remove("shake");
      void pwInput.offsetWidth;
      pwInput.classList.add("shake");
    }
  });

  /* ============ ② 人机验证（9 图选择） ============ */
  var capPrompt = $("#cap-prompt");
  var capGrid = $("#cap-grid");
  var capErr = $("#cap-err");
  var btnVerify = $("#btn-captcha-verify");
  var selected = {}; // 已选中的图片下标

  function renderCaptcha() {
    capPrompt.textContent = captchaCfg.prompt || "请选出所有正确的图片";
    capGrid.innerHTML = "";
    captchaImages.forEach(function (img, i) {
      var cell = document.createElement("div");
      cell.className = "cap-cell";
      var im = document.createElement("img");
      im.src = img.src;
      im.loading = "lazy";
      im.alt = "验证图片 " + (i + 1);
      im.onerror = function () {
        // 图片缺失时的占位
        im.remove();
        cell.classList.add("no-img");
        cell.textContent = i + 1;
      };
      cell.appendChild(im);
      var mark = document.createElement("span");
      mark.className = "cap-mark";
      mark.textContent = "✓";
      cell.appendChild(mark);
      cell.addEventListener("click", function () {
        selected[i] = !selected[i];
        cell.classList.toggle("selected", selected[i]);
        capErr.textContent = "";
      });
      capGrid.appendChild(cell);
    });
  }
  renderCaptcha();

  btnVerify.addEventListener("click", function () {
    var ok = captchaImages.every(function (img, i) {
      var sel = !!selected[i];
      return img.correct ? sel : !sel;
    });
    if (ok) {
      capErr.textContent = "";
      burstHearts(50);
      goTo("poster");
    } else {
      capErr.textContent = "验证失败，请重新选择后再试";
      selected = {};
      $all(".cap-cell").forEach(function (c) { c.classList.remove("selected"); });
      capGrid.classList.remove("shake");
      void capGrid.offsetWidth;
      capGrid.classList.add("shake");
    }
  });

  /* ============ ③ 生日海报（女孩透明抠图 + 可拖动装饰） ============ */
  var posterCfg = cfg.poster || {};
  var placedCount = 0;
  var POSTER_POS_KEY = "zhuoma_birthday_poster_positions";

    function loadPosterPositions() {
    // 这是你本地调试好的完美默认布局，供线上所有访客使用
    var defaultPos = {
      "n22": {"left":-67.7535,"top":56.985},
      "girl": {"left":-86.316,"top":56.6635},
      "hat": {"left":82.6667,"top":15.6944,"width":20,"placed":true},
      "glasses": {"left":81.7778,"top":33.3006,"width":30,"placed":true},
      "cake": {"left":82.8889,"top":53.8093,"width":37.4,"placed":true},
      "banner": {"left":48.4375,"top":-5.3839,"width":242.222}
    };

    try {
      var p = JSON.parse(localStorage.getItem(POSTER_POS_KEY));
      // 如果本地有缓存（说明访客自己拖动过），用访客的；否则用我们写死的完美布局
      return (p && typeof p === "object") ? p : defaultPos;
    } catch (err) { 
      return defaultPos; 
    }
  }

  function savePosterPosition(key, left, top, width, placed) {
    var all = loadPosterPositions();
    var obj = { left: left, top: top };
    if (width != null) obj.width = width;
    if (placed != null) obj.placed = placed;
    all[key] = obj;
    try { localStorage.setItem(POSTER_POS_KEY, JSON.stringify(all)); } catch (err) { /* 忽略 */ }
  }

  $("#poster-girl-img").src = posterCfg.photo || "images/girl.png";

  initGirlDrag();
  init22Drag();
  initBanner();
  initStickers();

  $("#btn-poster-next").addEventListener("click", function () {
    burstHearts(30);
    goTo("gift");
  });

  // 可拖动装饰：帽/墨镜/蛋糕，拖到女孩身上对应位置时吸附并喷出礼花
  function initStickers() {
    var stickers = posterCfg.stickers || [];
    $all("#poster-stickers .sticker").forEach(function (stEl) {
      var type = stEl.getAttribute("data-type");
      var item = null;
      stickers.forEach(function (s) { if (s.type === type) item = s; });
      if (!item) return;
      // 每次进入都回到默认位置，吸附状态重置
      stEl.style.left = (item.start && item.start.x != null ? item.start.x : 50) + "%";
      stEl.style.top = (item.start && item.start.y != null ? item.start.y : 30) + "%";
      if (item.size) stEl.style.width = item.size + "%";
      stEl.removeAttribute("data-placed");
      stEl.classList.remove("placed");
      makeDraggable(stEl, {
        onDrop: function () {
          snapSticker(stEl, item);
          savePosterPosition(type, parseFloat(stEl.style.left) || 0, parseFloat(stEl.style.top) || 0,
            parseFloat(stEl.style.width) || null, stEl.getAttribute("data-placed") === "1");
        }
      });
    });
  }

  function snapSticker(stEl, item) {
    var type = stEl.getAttribute("data-type");
    var saved = loadPosterPositions()[type];
    if (!saved || saved.left == null || saved.top == null) return;
    var cx = parseFloat(stEl.style.left) || 50;
    var cy = parseFloat(stEl.style.top) || 30;
    var r = 12;
    var dist = Math.sqrt((cx - saved.left) * (cx - saved.left) + (cy - saved.top) * (cy - saved.top));
    if (dist <= r) {
      stEl.style.left = saved.left + "%";
      stEl.style.top = saved.top + "%";
      if (!stEl.getAttribute("data-placed")) {
        stEl.setAttribute("data-placed", "1");
        placedCount++;
      }
      stEl.classList.remove("placed");
      void stEl.offsetWidth;
      stEl.classList.add("placed");
      var girl = document.querySelector(".poster-girl");
      var rect = girl.getBoundingClientRect();
      burstFireworks(36, rect.left + rect.width / 2, rect.top + rect.height / 2);
      if (placedCount >= (posterCfg.stickers || []).length) {
        celebrate();
      }
    }
  }

  function celebrate() {
    var imgRect = $("#poster-girl-img").getBoundingClientRect();
    burstFireworks(90, imgRect.left + imgRect.width / 2, imgRect.top + imgRect.height / 2);
    rainConfetti();
    var hb = $("#poster-hb");
    if (hb) hb.classList.add("show");
  }

  // 通用拖动：让海报内元素可用鼠标/触摸拖动（中心定位，单位 %），松开时触发 onDrop
  function makeDraggable(el, opts) {
    if (!el) return;
    opts = opts || {};
    el.style.cursor = "grab";
    el.style.touchAction = "none";
    el.style.userSelect = "none";
    el.style.webkitUserSelect = "none";
    var posterEl = $("#poster");

    el.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      el.classList.add("dragging");
      var posterRect = posterEl.getBoundingClientRect();
      var elRect = el.getBoundingClientRect();
      var startX = e.clientX, startY = e.clientY;
      var origLeft = ((elRect.left + elRect.width / 2) - posterRect.left) / posterRect.width * 100;
      var origTop = ((elRect.top + elRect.height / 2) - posterRect.top) / posterRect.height * 100;

      function onMove(ev) {
        var left = origLeft + (ev.clientX - startX) / posterRect.width * 100;
        var top = origTop + (ev.clientY - startY) / posterRect.height * 100;
        el.style.left = left + "%";
        el.style.top = top + "%";
        if (opts.onDrag) opts.onDrag(left, top);
      }
      function onUp() {
        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerup", onUp);
        document.removeEventListener("pointercancel", onUp);
        el.classList.remove("dragging");
        if (opts.onDrop) opts.onDrop();
      }
      document.addEventListener("pointermove", onMove);
      document.addEventListener("pointerup", onUp);
      document.addEventListener("pointercancel", onUp);
    });
  }

  // 女孩可拖动（光晕跟随）
  function initGirlDrag() {
    var girl = document.querySelector(".poster-girl");
    var glow = document.querySelector(".poster-glow");
    var saved = loadPosterPositions().girl;
    if (saved && saved.left != null && saved.top != null) {
      girl.style.left = saved.left + "%";
      girl.style.top = saved.top + "%";
      if (glow) { glow.style.left = saved.left + "%"; glow.style.top = saved.top + "%"; }
    }
    // 拖动已取消，仅恢复位置
  }

  // 背景数字 22 可拖动
  function init22Drag() {
    var n22 = document.querySelector(".poster-22");
    var saved = loadPosterPositions().n22;
    if (saved && saved.left != null && saved.top != null) {
      n22.style.left = saved.left + "%";
      n22.style.top = saved.top + "%";
    }
    // 拖动已取消，仅恢复位置
  }

  // 彩带：可移动（拖动）+ 可缩放（右下角把手）
  function initBanner() {
    var banner = document.querySelector(".poster-banner");
    if (!banner) return;
    var saved = loadPosterPositions().banner;
    if (saved && saved.left != null && saved.top != null) {
      banner.style.left = saved.left + "%";
      banner.style.top = saved.top + "%";
      if (saved.width != null) banner.style.width = saved.width + "%";
    }
    // 拖动已取消，仅恢复位置
  }

  /* ============ ④ 拆礼物（两个礼物柜，亲笔信需先拆礼物） ============ */
  var giftSide = [$("#gift-side-0"), $("#gift-side-1")];
  var giftProgress = $("#gift-progress");
  var giftDetails = $("#gift-details");
  var btnGiftNext = $("#btn-gift-next");
  var giftLockHint = $("#gift-lock-hint");
  var cabinets = []; // 每个柜子的 DOM 引用，用于第一次点的「变身」
  var revealed = []; // 是否已第一次点开变身（图标变成 detailTitle/detailEmoji）
  var opened = []; // 每个柜子是否已完全拆开（显示详情内容）
  var openedCount = 0;
  var lockHintTimer = null;

  function showLockHint(msg) {
    giftLockHint.textContent = msg;
    giftLockHint.classList.add("show");
    if (lockHintTimer) clearTimeout(lockHintTimer);
    lockHintTimer = setTimeout(function () {
      giftLockHint.classList.remove("show");
    }, 2600);
  }

  // 是否还差前置礼物：配置了 requires、且前置柜子还没完全拆开
  function isLocked(i) {
    var g = gifts[i];
    return g.requires != null && !opened[g.requires];
  }

  // 第一次点：柜子外观从 title/emoji 变成 detailTitle/detailEmoji（如 🎁→💌）
  function transformCabinet(i) {
    var g = gifts[i];
    var cab = cabinets[i];
    if (!cab) return;
    cab.innerHTML =
      '<div class="gift-cab-emoji">' + (g.detailEmoji || g.emoji || "🎁") + '</div>' +
      '<div class="gift-cab-title">' + (g.detailTitle || g.title) + '</div>';
  }

  function renderGifts() {
    giftSide[0].innerHTML = "";
    giftSide[1].innerHTML = "";
    cabinets = [];
    revealed = [];
    opened = [];
    openedCount = 0;
    giftProgress.textContent = "已拆 0 / " + gifts.length;
    gifts.forEach(function (g, i) {
      var cab = document.createElement("div");
      cab.className = "gift-cabinet";
      cab.innerHTML =
        '<div class="gift-cab-emoji">' + (g.emoji || "🎁") + '</div>' +
        '<div class="gift-cab-title">' + g.title + '</div>';
      cab.addEventListener("click", function () { openGift(i, cab); });
      (giftSide[i] || giftSide[0]).appendChild(cab);
      cabinets[i] = cab;
    });
  }

  function openGift(i, cab) {
    if (opened[i]) return;
    var g = gifts[i];
    var twoStep = !!(g.detailTitle || g.detailEmoji);

    // 第一次点、且还差前置礼物：只「变身」成亲笔信并提示（不拆开）
    if (twoStep && !revealed[i] && isLocked(i)) {
      revealed[i] = true;
      transformCabinet(i);
      showLockHint(g.lockHint || "先拆另一份礼物才能打开哦");
      return;
    }
    // 完全拆开前，必须先拆开前置礼物
    if (isLocked(i)) {
      cab.classList.remove("shake");
      void cab.offsetWidth;
      cab.classList.add("shake");
      showLockHint(g.lockHint || "先拆另一份礼物才能打开哦");
      return;
    }
    // 真正拆开（若还没露过身份，先变身为亲笔信）
    if (twoStep && !revealed[i]) {
      revealed[i] = true;
      transformCabinet(i);
    }
    opened[i] = true;
    openedCount++;
    cab.classList.add("opened");
    burstHearts(26, cab.getBoundingClientRect().left + 30, cab.getBoundingClientRect().top);
    appendGiftDetail(i);
    giftProgress.textContent = "已拆 " + openedCount + " / " + gifts.length;
    if (openedCount >= gifts.length) {
      btnGiftNext.disabled = false;
    }
  }

  function appendGiftDetail(i) {
    var g = gifts[i];
    var card = g.scratch ? buildScratchCard(g) : buildNormalCard(g);
    replaceGiftDetail(card, function () {
      if (g.scratch) {
        initScratch(card.querySelector(".scratch-area"), card.querySelector(".scratch-canvas"));
      }
    });
  }

  // 新的礼物详情替换掉旧详情（旧详情先淡出），不上下堆叠
  function replaceGiftDetail(card, afterAppend) {
    var olds = Array.prototype.slice.call(giftDetails.children);
    function commit() {
      giftDetails.innerHTML = "";
      giftDetails.appendChild(card);
      if (afterAppend) afterAppend();
    }
    if (!olds.length) { commit(); return; }
    olds.forEach(function (el) { el.classList.add("fading-out"); });
    setTimeout(commit, 220);
  }

  function buildNormalCard(g) {
    var detailTitle = g.detailTitle || g.title;
    var detailEmoji = g.detailEmoji || g.emoji || "🎁";
    var card = document.createElement("div");
    card.className = "gift-detail";
    var title = document.createElement("div");
    title.className = "gift-detail-title";
    title.textContent = detailEmoji + " " + detailTitle;
    card.appendChild(title);
    if (g.text) {
      var text = document.createElement("div");
      text.className = "gift-detail-text";
      text.textContent = g.text;
      card.appendChild(text);
    }
    if (g.img) {
      var im = document.createElement("img");
      im.src = g.img;
      im.alt = detailTitle;
      card.appendChild(im);
    }
    return card;
  }

  // 刮刮乐：左边礼物点开后，在银色涂层上按住鼠标左键刮，刮掉露出奖品文字
  function buildScratchCard(g) {
    var card = document.createElement("div");
    card.className = "gift-detail scratch-card";

    var head = document.createElement("div");
    head.className = "scratch-head";
    head.textContent = "刮开有奖";
    card.appendChild(head);

    var hint = document.createElement("div");
    hint.className = "scratch-hint";
    hint.textContent = "按住鼠标左键，在银色涂层上刮一刮 👇";
    card.appendChild(hint);

    var area = document.createElement("div");
    area.className = "scratch-area";
    var prize = document.createElement("div");
    prize.className = "scratch-prize";
    prize.textContent = g.text || "";
    area.appendChild(prize);
    var reveal = document.createElement("img");
    reveal.className = "scratch-reveal";
    reveal.src = "images/gift.jpg";
    reveal.alt = "礼物";
    area.appendChild(reveal);
    var canvas = document.createElement("canvas");
    canvas.className = "scratch-canvas";
    area.appendChild(canvas);
    card.appendChild(area);

    return card;
  }

  function initScratch(area, canvas) {
    var W = area.clientWidth;
    var H = area.clientHeight;
    if (!W || !H) return;
    var dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    var ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);

    var grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, "#e8ebef");
    grad.addColorStop(0.5, "#cdd2da");
    grad.addColorStop(1, "#aab1bb");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.font = "15px " + getComputedStyle(document.body).fontFamily;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("刮开区", W / 2, H / 2);

    var scratching = false;
    var RADIUS = 26;
    var revealed = false;
    var moveCount = 0;

    function scratch(x, y) {
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.arc(x, y, RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
    }

    // 检查刮开比例，全部显现后缓慢浮现 gift.jpg
    function checkReveal() {
      if (revealed) return;
      var data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      var erased = 0;
      for (var i = 3; i < data.length; i += 4) {
        if (data[i] < 128) erased++;
      }
      if (erased / (canvas.width * canvas.height) > 0.6) {
        revealed = true;
        var reveal = area.querySelector(".scratch-reveal");
        if (reveal) reveal.classList.add("show");
      }
    }

    function pos(e) {
      var r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }

    canvas.addEventListener("pointerdown", function (e) {
      scratching = true;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* 忽略 */ }
      var p = pos(e);
      scratch(p.x, p.y);
      checkReveal();
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!scratching) return;
      var p = pos(e);
      scratch(p.x, p.y);
      moveCount++;
      if (moveCount % 20 === 0) checkReveal();
    });
    function end() {
      scratching = false;
      checkReveal();
    }
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
  }

  renderGifts();

  btnGiftNext.addEventListener("click", function () { goTo("final"); });

  /* ============ ⑤ 祝福页（心形照片墙） ============ */
  var heartCfg = cfg.heart || {};
  $("#final-date").textContent = birthday.month + "." + String(birthday.day).padStart(2, "0");

  // 照片墙每个槽位的默认位置/大小从 config.js 的 heart.photos 读取；
  // 在页面上拖拽/缩放后会存进 localStorage，覆盖默认值。
  var defaultPhotos = heartCfg.photos || [];
  var POS_KEY = "zhuoma_birthday_photo_positions";
  var heartGrid = $("#heart-grid");
  var photoInput = $("#photo-upload");
  var editToggle = $("#btn-edit-layout");
  var resetBtn = $("#btn-reset-layout");
  var editHint = $("#edit-hint");
  var editing = false;
  var heartPhotos = loadPositions() || clonePhotos(defaultPhotos);
  var photoList = [];

  function clonePhotos(list) {
    return list.map(function (p, idx) { return { x: p.x, y: p.y, w: p.w, h: p.h, r: p.r || 0, z: p.z != null ? p.z : (list.length - idx) }; });
  }
  function loadPositions() {
    try {
      var p = JSON.parse(localStorage.getItem(POS_KEY));
      return (p && p.length) ? p : null;
    } catch (err) { return null; }
  }
  function savePositions(list) {
    try { localStorage.setItem(POS_KEY, JSON.stringify(list)); } catch (err) { /* 忽略 */ }
  }

  // 照片原图存进 IndexedDB（localStorage 太小，存不下原画质）
  var DB_NAME = "zhuoma_birthday_db";
  var DB_STORE = "photos";
  var _db = null;

  function openDB(cb) {
    if (_db) { cb(_db); return; }
    if (!window.indexedDB) { cb(null); return; }
    var req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = function (e) {
      var d = e.target.result;
      if (!d.objectStoreNames.contains(DB_STORE)) {
        d.createObjectStore(DB_STORE, { keyPath: "id", autoIncrement: true });
      }
    };
    req.onsuccess = function (e) { _db = e.target.result; cb(_db); };
    req.onerror = function () { cb(null); };
  }

  function loadPhotos(cb) {
    openDB(function (db) {
      if (!db) { cb([]); return; }
      var req = db.transaction(DB_STORE, "readonly").objectStore(DB_STORE).getAll();
      req.onsuccess = function () { cb(req.result.map(function (r) { return r.src; })); };
      req.onerror = function () { cb([]); };
    });
  }

  function savePhotos(list, cb) {
    openDB(function (db) {
      if (!db) { if (cb) cb(false); return; }
      var tx = db.transaction(DB_STORE, "readwrite");
      var store = tx.objectStore(DB_STORE);
      store.clear();
      list.forEach(function (src) { store.add({ src: src }); });
      tx.oncomplete = function () { if (cb) cb(true); };
      tx.onerror = function () { if (cb) cb(false); };
    });
  }

  function renderHeart() {
    heartGrid.innerHTML = "";
    heartPhotos.forEach(function (p, idx) {
      var cell = document.createElement("div");
      cell.className = "heart-photo";
      cell.style.left = p.x + "%";
      cell.style.top = p.y + "%";
      cell.style.width = (p.w || 30) + "%";
      if (p.h != null) {
        cell.style.height = p.h + "%";
      }
      cell.style.transform = "translate(-50%, -50%) rotate(" + (p.r || 0) + "deg)";
      var src = idx < photoList.length ? photoList[idx] : "";
      if (src) {
        var img = document.createElement("img");
        img.src = src;
        img.alt = "照片 " + (idx + 1);
        img.draggable = false;
        if (p.h != null) {
          img.style.height = "100%";
          img.style.objectFit = "fill";
        }
        cell.appendChild(img);
      } else {
        cell.classList.add("empty");
        cell.textContent = "📷";
      }
      if (editing) {
        cell.classList.add("editable");
        addEditHandlers(cell, idx);
      }
      cell.style.zIndex = p.z != null ? p.z : (heartPhotos.length - idx);
      heartGrid.appendChild(cell);
    });
  }

  // 编辑模式：拖动照片移动，拖动右下角圆点缩放，拖动上方圆点旋转（无边界限制）
  function addEditHandlers(cell, idx) {
    cell.addEventListener("pointerdown", function (e) {
      if (e.target.classList.contains("resize-handle") || e.target.classList.contains("rotate-handle") || e.target.classList.contains("layer-btn")) return;
      e.preventDefault();
      var rect = heartGrid.getBoundingClientRect();
      var startX = e.clientX;
      var startY = e.clientY;
      var origX = heartPhotos[idx].x;
      var origY = heartPhotos[idx].y;
      try { cell.setPointerCapture(e.pointerId); } catch (err) { /* 忽略 */ }
      function onMove(ev) {
        heartPhotos[idx].x = origX + (ev.clientX - startX) / rect.width * 100;
        heartPhotos[idx].y = origY + (ev.clientY - startY) / rect.height * 100;
        cell.style.left = heartPhotos[idx].x + "%";
        cell.style.top = heartPhotos[idx].y + "%";
      }
      function onUp() {
        cell.removeEventListener("pointermove", onMove);
        cell.removeEventListener("pointerup", onUp);
        cell.removeEventListener("pointercancel", onUp);
        savePositions(heartPhotos);
      }
      cell.addEventListener("pointermove", onMove);
      cell.addEventListener("pointerup", onUp);
      cell.addEventListener("pointercancel", onUp);
    });

    var handle = document.createElement("div");
    handle.className = "resize-handle";
    cell.appendChild(handle);
    handle.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      e.stopPropagation();
      var rect = heartGrid.getBoundingClientRect();
      var startX = e.clientX;
      var startY = e.clientY;
      var origW = heartPhotos[idx].w || 30;
      // 还没设置高度时，用当前渲染高度初始化，之后可横向拉宽、纵向拉高（不等比例）
      if (heartPhotos[idx].h == null) {
        var gridRect = heartGrid.getBoundingClientRect();
        var cellRect = cell.getBoundingClientRect();
        heartPhotos[idx].h = Math.max(3, cellRect.height / gridRect.height * 100);
        var im = cell.querySelector("img");
        if (im) { im.style.height = "100%"; im.style.objectFit = "fill"; }
        cell.style.height = heartPhotos[idx].h + "%";
      }
      var origH = heartPhotos[idx].h;
      try { handle.setPointerCapture(e.pointerId); } catch (err) { /* 忽略 */ }
      function onMove(ev) {
        heartPhotos[idx].w = Math.max(3, origW + (ev.clientX - startX) / rect.width * 100);
        heartPhotos[idx].h = Math.max(3, origH + (ev.clientY - startY) / rect.height * 100);
        cell.style.width = heartPhotos[idx].w + "%";
        cell.style.height = heartPhotos[idx].h + "%";
      }
      function onUp() {
        handle.removeEventListener("pointermove", onMove);
        handle.removeEventListener("pointerup", onUp);
        handle.removeEventListener("pointercancel", onUp);
        savePositions(heartPhotos);
      }
      handle.addEventListener("pointermove", onMove);
      handle.addEventListener("pointerup", onUp);
      handle.addEventListener("pointercancel", onUp);
    });

    var rotate = document.createElement("div");
    rotate.className = "rotate-handle";
    rotate.textContent = "↻";
    cell.appendChild(rotate);
    rotate.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      e.stopPropagation();
      try { rotate.setPointerCapture(e.pointerId); } catch (err) { /* 忽略 */ }
      function onMove(ev) {
        var r = cell.getBoundingClientRect();
        var cx = r.left + r.width / 2;
        var cy = r.top + r.height / 2;
        var angle = Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180 / Math.PI + 90;
        heartPhotos[idx].r = Math.round(angle);
        cell.style.transform = "translate(-50%, -50%) rotate(" + heartPhotos[idx].r + "deg)";
      }
      function onUp() {
        rotate.removeEventListener("pointermove", onMove);
        rotate.removeEventListener("pointerup", onUp);
        rotate.removeEventListener("pointercancel", onUp);
        savePositions(heartPhotos);
      }
      rotate.addEventListener("pointermove", onMove);
      rotate.addEventListener("pointerup", onUp);
      rotate.addEventListener("pointercancel", onUp);
    });

    // 上移一层（置前）
    var up = document.createElement("div");
    up.className = "layer-btn layer-up";
    up.textContent = "↑";
    up.title = "上移一层";
    cell.appendChild(up);
    up.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      e.stopPropagation();
      moveLayer(idx, 1);
    });

    // 下移一层（置后）
    var down = document.createElement("div");
    down.className = "layer-btn layer-down";
    down.textContent = "↓";
    down.title = "下移一层";
    cell.appendChild(down);
    down.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      e.stopPropagation();
      moveLayer(idx, -1);
    });
  }

  function moveLayer(idx, dir) {
    var n = heartPhotos.length;
    var cur = heartPhotos[idx].z != null ? heartPhotos[idx].z : (n - idx);
    var newZ = cur + dir;
    if (newZ < 1 || newZ > n) return; // 已在顶层/底层
    var target = null;
    heartPhotos.forEach(function (p, i) {
      if (i === idx) return;
      var z = p.z != null ? p.z : (n - i);
      if (z === newZ) target = i;
    });
    if (target != null) {
      heartPhotos[idx].z = newZ;
      heartPhotos[target].z = cur;
      savePositions(heartPhotos);
      renderHeart();
    }
  }

  // 原图直接读成 dataURL 存储（不压缩，保持原画质与分辨率）
  function readFileAsDataURL(file, cb) {
    if (!file || !/^image\//.test(file.type)) { cb(null); return; }
    var reader = new FileReader();
    reader.onload = function () { cb(reader.result); };
    reader.onerror = function () { cb(null); };
    reader.readAsDataURL(file);
  }

  photoInput.addEventListener("change", function (e) {
    var files = Array.prototype.slice.call(e.target.files || []);
    if (!files.length) return;
    var remaining = files.length;
    files.forEach(function (file) {
      readFileAsDataURL(file, function (dataUrl) {
        if (dataUrl) {
          photoList.push(dataUrl);
          savePhotos(photoList);
        }
        remaining--;
        if (remaining === 0) {
          renderHeart();
          photoInput.value = "";
        }
      });
    });
  });

  $("#btn-clear-photos").addEventListener("click", function () {
    photoList = [];
    savePhotos(photoList);
    renderHeart();
    burstHearts(20);
  });

  editToggle.addEventListener("click", function () {
    editing = !editing;
    editToggle.classList.toggle("active", editing);
    editToggle.textContent = editing ? "✓ 完成编辑" : "✏️ 编辑布局";
    editHint.classList.toggle("show", editing);
    renderHeart();
  });

  resetBtn.addEventListener("click", function () {
    heartPhotos = clonePhotos(defaultPhotos);
    try { localStorage.removeItem(POS_KEY); } catch (err) { /* 忽略 */ }
    renderHeart();
  });

  // 照片已内置：直接用静态图片路径（images/heart/1.jpg ~ 14.jpg），所有访客看到同一批照片
  photoList = [];
  for (var pi = 1; pi <= 14; pi++) {
    photoList.push("images/heart/" + pi + ".jpg");
  }
  renderHeart();

  /* ============ 背景音乐（播放音频文件，路径见 config.js 的 music.src） ============ */
  var musicToggle = $("#music-toggle");
  var bgm = $("#bgm-audio");
  var musicPlaying = false;
  var musicCfg = cfg.music || {};
  bgm.src = musicCfg.src || "audio/bgm.mp3";
  bgm.volume = musicCfg.volume != null ? musicCfg.volume : 1;

  function stopMusic() {
    musicPlaying = false;
    musicToggle.classList.remove("playing");
    musicToggle.textContent = "🎵";
    bgm.pause();
  }

  function startMusic() {
    var p = bgm.play();
    if (p && typeof p.then === "function") {
      p.then(function () {
        musicPlaying = true;
        musicToggle.classList.add("playing");
        musicToggle.textContent = "🔊";
      }).catch(function () {
        musicPlaying = false;
        musicToggle.classList.remove("playing");
        musicToggle.textContent = "🎵";
        // 浏览器拦截自动播放：等首次交互（点非音乐开关处）后再播
        document.addEventListener("pointerdown", function resume(e) {
          if (e.target && e.target.closest && e.target.closest("#music-toggle")) return;
          document.removeEventListener("pointerdown", resume);
          startMusic();
        });
      });
    } else {
      musicPlaying = true;
      musicToggle.classList.add("playing");
      musicToggle.textContent = "🔊";
    }
  }

  // 进入 / 刷新页面即自动播放
  startMusic();

  musicToggle.addEventListener("click", function () {
    if (musicPlaying) stopMusic();
    else startMusic();
  });
})();
