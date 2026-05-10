"use client";

/**
 * JaguarIPace — top-down silhouette of the Waymo Jaguar I-PACE.
 *
 * Hand-authored SVG path. The geometry is intentional: longer cabin profile
 * with the LiDAR dome at the leading edge (the rotating drum on a real
 * Waymo I-PACE sits just above the windshield). Corner sensor pucks at the
 * four corners. Tiny side mirrors mid-cabin.
 *
 * The component renders within an existing <svg>; pass `transform` to
 * position+rotate. Default points "up" (heading 0° = North). Apply
 * `rotate(heading deg, cx, cy)` from the parent.
 *
 * Color comes from `fill` on the body; the LiDAR drum + corner pucks
 * use a slightly brighter shade so the sensor array reads as a separate
 * silhouette element.
 */

interface Props {
  x: number;
  y: number;
  rotation?: number;
  fill: string;
  stroke?: string;
  scale?: number;
  opacity?: number;
}

export function JaguarIPace({
  x,
  y,
  rotation = 0,
  fill,
  stroke,
  scale = 1,
  opacity = 1,
}: Props) {
  // Body is roughly 8 units wide × 16 units tall. Centered at (0, 0).
  // The leading edge (windshield + LiDAR dome) points up.
  const W = 8;
  const H = 16;

  return (
    <g
      transform={`translate(${x} ${y}) rotate(${rotation}) scale(${scale})`}
      opacity={opacity}
    >
      {/* shadow */}
      <ellipse cx={0} cy={1} rx={W / 2 + 1} ry={H / 2 + 1} fill="rgba(0,0,0,0.45)" />

      {/* body — rounded rectangle with a slight tapered nose */}
      <path
        d={`
          M ${-W / 2 + 1.4} ${-H / 2}
          L ${W / 2 - 1.4} ${-H / 2}
          C ${W / 2} ${-H / 2 + 0.5}, ${W / 2} ${-H / 2 + 1.5}, ${W / 2} ${-H / 2 + 3}
          L ${W / 2} ${H / 2 - 1.5}
          C ${W / 2} ${H / 2}, ${W / 2 - 0.5} ${H / 2}, ${W / 2 - 1.5} ${H / 2}
          L ${-W / 2 + 1.5} ${H / 2}
          C ${-W / 2 + 0.5} ${H / 2}, ${-W / 2} ${H / 2}, ${-W / 2} ${H / 2 - 1.5}
          L ${-W / 2} ${-H / 2 + 3}
          C ${-W / 2} ${-H / 2 + 1.5}, ${-W / 2} ${-H / 2 + 0.5}, ${-W / 2 + 1.4} ${-H / 2}
          Z
        `}
        fill={fill}
        stroke={stroke ?? "rgba(0,0,0,0.65)"}
        strokeWidth={0.6}
      />

      {/* greenhouse / windshield — slightly inset, brighter */}
      <path
        d={`
          M ${-W / 2 + 1.6} ${-H / 2 + 3}
          L ${W / 2 - 1.6} ${-H / 2 + 3}
          L ${W / 2 - 2.0} ${-H / 2 + 8}
          L ${-W / 2 + 2.0} ${-H / 2 + 8}
          Z
        `}
        fill="rgba(255,255,255,0.10)"
      />
      <path
        d={`
          M ${-W / 2 + 1.8} ${-H / 2 + 9}
          L ${W / 2 - 1.8} ${-H / 2 + 9}
          L ${W / 2 - 1.8} ${H / 2 - 2.5}
          L ${-W / 2 + 1.8} ${H / 2 - 2.5}
          Z
        `}
        fill="rgba(255,255,255,0.06)"
      />

      {/* LiDAR drum — the giveaway that this is a Waymo */}
      <circle cx={0} cy={-H / 2 + 1.6} r={1.6} fill="rgba(0,0,0,0.85)" stroke={fill} strokeWidth={0.4} />
      <circle cx={0} cy={-H / 2 + 1.6} r={0.7} fill={fill} opacity={0.9} />

      {/* corner sensor pucks */}
      <circle cx={-W / 2 + 0.6} cy={-H / 2 + 0.8} r={0.5} fill="rgba(0,0,0,0.85)" />
      <circle cx={W / 2 - 0.6}  cy={-H / 2 + 0.8} r={0.5} fill="rgba(0,0,0,0.85)" />
      <circle cx={-W / 2 + 0.6} cy={H / 2 - 0.8}  r={0.45} fill="rgba(0,0,0,0.85)" />
      <circle cx={W / 2 - 0.6}  cy={H / 2 - 0.8}  r={0.45} fill="rgba(0,0,0,0.85)" />

      {/* side mirrors */}
      <rect x={-W / 2 - 0.6} y={-H / 2 + 4.2} width={0.6} height={1} fill={fill} stroke="rgba(0,0,0,0.6)" strokeWidth={0.3} />
      <rect x={W / 2}        y={-H / 2 + 4.2} width={0.6} height={1} fill={fill} stroke="rgba(0,0,0,0.6)" strokeWidth={0.3} />
    </g>
  );
}
