export function RevenueChart() {
  const data = [42, 58, 45, 70, 65, 88, 72, 95, 82, 110, 98, 125];
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const max = Math.max(...data);
  const w = 100 / (data.length - 1);

  const points = data.map((v, i) => `${i * w},${100 - (v / max) * 85}`).join(' ');
  const areaPoints = `0,100 ${points} ${(data.length - 1) * w},100`;

  return (
    <svg className="chart-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
      <defs>
        <linearGradient id="chart-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={areaPoints} fill="url(#chart-grad)" />
      <polyline
        points={points}
        fill="none"
        stroke="#06b6d4"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      {data.map((v, i) => (
        <circle
          key={i}
          cx={i * w}
          cy={100 - (v / max) * 85}
          r="1.5"
          fill="#06b6d4"
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {/* Month labels - rendered at bottom */}
      {months.filter((_, i) => i % 2 === 0).map((m, idx) => (
        <text
          key={m}
          x={idx * 2 * w}
          y="98"
          fontSize="5"
          fill="rgba(107,114,128,0.7)"
          textAnchor="middle"
        >
          {m}
        </text>
      ))}
    </svg>
  );
}
