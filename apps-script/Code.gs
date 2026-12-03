// In das Google Sheet einfuegen unter: Erweiterungen -> Apps Script
// Danach als Web App (neu) deployen (siehe README.md im Projekt-Root).

const SHEET_RECIPES = "Rezepte";
const SHEET_WEEKPLAN = "Wochenplan";

function doGet(e) {
  const params = (e && e.parameter) || {};
  if (params.action === "suggestions") {
    return jsonOutput(getSuggestions(params));
  }
  const recipes = readRecipes();
  const weekplans = readWeekplans();
  return jsonOutput({ recipes, weekplans });
}

function doPost(e) {
  const data = JSON.parse(e.postData.contents);

  if (data.type === "weekplan") {
    upsertWeekplanRow(data);
  } else {
    if (data.deleted) {
      deleteRecipeRow(data.id);
    } else {
      upsertRecipeRow(data);
    }
  }

  return jsonOutput({ status: "ok" });
}

function jsonOutput(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// --- Rezepte ---

const RECIPE_HEADERS = [
  "ID", "Titel", "Quelle-URL", "Bild-URL", "Labels", "Notiz", "Zuletzt aktualisiert",
  "Eigenes Rezept", "Zutaten", "Zubereitung",
];

function upsertRecipeRow(data) {
  const sheet = getOrCreateSheet(SHEET_RECIPES, RECIPE_HEADERS);
  upsertRow(sheet, data.id, [
    data.id,
    data.title || "",
    data.sourceUrl || "",
    data.thumbUrl || "",
    (data.labels || []).join(", "),
    data.note || "",
    new Date(),
    !!data.isOwn,
    data.ingredients || "",
    data.instructions || "",
  ]);
}

function deleteRecipeRow(id) {
  const sheet = getOrCreateSheet(SHEET_RECIPES, RECIPE_HEADERS);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return;
  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) {
    if (ids[i][0] === id) {
      sheet.deleteRow(i + 2);
      return;
    }
  }
}

function readRecipes() {
  const sheet = getOrCreateSheet(SHEET_RECIPES, RECIPE_HEADERS);
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return [];
  const rows = sheet.getRange(2, 1, lastRow - 1, 10).getValues();
  return rows
    .filter((r) => r[0])
    .map((r) => ({
      id: String(r[0]),
      title: r[1] || "",
      sourceUrl: r[2] || "",
      thumbUrl: r[3] || "",
      labels: String(r[4] || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      note: r[5] || "",
      isOwn: r[7] === true,
      ingredients: r[8] || "",
      instructions: r[9] || "",
    }));
}

// --- Wochenplan ---

function upsertWeekplanRow(data) {
  const sheet = getOrCreateSheet(SHEET_WEEKPLAN, [
    "ID", "Woche", "Tag", "Rezept-ID", "Zuletzt aktualisiert",
  ]);
  const rowId = `${data.week}_${data.day}`;
  upsertRow(sheet, rowId, [
    rowId,
    data.week || "",
    data.day || "",
    data.recipeId || "",
    new Date(),
  ]);
}

function readWeekplans() {
  const sheet = getOrCreateSheet(SHEET_WEEKPLAN, [
    "ID", "Woche", "Tag", "Rezept-ID", "Zuletzt aktualisiert",
  ]);
  const lastRow = sheet.getLastRow();
  const result = {};
  if (lastRow <= 1) return result;
  const rows = sheet.getRange(2, 1, lastRow - 1, 4).getValues();
  rows.forEach((r) => {
    const week = r[1];
    const day = r[2];
    const recipeId = r[3];
    if (!week || !day || !recipeId) return;
    if (!result[week]) result[week] = {};
    result[week][day] = String(recipeId);
  });
  return result;
}

// --- Gemeinsame Helfer ---

function upsertRow(sheet, id, row) {
  const lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    for (let i = 0; i < ids.length; i++) {
      if (ids[i][0] === id) {
        sheet.getRange(i + 2, 1, 1, row.length).setValues([row]);
        return;
      }
    }
  }
  sheet.appendRow(row);
}

function getOrCreateSheet(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    return sheet;
  }

  // Immer mindestens so viele Spalten lesen wie das neue Schema erwartet - vermeidet
  // falsche Laengen-Vergleiche, wenn irgendeine Datenzeile zufaellig mehr Spalten belegt
  // als die Kopfzeile (z. B. durch eine einzelne bereits aktualisierte Zeile).
  const width = Math.max(sheet.getLastColumn(), headers.length);
  const currentHeaders = width > 0 ? sheet.getRange(1, 1, 1, width).getValues()[0] : [];
  const headersMatch = headers.every((h, i) => currentHeaders[i] === h);
  if (headersMatch) return sheet;

  if (sheet.getLastRow() <= 1) {
    // Nur Kopfzeile oder ganz leer - gefahrlos ueberschreiben.
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    return sheet;
  }

  if (name === SHEET_RECIPES && currentHeaders[4] !== "Labels") {
    // Migration: bestehende Rezepte-Zeilen im alten Schema (ohne Labels-Spalte)
    // auf das neue 7-Spalten-Schema heben, ohne Daten zu verlieren.
    const numDataRows = sheet.getLastRow() - 1;
    const oldData = sheet.getRange(2, 1, numDataRows, 6).getValues();
    const newData = oldData.map((r) => [r[0], r[1], r[2], r[3], "", r[4], r[5]]);
    sheet.getRange(2, 1, numDataRows, 7).setValues(newData);
  }
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  return sheet;
}

// --- Vorschlaege (Google Gemini) ---
//
// Einmalige Einrichtung (siehe README, Abschnitt "Vorschläge mit Gemini"):
//   Projekteinstellungen (Zahnrad links) -> Skripteigenschaften ->
//   Eigenschaft GEMINI_API_KEY mit dem Schluessel aus https://aistudio.google.com/apikey
// Optional: Eigenschaft GEMINI_MODEL, um ein bestimmtes Modell zu erzwingen.
// Der Schluessel bleibt so ausschliesslich im Google-Konto und landet nie in der App.

const GEMINI_DEFAULT_MODELS = ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-2.5-flash"];

function getSuggestions(params) {
  const props = PropertiesService.getScriptProperties();
  const apiKey = props.getProperty("GEMINI_API_KEY");
  if (!apiKey) {
    return { error: "no_key", message: "In Apps Script ist noch kein GEMINI_API_KEY hinterlegt." };
  }

  const count = Math.min(Math.max(parseInt(params.count, 10) || 6, 1), 10);
  const wish = String(params.wish || "").slice(0, 300);
  const exclude = String(params.exclude || "")
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 40);
  const recipes = readRecipes();

  const customModel = props.getProperty("GEMINI_MODEL");
  const models = customModel ? [customModel] : GEMINI_DEFAULT_MODELS;
  const prompt = buildSuggestionPrompt(recipes, count, wish, exclude);

  let lastError = "";
  for (let i = 0; i < models.length; i++) {
    const result = callGemini(apiKey, models[i], prompt);
    if (result.error) {
      lastError = result.error;
      // Nur wenn das Modell nicht (mehr) verfuegbar ist, das naechste probieren.
      if (result.status === 404 || (result.status === 400 && /model/i.test(result.error))) continue;
      break;
    }
    const known = new Set(recipes.map((r) => normalizeTitle(r.title)));
    const suggestions = parseSuggestions(result.text)
      .filter((s) => s.title && !known.has(normalizeTitle(s.title)))
      .slice(0, count);
    if (!suggestions.length) {
      lastError = "Gemini hat keine verwertbaren Vorschläge geliefert – bitte noch einmal versuchen.";
      break;
    }
    enrichSuggestions(suggestions);
    return { suggestions, model: models[i] };
  }
  return { error: "gemini_failed", message: lastError || "Gemini-Anfrage fehlgeschlagen." };
}

function buildSuggestionPrompt(recipes, count, wish, exclude) {
  const lines = recipes.slice(0, 150).map((r) => {
    const parts = ["- " + r.title];
    if (r.labels && r.labels.length) parts.push("[" + r.labels.join(", ") + "]");
    if (r.sourceUrl) parts.push("(" + hostOf(r.sourceUrl) + ")");
    if (r.note) parts.push("Notiz: " + String(r.note).slice(0, 80));
    return parts.join(" ");
  });

  return [
    "Du bist ein Koch-Assistent für eine deutsche Familie, die mit dem Thermomix kocht.",
    "Hier sind die Rezepte, die die Familie bereits gerne kocht:",
    lines.length ? lines.join("\n") : "(noch keine Rezepte – schlage beliebte Familiengerichte vor)",
    "",
    "Aufgabe: Schlage " + count + " NEUE Rezepte vor, die zum Geschmack dieser Familie passen,",
    "aber noch nicht in der Liste stehen. Mische Abwechslung und Vertrautes.",
    "Etwa die Hälfte soll von Cookidoo (cookidoo.de, offizielle Thermomix-Rezepte) stammen,",
    "der Rest von bekannten deutschsprachigen Rezeptseiten (z. B. chefkoch.de, lecker.de, eatsmarter.de, kitchenstories.com).",
    wish ? "Besonderer Wunsch der Familie für diese Vorschläge: " + wish : "",
    exclude.length ? "Diese Rezepte wurden schon vorgeschlagen, bitte NICHT erneut: " + exclude.join("; ") : "",
    "",
    "Nutze die Google-Suche, um für jedes Rezept eine ECHTE, existierende Rezept-URL zu finden.",
    "Erfinde keine URLs. Wenn du keine exakte URL findest, lass das Feld url leer.",
    "",
    "Antworte AUSSCHLIESSLICH mit einem JSON-Array ohne Markdown, in diesem Format:",
    '[{"title":"Rezeptname","source":"cookidoo oder web","url":"https://...",' +
      '"description":"1 Satz, was das Gericht ist","reason":"1 kurzer Satz, warum es passt (mit Bezug auf ein vorhandenes Rezept)",' +
      '"labels":["passende Labels, gern aus den vorhandenen"]}]',
  ]
    .filter((l) => l !== "")
    .join("\n");
}

function callGemini(apiKey, model, prompt) {
  const url =
    "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent";
  const res = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    headers: { "x-goog-api-key": apiKey },
    muteHttpExceptions: true,
    payload: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      tools: [{ google_search: {} }],
      generationConfig: { temperature: 0.9 },
    }),
  });
  const status = res.getResponseCode();
  let body;
  try {
    body = JSON.parse(res.getContentText());
  } catch (err) {
    return { status, error: "Ungültige Antwort von Gemini (HTTP " + status + ")" };
  }
  if (status !== 200) {
    return { status, error: (body.error && body.error.message) || "HTTP " + status };
  }
  const cand = body.candidates && body.candidates[0];
  const text = ((cand && cand.content && cand.content.parts) || []).filter((p) => !p.thought).map((p) => p.text || "").join("");
  return { status, text };
}

function parseSuggestions(text) {
  if (!text) return [];
  const raw = String(text).replace(/```(?:json)?/gi, "");
  const start = raw.indexOf("[");
  const end = raw.lastIndexOf("]");
  if (start === -1 || end <= start) return [];
  let arr;
  try {
    arr = JSON.parse(raw.slice(start, end + 1));
  } catch (err) {
    return [];
  }
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((s) => s && typeof s === "object")
    .map((s) => {
      const url = String(s.url || "").trim();
      return {
        title: String(s.title || "").trim(),
        source: s.source === "cookidoo" || /cookidoo\./i.test(url) ? "cookidoo" : "web",
        url: /^https?:\/\//i.test(url) ? url : "",
        description: String(s.description || "").trim(),
        reason: String(s.reason || "").trim(),
        labels: Array.isArray(s.labels)
          ? s.labels.map((l) => String(l).trim()).filter(Boolean).slice(0, 5)
          : [],
      };
    });
}

// Prueft die von Gemini gelieferten Links (nicht existierende Seiten werden durch eine
// Suche ersetzt) und holt bei erreichbaren Seiten das Vorschaubild (og:image).
function enrichSuggestions(suggestions) {
  const withUrl = suggestions.filter((s) => s.url);
  let responses = [];
  if (withUrl.length) {
    try {
      responses = UrlFetchApp.fetchAll(
        withUrl.map((s) => ({
          url: s.url,
          muteHttpExceptions: true,
          followRedirects: true,
          headers: {
            "User-Agent": "Mozilla/5.0 (compatible; WereHungryApp/1.0)",
            "Accept-Language": "de-DE,de;q=0.9",
          },
        }))
      );
    } catch (err) {
      responses = [];
    }
  }
  withUrl.forEach((s, i) => {
    const res = responses[i];
    if (!res) return;
    const code = res.getResponseCode();
    if (code === 404 || code === 410) {
      s.url = "";
      return;
    }
    if (code >= 200 && code < 300) {
      const img = extractOgImage(res.getContentText().slice(0, 300000));
      if (img) s.thumbUrl = img;
    }
  });
  suggestions.forEach((s) => {
    if (!s.url) {
      s.url =
        s.source === "cookidoo"
          ? "https://cookidoo.de/search/de-DE?query=" + encodeURIComponent(s.title)
          : "https://www.google.com/search?q=" + encodeURIComponent(s.title + " Rezept");
      s.isSearchLink = true;
    }
  });
}

function extractOgImage(html) {
  const m =
    html.match(/<meta[^>]+(?:property|name)=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']og:image["']/i);
  return m ? m[1].replace(/&amp;/g, "&") : "";
}

function hostOf(url) {
  const m = String(url).match(/^https?:\/\/(?:www\.)?([^\/?#]+)/i);
  return m ? m[1] : "";
}

function normalizeTitle(t) {
  return String(t || "").toLowerCase().replace(/[^a-z0-9äöüß]/g, "");
}

// Im Apps-Script-Editor einmal ausfuehren (oben Funktion "testGemini" waehlen -> Ausfuehren):
// fragt die noetige Berechtigung fuer externe Aufrufe ab und prueft den API-Key.
function testGemini() {
  const result = getSuggestions({ count: 2 });
  Logger.log(JSON.stringify(result, null, 2));
}
