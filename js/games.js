/* Three mini-games: a real nearest-neighbor classifier, a prompt checker and ethics scenarios. */

/* ---------- Game 1: Teach the Machine (k-nearest-neighbor, k = 3) ---------- */
function teachGame() {
  const cv = document.getElementById("knn");
  if (!cv) return;
  const g = cv.getContext("2d"), W = cv.width, H = cv.height;
  const out = document.getElementById("knn-out");
  let points = [], label = "lemon", shade = false;
  /* Fixed test fruit the model never trains on. x = sweetness, y = size (0 to 1) */
  const TEST = [["lemon",.15,.30],["lemon",.25,.45],["lemon",.20,.20],["lemon",.35,.30],["lemon",.30,.55],
                ["orange",.70,.65],["orange",.80,.50],["orange",.65,.80],["orange",.85,.75],["orange",.60,.55]];
  function predict(x, y) {
    const near = points.map(p => ({ l: p.l, d: (p.x - x) ** 2 + (p.y - y) ** 2 })).sort((a, b) => a.d - b.d).slice(0, 3);
    return near.filter(n => n.l === "lemon").length * 2 > near.length ? "lemon" : "orange";
  }
  function draw() {
    g.clearRect(0, 0, W, H);
    if (shade) for (let i = 0; i < W; i += 10) for (let j = 0; j < H; j += 10) {
      g.fillStyle = predict((i + 5) / W, 1 - (j + 5) / H) === "lemon" ? "#fef3a8" : "#ffd3ad";
      g.fillRect(i, j, 10, 10);
    }
    g.fillStyle = "#555d75"; g.font = "16px system-ui";
    g.fillText("sweeter →", W - 90, H - 10); g.fillText("↑ bigger", 8, 20);
    points.forEach(p => {
      g.beginPath(); g.arc(p.x * W, (1 - p.y) * H, 10, 0, Math.PI * 2);
      g.fillStyle = p.l === "lemon" ? "#eab308" : "#ea580c"; g.fill();
      g.fillStyle = "#1c2033"; g.fillText(p.l === "lemon" ? "L" : "O", p.x * W - 5, (1 - p.y) * H + 5);
    });
  }
  function count() {
    const l = points.filter(p => p.l === "lemon").length;
    out.className = "feedback ok";
    out.textContent = `Training examples: ${l} lemons, ${points.length - l} oranges.`;
  }
  function add(x, y, l = label) { points.push({ x, y, l }); shade = false; draw(); count(); }
  cv.addEventListener("click", e => {
    const r = cv.getBoundingClientRect();
    add((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height);
  });
  document.querySelectorAll("[name=fruit]").forEach(i => i.addEventListener("change", () => label = i.value));
  /* Keyboard-friendly way to add a realistic example of the chosen fruit */
  document.getElementById("knn-add").addEventListener("click", () => {
    const c = label === "lemon" ? [.25, .35] : [.75, .65];
    add(c[0] + (Math.random() - .5) * .25, c[1] + (Math.random() - .5) * .25);
  });
  document.getElementById("knn-bias").addEventListener("click", () => {
    points = [];
    [[.2,.3],[.3,.5],[.25,.2],[.4,.35],[.15,.45],[.35,.6]].forEach(p => points.push({ x: p[0], y: p[1], l: "lemon" }));
    points.push({ x: .9, y: .9, l: "orange" });
    shade = false; draw(); count();
  });
  document.getElementById("knn-clear").addEventListener("click", () => { points = []; shade = false; draw(); count(); });
  document.getElementById("knn-test").addEventListener("click", () => {
    const l = points.filter(p => p.l === "lemon").length;
    shade = points.length > 0; draw();
    const right = TEST.filter(t => points.length && predict(t[1], t[2]) === t[0]).length;
    if (l < 3 || points.length - l < 3) {
      out.className = "feedback no";
      out.textContent = `Test accuracy ${right * 10}%. Add at least 3 of each fruit: unbalanced data makes unfair predictions.`;
    } else if (right >= 8) {
      out.className = "feedback ok";
      out.textContent = `Test accuracy ${right * 10}%. Your model learned the pattern!`;
      completeGame("m1");
    } else {
      out.className = "feedback no";
      out.textContent = `Test accuracy ${right * 10}%. Hint: real lemons here are small and sour; oranges are bigger and sweet.`;
    }
  });
  draw(); count();
}

/* ---------- Game 2: Prompt Builder (keyword checker, not an AI) ---------- */
function promptGame() {
  const box = document.getElementById("prompt");
  if (!box) return;
  const rules = {
    role: /\b(act as|you are|be my|as (a|an|my))\b/i,
    context: /\b(i am|i'm|i’m|my |grade|class|for a|studying|10th|sophomore)/i,
    task: /\b(explain|quiz|summari[sz]e|compare|list|help|check|review|brainstorm|ask|give)/i,
    format: /\b(bullet|table|steps?|words|sentences|paragraphs?|list of|questions|one at a time)\b/i,
    learn: /\b(don'?t (give|solve|write)|don’t (give|solve|write)|do not (give|solve|write)|quiz me|ask me|check my|hints?|my own)\b/i
  };
  const out = document.getElementById("prompt-out");
  function score() {
    let n = 0;
    Object.entries(rules).forEach(([k, re]) => {
      const on = re.test(box.value);
      document.querySelector(`[data-rule="${k}"]`).classList.toggle("on", on);
      if (on) n++;
    });
    return n;
  }
  box.addEventListener("input", score);
  document.getElementById("prompt-submit").addEventListener("click", () => {
    const n = score(), words = box.value.trim().split(/\s+/).filter(Boolean).length;
    if (n >= 4 && words >= 20) {
      out.className = "feedback ok"; out.textContent = `Strong prompt: ${n}/5 parts. Nice work!`; completeGame("m2");
    } else {
      out.className = "feedback no";
      out.textContent = `${n}/5 parts and ${words} words. You need at least 4 parts and 20 words.`;
    }
  });
}

/* ---------- Game 3: Choose Wisely ---------- */
function scenarioGame() {
  const area = document.getElementById("scenarios");
  if (!area) return;
  const solved = new Set();
  SCENARIOS.forEach((sc, n) => {
    const fs = question({ q: sc.s, c: sc.c }, "sc" + n, n + 1);
    fs.addEventListener("change", e => {
      if (Number(e.target.value) === sc.a) { solved.add(n); mark(fs, true, "Good call. " + sc.why); }
      else { solved.delete(n); mark(fs, false, "Think about who could be harmed, then try again."); }
      if (solved.size === SCENARIOS.length) completeGame("m3");
    });
    area.appendChild(fs);
  });
}

document.addEventListener("DOMContentLoaded", () => { teachGame(); promptGame(); scenarioGame(); });
