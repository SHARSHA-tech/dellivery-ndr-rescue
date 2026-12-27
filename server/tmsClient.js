
const axios = require("axios");

const TMS_BASE_URL = process.env.TMS_BASE_URL;
const TMS_API_KEY = process.env.TMS_API_KEY;

const tmsClient = axios.create({
  baseURL: TMS_BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
    ...(TMS_API_KEY
      ? { Authorization: `Bearer ${TMS_API_KEY}` }
      : {}),
  },
});

tmsClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;

    if (!config) {
      return Promise.reject(error);
    }

    config.retryCount = config.retryCount || 0;

    const method = (config.method || "get").toLowerCase();
    const isReadRequest = ["get", "head"].includes(method);

    const hasIdempotencyKey =
      config.headers?.["Idempotency-Key"] ||
      config.headers?.get?.("Idempotency-Key");

    // Never retry a write unless it has an idempotency key.
    const safeToRetry = isReadRequest || Boolean(hasIdempotencyKey);

    const status = error.response?.status;

    const shouldRetry =
      !error.response || status >= 500 || status === 429;

    if (
      safeToRetry &&
      shouldRetry &&
      config.retryCount < 3
    ) {
      config.retryCount++;

      let delay = 1000 * config.retryCount;

      // Respect TMS rate-limit instructions.
      const retryAfter = error.response?.headers?.["retry-after"];

      if (status === 429 && retryAfter) {
        const seconds = Number(retryAfter);

        delay = Number.isFinite(seconds)
          ? seconds * 1000
          : Math.max(0, new Date(retryAfter).getTime() - Date.now());
      }

      console.log(
        `TMS retry ${config.retryCount}/3 after ${delay}ms`
      );

      await new Promise((resolve) =>
        setTimeout(resolve, delay)
      );

      return tmsClient(config);
    }

    return Promise.reject(error);
  }
);

module.exports = tmsClient;
