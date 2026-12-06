// The app's own icon set: drawn on a 24×24 grid, one stroke weight, round caps
// and joins, so every icon looks like part of the same family.

import Svg, { Circle, Path, Rect } from "react-native-svg";

type Shape = { d?: string[]; rects?: { x: number; y: number; w: number; h: number; r: number }[]; circles?: { cx: number; cy: number; r: number }[] };

const ICONS = {
  home: { d: ["M4 10.4 12 4l8 6.4V19a1 1 0 0 1-1 1h-4.25v-5.5h-5.5V20H5a1 1 0 0 1-1-1z"] },
  cards: {
    d: ["M9 7.5V6.6a2.1 2.1 0 0 1 2.1-2.1h6.3a2.1 2.1 0 0 1 2.1 2.1v8.8a2.1 2.1 0 0 1-2.1 2.1H16"],
    rects: [{ x: 4.5, y: 7.5, w: 11.5, h: 12.5, r: 2.4 }],
  },
  book: {
    d: [
      "M12 6.6C10.4 5.3 8.1 4.8 4 5v13.2c4.1-.2 6.4.3 8 1.6 1.6-1.3 3.9-1.8 8-1.6V5c-4.1-.2-6.4.3-8 1.6z",
      "M12 6.6v13.2",
    ],
  },
  bolt: { d: ["M13.2 3 5.5 13.4h6L10.8 21l7.7-10.4h-6z"] },
  user: { d: ["M5 20c.9-3.4 3.7-5.4 7-5.4s6.1 2 7 5.4"], circles: [{ cx: 12, cy: 8.5, r: 3.6 }] },
  flame: {
    d: [
      "M12 21c-3.7 0-6.2-2.6-6.2-6 0-2.4 1.2-4 2.5-5.3.4 1 1 1.8 1.9 2.3.1-3.4 1.3-6.3 3.7-8.5.3 3 1.9 4.8 3.2 6.6.9 1.3 1.1 2.6 1.1 4.9 0 3.4-2.5 6-6.2 6z",
    ],
  },
  check: { d: ["M5.5 12.6 9.8 17 18.5 7.5"] },
  lock: { d: ["M8.5 10.5V8.2a3.5 3.5 0 0 1 7 0v2.3"], rects: [{ x: 5.5, y: 10.5, w: 13, h: 10, r: 2.5 }] },
  cup: {
    d: ["M5 9.5h11v4.3a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z", "M16 11h1.4a2.4 2.4 0 0 1 0 4.8H16", "M9 3.8v2.4", "M12.5 3.8v2.4"],
  },
  alert: { d: ["M10.3 4.9 3.6 17.2A1.9 1.9 0 0 0 5.3 20h13.4a1.9 1.9 0 0 0 1.7-2.8L13.7 4.9a1.9 1.9 0 0 0-3.4 0z", "M12 9.5v4", "M12 16.6v.1"] },
  chevronRight: { d: ["M9.5 5.5 16 12l-6.5 6.5"] },
  chevronLeft: { d: ["M14.5 5.5 8 12l6.5 6.5"] },
  sparkle: { d: ["M12 3.5 13.9 9l5.6 2-5.6 2-1.9 5.5-1.9-5.5-5.6-2 5.6-2z"] },
  bell: { d: ["M6.2 16.5v-5.2a5.8 5.8 0 0 1 11.6 0v5.2l1.6 2H4.6z", "M10 20.8a2.1 2.1 0 0 0 4 0"] },
  shield: { d: ["M12 3.5 19 6v5.6c0 4.3-2.9 7.6-7 8.9-4.1-1.3-7-4.6-7-8.9V6z", "M9.2 12.1l2 2 3.7-4"] },
  doc: { d: ["M14 3.5H7.5a1.5 1.5 0 0 0-1.5 1.5v14a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 18 19V7.5z", "M14 3.5v4h4", "M9 12.5h6", "M9 16h4"] },
  logout: { d: ["M14 4h3.5A1.5 1.5 0 0 1 19 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14", "M10 8l-4 4 4 4", "M6.5 12H15"] },
  trash: { d: ["M4.5 7h15", "M9.5 7V5.2a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V7", "M6.5 7l.9 11.6a1.5 1.5 0 0 0 1.5 1.4h6.2a1.5 1.5 0 0 0 1.5-1.4L17.5 7"] },
  trophy: {
    d: [
      "M8 4.5h8v5.3a4 4 0 0 1-8 0z",
      "M8 6.5H5.5v.8a3 3 0 0 0 2.7 3",
      "M16 6.5h2.5v.8a3 3 0 0 1-2.7 3",
      "M12 13.8v3.4",
      "M8.5 20h7",
      "M10 20v-1.3a1.5 1.5 0 0 1 1.5-1.5h1a1.5 1.5 0 0 1 1.5 1.5V20",
    ],
  },
  speaker: {
    d: ["M4.5 9.5h3l4.5-4v13l-4.5-4h-3a.5.5 0 0 1-.5-.5v-4a.5.5 0 0 1 .5-.5z", "M15.5 9a4.2 4.2 0 0 1 0 6", "M18 6.5a7.8 7.8 0 0 1 0 11"],
  },
  close: { d: ["M6.5 6.5l11 11", "M17.5 6.5l-11 11"] },
  clock: { d: ["M12 7.5V12l3 2"], circles: [{ cx: 12, cy: 12, r: 8 }] },
  mail: { d: ["M4.5 8 12 13l7.5-5"], rects: [{ x: 3.5, y: 5.5, w: 17, h: 13, r: 2.5 }] },
  key: { d: ["M10.9 13.1 19 5", "M16.2 7.8l2.3 2.3", "M14 10l1.8 1.8"], circles: [{ cx: 7.8, cy: 16.2, r: 3.3 }] },
  eye: { d: ["M2.8 12s3.4-6.3 9.2-6.3 9.2 6.3 9.2 6.3-3.4 6.3-9.2 6.3S2.8 12 2.8 12z"], circles: [{ cx: 12, cy: 12, r: 2.8 }] },
  eyeOff: {
    d: [
      "M4 4l16 16",
      "M9.9 5.9A9.6 9.6 0 0 1 12 5.7c5.8 0 9.2 6.3 9.2 6.3a16.5 16.5 0 0 1-2.6 3.4",
      "M6.6 7.4A16 16 0 0 0 2.8 12s3.4 6.3 9.2 6.3a9 9 0 0 0 4.5-1.2",
      "M10 10.1a2.8 2.8 0 0 0 3.9 3.9",
    ],
  },
  chat: { d: ["M5.5 5h13A1.5 1.5 0 0 1 20 6.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4.5 3.5V17h0A1.5 1.5 0 0 1 4 15.5v-9A1.5 1.5 0 0 1 5.5 5z", "M8.5 10h7", "M8.5 13h4.5"] },
  arrowRight: { d: ["M5 12h14", "M13 6l6 6-6 6"] },
  replay: { d: ["M4.5 12a7.5 7.5 0 1 0 2.2-5.3", "M4.5 4.5v3.8h3.8"] },
} satisfies Record<string, Shape>;

export type IconName = keyof typeof ICONS;

export function Icon({
  name,
  size = 24,
  color,
  strokeWidth = 1.8,
}: {
  name: IconName;
  size?: number;
  color: string;
  strokeWidth?: number;
}) {
  const shape: Shape = ICONS[name];
  const stroke = { stroke: color, strokeWidth, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden importantForAccessibility="no">
      {shape.d?.map((d) => <Path key={d} d={d} {...stroke} />)}
      {shape.rects?.map((r) => <Rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height={r.h} rx={r.r} {...stroke} />)}
      {shape.circles?.map((c) => <Circle key={`${c.cx}-${c.cy}`} cx={c.cx} cy={c.cy} r={c.r} {...stroke} />)}
    </Svg>
  );
}

/** An icon on a soft rounded tile (list items, headers). */
export function IconTile({
  name,
  color,
  background,
  size = 44,
}: {
  name: IconName;
  color: string;
  background: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} accessibilityElementsHidden importantForAccessibility="no">
      <Rect x={0} y={0} width={size} height={size} rx={size * 0.3} fill={background} />
      <Svg x={(size - size * 0.5) / 2} y={(size - size * 0.5) / 2} width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24">
        {(ICONS[name] as Shape).d?.map((d) => (
          <Path key={d} d={d} stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        ))}
        {(ICONS[name] as Shape).rects?.map((r) => (
          <Rect key={`${r.x}-${r.y}`} x={r.x} y={r.y} width={r.w} height={r.h} rx={r.r} stroke={color} strokeWidth={2} fill="none" />
        ))}
        {(ICONS[name] as Shape).circles?.map((c) => (
          <Circle key={`${c.cx}-${c.cy}`} cx={c.cx} cy={c.cy} r={c.r} stroke={color} strokeWidth={2} fill="none" />
        ))}
      </Svg>
    </Svg>
  );
}
