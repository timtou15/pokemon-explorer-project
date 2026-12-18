import React from 'react';
import { Pokemon, STAT_ORDER } from '../types/pokemon';
import { useLanguage } from '../context/LanguageContext';
import { translateStat } from '../utils/helpers';

export interface RadarSeries {
  label: string;
  color: string;
  values: number[]; // in STAT_ORDER
}

export const RADAR_COLORS = ['#3B82F6', '#EF4444', '#10B981', '#F59E0B'];

export const statsInOrder = (pokemon: Pokemon): number[] =>
  STAT_ORDER.map(name => pokemon.stats.find(stat => stat.stat.name === name)?.base_stat ?? 0);

interface RadarChartProps {
  series: RadarSeries[];
  size?: number;
}

/** Hexagonal radar chart of the six base stats. Supports several overlaid series. */
export const RadarChart: React.FC<RadarChartProps> = ({ series, size = 300 }) => {
  const { language } = useLanguage();
  const center = size / 2;
  const radius = size / 2 - 48;
  const highest = Math.max(...series.flatMap(s => s.values), 0);
  // Round the scale up so small Pokémon still fill the chart, capped at the 255 maximum
  const max = Math.min(255, Math.max(100, Math.ceil(highest / 50) * 50));

  const point = (index: number, value: number) => {
    const angle = (Math.PI * 2 * index) / STAT_ORDER.length - Math.PI / 2;
    const r = (value / max) * radius;
    return [center + r * Math.cos(angle), center + r * Math.sin(angle)];
  };

  const polygon = (values: number[]) =>
    values.map((value, i) => point(i, value).join(',')).join(' ');

  const rings = [0.25, 0.5, 0.75, 1];

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-full max-w-sm"
        role="img"
        aria-label={series.map(s => `${s.label}: ${s.values.join(', ')}`).join('; ')}
      >
        {rings.map(ring => (
          <polygon
            key={ring}
            points={polygon(STAT_ORDER.map(() => max * ring))}
            fill="none"
            stroke="#E5E7EB"
            strokeWidth={1}
          />
        ))}
        {STAT_ORDER.map((_, i) => {
          const [x, y] = point(i, max);
          return <line key={i} x1={center} y1={center} x2={x} y2={y} stroke="#E5E7EB" strokeWidth={1} />;
        })}
        {series.map(s => (
          <polygon
            key={s.label}
            points={polygon(s.values)}
            fill={s.color}
            fillOpacity={series.length > 1 ? 0.15 : 0.3}
            stroke={s.color}
            strokeWidth={2}
            strokeLinejoin="round"
          />
        ))}
        {series.length === 1 && series[0].values.map((value, i) => {
          const [x, y] = point(i, value);
          return <circle key={i} cx={x} cy={y} r={3.5} fill={series[0].color} />;
        })}
        {STAT_ORDER.map((name, i) => {
          const [x, y] = point(i, max * 1.2);
          return (
            <text
              key={name}
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-gray-600"
              fontSize={11}
              fontWeight={600}
            >
              {translateStat(name, language)}
              {series.length === 1 && (
                <tspan x={x} dy={13} className="fill-gray-800" fontWeight={700}>{series[0].values[i]}</tspan>
              )}
            </text>
          );
        })}
      </svg>
      {series.length > 1 && (
        <div className="flex flex-wrap justify-center gap-3 mt-1">
          {series.map(s => (
            <span key={s.label} className="flex items-center gap-1.5 text-xs font-medium text-gray-700">
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
