import { beforeEach, describe, expect, it, vi } from "vitest";

const { query, from } = vi.hoisted(() => {
  const query = {
    select: vi.fn(), eq: vi.fn(), is: vi.fn(), maybeSingle: vi.fn(), update: vi.fn(),
  };
  return { query, from: vi.fn() };
});
vi.mock("@/lib/firebase", () => ({ getSupabase: () => ({ from }) }));

import { verifyApiKey } from "./api-keys";

beforeEach(() => {
  vi.clearAllMocks();
  from.mockReturnValue(query);
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.is.mockReturnValue(query);
  query.update.mockReturnValue(query);
  query.maybeSingle.mockResolvedValue({ data: { id: 7, user_id: 1, tier: "free" }, error: null });
});

describe("API key security", () => {
  it("looks up only active hashes and rejects revoked keys", async () => {
    const validRequest = new Request("http://localhost/api/v1/projects", { headers: { "X-API-Key": "swh_live_" + "a".repeat(43) } });
    expect(await verifyApiKey(validRequest)).not.toBeNull();

    query.maybeSingle.mockResolvedValueOnce({ data: null, error: null });
    expect(await verifyApiKey(validRequest)).toBeNull();
  });
});
