import assert from "node:assert/strict";
import { verifyBearerToken } from "../api/_lib/aiReliability.ts";
import {
  buildFallbackEvolution,
  getColomboDateKey,
  getNextColomboScheduleIso,
  readEvolutionHistory,
  readLatestEvolution,
  sanitizeHttpUrl,
  validateEvolutionRecord,
} from "../api/_lib/dailyEvolution.ts";

function runTests() {
  // 1. Asia/Colombo date rollover verification (UTC+05:30)
  // 18:35 UTC on Dec 24 == 00:05 Asia/Colombo on Dec 25!
  const at1835Utc = new Date("2026-12-24T18:35:00.000Z");
  assert.equal(getColomboDateKey(at1835Utc), "2026-12-25");

  // 18:25 UTC on Dec 24 == 23:55 Asia/Colombo on Dec 24
  const at1825Utc = new Date("2026-12-24T18:25:00.000Z");
  assert.equal(getColomboDateKey(at1825Utc), "2026-12-24");

  // Next scheduled run from 18:25 UTC must be 18:35 UTC same day
  assert.equal(
    getNextColomboScheduleIso(at1825Utc),
    "2026-12-24T18:35:00.000Z"
  );
  // Next scheduled run from 18:36 UTC must be 18:35 UTC next day
  assert.equal(
    getNextColomboScheduleIso(new Date("2026-12-24T18:36:00.000Z")),
    "2026-12-25T18:35:00.000Z"
  );

  // 2. URL safety (blocks XSS / SSRF / private hosts)
  assert.equal(sanitizeHttpUrl("https://ai.google.dev/"), "https://ai.google.dev/");
  assert.equal(sanitizeHttpUrl("javascript:alert(1)"), "");
  assert.equal(sanitizeHttpUrl("data:text/html,<script>alert(1)</script>"), "");
  assert.equal(sanitizeHttpUrl("http://localhost:3000/secret"), "");
  assert.equal(sanitizeHttpUrl("http://127.0.0.1/internal"), "");

  // 3. Schema validation & XSS sanitization
  const dirty = validateEvolutionRecord({
    dateKey: "2026-12-25",
    titleEn: "<b>Safe Title</b><script>alert(1)</script>",
    sourceMode: "invalid-mode",
    knowledge: [
      {
        topic: "AI",
        titleEn: "Item 1",
        summaryEn: "Summary <img src=x onerror=alert(1)>",
        sourceUrl: "javascript:evil()",
      },
    ],
    gameDrop: {
      featuredGame: "not-a-game",
      xpBonus: 99999,
      stormBladeChallenge: {
        playerFighter: "NARUTO", // Must reject copyrighted name and fall back to original!
        rivalFighter: "KAZE",
      },
    },
  });
  assert.ok(dirty);
  assert.ok(!dirty.titleEn.includes("<script>"));
  assert.equal(dirty.sourceMode, "offline-template");
  assert.equal(dirty.knowledge[0].sourceUrl, "");
  assert.equal(dirty.gameDrop.xpBonus, 250);
  const allowedFighters = new Set([
    "KAZE",
    "GIN",
    "KOHAKU",
    "AETHER",
    "HAYATE",
    "HANA",
    "KURO",
    "ENMA",
    "MIZU",
  ]);
  assert.ok(allowedFighters.has(dirty.gameDrop.stormBladeChallenge.playerFighter));
  assert.ok(allowedFighters.has(dirty.gameDrop.stormBladeChallenge.rivalFighter));
  assert.notEqual(
    dirty.gameDrop.stormBladeChallenge.playerFighter,
    dirty.gameDrop.stormBladeChallenge.rivalFighter
  );

  // Invalid date key rejected
  assert.equal(validateEvolutionRecord({ dateKey: "bad-date" }), null);

  // 4. CRON_SECRET timing-safe auth guard
  assert.equal(verifyBearerToken("Bearer super-secret-123", "super-secret-123"), true);
  assert.equal(verifyBearerToken("Bearer wrong-secret-123", "super-secret-123"), false);
  assert.equal(verifyBearerToken("super-secret-123", "super-secret-123"), false);
  assert.equal(verifyBearerToken(undefined, "super-secret-123"), false);
  assert.equal(verifyBearerToken("Bearer ", ""), false);

  // 5. Fallback generator and persisted JSON integrity
  const sample = buildFallbackEvolution("2026-12-25");
  assert.equal(sample.scheduleCronUtc, "35 18 * * *");
  assert.match(sample.honestNoticeEn, /never retrained/i);

  const latest = readLatestEvolution();
  assert.match(latest.dateKey, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(latest.gameDrop.xpBonus >= 25 && latest.gameDrop.xpBonus <= 250);

  const history = readEvolutionHistory(10);
  assert.ok(history.entries.length >= 1);

  console.log("ALL_EVOLUTION_TESTS_PASSED");
}

runTests();
