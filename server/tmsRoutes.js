
const express = require("express");
const router = express.Router();
const tmsClient = require("./tmsClient");

// Fetch all NDR pages from TMS
router.get("/ndr", async (req, res) => {
  try {
    const status = req.query.status || "open";
    let page = 1;
    let allRecords = [];
    let nextPage = page;

    while (nextPage !== null) {
      const response = await tmsClient.get("/v1/ndr", {
        params: {
          status,
          page: nextPage,
          per_page: 50,
        },
      });

      const data = response.data;

      // Support common response formats
      const records = Array.isArray(data)
        ? data
        : data.records || data.ndr || data.data || [];

      allRecords = allRecords.concat(records);

      nextPage = data.next_page ?? null;
    }

    res.json({
      success: true,
      totalRecords: allRecords.length,
      records: allRecords,
    });
  } catch (error) {
    console.error(
      "TMS NDR fetch failed:",
      error.response?.data || error.message
    );

    res.status(error.response?.status || 500).json({
      success: false,
      message: "Unable to fetch NDR records from TMS",
    });
  }
});
// Fetch shipment status and timeline from TMS
router.get("/shipments/:awb", async (req, res) => {
  try {
    const awb = req.params.awb;

    const response = await tmsClient.get(
      `/v1/shipments/${encodeURIComponent(awb)}`
    );

    res.json({
      success: true,
      shipment: response.data,
    });
  } catch (error) {
    console.error(
      "TMS shipment lookup failed:",
      error.response?.data || error.message
    );

    res.status(error.response?.status || 500).json({
      success: false,
      message: "Unable to fetch shipment details from TMS",
    });
  }
});

module.exports = router;
