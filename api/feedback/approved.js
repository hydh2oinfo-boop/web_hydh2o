import { buildGasQuery, getEnvConfig } from "../_gas.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  res.setHeader("Cache-Control", "no-store");
  const { webhookUrl } = getEnvConfig();

  if (webhookUrl) {
    try {
      const gasRes = await fetch(buildGasQuery("approved"), { signal: AbortSignal.timeout(4000) });
      const gasJson = JSON.parse(await gasRes.text());
      if (gasJson && gasJson.success && Array.isArray(gasJson.data)) {
        return res.status(200).json({ success: true, source: "google-sheet", data: gasJson.data });
      }
    } catch {
    }
  }

  return res.status(200).json({ success: true, source: "empty", data: [] });
}
