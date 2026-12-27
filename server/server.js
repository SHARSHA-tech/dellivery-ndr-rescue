
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const ChatSession = require("./models/ChatSession");
const fs = require("fs");
const path = require("path");
require("dotenv").config();
const tmsRoutes = require("./tmsRoutes");
const shipmentRoutes = require("./shipmentRoutes");
const pincodeRoutes = require("./pincodeRoutes");
const agentEngine = require("./agentEngine");
const tmsClient = require("./tmsClient");
const { randomUUID } = require("crypto");

class PersistentSessionMap extends Map {
  constructor() {
    super();
    this.pendingSaves = new Map();
  }

  set(sessionId, sessionData) {
    super.set(sessionId, sessionData);

    console.log("Session set called:", sessionId);
    console.log("MongoDB ready state:", mongoose.connection.readyState);

    if (
      typeof sessionId === "string" &&
      sessionId.trim() &&
      mongoose.connection.readyState === 1
    ) {
      const previousSave =
        this.pendingSaves.get(sessionId) || Promise.resolve();

      const savePromise = previousSave
        .catch(() => {})
        .then(() =>
          ChatSession.updateOne(
            { sessionId },
            { $set: { data: sessionData } },
            { upsert: true }
          )
        );

      this.pendingSaves.set(sessionId, savePromise);

      savePromise.catch((error) => {
        console.error("Chat session save failed:", error.message);
      });
    }

    return this;
  }

  async savePending(sessionId) {
    const pendingSave = this.pendingSaves.get(sessionId);

    if (pendingSave) {
      await pendingSave;
    }
  }

  load(sessionId, sessionData) {
    super.set(sessionId, sessionData);
  }
}


const chatSessions = new PersistentSessionMap();
const reminderTimers = new Map();
const REMINDER_DELAY = 2 * 60 * 1000; // 2 minutes
const HANDOFF_DELAY = 2 * 60 * 1000; // 2 minutes after reminder
function normalizeDeliverySlot(slotText) {
  const text = slotText.toLowerCase().trim();

  if (["morning", "subah", "सुबह", "காலை"].includes(text)) {
    return "morning";
  }

  if (["afternoon", "dopahar", "दोपहर", "மதியம்"].includes(text)) {
    return "afternoon";
  }

  if (["evening", "shaam", "शाम", "மாலை"].includes(text)) {
    return "evening";
  }

  if (["night", "raat", "रात", "இரவு"].includes(text)) {
    return "night";
  }

  return text;
}
function markForOperationsHandoff(sessionId) {
  const currentSession = chatSessions.get(sessionId);

  if (!currentSession || currentSession.optedOut) {
    return;
  }

  chatSessions.set(sessionId, {
    ...currentSession,
    handoffRequired: true,
    handoffAt: new Date().toISOString(),
  });

  console.log(`Operations handoff required for session: ${sessionId}`);
}

function scheduleNoResponseFollowUp(sessionId) {
  const oldTimers = reminderTimers.get(sessionId);

  if (oldTimers) {
    clearTimeout(oldTimers.reminder);
    clearTimeout(oldTimers.handoff);
  }

  const reminder = setTimeout(() => {
    const currentSession = chatSessions.get(sessionId);

    if (!currentSession || currentSession.optedOut) {
      return;
    }

    chatSessions.set(sessionId, {
      ...currentSession,
      pendingReminder: true,
      reminderSent: true,
    });

    console.log(`Reminder ready for session: ${sessionId}`);

    const handoff = setTimeout(() => {
      markForOperationsHandoff(sessionId);
      reminderTimers.delete(sessionId);
    }, HANDOFF_DELAY);

    reminderTimers.set(sessionId, {
      reminder: null,
      handoff,
    });
  }, REMINDER_DELAY);

  reminderTimers.set(sessionId, {
    reminder,
    handoff: null,
  });
}
const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/tms", tmsRoutes);
app.use("/api/shipments", shipmentRoutes);
app.use("/api/pincodes", pincodeRoutes);

// Load NDR dataset
const filePath = path.join(
  __dirname,
  "data",
  "ndr_events.jsonl"
);

const ndrRecords = fs
  .readFileSync(filePath, "utf8")
  .split(/\r?\n/)
  .filter((line) => line.trim() !== "")
  .map((line) => JSON.parse(line));

// Home route

// Customer message API
app.post("/api/agent/message", async (req, res) => {
  try {
  const { message, sessionId, awb } = req.body;
    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a customer message",
      });
    }
const session = chatSessions.get(sessionId);
// Cancel previous follow-up timers when the customer replies
const oldTimers = reminderTimers.get(sessionId);

if (oldTimers) {
  clearTimeout(oldTimers.reminder);
  clearTimeout(oldTimers.handoff);
  reminderTimers.delete(sessionId);
}

// Block all messages after customer opts out
if (session?.optedOut) {
  return res.json({
    success: true,
    customerMessage: message,
    detectedIntent: "opt_out",
    agentReply: "You have opted out. We will not send you further delivery messages.",
  });
}

const previousIntent = session?.previousIntent || null;
console.log("Session state:", session);
console.log("Previous intent:", previousIntent);
const detectedLanguage = agentEngine.detectLanguage(message);

const language =
  detectedLanguage === "en"
    ? session?.language || "en"
    : detectedLanguage;

console.log("Detected customer language:", language);

const intent = agentEngine.detectIntent(message, previousIntent);

// Process STOP immediately
if (intent === "opt_out") {
  const currentSession = chatSessions.get(sessionId) || {};
  const selectedAwb = awb || currentSession.awb;

  try {
    if (selectedAwb) {
      await tmsClient.post(
        `/v1/shipments/${encodeURIComponent(selectedAwb)}/opt-out`,
        {},
        {
          headers: {
            "Idempotency-Key": randomUUID(),
          },
        }
      );
    }

    chatSessions.set(sessionId, {
      ...currentSession,
      awb: selectedAwb || currentSession.awb,
      optedOut: true,
      previousIntent: null,
    });

    return res.json({
      success: true,
      customerMessage: message,
      detectedIntent: "opt_out",
      agentReply: "We have recorded your opt-out request. We will not send you further delivery messages.",
    });
  } catch (error) {
    console.error(
      "TMS opt-out failed:",
      error.response?.data || error.message
    );

    return res.status(500).json({
      success: false,
      message: "We couldn't process your opt-out request right now. Please contact our operations team.",
    });
  }
}

let reply = agentEngine.generateReply(intent, language);
// Start COD-to-prepaid confirmation conversation
if (intent === "prepaid") {
  const currentSession = chatSessions.get(sessionId) || {};

  chatSessions.set(sessionId, {
    ...currentSession,
    paymentStep: "awaiting_confirmation",
  });

 reply = agentEngine.generateReply("prepaid", language);
}
   // Start RTO confirmation conversation
if (intent === "rto") {
  const currentSession = chatSessions.get(sessionId) || {};

  chatSessions.set(sessionId, {
    ...currentSession,
    rtoStep: "awaiting_confirmation",
  });

 reply = agentEngine.generateReply("rto", language);
}

 // Start address correction conversation

if (intent === "address_update" && !session?.addressStep) {
  chatSessions.set(sessionId, {
    ...session,
    addressStep: "line1",
  });
reply = agentEngine.generateReply("address_update", language);
}
 else {
  const addressSession = chatSessions.get(sessionId);

  if (addressSession?.addressStep === "line1" && intent === "address_update") {
    chatSessions.set(sessionId, {
      ...addressSession,
      addressLine1: message.trim(),
      addressStep: "landmark",
    });
reply = agentEngine.generateReply("address_landmark", language);
  } else if (addressSession?.addressStep === "landmark" && intent === "address_update") {
    chatSessions.set(sessionId, {
      ...addressSession,
      landmark: message.trim(),
      addressStep: "city",
    });
 reply = agentEngine.generateReply("address_city", language);
  } else if (addressSession?.addressStep === "city" && intent === "address_update") {
    chatSessions.set(sessionId, {
      ...addressSession,
      city: message.trim(),
      addressStep: "pincode",
    });
   reply = agentEngine.generateReply("address_pincode", language);
  } else if (addressSession?.addressStep === "pincode" && intent === "address_update") {
    if (!/^\d{6}$/.test(message.trim())) {
      reply =
  language === "hi"
    ? "यह पिनकोड सही नहीं लग रहा है। कृपया छह अंकों का पिनकोड दर्ज करें।"
    : language === "hinglish"
      ? "Yeh pincode valid nahi lag raha hai. Please 6-digit pincode enter karein."
      : language === "ta"
        ? "இந்த அஞ்சல் குறியீடு தவறாக உள்ளது. ஆறு இலக்க அஞ்சல் குறியீட்டை உள்ளிடவும்."
        : "That pincode doesn't look valid. Please enter a six-digit pincode.";
    } else {
  const pincode = message.trim();

  const pincodeResponse = await tmsClient.get(
    `/v1/pincodes/${pincode}`
  );

  const serviceability = pincodeResponse.data;

  if (
    serviceability.valid !== true ||
    serviceability.serviceable !== true
  ) {
   reply =
  language === "hi"
    ? "माफ़ कीजिए, इस पिनकोड पर डिलीवरी उपलब्ध नहीं है। कृपया दूसरा पिनकोड दें।"
    : language === "hinglish"
      ? "Sorry, is pincode par delivery available nahi hai. Please doosra pincode dein."
      : language === "ta"
        ? "மன்னிக்கவும், இந்த அஞ்சல் குறியீட்டில் டெலிவரி கிடைக்காது. வேறு அஞ்சல் குறியீட்டை வழங்கவும்."
        : "Sorry, delivery is not available at this pincode. Please provide another pincode.";
  } else {
    chatSessions.set(sessionId, {
      ...addressSession,
      pincode,
      addressStep: "awaiting_confirmation",
      previousIntent: "awaiting_address_confirmation",
    });

    reply =
      `Please confirm your updated address:\n` +
      `${addressSession.addressLine1}\n` +
      `Landmark: ${addressSession.landmark}\n` +
      `City: ${addressSession.city}\n` +
      `Pincode: ${pincode}\n\n` +
      `Should I submit this address update? Please reply Yes or No.`;
  }
}
  }
}

   const existingSession = chatSessions.get(sessionId) || {};
chatSessions.set(sessionId, {
  ...existingSession,
  language,
  awb: awb || existingSession.awb,

previousIntent:
  intent === "reattempt_slot" ||
  intent === "reattempt_date" ||
  intent === "reject_reattempt"
    ? "reattempt"
    : existingSession.addressStep === "awaiting_confirmation"
      ? "awaiting_address_confirmation"
      : existingSession.rtoStep === "awaiting_confirmation"
        ? "awaiting_rto_confirmation"
        : existingSession.paymentStep === "awaiting_confirmation"
          ? "awaiting_payment_confirmation"
          : intent,
  deliverySlot:
  intent === "reattempt_slot"
    ? normalizeDeliverySlot(message)
    : existingSession.deliverySlot,
  deliveryDate:
    intent === "reattempt_date"
      ? message.trim()
      : existingSession.deliveryDate,
});
const sessionDetails = chatSessions.get(sessionId);

if (
  sessionDetails.deliveryDate &&
  sessionDetails.deliverySlot &&
  (intent === "reattempt_date" || intent === "reattempt_slot")
) {
reply =
  language === "ta"
    ? `நீங்கள் விரும்பிய டெலிவரி ${sessionDetails.deliveryDate} அன்று ${sessionDetails.deliverySlot === "evening" ? "மாலை" : sessionDetails.deliverySlot} நேரத்தில் வழங்கப்படும். தொடரலாமா?`
    : language === "hi"
      ? `आपकी पसंदीदा डिलीवरी ${sessionDetails.deliveryDate} को ${sessionDetails.deliverySlot === "evening" ? "शाम" : sessionDetails.deliverySlot} के समय है। क्या मैं आगे बढ़ूँ?`
      : language === "hinglish"
        ? `Aapki preferred delivery ${sessionDetails.deliveryDate} ko ${sessionDetails.deliverySlot === "evening" ? "shaam" : sessionDetails.deliverySlot} ke time hai. Kya main proceed karun?`
        : `Your preferred delivery is ${sessionDetails.deliveryDate} in the ${sessionDetails.deliverySlot}. Shall I proceed?`;
  chatSessions.set(sessionId, {
    ...sessionDetails,
    previousIntent: "awaiting_confirmation",
  });
}
// Submit confirmed delivery rescheduling request to TMS
if (intent === "confirm_reattempt") {
  const currentSession = chatSessions.get(sessionId);

  if (!currentSession?.awb) {
    reply = "Please select a shipment from the NDR dashboard first.";
  } else if (
    !currentSession.deliveryDate ||
    !currentSession.deliverySlot
  ) {
    reply = "Please provide your preferred delivery date and time slot first.";
  } else if (currentSession.reattemptSubmitted) {
    reply = "Your delivery rescheduling request has already been submitted.";
  } else {
    try {
      // Check the latest shipment status before submitting
      const shipmentCheck = await tmsClient.get(
        `/v1/shipments/${encodeURIComponent(currentSession.awb)}`
      );

      const shipment = shipmentCheck.data;

      if (
        shipment.status === "REATTEMPT_SCHEDULED" ||
        shipment.timeline?.some(
          (event) => event.event === "REATTEMPT_SCHEDULED"
        )
      ) {
        reply =
          agentEngine.generateReply("already_scheduled", language) ||
"A delivery reattempt has already been scheduled for this shipment. No duplicate request was submitted.";
      } else {
        const isoDate = agentEngine.convertToISODate(
          currentSession.deliveryDate
        );

        if (!isoDate) {
          reply = "Sorry, I couldn't understand that date. Please provide a valid date.";
        } else {
          const selectedDate = new Date(`${isoDate}T00:00:00Z`);

          const todayISTString = new Date().toLocaleDateString("en-CA", {
            timeZone: "Asia/Kolkata",
          });

          const todayDate = new Date(`${todayISTString}T00:00:00Z`);

          const daysFromToday = Math.round(
            (selectedDate - todayDate) / (1000 * 60 * 60 * 24)
          );

          const selectedDay = selectedDate.getUTCDay();

          if (
            daysFromToday < 0 ||
            daysFromToday > 3 ||
            selectedDay === 0
          ) {
            reply =
              "Please choose a delivery date within the next 3 days. Sunday delivery is not available.";
          } else if (
            !["morning", "afternoon", "evening", "night"].includes(
              currentSession.deliverySlot
            )
          ) {
            reply = "Please choose morning, afternoon, evening, or night as your delivery slot.";
          } else {
            await tmsClient.post(
              `/v1/shipments/${encodeURIComponent(currentSession.awb)}/reattempt`,
              {
                date: isoDate,
                slot: currentSession.deliverySlot,
                note: "Customer confirmed delivery rescheduling through Dellivery agent",
              },
              {
                headers: {
                  "Idempotency-Key": `reattempt-${currentSession.awb}-${isoDate}-${currentSession.deliverySlot}`,
                },
              }
            );

            chatSessions.set(sessionId, {
              ...currentSession,
              reattemptSubmitted: true,
            });

            reply =
              language === "ta"
                ? "நன்றி! உங்கள் டெலிவரி வெற்றிகரமாக மீண்டும் திட்டமிடப்பட்டுள்ளது."
                : language === "hi"
                  ? "धन्यवाद! आपकी डिलीवरी सफलतापूर्वक फिर से निर्धारित कर दी गई है।"
                  : language === "hinglish"
                    ? "Thank you! Aapki delivery successfully reschedule ho gayi hai."
                    : "Your delivery rescheduling request has been successfully submitted!";
          }
        }
      }
    } catch (error) {
      console.error(
        "TMS reattempt verification or submission failed:",
        error.response?.data || error.message
      );

      reply =
        "Sorry, we couldn't verify or reschedule your delivery right now. Our operations team will assist you.";
    }
  }
}

// Submit confirmed address update to TMS
if (intent === "confirm_address") {
  const currentSession = chatSessions.get(sessionId);

  if (!currentSession?.awb) {
    reply = "Please select a shipment from the NDR dashboard first.";
  } else if (currentSession.addressStep !== "awaiting_confirmation") {
    reply = "There is no pending address update to confirm.";
  } else if (currentSession.addressSubmitted) {
    reply = "Your address update has already been submitted.";
  } else {
    try {
      await tmsClient.post(
        `/v1/shipments/${encodeURIComponent(currentSession.awb)}/address`,
        {
          line1: currentSession.addressLine1,
          landmark: currentSession.landmark,
          city: currentSession.city,
          pincode: currentSession.pincode,
        },
        {
          headers: {
            "Idempotency-Key": randomUUID(),
          },
        }
      );

      chatSessions.set(sessionId, {
        ...currentSession,
        addressStep: "completed",
        addressSubmitted: true,
      });

      reply = "Your updated delivery address has been successfully submitted!";
    } catch (error) {
      console.error(
        "TMS address update failed:",
        error.response?.data || error.message
      );

      reply = "Sorry, we couldn't update your address right now. Our operations team will assist you.";
    }
  }
}

if (intent === "reject_address") {
  const currentSession = chatSessions.get(sessionId);

  if (currentSession?.addressStep === "awaiting_confirmation") {
    chatSessions.set(sessionId, {
      ...currentSession,
      addressStep: null,
      previousIntent: null,
    });

    reply = "No problem. Your address has not been changed.";
  }
}
// Submit confirmed RTO request to TMS
if (intent === "confirm_rto") {
  const currentSession = chatSessions.get(sessionId);

  if (!currentSession?.awb) {
    reply = "Please select a shipment from the NDR dashboard first.";
  } else if (currentSession.rtoStep !== "awaiting_confirmation") {
    reply = "There is no pending return request to confirm.";
  } else if (currentSession.rtoSubmitted) {
    reply = "Your return request has already been submitted.";
  } else {
    try {
      await tmsClient.post(
        `/v1/shipments/${encodeURIComponent(currentSession.awb)}/rto`,
        {
          reason: "Customer requested return after confirming refusal",
        },
        {
          headers: {
            "Idempotency-Key": randomUUID(),
          },
        }
      );

      chatSessions.set(sessionId, {
        ...currentSession,
        rtoStep: "completed",
        rtoSubmitted: true,
        previousIntent: null,
      });

      reply = agentEngine.generateReply("confirm_rto", language) || "Your return request has been successfully submitted to our delivery team.";
    } catch (error) {
      console.error(
        "TMS RTO submission failed:",
        error.response?.data || error.message
      );

      reply = "Sorry, we couldn't submit your return request right now. Our operations team will assist you.";
    }
  }
}

if (intent === "reject_rto") {
  const currentSession = chatSessions.get(sessionId);

  if (currentSession?.rtoStep === "awaiting_confirmation") {
    chatSessions.set(sessionId, {
      ...currentSession,
      rtoStep: null,
      previousIntent: null,
    });

    reply = "No problem. Your shipment will not be marked for return.";
  }
}
// Submit confirmed COD-to-prepaid request to TMS
if (intent === "confirm_prepaid") {
  const currentSession = chatSessions.get(sessionId);

  if (!currentSession?.awb) {
    reply = "Please select a shipment from the NDR dashboard first.";
  } else if (currentSession.paymentStep !== "awaiting_confirmation") {
    reply = "There is no pending payment change to confirm.";
  } else if (currentSession.prepaidSubmitted) {
    reply = "Your payment method has already been updated.";
  } else {
    try {
      await tmsClient.post(
        `/v1/shipments/${encodeURIComponent(currentSession.awb)}/payment-mode`,
        { mode: "prepaid" },
        {
          headers: {
            "Idempotency-Key": randomUUID(),
          },
        }
      );

      chatSessions.set(sessionId, {
        ...currentSession,
        paymentStep: "completed",
        prepaidSubmitted: true,
        previousIntent: null,
      });

      reply = "Your payment method has been successfully changed to prepaid!";
    } catch (error) {
      console.error(
        "TMS prepaid update failed:",
        error.response?.data || error.message
      );

      reply = "Sorry, we couldn't update your payment method right now. Our operations team will assist you.";
    }
  }
}

// Handle customer rejecting prepaid conversion
if (intent === "reject_prepaid") {
  const currentSession = chatSessions.get(sessionId);

  if (currentSession?.paymentStep === "awaiting_confirmation") {
    chatSessions.set(sessionId, {
      ...currentSession,
      paymentStep: null,
      previousIntent: null,
    });

    reply = "No problem. Your payment method will remain Cash on Delivery.";
  }
}
// Immediately create an operations handoff when customer requests a human
if (intent === "handoff") {
  const currentSession = chatSessions.get(sessionId);

  chatSessions.set(sessionId, {
    ...currentSession,
    handoffRequired: true,
    handoffAt: new Date().toISOString(),
    handoffReason: "Customer requested a human agent",
    previousIntent: null,
  });

  reply =
    "I understand. I'm connecting you with our customer support team. They will assist you with your delivery.";
}
// Schedule a follow-up only when the agent is waiting for a reply
const latestSession = chatSessions.get(sessionId);

if (
  reply.includes("?") &&
  latestSession &&
  !latestSession.optedOut &&
  !latestSession.handoffRequired
) {
  scheduleNoResponseFollowUp(sessionId);
}
  await chatSessions.savePending(sessionId);

res.json({
  success: true,
  customerMessage: message,
  detectedIntent: intent,
  agentReply: reply,
});
  } catch (error) {
    console.error("Agent error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to process customer message",
    });
  }
});
// Check reminder and operations handoff status
app.get("/api/agent/session/:sessionId", (req, res) => {
  const session = chatSessions.get(req.params.sessionId) || {};

  res.json({
    success: true,
    reminderRequired: session.pendingReminder || false,
    handoffRequired: session.handoffRequired || false,
  });
});
// Get all conversations requiring operations assistance
app.get("/api/operations/handoffs", (req, res) => {
  const handoffs = Array.from(chatSessions.entries())
    .filter(([sessionId, session]) =>
      session.handoffRequired === true
    )
  .map(([sessionId, session]) => ({
  sessionId,
  awb: session.awb || "Not available",
  handoffAt: session.handoffAt,
  reason: session.handoffReason || "Customer did not respond after reminder",
  status: session.resolved ? "Resolved" : "Pending",
}));

  res.json({
    success: true,
    totalHandoffs: handoffs.length,
    handoffs,
  });
});
// Mark an operations handoff as resolved
app.patch("/api/operations/handoffs/:sessionId/resolve", (req, res) => {
  const { sessionId } = req.params;
  const currentSession = chatSessions.get(sessionId);

  if (!currentSession || !currentSession.handoffRequired) {
    return res.status(404).json({
      success: false,
      message: "Handoff not found",
    });
  }

  chatSessions.set(sessionId, {
    ...currentSession,
    resolved: true,
    resolvedAt: new Date().toISOString(),
  });

  res.json({
    success: true,
    message: "Handoff marked as resolved",
    sessionId,
  });
});
app.get("/", (req, res) => {
  res.send("Dellivery NDR Rescue Backend is running!");
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Dellivery NDR Rescue API is healthy",
  });
});


// Get NDR records from the real TMS API
app.get("/api/ndr", async (req, res) => {
  try {
    const page = Math.max(
      1,
      Number.parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 20)
    );

    const status = req.query.status || "open";
    const reason = req.query.reason;
    const search = req.query.search?.toLowerCase().trim();

    const response = await tmsClient.get("/v1/ndr", {
      params: {
        status,
        page,
        per_page: limit,
      },
    });

    const data = response.data;

    const tmsRecords = Array.isArray(data)
      ? data
      : data.records || data.ndr || data.data || [];

    let filteredRecords = tmsRecords;

    if (reason) {
      filteredRecords = filteredRecords.filter(
        (record) => record.reason_code === reason
      );
    }

    if (search) {
      filteredRecords = filteredRecords.filter((record) =>
        (record.ndr_id || "").toLowerCase().includes(search) ||
        (record.awb || "").toLowerCase().includes(search) ||
        (record.brand || "").toLowerCase().includes(search)
      );
    }

    const totalRecords = data.total ?? filteredRecords.length;

    res.json({
      success: true,
      totalRecords,
      currentPage: page,
      totalPages: Math.ceil(totalRecords / limit),
      records: filteredRecords.map((record) => ({
        ndr_id: record.ndr_id,
        awb: record.awb,
        brand: record.brand,
        reason_code: record.reason_code,
        courier_remark: record.courier_remark,
        attempt_no: record.attempt_no,
        attempted_at: record.attempted_at,
        payment_mode: record.payment_mode,
        cod_amount: record.cod_amount,
      })),
    });
  } catch (error) {
    console.error(
      "TMS dashboard fetch failed:",
      error.response?.data || error.message
    );

    res.status(error.response?.status || 500).json({
      success: false,
      message: "Unable to fetch NDR records from TMS",
    });
  }
});


// Connect to MongoDB and start server
const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGODB_URI)
  .then(async () => {
    console.log("MongoDB connected successfully!");

    const savedSessions = await ChatSession.find({}).lean();

    for (const savedSession of savedSessions) {
      chatSessions.load(savedSession.sessionId, savedSession.data);
    }

    console.log(`Loaded ${savedSessions.length} saved chat sessions`);

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Loaded ${ndrRecords.length} NDR records`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });
