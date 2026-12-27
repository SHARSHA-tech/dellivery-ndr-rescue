
const fs = require("fs");
const path = require("path");

const filePath = path.join(__dirname, "data", "ndr_events.jsonl");

const fileContent = fs.readFileSync(filePath, "utf8");

const records = fileContent
  .split(/\r?\n/)
  .filter((line) => line.trim() !== "")
  .map((line) => JSON.parse(line));

const reasonCounts = {};
const languageCounts = {};

records.forEach((record) => {
  const reason = record.reason_code || "UNKNOWN";
  const language = record.customer?.preferred_language || "Not specified";

  reasonCounts[reason] = (reasonCounts[reason] || 0) + 1;
  languageCounts[language] = (languageCounts[language] || 0) + 1;
});

console.log("\n===== DELLIVERY NDR DATA SUMMARY =====");

console.log("\nTotal NDR records:", records.length);

console.log("\nDelivery failure reasons:");
console.table(reasonCounts);

console.log("\nCustomer language preferences:");
console.table(languageCounts);

console.log("\nDataset inspection completed!");
