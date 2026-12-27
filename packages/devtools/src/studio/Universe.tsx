import type { StudioProps } from "./ui";
import type { Snapshot } from "../runtime";
import { useState, useRef, useMemo, useEffect } from "react";
import { galaxy } from "./Galaxy";
export function universe(state: Snapshot, angle: number) {
  const { points, edges } = galaxy(state);
  const groups = [...new Set(points.map((p) => p.group))];
  const stars = points.map((p, i) => {
    const a = angle + (2 * Math.PI * groups.indexOf(p.group)) / groups.length;
    const b = i * 2.4 + angle;
    const x = 0.57 * Math.cos(a) + 0.21 * Math.sin(b);
    const y = 0.36 * Math.cos(b * 2) + 0.18 * Math.sin(a);
    const z = 0.53 * Math.sin(a) + 0.2 * Math.cos(b);
    return { ...p, xyz: [x, y, z, p.size] };
  });
  return {
    stars,
    links: edges.flatMap((e) =>
      [e.p, e.q].map((p) => stars.find((s) => s.id === p.id)!.xyz),
    ),
  };
}
export default function Universe({ state, select }: StudioProps) {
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
      canvas.hidden = true;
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
      "attribute vec4 a;varying float t;void main(){float w=1.1+a.z*.43;gl_Position=vec4(a.xyz,w);gl_PointSize=a.w*2.2/w;t=a.z;}",
    );
    shader(
      gl.FRAGMENT_SHADER,
      "precision mediump float;uniform bool dotMode;varying float t;void main(){float d=dotMode?length(gl_PointCoord-.5):.0;if(d>.5)discard;gl_FragColor=vec4(mix(vec3(.29,1.,.82),vec3(.69,.49,1.),.5+t*.6),dotMode?1.-d:.28);}",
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
      <canvas
        ref={canvasRef}
        width={760}
        height={420}
        style={{ width: "100%" }}
        aria-label="Rule clusters"
      />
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
