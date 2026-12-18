// ===== LEVELS: each level has a mode (html or css), tasks, and a check for every task =====
const levels = [
  { name: "HTML", mode: "html", base: "", win: "You practised all the tags. Next up: CSS!", tasks: [
    { title: "Make a heading", text: "Write an <h1> tag with a title inside it, like Hello!",
      hint: "Like this: <h1>Hello!</h1>", test: s => /<h1[^>]*>\s*\S[^<]*<\/h1>/i.test(s) },
    { title: "Add a paragraph", text: "Write a <p> tag with any sentence inside it.",
      hint: "Like this: <p>I am learning HTML</p>", test: s => /<p[^>]*>\s*\S[^<]*<\/p>/i.test(s) },
    { title: "Open a form", text: "A <form> tag collects information from people. Write it with its closing tag.",
      hint: "<form> ... </form>", test: s => /<form[^>]*>[\s\S]*<\/form>/i.test(s) },
    { title: "Name your box", text: "Inside the form, add a <label> tag with the word Name.",
      hint: "<label>Name</label>", test: s => /<form[^>]*>[\s\S]*<label[^>]*>\s*\S[^<]*<\/label>[\s\S]*<\/form>/i.test(s) },
    { title: "Add an input box", text: "Add an <input> tag so people can type their name. It has no closing tag.",
      hint: '<input type="text">', test: s => /<form[^>]*>[\s\S]*<input[^>]*>[\s\S]*<\/form>/i.test(s) },
    { title: "Add a button", text: "Add a <button> tag with the word Send inside the form.",
      hint: "<button>Send</button>", test: s => /<form[^>]*>[\s\S]*<button[^>]*>\s*\S[^<]*<\/button>[\s\S]*<\/form>/i.test(s) },
    { title: "Break the line", text: "Add a <br> tag between the input and the button to move the button to a new line.",
      hint: "<br>", test: s => /<form[^>]*>[\s\S]*<br\s*\/?>[\s\S]*<\/form>/i.test(s) },
  ]},
  { name: "CSS", mode: "css", win: "Your page looks pretty now. Next up: JavaScript!",
    base: '<h1>Hello!</h1><p>I am learning CSS</p><div class="wrap"><div class="box">Center me!</div></div>',
    tasks: [
    { title: "Color the heading", text: "CSS makes the page pretty. Remember: curly brackets { } are a must for every rule, and everything goes inside them. Here h1 is the heading, color is what we change, and blue is the new color.",
      hint: "h1 { color: blue; }", test: s => /h1\s*\{[^}]*(?<![-\w])color\s*:\s*[^;}\s]/i.test(s) },
    { title: "Center the heading", text: "Add one more line inside the same brackets. text-align: center moves the heading to the middle.",
      hint: "h1 { color: blue; text-align: center; }", test: s => /h1\s*\{[^}]*text-align\s*:\s*center/i.test(s) },
    { title: "Make text bigger", text: "Now the paragraph. p is the paragraph, and font-size is how big the letters are.",
      hint: "p { font-size: 24px; }", test: s => /(^|[\s}])p\s*\{[^}]*font-size\s*:\s*\d/i.test(s) },
    { title: "Color the box", text: "The box has a name: .box (the dot is important!). Let's give it a background color.",
      hint: ".box { background: yellow; }", test: s => /\.box\s*\{[^}]*background(-color)?\s*:\s*[^;}\s]/i.test(s) },
    { title: "Add space inside", text: "padding adds space inside the box, around its text.",
      hint: ".box { padding: 20px; }", test: s => /\.box\s*\{[^}]*padding\s*:\s*\d/i.test(s) },
  ]},
  { name: "JavaScript", mode: "js", win: "You wrote real JavaScript! Now get ready for the quiz!",
    base: '<style>button{font-size:18px;padding:8px 16px;margin:4px;cursor:pointer}</style><h1 id="title">Hello!</h1><p>Click a button to test your code.</p><button onclick="hello()">Say hello</button>',
    tasks: [
    { title: "Make a variable", text: "A variable is a box that remembers something. Write let, then any name, then = and a word in quotes. End the line with a semicolon ;",
      hint: 'let myName = "Ali";', test: s => /let\s+\w+\s*=\s*("[^"]*"|'[^']*'|\d+)\s*;/.test(s) },
    { title: "Show a popup", text: "alert shows a popup message. The Say hello button calls a function named hello. Write that function, and put an alert with the word Hello! inside the curly brackets { }.",
      hint: 'function hello() { alert("Hello!"); }',
      test: s => /function\s+hello\s*\(\s*\)\s*\{[^}]*alert\(\s*["'][^"']*["']\s*\)\s*;?[^}]*\}/.test(s),
      tryIt: "Correct! Now click the Say hello button on the right. A popup message should appear. Then press Next." },
  ]},
];

const $ = id => document.getElementById(id);
let level = 0, step = 0, score = 0, tries = 0, lives = 3, soundOn = true, pending = false, ctx;
const L = () => levels[level];
const done = levels.map(() => 0), codes = levels.map(() => "");
const miss = levels.map(() => 0), stars = levels.map(() => 0); // mistakes in this run and best stars for each path // quests finished and saved code for each path

// ---------- sounds (made in the browser, no files needed) ----------
function note(freq, start, dur, type = "triangle", vol = 0.25) {
  if (!soundOn) return;
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + start;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(ctx.destination);
  o.start(t); o.stop(t + dur);
}
const happy = () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.12, 0.25));
const sad = () => [392, 330, 262].forEach((f, i) => note(f, i * 0.2, 0.35, "sawtooth", 0.25));
const fanfare = () => [523, 659, 784, 659, 784, 1047, 1319].forEach((f, i) => note(f, i * 0.14, 0.3));

// ---------- adventure music (made in the browser) and click sounds ----------
const TUNE = [293.66, 349.23, 440, 392, 349.23, 293.66, 329.63, 0, 293.66, 392, 440, 523.25, 440, 392, 349.23, 0]; // D minor
const BASS = [146.83, 146.83, 116.54, 116.54, 130.81, 130.81, 110, 110];
const CHORDS = [[293.66, 349.23, 440], [233.08, 293.66, 349.23], [261.63, 329.63, 392], [220, 277.18, 329.63]];
let musicTimer = null, beat = 0, heard = false, onPlay = false; // heard = kid has tapped once (browsers need this)

function musicStep() {
  const i = beat % 16;
  if (TUNE[i]) { note(TUNE[i], 0, 0.5, "triangle", 0.16); note(TUNE[i] * 2, 0, 0.3, "sine", 0.05); }
  if (i % 2 === 0) note(BASS[(i / 2) % 8] * 2, 0, 0.8, "sine", 0.2);
  if (i % 8 === 0) CHORDS[(beat / 8) % 4].forEach(f => note(f, 0, 2.4, "sine", 0.07));
  beat++;
}
function syncMusic() {            // music plays on Home and Map, never while playing a level
  const want = soundOn && heard && !onPlay;
  $("tapHint").hidden = heard || !soundOn || onPlay;
  if (want && !musicTimer) musicTimer = setInterval(musicStep, 300);
  if (!want && musicTimer) { clearInterval(musicTimer); musicTimer = null; }
}
function wakeAudio() {
  try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === "suspended") ctx.resume(); } catch (e) {}
  if (!heard) { heard = true; syncMusic(); }
}
["pointerdown", "keydown", "touchstart", "click"].forEach(t => document.addEventListener(t, wakeAudio, { passive: true }));
const clickSound = () => note(700, 0, 0.07, "square", 0.12);
const questSound = () => [392, 523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.07, 0.25, "triangle", 0.3));

document.addEventListener("click", e => {
  const b = e.target.closest && e.target.closest("button");
  if (!b || b.disabled || b.id === "check") return;
  if (b.id === "startQuest" || b.id === "heroGo" || b.closest(".path:not(.locked)")) questSound(); else clickSound();
});

// ---------- game ----------
// Some browsers block the real alert inside the preview, so the preview gets its own popup
function iframeAlert() {
  window.alert = function (m) {
    var d = document.createElement('div'), b = document.createElement('div'),
        p = document.createElement('p'), k = document.createElement('button');
    d.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;background:rgba(35,48,74,.6);display:flex;align-items:center;justify-content:center;z-index:9';
    b.style.cssText = 'background:#fff;border:3px solid #23304a;border-radius:16px;padding:18px 24px;text-align:center;font:700 18px sans-serif';
    p.style.cssText = 'margin:0 0 12px'; p.textContent = m;
    k.textContent = 'OK'; k.style.cssText = 'font-size:16px;padding:6px 18px;cursor:pointer';
    k.onclick = function () { d.remove(); };
    b.appendChild(p); b.appendChild(k); d.appendChild(b); document.body.appendChild(d);
  };
}
const ALERT_FIX = "<script>(" + iframeAlert.toString() + ")();<\/script>";

function preview(force) {
  const v = $("code").value;
  if (L().mode === "js" && force !== true) return; // JS runs only on refresh, so popups do not appear while typing
  const mode = L().mode, pre = "<style>body{font-family:sans-serif;padding:14px}</style>";
  $("out").srcdoc = mode === "css" ? pre + L().base + "<style>" + v + "</style>"
    : mode === "js" ? pre + L().base + ALERT_FIX + "<script>" + v + "\n<\/script>"
    : "<body style='font-family:sans-serif;padding:14px'>" + v + "</body>";
}

function show() {
  const t = L().tasks[step];
  $("count").textContent = `Task ${step + 1} of ${L().tasks.length}`;
  $("title").textContent = t.title;
  $("text").textContent = t.text;
  $("hint").hidden = true; $("hint").textContent = "Hint: " + t.hint;
  $("fill").style.width = (step / L().tasks.length * 100) + "%";
  tries = 0;
  renderStory(step); startTimer();
}

function setMsg(text, cls) { $("msg").textContent = text; $("msg").className = cls; }

function advance() {
  step++; done[level] = Math.max(done[level], step); save();
  if (step === L().tasks.length) { finishing = true; setTimeout(finishLevel, 1100); } else show();   // wait a moment so the puppy reaches the goal
}

function check() {
  if (finishing) return;
  if (pending) {                          // kid has tested the result and pressed Next
    pending = false; $("check").textContent = "Check my code"; setMsg("", "");
    advance(); return;
  }
  const t = L().tasks[step];
  if (t.test($("code").value)) {
    score += tries === 0 ? 10 : 5;
    stopTimer(); renderStory(step + 1); save();       // the puppy walks one step closer
    $("score").textContent = score;
    if (t.tryIt) {                        // give time to click the button and see it work
      pending = true; preview(true); happy();
      $("check").textContent = "Next";
      setMsg(t.tryIt, "ok");
    } else {
      setMsg("Correct! Well done.", "ok");
      if (step + 1 < L().tasks.length) happy();
      advance();
    }
  } else {
    tries++; miss[level]++; lives--; renderHearts(true);
    sad();
    setMsg("Not yet. Try again!", "bad");
    $("code").classList.remove("shake"); void $("code").offsetWidth; $("code").classList.add("shake");
    $("hint").hidden = false; // hint appears after a wrong check
    if (lives <= 0) outOfHearts();
  }
}

// ---------- the puppy story: a dog, a goal and a timer for every step ----------
const STORY = [
  { secs: 30, goal: "food", intro: "A tiny puppy is lost and very hungry. Help it reach its meal!",
    win: "Yum yum! The puppy ate its meal and is happy and full.", die: "The puppy was too hungry and could not reach its meal." },
  { secs: 20, goal: "water", intro: "Now the puppy is so thirsty! Help it reach the water bowl.",
    win: "Slurp slurp! The puppy drank the water and feels fresh.", die: "The puppy was too thirsty and could not reach the water." },
  { secs: 30, goal: "friend", intro: "The puppy feels lonely. Help it meet a friendly girl dog!",
    win: "The puppy met a new friend! They are happy together.", die: "The puppy was too tired and could not reach its new friend." },
];

function dogSvg(mood, fur, bow) {   // mood: sad, happy or dead
  fur = fur || "#d9a066";
  const dead = mood === "dead", sad = mood === "sad";
  const eyes = dead ? '<path d="M71 25l7 7M78 25l-7 7" stroke="#222" stroke-width="2.5" stroke-linecap="round"/>'
    : '<circle cx="75" cy="29" r="3.2" fill="#222"/><circle cx="76" cy="28" r="1" fill="#fff"/>';
  const mouth = mood === "happy" ? '<path d="M80 45q5 5 10 0" fill="none" stroke="#222" stroke-width="2"/><ellipse cx="85" cy="49" rx="3" ry="4" fill="#ff7b9c"/>'
    : '<path d="M80 47q5-4 10 0" fill="none" stroke="#222" stroke-width="2"/>';
  return '<svg viewBox="0 0 100 80" xmlns="http://www.w3.org/2000/svg"' + (dead ? ' style="filter:grayscale(1);opacity:.85"' : "") + '>' +
    '<path d="M14 44Q2 32 10 20" fill="none" stroke="' + fur + '" stroke-width="6" stroke-linecap="round"/>' +
    '<ellipse cx="42" cy="50" rx="30" ry="' + (sad ? 14 : 17) + '" fill="' + fur + '"/>' +
    (sad ? '<path d="M28 42v14M36 41v15M44 41v15" stroke="#8a5a2b" stroke-width="2" opacity=".55"/>' : "") +
    '<g fill="' + fur + '"><rect x="20" y="58" width="9" height="17" rx="4"/><rect x="33" y="58" width="9" height="17" rx="4"/><rect x="52" y="58" width="9" height="17" rx="4"/><rect x="64" y="58" width="9" height="17" rx="4"/></g>' +
    '<circle cx="72" cy="34" r="17" fill="' + fur + '"/>' +
    '<ellipse cx="62" cy="30" rx="6" ry="12" fill="#8a5a2b" transform="rotate(-15 62 30)"/>' +
    '<ellipse cx="84" cy="40" rx="10" ry="8" fill="#f3d2a8"/><circle cx="91" cy="37" r="3.2" fill="#222"/>' +
    eyes + (sad ? '<path d="M73 35q-3 6 0 7q3-1 0-7z" fill="#6ec1ff"/>' : "") + mouth +
    (dead ? '<ellipse cx="72" cy="12" rx="11" ry="3.5" fill="none" stroke="#ffc542" stroke-width="3"/>' : "") +
    (bow ? '<path d="M66 18l-8-5v10zM66 18l8-5v10z" fill="#ff6b9d"/><circle cx="66" cy="18" r="2.5" fill="#ff3d7f"/>' : "") + '</svg>';
}

function goalSvg(kind, got) {       // what the puppy is walking to
  if (kind === "friend") return '<div style="transform:scaleX(-1)">' + dogSvg("happy", "#f1d7ae", true) + '</div>';
  const bowl = c => '<path d="M6 34h68l-8 22H14z" fill="' + c + '"/><rect x="4" y="30" width="72" height="7" rx="3.5" fill="' + c + '"/>';
  if (kind === "water") return '<svg viewBox="0 0 80 60">' + bowl("#3b7fd1") + '<ellipse cx="40" cy="33" rx="32" ry="5" fill="' + (got ? "#cfe9f7" : "#6ec1ff") + '"/></svg>';
  return '<svg viewBox="0 0 80 60">' + bowl("#e0524d") + (got ? "" :
    '<g fill="#a0522d"><circle cx="26" cy="27" r="5"/><circle cx="40" cy="22" r="6"/><circle cx="54" cy="27" r="5"/><circle cx="33" cy="31" r="4"/><circle cx="47" cy="31" r="4"/></g>') + '</svg>';
}

function renderStory(n, mood) {     // n = steps finished; the dog walks closer to the goal
  const total = L().tasks.length, got = n >= total;
  $("dog").style.left = "calc((100% - 180px) * " + n / total + ")";
  $("dog").innerHTML = dogSvg(mood || (got ? "happy" : "sad"));
  $("goal").innerHTML = goalSvg(STORY[level].goal, got);
  $("goal").className = "goal" + (got ? " got" : "");
  $("dog").classList.remove("walk"); void $("dog").offsetWidth; if (n > 0 && mood !== "dead") $("dog").classList.add("walk");
}

let tEnd = 0, tTotal = 30, tTimer = null, tPaused = 0, finishing = false;
function stopTimer() { if (tTimer) { clearInterval(tTimer); tTimer = null; } }
function startTimer() {             // every step has its own countdown
  stopTimer(); tTotal = STORY[level].secs; tEnd = Date.now() + tTotal * 1000;
  tTimer = setInterval(tick, 100); tick();
}
function tick() {
  const left = Math.max(0, tEnd - Date.now());
  $("tfill").style.width = left / (tTotal * 1000) * 100 + "%";
  $("tnum").textContent = Math.ceil(left / 1000);
  if (left <= 5000) $("timer").classList.add("low"); else $("timer").classList.remove("low");
  if (left <= 0) die();
}
document.addEventListener("visibilitychange", () => {   // the clock waits while the tab is hidden
  if (document.hidden) { if (tTimer) { tPaused = tEnd - Date.now(); stopTimer(); } }
  else if (tPaused > 0 && !$("play").hidden && $("win").hidden) { tEnd = Date.now() + tPaused; tPaused = 0; tTimer = setInterval(tick, 100); }
});

function die() {                    // time is up: the puppy cannot make it, the world starts again
  stopTimer(); tPaused = 0;
  [330, 262, 196, 147].forEach((f, i) => note(f, i * 0.28, 0.5, "sawtooth", 0.25));
  done[level] = 0; codes[level] = ""; miss[level] = 0; finishing = false; save();
  renderStory(0, "dead");
  winMode = "restart"; $("no").hidden = true; $("stars").innerHTML = "";
  $("winArt").innerHTML = dogSvg("dead");
  $("winTitle").textContent = "Oh no! Time is up";
  $("winText").textContent = STORY[level].die + " This world starts again from the first level.";
  $("final").textContent = score; $("next").textContent = "Start again"; $("win").hidden = false;
}

const starsHtml = n => [1, 2, 3].map(i => '<span class="' + (i <= n ? "on" : "") + '" style="animation-delay:' + i * 0.25 + 's">&#9733;</span>').join("");

function renderHearts(hit) {      // 3 hearts for every level; a lost heart turns dark
  const el = $("hearts");
  el.innerHTML = "&#9829;".repeat(lives) + "<i>" + "&#9829;".repeat(3 - lives) + "</i>";
  if (hit) { el.classList.remove("hit"); void el.offsetWidth; el.classList.add("hit"); }
}

function outOfHearts() {          // all hearts lost: kind message, then try again
  winMode = "retry"; $("no").hidden = true; $("stars").innerHTML = ""; stopTimer(); $("winArt").innerHTML = dogSvg("sad");
  $("winTitle").textContent = "Out of hearts!";
  $("winText").textContent = "Don't give up, every coder makes mistakes. Read the hint and try again!";
  $("final").textContent = score; $("next").textContent = "Try again"; $("win").hidden = false;
}

function confetti() {             // colorful paper pieces fall over the screen
  const c = $("confetti");
  if (!c.getContext || typeof requestAnimationFrame !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const g = c.getContext("2d"), cols = ["#7bf08a", "#ffc542", "#ff8a3d", "#4aa8ff", "#b388ff", "#ff6b9d"];
  c.width = innerWidth; c.height = innerHeight;
  const ps = Array.from({ length: 150 }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.5,
    w: 6 + Math.random() * 6, h: 10 + Math.random() * 8, vy: 2 + Math.random() * 4, vx: -2 + Math.random() * 4,
    r: Math.random() * 6, vr: -0.2 + Math.random() * 0.4, col: cols[(Math.random() * cols.length) | 0] }));
  let t = 0;
  (function frame() {
    g.clearRect(0, 0, c.width, c.height);
    ps.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.r += p.vr;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.col; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore();
    });
    if (++t < 220) requestAnimationFrame(frame); else g.clearRect(0, 0, c.width, c.height);
  })();
}

function finishLevel() {
  $("fill").style.width = "100%";
  fanfare();
  const s = miss[level] <= 1 ? 3 : miss[level] <= 4 ? 2 : 1;   // fewer mistakes = more stars
  stars[level] = Math.max(stars[level], s); save();
  $("stars").innerHTML = starsHtml(s); $("winArt").innerHTML = dogSvg("happy");
  confetti();
  const last = level === levels.length - 1;
  $("winTitle").textContent = `Level ${level + 1} complete!`;
  $("winText").textContent = STORY[level].win + " " + (last ? "You finished all 3 worlds! Would you like to play the final quiz now?" : L().win);
  $("no").hidden = !last; $("no").textContent = "No, finish the game"; winMode = last ? "quiz" : "next";
  $("final").textContent = score;
  $("next").textContent = last ? "Yes, play the quiz!" : "Back to the paths";
  $("win").hidden = false;
}

function startLevel(i) {
  level = i; step = done[i] < levels[i].tasks.length ? done[i] : 0;
  lives = 3; finishing = false; if (step === 0) miss[i] = 0; renderHearts();
  $("code").value = codes[i]; $("win").hidden = true; setMsg("", "");
  $("lvl").textContent = `Level ${level + 1}: ${L().name}`;
  $("tipText").innerHTML = TIPS[L().mode];
  pending = false; $("check").textContent = "Check my code"; show(); preview(true); suggest();
}

// ---------- VS Code style help ----------
const TAGS = ["h1", "p", "form", "label", "input", "button", "br"];
const VOID = ["input", "br"]; // these tags have no closing tag
const TIPS = {
  html: "Tip: type &lt; and a letter. Click a suggestion or press Tab, and the closing tag comes by itself.",
  css: "Tip: type a letter and press Tab to get a property. Typing { adds the closing } for you.",
  js: "Tip: type a letter, then tap a suggestion or press Tab. Typing { adds the closing } for you."
};
const JSW = ["let", "function", "alert", "document", "getElementById", "innerText"];
const PROPS = ["color", "background", "font-size", "text-align", "padding", "border", "width", "height",
               "margin", "display", "justify-content", "align-items"];

function fill(word) {
  const c = $("code"), pos = c.selectionStart;
  const before = c.value.slice(0, pos), after = c.value.slice(pos);
  if (L().mode === "js") {
    const m = before.match(/[a-zA-Z]*$/), start = pos - m[0].length;
    c.value = before.slice(0, start) + word + after;
    c.selectionStart = c.selectionEnd = start + word.length;
  } else if (L().mode === "css") {
    const m = before.match(/[a-z-]*$/i), start = pos - m[0].length;
    const ins = word + ": ;";
    c.value = before.slice(0, start) + ins + after;
    c.selectionStart = c.selectionEnd = start + word.length + 2; // cursor before the ;
  } else {
    const m = before.match(/<[a-z0-9]*$/i);
    if (!m) return;
    const open = "<" + word + ">", close = VOID.includes(word) ? "" : "</" + word + ">";
    c.value = before.slice(0, m.index) + open + close + after;
    c.selectionStart = c.selectionEnd = m.index + open.length; // cursor goes between the tags
  }
  c.focus(); suggest(); preview();
}

function suggest() {
  const c = $("code"), box = $("tips"), before = c.value.slice(0, c.selectionStart);
  let typed = null, list = [];
  if (L().mode === "js") {
    const m = before.match(/(?:^|[^a-zA-Z])([a-zA-Z]+)$/);
    if (m) { typed = m[1]; list = JSW.filter(w => w.startsWith(typed) && w !== typed); }
  } else if (L().mode === "css") {
    const insideBlock = (before.match(/\{/g) || []).length > (before.match(/\}/g) || []).length;
    const m = before.match(/(?:^|[\n{;\s])([a-z-]+)$/i);
    if (insideBlock && m) { typed = m[1].toLowerCase(); list = PROPS.filter(p => p.startsWith(typed) && p !== typed); }
  } else {
    const m = before.match(/<([a-z0-9]*)$/i);
    if (m) { typed = m[1].toLowerCase(); list = TAGS.filter(t => t.startsWith(typed)); }
  }
  box.innerHTML = "";
  list.forEach(w => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = L().mode === "html" ? "<" + w + ">" : w;
    b.addEventListener("click", () => fill(w));
    box.appendChild(b);
  });
  box.hidden = !list.length;
}

$("code").addEventListener("keydown", e => {
  const c = $("code"), before = c.value.slice(0, c.selectionStart);
  if (e.key === "Tab" && !$("tips").hidden) {          // Tab accepts the first suggestion
    e.preventDefault();
    const w = $("tips").firstChild.textContent;
    fill(L().mode === "html" ? w.slice(1, -1) : w);
  } else if (L().mode === "html" && e.key === ">") {    // typing > adds the closing tag
    const m = before.match(/<([a-z0-9]+)$/i);
    if (m && !VOID.includes(m[1].toLowerCase())) { e.preventDefault(); fill(m[1].toLowerCase()); }
  } else if (L().mode !== "html" && e.key === "{") {     // typing { adds the closing }
    e.preventDefault();
    const pos = c.selectionStart;
    c.value = before + "{\n  \n}" + c.value.slice(pos);
    c.selectionStart = c.selectionEnd = pos + 4;
    preview();
  }
});
$("code").addEventListener("input", () => { codes[level] = $("code").value; save(); });
$("code").addEventListener("input", suggest);
$("code").addEventListener("input", preview);
$("check").addEventListener("click", check);
$("mute").addEventListener("click", () => {
  soundOn = !soundOn; $("mute").textContent = "Sound: " + (soundOn ? "On" : "Off"); syncMusic();
});

// ---------- saving: progress stays in this browser, so a refresh does not lose it ----------
const SAVE_KEY = "webcrafter-save-v1";
function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ done, stars, codes, score, quizPaid, unlockAll })); } catch (e) {}
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
    if (!s) return;
    levels.forEach((l, i) => {
      done[i] = Math.min(Math.max(+s.done[i] || 0, 0), l.tasks.length);
      stars[i] = Math.min(Math.max(+s.stars[i] || 0, 0), 3);
      codes[i] = typeof s.codes[i] === "string" ? s.codes[i] : "";
    });
    score = +s.score || 0; quizPaid = !!s.quizPaid; unlockAll = !!s.unlockAll;
    $("score").textContent = score;
  } catch (e) {}
}

// ---------- screens: Home -> Map -> Play ----------
const WORLDS = [
  { color: "#ff8a3d", badge: "HTML", name: "The Foundation Isles", sub: "Learn the building blocks of every web page." },
  { color: "#4aa8ff", badge: "CSS", name: "The Style Valley", sub: "Make pages colorful and beautiful." },
  { color: "#ffc542", badge: "JS", name: "The Logic Highlands", sub: "Bring your page to life with code." },
];
let unlockAll = false;   // presentation helper: opens every world
const unlocked = i => unlockAll || i === 0 || done[i - 1] >= levels[i - 1].tasks.length;

function screen(name) {
  ["home", "map", "play", "quiz"].forEach(s => $(s).hidden = s !== name);
  onPlay = name === "play" || name === "quiz"; syncMusic();
  if (name !== "play") stopTimer();
  window.scrollTo(0, 0);
}

function renderHome() {
  $("unlockAll").textContent = unlockAll ? "Lock worlds again" : "Unlock all worlds";
  $("paths").innerHTML = "";
  levels.forEach((l, i) => {
    const w = WORLDS[i], open = unlocked(i), d = done[i], n = l.tasks.length;
    const card = document.createElement("article");
    card.className = "path" + (open ? "" : " locked");
    card.style.setProperty("--c", w.color);
    card.innerHTML = '<div class="hex big">' + w.badge + '</div><h3>' + l.name + '</h3><p>' + w.sub +
      '</p><div class="mini"><i style="width:' + d / n * 100 + '%"></i></div><small>' + (open ? d + ' of ' + n + ' quests' + (stars[i] ? ' <span class="gold">' + "&#9733;".repeat(stars[i]) + "&#9734;".repeat(3 - stars[i]) + '</span>' : '') : '&#128274; Locked') + '</small>';
    const b = document.createElement("button");
    b.className = "go";
    b.textContent = !open ? "See levels" : d >= n ? "Play again" : d ? "Continue" : "Begin quest";
    card.addEventListener("click", () => openMap(i)); // the whole card opens the map
    card.appendChild(b); $("paths").appendChild(card);
  });
  const qOpen = true; // always open, so the quiz can be shown any time (for presentation)
  const qc = document.createElement("article");
  qc.className = "path" + (qOpen ? "" : " locked");
  qc.style.setProperty("--c", "#b388ff");
  qc.innerHTML = '<div class="hex big">QUIZ</div><h3>The Final Quiz</h3><p>Show what you learned and win the game!</p><div class="mini"><i style="width:' +
    (qOpen ? 100 : 0) + '%"></i></div><small>' + (qOpen ? "Ready to play!" : "&#128274; Finish all 3 worlds first") + '</small>';
  const qb = document.createElement("button");
  qb.className = "go"; qb.disabled = !qOpen; qb.textContent = qOpen ? "Start quiz" : "Locked";
  qc.appendChild(qb);
  if (qOpen) qc.addEventListener("click", openQuiz);
  $("paths").appendChild(qc);
}

function openMap(i) {
  level = i;
  const w = WORLDS[i], l = levels[i], n = l.tasks.length, open = unlocked(i);
  $("map").style.setProperty("--c", w.color);
  $("mapKicker").textContent = "WORLD " + (i + 1) + " OF " + levels.length;
  $("mapTitle").textContent = w.name; $("mapSub").textContent = w.sub;
  $("mapStory").textContent = STORY[i].intro + " You get " + STORY[i].secs + " seconds for every step.";
  $("nodes").innerHTML = "";
  l.tasks.forEach((t, k) => {
    const s = !open ? "lock" : k < done[i] ? "done" : k === done[i] ? "now" : "lock";
    const d = document.createElement("div");
    d.className = "node " + s;
    d.innerHTML = '<span class="hex">' + (s === "done" ? "&#9733;" : s === "now" ? k + 1 : "&#128274;") + '</span><small>' + t.title + '</small>';
    $("nodes").appendChild(d);
  });
  $("dockTitle").textContent = !open ? "Finish " + WORLDS[i - 1].name + " first to unlock this world" : done[i] >= n ? "All quests done!" : l.tasks[done[i]].title;
  $("startQuest").disabled = !open;
  $("startQuest").textContent = !open ? "Locked" : done[i] >= n ? "Play again" : done[i] ? "Continue quest" : "Start quest";
  screen("map");
}

function goHome() { codes[level] = $("code").value; renderHome(); screen("home"); }

$("logo").addEventListener("click", goHome);
$("toHome").addEventListener("click", goHome);
$("heroGo").addEventListener("click", () => $("paths").scrollIntoView({ behavior: "smooth" }));
$("toMap").addEventListener("click", () => { codes[level] = $("code").value; openMap(level); });
$("startQuest").addEventListener("click", () => { if (!unlocked(level)) return; startLevel(level); screen("play"); });
let winMode = "next";   // what the big card button does: next = home, quiz = open quiz, end = home
$("next").addEventListener("click", () => {
  $("win").hidden = true;
  if (winMode === "reset") {                          // erase everything and start like the first time
    done.fill(0); stars.fill(0); miss.fill(0); codes.fill(""); score = 0; quizPaid = false; unlockAll = false;
    $("score").textContent = 0; save(); renderHome(); screen("home"); return;
  }
  if (winMode === "restart") { startLevel(level); return; }   // puppy fainted: world starts again
  if (winMode === "retry") { lives = 3; renderHearts(); startTimer(); return; }   // same task, new hearts
  if (winMode === "quiz") openQuiz(); else { renderHome(); screen("home"); }
});
$("no").addEventListener("click", () => {
  if (winMode === "reset") { $("win").hidden = true; return; }   // Cancel            // kid does not want the quiz: the game ends here
  winMode = "end"; $("no").hidden = true; $("stars").innerHTML = ""; $("winArt").innerHTML = "";
  $("winTitle").textContent = "Game finished!";
  $("winText").textContent = "Well done, quest master! You can play the final quiz any time from the home screen.";
  $("next").textContent = "Back to home";
});
$("quizBack").addEventListener("click", () => { renderHome(); screen("home"); });

// ---------- FINAL QUIZ: the same 7 questions, now inside the game ----------
const QUIZ = [
  { step: "HTML", title: "Add the heading", q: "Which HTML tag adds a main heading to the Sign-Up form?",
    o: ["<p>Sign Up</p>", "<h2>Sign Up</h2>", "<link>Sign Up</link>"], a: 1 },
  { step: "HTML", title: "Add the email box", q: "Which tag creates an email input field for the user?",
    o: ['<input type="email" placeholder="Enter Email">', "<button>Email</button>", "<h1>Email</h1>"], a: 0 },
  { step: "HTML", title: "Add password and button", q: "Which combination adds a hidden password field and a submit button?",
    o: ['<input type="text"> and <a>Submit</a>', '<input type="password"> and <button type="submit">Create Account</button>', "<div>Password</div> and <span>Submit</span>"], a: 1 },
  { step: "CSS", title: "Style the card", q: "Which CSS properties give the form a clean white card look with rounded corners?",
    o: ["color: red; font-size: 5px;", "background: #fff; padding: 28px; border-radius: 16px;", "display: none;"], a: 1 },
  { step: "CSS", title: "Style inputs and button", q: "Which CSS rule makes inputs full-width and styles the button blue?",
    o: ["width: 100%; border-radius: 8px; background-color: #2563eb;", "text-decoration: underline; float: right;", "visibility: hidden;"], a: 0 },
  { step: "JavaScript", title: "Stop the reload", q: "Which JS method stops the browser from refreshing when the form submits?",
    o: ["event.preventDefault()", "console.log()", "alert('stop')"], a: 0 },
  { step: "JavaScript", title: "Check empty fields", q: "Which condition checks if the email or password input is empty?",
    o: ['if (email === "" || password === "")', "if (email == 100)", "while (true)"], a: 0 },
];
let qi = 0, qs = 0, qLocked = false, quizPaid = false; // question number, quiz points, busy flag, points already added

function qRender() {              // builds the live form from how many questions are answered
  let h = qi === 0 ? '<p class="empty">Your form is empty. Answer the questions to build it!</p>' : "";
  if (qi >= 1) h += "<h2>Sign Up</h2>";
  if (qi >= 2) h += '<input type="email" id="qEmail" placeholder="Enter Email">';
  if (qi >= 3) h += '<input type="password" id="qPass" placeholder="Enter Password"><button type="submit">Create Account</button><p id="qNote"></p>';
  $("qForm").innerHTML = h;
  $("qForm").className = (qi >= 4 ? "qcard " : "") + (qi >= 5 ? "qinputs" : "");
  if (qi >= 6 && $("qNote")) $("qNote").textContent = "JS Event Listener Attached!";
}

function qLoad() {
  qLocked = false; $("qMsg").textContent = ""; $("qMsg").className = "";
  $("qFill").style.width = qi / QUIZ.length * 100 + "%";
  $("qScore").textContent = qs;
  $("qOptions").innerHTML = "";
  if (qi >= QUIZ.length) {        // every question answered
    $("qStep").textContent = "Done"; $("qCount").textContent = "All questions answered!";
    $("qTitle").textContent = "Your sign up form is ready"; $("qText").textContent = "Great work!";
    return;
  }
  const t = QUIZ[qi];
  $("qStep").textContent = t.step;
  $("qCount").textContent = "Question " + (qi + 1) + " of " + QUIZ.length;
  $("qTitle").textContent = t.title; $("qText").textContent = t.q;
  t.o.forEach((text, k) => {
    const b = document.createElement("button"), l = document.createElement("b"), s = document.createElement("span");
    b.className = "qopt"; l.textContent = "ABC"[k]; s.textContent = text; // text only, so tags show as words
    b.appendChild(l); b.appendChild(s);
    b.addEventListener("click", () => qPick(k, b));
    $("qOptions").appendChild(b);
  });
}

function qPick(k, btn) {
  if (qLocked) return;
  if (k === QUIZ[qi].a) {
    qLocked = true; qs += 10; qi++;
    btn.className = "qopt ok"; happy();
    $("qScore").textContent = qs;
    $("qMsg").textContent = "Correct! Look at the form on the right."; $("qMsg").className = "ok";
    qRender();
    setTimeout(qi >= QUIZ.length ? qFinish : qLoad, 1000);
  } else {
    btn.className = "qopt bad"; btn.disabled = true; sad();
    $("qMsg").textContent = "Not this one. Try again!"; $("qMsg").className = "bad";
  }
}

function qFinish() {              // all questions are right: show the winner message
  qs += 30; $("qScore").textContent = qs;   // 70 for the answers + 30 completion bonus
  if (!quizPaid) { score += qs; quizPaid = true; $("score").textContent = score; }
  fanfare(); confetti(); $("stars").innerHTML = starsHtml(3); $("winArt").innerHTML = dogSvg("happy"); save();
  winMode = "end"; $("no").hidden = true;
  $("winTitle").textContent = "Congratulations, Winner!";
  $("winText").textContent = "You learned HTML, CSS and JavaScript and built a sign up form! Quiz points: " + qs + " / 100";
  $("final").textContent = score; $("next").textContent = "Back to home"; $("win").hidden = false;
}
$("qForm").addEventListener("submit", e => e.preventDefault());   // the preview form is only for show

function openQuiz() { qi = 0; qs = 0; qRender(); qLoad(); screen("quiz"); }
load();
// try to start the music right away (works if the browser allows it); otherwise the first tap starts it
try { ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === "running") heard = true; } catch (e) {}
renderHome(); screen("home");

// ---------- app mode: install button and offline copy ----------
let installEvt = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; $("install").hidden = false; });
$("install").addEventListener("click", async () => {
  if (!installEvt) return;
  installEvt.prompt(); await installEvt.userChoice;
  installEvt = null; $("install").hidden = true;
});
window.addEventListener("appinstalled", () => { $("install").hidden = true; });
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});

// ---------- presentation helpers ----------
$("unlockAll").addEventListener("click", () => { unlockAll = !unlockAll; save(); renderHome(); });
$("resetAll").addEventListener("click", () => {       // asks first, so it cannot be pressed by mistake
  winMode = "reset"; $("stars").innerHTML = ""; $("winArt").innerHTML = "";
  $("no").hidden = false; $("no").textContent = "Cancel";
  $("winTitle").textContent = "Start a new game?";
  $("winText").textContent = "All your points, stars and finished levels will be erased.";
  $("final").textContent = score; $("next").textContent = "Yes, erase everything"; $("win").hidden = false;
});
