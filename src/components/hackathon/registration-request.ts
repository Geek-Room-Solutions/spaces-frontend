import type { MyRegistration } from "@/types/program";

/** Share concurrent buttons, never a completed personal result or another session. */
export function createRegistrationRequest(fetcher: typeof fetch) {
  const requests = new Map<string, Promise<MyRegistration | null>>();

  return (identity: string, slug: string): Promise<MyRegistration | null> => {
    const key = JSON.stringify([identity, slug]);
    const hit = requests.get(key);
    if (hit) return hit;
    const promise = Promise.resolve()
      .then(() =>
        fetcher(`/api/v1/programs/${encodeURIComponent(slug)}/me`, {
          cache: "no-store",
        }),
      )
      .then((r) => (r.ok ? (r.json() as Promise<MyRegistration>) : null))
      .catch(() => null)
      .finally(() => requests.delete(key));
    requests.set(key, promise);
    return promise;
  };
}
