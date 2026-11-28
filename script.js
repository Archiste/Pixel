const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, "0");

function showPage(id, scroll = false) {
  const page = $(id);
  if (!page || !page.matches("[data-page]")) return false;
  document.querySelectorAll("[data-page]").forEach((item) => {
    item.hidden = item !== page;
  });
  document.querySelectorAll(".nav a[data-target]").forEach((link) => {
    const active = link.dataset.target === id;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  if (scroll) page.scrollIntoView({ behavior: "smooth", block: "start" });
  return true;
}

document.querySelectorAll("a[data-target]").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    if (!showPage(link.dataset.target, true)) return;
    history.pushState(null, "", "#" + link.dataset.target);
  });
});
const initialPage = location.hash.slice(1);
showPage(initialPage || "about");
addEventListener("popstate", () => showPage(location.hash.slice(1) || "about", true));

let format12h = false;
const jours = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const mois = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet",
              "août", "septembre", "octobre", "novembre", "décembre"];

function tick() {
  const d = new Date();
  let h = d.getHours();
  if (format12h) h = h % 12 || 12;
  $("clock").innerHTML =
    pad(h) + '<span class="b">:</span>' + pad(d.getMinutes()) + '<span class="b">:</span>' + pad(d.getSeconds());
  $("date").textContent = `${jours[d.getDay()]} ${d.getDate()} ${mois[d.getMonth()]} ${d.getFullYear()}`;
}
$("mode").addEventListener("click", () => { format12h = !format12h; tick(); });
setInterval(tick, 1000);
tick();

let visits = 1;
try {
  visits = (parseInt(localStorage.getItem("visits") || "0", 10) || 0) + 1;
  localStorage.setItem("visits", visits);
} catch (e) {}
$("counter").innerHTML = String(visits).padStart(5, "0")
  .split("").map((n) => `<span>${n}</span>`).join("");

const cv = $("banner"), c = cv.getContext("2d");
const W = cv.width, H = cv.height;
const img = c.createImageData(W, H);
const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const stars = Array.from({ length: 50 }, () => ({
  x: (Math.random() * W) | 0,
  y: (Math.random() * H) | 0,
  p: Math.random() * 6,
}));
let t = 0;

function banner() {
  const rot = t * 0.15;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dx = x - W / 2;
      const dy = (y - H / 2) * 1.9;
      const r = Math.sqrt(dx * dx + dy * dy) + 0.001;
      const th = Math.atan2(dy, dx);
      const arm = 0.5 + 0.5 * Math.cos(2 * th - 3.2 * Math.log(r + 1) + rot);
      const d = Math.exp(-r / 9) * 1.2 + arm * Math.exp(-r / 38) * 0.8;
      const v = d - 0.12 > bayer[(y & 3) * 4 + (x & 3)] ? 255 : 0;
      const i = (y * W + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
  }
  c.putImageData(img, 0, 0);

  c.fillStyle = "#fff";
  stars.forEach((s) => {
    if (Math.floor(t / 2 + s.p) % 3) c.fillRect(s.x, s.y, 1, 1);
    if (s.p < 1) { c.fillRect(s.x - 1, s.y, 3, 1); c.fillRect(s.x, s.y - 1, 1, 3); }
  });

  const k = t % 40;
  if (k < 20) {
    const hx = W - k * 9, hy = k * 3;
    for (let i = 0; i < 8; i++) c.fillRect((hx + i * 2) | 0, (hy - i) | 0, 1, 1);
  }
  t++;
}
setInterval(banner, 200);
banner();

const sprites = {
  star: ["....#....", "....#....", "...###...", "..#####..", "#########",
         "..#####..", "...###...", "....#....", "....#...."],
  moon: ["...###...", "..##.....", ".##......", ".##......", ".##......",
         ".##......", "..##.....", "...###...", "......#.."],
  planet: [".........", "...###...", ".#######.", "#########", ".#######.",
           "...###...", ".........", ".........", "........."],
  alien: ["..#####..", ".#######.", "##.###.##", "#########", ".#######.",
          "..#####..", "...###...", "..#...#..", ".#.....#."],
};

document.querySelectorAll("canvas[data-sprite]").forEach((canvas) => {
  const sprite = sprites[canvas.dataset.sprite];
  if (!sprite) return;
  const context = canvas.getContext("2d");
  const pixelSize = canvas.width / 9;
  context.fillStyle = "#fff";
  sprite.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === "#") context.fillRect(x * pixelSize, y * pixelSize, pixelSize, pixelSize);
    }
  });
});

const guestbookForm = $("guestbookForm");
const guestbookEntries = $("guestbookEntries");
const guestbookNotice = $("guestbookNotice");

function readGuestbook() {
  let saved;
  try {
    saved = localStorage.getItem("guestbook");
  } catch (error) {
    if (!(error instanceof DOMException)) throw error;
    guestbookNotice.textContent = "Impossible d'accéder au livre d'or de ce navigateur.";
    return null;
  }

  let entries;
  try {
    entries = saved ? JSON.parse(saved) : [];
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    guestbookNotice.textContent = "Les messages enregistrés du livre d'or sont illisibles.";
    return null;
  }
  if (!Array.isArray(entries) || !entries.every((entry) =>
    entry && typeof entry.name === "string" && typeof entry.message === "string"
  )) {
    guestbookNotice.textContent = "Les messages enregistrés du livre d'or sont invalides.";
    return null;
  }
  return entries;
}

function renderGuestbook(entries) {
  guestbookEntries.replaceChildren();
  entries.forEach((entry) => {
    const item = document.createElement("li");
    const name = document.createElement("strong");
    const message = document.createElement("p");
    name.textContent = entry.name;
    message.textContent = entry.message;
    item.append(name, message);
    guestbookEntries.append(item);
  });
}

renderGuestbook(readGuestbook() || []);
guestbookForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = $("guestName").value.trim();
  const message = $("guestMessage").value.trim();
  if (!name || !message) {
    guestbookNotice.textContent = "Remplis ton nom et ton message.";
    return;
  }
  const entries = readGuestbook();
  if (!entries) return;
  entries.push({ name, message });
  try {
    localStorage.setItem("guestbook", JSON.stringify(entries));
  } catch (error) {
    if (!(error instanceof DOMException)) throw error;
    guestbookNotice.textContent = "Impossible d'enregistrer ton message dans ce navigateur.";
    return;
  }
  renderGuestbook(entries);
  guestbookForm.reset();
  guestbookNotice.textContent = "Message ajouté au livre d'or.";
});

$("todo").addEventListener("click", (e) => {
  if (e.target.tagName === "LI") e.target.classList.toggle("done");
});

const sky = $("sky"), sc = sky.getContext("2d");
const PX = 3;
let SW, SH, bgStars = [], shoot = null;
const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function initSky() {
  SW = sky.width = Math.ceil(innerWidth / PX);
  SH = sky.height = Math.ceil(innerHeight / PX);
  const n = Math.floor((SW * SH) / 45);
  bgStars = Array.from({ length: n }, () => {
    const layer = Math.random();
    return {
      x: Math.random() * SW,
      y: Math.random() * SH,
      v: layer < 0.5 ? 0.03 : layer < 0.85 ? 0.08 : 0.16,
      c: layer < 0.5 ? "#555" : layer < 0.85 ? "#aaa" : "#fff",
      p: Math.random() * 8,
      big: layer > 0.97,
    };
  });
}

let st = 0;
function drawSky() {
  sc.fillStyle = "#000";
  sc.fillRect(0, 0, SW, SH);

  bgStars.forEach((s) => {
    if (!calm) { s.x -= s.v; if (s.x < 0) s.x += SW; }
    const x = Math.floor(s.x), y = Math.floor(s.y);
    const phase = Math.floor(st / 3 + s.p) % 4;
    if (phase === 3) return;
    sc.fillStyle = phase === 2 ? "#444" : s.c;
    sc.fillRect(x, y, 1, 1);
    if (s.big && phase !== 2) {
      sc.fillRect(x - 1, y, 3, 1);
      sc.fillRect(x, y - 1, 1, 3);
    }
  });

  if (!calm && !shoot && Math.random() < 0.015) {
    shoot = { x: SW * (0.3 + Math.random() * 0.7), y: Math.random() * SH * 0.5, n: 0 };
  }
  if (shoot) {
    for (let i = 0; i < 10; i++) {
      sc.fillStyle = i < 3 ? "#fff" : i < 6 ? "#aaa" : "#555";
      sc.fillRect(Math.floor(shoot.x + i * 1.5), Math.floor(shoot.y - i * 0.75), 1, 1);
    }
    shoot.x -= 3; shoot.y += 1.5; shoot.n++;
    if (shoot.n > 40) shoot = null;
  }
  st++;
}

initSky();
drawSky();
addEventListener("resize", () => { initSky(); drawSky(); });
if (!calm) setInterval(drawSky, 120);

const DISCORD_ID = "659094544939352064";
const manual = { state: "online" };

const stateLabels = { online: "en ligne", idle: "absent", dnd: "ne pas déranger", offline: "hors ligne" };
const dotClass = { online: "on", idle: "idle", dnd: "dnd", offline: "off" };

function showStatus(state) {
  $("dot").className = "dot " + (dotClass[state] || "off");
  $("statusLabel").textContent = stateLabels[state] || "hors ligne";
}

$("avatar").addEventListener("error", function () {
  const cn = document.createElement("canvas");
  cn.width = 9; cn.height = 9;
  const x = cn.getContext("2d");
  x.fillStyle = "#000"; x.fillRect(0, 0, 9, 9);
  x.fillStyle = "#fff";
  sprites.alien.forEach((row, y) => {
    for (let i = 0; i < 9; i++) if (row[i] === "#") x.fillRect(i, y, 1, 1);
  });
  this.onerror = null;
  this.src = cn.toDataURL();
});

if ($("avatar").complete && $("avatar").naturalWidth === 0) {
  $("avatar").dispatchEvent(new Event("error"));
}

function loadDiscord() {
  fetch("https://api.lanyard.rest/v1/users/" + DISCORD_ID)
    .then((r) => r.json())
    .then((res) => {
      if (!res.success) throw new Error("lanyard");
      const d = res.data;
      showStatus(d.discord_status);
      if (d.discord_user && d.discord_user.avatar) {
        $("avatar").src = `https://cdn.discordapp.com/avatars/${DISCORD_ID}/${d.discord_user.avatar}.png?size=128`;
      }
    })
    .catch(() => showStatus("offline"));
}

if (DISCORD_ID) {
  loadDiscord();
  setInterval(loadDiscord, 30000);
} else {
  showStatus(manual.state);
}

const DEFAULT_TRACK = "Solitude.mp3";
const player = $("player"), viz = $("viz"), vc = viz.getContext("2d");
player.src = DEFAULT_TRACK;

let audioCtx, analyser, freq, useAnalyser = false, vt = 0;
const BARS = 16, levels = new Array(BARS).fill(0);

function ensureAnalyser() {
  if (useAnalyser) return;
  if (location.protocol === "file:" && !player.src.startsWith("blob:")) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 64;
  const src = audioCtx.createMediaElementSource(player);
  src.connect(analyser);
  analyser.connect(audioCtx.destination);
  freq = new Uint8Array(analyser.frequencyBinCount);
  useAnalyser = true;
}

$("file").addEventListener("change", (e) => {
  const f = e.target.files[0];
  if (!f) return;
  player.src = URL.createObjectURL(f);
  $("track").textContent = "♪ " + f.name.replace(/\.[^.]+$/, "");
  ensureAnalyser();
  if (audioCtx) audioCtx.resume();
  player.play();
});

$("play").addEventListener("click", () => {
  ensureAnalyser();
  if (audioCtx) audioCtx.resume();
  if (player.paused) player.play(); else player.pause();
});
player.addEventListener("play", () => { $("play").textContent = "❚❚"; });
player.addEventListener("pause", () => { $("play").textContent = "▶"; });

function drawViz() {
  const w = viz.width, h = viz.height;
  vc.fillStyle = "#000";
  vc.fillRect(0, 0, w, h);
  const playing = !player.paused;
  if (playing && useAnalyser) analyser.getByteFrequencyData(freq);
  vt++;
  for (let i = 0; i < BARS; i++) {
    let v = 0;
    if (playing && useAnalyser) {
      v = freq[Math.floor(i * 1.6)] / 255;
    } else if (playing) {
      v = (0.35 + 0.65 * Math.abs(Math.sin(vt * 0.07 * (1 + i * 0.13) + i))) *
          (0.6 + 0.4 * Math.random()) * (1 - (i / BARS) * 0.5);
    }
    levels[i] = Math.max(v * 12, levels[i] - 0.5);
    const n = Math.round(levels[i]);
    vc.fillStyle = "#fff";
    for (let k = 0; k < n; k++) vc.fillRect(i * 5, h - 3 - k * 3, 4, 2);
  }
  vc.fillRect(0, h - 1, w, 1);
}
setInterval(drawViz, 60);
drawViz();

const mx = $("matrix"), mc = mx.getContext("2d");
const glyphs = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎ0123456789:.=*+-<>";
const FS = 12;
let drops = [], mTimer = null;

function startMatrix() {
  mx.width = mx.clientWidth;
  mx.height = mx.clientHeight;
  drops = Array.from({ length: Math.floor(mx.width / FS) }, () => -Math.floor(Math.random() * 20));
  mc.fillStyle = "#000";
  mc.fillRect(0, 0, mx.width, mx.height);
  mc.font = FS + "px monospace";
  clearInterval(mTimer);
  mTimer = setInterval(drawMatrix, 70);
}
function stopMatrix() { clearInterval(mTimer); mTimer = null; }

function drawMatrix() {
  mc.fillStyle = "rgba(0,0,0,0.14)";
  mc.fillRect(0, 0, mx.width, mx.height);
  drops.forEach((y, i) => {
    const x = i * FS;
    if (y > 0) {
      mc.fillStyle = "#888";
      mc.fillText(glyphs[Math.floor(Math.random() * glyphs.length)], x, y * FS);
    }
    mc.fillStyle = "#fff";
    mc.fillText(glyphs[Math.floor(Math.random() * glyphs.length)], x, (y + 1) * FS);
    drops[i] = (y + 1) * FS > mx.height && Math.random() > 0.95 ? 0 : y + 1;
  });
}

startMatrix();
addEventListener("resize", startMatrix);


const SB_URL = "https://jbcblhocjbxuegdgirfu.supabase.co";
const SB_KEY = "sb_publishable_4i7KatTZhnF0v-Ev_eYKVg_m6-B-xZC";
const GB_API = SB_URL + "/rest/v1/guestbook";
const GB_HEADERS = { apikey: SB_KEY, "Content-Type": "application/json" };

const guestbookForm = $("guestbookForm");
const guestbookEntries = $("guestbookEntries");
const guestbookNotice = $("guestbookNotice");

function renderGuestbook(entries) {
  guestbookEntries.replaceChildren();
  if (!entries.length) {
    const empty = document.createElement("li");
    empty.textContent = "aucun message, sois le premier !";
    guestbookEntries.append(empty);
    return;
  }
  entries.forEach((entry) => {
    const item = document.createElement("li");
    const name = document.createElement("strong");
    const date = document.createElement("span");
    const message = document.createElement("p");
    name.textContent = entry.name;
    date.className = "small";
    date.textContent = " - " + new Date(entry.created_at).toLocaleDateString("fr-FR");
    message.textContent = entry.message;
    item.append(name, date, message);
    guestbookEntries.append(item);
  });
}

async function loadGuestbook() {
  try {
    const res = await fetch(
      GB_API + "?select=name,message,created_at&order=created_at.desc&limit=50",
      { headers: GB_HEADERS }
    );
    if (!res.ok) throw new Error(res.status);
    renderGuestbook(await res.json());
  } catch (error) {
    guestbookNotice.textContent = "Impossible de charger les messages du livre d'or.";
  }
}

guestbookForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = $("guestName").value.trim();
  const message = $("guestMessage").value.trim();
  if (!name || !message) {
    guestbookNotice.textContent = "Remplis ton nom et ton message.";
    return;
  }

  let last = 0;
  try { last = Number(localStorage.getItem("guestbookLast") || 0); } catch (e) {}
  if (Date.now() - last < 30000) {
    guestbookNotice.textContent = "Attends un peu avant de renvoyer un message ;)";
    return;
  }

  guestbookNotice.textContent = "Envoi...";
  try {
    const res = await fetch(GB_API, {
      method: "POST",
      headers: { ...GB_HEADERS, Prefer: "return=minimal" },
      body: JSON.stringify({ name, message }),
    });
    if (!res.ok) throw new Error(res.status);
    try { localStorage.setItem("guestbookLast", Date.now()); } catch (e) {}
    guestbookForm.reset();
    guestbookNotice.textContent = "Message ajouté au livre d'or.";
    loadGuestbook();
  } catch (error) {
    guestbookNotice.textContent = "Impossible d'envoyer ton message.";
  }
});

loadGuestbook();
