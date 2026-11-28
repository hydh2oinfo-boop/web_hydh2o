var DEFAULT_FEEDBACKS_SHEET_ID = "1uazxaO3C6Mra0NNtRbe0IXcrZN7F5_2mvP2I1Pi3BQ4";
var DEFAULT_CONTACTS_SHEET_ID  = "11z-tIS44q2hV--FdVYZBPkV4RurYNwiB38IhntxRo8s";

function doOptions() {
  return ContentService
    .createTextOutput("")
    .setMimeType(ContentService.MimeType.TEXT);
}

function getFeedbacksSheetId(input) {
  var val = input && input.feedbacksSheetId ? String(input.feedbacksSheetId).trim() : "";
  return val || DEFAULT_FEEDBACKS_SHEET_ID;
}

function getContactsSheetId(input) {
  var val = input && input.contactsSheetId ? String(input.contactsSheetId).trim() : "";
  return val || DEFAULT_CONTACTS_SHEET_ID;
}

function doGet(e) {
  try {
    var params = (e && e.parameter) ? e.parameter : {};
    var action = String(params.action || "approved").toLowerCase();
    var id = String(params.id || "").trim();
    var format = String(params.format || "").toLowerCase();
    var feedbacksSheetId = getFeedbacksSheetId(params);
    var contactsSheetId = getContactsSheetId(params);

    if (action === "approve" || action === "reject") {
      var newStatus = action === "approve" ? "APPROVED" : "REJECTED";
      var found = updateFeedbackStatus(feedbacksSheetId, id, newStatus);
      if (format === "json") {
        return jsonResponse({ success: found, id: id, status: newStatus });
      }
      return htmlResponse(buildModerationResultPage(id, newStatus, found));
    }

    var nextFeedbackNum = getMaxNumericIdBySheetId(feedbacksSheetId, "FB") + 1;
    var nextContactNum = getMaxNumericIdBySheetId(contactsSheetId, "CNT") + 1;

    if (action === "meta") {
      return jsonResponse({
        success: true,
        nextFeedbackNum: nextFeedbackNum,
        nextContactNum: nextContactNum
      });
    }

    return jsonResponse({
      success: true,
      data: getFeedbackRows(feedbacksSheetId, action !== "all"),
      nextFeedbackNum: nextFeedbackNum,
      nextContactNum: nextContactNum
    });
  } catch (err) {
    return jsonResponse({ success: false, error: err.toString() });
  }
}

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var type = String(data.sheet || data.type || "").toLowerCase();

    if (type === "feedbacks" || type === "feedback") {
      return handleFeedback(data);
    }
    if (type === "contacts" || type === "contact") {
      return handleContact(data);
    }
    return jsonResponse({ success: false, error: "Unknown sheet type: " + type });
  } catch (err) {
    return jsonResponse({ success: false, error: err.toString() });
  }
}

function getMaxNumericId(sheet, prefix) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return 0;

  var values = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  var maxNum = 0;
  var pattern = new RegExp("^" + prefix + "-(\\d+)$", "i");

  for (var i = 0; i < values.length; i++) {
    var match = String(values[i][0] || "").trim().match(pattern);
    if (match) {
      var num = parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  }
  return maxNum;
}

function getMaxNumericIdBySheetId(sheetId, prefix) {
  var sheet = SpreadsheetApp.openById(sheetId).getActiveSheet();
  return getMaxNumericId(sheet, prefix);
}

function resolveRowId(sheet, requestedId, prefix) {
  var trimmed = requestedId ? String(requestedId).trim() : "";
  var validPattern = new RegExp("^" + prefix + "-\\d+$", "i");
  if (validPattern.test(trimmed) && !hasExistingId(sheet, trimmed)) {
    return trimmed.toUpperCase();
  }
  return prefix + "-" + (getMaxNumericId(sheet, prefix) + 1);
}

function hasExistingId(sheet, targetId) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1 || !targetId) return false;
  var values = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  var upper = String(targetId).trim().toUpperCase();
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][0] || "").trim().toUpperCase() === upper) return true;
  }
  return false;
}

function parseRatingNumber(val) {
  if (typeof val === "number") return Math.min(5, Math.max(1, val));
  var str = String(val || "5");
  var slashMatch = str.match(/(\d)\s*\/\s*5/);
  if (slashMatch) return Number(slashMatch[1]);
  var starCount = (str.match(/★/g) || []).length;
  if (starCount >= 1 && starCount <= 5) return starCount;
  var digitMatch = str.match(/\b([1-5])\b/);
  return digitMatch ? Number(digitMatch[1]) : 5;
}

function getFeedbackRows(sheetId, approvedOnly) {
  var sheet = SpreadsheetApp.openById(sheetId).getActiveSheet();
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];

  var rows = sheet.getRange(2, 1, lastRow - 1, 9).getValues();
  var result = [];

  for (var i = rows.length - 1; i >= 0; i--) {
    var row = rows[i];
    var id = String(row[0] || "").trim();
    var feedbackText = String(row[6] || "").trim();
    var status = String(row[8] || "").trim().toUpperCase();

    if (!id && !feedbackText) continue;
    if (approvedOnly && status !== "APPROVED") continue;

    var recVal = String(row[7] || "").trim().toLowerCase();
    var item = {
      id: id,
      date: row[1] instanceof Date ? row[1].toISOString().replace("T", " ").substring(0, 19) + " UTC" : String(row[1] || ""),
      name: String(row[2] || "Anonymous").trim() || "Anonymous",
      rating: parseRatingNumber(row[4]),
      category: String(row[5] || "Overall Experience").trim(),
      feedback: feedbackText,
      recommend: recVal === "yes" || recVal === "true",
      status: status || "PENDING"
    };
    if (!approvedOnly) {
      item.email = String(row[3] || "").trim();
    }
    result.push(item);
  }
  return result;
}

function updateFeedbackStatus(sheetId, targetId, newStatus) {
  if (!targetId) return false;
  var sheet = SpreadsheetApp.openById(sheetId).getActiveSheet();
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return false;

  var idValues = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  var targetUpper = targetId.toUpperCase();

  for (var i = 0; i < idValues.length; i++) {
    if (String(idValues[i][0] || "").trim().toUpperCase() === targetUpper) {
      sheet.getRange(i + 2, 9).setValue(newStatus);
      return true;
    }
  }
  return false;
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getWebAppBaseUrl(fallbackOrigin) {
  try {
    var url = ScriptApp.getService().getUrl();
    if (url && url.indexOf("https://") === 0) return url;
  } catch (err) {
  }
  return fallbackOrigin || "http://localhost:8443";
}

function handleFeedback(data) {
  var sheetId = getFeedbacksSheetId(data);
  var sheet = SpreadsheetApp.openById(sheetId).getActiveSheet();

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["ID", "Date", "Name", "Email", "Rating", "Category", "Feedback", "Recommend", "Status"]);
    sheet.getRange(1, 1, 1, 9).setFontWeight("bold").setBackground("#030B1E").setFontColor("#FFFFFF");
    sheet.setFrozenRows(1);
  }

  var id = resolveRowId(sheet, data.id, "FB");
  var dateStr = data.date || (new Date().toISOString().replace("T", " ").substring(0, 19) + " UTC");
  var ratingNum = parseRatingNumber(data.rating || 5);
  var stars = "★".repeat(ratingNum) + "☆".repeat(5 - ratingNum);
  var name = String(data.name || "Anonymous").trim() || "Anonymous";
  var email = String(data.email || "").trim();
  var category = String(data.category || "Overall Experience").trim();
  var feedbackText = String(data.feedback || "").trim();
  var recommendText = data.recommend ? "Yes" : "No";

  sheet.appendRow([
    id,
    dateStr,
    name,
    email,
    stars + " (" + ratingNum + "/5)",
    category,
    feedbackText,
    recommendText,
    "PENDING"
  ]);

  var webAppUrl = getWebAppBaseUrl(data.origin);
  var isGasUrl = webAppUrl.indexOf("script.google.com") !== -1;
  var approveUrl = isGasUrl
    ? webAppUrl + "?action=approve&id=" + encodeURIComponent(id) + "&feedbacksSheetId=" + encodeURIComponent(sheetId)
    : webAppUrl + "/api/feedback/approve?id=" + encodeURIComponent(id);
  var rejectUrl = isGasUrl
    ? webAppUrl + "?action=reject&id=" + encodeURIComponent(id) + "&feedbacksSheetId=" + encodeURIComponent(sheetId)
    : webAppUrl + "/api/feedback/reject?id=" + encodeURIComponent(id);
  var sheetUrl = "https://docs.google.com/spreadsheets/d/" + sheetId + "/edit";

  return jsonResponse({
    success: true,
    id: id,
    status: "PENDING",
    approveUrl: approveUrl,
    rejectUrl: rejectUrl,
    sheetUrl: sheetUrl
  });
}

function handleContact(data) {
  var sheetId = getContactsSheetId(data);
  var sheet = SpreadsheetApp.openById(sheetId).getActiveSheet();

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["ID", "Date", "Name", "Email", "Phone", "Topic", "Message", "Status"]);
    sheet.getRange(1, 1, 1, 8).setFontWeight("bold").setBackground("#030B1E").setFontColor("#FFFFFF");
    sheet.setFrozenRows(1);
  } else {
    var col5Header = String(sheet.getRange(1, 5).getValue() || "").trim().toLowerCase();
    if (col5Header !== "phone") {
      sheet.insertColumnAfter(4);
      sheet.getRange(1, 5).setValue("Phone").setFontWeight("bold").setBackground("#030B1E").setFontColor("#FFFFFF");
    }
  }

  var id = resolveRowId(sheet, data.id, "CNT");
  var dateStr = data.date || (new Date().toISOString().replace("T", " ").substring(0, 19) + " UTC");
  var name = String(data.name || "").trim();
  var email = String(data.email || "").trim();
  var phone = String(data.phone || "").trim();
  var topic = String(data.topic || "General").trim();
  var message = String(data.message || "").trim();

  sheet.appendRow([id, dateStr, name, email, phone, topic, message, "NEW"]);

  return jsonResponse({
    success: true,
    id: id,
    status: "NEW",
    sheetUrl: "https://docs.google.com/spreadsheets/d/" + sheetId + "/edit"
  });
}

function buildModerationResultPage(id, newStatus, found) {
  var title = newStatus === "APPROVED" ? "Review Approved" : "Review Declined";
  var message = found
    ? "Feedback <span class='id-tag'>" + escapeHtml(id) + "</span> is now marked as <strong>" + newStatus + "</strong> in your Google Sheet."
    : "Feedback <span class='id-tag'>" + escapeHtml(id) + "</span> was not found in the Google Sheet (it may have been removed).";

  return "<!DOCTYPE html><html lang='en'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>" + title + " - HYDH2O</title>" +
    "<style>body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#030b1e;color:#fff;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:20px;box-sizing:border-box}" +
    ".card{background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.18);border-radius:24px;padding:44px;max-width:460px;text-align:center}" +
    ".badge{display:inline-block;padding:6px 14px;background:rgba(6,71,245,0.2);border:1px solid #75a5ff;border-radius:999px;font-size:11px;font-weight:600;text-transform:uppercase;color:#75a5ff;letter-spacing:0.08em;margin-bottom:20px}" +
    "h1{font-size:26px;margin:0 0 14px}p{color:#bfcef2;line-height:1.6;margin:0 0 22px;font-size:15px}" +
    ".id-tag{font-family:monospace;background:rgba(255,255,255,0.15);padding:3px 9px;border-radius:6px;color:#fff;font-weight:600}</style></head>" +
    "<body><div class='card'><div class='badge'>HYDH&#8322;O Moderation</div><h1>" + title + "</h1><p>" + message + "</p></div></body></html>";
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function htmlResponse(html) {
  return HtmlService
    .createHtmlOutput(html)
    .setTitle("HYDH2O Moderation");
}
