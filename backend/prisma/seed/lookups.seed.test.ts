import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/lib/prisma.js';
import { citiesByState, docTypes, sectors, stages } from './lookups.data.js';
import { seedLookups } from './lookups.seed.js';

// resetDatabase does not touch the lookup tables, so empty them here (sub-sectors before their parents)
beforeEach(async () => {
  await prisma.sector.deleteMany({ where: { parentId: { not: null } } });
  await prisma.sector.deleteMany();
  await prisma.location.deleteMany();
  await prisma.docType.deleteMany();
  await prisma.stage.deleteMany();
});

const expectedCounts = {
  stages: stages.length,
  docTypes: docTypes.length,
  locations: Object.values(citiesByState).flat().length,
  sectors: sectors.length + sectors.flatMap((sector) => sector.children).length,
};

async function readCounts() {
  return {
    stages: await prisma.stage.count(),
    docTypes: await prisma.docType.count(),
    locations: await prisma.location.count(),
    sectors: await prisma.sector.count(),
  };
}

describe('seedLookups', () => {
  it('fills every lookup table', async () => {
    expect(await readCounts()).toEqual({ stages: 0, docTypes: 0, locations: 0, sectors: 0 });
    await seedLookups(prisma);
    expect(await readCounts()).toEqual(expectedCounts);
  });

  it('can run twice without duplicating rows', async () => {
    await seedLookups(prisma);
    await seedLookups(prisma);
    expect(await readCounts()).toEqual(expectedCounts);
  });

  it('puts each sub-sector under the right parent, even when two parents share a name', async () => {
    await seedLookups(prisma);
    for (const sector of sectors) {
      const parent = await prisma.sector.findFirstOrThrow({
        where: { name: sector.name, parentId: null },
      });
      const children = await prisma.sector.findMany({ where: { parentId: parent.id } });
      expect(children.map((child) => child.name).sort()).toEqual([...sector.children].sort());
    }
  });

  it('repairs a changed label and adds a missing row', async () => {
    await seedLookups(prisma);
    await prisma.stage.update({
      where: { code: stages[0].code },
      data: { label: 'Changed by hand' },
    });
    await prisma.docType.delete({ where: { code: docTypes[0].code } });
    await seedLookups(prisma);
    expect((await prisma.stage.findUniqueOrThrow({ where: { code: stages[0].code } })).label).toBe(
      stages[0].label,
    );
    expect(await prisma.docType.count()).toBe(docTypes.length);
  });
});
