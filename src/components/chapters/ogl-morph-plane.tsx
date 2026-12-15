"use client";

import { useEffect, useRef } from "react";
import type { ChapterDefinition } from "@/data/chapters";
import { resolveMorphFrame } from "@/lib/chapter-progress";
import { attachSeamlessLoop } from "@/lib/seamless-video-loop";
import styles from "./ogl-morph-plane.module.scss";

type Props = {
  chapters: ChapterDefinition[];
  progress: number;
  enabled: boolean;
  /** Fired once the first chapter video has a paintable frame. */
  onSurfaceReady?: () => void;
};

const VERT = `#version 300 es
layout(location = 0) in vec2 aPosition;
layout(location = 1) in vec2 aUv;
out vec2 vUv;
void main() {
  vUv = aUv;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const FRAG = `#version 300 es
precision highp float;

uniform sampler2D uTexture0;
uniform sampler2D uTexture1;
uniform float uProgress;
uniform float uHas0;
uniform float uHas1;
uniform vec2 uResolution;
uniform float uTime;
uniform float uIntensity;

in vec2 vUv;
layout(location = 0) out vec4 fragColor;

vec2 coverUv(vec2 uv, vec2 res) {
  float aspect = res.x / max(res.y, 1.0);
  float target = 16.0 / 9.0;
  vec2 scaled = uv;
  if (aspect > target) {
    float s = target / aspect;
    scaled.y = (uv.y - 0.5) / s + 0.5;
  } else {
    float s = aspect / target;
    scaled.x = (uv.x - 0.5) / s + 0.5;
  }
  return clamp(scaled, 0.0, 1.0);
}

float hash21(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise21(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}

float fbm21(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise21(p);
    p *= 2.05;
    a *= 0.5;
  }
  return v;
}

float tvStatic(vec2 uv, float time) {
  float n = hash21(vec2(uv.x * 120.0 + time * 40.0, uv.y * 80.0 - time * 55.0));
  float scan = step(0.86, fract(uv.y * 90.0 + time * 18.0));
  float tear = step(0.97, hash21(vec2(floor(uv.y * 40.0), floor(time * 12.0))));
  return n * 0.7 + scan * 0.35 + tear * 0.8;
}

void main() {
  vec2 uv = coverUv(vUv, uResolution);
  float p = clamp(uProgress, 0.0, 1.0);

  if (p <= 0.001) {
    vec3 c = uHas0 > 0.5 ? texture(uTexture0, uv).rgb : vec3(0.0);
    fragColor = vec4(c, 1.0);
    return;
  }
  if (p >= 0.999) {
    vec3 c = uHas1 > 0.5 ? texture(uTexture1, uv).rgb : vec3(0.0);
    fragColor = vec4(c, 1.0);
    return;
  }

  float peak = sin(p * 3.14159265);
  float intensity = uIntensity * peak;

  vec2 nUv = uv * vec2(2.6, 1.9) + vec2(uTime * 0.05, -uTime * 0.04);
  float n1 = fbm21(nUv);
  float n2 = fbm21(nUv + vec2(5.2, 1.3));
  vec2 disp = vec2(n1, n2) * 2.0 - 1.0;

  float band = floor(uv.y * (18.0 + peak * 40.0));
  float glitchX = (hash21(vec2(band, floor(uTime * 24.0))) - 0.5) * 0.12 * peak;
  vec2 uv0 = uv + disp * intensity * p + vec2(glitchX, 0.0);
  vec2 uv1 = uv - disp * intensity * (1.0 - p) + vec2(glitchX * 0.6, 0.0);

  float zoom = 1.0 + 0.08 * peak;
  uv0 = clamp((uv0 - 0.5) / zoom + 0.5, 0.0, 1.0);
  uv1 = clamp((uv1 - 0.5) / zoom + 0.5, 0.0, 1.0);

  vec3 col0 = uHas0 > 0.5 ? texture(uTexture0, uv0).rgb : vec3(0.0);
  vec3 col1 = uHas1 > 0.5 ? texture(uTexture1, uv1).rgb : vec3(0.0);

  float edge = 0.1 + 0.22 * peak;
  float mask = smoothstep(p - edge, p + edge, n1);
  float w = p * (1.0 + intensity * 1.5);
  mask = mix(mask, step(1.0 - n1, w), 0.4);
  mask = clamp(mask, 0.0, 1.0);

  float aberr = 0.018 * peak;
  if (uHas0 > 0.5 && uHas1 > 0.5 && peak > 0.04) {
    col0.r = texture(uTexture0, uv0 + vec2(aberr, 0.0)).r;
    col0.b = texture(uTexture0, uv0 - vec2(aberr, 0.0)).b;
    col1.r = texture(uTexture1, uv1 + vec2(aberr, 0.0)).r;
    col1.b = texture(uTexture1, uv1 - vec2(aberr, 0.0)).b;
  }

  vec3 color = mix(col0, col1, mask);

  float staticAmt = peak * peak;
  float grain = tvStatic(vUv, uTime);
  color = mix(color, vec3(grain), staticAmt * 0.55);
  color = mix(color, color.brg, staticAmt * 0.12);

  float lines = sin((vUv.y + uTime * 0.02) * uResolution.y * 1.2) * 0.5 + 0.5;
  color *= 1.0 - staticAmt * 0.18 * lines;
  color = mix(color, color * color * 1.2, peak * 0.2);

  fragColor = vec4(color, 1.0);
}
`;

function createVideoElement(src: string): HTMLVideoElement {
  const video = document.createElement("video");
  video.src = src;
  video.muted = true;
  video.defaultMuted = true;
  // Native loop exposes the encoded black seam — seamless helper owns wrap.
  video.loop = false;
  video.playsInline = true;
  video.crossOrigin = "anonymous";
  video.preload = "auto";
  video.setAttribute("playsinline", "");
  video.setAttribute("muted", "");
  return video;
}

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error("[morph] shader compile:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl: WebGL2RenderingContext): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;

  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error("[morph] program link:", gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

function createTexture(gl: WebGL2RenderingContext): WebGLTexture {
  const texture = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  // 1x1 black placeholder
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array([0, 0, 0, 255]),
  );
  return texture;
}

export function OglMorphPlane({
  chapters,
  progress,
  enabled,
  onSurfaceReady,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const onSurfaceReadyRef = useRef(onSurfaceReady);
  onSurfaceReadyRef.current = onSurfaceReady;

  useEffect(() => {
    if (!enabled) return;

    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      powerPreference: "high-performance",
    });

    if (!gl) {
      console.error("[morph] WebGL2 unavailable");
      return;
    }

    const program = createProgram(gl);
    if (!program) return;

    const uTexture0 = gl.getUniformLocation(program, "uTexture0");
    const uTexture1 = gl.getUniformLocation(program, "uTexture1");
    const uProgress = gl.getUniformLocation(program, "uProgress");
    const uHas0 = gl.getUniformLocation(program, "uHas0");
    const uHas1 = gl.getUniformLocation(program, "uHas1");
    const uResolution = gl.getUniformLocation(program, "uResolution");
    const uTime = gl.getUniformLocation(program, "uTime");
    const uIntensity = gl.getUniformLocation(program, "uIntensity");

    // Fullscreen triangle: pos.xy + uv.xy interleaved
    const quad = new Float32Array([
      // x, y, u, v
      -1, -1, 0, 0,
      3, -1, 2, 0,
      -1, 3, 0, 2,
    ]);
    const vao = gl.createVertexArray();
    const buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8);
    gl.bindVertexArray(null);

    const texture0 = createTexture(gl);
    const texture1 = createTexture(gl);

    const videos = new Map<number, HTMLVideoElement>();
    const loopCleanups: Array<() => void> = [];
    let disposed = false;
    let raf = 0;
    let surfaceReady = false;
    let lastFrom = -1;
    let lastTo = -1;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const ensureVideo = (index: number) => {
      const chapter = chapters[index];
      if (!chapter?.videoSrc || videos.has(index)) {
        return videos.get(index);
      }
      const video = createVideoElement(chapter.videoSrc);
      videos.set(index, video);
      loopCleanups.push(attachSeamlessLoop(video));
      return video;
    };

    const markSurfaceReady = () => {
      if (surfaceReady || disposed) return;
      surfaceReady = true;
      onSurfaceReadyRef.current?.();
    };

    // Only decode neighbors — playing all 5 HD loops was the main lag source.
    const syncVideoWindow = (from: number, to: number) => {
      const keep = new Set(
        [from - 1, from, from + 1, to].filter(
          (i) => i >= 0 && i < chapters.length,
        ),
      );
      for (const index of keep) {
        const video = ensureVideo(index);
        if (video?.paused) void video.play().catch(() => undefined);
      }
      videos.forEach((video, index) => {
        if (!keep.has(index) && !video.paused) {
          video.pause();
        }
      });
    };

    const warmFirst = () => {
      const first = ensureVideo(0);
      if (!first) {
        markSurfaceReady();
        return;
      }

      const onFirstReady = () => {
        first.removeEventListener("loadeddata", onFirstReady);
        first.removeEventListener("canplay", onFirstReady);
        markSurfaceReady();
        // Prefetch next chapter quietly after first plate is live.
        const next = ensureVideo(1);
        if (next) void next.play().catch(() => undefined);
      };

      if (first.readyState >= 2) {
        onFirstReady();
      } else {
        first.addEventListener("loadeddata", onFirstReady);
        first.addEventListener("canplay", onFirstReady);
        window.setTimeout(() => {
          if (!surfaceReady) markSurfaceReady();
        }, 2800);
      }

      void first.play().catch(() => undefined);
    };

    const uploadVideo = (texture: WebGLTexture, index: number): boolean => {
      const video = videos.get(index);
      if (!video || video.readyState < 2) return false;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        video,
      );
      if (index === 0) markSurfaceReady();
      return true;
    };

    const resize = () => {
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    const tick = (time: number) => {
      if (disposed) return;

      const frame = resolveMorphFrame(progressRef.current, chapters.length);
      if (frame.from !== lastFrom || frame.to !== lastTo) {
        syncVideoWindow(frame.from, frame.to);
        lastFrom = frame.from;
        lastTo = frame.to;
      }

      const has0 = uploadVideo(texture0, frame.from);
      const has1 = uploadVideo(texture1, frame.to);
      const morph = frame.isSettled
        ? frame.morph < 0.5
          ? 0
          : 1
        : frame.morph;

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(program);
      gl.bindVertexArray(vao);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture0);
      gl.uniform1i(uTexture0, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, texture1);
      gl.uniform1i(uTexture1, 1);

      gl.uniform1f(uProgress, morph);
      gl.uniform1f(uHas0, has0 ? 1 : 0);
      gl.uniform1f(uHas1, has1 ? 1 : 0);
      gl.uniform2f(uResolution, canvas.width / dpr, canvas.height / dpr);
      gl.uniform1f(uTime, time * 0.001);
      gl.uniform1f(uIntensity, 0.62);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);

      raf = requestAnimationFrame(tick);
    };

    warmFirst();
    syncVideoWindow(0, Math.min(1, chapters.length - 1));
    raf = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      loopCleanups.forEach((cleanup) => cleanup());
      loopCleanups.length = 0;
      videos.forEach((video) => {
        video.pause();
        video.removeAttribute("src");
        video.load();
      });
      videos.clear();
      gl.deleteTexture(texture0);
      gl.deleteTexture(texture1);
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    };
  }, [chapters, enabled]);

  if (!enabled) {
    return <div className={styles.host} aria-hidden />;
  }

  return (
    <div ref={hostRef} className={styles.host} aria-hidden>
      <canvas ref={canvasRef} className={styles.canvas} />
      <div className={styles.overlay} />
      <div className={styles.grain} />
    </div>
  );
}
