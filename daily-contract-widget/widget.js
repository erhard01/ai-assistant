// Дневной контракт. 3 пункта рутины в день: сколько сделано сегодня, столько входов в Инстаграм завтра (10, 8, 6 или 5). Цифру ставишь в Opal сам.
const TASKS = [
  { id: "read", name: "Почитать", icon: "book-open" },
  { id: "pills", name: "Таблетки", icon: "pill" },
  { id: "english", name: "Английский", icon: "translate" },
];
const MAX = 10, MIN = 5, STEP = 2;   // всё сделано: 10 входов. Каждый пропуск −2, но не меньше 5
const TURN = 4, EVENING = 20;         // день сменяется в 4:00: чтение после полуночи идёт в зачёт вчерашнего дня
const N = TASKS.length, opensFor = share => Math.max(MIN, MAX - STEP * Math.round((1 - share) * N));
const ru = (n, [one, few, many]) => { const a = n % 10, b = n % 100; return n + " " + (a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 10 || b >= 20) ? few : many); };

// from start.js, as they are
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const streak = (markOf, today) => { if (markOf(today) === false) return 0; let n = 0; for (let day = markOf(today) ? today : today - 1; markOf(day) && n < 3660; day--) n++; return n; };

// from parts.js, as it is
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    quiet: (label, action, args, o = {}) => Button({ action, args }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    round: (icon, label, action, args, o = {}) => Button({ action, args }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };

const LIME = "#C6FF4A", { t, second, main, quiet, root, ink: INK, gray: GRAY, muted: MUTED } = system({ ground: "#121214", well: "#232326", ink: "#FFFFFF", gray: "#FFFFFFB3", accent: LIME, muted: "#FFFFFF80" });
const LEFT = { textAlign: "leading", maxWidth: "infinity", frameAlign: "leading" };
const key = (ms, tz) => formatOf("en-CA", { timeZone: tz }).format(new Date(ms).setHours(new Date(ms).getHours() < TURN ? -12 : 12));   // before TURN it is still yesterday
const iso = d => new Date(d * DAY).toISOString().slice(0, 10);
const doneOf = ctx => (ctx.state.day === key(ctx.now, ctx.timeZone) ? ctx.state.done.filter(id => TASKS.some(x => x.id === id)) : []);
// Входы за день d: сегодня по галочкам, прошлый день по записи, день без единой галочки после старта = минимум. null: до старта, undefined: ещё впереди
const opensOn = (ctx, d, today, n) => {
  if (d === today) return opensFor(n / N);
  if (d > today) return undefined;
  const v = ctx.state.log[iso(d)];
  return v != null ? opensFor(v) : ctx.state.since && d >= dayOf(ctx.state.since) ? MIN : null;
};

widget = {
  layout: 2,
  initialState: { day: "", done: [], log: {}, since: "" },
  refreshMinutes: 720,
  actions: {
    toggle(ctx, a) {
      const s = ctx.state, k = key(ctx.now, ctx.timeZone), cur = doneOf(ctx);
      if (cur.includes(a.id) === a.on) return;   // a tap on an old picture
      const done = a.on ? [...cur, a.id] : cur.filter(id => id !== a.id);
      Object.assign(s, { day: k, done, since: s.since || k });
      s.log = Object.fromEntries([...Object.entries(s.log).filter(([d]) => d !== k).slice(-59), [k, done.length / N]]);
    },
  },
  timeline(ctx) {
    const d = new Date(ctx.now), out = [];
    for (let i = 0; i < 3; i++) for (const hr of [TURN, EVENING]) { const at = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i, hr).getTime() + 1000; if (at > ctx.now) out.push({ at, state: {} }); }
    return out.sort((a, b) => a.at - b.at);
  },
  relevantNow(ctx) { const h = new Date(ctx.now).getHours(); return (h >= EVENING || h < TURN) && doneOf(ctx).length < N; },
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, xl = f === "extraLarge", done = doneOf(ctx), n = done.length, all = n === N;
    const today = dayOf(key(ctx.now, ctx.timeZone)), earned = opensFor(n / N), limit = opensOn(ctx, today - 1, today, n) ?? MAX;
    const hero = size => t(earned + " раз", size, "bold", { color: LIME, contentTransition: "numericText", accentable: true });
    const verdict = font => t(all ? "Всё выполнено" : "Пропуск −2", font, "semibold", { color: all ? LIME : MUTED });
    const tap = (x, on, label) => Button({ action: "toggle", args: { id: x.id, on: !on } }, label);

    // small: what tomorrow brings, the next clause with Done, and Undo of the last tick
    if (f === "small") { const next = TASKS.find(x => !done.includes(x.id)), last = TASKS.find(x => x.id === done[n - 1]);
      return VStack({ ...root, align: "leading", spacing: 0, padding: { horizontal: 4, top: 4 } },
        VStack({ align: "leading", spacing: 2 }, second("Инста завтра"), hero(28)), Spacer({ minLength: 0 }),
        t(next ? next.name : "Всё выполнено", 15, "semibold", { color: next ? INK : LIME, padding: { bottom: 8 } }),
        HStack({ spacing: 8, margin: { horizontal: -4 } },
          next ? main("Готово", "toggle", { id: next.id, on: true }, { maxWidth: "infinity", height: 36, padding: { horizontal: 12 } }) : quiet("Отмена", "toggle", { id: last.id, on: false }, { maxWidth: "infinity", height: 36 }),
          Button({ action: "toggle", args: { id: (last ?? TASKS[0]).id, on: false }, hidden: !last || !next }, Icon("arrow-bend-up-left", { label: "Отменить", font: 17, color: GRAY, width: 32, height: 36 })))); }

    // a clause: number, name, box
    const row = (x, k, h, two) => { const on = done.includes(x.id);
      return tap(x, on, HStack({ spacing: 8, height: h, maxWidth: "infinity" },
        t(String(k + 1), 15, "semibold", { color: LIME, width: 16, frameAlign: "leading" }),
        VStack({ align: "leading", spacing: 6, ...LEFT }, t(x.name, 15, "semibold", { color: on ? MUTED : INK }), two ? second(on ? "Сделано" : "Пропуск −2", 15) : null),
        Icon(on ? "check-square" : "square", { font: 20, weight: "semibold", ...(on ? { style: "fill" } : {}), color: on ? LIME : GRAY, label: on ? "Сделано" : "Не сделано" }))); };
    const clauses = h => List({ id: "clauses", spacing: 0 }, TASKS.map((x, k) => row(x, k, h, f !== "medium")));

    if (f === "medium") return HStack({ ...root, spacing: 16, align: "top" },
      VStack({ align: "leading", spacing: 0, width: 132, maxHeight: "infinity" },
        VStack({ align: "leading", spacing: 2 }, second("Инста завтра"), hero(34)), Spacer({ minLength: 0 }),
        VStack({ align: "leading", spacing: 4 }, second("Сегодня: " + limit + " раз", 13), verdict(13))),
      clauses(Math.floor((H - 40) / N)));

    // large and extraLarge: the hero, the days as bars, the clauses
    const h = xl ? 56 : 46, top = H - 40 - N * h, w = W - 40, span = xl ? 28 : 14, gap = xl ? 4 : 6, cw = (w - gap * (span - 1)) / span, barH = xl ? 72 : 40;
    const since = ctx.state.since ? dayOf(ctx.state.since) : today, first = Math.min(today, Math.max(since, today - span + 1));
    const bar = d => { const v = opensOn(ctx, d, today, n), size = { width: cw, height: barH };
      if (v === null) return Rectangle({ fill: "clear", ...size });
      const fill = d === today ? LIME : v === undefined ? { color: INK, opacity: 0.15 } : v === MAX ? INK : { color: INK, opacity: 0.45 };
      return ZStack({ align: "bottom", ...size }, Capsule({ fill, width: cw, height: v ? Math.max(cw, v / MAX * barH) : cw })); };
    const date = d => sayDay(d, "ru", { day: "numeric", month: "short" });
    const history = VStack({ align: "leading", spacing: 6, maxWidth: "infinity" },
      HStack(second("Входы по дням", 13), Spacer(), second(date(first) + " – " + date(first + span - 1), 13, { color: MUTED })),
      HStack({ spacing: gap, align: "bottom" }, Array.from({ length: span }, (_, i) => bar(first + i))));
    const head = VStack({ align: "leading", spacing: 6 }, VStack({ align: "leading", spacing: 2 }, second("Инстаграм завтра"), hero(34)), second("Сегодня в Opal: " + limit + " раз"));
    let rules = null;
    if (xl) {
      const st = streak(d => (d === today ? all || undefined : ctx.state.log[iso(d)] === 1), today);
      rules = VStack({ align: "leading", spacing: 6, maxWidth: "infinity" },
        HStack(second("Условия"), Spacer(), second("Подряд на 10: " + ru(st, ["день", "дня", "дней"]))),
        HStack({ spacing: 8 }, Array.from({ length: N + 1 }, (_, i) => N - i).map(k => VStack({ align: "leading", spacing: 8, maxWidth: "infinity" },
          t(opensFor(k / N) + " раз", 15, "semibold", { color: k === n ? LIME : INK }), second(k + " из " + N, 13)))));
    }
    return VStack({ ...root, align: "leading", spacing: 0 },
      VStack({ align: "leading", spacing: 0, height: top }, head, Spacer({ minLength: 16 }), history, Spacer({ minLength: 16 }), rules, xl ? Spacer({ minLength: 16 }) : null),
      clauses(h));
  },
};
