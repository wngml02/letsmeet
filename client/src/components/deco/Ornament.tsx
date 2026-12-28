interface OrnamentProps {
  x: number;
  y: number;
  label: string;
  /** 금색으로 채운 큰 장식 */
  highlight?: boolean;
}

/** 줄에 매달린 날짜 장식. <svg> 안에서 씁니다. */
export function Ornament({ x, y, label, highlight = false }: OrnamentProps) {
  const r = highlight ? 21.5 : 13;
  return (
    <g>
      <line x1={x} y1={y - r - 12} x2={x} y2={y - r} stroke="#e3bc6a" />
      <circle cx={x} cy={y} r={r} fill={highlight ? "#e3bc6a" : "#0e2a23"} stroke="#e3bc6a" strokeWidth={1.2} />
      <text
        x={x}
        y={y}
        dy="0.36em"
        textAnchor="middle"
        fontSize={highlight ? 18 : 13}
        fontWeight={highlight ? 600 : 400}
        fill={highlight ? "#1b332b" : "#ffffff"}
      >
        {label}
      </text>
    </g>
  );
}
