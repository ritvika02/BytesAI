/* Course cards, catalog search and filters, the single-course page and "My learning". */
const CATEGORY_COLORS = { "AI Skills": "#3b3fb6", "Safety & Ethics": "#0f766e", "Grade Pathways": "#9a3412", "Core Modules": "#141b3c" };

/* The three required modules appear in the catalog beside the other courses */
const CORE = [
  { id: "m1", name: "AI Foundations", icon: "🤖", goal: "What AI is, how machines learn, and why chatbots make mistakes." },
  { id: "m2", name: "Tools & Prompting", icon: "🚀", goal: "Pick the right tool, write strong prompts and study smarter." },
  { id: "m3", name: "Ethics & Integrity", icon: "🧭", goal: "Spot bias and fakes, protect privacy and stay honest at school." }
].map(c => ({ ...c, category: "Core Modules", level: "Beginner" }));
const ORDER = ["Core Modules", "AI Skills", "Safety & Ethics", "Grade Pathways"];
const CATALOG = CORE.concat(Object.entries(COURSES).map(([id, c]) => ({ id, ...c })))
  .sort((a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category));
const courseURL = id => MODULES[id] ? MODULES[id].page : "course.html?id=" + id;

function coursePercent(id) {
  if (MODULES[id]) return modulePercent(id);
  if (state.courses[id]) return 100;
  const done = COURSES[id].lessons.filter((_, n) => state.units[id + "-" + n]).length;
  return done * 25;
}

function courseCard(c) {
  const pct = coursePercent(c.id);
  const kind = MODULES[c.id] ? "3 lessons · game · quiz" : "3 units · project · check";
  return `<a class="course" href="${courseURL(c.id)}">
    <span class="thumb" style="--c:${CATEGORY_COLORS[c.category]}" aria-hidden="true">${ART[c.id] || c.icon}</span>
    <span class="body"><small>${c.category}</small><strong>${c.name}</strong><span>${c.goal}</span>
    <span class="meta"><em class="lv ${c.level.toLowerCase()}">${c.level}</em> ${kind}</span>
    ${pct ? `<span class="bar"><span style="width:${pct}%"></span></span><small>${pct}% complete</small>` : ""}</span></a>`;
}

/* Fill any element like <div data-cards="level:Beginner" data-limit="4"> */
function fillRows() {
  document.querySelectorAll("[data-cards]").forEach(el => {
    const [key, value] = el.dataset.cards.split(":");
    el.innerHTML = CATALOG.filter(c => c[key] === value).slice(0, Number(el.dataset.limit) || 99).map(courseCard).join("");
  });
}

function setupCatalog() {
  const grid = document.getElementById("catalog");
  if (!grid) return;
  const search = document.querySelector(".find-form input"), params = new URLSearchParams(location.search);
  search.value = params.get("q") || "";
  ["level", "category"].forEach(name => {
    const pick = document.querySelector(`input[name="${name}"][value="${params.get(name)}"]`);
    if (pick) pick.checked = true;
  });
  function show() {
    const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
    const level = document.querySelector("input[name=level]:checked").value;
    const category = document.querySelector("input[name=category]:checked").value;
    const found = CATALOG.filter(c => {
      const text = [c.name, c.goal, c.category, c.level, ...(c.lessons || []).map(l => l.t)].join(" ").toLowerCase();
      return (!level || c.level === level) && (!category || c.category === category) && words.every(w => text.includes(w));
    });
    grid.innerHTML = found.map(courseCard).join("") || "<p>No courses match. Try another word or clear a filter.</p>";
    document.getElementById("count").textContent = `${found.length} course${found.length === 1 ? "" : "s"}`;
  }
  trackSearch(search.value);
  search.addEventListener("input", show);   // results update while typing
  search.form.addEventListener("submit", e => { e.preventDefault(); trackSearch(search.value); show(); });
  document.querySelectorAll(".filters input").forEach(i => i.addEventListener("change", show));
  show();
}

function setupCourse() {
  const area = document.getElementById("course");
  if (!area) return;
  const id = new URLSearchParams(location.search).get("id");
  if (!Object.prototype.hasOwnProperty.call(COURSES, id)) {
    area.innerHTML = '<div class="wrap"><div class="card"><h1>Course not found</h1><a class="btn" href="courses.html">Browse all courses</a></div></div>';
    return;
  }
  const c = COURSES[id];
  document.title = c.name + " | BytesAI";
  area.innerHTML = `<div class="hero"><div class="wrap">
      <p><a href="courses.html">Courses</a> › ${c.category}</p><div class="course-art">${ART[id] || ""}</div><h1>${c.name}</h1><p>${c.goal}</p>
      <p><em class="lv ${c.level.toLowerCase()}">${c.level}</em> Grades 9–12 · Self-paced</p>
      <button type="button" class="btn gold" id="enroll"></button></div></div>
    <div class="wrap course-layout"><div>
      <section class="card"><h2>What you'll learn</h2><ul class="learn">${c.lessons.map(l => `<li>${l.t}</li>`).join("")}</ul></section>
      <section id="syllabus"><h2>Syllabus</h2>${c.lessons.map((l, n) => `<details class="card"${n ? "" : " open"}><summary><strong>Unit ${n + 1}: ${l.t}</strong></summary><p>${l.x}</p>${l.ex ? `<p class="tip"><strong>Example:</strong> ${l.ex}</p><p><strong>Think about it:</strong> where have you seen something like this?</p>` : ""}
        <label><input type="checkbox" data-unit="${id}-${n}"${state.units[id + "-" + n] ? " checked" : ""}> I finished this unit</label></details>`).join("")}</section>
      <section class="card"><h2>Hands-on</h2><p class="tip"><strong>Activity:</strong> ${c.activity}</p><p class="warn"><strong>Final project:</strong> ${c.project}</p></section>
      <section class="card" id="check"><span class="tag" data-course-tag="${id}">+60 XP</span><h2>Course check</h2><p>Answer all three correctly to earn the badge.</p><form></form></section></div>
    <aside><div class="card"><h2>Your progress</h2><div id="course-progress"></div></div>
      <div class="card"><h3>Read first</h3>${c.core.map(([h, t]) => `<p><a href="${h}">${t}</a></p>`).join("")}</div>
      ${c.sources.length ? `<div class="card"><h3>Sources</h3><p>${c.sources.map(n => `<a href="references.html#r${n}">[${n}]</a>`).join(" ")}</p></div>` : ""}
      <div class="card"><h3>Related courses</h3>${CATALOG.filter(o => o.category === c.category && o.id !== id).slice(0, 3).map(o => `<p><a href="${courseURL(o.id)}">${o.name}</a> <small>(${o.level})</small></p>`).join("")}</div></aside></div>`;

  const enroll = document.getElementById("enroll");
  const progress = () => {
    const p = coursePercent(id);
    document.getElementById("course-progress").innerHTML = `<div class="bar" role="progressbar" aria-label="Course progress" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><span style="width:${p}%"></span></div><small>${p}% complete</small>`;
    enroll.textContent = state.enrolled[id] ? "✔ Saved to My Learning" : "Enroll (free)";
  };
  enroll.addEventListener("click", () => { if (!state.enrolled[id]) track("enroll"); state.enrolled[id] = true; save(); progress(); document.getElementById("syllabus").scrollIntoView(); });
  area.querySelectorAll("[data-unit]").forEach(box => box.addEventListener("change", () => {
    if (box.checked) { track("unit-done"); state.units[box.dataset.unit] = true; state.enrolled[id] = true; }
    else delete state.units[box.dataset.unit];
    save(); progress();
  }));

  const form = area.querySelector("form");
  c.quiz.forEach((item, n) => form.appendChild(question(item, id + "-q" + n, n + 1)));
  form.insertAdjacentHTML("beforeend", '<button class="btn" type="submit">Submit check</button><div class="feedback result" aria-live="polite"></div>');
  form.addEventListener("submit", e => {
    e.preventDefault();
    const out = form.querySelector(".result");
    let right = 0;
    [...form.querySelectorAll("fieldset")].forEach((fs, n) => {
      const pick = fs.querySelector("input:checked"), ok = !!pick && Number(pick.value) === c.quiz[n].a;
      if (ok) right++;
      mark(fs, ok, ok ? "Correct. " + c.quiz[n].why : "Try this one again.");
    });
    track("quiz-attempt"); track("quizPoints", right); track("quizPossible", 3);
    out.className = "feedback result " + (right === 3 ? "ok" : "no");
    out.textContent = right === 3 ? "Course check passed!" : `${right}/3 correct. Get all three to pass.`;
    if (right === 3) { update(() => { state.courses[id] = true; state.enrolled[id] = true; }); progress(); }
  });
  progress();
}

function myLearning() {
  const el = document.getElementById("my-courses");
  if (!el) return;
  const mine = CATALOG.filter(c => coursePercent(c.id) > 0 || state.enrolled[c.id]);
  el.innerHTML = mine.map(courseCard).join("") || '<p>Nothing yet. <a href="courses.html">Browse courses</a> and enroll in one.</p>';
}

document.addEventListener("DOMContentLoaded", () => {
  fillRows(); setupCatalog(); setupCourse(); myLearning(); render();
  document.getElementById("reset")?.addEventListener("click", () => setTimeout(myLearning));
});
window.addEventListener("pageshow", e => { if (e.persisted) { fillRows(); myLearning(); } });
