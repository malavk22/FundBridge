// Fills the lookup tables. Safe to run many times: existing rows are not duplicated.
// Run with: npm run db:seed
import { PrismaClient } from '@prisma/client';
import { pathToFileURL } from 'node:url';
import { citiesByState, docTypes, sectors, stages } from './lookups.data.js';

// Each table is filled with one read and one insert (createMany) instead of one call per row,
// because every call to a hosted database (Neon) costs a network round trip.
// Safe to run many times: rows that exist are left alone, and a changed label is updated.

async function seedStages(prisma: PrismaClient) {
  const existing = await prisma.stage.findMany();
  const byCode = new Map(existing.map((row) => [row.code, row]));

  const missing = stages.filter((stage) => !byCode.has(stage.code));
  await prisma.stage.createMany({ data: missing, skipDuplicates: true });

  for (const stage of stages) {
    const row = byCode.get(stage.code);
    if (row && (row.label !== stage.label || row.sortOrder !== stage.sortOrder)) {
      await prisma.stage.update({
        where: { code: stage.code },
        data: { label: stage.label, sortOrder: stage.sortOrder },
      });
    }
  }
}

async function seedDocTypes(prisma: PrismaClient) {
  const existing = await prisma.docType.findMany();
  const byCode = new Map(existing.map((row) => [row.code, row]));

  const missing = docTypes.filter((docType) => !byCode.has(docType.code));
  await prisma.docType.createMany({ data: missing, skipDuplicates: true });

  for (const docType of docTypes) {
    const row = byCode.get(docType.code);
    if (row && row.label !== docType.label) {
      await prisma.docType.update({
        where: { code: docType.code },
        data: { label: docType.label },
      });
    }
  }
}

async function seedLocations(prisma: PrismaClient) {
  const data = Object.entries(citiesByState).flatMap(([state, cities]) =>
    cities.map((city) => ({ state, city })),
  );
  // state + city is unique, so rows that exist are skipped
  await prisma.location.createMany({ data, skipDuplicates: true });
}

// Sector names are not unique on their own (two parents could both have "Other"),
// so a sector is identified by its parent and its name.
async function seedSectors(prisma: PrismaClient) {
  const key = (parentId: string | null, name: string) => `${parentId ?? 'top'}:${name}`;

  const existingParents = await prisma.sector.findMany({ where: { parentId: null } });
  const haveParents = new Set(existingParents.map((row) => key(null, row.name)));
  const newParents = sectors
    .filter((sector) => !haveParents.has(key(null, sector.name)))
    .map((sector) => ({ name: sector.name }));
  await prisma.sector.createMany({ data: newParents });

  // Read the top-level sectors again to get the ids of the ones just created
  const parents = await prisma.sector.findMany({ where: { parentId: null } });
  const parentIdByName = new Map(parents.map((row) => [row.name, row.id]));

  const existingChildren = await prisma.sector.findMany({ where: { parentId: { not: null } } });
  const haveChildren = new Set(existingChildren.map((row) => key(row.parentId, row.name)));
  const newChildren = sectors.flatMap((sector) => {
    const parentId = parentIdByName.get(sector.name) ?? null;
    return sector.children
      .filter((name) => !haveChildren.has(key(parentId, name)))
      .map((name) => ({ name, parentId }));
  });
  await prisma.sector.createMany({ data: newChildren });
}

export async function seedLookups(prisma: PrismaClient) {
  await seedStages(prisma);
  await seedDocTypes(prisma);
  await seedLocations(prisma);
  await seedSectors(prisma);
}

// Only run when this file is started directly, not when another seed script imports it
const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  const prisma = new PrismaClient();
  try {
    await seedLookups(prisma);
    console.log('Lookups seeded.');
  } catch (error) {
    console.error('Seeding lookups failed:', error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
