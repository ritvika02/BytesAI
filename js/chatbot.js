/* Course Advisor chatbot: reads a plain-language request, works out the topic, level
   and grade, then recommends courses from the catalog with links.
   It is rule-based (word matching), NOT generative AI. Nothing is sent or stored. */
(function () {
  /* Everyday words students might type, mapped to course ids (best match first) */
  const INTERESTS = [
    [/\bagents?\b|assistant that (does|can)|automat|do (tasks|things) for/, ["t-agents", "a-llm"]],
    [/\bnlp\b|natural language|(human )?languages?\b(?! models?)|translat|sentiment|\btokens?\b|voice assistant|autocorrect|speech|sarcas|slang/, ["t-nlp", "t-gen"]],
    [/neural|deep learning|\bbrain|neurons?\b|layers/, ["t-nn", "t-ml"]],
    [/machine\s*\w*rning|\bml\b|computers? learn|train(ing)? (a )?(model|computer)|predict|data scien/, ["t-ml", "t-nn", "a-eval"]],
    [/evaluat|accura|precision|recall|measure|test (a |my )?model/, ["a-eval"]],
    [/\bbuild|\bcod(e|ing)\b|program|develop|make (an? )?(app|bot|chatbot)|engineer(?!ing prompts)/, ["a-llm", "t-agents", "t-ml"]],
    [/prompt|chat ?gpt|better answers|ask (the )?ai/, ["m2", "t-gen", "g10"]],
    [/generative|gen ?ai|\bllms?\b|language model|chat ?bots?\b|image|\bart\b|creat/, ["t-gen", "m1", "a-llm"]],
    [/\btools?\b|\bapps?\b|which ai/, ["t-tools", "m2"]],
    [/safe|scam|hack|privacy|private|protect|deep ?fake|fake|danger|worried|secur/, ["s-safety", "m3", "s-responsible"]],
    [/ethic|fair|bias|right (and|or) wrong|moral|discriminat|consent|society|law/, ["s-ethics", "m3", "s-responsible"]],
    [/responsib|trust|oversight|govern|risk/, ["s-responsible", "s-ethics"]],
    [/cheat|plagiar|honest|\bcit(e|ing|ation)|integrity|allowed/, ["m3", "s-ethics"]],
    [/homework|study|school ?work|\btests?\b|exam|grades\b|essay|notes|math|science|history|english/, ["g10", "m2", "t-tools"]],
    [/research|fact.?check|sources?\b|true or|investigat/, ["g11", "t-gen"]],
    [/college|career|job|scholarship|future|leader/, ["g12", "s-responsible"]],
    [/basics?\b|what is ai|\bintro|foundation|fundamental|understand ai|about ai|learn ai/, ["m1", "g9", "t-ml"]]
  ];
  const LEVEL_WORDS = [
    ["Advanced", /advanc|expert|hard(er)?\b|challeng|difficult|already (know|code)|experienced|deep dive/],
    ["Intermediate", /intermediate|medium|some (experience|knowledge)|know (the )?basics|next level|a (bit|little) (of experience|about)/],
    ["Beginner", /beginner|begineer|new to|\b(i'?m|i am) new\b|never|just start|starting|easy|simple|no (idea|experience|coding)|don'?t know|confus|first time/]
  ];
  const GRADE_WORDS = { freshman: 9, sophomore: 10, junior: 11, senior: 12 };
  let last = { ids: [] };   // lets a follow-up such as "something harder" work

  const rank = c => LEVEL_NAMES.indexOf(c.level);
  const byId = id => CATALOG.find(c => c.id === id);

  function understand(q) {
    const ids = [];
    INTERESTS.forEach(([re, list]) => { if (re.test(q)) ids.push(list); });
    const level = (LEVEL_WORDS.find(([, re]) => re.test(q)) || [])[0];
    const g = q.match(/\b(?:grade\s*(9|10|11|12)|(9|10|11|12)(?:th)?[\s-]*grade)/);
    const grade = g ? Number(g[1] || g[2]) : GRADE_WORDS[(q.match(/\b(freshman|sophomore|junior|senior)\b/) || [])[1]];
    return { ids, level, grade };
  }

  /* Score courses: first matches count most; a requested level counts strongly */
  function recommend({ ids, level, grade }) {
    const score = {};
    ids.forEach(list => list.forEach((id, i) => score[id] = (score[id] || 0) + 6 - i * 2));
    if (grade) score["g" + grade] = (score["g" + grade] || 0) + (ids.length ? 3 : 20);
    let pool = Object.keys(score).map(byId);
    if (!pool.length && level) pool = CATALOG.filter(c => c.level === level && c.category !== "Grade Pathways");
    if (level) {
      const atLevel = pool.filter(c => c.level === level);
      /* Nothing on this topic at that level: offer other courses at the level, closest subject first */
      const subjects = pool.map(c => c.category);
      pool = atLevel.length ? atLevel : CATALOG.filter(c => c.level === level && c.category !== "Grade Pathways")
        .sort((a, b) => subjects.includes(b.category) - subjects.includes(a.category));
    }
    const target = level ? LEVEL_NAMES.indexOf(level) : 0;
    return pool.sort((a, b) => (score[b.id] || 0) - (score[a.id] || 0) || Math.abs(rank(a) - target) - Math.abs(rank(b) - target)).slice(0, 3);
  }

  function nextStep() {
    const started = CATALOG.find(c => { const p = coursePercent(c.id); return p > 0 && p < 100; });
    const next = started || CATALOG.find(c => coursePercent(c.id) < 100);
    return next ? { t: started ? "Pick up where you left off:" : "I suggest this one next:", courses: [next] }
                : { t: "You finished every course. Amazing! Your dashboard has your badges.", links: [["dashboard.html", "My Learning"]] };
  }

  function reply(text) {
    const q = text.toLowerCase();
    if (/^(hi|hello|hey)\b[\s!.]*$/.test(q)) return { t: "Hi! Tell me what you want to learn in your own words, for example: “I'm new and want to stay safe online.”" };
    if (/^(thanks|thank you|thx)/.test(q)) return { t: "You're welcome. Happy learning!" };
    if (/(what.*next|next (course|lesson)|continue|where (was|did) i)/.test(q)) return nextStep();
    if (/(badge|\bxp\b|points|certificate|my progress)/.test(q)) return { t: "Your XP, badges, courses and certificate are on My Learning.", links: [["dashboard.html", "My Learning"]] };
    if (/(all|list|show|what).*(courses|classes)( (are there|do you (have|offer)))?\??$/.test(q)) return { t: `There are ${CATALOG.length} courses in three levels.`, links: LEVEL_NAMES.map(l => [`courses.html?level=${l}`, `${l} courses`]).concat([["courses.html", "All courses"]]) };

    const want = understand(q);
    const followUp = !want.ids.length && !want.grade;
    if (followUp && /(harder|more challenging|more advanced)/.test(q)) { want.level = "Advanced"; want.ids = last.ids; }
    else if (followUp && /easier|simpler/.test(q)) { want.level = "Beginner"; want.ids = last.ids; }
    else if (followUp && want.level) want.ids = last.ids;
    if (!want.ids.length && !want.level && !want.grade)
      return { t: "I'm not sure yet. What interests you: machine learning, AI agents, tools, safety or ethics? And are you a beginner, intermediate or advanced?", links: [["courses.html", "Browse all courses"]] };

    const picks = recommend(want);
    last = want;
    let intro = "Here is what I recommend";
    if (want.level) intro += ` at the ${want.level} level`;
    const wanted = want.ids.flat();
    if (want.level && wanted.length && !picks.some(c => wanted.includes(c.id))) intro += " (none match that topic exactly)";
    return { t: intro + ":", courses: picks, ask: want.level ? "" : "Tell me “easier” or “harder” to change the level." };
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.body.insertAdjacentHTML("beforeend", `
      <button class="btn gold chat-open" aria-expanded="false" aria-controls="chat">💬 Course Advisor</button>
      <section class="chat" id="chat" aria-label="Course Advisor chatbot" hidden>
        <header><div><strong>Course Advisor</strong><small>Rule-based helper, not generative AI</small></div><button type="button" aria-label="Close chat">×</button></header>
        <div class="log" role="log" aria-live="polite"></div>
        <div class="chips"></div>
        <form><label class="sr" for="chat-in">What do you want to learn?</label><input id="chat-in" type="text" maxlength="200" placeholder="What do you want to learn?" autocomplete="off"><button class="btn" type="submit">Send</button></form>
      </section>`);
    const open = document.querySelector(".chat-open"), panel = document.getElementById("chat");
    const log = panel.querySelector(".log"), input = panel.querySelector("input");
    function link(href, label, note) {
      const a = document.createElement("a"); a.href = href; a.textContent = "→ " + label;
      if (note) { const s = document.createElement("small"); s.textContent = note; a.appendChild(s); }
      return a;
    }
    function say(r, who) {
      const d = document.createElement("div");
      d.className = "msg " + who; d.textContent = r.t;   // textContent keeps typed HTML harmless
      (r.courses || []).forEach(c => d.appendChild(link(courseURL(c.id), `${c.icon} ${c.name}`, `${c.level} · ${c.goal}`)));
      (r.links || []).forEach(([href, label]) => d.appendChild(link(href, label)));
      if (r.ask) { const p = document.createElement("p"); p.textContent = r.ask; d.appendChild(p); }
      if (who === "bot" && r.rate) d.appendChild(thumbs("Helpful?", "chat"));
      log.appendChild(d);
      log.scrollTop = who === "bot" ? d.offsetTop - log.offsetTop - 50 : log.scrollHeight;
    }
    function ask(text) {
      if (!text.trim()) return;
      say({ t: text }, "me");
      const answer = reply(text);
      track("chat-question");
      if (answer.t.startsWith("I'm not sure")) track("chat-unmatched");
      say({ ...answer, rate: true }, "bot");
    }
    function toggle(show) {
      panel.hidden = !show; open.setAttribute("aria-expanded", show);
      if (show) { if (!log.children.length) say({ t: "Hi! Tell me what you want to learn and your experience, and I'll recommend courses." }, "bot"); input.focus(); }
      else open.focus();
    }
    open.addEventListener("click", () => toggle(panel.hidden));
    document.querySelectorAll("[data-open-chat]").forEach(b => b.addEventListener("click", () => toggle(true)));
    panel.querySelector("header button").addEventListener("click", () => toggle(false));
    panel.addEventListener("keydown", e => { if (e.key === "Escape") toggle(false); });
    panel.querySelector("form").addEventListener("submit", e => { e.preventDefault(); ask(input.value); input.value = ""; });
    ["I'm new to AI", "How do I stay safe?", "Challenge me", "What next?"].forEach(t => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = t;
      b.addEventListener("click", () => ask(t));
      panel.querySelector(".chips").appendChild(b);
    });
  });
})();
