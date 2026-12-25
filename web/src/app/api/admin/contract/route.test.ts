import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const { getAuthUser, upsert } = vi.hoisted(() => ({
  getAuthUser: vi.fn(),
  upsert: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ getAuthUser }));
vi.mock("@/lib/db", () => ({ configCol: { upsert } }));

describe("POST /api/admin/contract", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects non-admin callers", async () => {
    getAuthUser.mockReturnValue({ userId: 12, role: "maintainer" });

    const response = await POST(
      new Request("http://localhost:3000/api/admin/contract", {
        method: "POST",
        body: JSON.stringify({ contractId: `C${"A".repeat(55)}`, network: "testnet" }),
      }),
    );

    expect(response.status).toBe(403);
    expect(upsert).not.toHaveBeenCalled();
  });

  it("stores the contract ID and network together for admins", async () => {
    getAuthUser.mockReturnValue({ userId: 1, role: "admin" });
    upsert.mockResolvedValue(undefined);
    const contractId = `C${"A".repeat(55)}`;

    const response = await POST(
      new Request("http://localhost:3000/api/admin/contract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contractId, network: "mainnet" }),
      }),
    );

    expect(response.status).toBe(200);
    expect(upsert).toHaveBeenCalledWith([
      expect.objectContaining({ key: "contract_id", value: contractId }),
      expect.objectContaining({ key: "contract_network", value: "mainnet" }),
    ]);
  });
});
