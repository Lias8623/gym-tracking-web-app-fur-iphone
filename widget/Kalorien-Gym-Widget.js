// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: green; icon-glyph: dumbbell;

/* =====================================================================
   Kalorien + Gym – Homescreen-Widget (mittlere Größe) für Scriptable
   ---------------------------------------------------------------------
   Links:  Kalorien von heute als Ring (aus kalorien.json, geschrieben
           vom Kurzbefehl "Kalorien fürs Widget" aus Apple Health)
   Rechts: Gym-Besuche dieser Woche (aus gym.json, geschrieben vom
           Kurzbefehl "IronRank Sync", den die Gym-App aufruft)
   Beide Dateien liegen in iCloud Drive › Scriptable.
   ===================================================================== */

// ===== EINSTELLUNGEN – hier anpassen =====
const KCAL_GOAL   = 2200;            // Tagesziel in kcal (steht nicht in Health)
const GYM_GOAL    = 4;               // Trainings pro Woche
const PLAN_DAYS   = [0, 3, 5, 6];    // fester Plan: 0=Mo 1=Di 2=Mi 3=Do 4=Fr 5=Sa 6=So
const YAZIO_URL   = "yazio://";      // Tipp aufs Widget (links) öffnet Yazio
const GYM_URL     = "https://lias8623.github.io/gym-tracking-web-app-fur-iphone/"; // Tipp auf den Gym-Teil
const REFRESH_MIN = 20;              // gewünschte Aktualisierung (iOS entscheidet am Ende selbst)

// Dateinamen (Kurzbefehle hängen manchmal ".txt" an – daher Alternativen)
const KCAL_FILES = ["kalorien.json", "kalorien.json.txt", "kalorien.txt"];
const GYM_FILES  = ["gym.json", "gym.json.txt", "gym.txt"];

// ===== FARBEN (hell / dunkel) =====
const dyn = (light, dark) => Color.dynamic(new Color(light), new Color(dark));
const COLORS = {
  bg:       dyn("#FFFFFF", "#1C1C1E"),
  text:     dyn("#1C1C1E", "#FFFFFF"),
  sub:      dyn("#8E8E93", "#98989D"),
  green:    dyn("#28B04D", "#32D74B"),
  accent:   dyn("#FF8A00", "#FF9F0A"),   // Gym-Akzent Orange
  accentDim:dyn("#FFC680", "#7A4A10"),   // verpasster Trainingstag
  over:     dyn("#E8590C", "#FF9F0A"),
  restDot:  dyn("#E5E5EA", "#3A3A3C"),
};
// Ring-Verlauf (Bild ist statisch, daher Farben, die auf hell UND dunkel funktionieren)
const RING_START = "#2FD15A";
const RING_END   = "#B4F54B";
const RING_TRACK = new Color("#34C759", 0.18);

const DAY_SHORT = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const DAY_LETTER = ["M", "D", "M", "D", "F", "S", "S"];

const font = {
  heavy: s => Font.heavyRoundedSystemFont(s),
  bold:  s => Font.boldRoundedSystemFont(s),
  semi:  s => Font.semiboldRoundedSystemFont(s),
  med:   s => Font.mediumRoundedSystemFont(s),
};


/* =====================================================================
   DATEN
   ===================================================================== */
const fm = FileManager.iCloud();
const dir = fm.documentsDirectory();

/** Liest die erste vorhandene Datei aus der Liste. Gibt {text, modified} oder null zurück. */
async function readFirst(names) {
  for (const n of names) {
    const p = fm.joinPath(dir, n);
    if (!fm.fileExists(p)) continue;
    try {
      if (!fm.isFileDownloaded(p)) await fm.downloadFileFromiCloud(p);
      return { text: fm.readString(p), modified: fm.modificationDate(p) };
    } catch (e) { console.error(e); }
  }
  return null;
}

/** Lokales Datum als "yyyy-MM-dd". */
function isoDay(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Zahl aus deutschem/englischem Format lesen ("1.450", "1450,6", "1450.6"). */
function parseNumber(v) {
  if (typeof v === "number") return v;
  let s = String(v ?? "").replace(/[^\d.,-]/g, "");
  if (!s) return 0;
  if (s.includes(",") && s.includes(".")) s = s.replace(/\./g, "").replace(",", ".");
  else if (s.includes(",")) s = s.replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  const n = parseFloat(s);
  return isFinite(n) ? n : 0;
}

/** Kalorien von heute. status: "ok" | "missing" (Kurzbefehl noch nie gelaufen) */
async function loadCalories() {
  const f = await readFirst(KCAL_FILES);
  if (!f) return { kcal: 0, status: "missing" };
  let kcal = 0, date = null;
  try {
    const j = JSON.parse(f.text);
    kcal = parseNumber(j.kcal);
    date = j.date || null;
  } catch (e) {
    const m = f.text.match(/kcal"?\s*[:=]\s*"?([\d.,]+)/);   // Notfall: Zahl aus kaputtem JSON
    kcal = m ? parseNumber(m[1]) : 0;
  }
  // Wert von gestern? -> neuer Tag beginnt bei 0
  const day = date || isoDay(f.modified);
  if (day !== isoDay(new Date())) kcal = 0;
  return { kcal: Math.max(0, Math.round(kcal)), status: "ok" };
}

/** Trainingstage aus der Gym-App. status: "ok" | "missing" */
async function loadGym() {
  const f = await readFirst(GYM_FILES);
  if (!f) return { days: new Set(), status: "missing" };
  try {
    const j = JSON.parse(f.text);
    return { days: new Set(Array.isArray(j.days) ? j.days : []), status: "ok" };
  } catch (e) {
    return { days: new Set(), status: "missing" };
  }
}

/** Wochenansicht Mo–So inkl. Zustand jedes Tages und "Nächstes Training". */
function buildWeek(visitDays, now = new Date()) {
  const todayIdx = (now.getDay() + 6) % 7;             // 0 = Montag
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - todayIdx);
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    const done = visitDays.has(isoDay(d));
    const planned = PLAN_DAYS.includes(i);
    days.push({ i, done, planned, today: i === todayIdx, past: i < todayIdx });
  }
  const visits = days.filter(d => d.done).length;

  let next;
  if (PLAN_DAYS.includes(todayIdx) && !days[todayIdx].done) next = "Heute";
  else {
    for (let k = 1; k <= 7; k++) {
      const d = (todayIdx + k) % 7;
      if (PLAN_DAYS.includes(d)) { next = DAY_SHORT[d]; break; }
    }
  }
  return { days, visits, next };
}


/* =====================================================================
   ZEICHNEN
   ===================================================================== */
function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function mix(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join("");
  return new Color("#" + c);
}

/** Kalorienring im Apple-Fitness-Stil mit Farbverlauf. progress 0…1 */
function ringImage(progress, size, lineWidth) {
  const S = 3;                                     // für scharfe Darstellung in 3-facher Auflösung zeichnen
  const dc = new DrawContext();
  dc.size = new Size(size * S, size * S);
  dc.opaque = false;
  dc.respectScreenScale = false;
  const c = size * S / 2, lw = lineWidth * S, r = (size * S - lw) / 2;
  const pt = deg => { const a = (deg - 90) * Math.PI / 180; return new Point(c + r * Math.cos(a), c + r * Math.sin(a)); };
  const dot = (deg, color) => { const p = pt(deg); dc.setFillColor(color); dc.fillEllipse(new Rect(p.x - lw / 2, p.y - lw / 2, lw, lw)); };

  // Hintergrund-Spur
  dc.setStrokeColor(RING_TRACK);
  dc.setLineWidth(lw);
  dc.strokeEllipse(new Rect(c - r, c - r, 2 * r, 2 * r));

  const p = Math.min(Math.max(progress, 0), 1);
  if (p <= 0) {                                    // Tagesbeginn: kleiner Startpunkt statt "leer"
    dot(0, new Color(RING_START));
    return dc.getImage();
  }
  // Fortschritt in kleinen Segmenten, damit ein Farbverlauf entsteht
  const total = 360 * p, steps = Math.max(8, Math.ceil(total / 2));
  for (let i = 0; i < steps; i++) {
    const a0 = total * i / steps, a1 = Math.min(total, total * (i + 1) / steps + 0.8);
    const path = new Path();
    path.addLines([pt(a0), pt((a0 + a1) / 2), pt(a1)]);
    dc.addPath(path);
    dc.setStrokeColor(mix(RING_START, RING_END, i / steps));
    dc.setLineWidth(lw);
    dc.strokePath();
  }
  dot(0, new Color(RING_START));                   // runde Enden
  dot(total, mix(RING_START, RING_END, 1));
  return dc.getImage();
}

function addText(stack, str, f, color, opts = {}) {
  const t = stack.addText(str);
  t.font = f;
  t.textColor = color;
  if (opts.min) t.minimumScaleFactor = opts.min;
  t.lineLimit = 1;
  return t;
}


/* =====================================================================
   WIDGET
   ===================================================================== */
async function buildWidget() {
  const cal = await loadCalories();
  const gym = await loadGym();
  const week = buildWeek(gym.days);
  const hour = new Date().getHours();

  const w = new ListWidget();
  w.backgroundColor = COLORS.bg;
  w.url = YAZIO_URL;
  w.setPadding(14, 18, 14, 16);
  w.refreshAfterDate = new Date(Date.now() + REFRESH_MIN * 60 * 1000);

  const row = w.addStack();
  row.layoutHorizontally();
  row.centerAlignContent();

  /* ---------- LINKS: Kalorien ---------- */
  const left = row.addStack();
  left.layoutVertically();
  left.centerAlignContent();

  const RING = 100;
  const ring = left.addStack();
  ring.size = new Size(RING, RING);
  ring.backgroundImage = ringImage(cal.kcal / KCAL_GOAL, RING, 12);
  ring.layoutVertically();
  ring.centerAlignContent();
  ring.addSpacer();
  if (cal.kcal === 0) {
    // Tagesbeginn: einladend statt leer
    addText(ring, String(KCAL_GOAL), font.bold(22), COLORS.text, { min: 0.7 });
    addText(ring, "kcal frei", font.med(11), COLORS.sub);
  } else {
    addText(ring, String(cal.kcal), font.bold(22), COLORS.text, { min: 0.7 });
    addText(ring, `/ ${KCAL_GOAL}`, font.med(11), COLORS.sub);
  }
  ring.addSpacer();

  left.addSpacer(5);
  const cap = left.addStack();
  cap.size = new Size(RING, 0);
  cap.centerAlignContent();
  cap.addSpacer();                                 // Text mittig unter dem Ring
  const diff = KCAL_GOAL - cal.kcal;
  if (cal.status === "missing") addText(cap, "Kurzbefehl einrichten", font.semi(10), COLORS.sub, { min: 0.8 });
  else if (cal.kcal === 0) addText(cap, hour < 11 ? "Guten Morgen ☀️" : "Guten Appetit!", font.semi(12), COLORS.green, { min: 0.8 });
  else if (diff >= 0) addText(cap, `${diff} übrig`, font.semi(12), COLORS.green, { min: 0.8 });
  else addText(cap, `+${-diff} drüber`, font.semi(12), COLORS.over, { min: 0.8 });
  cap.addSpacer();

  row.addSpacer();

  /* ---------- RECHTS: Gym ---------- */
  const right = row.addStack();
  right.layoutVertically();
  right.url = GYM_URL;                             // eigener Tipp-Bereich -> Gym-App

  addText(right, "GYM", font.heavy(12), COLORS.accent);
  right.addSpacer(1);

  const num = right.addStack();
  num.layoutHorizontally();
  num.bottomAlignContent();
  addText(num, gym.status === "missing" ? "–" : String(week.visits), font.heavy(34), COLORS.text);
  addText(num, ` / ${GYM_GOAL}`, font.bold(18), COLORS.sub);
  if (week.visits >= GYM_GOAL) { num.addSpacer(6); addText(num, "✓", font.heavy(18), COLORS.accent); }

  right.addSpacer(6);

  // 7 Punkte Mo–So
  const dots = right.addStack();
  dots.layoutHorizontally();
  dots.spacing = 6;
  for (const d of week.days) {
    const col = dots.addStack();
    col.layoutVertically();
    col.centerAlignContent();
    col.size = new Size(19, 30);
    const dotS = col.addStack();
    dotS.size = new Size(13, 13);
    dotS.cornerRadius = 6.5;
    if (d.done) dotS.backgroundColor = COLORS.accent;                    // war da
    else if (d.planned) { dotS.borderWidth = 2; dotS.borderColor = d.past ? COLORS.accentDim : COLORS.accent; } // geplant
    else dotS.backgroundColor = COLORS.restDot;                          // Ruhetag
    col.addSpacer(3);
    addText(col, DAY_LETTER[d.i], d.today ? font.heavy(10) : font.med(10), d.today ? COLORS.text : COLORS.sub);
    if (d.today) {                                                       // Markierung für heute
      col.addSpacer(2);
      const bar = col.addStack();
      bar.size = new Size(10, 2.5);
      bar.cornerRadius = 1.25;
      bar.backgroundColor = COLORS.text;
    }
  }

  right.addSpacer(4);
  const nx = right.addStack();
  nx.layoutHorizontally();
  if (gym.status === "missing") {
    addText(nx, "Widget-Sync in der App aktivieren", font.med(10), COLORS.sub, { min: 0.8 });
  } else {
    addText(nx, "Nächstes Training: ", font.med(11), COLORS.sub, { min: 0.8 });
    addText(nx, week.next, font.bold(11), week.next === "Heute" ? COLORS.accent : COLORS.text);
  }

  return w;
}

const widget = await buildWidget();
if (config.runsInWidget) Script.setWidget(widget);
else await widget.presentMedium();               // Vorschau beim Start in der Scriptable-App
Script.complete();
