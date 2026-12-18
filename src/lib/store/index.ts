import "server-only";
import { createFileStore } from "./file-store";
import { createPostgresStore } from "./postgres-store";
import type { RequestStore } from "./types";

export type { HairRequest, NewHairRequest, RequestStatus } from "./types";

let store: RequestStore | undefined;

function createStore(): RequestStore {
  const url = process.env.DATABASE_URL;
  if (url) {
    if (!/^postgres(ql)?:\/\//.test(url)) {
      throw new Error(
        "DATABASE_URL must be a database connection string starting with postgresql:// (not the https:// project address). In Supabase: Connect → Transaction pooler.",
      );
    }
    return createPostgresStore(url);
  }

  if (process.env.VERCEL) {
    throw new Error(
      "DATABASE_URL is not set. Vercel can't keep files between requests, so add a Postgres connection string (Supabase, Neon, etc.) in the project's environment variables.",
    );
  }
  return createFileStore(process.env.DATA_FILE || "data/hair-requests.json");
}

export function getStore(): RequestStore {
  store ??= createStore();
  return store;
}
