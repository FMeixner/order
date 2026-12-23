// Prüft alle Daten in /data. Läuft mit `npm run validate` und in der CI.
// Meldet Fehler (Build bricht ab) und Hinweise (nur Ausgabe).
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { explosiveViolations, KNOWN as KNOWN_EXPLOSIVE } from "./explosive.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "data");
const read = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));

const errors = [];
const warns = [];
const err = (f, m) => errors.push(`${f}: ${m}`);
const warn = (f, m) => warns.push(`${f}: ${m}`);

const exercises = read("exercises.json");
const beasts = read("beasts.json");
const correctives = read("modules/correctives.json").lists;
// String-Einträge referenzieren einen vorhandenen Drill; exerciseRef verweist auf den Exercise-Katalog.
// So fällt in src/data.ts keine Referenz still heraus und Name/Techniktext bleiben eindeutig.
{
  const drillIds = new Set(Object.values(correctives).flat().filter((d) => d && typeof d === "object" && d.id).map((d) => d.id));
  for (const [list, entries] of Object.entries(correctives)) for (const d of entries) {
    const where = `modules/correctives.json ${list}`;
    if (typeof d === "string") {
      if (!drillIds.has(d)) err(where, `Drill-Referenz "${d}" fehlt`);
    } else if (!d || typeof d !== "object") err(where, `Ungültiger Listeneintrag ${JSON.stringify(d)}`);
    else if (d.exerciseRef && !exercises[d.exerciseRef]) err(where, `${d.id || "Drill"}: exerciseRef "${d.exerciseRef}" fehlt in exercises.json`);
  }
}
const dm = read("modules/sword.json").variants;
const lsv = read("modules/longsword.json").variants;
const sbv = read("modules/staff.json").variants;
/** Waffen-Module mit Lernweg: Modulkennung → Varianten */
const WEAPONS = { sword: dm, longsword: lsv, stab: sbv };
const flows = read("modules/flows.json").variants;
const runs = read("modules/runs.json");
const calls = read("modules/calls.json").variants;
const sharpen = read("modules/sharpen.json").domains;
for (const [k, d] of Object.entries(sharpen)) {
  if (!d.name || !["start", "end"].includes(d.place) || !["all", 1, 2].includes(d.days) || !d.drills?.length) err("sharpen.json", `${k}: name, place (start/end), days (all/1/2) und drills nötig`);
  for (const x of d.drills ?? []) if (!x.id || !x.name || !["reps", "hold"].includes(x.mode) || !(x.value > 0) || (x.mode === "reps" && !x.rep_s)) err("sharpen.json", `${k}/${x.id}: id, name, mode, value und bei reps rep_s nötig`);
}
for (const [v, fl] of Object.entries(flows)) {
  if (!fl.name) err("flows.json", `${v}: name fehlt`);
  for (const d of fl.drills) {
    if (!d.id || !d.name || !["reps", "hold"].includes(d.mode) || !(d.value > 0)) err("flows.json", `${v}/${d.id}: id, name, mode (reps/hold) und value nötig`);
    if (d.mode === "reps" && !d.rep_s) err("flows.json", `${v}/${d.id}: rep_s fehlt (Sekunden pro Wiederholung)`);
  }
}
const beastIds = new Set(beasts.map((b) => b.id));
const skillsFile = read("modules/skills.json");
const groupIds = new Set(skillsFile.groups.map((g) => g.id));
for (const sk of skillsFile.skills) {
  const w = `skills.json ${sk.id}`;
  if (!groupIds.has(sk.group)) err(w, `Gruppe "${sk.group}" fehlt`);
  for (const n of [...sk.exercises, ...(sk.start ?? [])]) if (!exercises[n]) err(w, `"${n}" fehlt in exercises.json`);
  for (const [from, list] of Object.entries(sk.regress)) {
    if (!sk.exercises.includes(from)) err(w, `regress für "${from}", die Übung steht nicht in exercises`);
    for (const n of list) if (!exercises[n]) err(w, `Ersatz "${n}" fehlt in exercises.json`);
  }
  try { new RegExp(sk.beast, "i"); } catch { err(w, "beast ist kein gültiger Suchausdruck"); }
}
// Waffen-Lernwege (Messer, Langschwert, Stab): Stufen mit Variante und Skill (außer der ersten), Varianten des Lernwegs vorhanden
{
  const skillIds = new Set(skillsFile.skills.map((s) => s.id));
  for (const [file, mod, variants] of [["modules/sword.json", read("modules/sword.json"), dm], ["modules/longsword.json", read("modules/longsword.json"), lsv], ["modules/staff.json", read("modules/staff.json"), sbv]]) {
    mod.levels.forEach((l, i) => {
      if (!variants[l.variant]) err(`${file} levels`, `Stufe ${l.name}: Variante ${l.variant} fehlt`);
      if (i > 0 && !skillIds.has(l.skill)) err(`${file} levels`, `Stufe ${l.name}: Skill ${l.skill} fehlt in skills.json`);
      for (const d of l.echo ?? [])
        if (!d.id || !d.name || !["reps", "hold", "activity"].includes(d.mode) || !(d.value > 0)) err(`${file} levels`, `Echo von ${l.name}: ${d.id || "ohne Id"} braucht id, name, mode (reps/hold/activity) und value`);
    });
    for (const v of mod.leveled) if (!variants[v]) err(`${file} leveled`, `Variante ${v} fehlt`);
  }
}
const swaps = read("modules/swaps.json").groups;
for (const [g, members] of Object.entries(swaps)) {
  for (const m of members) if (!exercises[m]) err("swaps.json", `Gruppe "${g}": "${m}" fehlt in exercises.json`);
  if (new Set(members).size !== members.length) err("swaps.json", `Gruppe "${g}" enthält doppelte Übungen`);
}
const normsFile = read("modules/norms.json");
// Auch zurückgezogene Tests (1.47, „retired“): Normen, Päckchen und alte Testwochen beziehen sich weiter auf sie
const allTests = (() => { const tw = read("modules/testweek.json"); return [...tw.cups.flatMap((c) => c.tests), ...(tw.retired ?? []), ...(tw.messpunkte ?? [])]; })();
const testIds = new Set(allTests.map((t) => t.id));
const testVariants = Object.fromEntries(allTests.map((t) => [t.id, (t.variants ?? []).map((v) => v.id)]));
for (const n of normsFile.norms) {
  const where = `norms.json ${n.test}${n.variant ? "/" + n.variant : ""}`;
  // Abgeleitete Größen ohne eigenen Test (1.94): VO₂max aus 2k Rudern oder Cooper
  if (!testIds.has(n.test) && n.test !== "t-vo2max") err(where, "Test gibt es in testweek.json nicht");
  if (n.variant && !testVariants[n.test]?.includes(n.variant)) err(where, `Variante "${n.variant}" fehlt am Test`);
  if (!["m", "w"].includes(n.sex)) err(where, "sex muss m oder w sein");
  if (!Array.isArray(n.age) || n.age.length !== 2 || n.age[0] > n.age[1]) err(where, "age muss [von, bis] sein");
  if (!["A", "B"].includes(n.tier)) err(where, "tier muss A oder B sein");
  if (n.type === "pct" && !(n.anchors?.length >= 2)) err(where, "pct braucht mindestens zwei anchors");
  if (n.type === "bands" && n.bands?.length !== 3) err(where, "bands braucht drei Werte");
  if (n.type === "ms" && !(n.mean > 0 && n.sd > 0)) err(where, "ms braucht mean und sd");
  if (n.type === "cat" && !n.cats?.length) err(where, "cat braucht cats");
}
for (const d of normsFile.domains) for (const t of d.tests) if (!testIds.has(t)) err("norms.json", `Bereich ${d.id}: Test ${t} fehlt in testweek.json`);
const guided = read("modules/guided.json").map;
for (const [free, gRaw] of Object.entries(guided)) {
  const g = typeof gRaw === "string" ? { to: gRaw } : gRaw;
  if (!exercises[free]) err("guided.json", `freie Übung "${free}" fehlt in exercises.json`);
  if (!g || typeof g !== "object" || !g.to) err("guided.json", `Eintrag "${free}": Ziel fehlt ({"to": …, "reps": …})`);
  else if (!exercises[g.to]) err("guided.json", `geführte Übung "${g.to}" fehlt in exercises.json`);
  else if (!["machine", "cable"].includes(exercises[g.to].equip)) err("guided.json", `"${g.to}" ist keine Maschine und kein Kabel`);
}

const EQUIPS = new Set(["barbell", "dumbbell", "kettlebell", "cable", "machine", "smith", "plate", "vest", "band", "bodyweight", "cardio", "skill", "sandbag", "none", "other"]);
const PROGS = new Set(["double", "weight", "reps", "hold", "minutes", "ladder", "topset", "none"]);
const TIERS = new Set(["gym", "home", "reise"]);
const CLASSES = new Set(["plage", "bestie", "ungeheuer", "uralte", "verfluchte"]);
const GOALS = new Set(["hypertrophy", "strength", "power", "speed", "conditioning", "endurance", "fatloss", "skill", "mobility", "wellbeing", "test"]);

for (const [name, e] of Object.entries(exercises)) {
  if (!EQUIPS.has(e.equip)) err("exercises.json", `${name}: unbekanntes equip "${e.equip}"`);
  for (const n of e.needs ?? []) if (!["bar", "rings", "bench", "rower", "bike", "medball", "box", "deficit", "dip", "wheel", "sword", "rope", "machines", "plates", "sling", "hang", "lowbar", "wall", "kbpair"].includes(n)) err("exercises.json", `${name}: unbekanntes needs "${n}"`);
  if ((e.needs ?? []).includes("rope") && !e.instead?.length) err("exercises.json", `${name}: braucht ein Seil, aber keinen Ersatz (instead)`);
  for (const x of e.instead ?? []) if (!exercises[x.name]) err("exercises.json", `${name}: Ersatz "${x.name}" fehlt`);
  if (e.axes) {
    const AX = ["muskel", "kraft", "schnellkraft", "kondition", "ausdauer", "skill", "beweglichkeit"];
    for (const a of Object.keys(e.axes)) if (!AX.includes(a)) err("exercises.json", `${name}: unbekannte Achse "${a}"`);
    const sum = Object.values(e.axes).reduce((t, v) => t + v, 0);
    if (Math.abs(sum - 1) > 0.01) err("exercises.json", `${name}: Achsen-Gewichte summieren sich auf ${sum}, nicht 1`);
  }
}
for (const b of beasts) {
  if (!b.id || !b.name || !b.rounds || !b.minutes) err("beasts.json", `unvollständig: ${JSON.stringify(b).slice(0, 60)}`);
  // Bestien können aus mehreren Einheiten bestehen (parts) — alle Fassungen prüfen
  for (const w of [b.work, ...(b.parts ?? []).map((x) => x.work)]) {
    const moves = String(w).split(" · ").map((x) => x.trim()).filter((x) => x && !/^rest\b/i.test(x));
    // Kuratierregel Sandsack: ein tragbares Gerät, eine Stelle
    if (b.equipment?.includes("sandbag") && moves.some((x) => !/sandbag/i.test(x))) err("beasts.json", `${b.id}: Sandsack-Bestie darf nur Sandsack-Übungen enthalten`);
    // Kuratierregel Halo: Kontrollübung, nichts für Zeitdruck — Halos gehören nicht in Bestien
    if (moves.some((x) => /halo/i.test(x))) err("beasts.json", `${b.id}: Halos gehören nicht in Bestien (Kontrollübung, kein Speed)`);
    // Kuratierregel Ground-to-Shoulder: alternierend links/rechts, Zahl je Runde gerade
    for (const x of moves) {
      if (!/ground-to-shoulder/i.test(x)) continue;
      for (const n of x.match(/\d+/g) ?? []) if (n % 2) err("beasts.json", `${b.id}: Ground-to-Shoulder braucht gerade Zahlen (alternierend links/rechts)`);
    }
  }
}

const poolData = read("modules/pools.json").pools;
const files = readdirSync(join(root, "orders")).filter((f) => f.endsWith(".json"));
const focusIds = new Set();
const allFoci = files.map((f) => [f, read(join("orders", f))]);
for (const [f, d] of allFoci) focusIds.add(d.id);

// Schätzwerte (1.33): Brücken und Körpergewichtsanteile in transfer.json
{
  const tr = read(join("modules", "transfer.json"));
  for (const b of tr.bridges ?? []) {
    if (!exercises[b.from]) err("transfer.json", `Brücke: Quelle "${b.from}" fehlt in exercises.json`);
    if (!tr.families[b.to]) err("transfer.json", `Brücke: Familie "${b.to}" gibt es nicht`);
    if (!(b.ratio > 0)) err("transfer.json", `Brücke ${b.from} → ${b.to}: ratio fehlt`);
  }
  for (const [n, v] of Object.entries(tr.bodyweight ?? {})) { if (!exercises[n]) err("transfer.json", `bodyweight: "${n}" fehlt in exercises.json`); if (!(v > 0 && v <= 1)) err("transfer.json", `bodyweight: Anteil ${n} muss zwischen 0 und 1 liegen`); }
  for (const f of Object.values(tr.families)) for (const n of Object.keys(f)) if (!exercises[n]) err("transfer.json", `"${n}" fehlt in exercises.json`);
}

// Explosives vor Ausdauer (1.32): kein Lauf-, Intervall- oder Bestienblock vor Sprung, Wurf oder Sprint — in allen Orden.
// Bekannte Fälle stehen in scripts/explosive.mjs (KNOWN) und warten auf die Entscheidung des Nutzers.
{
  const found = allFoci.flatMap(([, d]) => explosiveViolations(d).map((v) => `${d.id} | ${v.key}`));
  for (const v of found) if (!KNOWN_EXPLOSIVE.includes(v)) err("Explosives vor Ausdauer", v);
  for (const k of KNOWN_EXPLOSIVE) if (!found.includes(k)) err("Explosives vor Ausdauer", `bekannter Fall erledigt, aus KNOWN streichen: ${k}`);
  for (const k of KNOWN_EXPLOSIVE) warn("Explosives vor Ausdauer (bekannt, Nutzer fragen)", k);
}

for (const [f, d] of allFoci) {
  if (d.schema !== 1) err(f, "schema muss 1 sein");
  if (`${d.id}.json` !== f) err(f, `Dateiname passt nicht zur id "${d.id}"`);
  for (const k of ["name", "tagline", "description", "nutrition", "load_fit", "level", "session_min", "weeks", "week_4", "week_3", "roles", "goals"]) {
    if (d[k] === undefined) err(f, `Feld fehlt: ${k}`);
  }
  if (d.goals && !GOALS.has(d.goals.primary)) err(f, `unbekanntes Ziel ${d.goals.primary}`);
  for (const s of d.successors || []) if (!focusIds.has(s)) warn(f, `Nachfolger "${s}" existiert nicht`);
  for (const r of [...(d.week_4 || []), ...(d.week_3 || [])]) if (!d.roles[r]) err(f, `Rolle "${r}" fehlt in roles`);
  if (d.medley) for (const m of d.medley) if (!focusIds.has(m) || m === d.id) err(f, `medley: Orden "${m}" gibt es nicht`);
  if (!d.medley) if ((d.week_3 || []).length < 3) err(f, "week_3 braucht mindestens 3 Rollen");

  const slotIds = new Map();
  const checkSlot = (s, ctx) => {
    if (!s.id || !s.name) return err(f, `${ctx}: Slot ohne id oder name`);
    const prev = slotIds.get(s.id);
    if (prev && prev !== s.name) err(f, `${ctx}: Slot-ID ${s.id} doppelt mit anderer Übung (${prev} / ${s.name})`);
    slotIds.set(s.id, s.name);
    if (s.ranked) err(f, `${s.id}: ranked gehört nicht in Ordensdateien`);
    if (s.pool) {
      const po = poolData[s.pool];
      if (!po) err(f, `${s.id}: Pool "${s.pool}" unbekannt`);
      else if (!po.members.some((m) => m.name === s.name || (m.ladder ?? []).includes(s.name))) err(f, `${s.id}: "${s.name}" steht nicht im Pool ${s.pool}`);
    }
    if (s.prog && !PROGS.has(s.prog)) err(f, `${ctx} ${s.id}: unbekannte prog "${s.prog}"`);
    const names = [s.name, ...(s.chain ?? [])];
    if (s.chain && s.chain[0] !== s.name) err(f, `${ctx} ${s.id}: mechanischer Dropsatz beginnt mit ${s.name}`);
    for (const t of ["home", "reise"]) {
      const v = s[t];
      if (typeof v === "string") names.push(v);
      else if (v && typeof v === "object") { names.push(v.name); if (v.prog && !PROGS.has(v.prog)) err(f, `${s.id}.${t}: prog`); }
    }
    for (const l of s.ladder || []) names.push(l);
    if (s.prog === "ladder" && !(s.ladder && s.ladder.length >= 2)) err(f, `${s.id}: ladder braucht mindestens 2 Stufen`);
    for (const n of names) if (!exercises[n]) err(f, `${s.id}: Übung "${n}" fehlt in exercises.json`);
    const kind = s.kind || "strength";
    if (kind === "strength" && !(s.sets && s.reps)) err(f, `${s.id}: sets und reps fehlen`);
    if (kind === "hold" && !(s.sets && s.hold)) err(f, `${s.id}: hold braucht sets und hold`);
    if (kind === "timer" && !s.minutes) err(f, `${s.id}: timer braucht minutes`);
    if (kind === "interval" && !s.interval) err(f, `${s.id}: interval fehlt`);
  };

  // Hohe Alltagslast: Ersatzrollen müssen eine Rolle des Ordens ersetzen und werden geprüft wie jede Rolle
  const hl = Object.entries({ ...Object.fromEntries(Object.entries(d.high_load?.odd || {}).map(([k, v]) => [`${k} (hohe Last, ungerade)`, v])), ...Object.fromEntries(Object.entries(d.high_load?.even || {}).map(([k, v]) => [`${k} (hohe Last, gerade)`, v])) });
  for (const k of [...Object.keys(d.high_load?.odd || {}), ...Object.keys(d.high_load?.even || {})]) if (!d.roles[k]) err(f, `high_load: Rolle "${k}" fehlt in roles`);
  if (d.dose) for (const [ax, v] of Object.entries(d.dose)) if (!["muscle", "cardio"].includes(ax) || !["progress", "soft", "maintain"].includes(v)) err(f, `dose: ${ax}=${v} (Achse muscle/cardio, Modus progress/soft/maintain)`);
  for (const [rk, r] of [...Object.entries(d.roles || {}), ...hl]) {
    for (const x of r.skillDims ?? []) if (!["push", "pull", "legs", "control"].includes(x)) err(f, `${rk}: unbekannte skillDims "${x}"`);
    if ((r.skillDims ?? []).length > 2) err(f, `${rk}: höchstens zwei skillDims`);
    const ctx = `${rk}`;
    if (!TIERS.has(r.location)) err(f, `${ctx}: location muss gym, home oder reise sein`);
    for (const w of [...(r.warmup || []), ...(r.cooldown || [])]) if (w !== "auto" && !correctives[w]) err(f, `${ctx}: Liste "${w}" fehlt in correctives.json`);
    for (const b of r.blocks || []) {
      switch (b.type) {
        case "single": checkSlot(b.slot, ctx);
          if (b.slot.cluster && !(b.slot.cluster.size >= 1 && b.slot.cluster.rest > 0)) err(f, `${ctx}: Cluster braucht size ≥ 1 und rest > 0`);
          if (b.slot.finish) {
            const fin = b.slot.finish;
            if (!["myo", "drop", "mech"].includes(fin.kind)) err(f, `${ctx}: Satzende "${fin.kind}" unbekannt`);
            if (fin.kind === "mech") {
              if (!fin.chain || fin.chain.length < 2 || fin.chain[0] !== b.slot.name) err(f, `${ctx}: mechanischer Drop braucht eine Kette, die mit ${b.slot.name} beginnt`);
              for (const n of fin.chain || []) if (!exercises[n]) err(f, `${ctx}: Kette "${n}" fehlt in exercises.json`);
            }
          }
          break;
        case "superset": b.slots.forEach((s) => { checkSlot(s, ctx); }); for (const id of b.finisher?.pool || []) if (!beastIds.has(id)) err(f, `${ctx}: Finisher-Bestie ${id} unbekannt`);
          for (const c of b.finisher?.classes || []) if (!CLASSES.has(c)) err(f, `${ctx}: Klasse ${c} unbekannt`);
          // Im Studio nie zwei feste Geräte im Wechsel
          if (r.location === "gym" && !b.sameStation && b.slots.filter((s) => ["machine", "cable"].includes(exercises[s.name]?.equip)).length > 1) err(f, `${ctx}: Superset aus zwei Maschinen/Kabeln (${b.slots.map((s) => s.name).join(" + ")})`);
          // Stationslogik (2.1): Im Gym liegen Rack und Klimmzugstange weit auseinander
          if (r.location === "gym" && b.slots.some((s) => ["barbell", "smith"].includes(exercises[s.name]?.equip)) && b.slots.some((s) => /pull-up|chin-up|hanging|muscle-up/i.test(s.name))) err(f, `${ctx}: Rack und Stange im selben Superset (${b.slots.map((s) => s.name).join(" + ")})`);
          // Gleiche Satzzahl in allen Teilen (1.78): Kürzungen und Ausgleich behandeln Supersets nur im Ganzen
          if (new Set(b.slots.map((s) => s.sets ?? 3)).size > 1) err(f, `${ctx}: Superset mit ungleicher Satzzahl (${b.slots.map((s) => `${s.name} ${s.sets ?? 3}`).join(" + ")})`);
          break;
        case "contrast": checkSlot(b.heavy, ctx); checkSlot(b.explosive, ctx); break;
        case "module":
          if (b.module === "call" ? !calls[b.variant] : b.module === "run" ? !runs.pools[b.variant] : b.module === "flow" ? !flows[b.variant] : b.module === "sharpen" ? !sharpen[b.variant] : !WEAPONS[b.module] || !WEAPONS[b.module][b.variant]) err(f, `${ctx}: Modul-Variante ${b.module}/${b.variant} unbekannt`);
          if (b.fallback) checkSlot(b.fallback, ctx);
          if (b.fallbackFlow && !flows[b.fallbackFlow]) err(f, `${ctx}: Ersatz-Flow ${b.fallbackFlow} unbekannt`);
          break;
        case "beast":
          for (const id of b.pool || []) if (!beastIds.has(id)) err(f, `${ctx}: Bestie ${id} unbekannt`);
          for (const c of b.classes || []) if (!CLASSES.has(c)) err(f, `${ctx}: Klasse ${c} unbekannt`);
          if (!b.pool && !b.classes) err(f, `${ctx}: Bestie braucht pool oder classes`);
          if (b.alt) checkSlot(b.alt, ctx);
          break;
        default: err(f, `${ctx}: unbekannter Blocktyp ${b.type}`);
      }
    }
  }
}

// Erzähler: jede Orden-Datei braucht eine Szene, jede Szene Inhalt, keine unbekannten Platzhalter
{
  const f = "narrative/generic.json";
  const pack = read(f);
  const tokens = new Set(["held", "sie", "ihn", "ihm", "ihr", "die", "in", "feind", "feind_dat", "feind_akk", "feind_gen", "desc", "weak", "fp", "ort", "schar", "bestie", "bestie_zwei", "n", "von", "stellen", "mal", "beiname", "vorsieg", "vorfeind_akk", "vorfeind_dat", "klinge", "motiv", "tell"]);
  const check = (ctx, t) => {
    for (const m of t.matchAll(/\{([A-Za-z_]+)\}/g)) if (!tokens.has(m[1][0].toLowerCase() + m[1].slice(1))) err(f, `${ctx}: unbekannter Platzhalter {${m[1]}}`);
  };
  if (!pack.scenes[pack.default]) err(f, `Standard-Szene "${pack.default}" fehlt`);
  for (const [, fo] of allFoci) if (!pack.orders[fo.id]) warn(f, `Orden ${fo.id} hat keine Szene, nimmt "${pack.default}"`);
  for (const [o, sc] of Object.entries(pack.orders)) if (!pack.scenes[sc]) err(f, `Orden ${o}: Szene "${sc}" fehlt`);
  for (const [id, sc] of Object.entries(pack.scenes)) {
    for (const k of ["setting", "foes", "schar", "epithets"]) if (!sc[k]?.length) err(f, `Szene ${id}: ${k} leer`);
    for (const fo of sc.foes ?? []) if (!fo.nom || !fo.dat || !fo.akk || !["er", "sie"].includes(fo.pro) || !pack.weak[fo.weak]) err(f, `Szene ${id}: Widersacher ${fo.nom} unvollständig`);
    [...sc.setting, ...sc.epithets].forEach((t, i) => check(`${id}/${i}`, t));
  }
  for (const [k, list] of Object.entries(pack.tables)) { if (!list.length) err(f, `Tabelle ${k} leer`); list.forEach((t, i) => check(`${k}/${i}`, t)); }
}

// Umrechnung zwischen verwandten Übungen: jede Übung existiert, steht in genau einer Familie, Verhältnis > 0
{
  const tr = read("modules/transfer.json");
  const seen = new Set();
  for (const [fam, m] of Object.entries(tr.families)) for (const [n, v] of Object.entries(m)) {
    if (!exercises[n]) err("transfer.json", `${fam}: Übung „${n}“ fehlt in exercises.json`);
    if (!(v > 0)) err("transfer.json", `${fam}/${n}: Verhältnis muss größer als 0 sein`);
    if (seen.has(n)) err("transfer.json", `„${n}“ steht in zwei Familien`);
    seen.add(n);
  }
  if (!(tr.discount > 0 && tr.discount <= 1)) err("transfer.json", "discount zwischen 0 und 1");
}

// Päckchengrößen: Regeln gültig, drei Werte je Niveau, Familien mit bekanntem Test
{
  const pk = read("modules/packets.json");
  for (const [rx, v] of pk.rules) { try { new RegExp(rx, "i"); } catch { err("packets.json", `Regel ${rx}: kein gültiger Ausdruck`); } if (!Array.isArray(v) || v.length !== 3 || v.some((x) => !(x >= 1))) err("packets.json", `Regel ${rx}: drei Werte ≥ 1`); }
  for (const [k, fam] of Object.entries(pk.families)) if (!testIds.has(fam.test)) err("packets.json", `Familie ${k}: Test ${fam.test} fehlt`);
}

// Reps for Time (2.0): drei Stufen je Gruppe, Übungen im Katalog
{
  for (const g of read("modules/rft.json").groups) {
    if (g.levels.length !== 3) err("rft.json", `${g.id}: braucht drei Stufen`);
    for (const x of g.levels.flat()) if (!exercises[x.name]) err("rft.json", `${g.id}: "${x.name}" fehlt in exercises.json`);
  }
}

// Pools (Pool-Slots, Paket 1): Mitglieder im Katalog, Merkmale vollständig, Pool-Name eindeutig
{
  const pools = read("modules/pools.json").pools;
  for (const [id, p] of Object.entries(pools)) {
    for (const g of p.from ?? []) if (!swaps[g]) err("pools.json", `Pool ${id}: Tauschgruppe "${g}" fehlt`);
    const names = p.members.map((m) => m.name);
    if (new Set(names).size !== names.length) err("pools.json", `Pool ${id}: doppelte Übungen`);
    for (const m of p.members) {
      if (!exercises[m.name]) err("pools.json", `Pool ${id}: "${m.name}" fehlt in exercises.json`);
      for (const n of [...(m.ladder ?? []), ...(m.need ? [m.need.name] : [])]) if (!exercises[n]) err("pools.json", `Pool ${id}: "${n}" (Leiter oder Voraussetzung von ${m.name}) fehlt in exercises.json`);
      if (m.ladder && !m.ladder.includes(m.name)) err("pools.json", `Pool ${id}: Leiter von ${m.name} enthält die Übung nicht`);
      for (const a of m.also ?? []) if (!pools[a] || a === id) err("pools.json", `Pool ${id}: Nebenpool "${a}" von ${m.name} unbekannt`);
      if (![1, 2, 3].includes(m.stretch) || typeof m.bilateral !== "boolean" || !m.group) err("pools.json", `Pool ${id}: "${m.name}" ohne vollständige Merkmale`);
    }
  }
}

for (const w of warns) console.log("Hinweis:", w);
if (errors.length) {
  for (const e of errors) console.error("Fehler:", e);
  console.error(`\n${errors.length} Fehler in den Daten.`);
  process.exit(1);
}
console.log(`Daten ok: ${allFoci.length} Orden, ${Object.keys(exercises).length} Übungen, ${beasts.length} Bestien.`);
