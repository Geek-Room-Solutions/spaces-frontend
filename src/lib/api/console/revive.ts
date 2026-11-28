/** RFC 3339 timestamps exactly as the API writes them (Go's time.Time JSON encoding). */
const TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

/** Column names that held timestamps in the original rows: createdAt, startDate, registrationDeadline… */
const DATE_KEY = /(At|Date|Deadline)$/;

/** Free-form participant input is never revived, even if it looks like a timestamp. */
const OPAQUE = new Set(["answers", "content", "reviewRequest", "certificates", "options"]);

/**
 * The console pages were written against Drizzle rows with Date fields; the API sends RFC 3339
 * strings. This turns every timestamp-named field (see DATE_KEY) back into a Date, deeply, so
 * the page code keeps working unchanged.
 */
export function reviveDates<T>(value: unknown): T {
  return revive(value) as T;
}

function revive(value: unknown, key = ""): unknown {
  if (typeof value === "string")
    return DATE_KEY.test(key) && TIMESTAMP.test(value) ? new Date(value) : value;
  if (Array.isArray(value)) return value.map((v) => revive(v, key));
  if (value && typeof value === "object") {
    if (OPAQUE.has(key)) return value;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = revive(v, k);
    return out;
  }
  return value;
}
