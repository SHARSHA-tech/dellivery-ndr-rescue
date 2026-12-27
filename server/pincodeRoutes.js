
const express = require("express");
const router = express.Router();
const tmsClient = require("./tmsClient");

// Check pincode serviceability
router.get("/:pincode", async (req, res) => {
  try {
    const { pincode } = req.params;

    if (!/^\d{6}$/.test(pincode)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 6-digit pincode",
      });
    }

    const response = await tmsClient.get(
      `/v1/pincodes/${pincode}`
    );

    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json({
      success: false,
      message: error.response?.data || error.message,
    });
  }
});

module.exports = router;
