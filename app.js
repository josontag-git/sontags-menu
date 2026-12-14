const STORAGE_RECIPES = "recipes";
const STORAGE_WEEKPLANS = "weekPlans";
const STORAGE_PENDING_DAYS = "pendingWeekDays";
const STORAGE_THEME = "themeMode";
// E-Mail des zuletzt bestaetigten (freigeschalteten) Kontos auf diesem Geraet - damit die App
// beim naechsten Start auch offline sofort die Inhalte zeigt.
const STORAGE_ACCESS_OK = "accessConfirmedEmail";
const STORAGE_LABEL_FILTER = "activeLabelFilters";
const STORAGE_SUGGESTIONS = "lastSuggestions";
const STORAGE_SUGGESTIONS_SHOWN = "shownSuggestionTitles";

// Firebase JS SDK vom offiziellen CDN (kein Build-Schritt noetig). Die Projekt-Konfiguration
// steht in firebase-config.js.
const FIREBASE_SDK = "https://www.gstatic.com/firebasejs/13.4.0";

// Altes Google Sheet (Apps Script). Wird nur noch einmalig gelesen, um die Daten nach
// Firestore zu uebernehmen (siehe migrateFromSheetIfNeeded).
const LEGACY_SHEET_URL = "https://script.google.com/macros/s/AKfycbyhZOVVg8KdMcjCF7uwjXXsK7DJH_QvxpaGGoU3RT0MtnHQumsFFIkwJtVXr0H1WTk/exec";

// Bei jedem Release von Hand hochzaehlen/aktualisieren - erscheint im Footer und
// dient dem Update-Button als sichtbarer Beleg, dass der neueste Stand geladen ist.
const APP_VERSION = "2.4.0";
const APP_RELEASED_AT = "2026-12-14T09:30:00+01:00";

const DAYS = [
  { key: "mon", label: "Mo" },
  { key: "tue", label: "Di" },
  { key: "wed", label: "Mi" },
  { key: "thu", label: "Do" },
  { key: "fri", label: "Fr" },
  { key: "sat", label: "Sa" },
  { key: "sun", label: "So" },
];

// --- DOM refs ---

const tabBtns = document.querySelectorAll(".tab-btn");
const views = document.querySelectorAll(".view");
const refreshBtn = document.getElementById("refreshBtn");
const appVersionInfoEl = document.getElementById("appVersionInfo");

const weekTitleEl = document.getElementById("weekTitle");
const weekRangeEl = document.getElementById("weekRange");
const prevWeekBtn = document.getElementById("prevWeekBtn");
const nextWeekBtn = document.getElementById("nextWeekBtn");
const weekDaysEl = document.getElementById("weekDays");
const weekPoolListEl = document.getElementById("weekPoolList");
const saveWeekBtn = document.getElementById("saveWeekBtn");
const syncStatusEl = document.getElementById("syncStatus");

const poolListEl = document.getElementById("poolList");
const poolEmptyHintEl = document.getElementById("poolEmptyHint");
const addRecipeBtn = document.getElementById("addRecipeBtn");
const poolLabelFilterEl = document.getElementById("poolLabelFilter");
const weekLabelFilterEl = document.getElementById("weekLabelFilter");

const recipeModal = document.getElementById("recipeModal");
const recipeModalTitleEl = document.getElementById("recipeModalTitle");
const recipeForm = document.getElementById("recipeForm");
const rTitleInput = document.getElementById("rTitle");
const rIsOwnInput = document.getElementById("rIsOwn");
const sourceUrlFieldEl = document.getElementById("sourceUrlField");
const ownRecipeFieldsEl = document.getElementById("ownRecipeFields");
const rSourceUrlInput = document.getElementById("rSourceUrl");
const rIngredientsInput = document.getElementById("rIngredients");
const rInstructionsInput = document.getElementById("rInstructions");
const rThumbUrlInput = document.getElementById("rThumbUrl");
const rLabelsInput = document.getElementById("rLabels");
const rLabelSuggestionsEl = document.getElementById("rLabelSuggestions");
const rNoteInput = document.getElementById("rNote");
const autoThumbBtn = document.getElementById("autoThumbBtn");
const autoThumbStatusEl = document.getElementById("autoThumbStatus");
const thumbSuggestionsEl = document.getElementById("thumbSuggestions");
const rThumbPreviewWrapEl = document.getElementById("rThumbPreviewWrap");
const rThumbPreviewEl = document.getElementById("rThumbPreview");
const deleteRecipeBtn = document.getElementById("deleteRecipeBtn");
const cancelRecipeBtn = document.getElementById("cancelRecipeBtn");

const recipeDetailModal = document.getElementById("recipeDetailModal");
const detailTitleEl = document.getElementById("detailTitle");
const detailThumbEl = document.getElementById("detailThumb");
const detailLabelsEl = document.getElementById("detailLabels");
const detailIngredientsWrapEl = document.getElementById("detailIngredientsWrap");
const detailIngredientsEl = document.getElementById("detailIngredients");
const detailInstructionsWrapEl = document.getElementById("detailInstructionsWrap");
const detailInstructionsEl = document.getElementById("detailInstructions");
const detailNoteWrapEl = document.getElementById("detailNoteWrap");
const detailNoteEl = document.getElementById("detailNote");
const editFromDetailBtn = document.getElementById("editFromDetailBtn");
const closeDetailBtn = document.getElementById("closeDetailBtn");

const settingsBtn = document.getElementById("settingsBtn");
const settingsModal = document.getElementById("settingsModal");
const cloudStatusEl = document.getElementById("cloudStatus");
const signOutBtn = document.getElementById("signOutBtn");
const authBannerEl = document.getElementById("authBanner");
const authTextEl = document.getElementById("authText");
const signInBtn = document.getElementById("signInBtn");
const adminBtn = document.getElementById("adminBtn");
const gateSignOutBtn = document.getElementById("gateSignOutBtn");
const adminPendingEl = document.getElementById("adminPending");
const adminPendingListEl = document.getElementById("adminPendingList");
const adminModal = document.getElementById("adminModal");
const adminListEl = document.getElementById("adminList");
const adminAddForm = document.getElementById("adminAddForm");
const adminEmailInput = document.getElementById("adminEmail");
const adminStatusEl = document.getElementById("adminStatus");
const adminInviteEl = document.getElementById("adminInvite");
const adminInviteEmailEl = document.getElementById("adminInviteEmail");
const adminInviteTextEl = document.getElementById("adminInviteText");
const adminInviteMailEl = document.getElementById("adminInviteMail");
const adminInviteCopyBtn = document.getElementById("adminInviteCopy");
const adminInviteShareBtn = document.getElementById("adminInviteShare");
const closeAdminBtn = document.getElementById("closeAdminBtn");
const themeSelect = document.getElementById("themeSelect");
const settingsVersionEl = document.getElementById("settingsVersion");
const closeSettingsBtn = document.getElementById("closeSettingsBtn");

let editingRecipeId = null;
let detailRecipeId = null;
let currentMonday = getMonday(new Date());

// --- Storage helpers ---

function getRecipes() {
  return JSON.parse(localStorage.getItem(STORAGE_RECIPES) || "[]");
}
function saveRecipes(list) {
  localStorage.setItem(STORAGE_RECIPES, JSON.stringify(list));
}
function getWeekPlans() {
  return JSON.parse(localStorage.getItem(STORAGE_WEEKPLANS) || "{}");
}
function saveWeekPlans(plans) {
  localStorage.setItem(STORAGE_WEEKPLANS, JSON.stringify(plans));
}
function getPendingDays() {
  return JSON.parse(localStorage.getItem(STORAGE_PENDING_DAYS) || "[]");
}
function savePendingDays(arr) {
  localStorage.setItem(STORAGE_PENDING_DAYS, JSON.stringify(arr));
}
function markDayPending(weekKey, dayKey) {
  const key = `${weekKey}_${dayKey}`;
  const arr = getPendingDays();
  if (!arr.includes(key)) {
    arr.push(key);
    savePendingDays(arr);
  }
}
function unmarkDayPending(weekKey, dayKey) {
  const key = `${weekKey}_${dayKey}`;
  savePendingDays(getPendingDays().filter((k) => k !== key));
}
function getActiveLabelFilters() {
  return JSON.parse(localStorage.getItem(STORAGE_LABEL_FILTER) || "[]");
}
function saveActiveLabelFilters(arr) {
  localStorage.setItem(STORAGE_LABEL_FILTER, JSON.stringify(arr));
}
function toggleLabelFilter(label) {
  const key = label.toLowerCase();
  const active = getActiveLabelFilters();
  const idx = active.indexOf(key);
  if (idx === -1) active.push(key);
  else active.splice(idx, 1);
  saveActiveLabelFilters(active);
  renderPool();
  renderWeek();
}
function parseLabelsInput(value) {
  const seen = new Set();
  const result = [];
  value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .forEach((label) => {
      const key = label.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        result.push(label);
      }
    });
  return result;
}
function getAllLabels(recipes) {
  const map = new Map();
  recipes.forEach((r) => (r.labels || []).forEach((l) => map.set(l.toLowerCase(), l)));
  return [...map.values()].sort((a, b) => a.localeCompare(b, "de"));
}
function filterByLabels(recipes) {
  const active = getActiveLabelFilters();
  if (active.length === 0) return recipes;
  return recipes.filter((r) => (r.labels || []).some((l) => active.includes(l.toLowerCase())));
}
function renderLabelFilterBar(container, recipes) {
  const labels = getAllLabels(recipes);
  const active = getActiveLabelFilters();
  container.innerHTML = "";
  if (labels.length === 0) {
    container.classList.add("hidden");
    return;
  }
  container.classList.remove("hidden");
  labels.forEach((label) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "label-chip";
    chip.classList.toggle("active", active.includes(label.toLowerCase()));
    chip.textContent = label;
    chip.addEventListener("click", () => toggleLabelFilter(label));
    container.appendChild(chip);
  });
}

function toggleLabelInInput(label) {
  const current = parseLabelsInput(rLabelsInput.value);
  const idx = current.findIndex((l) => l.toLowerCase() === label.toLowerCase());
  if (idx === -1) current.push(label);
  else current.splice(idx, 1);
  rLabelsInput.value = current.join(", ");
  renderLabelSuggestions();
}

function renderLabelSuggestions() {
  const labels = getAllLabels(getRecipes());
  const current = parseLabelsInput(rLabelsInput.value).map((l) => l.toLowerCase());
  rLabelSuggestionsEl.innerHTML = "";
  if (labels.length === 0) {
    rLabelSuggestionsEl.classList.add("hidden");
    return;
  }
  rLabelSuggestionsEl.classList.remove("hidden");
  labels.forEach((label) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "label-chip";
    chip.classList.toggle("active", current.includes(label.toLowerCase()));
    chip.textContent = label;
    chip.addEventListener("click", () => toggleLabelInInput(label));
    rLabelSuggestionsEl.appendChild(chip);
  });
}
rLabelsInput.addEventListener("input", renderLabelSuggestions);

// --- Date helpers ---

function pad(n) {
  return String(n).padStart(2, "0");
}

function formatReleaseTimestamp(iso) {
  const d = new Date(iso);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())} Uhr`;
}

function renderVersionInfo() {
  appVersionInfoEl.textContent = `Version ${APP_VERSION} · ${formatReleaseTimestamp(APP_RELEASED_AT)}`;
}

function getMonday(date) {
  const d = new Date(date);
  const day = (d.getDay() + 6) % 7; // 0 = Monday
  d.setDate(d.getDate() - day);
  d.setHours(0, 0, 0, 0);
  return d;
}

function isoWeekKey(monday) {
  const target = new Date(monday);
  target.setDate(target.getDate() + 3); // Thursday of this week
  const firstThursday = new Date(target.getFullYear(), 0, 4);
  const day = (firstThursday.getDay() + 6) % 7;
  firstThursday.setDate(firstThursday.getDate() - day + 3);
  const weekNum = 1 + Math.round((target - firstThursday) / (7 * 86400000));
  return `${target.getFullYear()}-W${pad(weekNum)}`;
}

function formatRange(monday) {
  const end = new Date(monday);
  end.setDate(end.getDate() + 6);
  return `${pad(monday.getDate())}.${pad(monday.getMonth() + 1)}. – ${pad(end.getDate())}.${pad(end.getMonth() + 1)}.`;
}

function hostnameFromUrl(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

// --- Theme ---

function applyTheme() {
  const mode = localStorage.getItem(STORAGE_THEME) || "system";
  const effective =
    mode === "system"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : mode;
  document.documentElement.setAttribute("data-theme", effective);
}

window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
  if ((localStorage.getItem(STORAGE_THEME) || "system") === "system") applyTheme();
});

// --- Tabs ---

tabBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    tabBtns.forEach((b) => {
      const active = b === btn;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });
    views.forEach((v) => v.classList.toggle("active", v.id === `${btn.dataset.view}View`));
  });
});

// --- Recipe card rendering ---

function createThumbPlaceholder() {
  const div = document.createElement("div");
  div.className = "recipe-thumb-placeholder";
  div.textContent = "🍽️";
  return div;
}

function createSourceEl(recipe, asLink) {
  if (recipe.isOwn) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "recipe-source recipe-source-btn";
    btn.textContent = "📖 Eigenes Rezept";
    btn.addEventListener("pointerdown", (e) => e.stopPropagation());
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      openRecipeDetail(recipe);
    });
    return btn;
  }
  if (asLink) {
    const a = document.createElement("a");
    a.className = "recipe-source";
    a.href = recipe.sourceUrl;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = hostnameFromUrl(recipe.sourceUrl);
    a.addEventListener("pointerdown", (e) => e.stopPropagation());
    return a;
  }
  const div = document.createElement("div");
  div.className = "recipe-source";
  div.textContent = hostnameFromUrl(recipe.sourceUrl);
  return div;
}

function createRecipeCard(recipe, { draggable = false, showActions = false } = {}) {
  const card = document.createElement("div");
  card.className = "recipe-card";
  card.dataset.recipeId = recipe.id;

  if (recipe.thumbUrl) {
    const img = document.createElement("img");
    img.className = "recipe-thumb";
    img.src = recipe.thumbUrl;
    img.alt = "";
    img.loading = "lazy";
    img.addEventListener("error", () => img.replaceWith(createThumbPlaceholder()));
    card.appendChild(img);
  } else {
    card.appendChild(createThumbPlaceholder());
  }

  const body = document.createElement("div");
  body.className = "recipe-body";
  const title = document.createElement("div");
  title.className = "recipe-title";
  title.textContent = recipe.title;
  const source = createSourceEl(recipe, true);
  body.append(title, source);
  if (recipe.labels && recipe.labels.length) {
    const labelsEl = document.createElement("div");
    labelsEl.className = "recipe-labels";
    recipe.labels.forEach((l) => {
      const badge = document.createElement("span");
      badge.className = "recipe-label-badge";
      badge.textContent = l;
      labelsEl.appendChild(badge);
    });
    body.appendChild(labelsEl);
  }
  card.appendChild(body);

  if (showActions) {
    const actions = document.createElement("div");
    actions.className = "recipe-card-actions";
    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.textContent = "✎";
    editBtn.setAttribute("aria-label", "Bearbeiten");
    editBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
    editBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openRecipeModal(recipe);
    });
    actions.appendChild(editBtn);
    card.appendChild(actions);
  }

  if (draggable) {
    card.classList.add("draggable-card");
    const handle = document.createElement("div");
    handle.className = "drag-handle drag-handle-corner";
    handle.textContent = "⠿";
    handle.setAttribute("aria-label", "Ziehpunkt");
    card.appendChild(handle);
    attachDragHandlers(handle, card, recipe, null);
  }

  return card;
}

function createAssignedCard(recipe, dayKey) {
  const wrap = document.createElement("div");
  wrap.className = "assigned-card draggable-card";
  wrap.dataset.recipeId = recipe.id;

  if (recipe.thumbUrl) {
    const img = document.createElement("img");
    img.src = recipe.thumbUrl;
    img.alt = "";
    img.style.cssText = "width:44px;height:44px;object-fit:cover;border-radius:8px;flex-shrink:0;";
    img.addEventListener("error", () => img.remove());
    wrap.appendChild(img);
  }

  const info = document.createElement("div");
  info.style.cssText = "min-width:0;flex:1;";
  const title = document.createElement("div");
  title.className = "recipe-title";
  title.textContent = recipe.title;
  const source = createSourceEl(recipe, false);
  info.append(title, source);
  wrap.appendChild(info);

  const clearBtn = document.createElement("button");
  clearBtn.type = "button";
  clearBtn.className = "clear-day-btn";
  clearBtn.textContent = "✕";
  clearBtn.setAttribute("aria-label", "Entfernen");
  clearBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
  clearBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    clearDay(dayKey);
  });
  wrap.appendChild(clearBtn);

  const handle = document.createElement("div");
  handle.className = "drag-handle";
  handle.textContent = "⠿";
  handle.setAttribute("aria-label", "Ziehpunkt");
  wrap.insertBefore(handle, wrap.firstChild);

  attachDragHandlers(handle, wrap, recipe, dayKey);
  return wrap;
}

function renderPool() {
  const recipes = getRecipes();
  renderLabelFilterBar(poolLabelFilterEl, recipes);
  const filtered = filterByLabels(recipes);
  poolListEl.innerHTML = "";
  filtered.forEach((r) => poolListEl.appendChild(createRecipeCard(r, { showActions: true })));
  poolEmptyHintEl.classList.toggle("hidden", filtered.length > 0);
  poolEmptyHintEl.textContent =
    recipes.length === 0
      ? "Noch keine Rezepte im Pool. Lege dein erstes Rezept an!"
      : "Keine Rezepte mit den gewählten Labels.";
}

function renderWeekPool() {
  const recipes = getRecipes();
  renderLabelFilterBar(weekLabelFilterEl, recipes);
  const filtered = filterByLabels(recipes);
  weekPoolListEl.innerHTML = "";
  filtered.forEach((r) => weekPoolListEl.appendChild(createRecipeCard(r, { draggable: true })));
}

function renderWeek() {
  const weekKey = isoWeekKey(currentMonday);
  weekTitleEl.textContent = `KW ${weekKey.split("-W")[1]}`;
  weekRangeEl.textContent = formatRange(currentMonday);

  const plan = getWeekPlans()[weekKey] || {};
  const recipes = getRecipes();

  weekDaysEl.innerHTML = "";
  DAYS.forEach((d, i) => {
    const dateForDay = new Date(currentMonday);
    dateForDay.setDate(dateForDay.getDate() + i);

    const li = document.createElement("li");
    li.className = "day-slot";
    li.dataset.day = d.key;

    const nameEl = document.createElement("div");
    nameEl.className = "day-name";
    nameEl.textContent = `${d.label} ${pad(dateForDay.getDate())}.${pad(dateForDay.getMonth() + 1)}.`;

    const contentEl = document.createElement("div");
    contentEl.className = "day-content";

    const recipeId = plan[d.key];
    const recipe = recipeId && recipes.find((r) => r.id === recipeId);
    if (recipe) {
      contentEl.appendChild(createAssignedCard(recipe, d.key));
    } else {
      const hint = document.createElement("span");
      hint.className = "day-empty-hint";
      hint.textContent = "Rezept hierher ziehen";
      contentEl.appendChild(hint);
    }

    li.append(nameEl, contentEl);
    weekDaysEl.appendChild(li);
  });

  renderWeekPool();
  updateSyncStatus();
}

// --- Drag & drop (pointer events, works for mouse + touch) ---

function createGhost(recipe) {
  const div = document.createElement("div");
  div.className = "drag-ghost";
  if (recipe.thumbUrl) {
    const img = document.createElement("img");
    img.src = recipe.thumbUrl;
    img.style.cssText = "width:100%;display:block;border-radius:12px 12px 0 0;aspect-ratio:4/3;object-fit:cover;";
    img.addEventListener("error", () => img.remove());
    div.appendChild(img);
  }
  const titleDiv = document.createElement("div");
  titleDiv.style.cssText = "background:var(--card);padding:6px 8px;border-radius:0 0 12px 12px;font-size:0.78rem;font-weight:600;";
  titleDiv.textContent = recipe.title;
  div.appendChild(titleDiv);
  return div;
}

function highlightDropTarget(x, y) {
  const el = document.elementFromPoint(x, y);
  const day = el && el.closest(".day-slot");
  document.querySelectorAll(".day-slot.drag-over").forEach((d) => {
    if (d !== day) d.classList.remove("drag-over");
  });
  if (day) day.classList.add("drag-over");
}

function clearDropHighlight() {
  document.querySelectorAll(".day-slot.drag-over").forEach((d) => d.classList.remove("drag-over"));
}

function attachDragHandlers(handleEl, cardEl, recipe, sourceDay) {
  handleEl.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    beginDrag(e, cardEl, recipe, sourceDay);
  });
}

function beginDrag(startEvent, sourceEl, recipe, sourceDay) {
  const pointerId = startEvent.pointerId;
  const startX = startEvent.clientX;
  const startY = startEvent.clientY;
  let dragging = false;
  let ghost = null;

  function onMove(ev) {
    if (ev.pointerId !== pointerId) return;
    const dx = ev.clientX - startX;
    const dy = ev.clientY - startY;
    if (!dragging) {
      if (Math.hypot(dx, dy) < 10) return;
      dragging = true;
      ghost = createGhost(recipe);
      document.body.appendChild(ghost);
      sourceEl.style.opacity = "0.35";
    }
    ev.preventDefault();
    ghost.style.left = `${ev.clientX}px`;
    ghost.style.top = `${ev.clientY}px`;
    highlightDropTarget(ev.clientX, ev.clientY);
  }

  function finish(ev, drop) {
    if (ev.pointerId !== pointerId) return;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onCancel);
    sourceEl.style.opacity = "";
    clearDropHighlight();
    if (ghost) ghost.remove();
    if (drop && dragging) {
      const dayEl = document.elementFromPoint(ev.clientX, ev.clientY);
      const day = dayEl && dayEl.closest(".day-slot");
      if (day) assignRecipeToDay(day.dataset.day, recipe.id, sourceDay);
    }
  }

  function onUp(ev) {
    finish(ev, true);
  }
  function onCancel(ev) {
    finish(ev, false);
  }

  window.addEventListener("pointermove", onMove, { passive: false });
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onCancel);
}

// --- Week plan mutations ---

function assignRecipeToDay(dayKey, recipeId, sourceDay) {
  const weekKey = isoWeekKey(currentMonday);
  const plans = getWeekPlans();
  if (!plans[weekKey]) plans[weekKey] = {};

  if (sourceDay && sourceDay !== dayKey) {
    plans[weekKey][sourceDay] = null;
    markDayPending(weekKey, sourceDay);
  }
  plans[weekKey][dayKey] = recipeId;
  markDayPending(weekKey, dayKey);
  saveWeekPlans(plans);
  renderWeek();
  syncDay(weekKey, dayKey);
  if (sourceDay && sourceDay !== dayKey) syncDay(weekKey, sourceDay);
}

function clearDay(dayKey) {
  const weekKey = isoWeekKey(currentMonday);
  const plans = getWeekPlans();
  if (!plans[weekKey]) plans[weekKey] = {};
  plans[weekKey][dayKey] = null;
  markDayPending(weekKey, dayKey);
  saveWeekPlans(plans);
  renderWeek();
  syncDay(weekKey, dayKey);
}

prevWeekBtn.addEventListener("click", () => {
  currentMonday.setDate(currentMonday.getDate() - 7);
  renderWeek();
});
nextWeekBtn.addEventListener("click", () => {
  currentMonday.setDate(currentMonday.getDate() + 7);
  renderWeek();
});

// --- Firebase (Firestore) sync ---
//
// Datenmodell in Firestore:
//   recipes/{id}      -> { title, isOwn, sourceUrl, ingredients, instructions, thumbUrl, labels[], note, updatedAt }
//   weekplans/{week}  -> { mon: recipeId|null, tue: ..., ..., updatedAt }   (week z. B. "2026-W49")
//   meta/migration    -> Marker, dass die Daten aus dem alten Google Sheet einmalig uebernommen wurden
// Anmeldung per Google; Zugriff nur fuer E-Mails aus config/access (siehe firestore.rules).

let fb = null; // { app, db, fs } sobald Firebase bereit ist
let fbStarting = null;
let recipesFromServer = false;
let weekplansFromServer = false;

function isCloudConfigured() {
  const cfg = window.FIREBASE_CONFIG;
  return !!(cfg && cfg.apiKey && cfg.projectId);
}

function startFirebase() {
  if (!isCloudConfigured()) return Promise.resolve(null);
  if (!fbStarting) {
    fbStarting = (async () => {
      const [appMod, fsMod, authMod] = await Promise.all([
        import(`${FIREBASE_SDK}/firebase-app.js`),
        import(`${FIREBASE_SDK}/firebase-firestore.js`),
        import(`${FIREBASE_SDK}/firebase-auth.js`),
      ]);
      const app = appMod.initializeApp(window.FIREBASE_CONFIG);
      if (window.FIREBASE_APPCHECK_SITE_KEY && !window.FIREBASE_EMULATOR) {
        // App Check (reCAPTCHA Enterprise) - Firebase AI Logic nimmt Gemini-Anfragen nur damit an.
        try {
          const acMod = await import(`${FIREBASE_SDK}/firebase-app-check.js`);
          acMod.initializeAppCheck(app, {
            provider: new acMod.ReCaptchaEnterpriseProvider(window.FIREBASE_APPCHECK_SITE_KEY),
            isTokenAutoRefreshEnabled: true,
          });
        } catch (err) {
          console.error("App Check konnte nicht gestartet werden", err);
        }
      }
      let db;
      try {
        // Offline-Cache im Browser: Aenderungen ohne Netz werden gemerkt und spaeter hochgeladen.
        db = fsMod.initializeFirestore(app, {
          localCache: fsMod.persistentLocalCache({ tabManager: fsMod.persistentMultipleTabManager() }),
        });
      } catch (err) {
        db = fsMod.getFirestore(app);
      }
      const auth = authMod.getAuth(app);
      if (window.FIREBASE_EMULATOR) {
        // Nur fuer lokale Tests mit dem Firebase-Emulator.
        fsMod.connectFirestoreEmulator(db, "127.0.0.1", 8080);
        authMod.connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
      }
      await auth.authStateReady();
      fb = { app, db, fs: fsMod, auth, authMod };
      return fb;
    })().catch((err) => {
      console.error("Firebase-Start fehlgeschlagen", err);
      fbStarting = null; // beim naechsten Versuch erneut probieren
      return null;
    });
  }
  return fbStarting;
}

// Firebase nur fuer Schreib-/Lesezugriffe verwenden, wenn jemand angemeldet ist.
async function getSignedInCloud() {
  const cloud = await startFirebase();
  return cloud && cloud.auth.currentUser && !accessDenied ? cloud : null;
}

function cleanForFirestore(recipe) {
  // Alles als Text speichern - aus dem Sheet koennen z. B. Zahlen oder Datumswerte kommen.
  const str = (v, max) => (v === undefined || v === null ? "" : String(v)).slice(0, max);
  return {
    title: str(recipe.title, 300),
    isOwn: recipe.isOwn === true || recipe.isOwn === "TRUE" || recipe.isOwn === "true",
    sourceUrl: str(recipe.sourceUrl, 2000),
    ingredients: str(recipe.ingredients, 20000),
    instructions: str(recipe.instructions, 40000),
    thumbUrl: str(recipe.thumbUrl, 4000),
    labels: Array.isArray(recipe.labels) ? recipe.labels.slice(0, 30).map((l) => String(l)) : [],
    note: str(recipe.note, 5000),
  };
}

function recipeFromDoc(d) {
  const data = d.data();
  return {
    id: d.id,
    title: data.title || "",
    isOwn: !!data.isOwn,
    sourceUrl: data.sourceUrl || "",
    ingredients: data.ingredients || "",
    instructions: data.instructions || "",
    thumbUrl: data.thumbUrl || "",
    labels: Array.isArray(data.labels) ? data.labels : [],
    note: data.note || "",
    // Offline angelegte/geaenderte Rezepte gelten erst nach Bestaetigung durch den Server als synchron.
    synced: !d.metadata.hasPendingWrites,
  };
}

function updateSyncStatus() {
  if (!isCloudConfigured()) {
    syncStatusEl.textContent = "Nur auf diesem Gerät gespeichert (Firebase nicht eingerichtet)";
    return;
  }
  const pendingRecipes = getRecipes().filter((r) => !r.synced).length;
  const pendingDays = getPendingDays().length;
  const total = pendingRecipes + pendingDays;
  if (!fb) {
    syncStatusEl.textContent = total === 0 ? "Verbinde…" : `${total} Änderung(en) offen`;
    return;
  }
  if (!currentUser() || accessDenied) {
    syncStatusEl.textContent = !currentUser() ? "Nicht angemeldet – nur auf diesem Gerät" : "Kein Zugriff – nur auf diesem Gerät";
    return;
  }
  syncStatusEl.textContent = total === 0 ? "Alles synchronisiert ✓" : `${total} Änderung(en) offen`;
}

function flashSyncStatus(text) {
  syncStatusEl.textContent = text;
  setTimeout(updateSyncStatus, 2500);
}

async function syncRecipe(recipe) {
  const cloud = await getSignedInCloud();
  if (!cloud) {
    updateSyncStatus();
    return;
  }
  const { fs, db } = cloud;
  try {
    // Promise erfuellt sich erst, wenn der Server die Aenderung bestaetigt hat (offline: spaeter).
    await fs.setDoc(fs.doc(db, "recipes", recipe.id), {
      ...cleanForFirestore(recipe),
      updatedAt: fs.serverTimestamp(),
    });
    const recipes = getRecipes();
    const target = recipes.find((r) => r.id === recipe.id);
    if (target) {
      target.synced = true;
      saveRecipes(recipes);
      renderPool();
      renderWeekPool();
    }
  } catch (err) {
    console.error("Rezept speichern fehlgeschlagen", err);
    // bleibt als "offen" markiert, wird beim naechsten Sync erneut versucht
  }
  updateSyncStatus();
}

async function syncRecipeDelete(id) {
  const cloud = await getSignedInCloud();
  if (!cloud) return;
  try {
    await cloud.fs.deleteDoc(cloud.fs.doc(cloud.db, "recipes", id));
  } catch (err) {
    console.error("Rezept loeschen fehlgeschlagen", err);
  }
}

async function syncDay(weekKey, dayKey) {
  const cloud = await getSignedInCloud();
  if (!cloud) {
    updateSyncStatus();
    return;
  }
  const { fs, db } = cloud;
  const plans = getWeekPlans();
  const recipeId = (plans[weekKey] && plans[weekKey][dayKey]) || null;
  try {
    await fs.setDoc(
      fs.doc(db, "weekplans", weekKey),
      { [dayKey]: recipeId, updatedAt: fs.serverTimestamp() },
      { merge: true }
    );
    // Nur als erledigt markieren, wenn der Tag inzwischen nicht erneut geaendert wurde.
    const now = getWeekPlans();
    if (((now[weekKey] && now[weekKey][dayKey]) || null) === recipeId) unmarkDayPending(weekKey, dayKey);
  } catch (err) {
    console.error("Wochenplan speichern fehlgeschlagen", err);
  }
  updateSyncStatus();
}

async function syncAllPending() {
  if (!isCloudConfigured()) {
    alert("Firebase ist noch nicht eingerichtet – Änderungen bleiben vorerst nur auf diesem Gerät.");
    return false;
  }
  if (!currentUser()) {
    alert("Bitte zuerst oben mit Google anmelden – dann wird alles mit der Familie geteilt.");
    return false;
  }
  const jobs = getRecipes()
    .filter((r) => !r.synced)
    .map((r) => syncRecipe(r));
  getPendingDays().forEach((key) => {
    const idx = key.lastIndexOf("_");
    jobs.push(syncDay(key.slice(0, idx), key.slice(idx + 1)));
  });
  await Promise.all(jobs);
  return true;
}

saveWeekBtn.addEventListener("click", async () => {
  syncStatusEl.textContent = "Speichere…";
  if (await syncAllPending()) flashSyncStatus("Woche gespeichert ✓");
});

function mergeRemoteRecipes(remoteRecipes) {
  const localRecipes = getRecipes();
  const merged = remoteRecipes.slice();
  localRecipes.forEach((local) => {
    if (!local.synced && !merged.find((m) => m.id === local.id)) merged.push(local);
  });
  saveRecipes(merged);
  renderPool();
  renderWeek();
  renderSuggestions();
}

function mergeRemoteWeekplans(remotePlans) {
  const pendingDays = getPendingDays();
  const localPlans = getWeekPlans();
  const mergedPlans = JSON.parse(JSON.stringify(remotePlans));
  pendingDays.forEach((key) => {
    const idx = key.lastIndexOf("_");
    const weekKey = key.slice(0, idx);
    const dayKey = key.slice(idx + 1);
    if (!mergedPlans[weekKey]) mergedPlans[weekKey] = {};
    mergedPlans[weekKey][dayKey] = (localPlans[weekKey] || {})[dayKey] || null;
  });
  saveWeekPlans(mergedPlans);
  renderWeek();
}

function weekplansFromSnapshot(snap) {
  const result = {};
  snap.docs.forEach((d) => {
    const data = d.data();
    const week = {};
    DAYS.forEach(({ key }) => {
      if (data[key]) week[key] = String(data[key]);
    });
    if (Object.keys(week).length) result[d.id] = week;
  });
  return result;
}

// Einmalige Uebernahme der Daten aus dem alten Google Sheet. Laeuft auf dem ersten Geraet,
// das die neue Version oeffnet; danach verhindert meta/migration eine Wiederholung.
async function migrateFromSheetIfNeeded(cloud) {
  const { fs, db } = cloud;
  const markerRef = fs.doc(db, "meta", "migration");
  const marker = await fs.getDocFromServer(markerRef).catch(() => null);
  if (!marker || marker.exists()) return; // offline oder schon erledigt

  let source = "google-sheet";
  let data = null;
  try {
    const res = await fetch(LEGACY_SHEET_URL, { method: "GET" });
    if (res.ok) data = await res.json();
  } catch (err) {
    data = null;
  }
  if (!data || !Array.isArray(data.recipes)) {
    // Sheet nicht erreichbar: die lokale Kopie auf diesem Geraet ist der letzte Stand des Sheets.
    source = "local-copy";
    data = { recipes: getRecipes(), weekplans: getWeekPlans() };
  }
  const recipes = data.recipes.filter((r) => r && r.id);
  const weekplans = data.weekplans || {};
  if (!recipes.length && !Object.keys(weekplans).length) return; // nichts zu uebernehmen

  flashSyncStatus("Übernehme Daten aus dem Google Sheet…");
  const writes = [];
  recipes.forEach((r) =>
    writes.push([fs.doc(db, "recipes", String(r.id)), { ...cleanForFirestore(r), updatedAt: fs.serverTimestamp() }])
  );
  Object.keys(weekplans).forEach((week) => {
    const days = {};
    DAYS.forEach(({ key }) => {
      if (weekplans[week] && weekplans[week][key]) days[key] = String(weekplans[week][key]);
    });
    if (Object.keys(days).length) {
      writes.push([fs.doc(db, "weekplans", week), { ...days, updatedAt: fs.serverTimestamp() }]);
    }
  });
  for (let i = 0; i < writes.length; i += 400) {
    const batch = fs.writeBatch(db);
    writes.slice(i, i + 400).forEach(([ref, value]) => batch.set(ref, value, { merge: true }));
    await batch.commit();
  }
  await fs.setDoc(markerRef, {
    source,
    recipes: recipes.length,
    weeks: Object.keys(weekplans).length,
    at: fs.serverTimestamp(),
  });
  flashSyncStatus(`${recipes.length} Rezepte aus dem Google Sheet übernommen ✓`);
}

let cloudListening = false;
let accessDenied = false;
let authErrorText = "";
let cloudUnsubs = [];

function isPermissionDenied(err) {
  return !!err && (err.code === "permission-denied" || /permission/i.test(String(err.message)));
}

function currentUser() {
  return fb && fb.auth.currentUser ? fb.auth.currentUser : null;
}

// Zugangssperre: Ohne Google-Anmeldung und Freischaltung zeigt die App nur den Anmeldebildschirm.
// accessState: "loading" | "signedOut" | "checking" | "ok" | "pending" | "rejected" | "denied"
let accessState = "loading";
let myRequest = null; // eigene Freigabe-Anfrage (accessRequests/{uid}), falls vorhanden
let requestUnsub = null;

function confirmedEmail() {
  return localStorage.getItem(STORAGE_ACCESS_OK) || "";
}

function setAccessState(state) {
  accessState = state;
  const user = currentUser();
  if (state === "ok" && user && user.email) localStorage.setItem(STORAGE_ACCESS_OK, user.email.toLowerCase());
  if (state === "signedOut" || state === "pending" || state === "rejected" || state === "denied") {
    localStorage.removeItem(STORAGE_ACCESS_OK);
  }
  renderAuthBanner();
}

function isLocked() {
  if (!isCloudConfigured()) return false;
  if (accessState === "ok") return false;
  // Beim Start (Firebase laedt noch) oder ohne Netz: wer auf diesem Geraet schon freigeschaltet war,
  // sieht seine Inhalte sofort.
  if (accessState === "loading" || accessState === "checking") {
    const user = currentUser();
    const confirmed = confirmedEmail();
    if (confirmed && (!user || (user.email || "").toLowerCase() === confirmed)) return false;
  }
  return true;
}

function renderAuthBanner() {
  const user = currentUser();
  const email = (user && user.email) || "";
  let text = "";
  let button = "";
  const locked = isLocked();
  document.body.classList.toggle("locked", locked);
  if (locked) {
    switch (accessState) {
      case "loading":
        text = "Lade …";
        break;
      case "signedOut":
        text = "Willkommen! Bitte melde dich mit deinem Google-Konto an, um Rezepte und Wochenplan zu sehen.";
        button = "Mit Google anmelden";
        break;
      case "checking":
        text = `Angemeldet als ${email}. Prüfe Freischaltung …`;
        break;
      case "pending":
        text = `Hallo${user && user.displayName ? " " + user.displayName.split(" ")[0] : ""}! Dein Konto ${email} wartet auf Freigabe durch den Admin. Sobald du bestätigt bist, geht es hier automatisch weiter.`;
        button = "Anderes Google-Konto";
        break;
      case "rejected":
        text = `Die Anfrage für ${email} wurde vom Admin abgelehnt.`;
        button = "Anderes Google-Konto";
        break;
      default:
        text = `Das Konto ${email} ist noch nicht freigeschaltet. Bitte den Admin um Freigabe.`;
        button = "Anderes Google-Konto";
    }
  } else if (isCloudConfigured() && fb && !user) {
    text = "Bitte mit Google anmelden.";
    button = "Mit Google anmelden";
  }
  if (authErrorText) text = authErrorText;
  authBannerEl.classList.toggle("hidden", !text);
  authBannerEl.classList.toggle("gate", locked);
  authTextEl.textContent = text;
  signInBtn.textContent = button || "Mit Google anmelden";
  signInBtn.classList.toggle("hidden", !button && !authErrorText);
  gateSignOutBtn.classList.toggle("hidden", !(locked && user));
}

function authErrorMessage(err) {
  const code = (err && err.code) || "";
  if (code === "auth/unauthorized-domain") {
    return "Diese Adresse ist in Firebase noch nicht freigegeben: Authentication → Einstellungen → Autorisierte Domains → josontag-git.github.io hinzufügen.";
  }
  if (code === "auth/operation-not-allowed") {
    return "Die Google-Anmeldung ist in Firebase noch nicht aktiviert (Authentication → Anmeldemethode → Google).";
  }
  if (code === "auth/network-request-failed") return "Anmeldung fehlgeschlagen – keine Internetverbindung?";
  return `Anmeldung fehlgeschlagen: ${String((err && err.message) || err).slice(0, 160)}`;
}

async function signInWithGoogle() {
  // Popup direkt im Klick oeffnen (kein await davor), sonst blockt Safari es.
  const cloud = fb;
  if (!cloud) {
    startFirebase();
    alert("Firebase lädt noch – bitte gleich noch einmal tippen.");
    return;
  }
  const { authMod, auth } = cloud;
  const provider = new authMod.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  authErrorText = "";
  try {
    await authMod.signInWithPopup(auth, provider);
  } catch (err) {
    const code = (err && err.code) || "";
    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return;
    if (
      code === "auth/popup-blocked" ||
      code === "auth/operation-not-supported-in-this-environment" ||
      code === "auth/web-storage-unsupported"
    ) {
      // Manche Umgebungen (z. B. Home-Bildschirm-Apps) erlauben kein Popup - dann per Weiterleitung.
      await authMod.signInWithRedirect(auth, provider);
      return;
    }
    console.error("Google-Anmeldung fehlgeschlagen", err);
    authErrorText = authErrorMessage(err);
    renderAuthBanner();
  }
}

async function signOutCloud() {
  if (!fb) return;
  await fb.authMod.signOut(fb.auth);
}

function stopCloudSync() {
  cloudUnsubs.forEach((unsub) => unsub());
  cloudUnsubs = [];
  accessConfig = { emails: [], admins: [] };
  knownUsers = [];
  adminBtn.classList.add("hidden");
  cloudListening = false;
  recipesFromServer = false;
  weekplansFromServer = false;
}

function handleAccessDenied() {
  if (accessDenied) return;
  accessDenied = true;
  stopCloudSync();
  setAccessState("denied");
  updateSyncStatus();
  if (fb && currentUser()) requestAccess(fb);
}

// Nicht freigeschaltete Konten melden sich mit einer Anfrage beim Admin (accessRequests/{uid})
// und warten dann. Wird die Anfrage geloescht (freigegeben), startet der Sync automatisch neu.
async function requestAccess(cloud) {
  const user = currentUser();
  if (!user) return;
  const { fs, db } = cloud;
  const ref = fs.doc(db, "accessRequests", user.uid);
  try {
    const existing = await fs.getDoc(ref);
    if (!existing.exists()) {
      await fs.setDoc(ref, {
        email: myEmail(),
        name: String(user.displayName || "").slice(0, 100),
        status: "pending",
        requestedAt: fs.serverTimestamp(),
      });
    }
  } catch (err) {
    console.error("Freigabe-Anfrage fehlgeschlagen", err);
    return; // bleibt bei "denied"
  }
  if (requestUnsub) requestUnsub();
  let seen = false;
  requestUnsub = fs.onSnapshot(
    ref,
    (snap) => {
      if (snap.metadata.fromCache && !snap.exists()) return;
      if (snap.exists()) {
        seen = true;
        myRequest = snap.data();
        if (accessDenied) setAccessState(myRequest.status === "rejected" ? "rejected" : "pending");
        return;
      }
      if (!seen) return;
      // Anfrage wurde vom Admin erledigt -> Zugriff erneut versuchen.
      stopRequestWatch();
      accessDenied = false;
      setAccessState("checking");
      startCloudSync(cloud);
    },
    (err) => console.error("Anfrage-Listener", err)
  );
}

function stopRequestWatch() {
  if (requestUnsub) requestUnsub();
  requestUnsub = null;
  myRequest = null;
}

async function startCloudSync(cloud) {
  if (cloudListening) return;
  cloudListening = true;
  try {
    await migrateFromSheetIfNeeded(cloud);
  } catch (err) {
    console.error("Uebernahme aus dem Google Sheet fehlgeschlagen", err);
  }
  if (!cloudListening) return; // inzwischen abgemeldet
  const { fs, db } = cloud;
  // Live-Updates: Aenderungen anderer Familienmitglieder erscheinen sofort.
  // Snapshots nur aus dem Offline-Cache werden ignoriert, bis einmal der Server geantwortet hat,
  // damit ein leerer Cache nie die lokale Kopie ueberschreibt.
  const onListenError = (label) => (err) => {
    console.error(label, err);
    if (isPermissionDenied(err)) handleAccessDenied();
  };
  cloudUnsubs.push(
    fs.onSnapshot(
      fs.collection(db, "recipes"),
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.metadata.fromCache && !recipesFromServer) return;
        recipesFromServer = true;
        mergeRemoteRecipes(snap.docs.map(recipeFromDoc));
        updateSyncStatus();
      },
      onListenError("Rezepte-Listener")
    ),
    fs.onSnapshot(
      fs.collection(db, "weekplans"),
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.metadata.fromCache && !weekplansFromServer) return;
        weekplansFromServer = true;
        mergeRemoteWeekplans(weekplansFromSnapshot(snap));
      },
      onListenError("Wochenplan-Listener")
    ),
    fs.onSnapshot(
      fs.doc(db, "config", "access"),
      { includeMetadataChanges: true },
      (snap) => {
        // Ohne Server-Antwort und ohne gespeicherte Kopie wissen wir noch nichts ueber die Freischaltung.
        if (snap.metadata.fromCache && !snap.exists()) return;
        onAccessConfig(snap.exists() ? snap.data() : {});
      },
      onListenError("Freigabeliste-Listener")
    )
  );
  recordMyProfile(cloud);
  syncAllPending();
}

async function connectCloud() {
  if (!isCloudConfigured()) {
    updateSyncStatus();
    return;
  }
  const cloud = await startFirebase();
  if (!cloud) {
    flashSyncStatus("Verbindung fehlgeschlagen (offline?)");
    if (!confirmedEmail()) {
      authErrorText = "Keine Verbindung – zum Anmelden wird Internet benötigt.";
      renderAuthBanner();
    }
    return;
  }
  cloud.authMod.onAuthStateChanged(cloud.auth, (user) => {
    accessDenied = false;
    stopCloudSync();
    stopRequestWatch();
    if (user) {
      setAccessState("checking");
      startCloudSync(cloud);
    } else {
      setAccessState("signedOut");
    }
    updateSyncStatus();
  });
  try {
    // Ergebnis einer Anmeldung per Weiterleitung abholen (falls das Popup nicht ging).
    await cloud.authMod.getRedirectResult(cloud.auth);
  } catch (err) {
    console.error("Google-Anmeldung (Weiterleitung) fehlgeschlagen", err);
    authErrorText = authErrorMessage(err);
    renderAuthBanner();
  }
}

signInBtn.addEventListener("click", () => signInWithGoogle());
gateSignOutBtn.addEventListener("click", () => signOutCloud());
signOutBtn.addEventListener("click", async () => {
  await signOutCloud();
  settingsModal.classList.add("hidden");
});

// --- Admin-Bereich: Benutzerverwaltung ---
//
// Freigabeliste und Admins stehen im Firestore-Dokument config/access:
//   { emails: ["a@gmail.com", ...], admins: ["a@gmail.com"] }   (alles kleingeschrieben)
// Nur Admins duerfen es aendern (siehe firestore.rules). Beim Anmelden legt jedes Geraet
// unter users/{uid} ein kleines Profil an (Name, E-Mail, zuletzt aktiv) fuer die Uebersicht.

const APP_URL = "https://josontag-git.github.io/sontags-menu/";
let accessConfig = { emails: [], admins: [] };
let knownUsers = [];
let usersUnsub = null;
let pendingRequests = [];

function renderPendingBadge() {
  const n = pendingRequests.length;
  settingsBtn.classList.toggle("has-badge", n > 0);
  settingsBtn.setAttribute("aria-label", n ? `Einstellungen (${n} wartet auf Freigabe)` : "Einstellungen");
  adminBtn.textContent = n ? `👥 Benutzer verwalten (${n} neu)` : "👥 Benutzer verwalten";
}

function myEmail() {
  const user = currentUser();
  return user && user.email ? user.email.toLowerCase() : "";
}

function isAdmin() {
  return !!myEmail() && !accessDenied && accessConfig.admins.includes(myEmail());
}

function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function onAccessConfig(data) {
  accessConfig = {
    emails: Array.isArray(data && data.emails) ? data.emails.map(normalizeEmail).filter(Boolean) : [],
    admins: Array.isArray(data && data.admins) ? data.admins.map(normalizeEmail).filter(Boolean) : [],
  };
  if (accessConfig.emails.length && myEmail() && !accessConfig.emails.includes(myEmail())) {
    // Wurde gerade von einem Admin entfernt.
    handleAccessDenied();
    return;
  }
  if (accessState !== "ok") setAccessState("ok");
  maybeOfferTutorial();
  adminBtn.classList.toggle("hidden", !isAdmin());
  if (isAdmin() && !usersUnsub && fb) watchKnownUsers(fb);
  renderAdmin();
}

function watchKnownUsers(cloud) {
  const { fs, db } = cloud;
  const reqUnsub = fs.onSnapshot(
    fs.collection(db, "accessRequests"),
    (snap) => {
      pendingRequests = snap.docs
        .map((d) => ({ uid: d.id, ...d.data() }))
        .filter((r) => r.status !== "rejected" && !accessConfig.emails.includes(normalizeEmail(r.email)));
      renderPendingBadge();
      renderAdmin();
    },
    (err) => console.error("Anfragen-Listener", err)
  );
  cloudUnsubs.push(() => {
    reqUnsub();
    pendingRequests = [];
    renderPendingBadge();
  });
  usersUnsub = fs.onSnapshot(
    fs.collection(db, "users"),
    (snap) => {
      knownUsers = snap.docs.map((d) => d.data());
      renderAdmin();
    },
    (err) => console.error("Benutzer-Listener", err)
  );
  cloudUnsubs.push(() => {
    if (usersUnsub) usersUnsub();
    usersUnsub = null;
  });
}

async function recordMyProfile(cloud) {
  const user = currentUser();
  if (!user) return;
  const { fs, db } = cloud;
  try {
    await fs.setDoc(
      fs.doc(db, "users", user.uid),
      {
        email: myEmail(),
        name: String(user.displayName || "").slice(0, 100),
        lastSeen: fs.serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    console.error("Profil speichern fehlgeschlagen", err);
  }
}

async function saveAccessConfig(next) {
  const cloud = await getSignedInCloud();
  if (!cloud) throw new Error("Nicht verbunden");
  const { fs, db } = cloud;
  await fs.setDoc(fs.doc(db, "config", "access"), {
    emails: next.emails,
    admins: next.admins,
    updatedAt: fs.serverTimestamp(),
    updatedBy: myEmail(),
  });
}

function formatLastSeen(ts) {
  if (!ts || typeof ts.toDate !== "function") return "noch nie angemeldet";
  const d = ts.toDate();
  return `zuletzt aktiv ${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())} Uhr`;
}

function inviteText(email) {
  return (
    `Hallo!\n\nDu kannst jetzt unseren Familien-Essensplaner „We're Hungry!“ mitbenutzen:\n${APP_URL}\n\n` +
    `So geht's:\n1. Link öffnen (auf dem iPhone in Safari).\n` +
    `2. Oben auf „Mit Google anmelden“ tippen und das Google-Konto ${email} wählen.\n` +
    `3. Tipp: Über Teilen → „Zum Home-Bildschirm“ wird daraus eine App.\n\nBis gleich beim Essen planen!`
  );
}

function showInvite(email) {
  adminInviteEl.classList.remove("hidden");
  adminInviteEmailEl.textContent = email;
  adminInviteTextEl.value = inviteText(email);
  adminInviteMailEl.href =
    `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent("Einladung zu We're Hungry!")}` +
    `&body=${encodeURIComponent(inviteText(email))}`;
  adminInviteShareBtn.classList.toggle("hidden", !navigator.share);
}

function setAdminStatus(text, isError) {
  adminStatusEl.textContent = text;
  adminStatusEl.classList.toggle("error", !!isError);
}

function renderPendingRequests() {
  adminPendingListEl.innerHTML = "";
  adminPendingEl.classList.toggle("hidden", pendingRequests.length === 0);
  pendingRequests
    .slice()
    .sort((a, b) => String(a.email).localeCompare(String(b.email)))
    .forEach((req) => {
      const email = normalizeEmail(req.email);
      const li = document.createElement("li");
      li.className = "admin-user pending";
      const info = document.createElement("div");
      info.className = "admin-user-info";
      const name = document.createElement("strong");
      name.textContent = req.name || email;
      const meta = document.createElement("span");
      meta.className = "field-hint";
      meta.textContent = `${req.name ? email + " · " : ""}wartet auf Freigabe`;
      info.append(name, meta);
      const actions = document.createElement("div");
      actions.className = "admin-user-actions";
      const approveBtn = document.createElement("button");
      approveBtn.type = "button";
      approveBtn.className = "btn btn-small primary";
      approveBtn.textContent = "Freigeben";
      approveBtn.addEventListener("click", () => approveRequest(req));
      const rejectBtn = document.createElement("button");
      rejectBtn.type = "button";
      rejectBtn.className = "btn btn-small danger";
      rejectBtn.textContent = "Ablehnen";
      rejectBtn.addEventListener("click", () => rejectRequest(req));
      actions.append(approveBtn, rejectBtn);
      li.append(info, actions);
      adminPendingListEl.appendChild(li);
    });
}

async function deleteRequestsFor(email) {
  const cloud = await getSignedInCloud();
  if (!cloud) return;
  const { fs, db } = cloud;
  const snap = await fs.getDocs(fs.query(fs.collection(db, "accessRequests"), fs.where("email", "==", email)));
  await Promise.all(snap.docs.map((d) => fs.deleteDoc(d.ref)));
}

async function approveRequest(req) {
  const email = normalizeEmail(req.email);
  try {
    if (!accessConfig.emails.includes(email)) {
      await saveAccessConfig({ emails: [...accessConfig.emails, email], admins: accessConfig.admins });
    }
    await deleteRequestsFor(email);
    setAdminStatus(`${email} ist freigegeben ✓`, false);
  } catch (err) {
    console.error(err);
    setAdminStatus("Freigeben fehlgeschlagen – bist du online?", true);
  }
}

async function rejectRequest(req) {
  const email = normalizeEmail(req.email);
  if (!confirm(`Anfrage von ${email} ablehnen?`)) return;
  try {
    const cloud = await getSignedInCloud();
    if (!cloud) throw new Error("Nicht verbunden");
    const { fs, db } = cloud;
    await fs.updateDoc(fs.doc(db, "accessRequests", req.uid), { status: "rejected" });
    setAdminStatus(`Anfrage von ${email} abgelehnt.`, false);
  } catch (err) {
    console.error(err);
    setAdminStatus("Ablehnen fehlgeschlagen – bist du online?", true);
  }
}

function renderAdmin() {
  if (!adminListEl) return;
  renderPendingRequests();
  adminListEl.innerHTML = "";
  const me = myEmail();
  const byEmail = new Map(knownUsers.map((u) => [normalizeEmail(u.email), u]));
  accessConfig.emails
    .slice()
    .sort((a, b) => a.localeCompare(b))
    .forEach((email) => {
      const profile = byEmail.get(email);
      const li = document.createElement("li");
      li.className = "admin-user";

      const info = document.createElement("div");
      info.className = "admin-user-info";
      const name = document.createElement("strong");
      name.textContent = profile && profile.name ? profile.name : email;
      const meta = document.createElement("span");
      meta.className = "field-hint";
      meta.textContent = `${profile && profile.name ? email + " · " : ""}${formatLastSeen(profile && profile.lastSeen)}`;
      info.append(name, meta);

      const actions = document.createElement("div");
      actions.className = "admin-user-actions";

      const adminLabel = document.createElement("label");
      adminLabel.className = "admin-toggle";
      const adminCheck = document.createElement("input");
      adminCheck.type = "checkbox";
      adminCheck.checked = accessConfig.admins.includes(email);
      adminCheck.disabled = email === me; // eigene Admin-Rechte nicht versehentlich entziehen
      adminCheck.addEventListener("change", () => toggleAdmin(email, adminCheck.checked));
      adminLabel.append(adminCheck, document.createTextNode(" Admin"));
      actions.appendChild(adminLabel);

      if (email !== me) {
        const inviteBtn = document.createElement("button");
        inviteBtn.type = "button";
        inviteBtn.className = "btn btn-small";
        inviteBtn.textContent = "Einladen";
        inviteBtn.addEventListener("click", () => showInvite(email));
        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.className = "btn btn-small danger";
        removeBtn.textContent = "Entfernen";
        removeBtn.addEventListener("click", () => removeUser(email));
        actions.append(inviteBtn, removeBtn);
      } else {
        const you = document.createElement("span");
        you.className = "field-hint";
        you.textContent = "(du)";
        actions.appendChild(you);
      }

      li.append(info, actions);
      adminListEl.appendChild(li);
    });
}

async function addUser(rawEmail) {
  const email = normalizeEmail(rawEmail);
  if (!isValidEmail(email)) {
    setAdminStatus("Bitte eine gültige E-Mail-Adresse eingeben.", true);
    return;
  }
  if (accessConfig.emails.includes(email)) {
    setAdminStatus(`${email} ist schon freigeschaltet.`, false);
    showInvite(email);
    return;
  }
  try {
    await saveAccessConfig({ emails: [...accessConfig.emails, email], admins: accessConfig.admins });
    adminEmailInput.value = "";
    deleteRequestsFor(email).catch((err) => console.error(err));
    setAdminStatus(`${email} ist freigeschaltet – jetzt nur noch die Einladung verschicken.`, false);
    showInvite(email);
  } catch (err) {
    console.error(err);
    setAdminStatus("Speichern fehlgeschlagen – bist du online?", true);
  }
}

async function removeUser(email) {
  if (!confirm(`${email} wirklich entfernen? Die Person kann danach keine Rezepte mehr sehen oder ändern.`)) return;
  try {
    await saveAccessConfig({
      emails: accessConfig.emails.filter((e) => e !== email),
      admins: accessConfig.admins.filter((e) => e !== email),
    });
    setAdminStatus(`${email} wurde entfernt.`, false);
  } catch (err) {
    console.error(err);
    setAdminStatus("Entfernen fehlgeschlagen – bist du online?", true);
  }
}

async function toggleAdmin(email, makeAdmin) {
  const admins = makeAdmin
    ? Array.from(new Set([...accessConfig.admins, email]))
    : accessConfig.admins.filter((e) => e !== email);
  try {
    await saveAccessConfig({ emails: accessConfig.emails, admins });
    setAdminStatus(makeAdmin ? `${email} ist jetzt Admin.` : `${email} ist kein Admin mehr.`, false);
  } catch (err) {
    console.error(err);
    setAdminStatus("Speichern fehlgeschlagen – bist du online?", true);
    renderAdmin();
  }
}

adminBtn.addEventListener("click", () => {
  settingsModal.classList.add("hidden");
  adminInviteEl.classList.add("hidden");
  setAdminStatus("", false);
  renderAdmin();
  adminModal.classList.remove("hidden");
});
closeAdminBtn.addEventListener("click", () => adminModal.classList.add("hidden"));
adminAddForm.addEventListener("submit", (e) => {
  e.preventDefault();
  addUser(adminEmailInput.value);
});
adminInviteCopyBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(adminInviteTextEl.value);
    setAdminStatus("Einladungstext kopiert ✓", false);
  } catch (err) {
    adminInviteTextEl.select();
    setAdminStatus("Bitte den markierten Text kopieren.", false);
  }
});
adminInviteShareBtn.addEventListener("click", async () => {
  try {
    await navigator.share({ title: "Einladung zu We're Hungry!", text: adminInviteTextEl.value });
  } catch (err) {
    // abgebrochen - nichts zu tun
  }
});

// Wartet, bis ein gerade gefundener neuer Service Worker aktiv ist, damit der
// anschliessende Reload schon vom neuen Worker bedient wird (max. 5 Sekunden).
function waitForNewWorker(reg) {
  const worker = reg.installing || reg.waiting;
  if (!worker) return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, 5000);
    worker.addEventListener("statechange", () => {
      if (worker.state === "activated" || worker.state === "redundant") {
        clearTimeout(timer);
        resolve();
      }
    });
  });
}

refreshBtn.addEventListener("click", async () => {
  refreshBtn.disabled = true;
  refreshBtn.textContent = "⟳ Lade neue Version…";
  flashSyncStatus("Suche nach Updates…");
  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.update();
        await waitForNewWorker(reg);
      }
    }
  } catch (err) {
    // Update-Check fehlgeschlagen - trotzdem neu laden, die App-Shell wird dank
    // Network-first-Strategie im Service Worker ohnehin frisch vom Netz geholt.
  }
  window.location.reload();
});

// --- Recipe modal ---

function updateThumbPreview() {
  const url = rThumbUrlInput.value.trim();
  if (url) {
    rThumbPreviewEl.src = url;
    rThumbPreviewWrapEl.classList.remove("hidden");
  } else {
    rThumbPreviewWrapEl.classList.add("hidden");
  }
}
rThumbPreviewEl.addEventListener("error", () => rThumbPreviewWrapEl.classList.add("hidden"));
rThumbUrlInput.addEventListener("input", updateThumbPreview);

function updateOwnRecipeUI() {
  const isOwn = rIsOwnInput.checked;
  sourceUrlFieldEl.classList.toggle("hidden", isOwn);
  rSourceUrlInput.required = !isOwn;
  ownRecipeFieldsEl.classList.toggle("hidden", !isOwn);
}
rIsOwnInput.addEventListener("change", updateOwnRecipeUI);

function openRecipeModal(recipe) {
  editingRecipeId = recipe ? recipe.id : null;
  recipeModalTitleEl.textContent = recipe ? "Rezept bearbeiten" : "Neues Rezept";
  rTitleInput.value = recipe?.title || "";
  rIsOwnInput.checked = !!recipe?.isOwn;
  rSourceUrlInput.value = recipe?.sourceUrl || "";
  rIngredientsInput.value = recipe?.ingredients || "";
  rInstructionsInput.value = recipe?.instructions || "";
  rThumbUrlInput.value = recipe?.thumbUrl || "";
  rLabelsInput.value = (recipe?.labels || []).join(", ");
  rNoteInput.value = recipe?.note || "";
  autoThumbStatusEl.textContent = "";
  thumbSuggestionsEl.innerHTML = "";
  thumbSuggestionsEl.classList.add("hidden");
  deleteRecipeBtn.classList.toggle("hidden", !recipe);
  updateOwnRecipeUI();
  updateThumbPreview();
  renderLabelSuggestions();
  recipeModal.classList.remove("hidden");
}

function closeRecipeModal() {
  recipeModal.classList.add("hidden");
}

// --- Rezept-Detailansicht (eigene Rezepte) ---

function openRecipeDetail(recipe) {
  detailRecipeId = recipe.id;
  detailTitleEl.textContent = recipe.title;
  if (recipe.thumbUrl) {
    detailThumbEl.src = recipe.thumbUrl;
    detailThumbEl.classList.remove("hidden");
  } else {
    detailThumbEl.classList.add("hidden");
  }
  detailLabelsEl.innerHTML = "";
  (recipe.labels || []).forEach((l) => {
    const badge = document.createElement("span");
    badge.className = "recipe-label-badge";
    badge.textContent = l;
    detailLabelsEl.appendChild(badge);
  });
  detailIngredientsWrapEl.classList.toggle("hidden", !recipe.ingredients);
  detailIngredientsEl.textContent = recipe.ingredients || "";
  detailInstructionsWrapEl.classList.toggle("hidden", !recipe.instructions);
  detailInstructionsEl.textContent = recipe.instructions || "";
  detailNoteWrapEl.classList.toggle("hidden", !recipe.note);
  detailNoteEl.textContent = recipe.note || "";
  recipeDetailModal.classList.remove("hidden");
}

function closeRecipeDetail() {
  recipeDetailModal.classList.add("hidden");
}

closeDetailBtn.addEventListener("click", closeRecipeDetail);
editFromDetailBtn.addEventListener("click", () => {
  const recipe = getRecipes().find((r) => r.id === detailRecipeId);
  closeRecipeDetail();
  if (recipe) openRecipeModal(recipe);
});

addRecipeBtn.addEventListener("click", () => openRecipeModal(null));
cancelRecipeBtn.addEventListener("click", closeRecipeModal);

recipeForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const title = rTitleInput.value.trim();
  const isOwn = rIsOwnInput.checked;
  const sourceUrl = rSourceUrlInput.value.trim();
  const ingredients = rIngredientsInput.value.trim();
  const instructions = rInstructionsInput.value.trim();
  const thumbUrl = rThumbUrlInput.value.trim();
  const labels = parseLabelsInput(rLabelsInput.value);
  const note = rNoteInput.value.trim();
  if (!title) return;
  if (!isOwn && !sourceUrl) return;

  const recipes = getRecipes();
  let recipe;
  if (editingRecipeId) {
    recipe = recipes.find((r) => r.id === editingRecipeId);
    if (recipe) {
      recipe.title = title;
      recipe.isOwn = isOwn;
      recipe.sourceUrl = sourceUrl;
      recipe.ingredients = ingredients;
      recipe.instructions = instructions;
      recipe.thumbUrl = thumbUrl;
      recipe.labels = labels;
      recipe.note = note;
      recipe.synced = false;
    }
  } else {
    recipe = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      title,
      isOwn,
      sourceUrl,
      ingredients,
      instructions,
      thumbUrl,
      labels,
      note,
      synced: false,
    };
    recipes.push(recipe);
  }
  saveRecipes(recipes);
  renderPool();
  renderWeekPool();
  renderWeek();
  closeRecipeModal();
  syncRecipe(recipe);
});

deleteRecipeBtn.addEventListener("click", () => {
  if (!editingRecipeId) return;
  const recipes = getRecipes();
  const recipe = recipes.find((r) => r.id === editingRecipeId);
  if (!recipe) return;
  if (!confirm(`"${recipe.title}" wirklich aus dem Rezepte-Pool löschen?`)) return;
  saveRecipes(recipes.filter((r) => r.id !== editingRecipeId));
  renderPool();
  renderWeekPool();
  renderWeek();
  closeRecipeModal();
  syncRecipeDelete(editingRecipeId);
});

// --- Bildvorschau / -suche ---

async function tryOgImageScrape(url) {
  const proxied = `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`;
  const res = await fetch(proxied);
  if (!res.ok) throw new Error("fetch failed");
  const html = await res.text();
  const match =
    html.match(/<meta[^>]+(?:property|name)=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']og:image["']/i);
  return match ? match[1] : null;
}

autoThumbBtn.addEventListener("click", async () => {
  const title = rTitleInput.value.trim();
  const sourceUrl = rSourceUrlInput.value.trim();
  if (!title && !sourceUrl) {
    autoThumbStatusEl.textContent = "Bitte zuerst einen Titel eintragen.";
    return;
  }
  autoThumbStatusEl.textContent = "Suche Bilder…";
  autoThumbBtn.disabled = true;
  thumbSuggestionsEl.innerHTML = "";
  thumbSuggestionsEl.classList.add("hidden");
  try {
    if (!sourceUrl) {
      autoThumbStatusEl.textContent =
        "Bei eigenen Rezepten ohne Link bitte die Bild-URL manuell eintragen.";
      return;
    }
    const found = await tryOgImageScrape(sourceUrl);
    if (found) {
      rThumbUrlInput.value = found;
      updateThumbPreview();
      autoThumbStatusEl.textContent = "Vorschaubild gefunden ✓";
    } else {
      autoThumbStatusEl.textContent =
        "Kein Vorschaubild gefunden – bitte Bild-URL manuell eintragen.";
    }
  } catch (err) {
    autoThumbStatusEl.textContent = "Automatischer Abruf fehlgeschlagen – bitte Bild-URL manuell eintragen.";
  } finally {
    autoThumbBtn.disabled = false;
  }
});

// --- Vorschläge (Gemini über Firebase AI Logic) ---

const suggestForm = document.getElementById("suggestForm");
const suggestWishInput = document.getElementById("suggestWish");
const suggestBtn = document.getElementById("suggestBtn");
const suggestStatusEl = document.getElementById("suggestStatus");
const suggestListEl = document.getElementById("suggestList");

function getStoredSuggestions() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_SUGGESTIONS) || "[]");
  } catch {
    return [];
  }
}
function saveStoredSuggestions(list) {
  localStorage.setItem(STORAGE_SUGGESTIONS, JSON.stringify(list));
}
function getShownSuggestionTitles() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_SUGGESTIONS_SHOWN) || "[]");
  } catch {
    return [];
  }
}

function isSuggestionInPool(s) {
  const key = s.title.trim().toLowerCase();
  return getRecipes().some(
    (r) => r.title.trim().toLowerCase() === key || (s.url && !s.isSearchLink && r.sourceUrl === s.url)
  );
}

function adoptSuggestion(s) {
  if (isSuggestionInPool(s)) return;
  const recipe = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: s.title,
    isOwn: false,
    sourceUrl: s.url,
    ingredients: "",
    instructions: "",
    thumbUrl: s.thumbUrl || "",
    labels: parseLabelsInput((s.labels || []).join(",")),
    note: s.description || "",
    synced: false,
  };
  const recipes = getRecipes();
  recipes.push(recipe);
  saveRecipes(recipes);
  renderPool();
  renderWeek();
  renderSuggestions();
  syncRecipe(recipe);
}

function createSuggestionCard(s) {
  const card = document.createElement("article");
  card.className = "suggest-card";

  if (s.thumbUrl) {
    const img = document.createElement("img");
    img.className = "suggest-thumb";
    img.src = s.thumbUrl;
    img.alt = "";
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";
    img.addEventListener("error", () => img.replaceWith(createSuggestPlaceholder()));
    card.appendChild(img);
  } else {
    card.appendChild(createSuggestPlaceholder());
  }

  const body = document.createElement("div");
  body.className = "suggest-body";

  const badge = document.createElement("span");
  badge.className = `suggest-source ${s.source === "cookidoo" ? "cookidoo" : "web"}`;
  badge.textContent = s.source === "cookidoo" ? "Cookidoo" : hostnameFromUrl(s.url);
  if (s.isSearchLink) badge.textContent = s.source === "cookidoo" ? "Cookidoo-Suche" : "Websuche";

  const title = document.createElement("h3");
  title.className = "suggest-title";
  title.textContent = s.title;

  body.append(badge, title);

  if (s.description) {
    const desc = document.createElement("p");
    desc.className = "suggest-desc";
    desc.textContent = s.description;
    body.appendChild(desc);
  }
  if (s.reason) {
    const reason = document.createElement("p");
    reason.className = "suggest-reason";
    reason.textContent = `💡 ${s.reason}`;
    body.appendChild(reason);
  }
  if (s.labels && s.labels.length) {
    const labelsEl = document.createElement("div");
    labelsEl.className = "recipe-labels";
    s.labels.forEach((l) => {
      const b = document.createElement("span");
      b.className = "recipe-label-badge";
      b.textContent = l;
      labelsEl.appendChild(b);
    });
    body.appendChild(labelsEl);
  }

  const actions = document.createElement("div");
  actions.className = "suggest-actions";
  const open = document.createElement("a");
  open.className = "btn";
  open.href = s.url;
  open.target = "_blank";
  open.rel = "noopener noreferrer";
  open.textContent = s.isSearchLink ? "Suchen ↗" : "Ansehen ↗";
  const add = document.createElement("button");
  add.type = "button";
  add.className = "btn primary";
  if (isSuggestionInPool(s)) {
    add.textContent = "✓ Im Pool";
    add.disabled = true;
  } else {
    add.textContent = "+ Zu Rezepten";
    add.addEventListener("click", () => adoptSuggestion(s));
  }
  actions.append(open, add);
  body.appendChild(actions);

  card.appendChild(body);
  return card;
}

function createSuggestPlaceholder() {
  const div = document.createElement("div");
  div.className = "suggest-thumb suggest-thumb-placeholder";
  div.textContent = "🍲";
  return div;
}

function renderSuggestions() {
  const list = getStoredSuggestions();
  suggestListEl.innerHTML = "";
  list.forEach((s) => suggestListEl.appendChild(createSuggestionCard(s)));
}

// --- Gemini ueber Firebase AI Logic ---
//
// Der Gemini-Schluessel liegt nur in Firebase (AI Logic verwaltet ihn), nie in der App oder im Repo.
// Optional laesst sich ein Modell per localStorage "geminiModel" erzwingen.
const GEMINI_DEFAULT_MODELS = ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite"];
let aiModule = null;

async function getGeminiModel(cloud, modelName) {
  if (!aiModule) aiModule = await import(`${FIREBASE_SDK}/firebase-ai.js`);
  const ai = aiModule.getAI(cloud.app, { backend: new aiModule.GoogleAIBackend() });
  return aiModule.getGenerativeModel(ai, {
    model: modelName,
    tools: [{ googleSearch: {} }],
    generationConfig: { temperature: 0.9 },
  });
}

function normalizeTitle(t) {
  return String(t || "").toLowerCase().replace(/[^a-z0-9äöüß]/g, "");
}

function buildSuggestionPrompt(recipes, count, wish, exclude) {
  const lines = recipes.slice(0, 150).map((r) => {
    const parts = ["- " + r.title];
    if (r.labels && r.labels.length) parts.push("[" + r.labels.join(", ") + "]");
    if (r.sourceUrl) parts.push("(" + hostnameFromUrl(r.sourceUrl) + ")");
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

// Kein JSON-Schema-Modus, weil der sich nicht bei allen Modellen mit Search-Grounding
// kombinieren laesst - das JSON wird aus dem Text geparst.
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
      const out = {
        title: String(s.title || "").trim(),
        source: s.source === "cookidoo" || /cookidoo\./i.test(url) ? "cookidoo" : "web",
        url: /^https?:\/\//i.test(url) ? url : "",
        description: String(s.description || "").trim(),
        reason: String(s.reason || "").trim(),
        labels: Array.isArray(s.labels)
          ? s.labels.map((l) => String(l).trim()).filter(Boolean).slice(0, 5)
          : [],
      };
      if (!out.url) {
        out.url =
          out.source === "cookidoo"
            ? "https://cookidoo.de/search/de-DE?query=" + encodeURIComponent(out.title)
            : "https://www.google.com/search?q=" + encodeURIComponent(out.title + " Rezept");
        out.isSearchLink = true;
      }
      return out;
    });
}

function geminiErrorText(err) {
  const msg = String((err && err.message) || err || "");
  // Achtung: Jede Fehlermeldung des SDK enthaelt die URL firebasevertexai.googleapis.com -
  // deshalb nur auf die eigentliche Ursache pruefen, nicht auf den Host.
  if (/prepayment credits|credits are depleted|\b402\b|billing/i.test(msg)) {
    return "Das Gemini-Guthaben ist aufgebraucht. Der Admin kann es in Google AI Studio unter „Billing“ aufladen (siehe README).";
  }
  if (/api[- ]?not[- ]?enabled|has not been used|SERVICE_DISABLED|API_DISABLED|is disabled/i.test(msg)) {
    return "Gemini ist in Firebase noch nicht freigeschaltet (Firebase-Konsole → AI Logic → Jetzt starten, siehe README).";
  }
  if (/app.?check|attestation/i.test(msg)) {
    return "Der Missbrauchsschutz (App Check) hat die Anfrage abgelehnt – bitte die App neu laden und noch einmal probieren.";
  }
  if (/quota|\b429\b|RESOURCE_EXHAUSTED|rate limit/i.test(msg)) {
    return "Gemini ist gerade ausgelastet oder das Kontingent ist für den Moment aufgebraucht – bitte später noch mal probieren.";
  }
  return `Das hat nicht geklappt: ${msg.replace(/^AI: Error fetching from \S+: /, "").slice(0, 200)}`;
}

// Holt fuer die Vorschlaege im Hintergrund die Vorschaubilder (og:image) - best effort.
function enrichSuggestionThumbs(list) {
  list
    .filter((s) => s.url && !s.isSearchLink && !s.thumbUrl)
    .forEach((s) => {
      tryOgImageScrape(s.url)
        .then((img) => {
          if (!img) return;
          const stored = getStoredSuggestions();
          const target = stored.find((x) => x.title === s.title && x.url === s.url);
          if (!target) return;
          target.thumbUrl = img.replace(/&amp;/g, "&");
          saveStoredSuggestions(stored);
          renderSuggestions();
        })
        .catch(() => {});
    });
}

async function loadSuggestions() {
  if (!isCloudConfigured()) {
    suggestStatusEl.textContent = "Für Vorschläge muss zuerst Firebase eingerichtet sein (siehe README).";
    suggestStatusEl.classList.add("error");
    return;
  }
  const wish = suggestWishInput.value.trim().slice(0, 300);
  const shown = getShownSuggestionTitles();
  const count = 6;

  suggestBtn.disabled = true;
  suggestBtn.textContent = "Gemini denkt nach…";
  suggestStatusEl.textContent =
    "Gemini sucht passende Rezepte auf Cookidoo und im Netz – das dauert meist 20–60 Sekunden.";
  suggestStatusEl.classList.remove("error");
  try {
    const cloud = await startFirebase();
    if (!cloud) throw new Error("Keine Verbindung zu Firebase (offline?)");
    const recipes = getRecipes();
    const prompt = buildSuggestionPrompt(recipes, count, wish, shown.slice(-30));
    let customModel = "";
    try {
      customModel = localStorage.getItem("geminiModel") || "";
    } catch (err) {
      customModel = "";
    }
    const models = customModel ? [customModel] : GEMINI_DEFAULT_MODELS;

    let text = "";
    let lastErr = null;
    for (const name of models) {
      try {
        const model = await getGeminiModel(cloud, name);
        const result = await model.generateContent(prompt);
        text = result.response.text();
        lastErr = null;
        break;
      } catch (err) {
        lastErr = err;
        // Nur wenn das Modell nicht (mehr) verfuegbar ist, das naechste probieren.
        if (/not found|404|is not supported|unknown model|models\//i.test(String(err && err.message))) continue;
        break;
      }
    }
    if (lastErr) throw lastErr;

    const known = new Set(recipes.map((r) => normalizeTitle(r.title)));
    const suggestions = parseSuggestions(text)
      .filter((s) => s.title && !known.has(normalizeTitle(s.title)))
      .slice(0, count);
    if (!suggestions.length) {
      suggestStatusEl.textContent = "Gemini hat keine verwertbaren Vorschläge geliefert – bitte noch einmal versuchen.";
      suggestStatusEl.classList.add("error");
      return;
    }
    saveStoredSuggestions(suggestions);
    const newShown = [...shown, ...suggestions.map((s) => s.title)].slice(-60);
    localStorage.setItem(STORAGE_SUGGESTIONS_SHOWN, JSON.stringify(newShown));
    renderSuggestions();
    enrichSuggestionThumbs(suggestions);
    suggestStatusEl.textContent = `${suggestions.length} neue Vorschläge – noch mal tippen für weitere Ideen.`;
  } catch (err) {
    console.error("Vorschläge fehlgeschlagen", err);
    suggestStatusEl.textContent = geminiErrorText(err);
    suggestStatusEl.classList.add("error");
  } finally {
    suggestBtn.disabled = false;
    suggestBtn.textContent = "✨ Vorschläge holen";
  }
}

suggestForm.addEventListener("submit", (e) => {
  e.preventDefault();
  loadSuggestions();
});

// --- Settings ---

settingsBtn.addEventListener("click", () => {
  const user = currentUser();
  cloudStatusEl.textContent = !isCloudConfigured()
    ? "Firebase ist noch nicht eingerichtet – Rezepte und Wochenplan liegen nur auf diesem Gerät."
    : user
      ? `Angemeldet als ${user.email || user.displayName || "Google-Konto"}${accessDenied ? " (noch nicht freigeschaltet)" : " ✓"}`
      : "Nicht angemeldet – oben auf „Mit Google anmelden“ tippen.";
  signOutBtn.classList.toggle("hidden", !user);
  settingsVersionEl.textContent = `Installiert: Version ${APP_VERSION} · ${formatReleaseTimestamp(APP_RELEASED_AT)}`;
  themeSelect.value = localStorage.getItem(STORAGE_THEME) || "system";
  settingsModal.classList.remove("hidden");
});

closeSettingsBtn.addEventListener("click", () => settingsModal.classList.add("hidden"));

themeSelect.addEventListener("change", () => {
  localStorage.setItem(STORAGE_THEME, themeSelect.value);
  applyTheme();
});

// --- Tutorial ("How to use this app") ---

const STORAGE_TUTORIAL_SEEN = "tutorialSeen";
const tourOverlay = document.getElementById("tourOverlay");
const tourSpot = document.getElementById("tourSpot");
const tourBox = document.getElementById("tourBox");
const tourCount = document.getElementById("tourCount");
const tourTitle = document.getElementById("tourTitle");
const tourText = document.getElementById("tourText");
const tourPrevBtn = document.getElementById("tourPrev");
const tourNextBtn = document.getElementById("tourNext");
const tourSkipBtn = document.getElementById("tourSkip");
const tutorialBtn = document.getElementById("tutorialBtn");

function tourSteps() {
  return [
    {
      title: "Willkommen bei We're Hungry! 👋",
      text: "Diese kurze Tour zeigt dir alle Bereiche der App. Du kannst jederzeit „Überspringen“ und die Tour später unter ⚙ → „How to use this app“ wieder starten.",
    },
    {
      target: ".tabs",
      title: "Drei Bereiche",
      text: "Oben wechselst du zwischen Wochenplan, Rezepte und Vorschläge. Wir schauen uns alle drei an.",
    },
    {
      view: "pool",
      target: "#addRecipeBtn",
      title: "Neues Rezept anlegen",
      text: "Hier legst du ein Rezept an: mit Link (z. B. von Cookidoo) oder als eigenes Rezept mit Zutaten und Zubereitung. Ein Bild kann die App oft automatisch finden.",
    },
    {
      view: "pool",
      target: "#poolLabelFilter",
      title: "Nach Labels filtern",
      text: "Labels wie „vegetarisch“ oder „schnell“ vergibst du beim Rezept. Tippe auf ein Label, um nur passende Rezepte zu sehen. Der Filter gilt auch im Wochenplan.",
    },
    {
      view: "pool",
      target: "#poolList .recipe-card",
      title: "Eine Rezeptkarte",
      text: "Tippe auf die Quelle, um das Rezept zu öffnen (bei eigenen Rezepten auf „📖 Eigenes Rezept“). Mit ✎ bearbeitest oder löschst du es.",
    },
    {
      view: "week",
      target: ".week-nav",
      title: "Woche wählen",
      text: "Im Wochenplan blätterst du mit ‹ und › zwischen den Kalenderwochen.",
    },
    {
      view: "week",
      target: "#weekDays",
      title: "Die Tage der Woche",
      text: "Jeder Tag hat Platz für ein Gericht. Mit ✕ nimmst du es wieder heraus, am Griff ⠿ kannst du es auf einen anderen Tag schieben.",
    },
    {
      view: "week",
      target: ["#weekPoolList .recipe-card", ".pool-subheading"],
      title: "Rezepte auf Tage ziehen",
      text: "Halte eine Rezeptkarte am Griff ⠿ fest und zieh sie auf einen Wochentag. Das klappt mit dem Finger und mit der Maus.",
    },
    {
      view: "week",
      target: ".week-footer",
      title: "Gemeinsam planen",
      text: "Alles wird automatisch für die ganze Familie synchronisiert. „Woche speichern“ schickt noch offene Änderungen sofort ab, z. B. nachdem du offline warst.",
    },
    {
      view: "suggest",
      target: "#suggestForm",
      title: "Neue Ideen holen",
      text: "Gib optional einen Wunsch ein und tippe auf „✨ Vorschläge holen“. Die KI sucht passende Rezepte auf Cookidoo und im Internet. Mit „+ Zu Rezepten“ landet ein Vorschlag direkt im Pool.",
    },
    {
      target: "#settingsBtn",
      title: "Einstellungen ⚙",
      text:
        "Hier wählst du das Design (z. B. Dunkel oder Neon), lädst mit „Neue Version laden“ die neueste App und startest diese Tour erneut." +
        (typeof isAdmin === "function" && isAdmin() ? " Als Admin verwaltest du hier außerdem, wer die App nutzen darf." : ""),
    },
    {
      title: "Fertig! 🎉",
      text: "Jetzt kennst du alles Wichtige. Viel Spaß beim Planen und guten Appetit!",
      last: true,
    },
  ];
}

let tour = null; // { steps, index, prevView }

function activeViewName() {
  const active = document.querySelector(".tab-btn.active");
  return active ? active.dataset.view : "pool";
}

function showViewByName(name) {
  const btn = document.querySelector(`.tab-btn[data-view="${name}"]`);
  if (btn && !btn.classList.contains("active")) btn.click();
}

function findTourTarget(step) {
  if (!step.target) return null;
  const selectors = Array.isArray(step.target) ? step.target : [step.target];
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (el && el.getClientRects().length && el.offsetWidth > 0 && el.offsetHeight > 0) return el;
  }
  return null;
}

function startTour() {
  localStorage.setItem(STORAGE_TUTORIAL_SEEN, "1");
  document.querySelectorAll(".modal").forEach((m) => m.classList.add("hidden"));
  const steps = tourSteps();
  tour = { steps, index: 0, prevView: activeViewName() };
  tourOverlay.classList.remove("hidden");
  tourOverlay.setAttribute("aria-hidden", "false");
  showTourStep(0, 1);
}

function endTour() {
  if (!tour) return;
  const prevView = tour.prevView;
  tour = null;
  tourOverlay.classList.add("hidden");
  tourOverlay.setAttribute("aria-hidden", "true");
  showViewByName(prevView);
  window.scrollTo(0, 0);
}

// dir: +1 vorwaerts, -1 zurueck - Schritte ohne sichtbares Ziel werden uebersprungen.
function showTourStep(index, dir) {
  if (!tour) return;
  const { steps } = tour;
  while (index >= 0 && index < steps.length) {
    const step = steps[index];
    if (step.view) showViewByName(step.view);
    if (!step.target || findTourTarget(step)) break;
    index += dir;
  }
  if (index < 0) index = 0;
  if (index >= steps.length) return endTour();
  tour.index = index;
  const step = steps[index];
  if (step.view) showViewByName(step.view);

  tourCount.textContent = `${index + 1} / ${steps.length}`;
  tourTitle.textContent = step.title;
  tourText.textContent = step.text;
  tourPrevBtn.disabled = index === 0;
  tourPrevBtn.classList.toggle("hidden", index === 0);
  tourNextBtn.textContent = step.last ? "Los geht's!" : index === 0 ? "Tour starten" : "Weiter";
  tourSkipBtn.classList.toggle("hidden", !!step.last);

  const target = findTourTarget(step);
  if (target) {
    const r = target.getBoundingClientRect();
    if (r.top < 70 || r.bottom > window.innerHeight - 20) {
      target.scrollIntoView({ block: r.height > window.innerHeight * 0.6 ? "start" : "center" });
      // Sticky-Header nicht ueberdecken lassen
      const top = target.getBoundingClientRect().top;
      if (top < 70) window.scrollBy(0, top - 80);
    }
  } else {
    window.scrollTo(0, 0);
  }
  positionTour();
  tourNextBtn.focus({ preventScroll: true });
}

function positionTour() {
  if (!tour) return;
  const step = tour.steps[tour.index];
  const target = findTourTarget(step);
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const margin = 12;
  tourOverlay.classList.toggle("tour-centered", !target);

  if (!target) {
    tourBox.style.left = "";
    tourBox.style.top = "";
    return;
  }

  const pad = 6;
  const r = target.getBoundingClientRect();
  const top = Math.max(r.top - pad, 4);
  const left = Math.max(r.left - pad, 4);
  const bottom = Math.min(r.bottom + pad, vh - 4);
  const right = Math.min(r.right + pad, vw - 4);
  Object.assign(tourSpot.style, {
    top: `${top}px`,
    left: `${left}px`,
    width: `${Math.max(right - left, 0)}px`,
    height: `${Math.max(bottom - top, 0)}px`,
  });

  const boxW = Math.min(360, vw - margin * 2);
  tourBox.style.width = `${boxW}px`;
  const boxH = tourBox.offsetHeight;
  let boxTop;
  if (vh - bottom >= boxH + margin * 2) boxTop = bottom + margin;
  else if (top >= boxH + margin * 2) boxTop = top - boxH - margin;
  else boxTop = vh - boxH - margin; // Ziel fuellt fast den Bildschirm: Box unten einblenden
  const centerX = (left + right) / 2;
  const boxLeft = Math.min(Math.max(centerX - boxW / 2, margin), vw - boxW - margin);
  tourBox.style.top = `${Math.max(boxTop, margin)}px`;
  tourBox.style.left = `${boxLeft}px`;
}

tourNextBtn.addEventListener("click", () => {
  if (!tour) return;
  if (tour.steps[tour.index].last) endTour();
  else showTourStep(tour.index + 1, 1);
});
tourPrevBtn.addEventListener("click", () => tour && showTourStep(tour.index - 1, -1));
tourSkipBtn.addEventListener("click", endTour);
window.addEventListener("resize", positionTour);
window.addEventListener("scroll", positionTour, { passive: true });
document.addEventListener("keydown", (e) => {
  if (!tour) return;
  if (e.key === "Escape") endTour();
  else if (e.key === "ArrowRight") tourNextBtn.click();
  else if (e.key === "ArrowLeft" && tour.index > 0) tourPrevBtn.click();
});

tutorialBtn.addEventListener("click", () => {
  settingsModal.classList.add("hidden");
  startTour();
});

// Einmal nach dem ersten erfolgreichen Login automatisch anbieten (pro Geraet gemerkt).
let tutorialOfferTimer = null;
function maybeOfferTutorial() {
  if (tutorialOfferTimer || tour || localStorage.getItem(STORAGE_TUTORIAL_SEEN)) return;
  tutorialOfferTimer = setTimeout(function tryStart() {
    if (tour || localStorage.getItem(STORAGE_TUTORIAL_SEEN)) return;
    const modalOpen = Array.from(document.querySelectorAll(".modal")).some((m) => !m.classList.contains("hidden"));
    if (isLocked() || modalOpen || document.getElementById("splashScreen")) {
      tutorialOfferTimer = setTimeout(tryStart, 1500);
      return;
    }
    startTour();
  }, 1800);
}

// --- Init ---

applyTheme();
renderAuthBanner();
renderVersionInfo();
renderPool();
renderWeek();
renderSuggestions();
connectCloud();
if (!isCloudConfigured()) maybeOfferTutorial();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

// --- Start-Screen ---

const splashScreenEl = document.getElementById("splashScreen");
setTimeout(() => {
  if (!splashScreenEl) return;
  splashScreenEl.classList.add("splash-hidden");
  setTimeout(() => splashScreenEl.remove(), 450);
}, 1400);
