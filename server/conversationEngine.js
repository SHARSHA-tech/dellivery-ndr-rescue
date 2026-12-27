
const fs = require("fs");
const path = require("path");

// Load sample customer conversations
const filePath = path.join(
  __dirname,
  "data",
  "sample_conversations.jsonl"
);

const conversations = fs
  .readFileSync(filePath, "utf8")
  .split(/\r?\n/)
  .filter(Boolean)
  .map((line) => JSON.parse(line));

// Find a sample conversation by ID
function getConversation(conversationId) {
  return conversations.find(
    (conversation) =>
      conversation.conversation_id === conversationId
  );
}

// Get expected action for a conversation
function getExpectedAction(conversationId) {
  const conversation = getConversation(conversationId);

  if (!conversation) {
    return null;
  }

  return conversation.gold;
}

module.exports = {
  conversations,
  getConversation,
  getExpectedAction,
};
