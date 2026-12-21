"use strict";
/* أبطال الصف الثاني — تطبيق خفيف: المواد والدروس من manifest.json
   النجوم: نجمة للعبة + نجمة للاختبار + نجمة للتميز (نتيجة اختبار 80% أو أكثر،
   أو إكمال اللعبة والاختبار معًا إن لم تُقرأ النتيجة). الفيديو له علامة 🎬. */
const LS_KEY = "abtal-g2-progress-v1";
const appEl = document.getElementById("app");
let MANIFEST = window.__MANIFEST__ || null;
let progress = loadProgress();
let playerState = null; // {subjectId, lessonId, kind, pollTimer, celebrated}

function loadProgress() {
  try { return JSON.parse(localStorage.getItem(LS_KEY)) || {}; } catch (e) { return {}; }
}
function saveProgress() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(progress)); } catch (e) {}
}
function lessonProgress(id) {
  if (!progress[id]) progress[id] = { watched: false, played: false, tested: false, scorePct: null, celebrated: false };
  return progress[id];
}
function lessonStars(lesson) {
  const p = progress[lesson.id] || {};
  let stars = 0;
  if (p.played) stars++;
  if (p.tested) stars++;
  if (p.tested && (p.scorePct === null || p.scorePct === undefined || p.scorePct >= 80)) stars++;
  if (!lesson.game && p.tested) stars = Math.max(stars, p.scorePct >= 80 || p.scorePct == null ? 3 : 2);
  return Math.min(stars, 3);
}
function lessonDone(lesson) {
  const p = progress[lesson.id] || {};
  return Boolean(p.tested && (p.played || !lesson.game));
}
function starsText(n) { return "⭐".repeat(n) + "☆".repeat(3 - n); }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function findSubject(id) { return MANIFEST.subjects.find(s => s.id === id); }
function findLesson(subject, id) { return subject.lessons.find(l => l.id === id); }
function subjectUnits(subject) {
  if (subject.units && subject.units.length) return subject.units;
  const seen = [];
  subject.lessons.forEach(l => { if (l.unit && !seen.includes(l.unit)) seen.push(l.unit); });
  return seen.map(name => ({ name, title: name, emoji: "📂" }));
}
function unitLessons(subject, unit) { return subject.lessons.filter(l => l.unit === unit.name); }
function unitIndexOf(subject, lesson) { return subjectUnits(subject).findIndex(u => u.name === lesson.unit); }
function totalStars() {
  let got = 0, max = 0;
  MANIFEST.subjects.forEach(s => s.lessons.forEach(l => { got += lessonStars(l); max += 3; }));
  return { got, max };
}

async function loadManifest() {
  try {
    const r = await fetch("manifest.json", { cache: "no-cache" });
    if (r.ok) MANIFEST = await r.json();
  } catch (e) { /* file:// أو أوفلاين: نستخدم manifest.js المدمج */ }
  if (!MANIFEST) {
    appEl.innerHTML = '<div class="empty">حدثت مشكلة في تحميل الدروس يا بطل 🙁<br>حاول فتح التطبيق من الرابط مرة أخرى.</div>';
    return;
  }
  route();
}

function footerHtml() { return `<div class="footer">⭐ ${esc(MANIFEST.footer)} ⭐</div>`; }

function renderHome() {
  stopPlayer();
  const t = totalStars();
  appEl.innerHTML = `
    <div class="hero">
      <div class="mascot">🦸</div>
      <h1>${esc(MANIFEST.appTitle)}</h1>
      <p>${esc(MANIFEST.appSubtitle)}</p>
      <p>أهلًا يا بطل! اختر مادة وابدأ المغامرة 🎈</p>
      <div class="stars-pill">⭐ نجومي: ${t.got} من ${t.max}</div>
    </div>
    <div class="subjects">
      ${MANIFEST.subjects.map(s => {
        const done = s.lessons.filter(lessonDone).length;
        const stars = s.lessons.reduce((a, l) => a + lessonStars(l), 0);
        return `<button class="subject-card" data-subject="${esc(s.id)}" style="background:linear-gradient(140deg,${esc(s.color)},${esc(s.color2)})">
          <span class="emoji">${esc(s.emoji)}</span>
          <span class="title">${esc(s.title)}</span>
          <span class="tagline">${esc(s.tagline || "")}</span>
          <span class="meta">${s.lessons.length} ${s.lessons.length === 1 ? "درس" : "دروس"} · ⭐ ${stars}${done ? ` · ✅ ${done}` : ""}</span>
        </button>`;
      }).join("")}
    </div>
    ${footerHtml()}`;
  appEl.querySelectorAll("[data-subject]").forEach(b =>
    b.addEventListener("click", () => { location.hash = "#/s/" + b.dataset.subject; }));
}

function renderSubject(subject) {
  stopPlayer();
  const units = subjectUnits(subject);
  appEl.innerHTML = `
    <div class="topbar">
      <button class="back-btn" id="back">➡️ رجوع</button>
      <div><h2>${esc(subject.emoji)} ${esc(subject.title)}</h2><div class="sub">اختر وحدة يا بطل 👇</div></div>
    </div>
    <div class="lesson-list">
      ${units.length ? units.map((u, i) => {
        const ls = unitLessons(subject, u);
        const done = ls.filter(lessonDone).length;
        const stars = ls.reduce((a, l) => a + lessonStars(l), 0);
        return `<button class="lesson-card" data-unit="${i}">
          <span class="emoji">${esc(u.emoji || "📂")}</span>
          <span class="texts"><span class="title">${esc(u.title || u.name)}</span>
          <div class="subtitle">${ls.length} ${ls.length === 1 ? "درس" : "دروس"} · ⭐ ${stars} من ${ls.length * 3}${done ? ` · ✅ أنهيت ${done}` : ""}</div></span>
          <span class="stars">◀️</span>
        </button>`;
      }).join("")
      : '<div class="empty">الدروس قادمة قريبًا يا بطل 🚀</div>'}
    </div>
    ${footerHtml()}`;
  document.getElementById("back").addEventListener("click", () => { location.hash = "#/"; });
  appEl.querySelectorAll("[data-unit]").forEach(b =>
    b.addEventListener("click", () => { location.hash = `#/s/${subject.id}/u/${b.dataset.unit}`; }));
}

function renderUnit(subject, unitIdx) {
  stopPlayer();
  const units = subjectUnits(subject);
  const unit = units[unitIdx];
  if (!unit) { renderSubject(subject); return; }
  const lessons = unitLessons(subject, unit);
  appEl.innerHTML = `
    <div class="topbar">
      <button class="back-btn" id="back">➡️ رجوع</button>
      <div><h2>${esc(unit.emoji || "📂")} ${esc(unit.title || unit.name)}</h2><div class="sub">${esc(subject.title)} — اختر درسًا يا بطل 👇</div></div>
    </div>
    <div class="lesson-list">
      ${lessons.length ? lessons.map(l => `
        <button class="lesson-card" data-lesson="${esc(l.id)}">
          <span class="emoji">${esc(l.emoji || "📖")}</span>
          <span class="texts"><span class="title">${esc(l.title)}</span>
          <div class="subtitle">${esc(l.subtitle || "")}</div></span>
          ${lessonDone(l) ? '<span class="done-badge">✅ أنهيته</span>' : ""}
          <span class="stars">${starsText(lessonStars(l))}</span>
        </button>`).join("")
      : '<div class="empty">الدروس قادمة قريبًا يا بطل 🚀</div>'}
    </div>
    ${footerHtml()}`;
  document.getElementById("back").addEventListener("click", () => { location.hash = "#/s/" + subject.id; });
  appEl.querySelectorAll("[data-lesson]").forEach(b =>
    b.addEventListener("click", () => { location.hash = `#/s/${subject.id}/${b.dataset.lesson}`; }));
}

function driveEmbedUrl(url) {
  const m = String(url).match(/drive\.google\.com\/file\/d\/([\w-]+)/) || String(url).match(/[?&]id=([\w-]+)/);
  return m ? `https://drive.google.com/file/d/${m[1]}/preview` : null;
}

function renderLesson(subject, lesson) {
  stopPlayer();
  const p = lessonProgress(lesson.id);
  const hasVideo = Boolean(lesson.videoDriveUrl);
  appEl.innerHTML = `
    <div class="topbar">
      <button class="back-btn" id="back">➡️ رجوع</button>
      <div><h2>${esc(subject.emoji)} ${esc(subject.title)}</h2></div>
    </div>
    <div class="lesson-hero">
      <div class="emoji">${esc(lesson.emoji || "📖")}</div>
      <h2>${esc(lesson.title)}</h2>
      <p>${esc(lesson.subtitle || "")}</p>
      <div class="stars">${starsText(lessonStars(lesson))}</div>
    </div>
    <div class="actions">
      <button class="big-btn video ${hasVideo ? "" : "soon"}" id="btn-video">
        ${p.watched ? '<span class="tick">✅ شاهدته</span>' : ""}
        🎬 شاهد الفيديو
        <span class="hint">${hasVideo ? "شاهد وتعلّم يا بطل" : "الفيديو قادم قريبًا يا بطل 🚀"}</span>
      </button>
      ${lesson.game ? `<button class="big-btn game" id="btn-game">
        ${p.played ? '<span class="tick">✅ لعبت</span>' : ""}
        🎮 العب
        <span class="hint">لعبة ممتعة على الدرس</span>
      </button>` : ""}
      ${lesson.test ? `<button class="big-btn test" id="btn-test">
        ${p.tested ? '<span class="tick">✅ اختبرت</span>' : ""}
        📝 اختبر نفسك
        <span class="hint">${p.tested && p.scorePct != null ? `نتيجتك السابقة: ${p.scorePct}% — تستطيع تحقيق نتيجة أعلى!` : "أسئلة سريعة ونجوم"}</span>
      </button>` : ""}
    </div>
    ${footerHtml()}`;
  document.getElementById("back").addEventListener("click", () => {
    const ui = unitIndexOf(subject, lesson);
    location.hash = ui >= 0 ? `#/s/${subject.id}/u/${ui}` : "#/s/" + subject.id;
  });
  document.getElementById("btn-video").addEventListener("click", () => {
    if (!hasVideo) { showToast("🎬 الفيديو قادم قريبًا يا بطل! العب واختبر نفسك الآن 🎮"); return; }
    const embed = driveEmbedUrl(lesson.videoDriveUrl);
    p.watched = true; saveProgress();
    if (embed) openPlayer(subject, lesson, "video", embed);
    else { window.open(lesson.videoDriveUrl, "_blank", "noopener"); renderLesson(subject, lesson); }
  });
  const gameBtn = document.getElementById("btn-game");
  if (gameBtn) gameBtn.addEventListener("click", () => openPlayer(subject, lesson, "game", lesson.game));
  const testBtn = document.getElementById("btn-test");
  if (testBtn) testBtn.addEventListener("click", () => openPlayer(subject, lesson, "test", lesson.test));
}

const KIND_LABEL = { video: "🎬 الفيديو", game: "🎮 اللعبة", test: "📝 الاختبار" };
function openPlayer(subject, lesson, kind, src) {
  stopPlayer();
  playerState = { subjectId: subject.id, lessonId: lesson.id, kind, pollTimer: null, detected: false };
  appEl.innerHTML = `
    <div class="player">
      <div class="player-bar">
        <button class="back-btn" id="player-back">➡️ رجوع</button>
        <div class="player-title">${KIND_LABEL[kind]} · ${esc(lesson.title)}</div>
        ${kind !== "video" ? '<button class="finish-btn" id="player-finish">أنهيت ⭐</button>'
                             : '<button class="finish-btn" id="player-open-drive">افتح في Drive ↗</button>'}
      </div>
      <iframe id="player-frame" src="${esc(src)}" title="${esc(lesson.title)}" allow="autoplay; fullscreen" allowfullscreen></iframe>
    </div>`;
  document.getElementById("player-back").addEventListener("click", () => {
    stopPlayer(); location.hash = `#/s/${subject.id}/${lesson.id}`; route();
  });
  const openDrive = document.getElementById("player-open-drive");
  if (openDrive) openDrive.addEventListener("click", () =>
    window.open(lesson.videoDriveUrl, "_blank", "noopener"));
  const finish = document.getElementById("player-finish");
  if (finish) finish.addEventListener("click", () => completeActivity(subject, lesson, kind, null, true));
  if (kind !== "video") {
    playerState.pollTimer = setInterval(() => pollIframe(subject, lesson, kind), 800);
  }
}
function stopPlayer() {
  if (playerState && playerState.pollTimer) clearInterval(playerState.pollTimer);
  playerState = null;
}

/* اكتشاف نهاية اللعبة/الاختبار داخل الـ iframe (نفس الأصل):
   شاشات النهاية المعروفة في ملفاتنا + قراءة النتيجة x/y إن ظهرت. */
const END_IDS = ["screen-end", "screen-win", "endCard", "screen-result", "resultCard", "result"];
function pollIframe(subject, lesson, kind) {
  if (!playerState || playerState.detected) return;
  const frame = document.getElementById("player-frame");
  let doc;
  try { doc = frame && frame.contentDocument; } catch (e) { return; }
  if (!doc || !doc.body) return;
  for (const id of END_IDS) {
    const el = doc.getElementById(id);
    if (!el) continue;
    const style = doc.defaultView.getComputedStyle(el);
    const visible = style.display !== "none" && style.visibility !== "hidden" && el.getClientRects().length > 0;
    if (!visible) continue;
    let pct = null;
    if (kind === "test") {
      const text = el.innerText || "";
      const m = text.match(/(\d+)\s*\/\s*(\d+)/) || text.match(/(\d+)\s*من\s*(\d+)/);
      if (m && Number(m[2]) > 0) pct = Math.round(100 * Number(m[1]) / Number(m[2]));
    }
    playerState.detected = true;
    completeActivity(subject, lesson, kind, pct, false);
    return;
  }
}

function completeActivity(subject, lesson, kind, pct, manual) {
  const p = lessonProgress(lesson.id);
  const wasDone = lessonDone(lesson);
  if (kind === "game") p.played = true;
  if (kind === "test") {
    p.tested = true;
    if (pct !== null && (p.scorePct === null || pct > p.scorePct)) p.scorePct = pct;
  }
  saveProgress();
  if (!wasDone && lessonDone(lesson) && !p.celebrated) {
    p.celebrated = true; saveProgress();
    /* نترك احتفال اللعبة/الاختبار نفسه يظهر أولًا، ثم احتفال إكمال الدرس */
    setTimeout(() => showCelebration(subject, lesson), manual ? 300 : 2600);
  } else if (manual) {
    showToast(kind === "game" ? "⭐ أحسنت يا بطل! أنهيت اللعبة" : "⭐ أحسنت يا بطل! أنهيت الاختبار");
    stopPlayer(); location.hash = `#/s/${subject.id}/${lesson.id}`; route();
  } else {
    showToast("⭐ أحسنت يا بطل! حُفظت نجمة جديدة");
  }
}

function showCelebration(subject, lesson) {
  const box = document.getElementById("celebration");
  document.getElementById("celebration-title").textContent = "أحسنت يا بطل! 🎉";
  document.getElementById("celebration-text").textContent = `أنهيت درس «${lesson.title}» كاملًا!`;
  document.getElementById("celebration-stars").textContent = starsText(lessonStars(lesson));
  const confetti = document.getElementById("confetti");
  confetti.innerHTML = "";
  const pieces = ["🎉", "⭐", "🎈", "🏆", "✨", "🎊"];
  for (let i = 0; i < 36; i++) {
    const s = document.createElement("span");
    s.textContent = pieces[i % pieces.length];
    s.style.left = Math.random() * 96 + "vw";
    s.style.animationDuration = 2.2 + Math.random() * 2 + "s";
    s.style.animationDelay = Math.random() * 0.8 + "s";
    confetti.appendChild(s);
  }
  box.hidden = false;
  document.getElementById("celebration-back").onclick = () => {
    box.hidden = true; stopPlayer();
    const ui = unitIndexOf(subject, lesson);
    location.hash = ui >= 0 ? `#/s/${subject.id}/u/${ui}` : "#/s/" + subject.id; route();
  };
  document.getElementById("celebration-stay").onclick = () => { box.hidden = true; };
}

let toastTimer = null;
function showToast(text) {
  const t = document.getElementById("toast");
  t.textContent = text; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 3400);
}

function route() {
  if (!MANIFEST) return;
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  if (parts[0] === "s" && parts[1]) {
    const subject = findSubject(parts[1]);
    if (subject) {
      if (parts[2] === "u" && parts[3] !== undefined) {
        renderUnit(subject, Number(parts[3])); window.scrollTo(0, 0); return;
      }
      if (parts[2]) {
        const lesson = findLesson(subject, parts[2]);
        if (lesson) { renderLesson(subject, lesson); window.scrollTo(0, 0); return; }
      }
      renderSubject(subject); window.scrollTo(0, 0); return;
    }
  }
  renderHome(); window.scrollTo(0, 0);
}
window.addEventListener("hashchange", route);

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}
loadManifest();
