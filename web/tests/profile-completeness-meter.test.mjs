import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const webRoot = path.resolve(__dirname, "..");

describe("Profile completeness meter", () => {
  const profileFile = path.join(webRoot, "src", "app", "profile", "page.tsx");
  const helperFile = path.join(webRoot, "src", "lib", "profile-completeness.ts");

  test("should have a helper that computes completeness from user fields", () => {
    assert.ok(fs.existsSync(helperFile), "profile-completeness.ts must exist");
    const content = fs.readFileSync(helperFile, "utf-8");

    assert.match(content, /export function computeProfileCompleteness/, "Must export computeProfileCompleteness");
    for (const field of ["bio", "github_url", "twitter_url", "discord_username", "telegram_url", "website_url", "stellar_address", "avatar_url"]) {
      assert.ok(content.includes(field), `Must read existing user field ${field}`);
    }
  });

  test("should show percentage and checklist on profile page", () => {
    assert.ok(fs.existsSync(profileFile), "profile/page.tsx must exist");
    const content = fs.readFileSync(profileFile, "utf-8");
    const helper = fs.readFileSync(helperFile, "utf-8");

    assert.match(content, /import \{ computeProfileCompleteness \} from "@\/lib\/profile-completeness"/);
    assert.match(content, /Your profile is \{completeness\.percentage\}% complete/);
    assert.match(content, /role="progressbar"/);
    assert.match(helper, /label: "Bio"/);
    assert.match(helper, /label: "Social links"/);
    assert.match(helper, /label: "Linked wallet"/);
    assert.match(helper, /label: "Avatar"/);
  });

  test("should link checklist items to profile fields and update after saving", () => {
    const content = fs.readFileSync(profileFile, "utf-8");

    for (const href of ["#bio", "#social-links", "#wallet", "#avatar"]) {
      assert.ok(content.includes(`href="${href}"`) || fs.readFileSync(helperFile, "utf-8").includes(`href: "${href}"`), `Checklist must link to ${href}`);
      assert.ok(content.includes(`id="${href.slice(1)}"`), `Profile page must define anchor ${href}`);
    }
    assert.match(content, /await refreshUser\(\)/, "Saving must refresh the user so the percentage updates");
  });
});
