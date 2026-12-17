import { useEffect, useRef, useState } from "react";
import { formatDate } from "../utils/dates";

const HEIGHT = 200;
const PAD = { top: 16, right: 16, bottom: 12, left: 32 };
const GRID = [0, 25, 50, 75, 100];

// One series (overall score), so the title names it and no legend is needed.
export default function ScoreChart({ points }) {
  const container = useRef(null);
  const [width, setWidth] = useState(600);
  const [active, setActive] = useState(null);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);

  const x = (index) =>
    points.length === 1
      ? (PAD.left + width - PAD.right) / 2
      : PAD.left + (index * (width - PAD.left - PAD.right)) / (points.length - 1);
  const y = (score) => PAD.top + ((100 - score) * (HEIGHT - PAD.top - PAD.bottom)) / 100;
  const point = active === null ? null : points[active];

  return (
    <div ref={container} className="relative">
      <svg width={width} height={HEIGHT} role="group" aria-label="Overall score of each mock interview, oldest first">
        {GRID.map((value) => (
          <g key={value}>
            <line x1={PAD.left} x2={width - PAD.right} y1={y(value)} y2={y(value)} className="stroke-slate-200 dark:stroke-slate-800" />
            <text x={PAD.left - 8} y={y(value) + 4} textAnchor="end" className="fill-slate-500 text-[11px]">{value}</text>
          </g>
        ))}
        <polyline
          points={points.map((item, index) => `${x(index)},${y(item.score)}`).join(" ")}
          fill="none"
          strokeWidth="2"
          strokeLinejoin="round"
          className="stroke-indigo-600 dark:stroke-indigo-400"
        />
        {points.map((item, index) => (
          <g
            key={index}
            tabIndex={0}
            aria-label={`${formatDate(item.date)}, ${item.label}: ${item.score} out of 100`}
            onMouseEnter={() => setActive(index)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(index)}
            onBlur={() => setActive(null)}
          >
            <circle cx={x(index)} cy={y(item.score)} r="14" fill="transparent" />
            <circle
              cx={x(index)}
              cy={y(item.score)}
              r={active === index ? 6 : 4}
              strokeWidth="2"
              className="fill-indigo-600 stroke-white dark:fill-indigo-400 dark:stroke-slate-900"
            />
          </g>
        ))}
      </svg>
      {point && (
        <div
          className="pointer-events-none absolute z-10 w-44 rounded-xl border border-slate-200 bg-white p-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-800"
          style={{
            left: Math.min(Math.max(x(active) - 88, 0), Math.max(width - 176, 0)),
            top: y(point.score) > 90 ? y(point.score) - 72 : y(point.score) + 14,
          }}
        >
          <p className="font-bold">{point.score}/100</p>
          <p className="text-slate-500 dark:text-slate-400">{formatDate(point.date)}</p>
          <p className="truncate text-slate-500 dark:text-slate-400">{point.label}</p>
        </div>
      )}
    </div>
  );
}
