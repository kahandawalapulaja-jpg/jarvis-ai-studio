import { runDailyEvolution, getNextColomboScheduleIso } from "../api/_lib/dailyEvolution.ts";

const force = process.argv.includes("--force");

async function main() {
  const result = await runDailyEvolution({ force, persist: true });
  console.log(
    JSON.stringify(
      {
        ok: true,
        skipped: result.skipped,
        dateKey: result.record.dateKey,
        sourceMode: result.record.sourceMode,
        modelUsed: result.record.modelUsed,
        knowledgeCount: result.record.knowledge.length,
        sourceCount: result.record.sources.length,
        featuredGame: result.record.gameDrop.featuredGame,
        historyCount: result.historyCount,
        nextScheduledRunUtc: getNextColomboScheduleIso(),
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error("Daily evolution failed:", err);
  process.exit(1);
});
