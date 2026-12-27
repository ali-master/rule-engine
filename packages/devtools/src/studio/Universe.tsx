import type { StudioProps } from "./ui";
import type { Snapshot } from "../runtime";
import { useState, useRef, useMemo, useEffect } from "react";
import { galaxy } from "./Galaxy";
export function universe(state: Snapshot, angle: number) {
  const { points, edges } = galaxy(state);
  const groups = [...new Set(points.map((p) => p.group))];
  const stars = points.map((p, i) => {
    const a = angle + (2 * Math.PI * groups.indexOf(p.group)) / groups.length;
    const single = groups.length === 1;
    const radius = single ? (points.length === 1 ? 0 : 0.62) : 0.2;
    const b = (i * 2 * Math.PI) / points.length + angle;
    const x = (single ? 0 : 0.51 * Math.cos(a)) + radius * Math.sin(b);
    const y = (single ? 0 : 0.43 * Math.sin(a)) + radius * Math.cos(b);
    const z = 0.38 * Math.sin(a) + 0.21 * Math.cos(b + angle);
    const w = 1.1 + z * 0.43;
    return {
      ...p,
      left: 50 + (50 * x) / w,
      top: 50 - (50 * y) / w,
      xyz: [x, y, z, p.size],
    };
  });
  return {
    stars,
    links: edges.flatMap((e) =>
      [e.p, e.q].map((p) => stars.find((s) => s.id === p.id)!.xyz),
    ),
  };
}
export default function Universe({ state, select }: StudioProps) {
  const [focus, setFocus] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [angle, setAngle] = useState(0);
  const { stars, links } = useMemo(
    () => universe(state, angle),
    [state, angle],
  );
  useEffect(() => {
    const canvas = canvasRef.current!;
    const gl = canvas.getContext("webgl");
    if (!gl) {
      canvas.style.visibility = "hidden";
      return;
    }
    const program = gl.createProgram()!;
    function shader(type: number, src: string) {
      if (!gl) return;
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(program, s);
      gl.deleteShader(s);
    }
    shader(
      gl.VERTEX_SHADER,
      "attribute vec4 a;varying float t;void main(){float w=1.1+a.z*.43;gl_Position=vec4(a.xyz,w);gl_PointSize=a.w*4.5/w;t=a.z;}",
    );
    shader(
      gl.FRAGMENT_SHADER,
      "precision mediump float;uniform bool dotMode;varying float t;void main(){float d=dotMode?length(gl_PointCoord-.5):.0;if(d>.5)discard;gl_FragColor=vec4(mix(vec3(.29,1.,.82),vec3(.69,.49,1.),.5+t*.6),dotMode?smoothstep(0.,.45,.5-d):.52);}",
    );
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const loc = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0);
    for (const [i, rows] of [links, stars.map((s) => s.xyz)].entries()) {
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array(rows.flat()),
        gl.STATIC_DRAW,
      );
      gl.uniform1i(gl.getUniformLocation(program, "dotMode"), i);
      if (i) gl.enable(gl.DEPTH_TEST);
      gl.drawArrays(i ? gl.POINTS : gl.LINES, 0, rows.length);
    }
    gl.disable(gl.DEPTH_TEST);
    return () => {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, [stars, links]);
  return (
    <div className="scene">
      <div className="orbit-head">
        <small>
          {stars.length} rules · {links.length / 2} shared connections
        </small>
        <span>
          {stars.find((x) => x.id === focus)?.name ?? "Hover to inspect"}
        </span>
      </div>
      <div className="orbital">
        <div className="orbit-grid" aria-hidden="true" />
        <canvas
          ref={canvasRef}
          width={760}
          height={420}
          style={{ width: "100%" }}
          aria-label="Rule clusters"
        />
        {stars.map((s, i) => (
          <button
            type="button"
            className="star"
            key={s.id}
            aria-label={`Inspect ${s.name}`}
            onPointerEnter={() => setFocus(s.id)}
            onFocus={() => setFocus(s.id)}
            onClick={() => select(s.id)}
            style={{
              left: `${s.left}%`,
              top: `${s.top}%`,
              zIndex: s.id === focus ? 3 : 1,
            }}
          >
            <i />
            {(stars.length <= 9 || focus === s.id) && (
              <span>
                <small>
                  {String(i + 1).padStart(2, "0")} · {s.group}
                </small>
                {s.name}
              </span>
            )}
          </button>
        ))}
      </div>
      <label>
        Orbit
        <input
          type="range"
          min={0}
          max={6.29}
          step={0.02}
          value={angle}
          onChange={(e) => setAngle(+e.target.value)}
        />
      </label>
      <div className="tracks">
        {stars.map((s) => (
          <button key={s.id} onClick={() => select(s.id)}>
            {s.group} · {s.name}
          </button>
        ))}
      </div>
    </div>
  );
}
