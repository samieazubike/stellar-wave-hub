import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(__dirname, "..");
const read = (...parts) => fs.readFileSync(path.join(webRoot, ...parts), "utf-8");

describe("Tip history on the profile (#473)", () => {
  it("exposes an authenticated GET /api/tips/me endpoint", () => {
    const route = read("src", "app", "api", "tips", "me", "route.ts");

    assert.match(route, /export async function GET/);
    assert.match(route, /getAuthUser\(request\)/);
    assert.match(route, /status: 401/);
    assert.match(route, /getTipHistory\(auth\.userId\)/);
    assert.match(route, /Cache-Control\": \"private, no-store/);
  });

  it("loads sent tips and tips received by the user's projects", () => {
    const helper = read("src", "lib", "tips-history.ts");

    assert.match(helper, /export interface TipHistory/);
    assert.match(helper, /sent: TipHistoryEntry\[\]/);
    assert.match(helper, /received: TipHistoryEntry\[\]/);
    assert.match(helper, /\.from\("payments"\)/);
    assert.match(helper, /\.eq\("product", "tip"\)/);
    assert.match(helper, /\.eq\("user_id", id\)/);
    assert.match(helper, /\.from\("projects"\)[\s\S]*\.eq\("user_id", id\)/);
    assert.match(helper, /\.in\("project_id", ownedIds\)/);
    assert.match(helper, /\.order\("created_at", \{ ascending: false \}\)/);
    assert.match(helper, /amount_xlm: amount/);
    assert.match(helper, /network: row\.network === "mainnet"/);
  });

  it("renders Sent and Received tabs with amount, project, date and explorer link", () => {
    const page = read("src", "app", "profile", "page.tsx");

    assert.match(page, /fetch\("\/api\/tips\/me"/);
    assert.match(page, /Authorization: `Bearer \$\{token\}`/);
    assert.match(page, /<Tabs defaultValue="sent">/);
    assert.match(page, /TabsTrigger value="sent"/);
    assert.match(page, /TabsTrigger value="received"/);
    assert.match(page, /formatXlm\(entry\.amount_xlm\)/);
    assert.match(page, /entry\.project\.name/);
    assert.match(page, /new Date\(entry\.created_at\)\.toLocaleDateString/);
    assert.match(page, /stellar\.expert\/explorer\/testnet/);
    assert.match(page, /stellar\.expert\/explorer\/public/);
    assert.match(page, /StellarExpert/);
  });
});
