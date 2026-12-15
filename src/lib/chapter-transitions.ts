/**
 * Alternating cinematic signatures between chapter edges.
 * CSS motion stays subtle (no edge reveal); spectacle lives in the shader.
 */

export type TransitionMotion = {
  /** Shader recipe id (0..4). */
  mode: number;
  /** Tiny world pulse — keep under ~1% / few degrees to avoid letterboxing. */
  tx: number;
  ty: number;
  tz: number;
  rx: number;
  ry: number;
  rz: number;
  scale: number;
  /** Copy parallax extras. */
  copyX: number;
  copyY: number;
};

const STYLES: TransitionMotion[] = [
  // 0 — tunnel
  {
    mode: 0,
    tx: -0.35,
    ty: 0.15,
    tz: -18,
    rx: 1.2,
    ry: -2.4,
    rz: 0.4,
    scale: 0.018,
    copyX: -10,
    copyY: 8,
  },
  // 1 — pitch
  {
    mode: 1,
    tx: 0.1,
    ty: -0.45,
    tz: -14,
    rx: 2.6,
    ry: 0.8,
    rz: -0.3,
    scale: 0.02,
    copyX: 6,
    copyY: -12,
  },
  // 2 — slice
  {
    mode: 2,
    tx: 0.4,
    ty: 0.1,
    tz: -12,
    rx: 0.6,
    ry: 1.4,
    rz: 2.2,
    scale: 0.014,
    copyX: 14,
    copyY: 4,
  },
  // 3 — dolly
  {
    mode: 3,
    tx: 0,
    ty: 0.12,
    tz: -28,
    rx: 0.5,
    ry: 0,
    rz: 0,
    scale: 0.028,
    copyX: 0,
    copyY: 10,
  },
  // 4 — glitch orbit
  {
    mode: 4,
    tx: -0.25,
    ty: 0.3,
    tz: -16,
    rx: -1.6,
    ry: 2.8,
    rz: -0.8,
    scale: 0.016,
    copyX: -12,
    copyY: 10,
  },
];

export function transitionStyleForEdge(
  fromIndex: number,
  toIndex: number,
): TransitionMotion {
  const edge = Math.min(fromIndex, toIndex);
  return STYLES[((edge % STYLES.length) + STYLES.length) % STYLES.length]!;
}

/** Cover scale so micro 3D never shows the pin background. */
const WORLD_COVER = 1.12;

export function buildWorldTransform(
  style: TransitionMotion,
  peak: number,
  dir: number,
): string {
  const cover = WORLD_COVER + style.scale * peak;
  if (peak < 0.001) {
    return `translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg) rotateZ(0deg) scale(${WORLD_COVER})`;
  }

  return [
    `translate3d(${dir * style.tx * peak}%, ${style.ty * peak}%, ${style.tz * peak}px)`,
    `rotateX(${style.rx * peak}deg)`,
    `rotateY(${style.ry * peak * dir}deg)`,
    `rotateZ(${style.rz * peak * dir}deg)`,
    `scale(${cover})`,
  ].join(" ");
}
