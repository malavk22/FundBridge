import {
  Bar,
  BarChart as RechartsBarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  XAxis,
} from 'recharts';

// Recharts takes colours as values, not classes. These are `field`, `ink` and `muted` from the design tokens.
const GREY = '#D9DBDF';
const INK = '#111214';
const MUTED = '#6B6E76';
const MONO = '"Geist Mono Variable", "Geist Mono", ui-monospace, monospace';

type BarChartProps = { data: { label: string; value: number }[]; height?: number };

// Grey bars with the latest one in ink. No gridlines and no legend (docs/12-design.md).
export function BarChart({ data, height = 210 }: BarChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RechartsBarChart data={data} margin={{ top: 20, right: 0, bottom: 0, left: 0 }}>
        <XAxis
          dataKey="label"
          axisLine={false}
          tickLine={false}
          tick={{ fontFamily: MONO, fontSize: 10, fill: MUTED }}
        />
        <Bar dataKey="value" radius={[4, 4, 0, 0]} isAnimationActive={false}>
          {data.map((point, index) => (
            <Cell key={point.label} fill={index === data.length - 1 ? INK : GREY} />
          ))}
          <LabelList
            dataKey="value"
            position="top"
            style={{ fontFamily: MONO, fontSize: 11, fill: INK }}
          />
        </Bar>
      </RechartsBarChart>
    </ResponsiveContainer>
  );
}
