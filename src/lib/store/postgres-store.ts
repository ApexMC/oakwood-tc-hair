import "server-only";
import postgres, { type Sql, type TransactionSql } from "postgres";
import type { FollowUp, HairRequest, NewHairRequest, RequestStatus, RequestStore } from "./types";

type Row = {
  id: string;
  resident_name: string;
  services: string[];
  hall: string;
  week_start: string | null;
  repeat_weeks: number | null;
  notes: string;
  status: RequestStatus;
  created_from: string | null;
  created_at: Date;
  completed_at: Date | null;
  completed_by: string | null;
};

const isUuid = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

function toRequest(row: Row): HairRequest {
  return {
    id: row.id,
    residentName: row.resident_name,
    services: row.services,
    hall: row.hall,
    weekStart: row.week_start,
    repeatWeeks: row.repeat_weeks === null ? null : Number(row.repeat_weeks),
    notes: row.notes,
    status: row.status,
    createdFrom: row.created_from,
    createdAt: new Date(row.created_at).toISOString(),
    completedAt: row.completed_at ? new Date(row.completed_at).toISOString() : null,
    completedBy: row.completed_by,
  };
}

function sslFor(url: string): false | "require" | undefined {
  if (/[?&]sslmode=/.test(url)) return undefined; // the connection string decides
  const host = new URL(url).hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "::1" ? false : "require";
}

/**
 * Works with any Postgres: the Supabase project, Neon, your own server.
 * The table comes from supabase/migrations/ and must exist first.
 * Deleted rows stay in the table (deleted_at set) and every query skips them.
 */
// One connection pool per process. Kept on globalThis so hot reloads in
// development reuse it instead of opening new connections each time.
const pools = ((globalThis as { hairRequestPools?: Map<string, Sql> }).hairRequestPools ??= new Map());

function poolFor(url: string): Sql {
  let pool = pools.get(url);
  if (!pool) {
    pool = postgres(url, {
      // Plays nicely with poolers such as Supabase's port 6543.
      prepare: false,
      max: 5,
      idle_timeout: 20,
      ssl: sslFor(url),
    });
    pools.set(url, pool);
  }
  return pool;
}

export function createPostgresStore(url: string): RequestStore {
  const sql = poolFor(url);

  const columns = sql`
    id, resident_name, services, hall, week_start::text as week_start, repeat_weeks,
    notes, status, created_from, created_at, completed_at, completed_by
  `;

  async function insert(db: Sql | TransactionSql, input: NewHairRequest, createdFrom: string | null) {
    // "on conflict do nothing": a finished request can only ever make one follow-up.
    return db<Row[]>`
      insert into hair_requests (resident_name, services, hall, week_start, repeat_weeks, notes, created_from)
      values (${input.residentName}, ${input.services}::text[], ${input.hall}, ${input.weekStart}::date,
              ${input.repeatWeeks}::smallint, ${input.notes}, ${createdFrom}::uuid)
      on conflict (created_from) do nothing
      returning ${columns}
    `;
  }

  return withHelpfulErrors({
    async list() {
      const rows = await sql<Row[]>`select ${columns} from hair_requests where deleted_at is null order by created_at`;
      return rows.map(toRequest);
    },

    async get(id) {
      if (!isUuid(id)) return null;
      const rows = await sql<Row[]>`select ${columns} from hair_requests where id = ${id} and deleted_at is null`;
      return rows[0] ? toRequest(rows[0]) : null;
    },

    async create(input) {
      const rows = await insert(sql, input, null);
      return toRequest(rows[0]);
    },

    async complete(id: string, completedBy: string, followUp: FollowUp) {
      if (!isUuid(id)) return;
      await sql.begin(async (tx) => {
        const rows = await tx<Row[]>`
          update hair_requests set status = 'done', completed_at = now(), completed_by = ${completedBy}
          where id = ${id} and status = 'open' and deleted_at is null
          returning ${columns}
        `;
        if (!rows[0]) return; // already done (double tap) or gone
        const next = followUp(toRequest(rows[0]));
        if (next) await insert(tx, next, id);
      });
    },

    async reopen(id: string) {
      if (!isUuid(id)) return;
      await sql.begin(async (tx) => {
        const rows = await tx`
          update hair_requests set status = 'open', completed_at = null, completed_by = null
          where id = ${id} and status = 'done' and deleted_at is null
          returning id
        `;
        if (rows.length === 0) return;
        // The repeat it added was never acted on, so it goes for good.
        await tx`delete from hair_requests where created_from = ${id} and status = 'open' and deleted_at is null`;
        // A repeat that staff deleted stays as a record, but no longer blocks a new one.
        await tx`update hair_requests set created_from = null where created_from = ${id} and deleted_at is not null`;
      });
    },

    async stopRepeating(id: string) {
      if (!isUuid(id)) return;
      await sql`update hair_requests set repeat_weeks = null where id = ${id} and deleted_at is null`;
    },

    async remove(id: string, deletedBy: string) {
      if (!isUuid(id)) return;
      await sql`
        update hair_requests set deleted_at = now(), deleted_by = ${deletedBy}
        where id = ${id} and deleted_at is null
      `;
    },
  });
}

/** Turns "relation does not exist" into an error that says what to do. */
function withHelpfulErrors(store: RequestStore): RequestStore {
  const wrapped = {} as Record<string, unknown>;
  for (const [name, fn] of Object.entries(store) as [string, (...args: unknown[]) => Promise<unknown>][]) {
    wrapped[name] = async (...args: unknown[]) => {
      try {
        return await fn(...args);
      } catch (error) {
        if ((error as { code?: string }).code === "42P01") {
          throw new Error(
            "The hair_requests table doesn't exist in this database yet. Run the SQL in supabase/migrations/ first.",
            { cause: error },
          );
        }
        throw error;
      }
    };
  }
  return wrapped as unknown as RequestStore;
}
