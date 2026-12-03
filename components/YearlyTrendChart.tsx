"use client";

import { useState } from "react";
import type { YearlyTrend } from "@/lib/loans";
import { formatCompactEUR } from "@/lib/format";

type YearlyTrendChartProps = {
  data: YearlyTrend[];
};

export function YearlyTrendChart({ data }: YearlyTrendChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (data.length === 0) return null;

  // Chart dimensions inside the SVG viewBox
  const svgWidth = 800;
  const svgHeight = 220;
  const paddingLeft = 50;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 30;

  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;

  // X scale: map year index to x coordinate
  const getX = (index: number) => {
    return paddingLeft + (index / (data.length - 1)) * chartWidth;
  };

  // Y scale: map amount to y coordinate
  const amounts = data.map((d) => d.totalSignedAmount);
  const maxAmount = Math.max(...amounts);
  // Round maxAmount up to a nice number for grid lines
  const yMax = Math.ceil(maxAmount / 10e9) * 10e9;

  const getY = (amount: number) => {
    return svgHeight - paddingBottom - (amount / yMax) * chartHeight;
  };

  // Generate SVG path for the line
  const linePath = data
    .map((d, i) => `${i === 0 ? "M" : "L"} ${getX(i)} ${getY(d.totalSignedAmount)}`)
    .join(" ");

  // Generate SVG path for the gradient area under the line
  const areaPath = `${linePath} L ${getX(data.length - 1)} ${getY(0)} L ${getX(0)} ${getY(0)} Z`;

  // Grid line values
  const gridLinesCount = 5;
  const gridValues = Array.from(
    { length: gridLinesCount },
    (_, i) => (yMax / (gridLinesCount - 1)) * i
  );

  // Label years to show on X-axis (every 3rd or 4th year to avoid clutter)
  const labelInterval = 3;

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6 gap-3">
        <div>
          <h2 className="font-semibold text-slate-900 text-lg">
            Yearly deployment trend
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Total signed amount by signature date year
          </p>
        </div>

        {/* Dynamic header display on hover */}
        <div className="h-10 flex items-center">
          {hoveredIndex !== null ? (
            <div className="bg-brand-50 border border-brand-100 rounded-lg px-3 py-1 text-right">
              <span className="text-xs font-semibold text-brand-700 mr-2">
                {data[hoveredIndex].year}
              </span>
              <span className="font-mono text-sm font-bold text-brand-800">
                {formatCompactEUR(data[hoveredIndex].totalSignedAmount)}
              </span>
            </div>
          ) : (
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-brand-600"></span>
              <span>Signed Amount (EUR)</span>
            </div>
          )}
        </div>
      </div>

      <div className="relative">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto overflow-visible select-none"
        >
          <defs>
            {/* Gradient under the line */}
            <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--brand-600)" stopOpacity="0.15" />
              <stop offset="100%" stopColor="var(--brand-600)" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal grid lines and Y-axis labels */}
          {gridValues.map((val, i) => {
            const y = getY(val);
            return (
              <g key={i} className="opacity-40">
                <line
                  x1={paddingLeft}
                  y1={y}
                  x2={svgWidth - paddingRight}
                  y2={y}
                  stroke="var(--slate-200)"
                  strokeWidth="1"
                  strokeDasharray={val === 0 ? "0" : "4 4"}
                />
                <text
                  x={paddingLeft - 8}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-slate-400 font-mono text-[10px]"
                >
                  {val === 0 ? "0" : formatCompactEUR(val)}
                </text>
              </g>
            );
          })}

          {/* Area gradient under the line */}
          <path d={areaPath} fill="url(#areaGradient)" />

          {/* The line itself */}
          <path
            d={linePath}
            fill="none"
            stroke="var(--brand-600)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Highlight hovered vertical line */}
          {hoveredIndex !== null && (
            <line
              x1={getX(hoveredIndex)}
              y1={paddingTop}
              x2={getX(hoveredIndex)}
              y2={svgHeight - paddingBottom}
              stroke="var(--brand-300)"
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
          )}

          {/* Data point circle markers */}
          {data.map((d, i) => {
            const x = getX(i);
            const y = getY(d.totalSignedAmount);
            const isHovered = hoveredIndex === i;
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={isHovered ? 6 : 3.5}
                fill={isHovered ? "var(--brand-600)" : "var(--surface)"}
                stroke={isHovered ? "var(--brand-100)" : "var(--brand-600)"}
                strokeWidth={isHovered ? 3 : 2}
                className="transition-all duration-150"
              />
            );
          })}

          {/* X-axis labels (Years) */}
          {data.map((d, i) => {
            const x = getX(i);
            const isLabel = i % labelInterval === 0 || i === data.length - 1;
            if (!isLabel) return null;
            return (
              <text
                key={i}
                x={x}
                y={svgHeight - paddingBottom + 16}
                textAnchor="middle"
                className="fill-slate-400 font-mono text-[10px]"
              >
                {d.year}
              </text>
            );
          })}

          {/* Invisible interactive vertical bar zones for hover tracking */}
          {data.map((_, i) => {
            const xLeft = i === 0 ? paddingLeft : (getX(i - 1) + getX(i)) / 2;
            const xRight = i === data.length - 1 ? svgWidth - paddingRight : (getX(i) + getX(i + 1)) / 2;
            return (
              <rect
                key={i}
                x={xLeft}
                y={paddingTop}
                width={xRight - xLeft}
                height={chartHeight}
                fill="transparent"
                onMouseEnter={() => setHoveredIndex(i)}
                onMouseLeave={() => setHoveredIndex(null)}
              />
            );
          })}
        </svg>
      </div>
    </div>
  );
}
