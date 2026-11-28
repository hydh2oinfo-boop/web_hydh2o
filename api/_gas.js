function extractSheetId(sheetUrl = "") {
  const match = String(sheetUrl).match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : "";
}

export function getEnvConfig() {
  const feedbacksSheetUrl = process.env.GOOGLE_FEEDBACKS_SHEET_URL || "";
  const contactsSheetUrl = process.env.GOOGLE_CONTACTS_SHEET_URL || "";
  const webhookUrl = process.env.GOOGLE_SHEETS_WEBHOOK_URL || "";

  return {
    feedbacksSheetUrl,
    contactsSheetUrl,
    webhookUrl,
    feedbacksSheetId: extractSheetId(feedbacksSheetUrl),
    contactsSheetId: extractSheetId(contactsSheetUrl),
  };
}

export function buildGasQuery(action, extra = {}) {
  const { webhookUrl, feedbacksSheetId, contactsSheetId } = getEnvConfig();
  if (!webhookUrl) return "";

  const params = new URLSearchParams({ action, ...extra });
  if (feedbacksSheetId) params.set("feedbacksSheetId", feedbacksSheetId);
  if (contactsSheetId) params.set("contactsSheetId", contactsSheetId);
  const sep = webhookUrl.includes("?") ? "&" : "?";
  return `${webhookUrl}${sep}${params.toString()}`;
}

export async function parseRequestBody(req) {
  if (req.body && typeof req.body === "object") {
    return req.body;
  }
  if (typeof req.body === "string") {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }

  return new Promise((resolve) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
    req.on("error", () => resolve({}));
  });
}

export async function resolveSequentialId(requestedId, metaKey, prefix) {
  if (requestedId) return String(requestedId);
  const { webhookUrl } = getEnvConfig();
  if (webhookUrl) {
    try {
      const metaRes = await fetch(buildGasQuery("meta"), { signal: AbortSignal.timeout(1800) });
      const metaJson = JSON.parse(await metaRes.text());
      if (metaJson?.success && typeof metaJson[metaKey] === "number") {
        return `${prefix}-${metaJson[metaKey]}`;
      }
    } catch {
    }
  }
  return `${prefix}-${Date.now()}`;
}

export async function forwardSheetRow(payload) {
  const { webhookUrl } = getEnvConfig();
  if (!webhookUrl) return false;
  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(3500),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderModerationHtml(targetId, newStatus, found) {
  const isApproved = newStatus === "APPROVED";
  const title = isApproved ? "Review Approved!" : "Review Rejected";
  const safeId = escapeHtml(targetId);
  const message = found
    ? `Review <span class="id-tag">${safeId}</span> has been marked as ${newStatus}${isApproved ? " and is now live on the HYDH₂O website" : ""}.`
    : `Review <span class="id-tag">${safeId}</span> was not found in records.`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${title} - HYDH₂O</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #030b1e; color: #fff; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; box-sizing: border-box; }
    .card { background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.18); border-radius: 24px; padding: 44px; max-width: 480px; text-align: center; box-shadow: 0 20px 60px rgba(0,0,0,0.5); }
    .badge { display: inline-block; padding: 6px 14px; background: rgba(6, 71, 245, 0.2); border: 1px solid #75a5ff; border-radius: 999px; font-size: 11px; font-weight: 600; text-transform: uppercase; color: #75a5ff; letter-spacing: 0.08em; margin-bottom: 20px; }
    h1 { font-size: 26px; margin: 0 0 14px; }
    p { color: #bfcef2; line-height: 1.6; margin: 0 0 20px; font-size: 15px; }
    .id-tag { font-family: monospace; background: rgba(255, 255, 255, 0.15); padding: 4px 10px; border-radius: 6px; color: #fff; font-weight: 600; }
    .btn { display: inline-block; background: #0647f5; color: white; padding: 12px 28px; border-radius: 999px; text-decoration: none; font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; margin-top: 10px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">Moderation Confirmed</div>
    <h1>${title}</h1>
    <p>${message}</p>
    <a href="/feedback" class="btn">View on Website</a>
  </div>
</body>
</html>`;
}

export async function moderateFeedbackHandler(req, res, newStatus) {
  const url = new URL(req.url || "/", `https://${req.headers.host || "web-hydh2o.vercel.app"}`);
  const queryId = url.searchParams.get("id");
  const body = req.method === "POST" ? await parseRequestBody(req) : {};
  const targetId = queryId || body.id || "";

  if (!targetId) {
    return res.status(400).send("Missing id parameter");
  }

  let found = false;
  const { webhookUrl } = getEnvConfig();
  if (webhookUrl) {
    try {
      const action = newStatus === "APPROVED" ? "approve" : "reject";
      const gasRes = await fetch(buildGasQuery(action, { id: targetId, format: "json" }), {
        signal: AbortSignal.timeout(4000),
      });
      const gasJson = JSON.parse(await gasRes.text());
      if (gasJson?.success) found = true;
    } catch {
    }
  }

  if (req.headers.accept?.includes("application/json")) {
    return res.status(200).json({ success: found, id: targetId, status: newStatus });
  }

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  return res.status(200).send(renderModerationHtml(targetId, newStatus, found));
}
