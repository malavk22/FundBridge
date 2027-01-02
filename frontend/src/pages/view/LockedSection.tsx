import { LockedCard } from '../../components/ui/LockedCard';

// Shown in place of a section the viewer may not see yet. names: "Financials", "Team and Traction".
export function LockedSection({ names }: { names: string[] }) {
  const list =
    names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
  const isOne = names.length === 1 && ['Team', 'Traction'].includes(names[0]);
  return (
    <LockedCard title={`${list} ${isOne ? 'is' : 'are'} locked`}>
      <span className="font-medium text-ink">Unlocks after connection.</span> The founder has to
      accept your connection request first.
    </LockedCard>
  );
}
