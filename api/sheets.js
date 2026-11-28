import { getEnvConfig } from "./_gas.js";

export default function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }
  const { feedbacksSheetUrl, contactsSheetUrl } = getEnvConfig();
  return res.status(200).json({
    success: true,
    feedbacksSheetUrl,
    contactsSheetUrl,
    webhookUrl: "",
  });
}
