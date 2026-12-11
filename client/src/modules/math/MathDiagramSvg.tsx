import type { DiagramSpec } from '../../types';

export function MathDiagramSvg({ diagram }: { diagram?: DiagramSpec | null }) {
  if (!diagram) return null;

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        margin: '16px 0',
        padding: 16,
        background: '#F8FAFC',
        borderRadius: 16,
        border: '2px solid var(--border-soft)',
        overflowX: 'auto'
      }}
    >
      {diagram.type === 'pyramid' && <PyramidDiagram bottom={(diagram.data.bottom as number[]) || [3, 5, 6]} />}
      {diagram.type === 'sequence' && <SequenceDiagram items={(diagram.data.items as string[]) || []} />}
      {diagram.type === 'clock' && (
        <ClockDiagram
          hours={Number(diagram.data.hours || 3)}
          minutes={Number(diagram.data.minutes || 0)}
        />
      )}
      {diagram.type === 'rect_perimeter' && (
        <RectDiagram
          width={String(diagram.data.width || '8 m')}
          height={String(diagram.data.height || '5 m')}
        />
      )}
      {diagram.type === 'grid_shaded' && (
        <GridShadedDiagram
          rows={Number(diagram.data.rows || 4)}
          cols={Number(diagram.data.cols || 4)}
          shaded={(diagram.data.shaded as number[]) || []}
        />
      )}
      {diagram.type === 'balance' && (
        <BalanceDiagram
          left={(diagram.data.left as string[]) || []}
          right={(diagram.data.right as string[]) || []}
        />
      )}
      {diagram.type === 'fraction_bar' && (
        <FractionBarSvg
          total={Number(diagram.data.total || 8)}
          shaded={Number(diagram.data.shaded || 5)}
        />
      )}
      {diagram.type === 'shape_2d' && <Shape2DDiagram shape={String(diagram.data.shape || 'rhombus')} />}
      {diagram.type === 'solid_3d' && <Solid3DDiagram solid={String(diagram.data.solid || 'triangular_prism')} />}
      {diagram.type === 'symmetry_fold' && (
        <SymmetryFoldDiagram
          axis={String(diagram.data.axis || 'vertical')}
          leftCells={(diagram.data.leftCells as number[]) || [0]}
        />
      )}
      {diagram.type === 'line_chart' && (
        <LineChartDiagram
          title={String(diagram.data.title || '')}
          labels={(diagram.data.labels as string[]) || []}
          values={(diagram.data.values as number[]) || []}
          min={Number(diagram.data.min ?? 0)}
          max={Number(diagram.data.max ?? 20)}
        />
      )}
      {diagram.type === 'bar_chart' && (
        <BarChartDiagram
          labels={(diagram.data.labels as string[]) || []}
          values={(diagram.data.values as number[]) || []}
          max={Number(diagram.data.max ?? 10)}
        />
      )}
      {diagram.type === 'composite_l' && (
        <CompositeLDiagram
          topW={Number(diagram.data.topW || 4)}
          topH={Number(diagram.data.topH || 4)}
          botW={Number(diagram.data.botW || 6)}
          botH={Number(diagram.data.botH || 4)}
        />
      )}
      {diagram.type === 'spinners' && (
        <DualSpinnersDiagram
          a={(diagram.data.a as number[]) || [1, 2, 3]}
          b={(diagram.data.b as number[]) || [1, 2]}
        />
      )}
      {diagram.type === 'fraction_remainder' && (
        <FractionRemainderDiagram
          total={Number(diagram.data.total || 48)}
          firstPart={Number(diagram.data.firstPart || 12)}
          secondPart={Number(diagram.data.secondPart || 12)}
          leftPart={Number(diagram.data.leftPart || 24)}
        />
      )}
      {diagram.type === 'percentage_grid' && (
        <PercentageGridDiagram
          percent={Number(diagram.data.percent ?? 25)}
          label={String(diagram.data.label || '')}
        />
      )}
      {diagram.type === 'average_bars' && (
        <AverageBarsDiagram
          labels={(diagram.data.labels as string[]) || []}
          values={(diagram.data.values as number[]) || []}
          targetAvg={diagram.data.targetAvg !== undefined ? Number(diagram.data.targetAvg) : undefined}
          missingIndex={diagram.data.missingIndex !== undefined ? Number(diagram.data.missingIndex) : undefined}
        />
      )}
    </div>
  );
}

function PyramidDiagram({ bottom }: { bottom: number[] }) {
  return (
    <svg width="240" height="142" viewBox="0 0 240 142">
      <rect x="92" y="8" width="56" height="38" rx="8" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.5" />
      <text x="120" y="33" textAnchor="middle" fontWeight="900" fontSize="18" fill="#B45309">
        ?
      </text>
      <rect x="62" y="52" width="56" height="38" rx="8" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
      <rect x="122" y="52" width="56" height="38" rx="8" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
      {bottom.slice(0, 3).map((num, idx) => (
        <g key={idx}>
          <rect x={32 + idx * 60} y="96" width="56" height="38" rx="8" fill="#DCFCE7" stroke="#16A34A" strokeWidth="2.5" />
          <text x={60 + idx * 60} y="121" textAnchor="middle" fontWeight="900" fontSize="18" fill="#14532D">
            {num}
          </text>
        </g>
      ))}
    </svg>
  );
}

function SequenceDiagram({ items }: { items: string[] }) {
  const width = Math.max(260, items.length * 56);
  return (
    <svg width={width} height="64" viewBox={`0 0 ${width} 64`}>
      {items.map((item, idx) => {
        const isQ = item === '?';
        return (
          <g key={idx}>
            <rect
              x={8 + idx * 54}
              y="10"
              width="46"
              height="44"
              rx="10"
              fill={isQ ? '#FEF3C7' : '#FFFFFF'}
              stroke={isQ ? '#D97706' : '#CBD5E1'}
              strokeWidth="2.5"
            />
            <text x={31 + idx * 54} y="38" textAnchor="middle" fontWeight="900" fontSize="17" fill={isQ ? '#B45309' : '#1E293B'}>
              {item}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function ClockDiagram({ hours, minutes }: { hours: number; minutes: number }) {
  const minuteAngle = (minutes / 60) * 360 - 90;
  const hourAngle = (((hours % 12) + minutes / 60) / 12) * 360 - 90;
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  return (
    <svg width="144" height="144" viewBox="0 0 144 144">
      <circle cx="72" cy="72" r="62" fill="#FFFFFF" stroke="#1E293B" strokeWidth="4" />
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = toRad(i * 30 - 60);
        const x = 72 + Math.cos(angle) * 48;
        const y = 72 + Math.sin(angle) * 48 + 5;
        return (
          <text key={i} x={x} y={y} textAnchor="middle" fontSize="12" fontWeight="800" fill="#475569">
            {i + 1}
          </text>
        );
      })}
      <line x1="72" y1="72" x2={72 + Math.cos(toRad(hourAngle)) * 30} y2={72 + Math.sin(toRad(hourAngle)) * 30} stroke="#1E293B" strokeWidth="5" strokeLinecap="round" />
      <line x1="72" y1="72" x2={72 + Math.cos(toRad(minuteAngle)) * 42} y2={72 + Math.sin(toRad(minuteAngle)) * 42} stroke="#0EA5E9" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="72" cy="72" r="4.5" fill="#F59E0B" />
    </svg>
  );
}

function RectDiagram({ width, height }: { width: string; height: string }) {
  return (
    <svg width="240" height="130" viewBox="0 0 240 130">
      <rect x="38" y="30" width="150" height="78" rx="6" fill="#DCFCE7" stroke="#15803D" strokeWidth="3" />
      <text x="113" y="21" textAnchor="middle" fontWeight="900" fontSize="15" fill="#1E293B">
        {width}
      </text>
      <text x="202" y="74" textAnchor="start" fontWeight="900" fontSize="15" fill="#1E293B">
        {height}
      </text>
    </svg>
  );
}

function GridShadedDiagram({ rows, cols, shaded }: { rows: number; cols: number; shaded: number[] }) {
  const cell = 30;
  const set = new Set(shaded);
  return (
    <svg width={cols * cell + 8} height={rows * cell + 8} viewBox={`0 0 ${cols * cell + 8} ${rows * cell + 8}`}>
      {Array.from({ length: rows * cols }).map((_, idx) => {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        return (
          <rect
            key={idx}
            x={4 + c * cell}
            y={4 + r * cell}
            width={cell}
            height={cell}
            fill={set.has(idx) ? '#22C55E' : '#FFFFFF'}
            stroke="#334155"
            strokeWidth="2"
          />
        );
      })}
    </svg>
  );
}

function BalanceDiagram({ left, right }: { left: string[]; right: string[] }) {
  return (
    <svg width="280" height="122" viewBox="0 0 280 122">
      <polygon points="140,68 118,112 162,112" fill="#94A3B8" />
      <line x1="40" y1="68" x2="240" y2="68" stroke="#1E293B" strokeWidth="5" strokeLinecap="round" />
      <rect x="26" y="42" width="84" height="24" rx="8" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
      <text x="68" y="59" textAnchor="middle" fontSize="14" fontWeight="800" fill="#0F172A">
        {left.join(' ')}
      </text>
      <rect x="170" y="42" width="84" height="24" rx="8" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
      <text x="212" y="59" textAnchor="middle" fontSize="14" fontWeight="800" fill="#0F172A">
        {right.join(' ')}
      </text>
      <text x="140" y="34" textAnchor="middle" fontSize="16" fontWeight="900" fill="#16A34A">
        =
      </text>
    </svg>
  );
}

function FractionBarSvg({ total, shaded }: { total: number; shaded: number }) {
  const segW = 240 / total;
  return (
    <svg width="256" height="54" viewBox="0 0 256 54">
      {Array.from({ length: total }).map((_, idx) => (
        <rect key={idx} x={8 + idx * segW} y="8" width={segW} height="36" fill={idx < shaded ? '#22C55E' : '#FFFFFF'} stroke="#1E293B" strokeWidth="2" />
      ))}
    </svg>
  );
}

function Shape2DDiagram({ shape }: { shape: string }) {
  if (shape === 'trapezoid') {
    return (
      <svg width="220" height="118" viewBox="0 0 220 118">
        <polygon points="62,22 158,22 192,96 28,96" fill="#E0F2FE" stroke="#0284C7" strokeWidth="3" />
        <text x="110" y="16" textAnchor="middle" fontSize="12" fontWeight="800" fill="#0369A1">→</text>
        <text x="110" y="112" textAnchor="middle" fontSize="12" fontWeight="800" fill="#0369A1">→</text>
      </svg>
    );
  }
  if (shape === 'rectangle_sym') {
    return (
      <svg width="220" height="122" viewBox="0 0 220 122">
        <rect x="34" y="24" width="152" height="74" fill="#DCFCE7" stroke="#15803D" strokeWidth="3" />
        <line x1="110" y1="10" x2="110" y2="112" stroke="#EF4444" strokeWidth="2.5" strokeDasharray="6 4" />
        <line x1="18" y1="61" x2="202" y2="61" stroke="#EF4444" strokeWidth="2.5" strokeDasharray="6 4" />
      </svg>
    );
  }
  return (
    <svg width="220" height="118" viewBox="0 0 220 118">
      <polygon points="72,22 178,22 148,96 42,96" fill="#FEF3C7" stroke="#D97706" strokeWidth="3" />
      <line x1="125" y1="16" x2="125" y2="28" stroke="#B45309" strokeWidth="2.5" />
      <line x1="95" y1="90" x2="95" y2="102" stroke="#B45309" strokeWidth="2.5" />
      <line x1="52" y1="57" x2="62" y2="61" stroke="#B45309" strokeWidth="2.5" />
      <line x1="158" y1="57" x2="168" y2="61" stroke="#B45309" strokeWidth="2.5" />
    </svg>
  );
}

function Solid3DDiagram({ solid }: { solid: string }) {
  if (solid === 'square_pyramid') {
    return (
      <svg width="200" height="140" viewBox="0 0 200 140">
        <polygon points="100,14 40,104 128,118" fill="#DCFCE7" stroke="#15803D" strokeWidth="2.5" />
        <polygon points="100,14 128,118 168,88" fill="#86EFAC" stroke="#15803D" strokeWidth="2.5" />
        <line x1="40" y1="104" x2="82" y2="76" stroke="#15803D" strokeWidth="2" strokeDasharray="5 4" />
        <line x1="82" y1="76" x2="168" y2="88" stroke="#15803D" strokeWidth="2" strokeDasharray="5 4" />
        <line x1="100" y1="14" x2="82" y2="76" stroke="#15803D" strokeWidth="2" strokeDasharray="5 4" />
      </svg>
    );
  }
  if (solid === 'cube') {
    return (
      <svg width="200" height="140" viewBox="0 0 200 140">
        <polygon points="56,48 128,48 128,120 56,120" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.5" />
        <polygon points="56,48 86,22 158,22 128,48" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2.5" />
        <polygon points="128,48 158,22 158,94 128,120" fill="#7DD3FC" stroke="#0284C7" strokeWidth="2.5" />
        <line x1="86" y1="22" x2="86" y2="94" stroke="#0369A1" strokeWidth="1.8" strokeDasharray="4 4" />
        <line x1="56" y1="120" x2="86" y2="94" stroke="#0369A1" strokeWidth="1.8" strokeDasharray="4 4" />
        <line x1="86" y1="94" x2="158" y2="94" stroke="#0369A1" strokeWidth="1.8" strokeDasharray="4 4" />
      </svg>
    );
  }
  return (
    <svg width="210" height="140" viewBox="0 0 210 140">
      <polygon points="44,104 94,30 144,104" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.5" />
      <polygon points="94,30 144,104 184,78 134,14" fill="#FDE68A" stroke="#D97706" strokeWidth="2.5" />
      <line x1="44" y1="104" x2="84" y2="78" stroke="#B45309" strokeWidth="2" strokeDasharray="4 4" />
      <line x1="84" y1="78" x2="184" y2="78" stroke="#B45309" strokeWidth="2" strokeDasharray="4 4" />
      <line x1="84" y1="78" x2="134" y2="14" stroke="#B45309" strokeWidth="2" strokeDasharray="4 4" />
    </svg>
  );
}

function SymmetryFoldDiagram({ axis, leftCells }: { axis: string; leftCells: number[] }) {
  const cell = 30;
  const set = new Set(leftCells);
  return (
    <svg width="144" height="144" viewBox="0 0 144 144">
      {Array.from({ length: 16 }).map((_, idx) => {
        const r = Math.floor(idx / 4);
        const c = idx % 4;
        return (
          <rect
            key={idx}
            x={12 + c * cell}
            y={12 + r * cell}
            width={cell}
            height={cell}
            fill={set.has(idx) ? '#0EA5E9' : '#FFFFFF'}
            stroke="#475569"
            strokeWidth="1.8"
          />
        );
      })}
      <line x1="72" y1="4" x2="72" y2="140" stroke="#EF4444" strokeWidth="3" strokeDasharray="6 4" />
      {axis === 'quad' && <line x1="4" y1="72" x2="140" y2="72" stroke="#EF4444" strokeWidth="3" strokeDasharray="6 4" />}
    </svg>
  );
}

function LineChartDiagram({
  title,
  labels,
  values,
  min,
  max
}: {
  title: string;
  labels: string[];
  values: number[];
  min: number;
  max: number;
}) {
  const W = 320;
  const H = 180;
  const padL = 42;
  const padR = 20;
  const padT = 26;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const range = Math.max(1, max - min);

  const pts = values.map((v, i) => ({
    x: padL + (i / Math.max(1, values.length - 1)) * plotW,
    y: padT + plotH - ((v - min) / range) * plotH,
    v,
    label: labels[i] || ''
  }));

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <text x={W / 2} y="15" textAnchor="middle" fontSize="12" fontWeight="900" fill="#1E293B">
        {title}
      </text>
      {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
        const y = padT + plotH * (1 - t);
        const val = Math.round(min + range * t);
        return (
          <g key={idx}>
            <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#E2E8F0" strokeWidth="1.5" />
            <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fontWeight="700" fill="#64748B">
              {val}
            </text>
          </g>
        );
      })}
      <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#334155" strokeWidth="2" />
      <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="#334155" strokeWidth="2" />
      <polyline fill="none" stroke="#0EA5E9" strokeWidth="3" points={pts.map((p) => `${p.x},${p.y}`).join(' ')} />
      {pts.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="5" fill="#0284C7" stroke="#FFFFFF" strokeWidth="2" />
          <text x={p.x} y={p.y - 9} textAnchor="middle" fontSize="10" fontWeight="900" fill="#0369A1">
            {p.v}
          </text>
          <text x={p.x} y={H - 10} textAnchor="middle" fontSize="10" fontWeight="800" fill="#334155">
            {p.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

function BarChartDiagram({ labels, values, max }: { labels: string[]; values: number[]; max: number }) {
  const W = 300;
  const H = 165;
  const padL = 34;
  const padB = 28;
  const padT = 18;
  const plotH = H - padT - padB;
  const barW = 36;
  const gap = (W - padL - 20 - labels.length * barW) / Math.max(1, labels.length + 1);
  const colors = ['#22C55E', '#0EA5E9', '#F59E0B', '#EC4899'];

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#334155" strokeWidth="2" />
      <line x1={padL} y1={H - padB} x2={W - 14} y2={H - padB} stroke="#334155" strokeWidth="2" />
      {values.map((v, i) => {
        const bh = (v / Math.max(1, max)) * plotH;
        const x = padL + gap + i * (barW + gap);
        const y = H - padB - bh;
        return (
          <g key={i}>
            <rect x={x} y={y} width={barW} height={bh} rx="6" fill={colors[i % colors.length]} />
            <text x={x + barW / 2} y={y - 5} textAnchor="middle" fontSize="11" fontWeight="900" fill="#1E293B">
              {v}
            </text>
            <text x={x + barW / 2} y={H - 10} textAnchor="middle" fontSize="11" fontWeight="800" fill="#334155">
              {labels[i]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function CompositeLDiagram({ topW, topH, botW, botH }: { topW: number; topH: number; botW: number; botH: number }) {
  const scale = 16;
  const x0 = 58;
  const y0 = 18;
  const tw = topW * scale;
  const th = topH * scale;
  const bw = botW * scale;
  const bh = botH * scale;
  const W = x0 + Math.max(tw, bw) + 46;
  const H = y0 + th + bh + 34;

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <rect x={x0} y={y0} width={tw} height={th} fill="#DCFCE7" stroke="#15803D" strokeWidth="2.5" />
      <rect x={x0} y={y0 + th} width={bw} height={bh} fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.5" />
      <text x={x0 - 8} y={y0 + th / 2 + 4} textAnchor="end" fontSize="12" fontWeight="900" fill="#15803D">
        {topH} u
      </text>
      <text x={x0 - 8} y={y0 + th + bh / 2 + 4} textAnchor="end" fontSize="12" fontWeight="900" fill="#0369A1">
        {botH} u
      </text>
      <text x={x0 + tw / 2} y={y0 - 5} textAnchor="middle" fontSize="12" fontWeight="900" fill="#15803D">
        {topW} u
      </text>
      <text x={x0 + bw / 2} y={y0 + th + bh + 18} textAnchor="middle" fontSize="12" fontWeight="900" fill="#0369A1">
        {botW} u
      </text>
    </svg>
  );
}

function SingleSpinner({ cx, cy, r, values, title }: { cx: number; cy: number; r: number; values: number[]; title: string }) {
  const fills = ['#BAE6FD', '#FDE68A', '#BBF7D0', '#FBCFE8'];
  const n = values.length;
  return (
    <g>
      <text x={cx} y={cy - r - 12} textAnchor="middle" fontSize="13" fontWeight="900" fill="#1E293B">
        {title}
      </text>
      {values.map((val, i) => {
        const a1 = (i / n) * 2 * Math.PI - Math.PI / 2;
        const a2 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2;
        const mid = (a1 + a2) / 2;
        const x1 = cx + r * Math.cos(a1);
        const y1 = cy + r * Math.sin(a1);
        const x2 = cx + r * Math.cos(a2);
        const y2 = cy + r * Math.sin(a2);
        const largeArc = a2 - a1 > Math.PI ? 1 : 0;
        const d = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
        return (
          <g key={i}>
            <path d={d} fill={fills[i % fills.length]} stroke="#1E293B" strokeWidth="2.5" />
            <circle cx={cx + Math.cos(mid) * (r * 0.56)} cy={cy + Math.sin(mid) * (r * 0.56)} r="13" fill="#FFFFFF" />
            <text
              x={cx + Math.cos(mid) * (r * 0.56)}
              y={cy + Math.sin(mid) * (r * 0.56) + 5}
              textAnchor="middle"
              fontSize="14"
              fontWeight="900"
              fill="#0F172A"
            >
              {val}
            </text>
          </g>
        );
      })}
      <circle cx={cx} cy={cy} r="5" fill="#1E293B" />
      <line x1={cx} y1={cy} x2={cx + 8} y2={cy - 22} stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
    </g>
  );
}

function DualSpinnersDiagram({ a, b }: { a: number[]; b: number[] }) {
  return (
    <svg width="310" height="162" viewBox="0 0 310 162">
      <SingleSpinner cx={82} cy={92} r={58} values={a} title="Spinner A" />
      <SingleSpinner cx={228} cy={92} r={58} values={b} title="Spinner B" />
    </svg>
  );
}

function FractionRemainderDiagram({
  total,
  firstPart,
  secondPart,
  leftPart
}: {
  total: number;
  firstPart: number;
  secondPart: number;
  leftPart: number;
}) {
  const W = 280;
  const w1 = (firstPart / total) * W;
  const w2 = (secondPart / total) * W;
  const w3 = (leftPart / total) * W;
  return (
    <svg width="300" height="84" viewBox="0 0 300 84">
      <text x="150" y="16" textAnchor="middle" fontSize="12" fontWeight="900" fill="#1E293B">
        Total = {total}
      </text>
      <rect x="10" y="24" width={w1} height="34" fill="#38BDF8" stroke="#1E293B" strokeWidth="2" />
      <rect x={10 + w1} y="24" width={w2} height="34" fill="#F87171" stroke="#1E293B" strokeWidth="2" />
      <rect x={10 + w1 + w2} y="24" width={w3} height="34" fill="#4ADE80" stroke="#1E293B" strokeWidth="2" />
      <text x={10 + w1 / 2} y="46" textAnchor="middle" fontSize="11" fontWeight="900" fill="#0F172A">1°</text>
      <text x={10 + w1 + w2 / 2} y="46" textAnchor="middle" fontSize="11" fontWeight="900" fill="#0F172A">2°</text>
      <text x={10 + w1 + w2 + w3 / 2} y="46" textAnchor="middle" fontSize="12" fontWeight="900" fill="#0F172A">?</text>
      <text x={10 + w1 + (w2 + w3) / 2} y="76" textAnchor="middle" fontSize="11" fontWeight="800" fill="#475569">
        ← Resto / Remainder →
      </text>
    </svg>
  );
}

function PercentageGridDiagram({ percent, label }: { percent: number; label?: string }) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const cell = 13;
  const gap = 2;
  const pad = 12;
  const gridSize = 10 * cell + 9 * gap;
  return (
    <svg width={gridSize + pad * 2 + 95} height={gridSize + pad * 2} viewBox={`0 0 ${gridSize + pad * 2 + 95} ${gridSize + pad * 2}`}>
      {Array.from({ length: 100 }).map((_, idx) => {
        const r = Math.floor(idx / 10);
        const c = idx % 10;
        const filled = idx < clamped;
        return (
          <rect
            key={idx}
            x={pad + c * (cell + gap)}
            y={pad + r * (cell + gap)}
            width={cell}
            height={cell}
            rx="2.5"
            fill={filled ? '#22C55E' : '#FFFFFF'}
            stroke={filled ? '#15803D' : '#CBD5E1'}
            strokeWidth="1.2"
          />
        );
      })}
      <text x={gridSize + pad * 2 + 44} y={pad + 58} textAnchor="middle" fontSize="22" fontWeight="900" fill="#15803D">
        {clamped}%
      </text>
      <text x={gridSize + pad * 2 + 44} y={pad + 80} textAnchor="middle" fontSize="11" fontWeight="800" fill="#475569">
        {label || `${clamped} / 100`}
      </text>
      <text x={gridSize + pad * 2 + 44} y={pad + 100} textAnchor="middle" fontSize="10" fontWeight="700" fill="#64748B">
        Resto: {100 - clamped}%
      </text>
    </svg>
  );
}

function AverageBarsDiagram({
  labels,
  values,
  targetAvg,
  missingIndex
}: {
  labels: string[];
  values: number[];
  targetAvg?: number;
  missingIndex?: number;
}) {
  const W = 290;
  const H = 160;
  const padL = 34;
  const padB = 28;
  const padT = 22;
  const maxVal = Math.max(10, ...values, targetAvg ?? 0) * 1.15;
  const plotW = W - padL - 18;
  const plotH = H - padT - padB;
  const count = Math.max(1, values.length);
  const gap = 14;
  const barW = Math.min(44, (plotW - gap * (count + 1)) / count);
  const colors = ['#38BDF8', '#4ADE80', '#FBBF24', '#F87171', '#A78BFA'];

  const avgY = targetAvg !== undefined ? padT + plotH - (targetAvg / maxVal) * plotH : null;

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#334155" strokeWidth="2" />
      <line x1={padL} y1={H - padB} x2={W - 10} y2={H - padB} stroke="#334155" strokeWidth="2" />

      {values.map((v, i) => {
        const isMissing = missingIndex === i;
        const bh = isMissing ? plotH * 0.55 : (v / maxVal) * plotH;
        const x = padL + gap + i * (barW + gap);
        const y = H - padB - bh;
        return (
          <g key={i}>
            <rect
              x={x}
              y={y}
              width={barW}
              height={bh}
              rx="6"
              fill={isMissing ? '#FEF3C7' : colors[i % colors.length]}
              stroke={isMissing ? '#D97706' : '#1E293B'}
              strokeWidth={isMissing ? '2.5' : '1.5'}
              strokeDasharray={isMissing ? '5 4' : undefined}
            />
            <text x={x + barW / 2} y={y - 6} textAnchor="middle" fontSize="12" fontWeight="900" fill={isMissing ? '#B45309' : '#1E293B'}>
              {isMissing ? '?' : v}
            </text>
            <text x={x + barW / 2} y={H - 10} textAnchor="middle" fontSize="11" fontWeight="800" fill="#334155">
              {labels[i] || `#${i + 1}`}
            </text>
          </g>
        );
      })}

      {avgY !== null && targetAvg !== undefined && (
        <g>
          <line x1={padL} y1={avgY} x2={W - 10} y2={avgY} stroke="#EF4444" strokeWidth="2.5" strokeDasharray="6 4" />
          <rect x={W - 72} y={avgY - 12} width="64" height="18" rx="6" fill="#FEE2E2" stroke="#EF4444" strokeWidth="1.2" />
          <text x={W - 40} y={avgY + 1} textAnchor="middle" fontSize="10" fontWeight="900" fill="#B91C1C">
            Prom = {targetAvg}
          </text>
        </g>
      )}
    </svg>
  );
}
