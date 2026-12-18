/* ============================================================
   script.js — 無人簽收
   只負責「行為」。所有可編輯內容都在 data.js。
   ============================================================ */
(function () {
  "use strict";

  /* ---------- DOM 參照 ---------- */
  const homeScreen   = document.getElementById("home-screen");
  const storyScreen  = document.getElementById("story-screen");
  const homeBg       = document.getElementById("homeBg");
  const storyBg      = document.getElementById("storyBg");
  const exhibitList  = document.getElementById("exhibitList");
  const backBtn      = document.getElementById("backBtn");
  const storyScroll  = document.getElementById("storyScroll");
   const storySticky = document.getElementById("storySticky");

const storyInner  = document.getElementById("storyStickyInner");
const storySpacer = document.getElementById("storySpacer");

let collapseRange = 200; // 捲動多少 px 後完全縮成精簡列

function setProgress(p) {
  storySticky.style.setProperty("--p", p.toFixed(4));
}

// 量測「完整」與「精簡」兩種狀態的高度，之後中間值全部用 --p 線性內插
function measureHeader() {
  const prev = storySticky.style.getPropertyValue("--p") || "0";
  const hint = document.getElementById("storyHint");
  const eyebrow = document.getElementById("storyEyebrow");
  const dots = document.getElementById("carouselDots");

  storyInner.classList.add("is-measuring", "is-natural");
  setProgress(0);
  storyInner.style.setProperty("--hint-h", hint.offsetHeight + "px");
  storyInner.style.setProperty("--eyebrow-h", eyebrow.offsetHeight + "px");
  storyInner.style.setProperty("--dots-h", dots.offsetHeight + "px");
  storyInner.classList.remove("is-natural");
  const full = storyInner.offsetHeight;

  setProgress(1);
  const compact = storyInner.offsetHeight;

  storyInner.classList.remove("is-measuring");
  storySticky.style.setProperty("--h-full", full + "px");
  storySticky.style.setProperty("--range", (full - compact) + "px");
  storySpacer.style.height = full + "px";
  collapseRange = Math.max(1, full - compact);
  setProgress(parseFloat(prev));
  computeGeometry();
  updateProgress();
}

function updateProgress() {
  const p = Math.min(1, Math.max(0, storyScroll.scrollTop / collapseRange));
  setProgress(p);
  currentP = p;
  applyGeometry();   // 軌道與角色間距跟著縮小
  render();          // 以新的軌道大小重新排列角色（只改 transform，很便宜）
}

storyScroll.addEventListener("scroll", updateProgress, { passive: true });

let resizeTimer = null;
window.addEventListener("resize", function () {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(measureHeader, 120);
});
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(measureHeader);
}

  const pageTitle       = document.getElementById("pageTitle");
  const pageDescription = document.getElementById("pageDescription");
  const homeEyebrow     = document.getElementById("homeEyebrow");
  const homeTitle       = document.getElementById("homeTitle");
  const homeSubtitle    = document.getElementById("homeSubtitle");
  const homeStats       = document.getElementById("homeStats");

  const storyEyebrow = document.getElementById("storyEyebrow");
  const storyTitle   = document.getElementById("storyTitle");
  const storyHint    = document.getElementById("storyHint");

  const carousel        = document.getElementById("carousel");
  const carouselDragLayer = document.getElementById("carouselDragLayer");
  const carouselDots    = document.getElementById("carouselDots");
  const orbitRing       = document.getElementById("orbitRing");

  const storyTextWrap = document.getElementById("storyTextWrap");
  const storySpeaker  = document.getElementById("storySpeaker");
  const storyText     = document.getElementById("storyText");
  const systemNoteWrap = document.getElementById("systemNoteWrap");
  const systemNoteText = document.getElementById("systemNoteText");

  /* ---------- 狀態 ---------- */

  /* ============================================================
     ★ 環形輪播參數（想調整手感，只需要改這一區的數字）★
     ============================================================ */
  const CAROUSEL = {
    // —— 旋轉速度 ——
    STIFFNESS: 190,        // 吸附的彈簧硬度：數字越大，轉得越快、越俐落（建議 120～300）
    DAMPING_RATIO: 1.0,    // 阻尼：1 = 不回彈；小於 1（如 0.85）會有一點點回彈

    // —— 手勢 ——
    DRAG_STEP_FACTOR: 1.25, // 拖曳靈敏度：手指要拖多遠才轉一格 = 軌道半徑 × 這個數字（越小越靈敏）
    FLICK_PROJECTION: 0.09, // 慣性：放手時的速度會往前「推」多遠（秒）。越大越容易甩過頭
    MAX_FLICK_STEPS: 2,     // 一次甩動最多連轉幾格
    MAX_SPEED: 9,           // 轉盤最高速度（格/秒）。連續狂點時用來避免轉太快

    // —— 軌道弧度（橢圓大小）——
    ORBIT_RX_FACTOR: 0.31,  // 軌道左右半徑 = 轉盤寬度 × 這個數字
    ORBIT_RX_MIN: 92,       // 軌道左右半徑下限 (px)
    ORBIT_RX_MAX: 150,      // 軌道左右半徑上限 (px)
    ORBIT_TILT: 0.17,       // 軌道「前後深度」= 左右半徑 × 這個數字。0 = 平的一條線；越大越有立體感
    COMPACT_RX_SCALE: 0.82, // 吸頂縮小後，軌道左右半徑縮成幾倍
    COMPACT_RY_SCALE: 0.5,  // 吸頂縮小後，軌道前後深度縮成幾倍

    // —— 角色大小與濃淡（角色本身的像素大小在 style.css 的 --fig-full）——
    SIDE_SCALE: 0.72,       // 左右兩側角色的大小（中間 = 1）
    SIDE_OPACITY: 0.62      // 左右兩側角色的透明度（中間 = 1）
  };
  // 由上面兩個「側邊」數值反推「最後方」的大小與透明度（線性內插，讓前後連續變化）
  const SCALE_BACK   = (CAROUSEL.SIDE_SCALE   - 0.25) / 0.75;
  const OPACITY_BACK = (CAROUSEL.SIDE_OPACITY - 0.25) / 0.75;

  const REDUCED_MOTION = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 狀態 ---------- */
  let currentExhibit = null;
  let centerIndex = 1; // 目前在最前面（中間）的角色 index，預設「我」

  /* ============================================================
     圖片 fallback：找不到圖片時顯示 placeholder，不讓網站壞掉
     ============================================================ */
  function setImageWithFallback(imgEl, containerEl, src) {
    containerEl.classList.remove("img-missing");
    if (!src) {
      containerEl.classList.add("img-missing");
      imgEl.removeAttribute("src");
      return;
    }
    imgEl.onerror = function () {
      containerEl.classList.add("img-missing");
    };
    imgEl.onload = function () {
      containerEl.classList.remove("img-missing");
    };
    imgEl.src = src;
  }

  /* ============================================================
     首頁：依 data.js 動態產生展品列表
     ============================================================ */
  function renderHomeList() {
    exhibitList.innerHTML = "";

    const exhibitData = window.exhibits || [];
    exhibitData.forEach(function (exhibit, i) {
      const li = document.createElement("li");
      li.className = "manifest-item";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "manifest-btn";
      btn.setAttribute("aria-label", exhibit.title + " " + exhibit.subtitle);

      const num = document.createElement("span");
      num.className = "manifest-num";
      num.textContent = String(i + 1).padStart(2, "0");

      const thumb = document.createElement("span");
      thumb.className = "manifest-thumb";
      const thumbImg = document.createElement("img");
      thumbImg.alt = exhibit.title;
      setImageWithFallback(thumbImg, thumb, exhibit.coverImage);
      thumb.appendChild(thumbImg);

      const text = document.createElement("span");
      text.className = "manifest-text";
      const title = document.createElement("span");
      title.className = "manifest-title";
      title.textContent = exhibit.title;
      const subtitle = document.createElement("span");
      subtitle.className = "manifest-subtitle";
      subtitle.textContent = exhibit.subtitle;
      text.appendChild(title);
      text.appendChild(document.createElement("br"));
      text.appendChild(subtitle);

      const arrow = document.createElement("span");
      arrow.className = "manifest-arrow";
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "→";

      btn.appendChild(num);
      btn.appendChild(thumb);
      btn.appendChild(text);
      btn.appendChild(arrow);
      btn.addEventListener("click", function () {
        openExhibit(exhibit.id);
      });

      li.appendChild(btn);
      exhibitList.appendChild(li);
    });
  }

  /* ============================================================
     背景圖片設定（找不到圖片時，CSS 的底色會自動當 fallback）
     ============================================================ */
  function setBackground(el, src) {
    el.style.backgroundImage = src ? "url('" + src + "')" : "none";
  }

  /* ============================================================
     開啟 / 返回 展品
     ============================================================ */
  function openExhibit(id) {
  const original = (window.exhibits || []).find(function (e) { return e.id === id; });
const exhibit = original && {
  ...original,
  characters: original.characters.length === 3
    ? [...original.characters].reverse()
    : original.characters
};
    if (!exhibit) return;

    currentExhibit = exhibit;
    centerIndex = 1;

     // 同步展品專屬網址
const url = new URL(window.location.href);

if (url.searchParams.get("story") !== String(id)) {
  url.searchParams.set("story", id);
  window.history.pushState(null, "", url);
}

    setBackground(storyBg, exhibit.backgroundImage);
    storyEyebrow.textContent = "EXHIBIT / " + String(exhibit.id).padStart(2, "0");
    storyTitle.textContent = exhibit.title;
    storyHint.textContent = exhibit.hint || "左右滑動，看看他們記得的故事。";

    

  const isPrologue = id === 0 || id === 6;

document.querySelector(".carousel-wrap").style.display =
  isPrologue ? "none" : "";

document.getElementById("storyHint").style.display =
  isPrologue ? "none" : "";

document.getElementById("storySpeaker").style.display =
  isPrologue ? "none" : "";

document.getElementById("systemNoteWrap").style.display =
  isPrologue ? "none" : "";

if (isPrologue) {
  centerIndex = 0;
  renderStory(exhibit.characters[0], false);
} else {
  buildDots(exhibit.characters.length);
  initCarousel(exhibit.characters);
  renderStory(exhibit.characters[centerIndex], false);
}

   storyScreen.classList.add("active");
homeScreen.classList.remove("active");
storyScroll.scrollTop = 0;
    measureHeader();
  }

 function goHome() {
  homeScreen.classList.add("active");
  storyScreen.classList.remove("active");

  // 返回首頁時清除展品網址參數
  const url = new URL(window.location.href);
  url.searchParams.delete("story");
  window.history.replaceState(null, "", url);
}
  backBtn.addEventListener("click", goHome);

   // 支援瀏覽器上一頁與下一頁
window.addEventListener("popstate", function () {
  const params = new URLSearchParams(window.location.search);
  const exhibitId = params.get("story");

  if (exhibitId !== null) {
    openExhibit(Number(exhibitId));
  } else {
    goHome();
  }
});

  /* ============================================================
     角色圓點
     ============================================================ */
  function buildDots(count) {
    carouselDots.innerHTML = "";
    for (let i = 0; i < count; i++) {
      carouselDots.appendChild(document.createElement("span"));
    }
  }

  function updateDots() {
    const dots = carouselDots.children;
    for (let i = 0; i < dots.length; i++) {
      dots[i].classList.toggle("is-active", i === centerIndex);
    }
  }

  /* ---------- 故事文字：fade out -> 換字 -> fade in ---------- */
  let storyFadeTimer = null;
  
function renderStory(character, animate) {
  function updateContent() {
    storySpeaker.textContent = character.name;
    storyText.textContent = character.story;

    // 依照角色顯示專屬系統備註
    const note = (character.systemNote || "").trim();

    if (systemNoteText && systemNoteWrap) {
      systemNoteText.textContent = note;
      systemNoteWrap.hidden = !note;
    }
  }

  if (!animate) {
    clearTimeout(storyFadeTimer);
    storyTextWrap.classList.remove("is-fading");
    updateContent();
    return;
  }

  clearTimeout(storyFadeTimer);
  storyTextWrap.classList.add("is-fading");

 storyFadeTimer = setTimeout(function () {
  updateContent();

  if (storyScroll.scrollTop > collapseRange) {
    storyScroll.scrollTo({ top: collapseRange, behavior: "smooth" });
  }

  storyTextWrap.classList.remove("is-fading");
}, 220);
}


  /* ============================================================
     三角色「環形輪播」
     ------------------------------------------------------------
     原理：每個角色各有一個固定的 DOM 元素（不會互相交換位置）。
     整個轉盤只有一個連續數字 pos（例如 1.0 = 第 1 個角色在正前方，1.4 = 轉到一半）。
     每一幀，依角色與 pos 的差距算出它在橢圓軌道上的角度 θ：
        x     = sin θ × 軌道左右半徑
        深度  = cos θ（1 = 最前方，-1 = 最後方）
     再由深度決定縮放、透明度、上下偏移與前後層級。
     因為 θ 是連續的，角色會沿著弧形路徑轉過去，離開的角色會繞到後方再轉回來，
     不會有「瞬間交換位置」。
     動畫只改 transform / opacity，不讀取版面，所以在手機上也很順。
     ============================================================ */
  const TWO_PI = Math.PI * 2;

  let slotEls = [];
  let pos = 1, vel = 0, target = 1;      // pos：目前轉盤位置；vel：速度(格/秒)；target：要吸附到的整數位置
  let animating = false;
  let rafId = 0, lastT = 0;
  let drag = null;
  let currentP = 0;                      // 捲動縮小進度 0~1（由 updateProgress 更新）
  const geo = { rx: 110, ry: 19, rxFull: 110, ryFull: 19, rxCompact: 90, ryCompact: 9 };

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mod(v, n) { return ((v % n) + n) % n; }

  function buildSlots(chars) {
    slotEls.forEach(function (el) { el.remove(); });
    slotEls = [];
    chars.forEach(function (ch, i) {
      const el = document.createElement("div");
      el.className = "char-slot";
      el.dataset.index = i;
      el.setAttribute("role", "button");
      el.tabIndex = 0;
      el.setAttribute("aria-label", "切換到「" + ch.name + "」");
      el.innerHTML =
        '<span class="char-figure">' +
          '<img class="char-img" alt="" draggable="false" />' +
          '<span class="char-fallback" aria-hidden="true"></span>' +
        '</span>' +
        '<span class="char-name"></span>';
      fillSlot(el, ch);
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
          e.preventDefault();
          rotateToIndex(i);
        }
      });
      carouselDragLayer.appendChild(el);
      slotEls.push(el);
    });
  }

  function fillSlot(slotEl, character) {
    const img = slotEl.querySelector(".char-img");
    slotEl.querySelector(".char-name").textContent = character.name;
    setImageWithFallback(img, slotEl, character.image);
    img.alt = character.name;
  }

  /* ---------- 軌道大小（會隨捲動縮小） ---------- */
  function computeGeometry() {
    const W = carousel.clientWidth || 340;
    geo.rxFull = clamp(W * CAROUSEL.ORBIT_RX_FACTOR, CAROUSEL.ORBIT_RX_MIN, CAROUSEL.ORBIT_RX_MAX);
    geo.ryFull = geo.rxFull * CAROUSEL.ORBIT_TILT;
    geo.rxCompact = geo.rxFull * CAROUSEL.COMPACT_RX_SCALE;
    geo.ryCompact = geo.ryFull * CAROUSEL.COMPACT_RY_SCALE;
  }

  function applyGeometry() {
    geo.rx = lerp(geo.rxFull, geo.rxCompact, currentP);
    geo.ry = lerp(geo.ryFull, geo.ryCompact, currentP);
    // 軌道線：前方最低點剛好落在「角色腳下」(= 圖片高度 + 6px)
    orbitRing.style.width = (geo.rx * 2) + "px";
    orbitRing.style.height = (geo.ry * 2) + "px";
    orbitRing.style.marginLeft = (-geo.rx) + "px";
    orbitRing.style.top = "calc(var(--fig-h) + 6px - " + (geo.ry * 2) + "px)";
  }

  /* ---------- 每一幀：依 pos 排列三個角色 ---------- */
  function render() {
    const n = slotEls.length;
    if (!n) return;
    const step = TWO_PI / n;

    for (let i = 0; i < n; i++) {
      let d = mod(i - pos, n);
      if (d > n / 2) d -= n;                 // 取最短路徑，範圍約 [-n/2, n/2]
      const th = d * step;
      const sn = Math.sin(th);
      const cs = Math.cos(th);
      const depth = (cs + 1) / 2;            // 1 = 最前方, 0 = 最後方

      const x  = sn * geo.rx;
      const dy = (cs - 1) * geo.ry;          // 越後面越高，形成橢圓的透視
      const sc = SCALE_BACK + (1 - SCALE_BACK) * depth;
      const op = OPACITY_BACK + (1 - OPACITY_BACK) * depth;

      const el = slotEls[i];
      el.style.transform =
        "translate3d(" + x.toFixed(2) + "px," + dy.toFixed(2) + "px,0) translateX(-50%) scale(" + sc.toFixed(4) + ")";
      el.style.opacity = op.toFixed(3);
      const z = String(Math.round(depth * 100));
      if (el.style.zIndex !== z) el.style.zIndex = z;
    }
    syncActive();
  }

  /* 最靠近正前方的角色變了 → 同步名字高亮、圓點、故事文字 */
  function syncActive() {
    const n = slotEls.length;
    if (!n || !currentExhibit) return;
    const idx = mod(Math.round(pos), n);
    if (idx === centerIndex) return;
    centerIndex = idx;
    slotEls.forEach(function (el, i) {
      el.classList.toggle("is-front", i === idx);
      el.setAttribute("aria-current", i === idx ? "true" : "false");
    });
    updateDots();
    renderStory(currentExhibit.characters[idx], true);
  }

  /* ---------- 動畫迴圈（只有在拖曳或吸附時才跑） ---------- */
  function stepSpring(dt) {
    const k = CAROUSEL.STIFFNESS;
    const c = 2 * CAROUSEL.DAMPING_RATIO * Math.sqrt(k);
    const sub = Math.min(60, Math.max(1, Math.ceil(dt / (1 / 240))));
    const h = dt / sub;
    for (let i = 0; i < sub; i++) {
      const a = -k * (pos - target) - c * vel;
      vel += a * h;
      vel = clamp(vel, -CAROUSEL.MAX_SPEED, CAROUSEL.MAX_SPEED);
      pos += vel * h;
    }
    if (Math.abs(pos - target) < 0.0008 && Math.abs(vel) < 0.01) {
      pos = target;
      vel = 0;
      animating = false;
    }
  }

  function frame(now) {
    rafId = 0;
    const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 1 / 60;
    lastT = now;
    if (!drag && animating) stepSpring(dt);
    render();
    if (animating && !drag) {
      rafId = requestAnimationFrame(frame);
    } else {
      lastT = 0;
    }
  }

  function kick() {
    if (!rafId) rafId = requestAnimationFrame(frame);
  }

  /* ---------- 設定吸附目標（點擊 / 放手 / 鍵盤共用） ---------- */
  function setTarget(t) {
    const base = Math.round(pos);
    target = clamp(t, base - 3, base + 3);
    if (REDUCED_MOTION) {
      pos = target; vel = 0; animating = false;
    } else {
      animating = true;
    }
    kick();
  }

  function rotateBy(dir) {
    if (!slotEls.length) return;
    // 連續點擊時，從「目前的目標」再往下一格，轉盤會連續轉動不停頓
    setTarget((animating ? Math.round(target) : Math.round(pos)) + dir);
  }

  function rotateToIndex(i) {
    const n = slotEls.length;
    const base = animating ? Math.round(target) : Math.round(pos);
    let delta = mod(i - mod(base, n), n);
    if (delta > n / 2) delta -= n;
    if (delta !== 0) setTarget(base + delta);
  }

  function initCarousel(chars) {
    cancelAnimationFrame(rafId); rafId = 0; lastT = 0;
    drag = null;
    carousel.classList.remove("is-dragging");
    buildSlots(chars);
    pos = target = centerIndex = 1;
    vel = 0; animating = false;
    slotEls.forEach(function (el, i) {
      el.classList.toggle("is-front", i === centerIndex);
      el.setAttribute("aria-current", i === centerIndex ? "true" : "false");
    });
    computeGeometry();
    applyGeometry();
    render();
    updateDots();
  }

  /* ============================================================
     手勢：Pointer Events（手指 / 滑鼠通用）
     - 垂直捲動交給瀏覽器 (touch-action: pan-y)
     - 水平拖曳：pos 即時跟著手指，放手後帶著速度以彈簧吸附
     ============================================================ */
  carousel.addEventListener("pointerdown", function (e) {
    if (!slotEls.length || drag) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    drag = {
      id: e.pointerId,
      x0: e.clientX, y0: e.clientY,
      locked: null,            // null | 'x' | 'y'
      originX: 0, startPos: 0,
      samples: [],
      target: e.target
    };
  });

  carousel.addEventListener("pointermove", function (e) {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x0;
    const dy = e.clientY - drag.y0;

    if (!drag.locked && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
      if (Math.abs(dx) > Math.abs(dy)) {
        drag.locked = "x";
        drag.originX = e.clientX;     // 從鎖定當下開始算，避免一開始跳一下
        drag.startPos = pos;
        animating = false;            // 抓住還在轉的轉盤
        vel = 0;
        carousel.classList.add("is-dragging");
        try { carousel.setPointerCapture(e.pointerId); } catch (err) {}
      } else {
        drag.locked = "y";            // 使用者在上下滑動 → 完全不干涉
      }
    }

    if (drag.locked === "x") {
      const stepPx = geo.rx * CAROUSEL.DRAG_STEP_FACTOR;
      pos = drag.startPos - (e.clientX - drag.originX) / stepPx;
      const t = performance.now();
      drag.samples.push({ t: t, x: e.clientX });
      while (drag.samples.length > 2 && t - drag.samples[0].t > 100) drag.samples.shift();
      if (e.cancelable) e.preventDefault();
      kick();
    }
  }, { passive: false });

  function releaseDrag(e, cancelled) {
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag;
    drag = null;
    carousel.classList.remove("is-dragging");
    try { carousel.releasePointerCapture(e.pointerId); } catch (err) {}

    if (d.locked === "x") {
      // 以最近 100ms 的移動估算放手速度 → 轉成「格/秒」
      let v = 0;
      const sm = d.samples;
      if (sm.length >= 2) {
        const first = sm[0], last = sm[sm.length - 1];
        const dt = last.t - first.t;
        if (dt > 0 && performance.now() - last.t < 80) v = (last.x - first.x) / dt; // px/ms
      }
      const stepPx = geo.rx * CAROUSEL.DRAG_STEP_FACTOR;
      vel = clamp(-v * 1000 / stepPx, -14, 14);

      const base = Math.round(d.startPos);
      const t = Math.round(pos + vel * CAROUSEL.FLICK_PROJECTION);
      setTarget(clamp(t, base - CAROUSEL.MAX_FLICK_STEPS, base + CAROUSEL.MAX_FLICK_STEPS));
    } else if (!d.locked && !cancelled) {
      // 沒有拖曳 = 點擊：點到兩側角色就轉過去
      const slot = d.target && d.target.closest ? d.target.closest(".char-slot") : null;
      if (slot) rotateToIndex(parseInt(slot.dataset.index, 10));
    }
  }

  carousel.addEventListener("pointerup", function (e) { releaseDrag(e, false); });
  carousel.addEventListener("pointercancel", function (e) { releaseDrag(e, true); });
  carousel.addEventListener("dragstart", function (e) { e.preventDefault(); });

  /* ---------- 鍵盤左右鍵（桌面輔助操作） ---------- */
  document.addEventListener("keydown", function (e) {
    if (!storyScreen.classList.contains("active")) return;
if (currentExhibit && currentExhibit.id !== 0 && currentExhibit.id !== 6) {
  if (e.key === "ArrowLeft") rotateBy(-1);
  if (e.key === "ArrowRight") rotateBy(1);
}
    if (e.key === "Escape") goHome();
  });

  /* ============================================================
     初始化
     ============================================================ */
  function init() {
    const config = window.siteConfig || {};
    const exhibits = window.exhibits || [];
     exhibits.sort((a, b) => a.id - b.id);
    const exhibitionName = config.exhibitionName || "遺憾轉運站";
    const englishLabel = config.englishLabel || "EXHIBITION";
    const subtitle = config.homeSubtitle || "選擇一件貨品，看看它背後留下的故事。";

    if (homeTitle) homeTitle.textContent = exhibitionName;
    if (homeEyebrow) homeEyebrow.textContent = englishLabel + " / NPC Project X Bridge 陳橋 " ;
    if (homeSubtitle) homeSubtitle.textContent = subtitle;
   if (homeStats) homeStats.textContent = "共 5 件貨品・3 種視角・15 段故事";
    if (pageTitle) pageTitle.textContent = exhibitionName + "｜互動故事展覽";
    if (pageDescription) pageDescription.setAttribute("content", exhibitionName + "——" + subtitle);

    renderHomeList();
    setBackground(homeBg, exhibits.length ? "images/home-bg.jpg" : null);
     
         // QR Code 專屬展品網址
    const params = new URLSearchParams(window.location.search);
    const exhibitId = params.get("story");

    if (exhibitId !== null) {
      openExhibit(Number(exhibitId));
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();



// ===== 系統備註彈窗控制 =====

function initSystemNoteModal() {
  const noteButton = document.getElementById("systemNoteButton");
  const noteModal = document.getElementById("systemNoteModal");
  const noteClose = document.getElementById("systemNoteClose");

  if (!noteButton || !noteModal || !noteClose) return;

  // 開啟彈窗
  noteButton.addEventListener("click", () => {
    if (!noteModal.open) {
      noteModal.showModal();
    }
  });

  // 點擊右上角 X 關閉
  noteClose.addEventListener("click", () => {
    noteModal.close();
  });

  // 點擊彈窗外部關閉
  noteModal.addEventListener("click", (event) => {
    const rect = noteModal.getBoundingClientRect();

    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    ) {
      noteModal.close();
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initSystemNoteModal);
} else {
  initSystemNoteModal();
}
