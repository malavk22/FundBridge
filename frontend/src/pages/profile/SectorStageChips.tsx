import type { ReactNode } from 'react';
import type { Sector, Stage } from '../../api/lookups';
import { Chip } from '../../components/ui/Chip';

type Props = {
  sectors: Sector[]; // the main sectors only
  stages: Stage[];
  sectorId: string;
  stageId: string;
  onSector: (id: string) => void;
  onStage: (id: string) => void;
  // The sub-sector choice, shown between the sectors and the stages
  subSector?: ReactNode;
};

// The two rows of chips: what the startup does, and how far along it is
export function SectorStageChips({
  sectors,
  stages,
  sectorId,
  stageId,
  onSector,
  onStage,
  subSector,
}: Props) {
  return (
    <>
      <div role="group" aria-labelledby="sector-label">
        <p id="sector-label" className="mb-2 text-[13px] font-medium text-ink">
          Sector
        </p>
        <div className="flex flex-wrap gap-1.5">
          {sectors.map((sector) => (
            <Chip
              key={sector.id}
              selected={sectorId === sector.id}
              onClick={() => onSector(sector.id)}
            >
              {sector.name}
            </Chip>
          ))}
        </div>
      </div>
      {subSector}
      <div role="group" aria-labelledby="stage-label">
        <p id="stage-label" className="mb-2 text-[13px] font-medium text-ink">
          Stage
        </p>
        <div className="flex flex-wrap gap-1.5">
          {stages.map((stage) => (
            <Chip key={stage.id} selected={stageId === stage.id} onClick={() => onStage(stage.id)}>
              {stage.label}
            </Chip>
          ))}
        </div>
      </div>
    </>
  );
}
