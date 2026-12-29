import {
  Bar,
  BarChart as RechartsBarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  XAxis,
} from 'recharts';
import { chartColors } from '../../lib/colors';

const MONO = '"Geist Mono Variable", "Geist Mono", ui-monospace, monospace';

type BarChartProps = {
  data: { label: string; value: number }[];
  height?: number;
  // The value above each bar. Turn it off when the chart is only a rough trend.
  showValues?: boolean;
};

// Grey bars with the latest one in ink. No gridlines and no legend (docs/12-design.md).
export function BarChart({ data, height = 210, showValues = true }: BarChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RechartsBarChart data={data} margin={{ top: 20, right: 0, bottom: 0, left: 0 }}>
        <XAxis
          dataKey="label"
          axisLine={false}
          tickLine={false}
          tick={{ fontFamily: MONO, fontSize: 10, fill: chartColors.axis }}
        />
        <Bar dataKey="value" radius={[4, 4, 0, 0]} isAnimationActive={false}>
          {data.map((point, index) => (
            <Cell
              key={point.label}
              fill={index === data.length - 1 ? chartColors.latestBar : chartColors.bar}
            />
          ))}
          {showValues && (
            <LabelList
              dataKey="value"
              position="top"
              style={{ fontFamily: MONO, fontSize: 11, fill: chartColors.label }}
            />
          )}
        </Bar>
      </RechartsBarChart>
    </ResponsiveContainer>
  );
}
