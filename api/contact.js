import { forwardSheetRow, getEnvConfig, parseRequestBody, resolveSequentialId } from "./_gas.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  try {
    const body = await parseRequestBody(req);
    const { contactsSheetUrl, contactsSheetId } = getEnvConfig();
    const date = body.date || new Date().toISOString().replace("T", " ").substring(0, 19) + " UTC";
    const name = body.name || "";
    const email = body.email || "";
    const phone = body.phone || "";
    const topic = body.topic || "";
    const message = body.message || "";

    const id = await resolveSequentialId(body.id, "nextContactNum", "CNT");
    const webhookForwarded = await forwardSheetRow({
      sheet: "contacts",
      id,
      date,
      name,
      email,
      phone,
      topic,
      message,
      status: "NEW",
      contactsSheetId,
    });

    return res.status(200).json({
      success: true,
      id,
      webhookForwarded,
      sheetUrl: contactsSheetUrl,
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err?.message || "Server error" });
  }
}
