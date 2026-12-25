import { useEffect, useId, useRef } from "react";

// The BrightStack mark, redrawn every 3 seconds: a bright line traces each layer from the top
// layer down, then the solid layers build back up from the bottom one, and the mark holds.
// It uses the Web Animations API, so it keeps running at a calm pace even when the visitor's
// system asks for reduced motion (the page's CSS only switches off CSS animations).

const LAYERS = [
  "M50 7 L7 31 V39 L50 63 L79 46.5 Q86 42 86 34.5 Q86 27 79 23 Z",
  "M50 34 L7 58 V66 L50 90 L79 73.5 Q86 69 86 61.5 Q86 54 79 50 Z",
  "M50 61 L7 85 V93 L50 117 L85 97 Q93 92 93 83.5 Q93 75 85 70.5 Z",
];

const CYCLE = 3000;

export default function AnimatedMark({ className = "" }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = svg.current;
    if (!el || !el.animate) return;
    const anims: Animation[] = [];
    el.querySelectorAll<SVGPathElement>(".trace").forEach((p, i) => {
      // Trace: top layer first, each a little later.
      const s = 0.02 + i * 0.1;
      anims.push(
        p.animate(
          [
            { strokeDashoffset: 100, opacity: 1, offset: 0 },
            { strokeDashoffset: 100, opacity: 1, offset: s, easing: "ease-in-out" },
            { strokeDashoffset: 0, opacity: 1, offset: s + 0.3 },
            { strokeDashoffset: 0, opacity: 0, offset: Math.min(0.85, s + 0.5) },
            { strokeDashoffset: 0, opacity: 0, offset: 1 },
          ],
          { duration: CYCLE, iterations: Infinity },
        ),
      );
    });
    el.querySelectorAll<SVGPathElement>(".solid").forEach((p, i) => {
      // Build: bottom layer first (i = 0 is the top layer), then hold.
      const s = 0.42 + (2 - i) * 0.08;
      anims.push(
        p.animate(
          [
            { strokeDashoffset: 100, opacity: 0.18, offset: 0 },
            { strokeDashoffset: 100, opacity: 0.18, offset: s, easing: "cubic-bezier(.16,1,.3,1)" },
            { strokeDashoffset: 0, opacity: 1, offset: s + 0.2 },
            { strokeDashoffset: 0, opacity: 1, offset: 0.94, easing: "ease-in" },
            { strokeDashoffset: 100, opacity: 0.18, offset: 1 },
          ],
          { duration: CYCLE, iterations: Infinity },
        ),
      );
    });
    return () => anims.forEach((a) => a.cancel());
  }, []);

  return (
    <svg ref={svg} viewBox="-4 -4 108 133" fill="none" aria-hidden="true" className={className}>
      <defs>
        <mask id={`${id}m2`} maskUnits="userSpaceOnUse" x="-4" y="-4" width="108" height="133">
          <rect x="-4" y="-4" width="108" height="133" fill="#fff" />
          <path d={LAYERS[0]} fill="#000" stroke="#000" strokeWidth="20" strokeLinejoin="round" />
        </mask>
        <mask id={`${id}m3`} maskUnits="userSpaceOnUse" x="-4" y="-4" width="108" height="133">
          <rect x="-4" y="-4" width="108" height="133" fill="#fff" />
          <path d={LAYERS[1]} fill="#000" stroke="#000" strokeWidth="20" strokeLinejoin="round" />
        </mask>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#c9cdd3" />
        </linearGradient>
      </defs>
      {LAYERS.map((d, i) => (
        <g key={i} mask={i ? `url(#${id}m${i + 1})` : undefined}>
          <path
            className="solid"
            d={d}
            pathLength={100}
            strokeDasharray="100 100"
            stroke="#C9CDD3"
            strokeWidth="13"
            strokeLinejoin="round"
          />
          <path
            className="trace"
            d={d}
            pathLength={100}
            strokeDasharray="100 100"
            strokeDashoffset="100"
            stroke={`url(#${id}g)`}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ filter: "drop-shadow(0 0 3px rgba(242,243,245,.9))" }}
          />
        </g>
      ))}
    </svg>
  );
}
