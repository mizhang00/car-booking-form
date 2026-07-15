// Paste this into Extensions > Apps Script in your Google Sheet, then deploy as a Web App.
// See SETUP.md in this folder for step-by-step instructions.

const SHEET_NAME = "Responses";

// 1-based column numbers matching the header row in the Sheet.
const COL = {
  timestamp: 1,
  familyId: 2,
  parentName: 3,
  whatsapp: 4,
  condoName: 5,
  postCode: 6,
  numKids: 7,
  grade: 8,
  carDays: 9,
  lastUpdated: 10
};

function getSheet() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
}

function jsonOutput(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// Keeps only digits, so "+65 9123 4567", "65-9123-4567" and "6591234567" all match.
function normalizePhone(s) {
  return String(s).replace(/\D/g, "");
}

// Finds a row by Family ID and WhatsApp number (used to authenticate a lookup before editing).
function findRowByFamilyIdAndWhatsapp(familyId, whatsapp) {
  const sheet = getSheet();
  const data = sheet.getDataRange().getValues();
  const targetWhatsapp = normalizePhone(whatsapp);
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (String(row[COL.familyId - 1]).trim() === familyId.trim() &&
        targetWhatsapp !== "" &&
        normalizePhone(row[COL.whatsapp - 1]) === targetWhatsapp) {
      return { rowIndex: i + 1, row: row };
    }
  }
  return null;
}

function doGet(e) {
  const p = e.parameter;

  if (p.mode === "lookup") {
    const found = findRowByFamilyIdAndWhatsapp(p.familyId || "", p.whatsapp || "");
    if (!found) {
      return jsonOutput({ result: "error", message: "No matching submission found." });
    }
    const row = found.row;
    return jsonOutput({
      result: "success",
      data: {
        familyId: row[COL.familyId - 1],
        parentName: row[COL.parentName - 1],
        whatsapp: row[COL.whatsapp - 1],
        condoName: row[COL.condoName - 1],
        postCode: row[COL.postCode - 1],
        numKids: row[COL.numKids - 1],
        grade: row[COL.grade - 1],
        carDays: row[COL.carDays - 1]
      }
    });
  }

  if (p.mode === "results") {
    const sheet = getSheet();
    const data = sheet.getDataRange().getValues();
    const rows = [];
    for (let i = 1; i < data.length; i++) {
      const row = data[i];
      if (!row[COL.familyId - 1]) continue;
      rows.push({
        familyId: row[COL.familyId - 1],
        condoName: row[COL.condoName - 1],
        postCode: row[COL.postCode - 1],
        numKids: row[COL.numKids - 1],
        grade: row[COL.grade - 1],
        carDays: row[COL.carDays - 1]
      });
    }
    return jsonOutput({ result: "success", rows: rows });
  }

  return jsonOutput({ result: "error", message: "Invalid request." });
}

// Family numbers are tracked in Script Properties (not derived from row count), so a
// deleted Family ID is never reused even if it was the highest number issued so far.
function getNextFamilyNumber(sheet) {
  const props = PropertiesService.getScriptProperties();
  let current = props.getProperty("familyCounter");

  if (current === null) {
    // First run: seed the counter from the highest Family ID already in the sheet.
    let max = 0;
    const data = sheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      const match = String(data[i][COL.familyId - 1]).trim().match(/^F(\d{3})$/);
      if (match) max = Math.max(max, parseInt(match[1], 10));
    }
    current = max;
  } else {
    current = parseInt(current, 10);
  }

  current += 1;
  props.setProperty("familyCounter", String(current));
  return current;
}

function doPost(e) {
  const p = e.parameter;
  const sheet = getSheet();

  if (p.mode === "update") {
    const found = findRowByFamilyIdAndWhatsapp(p.familyId || "", p.verifyWhatsapp || "");
    if (!found) {
      return jsonOutput({ result: "error", message: "No matching submission found." });
    }
    const rowIndex = found.rowIndex;
    sheet.getRange(rowIndex, COL.parentName).setValue(p.parentName || "");
    sheet.getRange(rowIndex, COL.whatsapp).setValue(p.whatsapp || "");
    sheet.getRange(rowIndex, COL.condoName).setValue(p.condoName || "");
    sheet.getRange(rowIndex, COL.postCode).setValue(p.postCode || "");
    sheet.getRange(rowIndex, COL.numKids).setValue(p.numKids || "");
    sheet.getRange(rowIndex, COL.grade).setValue(p.grade || "");
    sheet.getRange(rowIndex, COL.carDays).setValue(p.carDays || "");
    sheet.getRange(rowIndex, COL.lastUpdated).setValue(new Date());
    return jsonOutput({ result: "success", familyId: p.familyId });
  }

  if (p.mode === "delete") {
    const found = findRowByFamilyIdAndWhatsapp(p.familyId || "", p.verifyWhatsapp || "");
    if (!found) {
      return jsonOutput({ result: "error", message: "No matching submission found." });
    }
    sheet.deleteRow(found.rowIndex);
    return jsonOutput({ result: "success", familyId: p.familyId });
  }

  // Default: new submission. Family IDs are F001, F002, ... and are never reused.
  const familyId = "F" + String(getNextFamilyNumber(sheet)).padStart(3, "0");

  sheet.appendRow([
    new Date(),
    familyId,
    p.parentName || "",
    p.whatsapp || "",
    p.condoName || "",
    p.postCode || "",
    p.numKids || "",
    p.grade || "",
    p.carDays || "",
    ""
  ]);

  return jsonOutput({ result: "success", familyId: familyId });
}
