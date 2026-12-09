/* Progress, XP, badges, lesson checks, quizzes and dashboard. No libraries used. */
const KEY = "aiquest-progress-v1";
const blank = () => ({ lessons: {}, games: {}, quizzes: {}, courses: {}, units: {}, enrolled: {}, name: "" });

function load() {
  try { return Object.assign(blank(), JSON.parse(localStorage.getItem(KEY))); }
  catch (e) { return blank(); }   // storage blocked or damaged: start fresh
}
let state = load();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* progress lasts until the page closes */ }
}

const lessonIds = m => [1, 2, 3].map(n => `${m}-${n}`);
const passed = m => (state.quizzes[m] || 0) >= 4;
const moduleDone = m => lessonIds(m).every(id => state.lessons[id]) && !!state.games[m] && passed(m);
const modulePercent = m =>
  Math.round(100 * (lessonIds(m).filter(id => state.lessons[id]).length + (state.games[m] ? 1 : 0) + (passed(m) ? 1 : 0)) / 5);

/* XP is calculated from what was completed, so repeating a quiz cannot farm points. */
function totalXP() {
  let xp = Object.keys(state.lessons).length * XP.lesson + Object.keys(state.games).length * XP.game
         + Object.keys(state.courses).length * XP.course;
  Object.keys(MODULES).forEach(m => {
    if (passed(m)) xp += XP.quiz;
    if (state.quizzes[m] === 5) xp += XP.perfect;
  });
  return xp;
}
const level = () => [...LEVELS].reverse().find(l => totalXP() >= l.at);

function earned() {
  const ids = [];
  if (Object.keys(state.lessons).length) ids.push("first");
  Object.keys(MODULES).forEach((m, i) => {
    if (state.games[m]) ids.push("g" + (i + 1));
    if (passed(m)) ids.push("q" + (i + 1));
  });
  if (Object.values(state.quizzes).includes(5)) ids.push("perfect");
  Object.keys(state.courses).forEach(c => ids.push("c-" + c));
  if (Object.keys(MODULES).every(moduleDone)) ids.push("all");
  return ids;
}

function toast(text) {
  const t = document.createElement("div");
  t.className = "toast"; t.setAttribute("role", "status"); t.textContent = text;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

/* Run a change, save it, then announce any new XP or badges. */
function update(change) {
  const xpBefore = totalXP(), had = earned();
  change(); save();
  const gained = totalXP() - xpBefore;
  const fresh = BADGES.filter(b => earned().includes(b.id) && !had.includes(b.id));
  if (gained > 0 || fresh.length)
    toast(`+${gained} XP` + (fresh.length ? ` · New badge: ${fresh.map(b => b.icon + " " + b.name).join(", ")}` : ""));
  render();
}
const completeGame = m => update(() => { state.games[m] = true; });

/* Builds one multiple-choice question and returns its fieldset */
function question(item, name, number) {
  const fs = document.createElement("fieldset");
  const lg = document.createElement("legend");
  lg.textContent = (number ? number + ". " : "") + item.q;
  fs.appendChild(lg);
  const order = item.c.map((_, i) => i).sort(() => Math.random() - 0.5);
  order.forEach(i => {
    const label = document.createElement("label");
    label.className = "opt";
    const input = document.createElement("input");
    input.type = "radio"; input.name = name; input.value = i;
    label.append(input, " " + item.c[i]);
    fs.appendChild(label);
  });
  const fb = document.createElement("div");
  fb.className = "feedback"; fb.setAttribute("aria-live", "polite");
  fs.appendChild(fb);
  return fs;
}
function mark(fs, ok, text) {
  const fb = fs.querySelector(".feedback");
  fb.className = "feedback " + (ok ? "ok" : "no");
  fb.textContent = text;
}

function buildChecks() {
  document.querySelectorAll("[data-check]").forEach(box => {
    const id = box.dataset.check, item = CHECKS[id];
    const fs = question(item, "check-" + id);
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "btn"; btn.textContent = "Check answer";
    btn.addEventListener("click", () => {
      const pick = fs.querySelector("input:checked");
      if (!pick) return mark(fs, false, "Pick an answer first.");
      track(Number(pick.value) === item.a ? "check-right" : "check-wrong");
      if (Number(pick.value) === item.a) {
        mark(fs, true, "Correct! " + item.why);
        update(() => { state.lessons[id] = true; });
      } else mark(fs, false, "Not quite. Reread the lesson and try again.");
    });
    box.append(fs, btn);
  });
}

function buildQuiz() {
  const form = document.getElementById("quiz");
  if (!form) return;
  const m = form.dataset.module, items = QUIZZES[m];
  function draw() {
    form.innerHTML = "";
    items.forEach((it, n) => form.appendChild(question(it, "q" + n, n + 1)));
    form.insertAdjacentHTML("beforeend",
      '<div class="row"><button class="btn" type="submit">Submit quiz</button><button class="btn alt" type="button" id="retry">Reset quiz</button></div><div class="feedback" id="score" aria-live="polite"></div>');
    form.querySelector("#retry").addEventListener("click", draw);
  }
  form.addEventListener("submit", e => {
    e.preventDefault();
    const out = form.querySelector("#score");
    const sets = [...form.querySelectorAll("fieldset")];
    if (sets.some(fs => !fs.querySelector("input:checked"))) {
      out.className = "feedback no"; out.textContent = "Answer all five questions first."; return;
    }
    let score = 0;
    sets.forEach((fs, n) => {
      const ok = Number(fs.querySelector("input:checked").value) === items[n].a;
      if (ok) score++;
      mark(fs, ok, (ok ? "Correct. " : `The answer is “${items[n].c[items[n].a]}”. `) + items[n].why);
      fs.querySelectorAll("input").forEach(i => i.disabled = true);
    });
    form.querySelector('[type="submit"]').disabled = true;
    track("quiz-attempt"); track("quizPoints", score); track("quizPossible", items.length);
    out.className = "feedback " + (score >= 4 ? "ok" : "no");
    out.textContent = `You scored ${score}/5. ` + (score >= 4 ? "Quiz passed!" : "You need 4 to pass. Reset and try again.");
    update(() => { state.quizzes[m] = Math.max(score, state.quizzes[m] || 0); });
  });
  draw();
}

/* Refresh every progress display on the page */
function render() {
  const xp = totalXP(), lv = level();
  document.querySelectorAll(".xp-chip").forEach(c => c.textContent = `⭐ ${xp} XP · ${lv.name} ❔`);
  document.querySelectorAll("[data-progress]").forEach(el => {
    const m = el.dataset.progress, p = modulePercent(m);
    el.innerHTML = `<div class="bar" role="progressbar" aria-label="${MODULES[m].name} progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}"><span style="width:${p}%"></span></div><small>${p}% complete${moduleDone(m) ? " ✅" : ""}</small>`;
  });
  document.querySelectorAll("[data-lesson-tag]").forEach(el => {
    const done = !!state.lessons[el.dataset.lessonTag];
    el.textContent = done ? "✔ Completed" : "+20 XP";
    el.classList.toggle("done", done);
  });
  document.querySelectorAll("[data-game-tag]").forEach(el => {
    const done = !!state.games[el.dataset.gameTag];
    el.textContent = done ? "✔ Beaten" : "+40 XP";
    el.classList.toggle("done", done);
  });
  document.querySelectorAll("[data-course-tag]").forEach(el => {
    const done = !!state.courses[el.dataset.courseTag];
    el.textContent = done ? "✔ Passed" : "+60 XP";
    el.classList.toggle("done", done);
  });
  renderDashboard();
}

function renderDashboard() {
  const stats = document.getElementById("stats");
  if (!stats) return;
  const xp = totalXP(), lv = level(), next = LEVELS.find(l => l.at > xp);
  const overall = Math.round(Object.keys(MODULES).reduce((s, m) => s + modulePercent(m), 0) / 3);
  stats.innerHTML = `<div class="stat">Total XP<b>${xp}</b></div><div class="stat">Level<b>${lv.name}</b></div>
    <div class="stat">Course progress<b>${overall}%</b></div><div class="stat">Badges<b>${earned().length}/${BADGES.length}</b></div>`;
  const pct = next ? Math.round(100 * (xp - lv.at) / (next.at - lv.at)) : 100;
  document.getElementById("level-bar").innerHTML = `<div class="bar"><span style="width:${pct}%"></span></div>
    <small>${next ? `${next.at - xp} XP until ${next.name}` : "Top level reached!"}</small>`;
  document.getElementById("badges").innerHTML = BADGES.map(b => {
    const has = earned().includes(b.id);
    return `<li class="badge ${has ? "earned" : "locked"}"><span class="icon" aria-hidden="true">${b.icon}</span><strong>${b.name}</strong>${has ? "Earned" : "Locked: " + b.how}</li>`;
  }).join("");
  const done = Object.keys(MODULES).every(moduleDone);
  document.getElementById("cert-locked").hidden = done;
  document.getElementById("cert-area").hidden = !done;
  document.getElementById("cert-name").textContent = state.name || "BytesAI Learner";
}

function setupDashboard() {
  const input = document.getElementById("learner");
  if (!input) return;
  input.value = state.name;
  input.addEventListener("input", () => { state.name = input.value.trim(); save(); renderDashboard(); });
  document.getElementById("print").addEventListener("click", () => window.print());
  document.getElementById("reset").addEventListener("click", () => {
    if (confirm("Erase all XP, badges and progress on this device?")) {
      state = blank(); save(); input.value = ""; render(); toast("Progress reset.");
    }
  });
}

document.addEventListener("DOMContentLoaded", () => { buildChecks(); buildQuiz(); setupDashboard(); render(); });
window.addEventListener("pageshow", () => { state = load(); render(); });
