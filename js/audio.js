/* "Listen" buttons for lessons, using the browser's built-in speech (Web Speech API).
   No audio files are stored or downloaded by this site. */
(() => {
  if (!("speechSynthesis" in window) || !window.SpeechSynthesisUtterance) return;
  const synth = window.speechSynthesis, LABEL = "🔊 Listen to this lesson";
  let active = null, run = 0;

  /* Lesson text: everything between the heading and the quick check, without source numbers */
  function textOf(card) {
    const parts = [card.querySelector("h2").textContent];
    for (let el = card.querySelector("h2").nextElementSibling; el && el.tagName !== "H3"; el = el.nextElementSibling) {
      if (el.classList.contains("listen")) continue;
      const copy = el.cloneNode(true);
      copy.querySelectorAll("sup").forEach(s => s.remove());
      const blocks = copy.querySelectorAll("li, tr, figcaption");
      blocks.forEach(b => {
        const cells = b.querySelectorAll("th, td");
        const t = cells.length ? [...cells].map(c => c.textContent.trim()).join(", ") : b.textContent.trim();
        b.textContent = /[.!?]$/.test(t) ? t + " " : t + ". ";
      });
      parts.push(copy.textContent);
    }
    return parts.map(p => p.trim()).filter(Boolean)
      .map(p => /[.!?:]$/.test(p) ? p : p + ".").join(" ")
      .replace(/\s*→\s*/g, ", then ").replace(/\s+/g, " ");
  }

  /* Browsers do not say whether a voice is male or female, so match known women's voice names */
  const WOMEN = /\b(female|zira|aria|jenny|ava|emma|michelle|samantha|allison|susan|victoria|karen|moira|tessa|fiona|serena|hazel|libby|sonia|natasha)\b|^google us english$/i;
  function pickVoice() {
    const english = synth.getVoices().filter(v => /^en/i.test(v.lang))
      .sort((a, b) => /en[-_]US/i.test(b.lang) - /en[-_]US/i.test(a.lang));
    const women = english.filter(v => WOMEN.test(v.name));
    return women.find(v => v.localService) || women[0] || english.find(v => v.localService);
  }

  function reset() {
    if (active) { active.textContent = LABEL; active.setAttribute("aria-pressed", "false"); }
    active = null;
  }
  function stop() { run++; synth.cancel(); reset(); }

  /* Speak one sentence at a time: some browsers cut off long passages */
  function play(button, card) {
    stop();
    const mine = ++run, queue = textOf(card).split(/(?<=[.!?])\s+(?=[A-Z])/);
    const voice = pickVoice();
    active = button;
    button.textContent = "⏹ Stop audio";
    button.setAttribute("aria-pressed", "true");
    const next = () => {
      if (mine !== run) return;
      const sentence = queue.shift();
      if (!sentence) return reset();
      const u = new SpeechSynthesisUtterance(sentence.trim());
      u.lang = "en-US";
      if (voice) u.voice = voice;
      u.rate = 1.25;
      u.onend = next;
      u.onerror = () => { if (mine === run) reset(); };
      synth.speak(u);
    };
    next();
  }

  document.querySelectorAll("article.card").forEach(card => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn listen";
    button.textContent = LABEL;
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => active === button ? stop() : play(button, card));
    card.querySelector("h2").after(button);
  });
  synth.getVoices();
  window.addEventListener("pagehide", stop);
})();
