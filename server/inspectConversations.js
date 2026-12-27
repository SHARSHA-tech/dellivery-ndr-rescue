
const fs = require("fs");
const path = require("path");

const filePath = path.join(
  __dirname,
  "data",
  "sample_conversations.jsonl"
);

const fileContent = fs.readFileSync(filePath, "utf8");

const conversations = fileContent
  .split(/\r?\n/)
  .filter((line) => line.trim() !== "")
  .map((line) => JSON.parse(line));

const languageCounts = {};
const reasonCounts = {};
const actionCounts = {};

conversations.forEach((conversation) => {
  const language = conversation.language || "unknown";
  const reason = conversation.reason_code || "unknown";
  const action = conversation.gold?.action || "unknown";

  languageCounts[language] =
    (languageCounts[language] || 0) + 1;

  reasonCounts[reason] =
    (reasonCounts[reason] || 0) + 1;

  actionCounts[action] =
    (actionCounts[action] || 0) + 1;
});

console.log("\n===== CONVERSATION DATA SUMMARY =====");

console.log("\nTotal conversations:", conversations.length);

console.log("\nLanguage distribution:");
console.table(languageCounts);

console.log("\nFailure reason distribution:");
console.table(reasonCounts);

console.log("\nExpected agent actions:");
console.table(actionCounts);

console.log("\nConversation inspection completed!");
