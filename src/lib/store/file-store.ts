import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { FollowUp, HairRequest, NewHairRequest, RequestStore } from "./types";

/** Deleted requests stay in the file as a record; the site never shows them. */
type StoredRow = HairRequest & { deletedAt: string | null; deletedBy: string | null };

/**
 * Keeps requests in a JSON file. For trying the site out on your own computer
 * without a database. Not for serverless hosts like Vercel, whose disks are
 * wiped between requests; use DATABASE_URL there.
 */
export function createFileStore(filePath: string): RequestStore {
  const file = path.resolve(filePath);
  // Changes are queued one after another so two quick saves can't clobber each other.
  let queue: Promise<unknown> = Promise.resolve();

  async function load(): Promise<StoredRow[]> {
    try {
      const rows = JSON.parse(await readFile(file, "utf8")) as Partial<StoredRow>[];
      // Fill in fields added after older files were written.
      return rows.map(
        (r) =>
          ({
            ...r,
            repeatWeeks: r.repeatWeeks ?? null,
            createdFrom: r.createdFrom ?? null,
            completedBy: r.completedBy ?? null,
            deletedAt: r.deletedAt ?? null,
            deletedBy: r.deletedBy ?? null,
          }) as StoredRow,
      );
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw error;
    }
  }

  async function save(rows: StoredRow[]): Promise<void> {
    await mkdir(path.dirname(file), { recursive: true });
    const temp = `${file}.${process.pid}.tmp`;
    await writeFile(temp, JSON.stringify(rows, null, 2));
    await rename(temp, file);
  }

  function visible(rows: StoredRow[]): HairRequest[] {
    return rows
      .filter((r) => !r.deletedAt)
      .map((r) => {
        const request: Partial<StoredRow> = { ...r };
        delete request.deletedAt;
        delete request.deletedBy;
        return request as HairRequest;
      });
  }

  function newRow(input: NewHairRequest, createdFrom: string | null = null): StoredRow {
    return {
      ...input,
      id: randomUUID(),
      status: "open",
      createdFrom,
      createdAt: new Date().toISOString(),
      completedAt: null,
      completedBy: null,
      deletedAt: null,
      deletedBy: null,
    };
  }

  function mutate<T>(change: (rows: StoredRow[]) => { rows: StoredRow[]; result: T }): Promise<T> {
    const run = queue.then(async () => {
      const { rows, result } = change(await load());
      await save(rows);
      return result;
    });
    queue = run.catch(() => {});
    return run;
  }

  const live = (rows: StoredRow[], id: string) => rows.find((r) => r.id === id && !r.deletedAt);

  return {
    async list() {
      await queue;
      return visible(await load());
    },

    async get(id) {
      await queue;
      return visible(await load()).find((r) => r.id === id) ?? null;
    },

    create(input) {
      const row = newRow(input);
      return mutate((rows) => ({ rows: [...rows, row], result: visible([row])[0] }));
    },

    complete(id: string, completedBy: string, followUp: FollowUp) {
      return mutate((rows) => {
        const current = live(rows, id);
        if (!current || current.status !== "open") return { rows, result: undefined };
        const finished: StoredRow = { ...current, status: "done", completedAt: new Date().toISOString(), completedBy };
        const next = followUp(visible([finished])[0]);
        const alreadyHasNext = rows.some((r) => r.createdFrom === id);
        return {
          rows: [...rows.map((r) => (r.id === id ? finished : r)), ...(next && !alreadyHasNext ? [newRow(next, id)] : [])],
          result: undefined,
        };
      });
    },

    reopen(id: string) {
      return mutate((rows) => {
        const current = live(rows, id);
        if (!current || current.status !== "done") return { rows, result: undefined };
        return {
          rows: rows
            // The repeat it added was never acted on, so it goes for good.
            .filter((r) => !(r.createdFrom === id && r.status === "open" && !r.deletedAt))
            .map((r) => {
              if (r.id === id) return { ...r, status: "open" as const, completedAt: null, completedBy: null };
              // A repeat that staff deleted stays as a record, but no longer blocks a new one.
              if (r.createdFrom === id && r.deletedAt) return { ...r, createdFrom: null };
              return r;
            }),
          result: undefined,
        };
      });
    },

    stopRepeating(id: string) {
      return mutate((rows) => ({
        rows: rows.map((r) => (r.id === id && !r.deletedAt ? { ...r, repeatWeeks: null } : r)),
        result: undefined,
      }));
    },

    remove(id: string, deletedBy: string) {
      return mutate((rows) => ({
        rows: rows.map((r) => (r.id === id && !r.deletedAt ? { ...r, deletedAt: new Date().toISOString(), deletedBy } : r)),
        result: undefined,
      }));
    },
  };
}
