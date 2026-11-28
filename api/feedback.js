import { buildGasQuery, forwardSheetRow, getEnvConfig, parseRequestBody, resolveSequentialId } from "./_gas.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  try {
    const body = await parseRequestBody(req);
    const { webhookUrl, feedbacksSheetUrl, feedbacksSheetId } = getEnvConfig();
    const date = body.date || new Date().toISOString().replace("T", " ").substring(0, 19) + " UTC";
    const name = body.name || "Anonymous";
    const email = body.email || "";
    const rating = body.rating || 5;
    const category = body.category || "Overall Experience";
    const feedback = body.feedback || "";
    const recommend = body.recommend ?? true;
    const origin = body.origin || `https://${req.headers.host || "web-hydh2o.vercel.app"}`;

    const id = await resolveSequentialId(body.id, "nextFeedbackNum", "FB");
    const approveUrl = webhookUrl
      ? buildGasQuery("approve", { id })
      : `${origin}/api/feedback/approve?id=${encodeURIComponent(id)}`;
    const rejectUrl = webhookUrl
      ? buildGasQuery("reject", { id })
      : `${origin}/api/feedback/reject?id=${encodeURIComponent(id)}`;

    const webhookForwarded = await forwardSheetRow({
      sheet: "feedbacks",
      id,
      date,
      name,
      email,
      rating,
      category,
      feedback,
      recommend,
      status: "PENDING",
      origin,
      feedbacksSheetId,
    });

    return res.status(200).json({
      success: true,
      id,
      status: "PENDING",
      webhookForwarded,
      approveUrl,
      rejectUrl,
      sheetUrl: feedbacksSheetUrl,
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err?.message || "Server error" });
  }
}
