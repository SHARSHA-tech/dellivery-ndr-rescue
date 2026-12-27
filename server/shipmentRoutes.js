
const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const tmsClient = require("./tmsClient");

// Generate a unique idempotency key for each action
function createIdempotencyKey() {
  return crypto.randomUUID();
}


 // Get shipment details and timeline
router.get("/:awb", async (req, res) => {
  try {
    const response = await tmsClient.get(
      `/v1/shipments/${encodeURIComponent(req.params.awb)}`
    );

    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data || error.message,
    });
  }
});



// Reschedule delivery
router.post("/:awb/reattempt", async (req, res) => {
  const { date, slot, note } = req.body;

  const deliveryDate = new Date(`${date}T00:00:00+05:30`);

  const today = new Date(
    new Date().toLocaleString("en-US", {
      timeZone: "Asia/Kolkata",
    })
  );

  today.setHours(0, 0, 0, 0);

  const maxDate = new Date(today);
  maxDate.setDate(today.getDate() + 3);

  if (
    !date ||
    Number.isNaN(deliveryDate.getTime()) ||
    deliveryDate < today ||
    deliveryDate > maxDate
  ) {
    return res.status(400).json({
      success: false,
      message: "Choose a date from today to 3 days ahead",
    });
  }

  if (deliveryDate.getDay() === 0) {
    return res.status(400).json({
      success: false,
      message: "Sunday delivery is not available",
    });
  }

  if (!["morning", "afternoon", "evening"].includes(slot)) {
    return res.status(400).json({
      success: false,
      message: "Invalid delivery slot",
    });
  }

  try {
    const response = await tmsClient.post(
      `/v1/shipments/${encodeURIComponent(req.params.awb)}/reattempt`,
      { date, slot, note },
      {
        headers: {
          "Idempotency-Key": createIdempotencyKey(),
        },
      }
    );

    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data || error.message,
    });
  }
});


 // Update address
router.post("/:awb/address", async (req, res) => {
  try {
    const { line1, landmark, city, pincode } = req.body;

    if (!line1 || !city || !/^\d{6}$/.test(String(pincode || ""))) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid address, city and 6-digit pincode",
      });
    }const pincodeResponse = await tmsClient.get(
  `/v1/pincodes/${pincode}`
);

const serviceability = pincodeResponse.data;

if (
  serviceability.valid !== true ||
  serviceability.serviceable !== true
) {
  return res.status(400).json({
    success: false,
    message: "This pincode is invalid or delivery is not available there",
  });
}

    const response = await tmsClient.post(
      `/v1/shipments/${encodeURIComponent(req.params.awb)}/address`,
      { line1, landmark, city, pincode: String(pincode) },
      {
        headers: {
          "Idempotency-Key": createIdempotencyKey(),
        },
      }
    );

    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data || error.message,
    });
  }
});


// Convert COD to prepaid
router.post("/:awb/payment-mode", async (req, res) => {
  try {
    const response = await tmsClient.post(
      `/v1/shipments/${encodeURIComponent(req.params.awb)}/payment-mode`,
      { mode: "prepaid" },
      {
        headers: {
          "Idempotency-Key": createIdempotencyKey(),
        },
      }
    );

    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data || error.message,
    });
  }
});

// Mark shipment as RTO
router.post("/:awb/rto", async (req, res) => {
  try {
    const { reason } = req.body;

    const response = await tmsClient.post(
      `/v1/shipments/${encodeURIComponent(req.params.awb)}/rto`,
      { reason },
      {
        headers: {
          "Idempotency-Key": createIdempotencyKey(),
        },
      }
    );

    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data || error.message,
    });
  }
});

// Register customer opt-out
router.post("/:awb/opt-out", async (req, res) => {
  try {
    const response = await tmsClient.post(
      `/v1/shipments/${encodeURIComponent(req.params.awb)}/opt-out`,
      {},
      {
        headers: {
          "Idempotency-Key": createIdempotencyKey(),
        },
      }
    );

    res.json({
      success: true,
      message: "Customer opt-out registered",
      data: response.data,
    });
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data || error.message,
    });
  }
});


module.exports = router;
