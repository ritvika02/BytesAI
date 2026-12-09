/* Metrics. Everything is counted in this browser. If GOATCOUNTER_CODE is set, page
   views and event NAMES (never typed text) are also sent to GoatCounter. */
const MKEY = "aiquest-metrics-v1";
const blankMetrics = () => ({ since: new Date().toISOString().slice(0, 10), counts: {}, pages: {}, searches: {}, days: {} });
function readMetrics() {
  try { return Object.assign(blankMetrics(), JSON.parse(localStorage.getItem(MKEY))); }
  catch (e) { return blankMetrics(); }
}
function changeMetrics(change) {
  const m = readMetrics(); change(m);
  try { localStorage.setItem(MKEY, JSON.stringify(m)); } catch (e) { /* storage blocked */ }
}
const bump = (group, key, by = 1) => group[key] = (Object.prototype.hasOwnProperty.call(group, key) ? group[key] : 0) + by;

function track(name, by = 1) {
  changeMetrics(m => bump(m.counts, name, by));
  if (name !== "seconds" && name !== "quizPoints" && name !== "quizPossible")
    window.goatcounter?.count?.({ path: "event-" + name, title: name, event: true });
}
function trackSearch(term) {
  const t = term.trim().toLowerCase().slice(0, 40);
  if (!t) return;
  changeMetrics(m => bump(m.searches, t));   // search words stay on this device
  track("search");
}

/* Two thumb buttons; one vote each time they are shown */
function thumbs(question, name) {
  const box = document.createElement("div");
  box.className = "thumbs";
  box.append(question + " ");
  [["up", "👍", "Yes, helpful"], ["down", "👎", "No, not helpful"]].forEach(([way, icon, label]) => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = icon; b.setAttribute("aria-label", label); b.dataset.vote = way;
    b.addEventListener("click", () => {
      track(`${name}-${way}`);
      box.textContent = "Thanks for the feedback!";
      box.setAttribute("role", "status");
    });
    box.appendChild(b);
  });
  return box;
}

(function () {
  const page = (location.pathname.split("/").pop() || "index.html").replace(".html", "") || "index";
  changeMetrics(m => { bump(m.pages, page); bump(m.days, new Date().toISOString().slice(0, 10)); });
  try { if (!sessionStorage.getItem("aiquest-visit")) { sessionStorage.setItem("aiquest-visit", "1"); track("visit"); } } catch (e) { /* ignore */ }
  setInterval(() => { if (!document.hidden) changeMetrics(m => bump(m.counts, "seconds", 5)); }, 5000);

  if (typeof GOATCOUNTER_CODE === "string" && /^[a-z0-9-]+$/i.test(GOATCOUNTER_CODE)) {
    const s = document.createElement("script");
    s.async = true; s.src = "https://gc.zgo.at/count.js";
    s.dataset.goatcounter = `https://${GOATCOUNTER_CODE}.goatcounter.com/count`;
    document.head.appendChild(s);
  }

  document.addEventListener("click", e => {
    if (e.target.closest(".keywords a")) track("keyword-click");
    if (e.target.closest(".msg a")) track("chat-link-click");
  });

  document.addEventListener("DOMContentLoaded", () => {
    const slot = document.getElementById("page-feedback");
    if (slot) slot.appendChild(thumbs("Was this page helpful?", "page"));
    drawMetrics();
  });
})();

/* ---------- the metrics page ---------- */
const clean = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const share = (a, b) => b ? Math.round(100 * a / b) + "%" : "–";

function summary() {
  const m = readMetrics(), c = k => m.counts[k] || 0;
  const views = Object.values(m.pages).reduce((a, b) => a + b, 0);
  return {
    m,
    groups: {
      "Website hits": [["Page views", views], ["Visits", c("visit")], ["Days active", Object.keys(m.days).length], ["Minutes on site", Math.round(c("seconds") / 60)], ["Pages per visit", c("visit") ? (views / c("visit")).toFixed(1) : "–"]],
      "Search and chatbot": [["Searches", c("search")], ["Keyword clicks", c("keyword-click")], ["Chat questions", c("chat-question")], ["Questions understood", share(c("chat-question") - c("chat-unmatched"), c("chat-question"))], ["Recommendation clicks", c("chat-link-click")]],
      "Feedback": [["Chatbot 👍", c("chat-up")], ["Chatbot 👎", c("chat-down")], ["Chatbot helpful rate", share(c("chat-up"), c("chat-up") + c("chat-down"))], ["Page 👍", c("page-up")], ["Page 👎", c("page-down")], ["Page helpful rate", share(c("page-up"), c("page-up") + c("page-down"))]],
      "Learning": [["Enrollments", c("enroll")], ["Units finished", c("unit-done")], ["Lesson check accuracy", share(c("check-right"), c("check-right") + c("check-wrong"))], ["Quiz attempts", c("quiz-attempt")], ["Average quiz score", share(c("quizPoints"), c("quizPossible"))], ["Courses passed", Object.keys(state.courses).length], ["Games beaten", Object.keys(state.games).length]]
    }
  };
}

/* One-series horizontal bar chart with values, hover text and a table view */
function barChart(title, data, unit) {
  const rows = Object.entries(data).sort((a, b) => b[1] - a[1]).slice(0, 8);
  if (!rows.length) return `<div class="card"><h2>${title}</h2><p>No data yet.</p></div>`;
  const max = rows[0][1];
  return `<div class="card"><h2>${title}</h2><ul class="bars">${rows.map(([k, v]) =>
    `<li title="${clean(k)}: ${v} ${unit}"><span class="bar-name">${clean(k)}</span><span class="bar-track"><span class="bar-fill" style="width:${100 * v / max * .85}%"></span><b>${v}</b></span></li>`).join("")}</ul>
    <details><summary>View as table</summary><table><tr><th>Name</th><th>${unit}</th></tr>${rows.map(([k, v]) => `<tr><td>${clean(k)}</td><td>${v}</td></tr>`).join("")}</table></details></div>`;
}

function drawMetrics() {
  const area = document.getElementById("metrics");
  if (!area) return;
  const { m, groups } = summary();
  area.innerHTML = `<p>Counting since ${clean(m.since)}.</p>` +
    Object.entries(groups).map(([name, list]) => `<h2>${name}</h2><div class="stats">${list.map(([k, v]) => `<div class="stat">${k}<b>${v}</b></div>`).join("")}</div>`).join("") +
    barChart("Most viewed pages", m.pages, "views") + barChart("Top searches", m.searches, "searches");
  const remote = document.getElementById("remote");
  if (GOATCOUNTER_CODE) remote.innerHTML = `Site-wide counting is on. <a href="https://${clean(GOATCOUNTER_CODE)}.goatcounter.com">Open the visitor dashboard</a>.`;
  document.getElementById("export").onclick = () => {
    const safe = v => `"${String(v).replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`;
    const { m, groups } = summary();
    const lines = [["section", "metric", "value"]];
    Object.entries(groups).forEach(([g, list]) => list.forEach(([k, v]) => lines.push([g, k, v])));
    Object.entries(m.pages).forEach(([k, v]) => lines.push(["page views", k, v]));
    Object.entries(m.searches).forEach(([k, v]) => lines.push(["searches", k, v]));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.map(r => r.map(safe).join(",")).join("\n")], { type: "text/csv" }));
    a.download = "site-metrics.csv"; a.click();
  };
  document.getElementById("clear-metrics").onclick = () => {
    if (!confirm("Erase the metrics stored on this device?")) return;
    try { localStorage.removeItem(MKEY); } catch (e) { /* ignore */ }
    drawMetrics();
  };
}
