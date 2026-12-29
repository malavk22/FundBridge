// Fills the lookup tables. Safe to run many times: existing rows are updated, not duplicated.
// Run with: npm run db:seed
import { PrismaClient } from '@prisma/client';
import { pathToFileURL } from 'node:url';
import { citiesByState, docTypes, sectors, stages } from './lookups.data.js';

async function seedStages(prisma: PrismaClient) {
  for (const stage of stages) {
    await prisma.stage.upsert({
      where: { code: stage.code },
      update: { label: stage.label, sortOrder: stage.sortOrder },
      create: stage,
    });
  }
}

async function seedDocTypes(prisma: PrismaClient) {
  for (const docType of docTypes) {
    await prisma.docType.upsert({
      where: { code: docType.code },
      update: { label: docType.label },
      create: docType,
    });
  }
}

async function seedLocations(prisma: PrismaClient) {
  for (const [state, cities] of Object.entries(citiesByState)) {
    for (const city of cities) {
      await prisma.location.upsert({
        where: { state_city: { state, city } },
        update: {},
        create: { state, city },
      });
    }
  }
}

// Sector names are not unique on their own (two parents could both have "Other"),
// so a sector is found by name + parent.
async function findOrCreateSector(prisma: PrismaClient, name: string, parentId: string | null) {
  const existing = await prisma.sector.findFirst({ where: { name, parentId } });
  if (existing) return existing;
  return prisma.sector.create({ data: { name, parentId } });
}

async function seedSectors(prisma: PrismaClient) {
  for (const sector of sectors) {
    const parent = await findOrCreateSector(prisma, sector.name, null);
    for (const childName of sector.children) {
      await findOrCreateSector(prisma, childName, parent.id);
    }
  }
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
