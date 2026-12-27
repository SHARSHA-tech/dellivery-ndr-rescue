require("dotenv").config();

const mongoose = require("mongoose");
const ChatSession = require("./models/ChatSession");

async function testSave() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("MongoDB connected");

    const result = await ChatSession.updateOne(
      { sessionId: "mongo-direct-test-001" },
      {
        $set: {
          data: {
            message: "MongoDB direct save test",
            testedAt: new Date(),
          },
        },
      },
      { upsert: true }
    );

    console.log("Save result:", result);

    const saved = await ChatSession.findOne({
      sessionId: "mongo-direct-test-001",
    });

    console.log("Saved document:", saved);

    await mongoose.disconnect();
  } catch (error) {
    console.error("Test failed:", error);
    await mongoose.disconnect();
    process.exitCode = 1;
  }
}

testSave();