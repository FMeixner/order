/* Achsen-Bausteine (1.53): ein festes Icon und eine feste Farbe je Achse, überall gleich — Heute, Almanach, Stand, Jahr. */
import type { AxisId } from "../types";
import { AXIS_ORDER, type AxisShares } from "../engine/axes";

export const AXIS_META: Record<AxisId, { name: string; d: string }> = {
  muskel: { name: "Muskel", d: "M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12" },
  kraft: { name: "Kraft", d: "M4 20h16M7 20V12M12 20V4M17 20V9" },
  schnellkraft: { name: "Schnellkraft", d: "M13 2L4 14h7l-1 8 9-12h-7z" },
  kondition: { name: "Kondition", d: "M3 12h4l2-6 4 12 2-6h6" },
  ausdauer: { name: "Ausdauer", d: "M2 12c3-6 6-6 9 0s6 6 9 0" },
  skill: { name: "Skill", d: "M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5l-5.3 2.9 1.2-6L3.4 9.3l6-.7z" },
  beweglichkeit: { name: "Beweglichkeit", d: "M5 19C5 11 11 5 19 5" },
  ruhe: { name: "Ruhe", d: "M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z" },
};
export const axisColor = (a: AxisId) => `var(--ax-${a})`;

/** Welche Achse ein Test misst */
const TEST_AXIS: Record<string, AxisId> = {
  "t-broad": "schnellkraft", "t-sprint30": "schnellkraft", "t-highjump": "schnellkraft", "t-medball": "schnellkraft", "t-agility": "schnellkraft",
  "t-burpees": "kondition", "t-row500": "kondition", "t-row2k": "ausdauer", "t-hr10": "ausdauer", "t-cooper": "ausdauer", "t-rhr": "ausdauer",
};
export const axisOfTest = (id: string): AxisId | undefined => TEST_AXIS[id];

export function AxisIcon({ id, size = 16, muted }: { id: AxisId; size?: number; muted?: boolean }) {
  return (
    <svg className="ax-ico" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={muted ? "var(--faint)" : axisColor(id)} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={AXIS_META[id].name}>
      <title>{AXIS_META[id].name}</title><path d={AXIS_META[id].d} />
    </svg>
  );
}

/** Icon-Kacheln der Achsen einer Einheit */
export function AxisChips({ axes }: { axes: AxisId[] }) {
  if (!axes.length) return null;
  return <span className="ax-chips">{axes.map((a) => <span key={a} className="ax-chip" style={{ ["--k" as string]: axisColor(a) }}><AxisIcon id={a} size={15} /></span>)}</span>;
}

const label = (p: AxisShares) => AXIS_ORDER.filter((a) => p[a] > 0).map((a) => `${AXIS_META[a].name} ${p[a]} %`).join(", ");

/** Profil als acht Balken mit Icon darunter (Almanach) */
export function AxisBars({ profile, height = 44 }: { profile: AxisShares; height?: number }) {
  return (
    <div className="ax-bars" role="img" aria-label={label(profile)} title={label(profile)}>
      {AXIS_ORDER.map((a) => (
        <div key={a} className="ax-bar">
          <div className="ax-fill" style={{ height: Math.max(3, Math.round((profile[a] / 100) * height)), background: profile[a] > 0 ? axisColor(a) : undefined }} />
          <AxisIcon id={a} size={11} muted={profile[a] < 10} />
        </div>
      ))}
    </div>
  );
}

/** Profil als schmales Farbband (Jahr, Phasen) */
export function AxisBand({ profile, tall }: { profile: AxisShares; tall?: boolean }) {
  const parts = AXIS_ORDER.filter((a) => profile[a] > 0);
  const tot = parts.reduce((t, a) => t + profile[a], 0) || 1;
  return (
    <div className={`ax-band${tall ? " tall" : ""}`} role="img" aria-label={label(profile)} title={label(profile)}>
      {parts.map((a) => <span key={a} style={{ width: `${(profile[a] / tot) * 100}%`, background: axisColor(a) }} />)}
    </div>
  );
}

/** Legende zum Farbband */
export function AxisLegend({ profile }: { profile: AxisShares }) {
  return <div className="ax-legend">{AXIS_ORDER.filter((a) => profile[a] >= 3).map((a) => <span key={a}><i style={{ background: axisColor(a) }} />{AXIS_META[a].name} {profile[a]} %</span>)}</div>;
}
