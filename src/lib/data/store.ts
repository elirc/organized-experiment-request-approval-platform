import { promises as fs } from "node:fs";
import path from "node:path";

import { createSeedDatabase } from "@/lib/data/seed-data";
import { MockDatabase } from "@/lib/domain/types";

let writeQueue = Promise.resolve();

function cloneDatabase(db: MockDatabase): MockDatabase {
  return JSON.parse(JSON.stringify(db)) as MockDatabase;
}

function getDataDirectory(): string {
  return process.env.RAP_DATA_DIRECTORY || path.join(process.cwd(), "data");
}

function getDatabasePath(): string {
  return path.join(getDataDirectory(), "mock-db.json");
}

async function ensureDatabaseFile(): Promise<void> {
  await fs.mkdir(getDataDirectory(), { recursive: true });

  try {
    await fs.access(getDatabasePath());
  } catch {
    const seed = createSeedDatabase();
    await fs.writeFile(getDatabasePath(), JSON.stringify(seed, null, 2), "utf8");
  }
}

export async function readDatabase(): Promise<MockDatabase> {
  await ensureDatabaseFile();
  const raw = await fs.readFile(getDatabasePath(), "utf8");
  return JSON.parse(raw) as MockDatabase;
}

export async function updateDatabase<T>(
  mutate: (db: MockDatabase) => T | Promise<T>,
): Promise<T> {
  let result!: T;

  writeQueue = writeQueue
    .catch(() => undefined)
    .then(async () => {
      const current = await readDatabase();
      const workingCopy = cloneDatabase(current);
      result = await mutate(workingCopy);
      workingCopy.meta.updatedAt = new Date().toISOString();
      await fs.writeFile(getDatabasePath(), JSON.stringify(workingCopy, null, 2), "utf8");
    });

  await writeQueue;
  return result;
}
