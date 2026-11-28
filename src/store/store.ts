export interface FeedbackItem {
  id: string;
  date: string;
  name: string;
  email?: string;
  rating: number;
  category: string;
  feedback: string;
  recommend: boolean;
  status: "PENDING" | "APPROVED" | "REJECTED";
}

export const ADMIN_EMAIL = "hydh2o.info@gmail.com";

const INITIAL_APPROVED_REVIEWS: FeedbackItem[] = [
  {
    id: "FB-4",
    date: "2026-11-27 16:32:18 UTC",
    name: "Priya N.",
    rating: 5,
    category: "Overall Experience",
    feedback: "Premium glass packaging elevated our entire summit banquet.",
    recommend: true,
    status: "APPROVED",
  },
  {
    id: "FB-3",
    date: "2026-11-27 16:10:05 UTC",
    name: "Jamie R.",
    rating: 5,
    category: "Product Quality",
    feedback: "Hydration finally understood the assignment.",
    recommend: true,
    status: "APPROVED",
  },
  {
    id: "FB-2",
    date: "2026-11-27 15:45:21 UTC",
    name: "Alex M.",
    rating: 5,
    category: "Bottle Design",
    feedback: "The kind of bottle you keep on the table long after dinner ends.",
    recommend: true,
    status: "APPROVED",
  },
  {
    id: "FB-1",
    date: "2026-11-27 15:26:50 UTC",
    name: "Karan V.",
    rating: 5,
    category: "Taste",
    feedback: "Incredible crisp mineral purity. Redefining bottled water.",
    recommend: true,
    status: "APPROVED",
  },
];

const LOCAL_STORAGE_APPROVED_KEY = "hydh2o_approved_feedbacks";

async function getSheetConfig(): Promise<{
  feedbacksSheetUrl: string;
  contactsSheetUrl: string;
  webhookUrl: string;
}> {
  try {
    const res = await fetch("/api/sheets", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      return {
        feedbacksSheetUrl: json.feedbacksSheetUrl || "",
        contactsSheetUrl: json.contactsSheetUrl || "",
        webhookUrl: json.webhookUrl || "",
      };
    }
  } catch {
  }
  return { feedbacksSheetUrl: "", contactsSheetUrl: "", webhookUrl: "" };
}

function forwardToGasFallback(webhookUrl: string, body: Record<string, unknown>) {
  void fetch(webhookUrl, {
    method: "POST",
    mode: "no-cors",
    keepalive: true,
    headers: { "Content-Type": "text/plain" },
    body: JSON.stringify(body),
  }).catch((err) => console.warn("GAS webhook fallback error:", err));
}

async function sendFormSubmitEmail(payload: Record<string, string>, label: string) {
  const emailPromise = fetch(`https://formsubmit.co/ajax/${ADMIN_EMAIL}`, {
    method: "POST",
    keepalive: true,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  })
    .then(async (fsRes) => {
      const fsData = await fsRes.json().catch(() => null);
      if (!fsRes.ok || (fsData && fsData.success !== "true" && fsData.success !== true)) {
        console.warn(`FormSubmit ${label} response:`, fsRes.status, fsData);
      }
    })
    .catch((err) => {
      console.warn(`FormSubmit ${label} error:`, err);
    });

  await Promise.race([
    emailPromise,
    new Promise<void>((resolve) => setTimeout(resolve, 900)),
  ]);
}

export async function getApprovedFeedbacks(): Promise<FeedbackItem[]> {
  try {
    const res = await fetch("/api/feedback/approved", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      if (json && json.success && Array.isArray(json.data)) {
        try {
          localStorage.setItem(LOCAL_STORAGE_APPROVED_KEY, JSON.stringify(json.data));
        } catch {
        }
        return json.data;
      }
    }
  } catch (err) {
    console.warn("Could not fetch approved reviews from API, using store fallback:", err);
  }

  try {
    const stored = localStorage.getItem(LOCAL_STORAGE_APPROVED_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        return parsed.filter((item: FeedbackItem) => item.status === "APPROVED");
      }
    }
  } catch {
  }

  return INITIAL_APPROVED_REVIEWS;
}

export async function submitFeedback(data: {
  name?: string;
  email?: string;
  rating: number;
  category: string;
  feedback: string;
  recommend: boolean;
}): Promise<{ id: string; success: boolean }> {
  const date = new Date().toISOString().replace("T", " ").substring(0, 19) + " UTC";
  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:8443";

  const payload = {
    date,
    name: data.name?.trim() || "Anonymous",
    email: data.email?.trim() || "",
    rating: data.rating,
    category: data.category,
    feedback: data.feedback.trim(),
    recommend: data.recommend,
    status: "PENDING" as const,
    origin,
  };

  let assignedId = "";
  let webhookForwarded = false;
  let approveUrl = "";
  let rejectUrl = "";
  let sheetUrl = "";

  try {
    const apiRes = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (apiRes.ok) {
      const apiJson = await apiRes.json().catch(() => null);
      if (apiJson?.success) {
        assignedId = apiJson.id || "";
        webhookForwarded = Boolean(apiJson.webhookForwarded);
        approveUrl = apiJson.approveUrl || "";
        rejectUrl = apiJson.rejectUrl || "";
        sheetUrl = apiJson.sheetUrl || "";
      }
    }
  } catch (err) {
    console.warn("Could not save to /api/feedback:", err);
  }

  const finalId = assignedId || `FB-${Date.now()}`;

  if (!sheetUrl || !approveUrl || !webhookForwarded) {
    const config = await getSheetConfig();
    if (!sheetUrl) sheetUrl = config.feedbacksSheetUrl;
    if (!approveUrl) {
      approveUrl = config.webhookUrl
        ? `${config.webhookUrl}?action=approve&id=${encodeURIComponent(finalId)}`
        : `${origin}/api/feedback/approve?id=${encodeURIComponent(finalId)}`;
    }
    if (!rejectUrl) {
      rejectUrl = config.webhookUrl
        ? `${config.webhookUrl}?action=reject&id=${encodeURIComponent(finalId)}`
        : `${origin}/api/feedback/reject?id=${encodeURIComponent(finalId)}`;
    }
    if (!webhookForwarded && config.webhookUrl) {
      forwardToGasFallback(config.webhookUrl, { sheet: "feedbacks", id: finalId, ...payload });
    }
  }

  const hasValidEmail = Boolean(payload.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email));
  await sendFormSubmitEmail(
    {
      _subject: `HYDH2O Feedback Approval Request - ${payload.name} (${data.rating}/5)`,
      "Feedback ID": finalId,
      Status: "Pending Approval (hidden until approved)",
      Rating: `${data.rating} / 5 Stars`,
      Category: data.category,
      Review: payload.feedback,
      Name: payload.name,
      ...(hasValidEmail ? { email: payload.email } : { "Reviewer Email": "Not provided" }),
      "Recommends HYDH2O": data.recommend ? "Yes" : "No",
      Submitted: date,
      "Approve & Publish": approveUrl,
      Decline: rejectUrl,
      ...(sheetUrl ? { "Feedbacks Google Sheet": sheetUrl } : {}),
      _captcha: "false",
    },
    "feedback"
  );

  return { id: finalId, success: true };
}

export async function submitContact(data: {
  name: string;
  email: string;
  phone: string;
  topic: string;
  message: string;
}): Promise<{ id: string; success: boolean }> {
  const date = new Date().toISOString().replace("T", " ").substring(0, 19) + " UTC";

  const payload = {
    date,
    name: data.name.trim(),
    email: data.email.trim(),
    phone: data.phone.trim(),
    topic: data.topic,
    message: data.message.trim(),
    status: "NEW" as const,
  };

  let assignedId = "";
  let webhookForwarded = false;
  let sheetUrl = "";

  try {
    const apiRes = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (apiRes.ok) {
      const apiJson = await apiRes.json().catch(() => null);
      if (apiJson?.success) {
        assignedId = apiJson.id || "";
        webhookForwarded = Boolean(apiJson.webhookForwarded);
        sheetUrl = apiJson.sheetUrl || "";
      }
    }
  } catch (err) {
    console.warn("Could not save to /api/contact:", err);
  }

  const finalId = assignedId || `CNT-${Date.now()}`;

  if (!sheetUrl || !webhookForwarded) {
    const config = await getSheetConfig();
    if (!sheetUrl) sheetUrl = config.contactsSheetUrl;
    if (!webhookForwarded && config.webhookUrl) {
      forwardToGasFallback(config.webhookUrl, { sheet: "contacts", id: finalId, ...payload });
    }
  }

  await sendFormSubmitEmail(
    {
      _subject: `New HYDH2O Enquiry: ${payload.name} (${payload.topic})`,
      "Reference ID": finalId,
      name: payload.name,
      email: payload.email,
      "Phone Number": payload.phone,
      topic: payload.topic,
      message: payload.message,
      Submitted: date,
      ...(sheetUrl ? { "Contacts Google Sheet": sheetUrl } : {}),
      _captcha: "false",
    },
    "contact"
  );

  return { id: finalId, success: true };
}
