import { Cell, Pie, PieChart, Tooltip } from 'recharts';
import { usageColors, usageRest } from '../../lib/colors';
import { hundredths, usageCategories, type UsageValues } from './fundUsage';

// The split as a pie. It changes while typing. The part that is not assigned yet is pale grey.
// The names and numbers are in the rows next to it, so the colours are never the only clue.
export function FundUsagePie({ values, total }: { values: UsageValues; total: number }) {
  const slices = usageCategories.map(({ id, label }) => ({
    label,
    pct: (hundredths(values[id]) ?? 0) / 100,
    color: usageColors[id],
  }));
  if (total < 10000) {
    slices.push({ label: 'Not assigned', pct: (10000 - total) / 100, color: usageRest });
  }
  const shown = slices.filter((slice) => slice.pct > 0);
  const words = shown.map((slice) => `${slice.label} ${slice.pct}%`).join(', ');
  return (
    <div role="img" aria-label={`Use of funds: ${words}`} className="mx-auto w-[200px]">
      <PieChart width={200} height={200} accessibilityLayer={false}>
        <Pie
          data={shown}
          dataKey="pct"
          nameKey="label"
          outerRadius={96}
          startAngle={90}
          endAngle={-270}
          strokeWidth={2}
          isAnimationActive={false}
        >
          {shown.map((slice) => (
            <Cell key={slice.label} fill={slice.color} />
          ))}
        </Pie>
        <Tooltip formatter={(value) => `${value}%`} />
      </PieChart>
    </div>
  );
}
