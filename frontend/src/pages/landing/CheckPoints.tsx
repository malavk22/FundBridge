type CheckPointsProps = { points: { title: string; text: string }[] };

// A list of green-tick points with a thin line above each. Used in the audience cards and the data room section.
export function CheckPoints({ points }: CheckPointsProps) {
  return (
    <div>
      {points.map((point) => (
        <div key={point.title} className="flex gap-3 border-t border-line-soft py-3">
          <span aria-hidden="true" className="font-semibold text-green-ink">
            ✓
          </span>
          <div>
            <p className="text-base font-medium text-ink">{point.title}</p>
            <p className="mt-0.5 text-sm leading-normal">{point.text}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
