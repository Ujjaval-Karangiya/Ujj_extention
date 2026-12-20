// popup.js - Chrome Side Panel Controller for LinkedIn Comment ID Extractor & 1-by-1 Reviewer

document.addEventListener("DOMContentLoaded", () => {
  // Navigation Tabs (Profiles, All, Saved, History)
  const tabExtractBtn = document.getElementById("tab-extract-btn");
  const tabSearchBtn = document.getElementById("tab-search-btn");
  const tabListBtn = document.getElementById("tab-list-btn");
  const tabListCount = document.getElementById("tab-list-count");
  const tabContactsBtn = document.getElementById("tab-contacts-btn");
  const tabContactsCount = document.getElementById("tab-contacts-count");
  const tabHistoryBtn = document.getElementById("tab-history-btn");
  const tabSettingsBtn = document.getElementById("tab-settings-btn");
  const headerLimitsPill = document.getElementById("header-limits-pill");
  const themeQuickBtns = document.querySelectorAll(".theme-quick-btn");
  const themeSwatchCards = document.querySelectorAll(".theme-swatch-card");
  const themePreviewBox = document.getElementById("theme-preview-box");
  const btnApplyPreviewTheme = document.getElementById("btn-apply-preview-theme");
  const systemDarkMedia = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  let selectedThemeMode = "auto";
  let previewThemeId = "auto";

  function resolveTheme(themeId) {
    const mode = themeId || "auto";
    if (mode === "auto") {
      return systemDarkMedia && !systemDarkMedia.matches ? "linkedin-light" : "linkedin-dark";
    }
    return mode;
  }

  function updateThemeSelectorUI() {
    themeQuickBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-theme") === selectedThemeMode);
    });
    themeSwatchCards.forEach((card) => {
      card.classList.toggle("selected", card.getAttribute("data-theme") === previewThemeId);
    });
    if (themePreviewBox) {
      themePreviewBox.setAttribute("data-theme", resolveTheme(previewThemeId));
    }
  }

  function applyTheme(themeId) {
    selectedThemeMode = themeId || "auto";
    previewThemeId = selectedThemeMode;
    const resolved = resolveTheme(selectedThemeMode);
    document.documentElement.setAttribute("data-theme", resolved);
    updateThemeSelectorUI();
  }

  themeQuickBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextTheme = btn.getAttribute("data-theme") || "auto";
      applyTheme(nextTheme);
      chrome.storage.local.set({ selectedTheme: nextTheme });
    });
  });

  themeSwatchCards.forEach((card) => {
    card.addEventListener("click", () => {
      previewThemeId = card.getAttribute("data-theme") || "linkedin-dark";
      updateThemeSelectorUI();
    });
  });

  if (btnApplyPreviewTheme) {
    btnApplyPreviewTheme.addEventListener("click", () => {
      applyTheme(previewThemeId);
      chrome.storage.local.set({ selectedTheme: previewThemeId });
      showToast("Theme applied!");
    });
  }

  if (systemDarkMedia) {
    const onSystemThemeChange = () => {
      if (selectedThemeMode === "auto") {
        applyTheme("auto");
      }
    };
    if (systemDarkMedia.addEventListener) {
      systemDarkMedia.addEventListener("change", onSystemThemeChange);
    } else if (systemDarkMedia.addListener) {
      systemDarkMedia.addListener(onSystemThemeChange);
    }
  }

  const extractView = document.getElementById("extract-view");
  const searchView = document.getElementById("search-view");
  const listView = document.getElementById("list-view");
  const contactsView = document.getElementById("contacts-view");
  const historyView = document.getElementById("history-view");
  const settingsView = document.getElementById("settings-view");

  // Extract View Elements
  const inputCard = document.getElementById("input-card");
  const postRepeatBadge = document.getElementById("post-repeat-badge");
  const postUrlInput = document.getElementById("post-url");
  const btnUseCurrent = document.getElementById("btn-use-current");
  const btnPasteUrl = document.getElementById("btn-paste-url");
  const btnClearUrl = document.getElementById("btn-clear-url");
  const chkAutoExpand = document.getElementById("chk-auto-expand");
  const selMaxLimit = document.getElementById("sel-max-limit");
  const inputCustomLimit = document.getElementById("input-custom-limit");
  const selMaxRounds = document.getElementById("sel-max-rounds");

  const btnStart = document.getElementById("btn-start");
  const btnQuick = document.getElementById("btn-quick");
  const btnStop = document.getElementById("btn-stop");

  const statusCard = document.getElementById("status-card");
  const statusTitle = document.getElementById("status-title");
  const statusDetail = document.getElementById("status-detail");
  const progressBar = document.getElementById("progress-bar");

  // 1-by-1 Reviewer Deck Elements
  const reviewerCard = document.getElementById("reviewer-card");
  const reviewCounter = document.getElementById("review-counter");
  const reviewViewedCount = document.getElementById("review-viewed-count");
  const reviewActiveName = document.getElementById("review-active-name");
  const reviewConnectBadge = document.getElementById("review-connect-badge");
  const reviewActiveHeadline = document.getElementById("review-active-headline");
  const reviewActiveId = document.getElementById("review-active-id");
  const reviewActiveContactRow = document.getElementById("review-active-contact-row");

  const btnReviewPrev = document.getElementById("btn-review-prev");
  const btnReviewNext = document.getElementById("btn-review-next");
  const btnReviewConnect = document.getElementById("btn-review-connect");
  const reviewCapPill = document.getElementById("review-cap-pill");
  const reviewConnectStatus = document.getElementById("review-connect-status");
  const reviewOpenLockBanner = document.getElementById("review-open-lock-banner");
  const listConnectStatus = document.getElementById("list-connect-status");

  // Connection Cap, Lock Timer & Custom Note Elements
  const btnResetCaps = document.getElementById("btn-reset-caps");
  const btnLockCaps = document.getElementById("btn-lock-caps");
  const inputRequestCap = document.getElementById("input-request-cap");
  const sentCounterLabel = document.getElementById("sent-counter-label");
  const inputOpenCap = document.getElementById("input-open-cap");
  const openCounterLabel = document.getElementById("open-counter-label");
  const inputLockMinutes = document.getElementById("input-lock-minutes");
  const chkLockOnRequestCap = document.getElementById("chk-lock-on-request-cap");
  const settingsLockStatus = document.getElementById("settings-lock-status");
  const emergencyUnlockBox = document.getElementById("emergency-unlock-box");
  const emergencyLockBadge = document.getElementById("emergency-lock-badge");
  const inputEmergencyPassword = document.getElementById("input-emergency-password");
  const btnEmergencyUnlock = document.getElementById("btn-emergency-unlock");
  const emergencyUnlockError = document.getElementById("emergency-unlock-error");
  const chkFloatingBtnEnabled = document.getElementById("chk-floating-btn-enabled");
  const btnToggleFabLock = document.getElementById("btn-toggle-fab-lock");
  const fabDragHint = document.getElementById("fab-drag-hint");
  const inputFabRight = document.getElementById("input-fab-right");
  const inputFabBottom = document.getElementById("input-fab-bottom");
  const customConnectNote = document.getElementById("custom-connect-note");
  const noteCharCount = document.getElementById("note-char-count");
  const btnGlobalWithNote = document.getElementById("btn-global-with-note");
  const btnGlobalWithoutNote = document.getElementById("btn-global-without-note");
  const btnInsertNameToken = document.getElementById("btn-insert-name-token");
  const btnInsertFullNameToken = document.getElementById("btn-insert-fullname-token");
  const quickTimerChips = document.querySelectorAll(".quick-timer-chip");
  const btnLockExtensionNow = document.getElementById("btn-lock-extension-now");
  const chkAutoLockExtension = document.getElementById("chk-auto-lock-extension");
  const extensionLockScreen = document.getElementById("extension-lock-screen");
  const inputExtUnlockPassword = document.getElementById("input-ext-unlock-password");
  const btnExtUnlock = document.getElementById("btn-ext-unlock");
  const extUnlockError = document.getElementById("ext-unlock-error");

  const badgeCount = document.getElementById("badge-count");
  const searchFilter = document.getElementById("search-filter");
  const emptyState = document.getElementById("empty-state");
  const profilesList = document.getElementById("profiles-list");

  const btnCopyIds = document.getElementById("btn-copy-ids");
  const btnCopyUrls = document.getElementById("btn-copy-urls");
  const btnExportCsv = document.getElementById("btn-export-csv");
  const btnExportJson = document.getElementById("btn-export-json");
  const btnClearResults = document.getElementById("btn-clear-results");

  // Saved Contacts Elements
  const contactsBadgeCount = document.getElementById("contacts-badge-count");
  const contactsSearchFilter = document.getElementById("contacts-search-filter");
  const contactsEmpty = document.getElementById("contacts-empty");
  const contactsList = document.getElementById("contacts-list");
  const btnCopyContacts = document.getElementById("btn-copy-contacts");
  const btnExportContactsCsv = document.getElementById("btn-export-contacts-csv");
  const btnExportContactsJson = document.getElementById("btn-export-contacts-json");
  const btnClearContacts = document.getElementById("btn-clear-contacts");

  // History Elements
  const historyEmpty = document.getElementById("history-empty");
  const historyList = document.getElementById("history-list");
  const btnClearHistory = document.getElementById("btn-clear-history");

  const toast = document.getElementById("toast");

  const DEFAULT_CONNECT_NOTE = "Hi {name}, I came across your comment on LinkedIn and would love to connect!";

  // State
  let currentProfiles = [];
  let savedContacts = [];
  let activeReviewIndex = 0;
  let activeSessionId = null;
  let activePostUrl = "";
  let isExtracting = false;
  let isSendingConnection = false;
  let activeTabId = null;
  const EMERGENCY_UNLOCK_PASSWORD = "Ujju@2409!";

  let requestCap = 50;
  let requestsSentCount = 0;
  let openCap = 50;
  let profilesOpenedCount = 0;
  let openLockMinutes = 90;
  let openLockUntil = 0;
  let lockOnRequestCap = true;
  let capsLocked = true;
  let floatingBtnEnabled = true;
  let fabPositionLocked = true;
  let fabRightPx = 38;
  let fabBottomPx = 57;
  let lockCountdownTimer = null;
  let customNote = DEFAULT_CONNECT_NOTE;
  let globalSendWithNote = true;
  let autoLockExtension = false;

  // Sync state with storage
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "local") {
      if (changes.extractedProfiles) {
        currentProfiles = changes.extractedProfiles.newValue || [];
        updateReviewerUI();
        renderProfiles(getFilteredProfiles());
      }
      if (changes.activeReviewIndex !== undefined) {
        activeReviewIndex = changes.activeReviewIndex.newValue || 0;
        updateReviewerUI();
        renderProfiles(getFilteredProfiles());
      }
      if (changes.requestCap !== undefined) {
        requestCap = normalizePositiveInt(changes.requestCap.newValue, 50, 1, 500);
        updateCapAndNoteUI();
      }
      if (changes.requestsSentCount !== undefined) {
        requestsSentCount = Math.max(0, parseInt(changes.requestsSentCount.newValue, 10) || 0);
        updateCapAndNoteUI();
      }
      if (changes.openCap !== undefined) {
        openCap = normalizePositiveInt(changes.openCap.newValue, 50, 0, 1000);
        updateCapAndNoteUI();
      }
      if (changes.profilesOpenedCount !== undefined) {
        profilesOpenedCount = Math.max(0, parseInt(changes.profilesOpenedCount.newValue, 10) || 0);
        updateCapAndNoteUI();
      }
      if (changes.openLockMinutes !== undefined) {
        openLockMinutes = normalizePositiveInt(changes.openLockMinutes.newValue, 90, 0, 1440);
        updateCapAndNoteUI();
      }
      if (changes.openLockUntil !== undefined) {
        openLockUntil = Math.max(0, parseInt(changes.openLockUntil.newValue, 10) || 0);
        updateLockTimerUI();
      }
      if (changes.lockOnRequestCap !== undefined) {
        lockOnRequestCap = changes.lockOnRequestCap.newValue !== false;
        if (chkLockOnRequestCap) chkLockOnRequestCap.checked = lockOnRequestCap;
      }
      if (changes.capsLocked !== undefined) {
        capsLocked = changes.capsLocked.newValue !== false;
        updateCapsLockUI();
      }
      if (changes.floatingBtnEnabled !== undefined) {
        floatingBtnEnabled = changes.floatingBtnEnabled.newValue !== false;
        if (chkFloatingBtnEnabled) chkFloatingBtnEnabled.checked = floatingBtnEnabled;
      }
      if (changes.fabPositionLocked !== undefined) {
        fabPositionLocked = changes.fabPositionLocked.newValue !== false;
        updateFabLockUI();
      }
      if (changes.fabRightPx !== undefined) {
        fabRightPx = normalizePositiveInt(changes.fabRightPx.newValue, 38, 0, 1000);
        if (inputFabRight && document.activeElement !== inputFabRight) inputFabRight.value = fabRightPx;
      }
      if (changes.fabBottomPx !== undefined) {
        fabBottomPx = normalizePositiveInt(changes.fabBottomPx.newValue, 57, 0, 1000);
        if (inputFabBottom && document.activeElement !== inputFabBottom) inputFabBottom.value = fabBottomPx;
      }
      if (changes.customConnectNote !== undefined) {
        customNote = typeof changes.customConnectNote.newValue === "string"
          ? changes.customConnectNote.newValue
          : DEFAULT_CONNECT_NOTE;
        updateCapAndNoteUI();
      }
      if (changes.history || changes.viewedByPost) {
        checkPostUrlInHistory();
      }
      if (changes.savedContacts) {
        savedContacts = changes.savedContacts.newValue || [];
        updateReviewerUI();
        renderProfiles(getFilteredProfiles());
        renderSavedContacts();
      }
      if (changes.selectedTheme && changes.selectedTheme.newValue) {
        applyTheme(changes.selectedTheme.newValue);
      }
      if (changes.globalSendWithNote !== undefined) {
        globalSendWithNote = changes.globalSendWithNote.newValue !== false;
        updateGlobalNoteModeUI();
      }
    }
  });

  // ==========================================
  // SAFE TAB NAVIGATION & DISCOVERY (SIDE PANEL COMPATIBLE)
  // ==========================================
  function isRestrictedUrl(url) {
    if (!url || typeof url !== "string") return true;
    const u = url.toLowerCase();
    return (
      u.startsWith("chrome://") ||
      u.startsWith("chrome-extension://") ||
      u.startsWith("edge://") ||
      u.startsWith("about:") ||
      u.startsWith("devtools://") ||
      u.startsWith("view-source:")
    );
  }

  function getActiveTab(callback) {
    // 1. Try active tab in lastFocusedWindow (standard for Chrome Side Panel)
    chrome.tabs.query({ active: true, lastFocusedWindow: true }, (tabs) => {
      if (tabs && tabs[0] && tabs[0].url && !isRestrictedUrl(tabs[0].url)) {
        return callback(tabs[0]);
      }
      // 2. Try active tab in currentWindow
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs2) => {
        if (tabs2 && tabs2[0] && tabs2[0].url && !isRestrictedUrl(tabs2[0].url)) {
          return callback(tabs2[0]);
        }
        // 3. Fallback: Any active tab on linkedin.com
        chrome.tabs.query({ active: true }, (tabs3) => {
          const linkedInTab = (tabs3 || []).find((t) => t.url && t.url.includes("linkedin.com"));
          if (linkedInTab) return callback(linkedInTab);
          // 4. Any tab on linkedin.com across all windows
          chrome.tabs.query({ url: "*://*.linkedin.com/*" }, (tabs4) => {
            if (tabs4 && tabs4.length > 0) return callback(tabs4[0]);
            // 5. Final fallback
            callback(tabs && tabs[0] ? tabs[0] : (tabs2 && tabs2[0] ? tabs2[0] : null));
          });
        });
      });
    });
  }

  // Initialization
  checkActiveTab();
  loadStoredData();

  // Tab Navigation Handling
  tabExtractBtn.addEventListener("click", () => switchTab("extract"));
  if (tabSearchBtn) {
    tabSearchBtn.addEventListener("click", () => switchTab("search"));
  }
  tabListBtn.addEventListener("click", () => {
    switchTab("list");
    renderProfiles(getFilteredProfiles());
  });
  tabContactsBtn.addEventListener("click", () => {
    switchTab("contacts");
    renderSavedContacts();
  });
  tabHistoryBtn.addEventListener("click", () => {
    switchTab("history");
    renderHistory();
  });
  if (tabSettingsBtn) {
    tabSettingsBtn.addEventListener("click", () => {
      switchTab("settings");
      updateLockTimerUI();
    });
  }

  function switchTab(tab) {
    [tabExtractBtn, tabSearchBtn, tabListBtn, tabContactsBtn, tabHistoryBtn, tabSettingsBtn]
      .filter(Boolean)
      .forEach((btn) => btn.classList.remove("active"));
    [extractView, searchView, listView, contactsView, historyView, settingsView]
      .filter(Boolean)
      .forEach((v) => v.classList.remove("active"));

    if (tab === "extract") {
      tabExtractBtn.classList.add("active");
      extractView.classList.add("active");
    } else if (tab === "search" && tabSearchBtn && searchView) {
      tabSearchBtn.classList.add("active");
      searchView.classList.add("active");
    } else if (tab === "list") {
      tabListBtn.classList.add("active");
      listView.classList.add("active");
    } else if (tab === "contacts") {
      tabContactsBtn.classList.add("active");
      contactsView.classList.add("active");
    } else if (tab === "history") {
      tabHistoryBtn.classList.add("active");
      historyView.classList.add("active");
    } else if (tab === "settings" && tabSettingsBtn && settingsView) {
      tabSettingsBtn.classList.add("active");
      settingsView.classList.add("active");
    }
  }

  function normalizePositiveInt(val, fallback, minVal, maxVal) {
    const parsed = parseInt(val, 10);
    if (isNaN(parsed)) return fallback;
    return Math.min(maxVal, Math.max(minVal, parsed));
  }

  // Load Saved Profiles & State
  function loadStoredData() {
    chrome.storage.local.get(
      [
        "extractedProfiles",
        "activeReviewIndex",
        "activeSessionId",
        "activePostUrl",
        "requestCap",
        "requestsSentCount",
        "openCap",
        "profilesOpenedCount",
        "openLockMinutes",
        "openLockUntil",
        "lockOnRequestCap",
        "capsLocked",
        "floatingBtnEnabled",
        "fabPositionLocked",
        "fabRightPx",
        "fabBottomPx",
        "customConnectNote",
        "globalSendWithNote",
        "autoLockExtension",
        "extensionLocked",
        "savedContacts",
        "selectedTheme"
      ],
      (res) => {
        applyTheme(res.selectedTheme || "auto");
        globalSendWithNote = res.globalSendWithNote !== false;
        autoLockExtension = res.autoLockExtension === true;
        if (chkAutoLockExtension) chkAutoLockExtension.checked = autoLockExtension;
        if (autoLockExtension || res.extensionLocked === true) {
          setExtensionLocked(true);
        }
        updateGlobalNoteModeUI();
        currentProfiles = res.extractedProfiles || [];
        savedContacts = res.savedContacts || [];
        activeReviewIndex = typeof res.activeReviewIndex === "number" ? res.activeReviewIndex : 0;
        activeSessionId = res.activeSessionId || null;
        activePostUrl = res.activePostUrl || "";
        requestCap = normalizePositiveInt(res.requestCap, 50, 1, 500);
        requestsSentCount = Math.max(0, parseInt(res.requestsSentCount, 10) || 0);
        openCap = normalizePositiveInt(res.openCap, 50, 0, 1000);
        profilesOpenedCount = Math.max(0, parseInt(res.profilesOpenedCount, 10) || 0);
        openLockMinutes = normalizePositiveInt(res.openLockMinutes, 90, 0, 1440);
        openLockUntil = Math.max(0, parseInt(res.openLockUntil, 10) || 0);
        lockOnRequestCap = res.lockOnRequestCap !== false;
        capsLocked = res.capsLocked !== false;
        floatingBtnEnabled = res.floatingBtnEnabled !== false;
        fabPositionLocked = res.fabPositionLocked !== false;
        fabRightPx = normalizePositiveInt(res.fabRightPx, 38, 0, 1000);
        fabBottomPx = normalizePositiveInt(res.fabBottomPx, 57, 0, 1000);
        if (chkLockOnRequestCap) chkLockOnRequestCap.checked = lockOnRequestCap;
        if (chkFloatingBtnEnabled) chkFloatingBtnEnabled.checked = floatingBtnEnabled;
        if (inputFabRight) inputFabRight.value = fabRightPx;
        if (inputFabBottom) inputFabBottom.value = fabBottomPx;
        updateCapsLockUI();
        updateFabLockUI();
        if (openLockUntil > 0 && openLockUntil <= Date.now()) {
          openLockUntil = 0;
          profilesOpenedCount = 0;
          chrome.storage.local.set({ openLockUntil: 0, profilesOpenedCount: 0 });
        }
        customNote =
          typeof res.customConnectNote === "string" ? res.customConnectNote : DEFAULT_CONNECT_NOTE;

        if (res.customConnectNote === undefined) {
          chrome.storage.local.set({ customConnectNote: customNote });
        }

        updateCapAndNoteUI();
        updateLockTimerUI();
        updateReviewerUI();
        renderProfiles(getFilteredProfiles());
        renderSavedContacts();
        checkPostUrlInHistory();
      }
    );
  }

  function getPostCanonicalKey(url) {
    if (!url || typeof url !== "string") return "";
    const urnMatch = url.match(/urn:li:(?:activity|ugcPost|share):(\d+)/i);
    if (urnMatch && urnMatch[1]) return `post:${urnMatch[1]}`;
    const slugMatch = url.match(/(?:activity|ugcPost|share)-(\d+)/i);
    if (slugMatch && slugMatch[1]) return `post:${slugMatch[1]}`;
    return normalizeUrl(url).replace("://www.linkedin.com", "://linkedin.com");
  }

  function checkPostUrlInHistory() {
    const rawUrl = (postUrlInput.value || "").trim();
    const norm = normalizeUrl(rawUrl);
    const canonKey = getPostCanonicalKey(rawUrl);
    if (!norm || !rawUrl.toLowerCase().includes("linkedin.com")) {
      if (inputCard) inputCard.classList.remove("repeat-post-card");
      postUrlInput.classList.remove("repeat-post-input");
      if (postRepeatBadge) {
        postRepeatBadge.classList.add("hidden");
        postRepeatBadge.textContent = "";
      }
      return;
    }

    chrome.storage.local.get(["history", "viewedByPost"], (res) => {
      const history = res.history || [];
      const viewedByPost = res.viewedByPost || {};
      const matchingSessions = history.filter(
        (s) =>
          s &&
          ((canonKey && getPostCanonicalKey(s.postUrl) === canonKey) ||
            normalizeUrl(s.postUrl) === norm)
      );
      const savedMap = {
        ...(viewedByPost[norm] || {}),
        ...(canonKey && viewedByPost[canonKey] ? viewedByPost[canonKey] : {})
      };

      const viewedSet = new Set();
      Object.entries(savedMap).forEach(([idKey, info]) => {
        if (info && info.viewed) viewedSet.add(idKey.toLowerCase());
      });
      matchingSessions.forEach((sess) => {
        (sess.profiles || []).forEach((p) => {
          if (p && p.id && (p.viewed || p.previouslyViewed || p.connectionStatus)) {
            viewedSet.add(p.id.toLowerCase());
          }
        });
      });

      const isRepeatPost =
        matchingSessions.length > 1 ||
        (matchingSessions.length === 1 && activeSessionId !== matchingSessions[0].id);

      if (inputCard) inputCard.classList.toggle("repeat-post-card", isRepeatPost);
      postUrlInput.classList.toggle("repeat-post-input", isRepeatPost);

      if (postRepeatBadge) {
        if (isRepeatPost) {
          postRepeatBadge.textContent =
            viewedSet.size > 0
              ? `🔁 Repeat Post (${viewedSet.size} viewed)`
              : "🔁 Repeat Post";
          postRepeatBadge.classList.remove("hidden");
        } else {
          postRepeatBadge.classList.add("hidden");
          postRepeatBadge.textContent = "";
        }
      }
    });
  }

  // Active Tab Check
  function checkActiveTab() {
    getActiveTab((tab) => {
      if (tab) {
        activeTabId = tab.id;
        const currentUrl = tab.url || "";
        if (currentUrl.includes("linkedin.com")) {
          if (
            currentUrl.includes("/feed/update/") ||
            currentUrl.includes("/posts/") ||
            currentUrl.includes("commentUrn") ||
            currentUrl.includes("/feed/")
          ) {
            postUrlInput.value = currentUrl;
            checkPostUrlInHistory();
          }
        }
      }
    });
  }

  if (chrome.tabs && chrome.tabs.onActivated) {
    chrome.tabs.onActivated.addListener(() => {
      checkActiveTab();
    });
  }
  if (chrome.tabs && chrome.tabs.onUpdated) {
    chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      if (tab && tab.active && (changeInfo.url || changeInfo.status === "complete")) {
        checkActiveTab();
      }
    });
  }

  postUrlInput.addEventListener("input", checkPostUrlInHistory);
  postUrlInput.addEventListener("change", checkPostUrlInHistory);

  // Input Helpers
  btnUseCurrent.addEventListener("click", () => {
    getActiveTab((tab) => {
      if (tab && tab.url) {
        postUrlInput.value = tab.url;
        checkPostUrlInHistory();
        showToast("Active tab URL inserted!");
      }
    });
  });

  btnPasteUrl.addEventListener("click", async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        postUrlInput.value = text.trim();
        checkPostUrlInHistory();
        showToast("URL pasted!");
      }
    } catch (e) {
      postUrlInput.focus();
      showToast("Press Ctrl+V to paste.");
    }
  });

  btnClearUrl.addEventListener("click", () => {
    postUrlInput.value = "";
    checkPostUrlInHistory();
    postUrlInput.focus();
  });

  // Filter Profiles
  function getFilteredProfiles() {
    let list = currentProfiles;
    const q = searchFilter.value.toLowerCase().trim();
    if (q) {
      list = list.filter(
        (p) =>
          (p.id && p.id.toLowerCase().includes(q)) ||
          (p.name && p.name.toLowerCase().includes(q)) ||
          (p.headline && p.headline.toLowerCase().includes(q))
      );
    }
    return list;
  }

  searchFilter.addEventListener("input", () => {
    renderProfiles(getFilteredProfiles());
  });

  // ==========================================
  // CONNECTION CAP & CUSTOM NOTE CONTROLLER
  // ==========================================
  function updateCapAndNoteUI() {
    if (document.activeElement !== inputRequestCap) {
      inputRequestCap.value = requestCap;
    }
    if (document.activeElement !== inputOpenCap) {
      inputOpenCap.value = openCap;
    }
    if (inputLockMinutes && document.activeElement !== inputLockMinutes) {
      inputLockMinutes.value = openLockMinutes;
    }
    if (document.activeElement !== customConnectNote && customConnectNote.value !== customNote) {
      customConnectNote.value = customNote;
    }

    const reqReached = requestCap > 0 && requestsSentCount >= requestCap;
    const openReached = openCap > 0 && profilesOpenedCount >= openCap;

    reviewCapPill.textContent = `${requestsSentCount} / ${requestCap}`;
    reviewCapPill.classList.toggle("cap-reached", reqReached);

    sentCounterLabel.textContent = `Sent: ${requestsSentCount}/${requestCap}`;
    sentCounterLabel.classList.toggle("cap-reached", reqReached);

    const openCapText = openCap > 0 ? openCap : "∞";
    openCounterLabel.textContent = `Open: ${profilesOpenedCount}/${openCapText}`;
    openCounterLabel.classList.toggle("cap-reached", openReached);

    if (headerLimitsPill) {
      headerLimitsPill.textContent = `${requestsSentCount}/${requestCap} • ${profilesOpenedCount}/${openCapText}`;
    }

    const noteLen = (customNote || "").length;
    noteCharCount.textContent = `${noteLen} / 300`;
    noteCharCount.classList.toggle("near-limit", noteLen > 200);
  }

  function setConnectStatus(msg, level = "ok") {
    const targets = [reviewConnectStatus, listConnectStatus].filter(Boolean);
    for (const el of targets) {
      if (!msg) {
        el.classList.add("hidden");
        el.textContent = "";
        el.className = "review-connect-status hidden";
      } else {
        el.textContent = msg;
        el.className = `review-connect-status status-${level}`;
      }
    }
  }

  function formatRemainingTime(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }

  function updateCapsLockUI() {
    [inputRequestCap, inputOpenCap, inputLockMinutes, chkLockOnRequestCap].forEach((el) => {
      if (el) el.disabled = capsLocked;
    });
    quickTimerChips.forEach((chip) => {
      chip.disabled = capsLocked;
      chip.classList.toggle("active", parseInt(chip.getAttribute("data-mins"), 10) === openLockMinutes);
    });
    if (btnLockCaps) {
      btnLockCaps.classList.toggle("hidden", capsLocked);
    }
  }

  function updateGlobalNoteModeUI() {
    if (btnGlobalWithNote) btnGlobalWithNote.classList.toggle("active", globalSendWithNote);
    if (btnGlobalWithoutNote) btnGlobalWithoutNote.classList.toggle("active", !globalSendWithNote);
    if (customConnectNote) {
      customConnectNote.disabled = !globalSendWithNote;
      customConnectNote.style.opacity = globalSendWithNote ? "1" : "0.5";
    }
    if (btnReviewConnect && !isSendingConnection) {
      btnReviewConnect.textContent = globalSendWithNote
        ? "🤝 Connect (with Note)"
        : "⚡ Connect (Without Note)";
    }
  }

  if (btnGlobalWithNote) {
    btnGlobalWithNote.addEventListener("click", () => {
      globalSendWithNote = true;
      chrome.storage.local.set({ globalSendWithNote: true });
      updateGlobalNoteModeUI();
    });
  }
  if (btnGlobalWithoutNote) {
    btnGlobalWithoutNote.addEventListener("click", () => {
      globalSendWithNote = false;
      chrome.storage.local.set({ globalSendWithNote: false });
      updateGlobalNoteModeUI();
    });
  }

  quickTimerChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      if (capsLocked) return;
      const mins = parseInt(chip.getAttribute("data-mins"), 10) || 90;
      openLockMinutes = mins;
      if (inputLockMinutes) inputLockMinutes.value = mins;
      chrome.storage.local.set({ openLockMinutes: mins });
      updateCapsLockUI();
    });
  });

  function setExtensionLocked(locked) {
    if (!extensionLockScreen) return;
    extensionLockScreen.classList.toggle("hidden", !locked);
    chrome.storage.local.set({ extensionLocked: locked });
    if (locked && inputExtUnlockPassword) {
      inputExtUnlockPassword.value = "";
      if (extUnlockError) extUnlockError.classList.add("hidden");
      setTimeout(() => inputExtUnlockPassword.focus(), 50);
    }
  }

  if (btnLockExtensionNow) {
    btnLockExtensionNow.addEventListener("click", () => setExtensionLocked(true));
  }
  if (chkAutoLockExtension) {
    chkAutoLockExtension.addEventListener("change", () => {
      autoLockExtension = chkAutoLockExtension.checked;
      chrome.storage.local.set({ autoLockExtension: autoLockExtension });
    });
  }
  function handleExtUnlock() {
    if (!inputExtUnlockPassword) return;
    if (inputExtUnlockPassword.value === EMERGENCY_UNLOCK_PASSWORD) {
      setExtensionLocked(false);
      showToast("🔓 Extension unlocked!");
    } else if (extUnlockError) {
      extUnlockError.textContent = "❌ Incorrect password.";
      extUnlockError.classList.remove("hidden");
      inputExtUnlockPassword.focus();
      inputExtUnlockPassword.select();
    }
  }
  if (btnExtUnlock) btnExtUnlock.addEventListener("click", handleExtUnlock);
  if (inputExtUnlockPassword) {
    inputExtUnlockPassword.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleExtUnlock();
      }
    });
  }

  function updateFabLockUI() {
    if (btnToggleFabLock) {
      btnToggleFabLock.textContent = fabPositionLocked ? "🔒 Locked" : "🔓 Unlocked (Drag +)";
      btnToggleFabLock.classList.toggle("btn-fab-unlocked", !fabPositionLocked);
    }
    if (fabDragHint) {
      fabDragHint.textContent = fabPositionLocked
        ? 'Position is locked. Click "🔒 Locked" above to unlock and drag the + button on LinkedIn.'
        : 'Unlocked! Drag & drop the + button anywhere on LinkedIn, then click "🔓 Unlocked" to lock it.';
    }
  }

  function updateLockTimerUI() {
    const now = Date.now();
    const banners = [reviewOpenLockBanner, settingsLockStatus].filter(Boolean);

    if (openLockUntil > now) {
      const remainingText = formatRemainingTime(openLockUntil - now);
      const msg = `🔒 Locked for ${remainingText} — both opening profiles and sending requests are paused.`;
      banners.forEach((el) => {
        el.textContent = msg;
        el.classList.remove("hidden");
      });
      if (emergencyLockBadge) {
        emergencyLockBadge.textContent = `🔒 ${remainingText}`;
        emergencyLockBadge.classList.add("cap-reached");
      }
      if (btnReviewPrev) btnReviewPrev.disabled = true;
      if (btnReviewNext) btnReviewNext.disabled = true;
      if (btnReviewConnect) btnReviewConnect.disabled = true;
      if (!lockCountdownTimer) {
        lockCountdownTimer = setInterval(updateLockTimerUI, 1000);
      }
      return;
    }

    if (lockCountdownTimer) {
      clearInterval(lockCountdownTimer);
      lockCountdownTimer = null;
    }

    if (openLockUntil > 0 && openLockUntil <= now) {
      openLockUntil = 0;
      profilesOpenedCount = 0;
      requestsSentCount = 0;
      chrome.storage.local.set({ openLockUntil: 0, profilesOpenedCount: 0, requestsSentCount: 0 });
      updateCapAndNoteUI();
      showToast("Cooldown finished! Open & Request limits reset.");
    }

    if (emergencyLockBadge) {
      emergencyLockBadge.textContent = "🔓 Unlocked";
      emergencyLockBadge.classList.remove("cap-reached");
    }
    if (btnReviewPrev) btnReviewPrev.disabled = currentProfiles.length === 0 || activeReviewIndex <= 0;
    if (btnReviewNext) btnReviewNext.disabled = currentProfiles.length === 0;
    if (btnReviewConnect && !isSendingConnection) {
      btnReviewConnect.disabled = false;
    }

    banners.forEach((el) => {
      el.classList.add("hidden");
      el.textContent = "";
    });
    if (emergencyUnlockError && openLockUntil <= now) {
      emergencyUnlockError.classList.add("hidden");
      emergencyUnlockError.textContent = "";
    }
  }

  function canOpenAnotherProfile() {
    const now = Date.now();
    if (openLockUntil > now) {
      const remainingText = formatRemainingTime(openLockUntil - now);
      const msg = `Profile opening locked for ${remainingText} (Requests still allowed).`;
      setConnectStatus(msg, "warn");
      showToast(msg);
      updateLockTimerUI();
      return false;
    }

    if (openLockUntil > 0 && openLockUntil <= now) {
      openLockUntil = 0;
      profilesOpenedCount = 0;
      chrome.storage.local.set({ openLockUntil: 0, profilesOpenedCount: 0 });
      updateCapAndNoteUI();
      updateLockTimerUI();
    }

    if (openCap > 0 && profilesOpenedCount >= openCap) {
      if (openLockMinutes > 0) {
        openLockUntil = Date.now() + openLockMinutes * 60 * 1000;
        chrome.storage.local.set({ openLockUntil: openLockUntil });
        updateLockTimerUI();
        const msg = `Open limit (${openCap}) reached! Locked for ${openLockMinutes} min (Requests still allowed).`;
        setConnectStatus(msg, "warn");
        showToast(msg);
      } else {
        const msg = `Profile Open Cap reached (${profilesOpenedCount}/${openCap}). Increase Open Cap or click Reset.`;
        setConnectStatus(msg, "warn");
        showToast(msg);
      }
      return false;
    }
    return true;
  }

  function recordProfileOpened() {
    profilesOpenedCount++;
    const updates = { profilesOpenedCount: profilesOpenedCount };
    if (openCap > 0 && profilesOpenedCount >= openCap && openLockMinutes > 0) {
      openLockUntil = Date.now() + openLockMinutes * 60 * 1000;
      updates.openLockUntil = openLockUntil;
      showToast(`Opened ${openCap} profiles — open locked for ${openLockMinutes} min.`);
    }
    chrome.storage.local.set(updates);
    updateCapAndNoteUI();
    updateLockTimerUI();
  }

  inputRequestCap.addEventListener("input", () => {
    const val = parseInt(inputRequestCap.value, 10);
    if (!isNaN(val)) {
      requestCap = Math.min(500, Math.max(1, val));
      chrome.storage.local.set({ requestCap: requestCap });
      updateCapAndNoteUI();
    }
  });

  inputRequestCap.addEventListener("blur", () => {
    requestCap = normalizePositiveInt(inputRequestCap.value, 20, 1, 500);
    inputRequestCap.value = requestCap;
    chrome.storage.local.set({ requestCap: requestCap });
    updateCapAndNoteUI();
  });

  inputOpenCap.addEventListener("input", () => {
    const val = parseInt(inputOpenCap.value, 10);
    if (!isNaN(val)) {
      openCap = Math.min(1000, Math.max(0, val));
      chrome.storage.local.set({ openCap: openCap });
      updateCapAndNoteUI();
    }
  });

  inputOpenCap.addEventListener("blur", () => {
    openCap = normalizePositiveInt(inputOpenCap.value, 50, 0, 1000);
    inputOpenCap.value = openCap;
    chrome.storage.local.set({ openCap: openCap });
    updateCapAndNoteUI();
  });

  if (inputLockMinutes) {
    inputLockMinutes.addEventListener("input", () => {
      const val = parseInt(inputLockMinutes.value, 10);
      if (!isNaN(val)) {
        openLockMinutes = Math.min(1440, Math.max(0, val));
        chrome.storage.local.set({ openLockMinutes: openLockMinutes });
      }
    });

    inputLockMinutes.addEventListener("blur", () => {
      openLockMinutes = normalizePositiveInt(inputLockMinutes.value, 90, 0, 1440);
      inputLockMinutes.value = openLockMinutes;
      chrome.storage.local.set({ openLockMinutes: openLockMinutes });
    });
  }

  if (chkLockOnRequestCap) {
    chkLockOnRequestCap.addEventListener("change", () => {
      lockOnRequestCap = chkLockOnRequestCap.checked;
      chrome.storage.local.set({ lockOnRequestCap: lockOnRequestCap });
    });
  }

  if (chkFloatingBtnEnabled) {
    chkFloatingBtnEnabled.addEventListener("change", () => {
      floatingBtnEnabled = chkFloatingBtnEnabled.checked;
      chrome.storage.local.set({ floatingBtnEnabled: floatingBtnEnabled });
    });
  }

  if (btnToggleFabLock) {
    btnToggleFabLock.addEventListener("click", () => {
      fabPositionLocked = !fabPositionLocked;
      chrome.storage.local.set({ fabPositionLocked: fabPositionLocked });
      updateFabLockUI();
      showToast(
        fabPositionLocked
          ? "🔒 Floating + button position locked!"
          : "🔓 Floating + button unlocked — drag it on LinkedIn!"
      );
    });
  }

  if (inputFabRight) {
    inputFabRight.addEventListener("input", () => {
      const val = parseInt(inputFabRight.value, 10);
      if (!isNaN(val)) {
        fabRightPx = Math.min(1000, Math.max(0, val));
        chrome.storage.local.set({ fabRightPx: fabRightPx });
      }
    });
    inputFabRight.addEventListener("blur", () => {
      fabRightPx = normalizePositiveInt(inputFabRight.value, 38, 0, 1000);
      inputFabRight.value = fabRightPx;
      chrome.storage.local.set({ fabRightPx: fabRightPx });
    });
  }

  if (inputFabBottom) {
    inputFabBottom.addEventListener("input", () => {
      const val = parseInt(inputFabBottom.value, 10);
      if (!isNaN(val)) {
        fabBottomPx = Math.min(1000, Math.max(0, val));
        chrome.storage.local.set({ fabBottomPx: fabBottomPx });
      }
    });
    inputFabBottom.addEventListener("blur", () => {
      fabBottomPx = normalizePositiveInt(inputFabBottom.value, 57, 0, 1000);
      inputFabBottom.value = fabBottomPx;
      chrome.storage.local.set({ fabBottomPx: fabBottomPx });
    });
  }

  const noteTypingIndicator = document.getElementById("note-typing-indicator");
  let noteTypingTimer = null;

  function triggerTypingAnimation(el, indicatorEl = null) {
    if (!el) return;
    el.classList.add("is-typing");
    if (indicatorEl) indicatorEl.classList.remove("hidden");
    clearTimeout(el.__typingTimer);
    el.__typingTimer = setTimeout(() => {
      el.classList.remove("is-typing");
      if (indicatorEl) indicatorEl.classList.add("hidden");
    }, 700);
  }

  [postUrlInput, searchFilter, contactsSearchFilter].forEach((inputEl) => {
    if (inputEl) {
      inputEl.addEventListener("input", () => triggerTypingAnimation(inputEl));
    }
  });

  customConnectNote.addEventListener("input", () => {
    customNote = customConnectNote.value;
    chrome.storage.local.set({ customConnectNote: customNote });
    updateCapAndNoteUI();
    triggerTypingAnimation(customConnectNote, noteTypingIndicator);
  });

  function insertNoteToken(token) {
    const start = customConnectNote.selectionStart ?? customConnectNote.value.length;
    const end = customConnectNote.selectionEnd ?? customConnectNote.value.length;
    const currentVal = customConnectNote.value;
    const nextVal = (currentVal.slice(0, start) + token + currentVal.slice(end)).slice(0, 300);
    customConnectNote.value = nextVal;
    customNote = nextVal;
    customConnectNote.focus();
    const newPos = Math.min(start + token.length, nextVal.length);
    customConnectNote.setSelectionRange(newPos, newPos);
    chrome.storage.local.set({ customConnectNote: customNote });
    updateCapAndNoteUI();
  }

  btnInsertNameToken.addEventListener("click", () => insertNoteToken("{name}"));
  if (btnInsertFullNameToken) {
    btnInsertFullNameToken.addEventListener("click", () => insertNoteToken("{fullName}"));
  }

  function handleEmergencyUnlock() {
    if (!inputEmergencyPassword) return;
    const entered = inputEmergencyPassword.value;
    if (entered !== EMERGENCY_UNLOCK_PASSWORD) {
      if (emergencyUnlockError) {
        emergencyUnlockError.textContent = "❌ Incorrect emergency password.";
        emergencyUnlockError.classList.remove("hidden");
      }
      inputEmergencyPassword.focus();
      inputEmergencyPassword.select();
      return;
    }

    requestsSentCount = 0;
    profilesOpenedCount = 0;
    openLockUntil = 0;
    capsLocked = false;
    inputEmergencyPassword.value = "";
    if (emergencyUnlockError) {
      emergencyUnlockError.classList.add("hidden");
      emergencyUnlockError.textContent = "";
    }
    chrome.storage.local.set(
      { requestsSentCount: 0, profilesOpenedCount: 0, openLockUntil: 0, capsLocked: false },
      () => {
        updateCapsLockUI();
        updateCapAndNoteUI();
        updateLockTimerUI();
        setConnectStatus("", "ok");
        showToast("🔓 Emergency unlock successful! Limits & timer unlocked.");
      }
    );
  }

  if (btnLockCaps) {
    btnLockCaps.addEventListener("click", () => {
      capsLocked = true;
      chrome.storage.local.set({ capsLocked: true });
      updateCapsLockUI();
      showToast("🔒 Limits & timer locked!");
    });
  }

  if (btnEmergencyUnlock) {
    btnEmergencyUnlock.addEventListener("click", handleEmergencyUnlock);
  }
  if (inputEmergencyPassword) {
    inputEmergencyPassword.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleEmergencyUnlock();
      }
    });
  }

  btnResetCaps.addEventListener("click", () => {
    if (openLockUntil > Date.now()) {
      switchTab("settings");
      updateLockTimerUI();
      if (emergencyUnlockError) {
        emergencyUnlockError.textContent = "🔒 Locked! Enter emergency password to unlock early.";
        emergencyUnlockError.classList.remove("hidden");
      }
      if (inputEmergencyPassword) inputEmergencyPassword.focus();
      showToast("Enter emergency password in Settings to unlock early.");
      return;
    }

    requestsSentCount = 0;
    profilesOpenedCount = 0;
    openLockUntil = 0;
    chrome.storage.local.set({ requestsSentCount: 0, profilesOpenedCount: 0, openLockUntil: 0 }, () => {
      updateCapAndNoteUI();
      updateLockTimerUI();
      setConnectStatus("", "ok");
      showToast("Session counters & lock timer reset!");
    });
  });

  // ==========================================
  // 1-BY-1 REVIEWER CONTROLLER
  // ==========================================
  function renderReviewConnectBadge(status) {
    if (!status) {
      reviewConnectBadge.className = "connect-badge hidden";
      reviewConnectBadge.textContent = "";
      return;
    }
    if (status === "sent") {
      reviewConnectBadge.className = "connect-badge connect-badge-sent";
      reviewConnectBadge.textContent = "🤝 Sent";
    } else if (status === "pending") {
      reviewConnectBadge.className = "connect-badge connect-badge-pending";
      reviewConnectBadge.textContent = "⏳ Pending";
    } else if (status === "connected") {
      reviewConnectBadge.className = "connect-badge connect-badge-connected";
      reviewConnectBadge.textContent = "✓ Connected";
    } else {
      reviewConnectBadge.className = "connect-badge hidden";
      reviewConnectBadge.textContent = "";
    }
  }

  function getSavedContactForId(linkedinId) {
    if (!linkedinId) return null;
    const key = linkedinId.toLowerCase();
    return savedContacts.find((c) => c && c.linkedinId && c.linkedinId.toLowerCase() === key) || null;
  }

  function renderContactChipsInto(containerEl, phoneNumber, portfolioUrl) {
    if (!containerEl) return;
    containerEl.innerHTML = "";

    const hasPhone = !!(phoneNumber && phoneNumber.trim());
    const hasPortfolio = !!(portfolioUrl && portfolioUrl.trim());

    if (!hasPhone && !hasPortfolio) {
      containerEl.classList.add("hidden");
      return;
    }

    containerEl.classList.remove("hidden");

    if (hasPhone) {
      const phoneChip = document.createElement("button");
      phoneChip.type = "button";
      phoneChip.className = "contact-chip";
      phoneChip.title = `Click to copy phone: ${phoneNumber}`;
      phoneChip.textContent = `📞 ${phoneNumber}`;
      phoneChip.addEventListener("click", (e) => {
        e.stopPropagation();
        copyToClipboard(phoneNumber, `Copied phone: ${phoneNumber}`);
      });
      containerEl.appendChild(phoneChip);
    }

    if (hasPortfolio) {
      const firstPortfolio = portfolioUrl.split(",")[0].trim();
      const portChip = document.createElement("a");
      portChip.className = "contact-chip contact-chip-portfolio";
      portChip.href = firstPortfolio;
      portChip.target = "_blank";
      portChip.rel = "noopener noreferrer";
      portChip.title = `Open portfolio (${portfolioUrl})`;
      portChip.textContent = `🌐 ${firstPortfolio.replace(/^https?:\/\//i, "")}`;
      portChip.addEventListener("click", (e) => {
        e.stopPropagation();
      });
      containerEl.appendChild(portChip);
    }
  }

  function updateReviewerUI() {
    if (!currentProfiles || currentProfiles.length === 0) {
      reviewerCard.classList.remove("hidden");
      reviewCounter.textContent = "Profile 0 of 0";
      if (reviewViewedCount) reviewViewedCount.textContent = "0 viewed";
      reviewActiveName.textContent = "No profiles loaded";
      reviewActiveHeadline.textContent = "Extract IDs from post comments below or load from history";
      reviewActiveId.textContent = "@id";
      renderContactChipsInto(reviewActiveContactRow, "", "");
      renderReviewConnectBadge(null);
      btnReviewPrev.disabled = true;
      btnReviewNext.disabled = true;
      return;
    }

    reviewerCard.classList.remove("hidden");

    if (activeReviewIndex < 0) activeReviewIndex = 0;
    if (activeReviewIndex >= currentProfiles.length) activeReviewIndex = currentProfiles.length - 1;

    const current = currentProfiles[activeReviewIndex];
    if (!current) return;

    reviewCounter.textContent = `Profile ${activeReviewIndex + 1} of ${currentProfiles.length}`;

    const viewedCount = currentProfiles.filter((p) => p.viewed).length;
    if (reviewViewedCount) {
      reviewViewedCount.textContent = `${viewedCount}/${currentProfiles.length} viewed`;
    }

    reviewActiveName.textContent = current.name || current.id;
    renderReviewConnectBadge(current.connectionStatus);
    reviewActiveHeadline.textContent = current.headline || "LinkedIn Member";
    reviewActiveId.textContent = `@${current.id}`;

    const savedMatch = getSavedContactForId(current.id);
    renderContactChipsInto(
      reviewActiveContactRow,
      current.phoneNumber || (savedMatch && savedMatch.phoneNumber) || "",
      current.portfolioUrl || (savedMatch && savedMatch.portfolioUrl) || ""
    );

    btnReviewPrev.disabled = activeReviewIndex <= 0;
    btnReviewNext.disabled = false;
    btnReviewNext.textContent = activeReviewIndex === currentProfiles.length - 1 ? "Next ▶ (End)" : "Next ▶";
  }

  // Click ID Chip on reviewer deck to copy ID
  reviewActiveId.addEventListener("click", () => {
    const current = currentProfiles && currentProfiles[activeReviewIndex];
    if (current && current.id) {
      copyToClipboard(current.id, `Copied ID: ${current.id}`);
    }
  });

  function saveProfilesAndSyncHistory(extraUpdates = {}) {
    chrome.storage.local.get(["history", "viewedByPost", "activeSessionId", "activePostUrl"], (res) => {
      const history = res.history || [];
      const viewedByPost = res.viewedByPost || {};
      const sessId = activeSessionId || res.activeSessionId || null;
      const postUrl = activePostUrl || res.activePostUrl || "";
      const normUrl = normalizeUrl(postUrl);
      const canonKey = getPostCanonicalKey(postUrl);

      const stateMap = {};
      currentProfiles.forEach((p) => {
        if (!p || !p.id) return;
        if (p.viewed || p.previouslyViewed || p.connectionStatus) {
          stateMap[p.id.toLowerCase()] = {
            viewed: !!(p.viewed || p.previouslyViewed),
            connectionStatus: p.connectionStatus || ""
          };
        }
      });

      if (normUrl) {
        const existingMap = viewedByPost[normUrl] || {};
        viewedByPost[normUrl] = { ...existingMap, ...stateMap };
      }
      if (canonKey && canonKey !== normUrl) {
        const existingCanon = viewedByPost[canonKey] || {};
        viewedByPost[canonKey] = { ...existingCanon, ...stateMap };
      }

      let historyUpdated = false;
      if (history.length > 0) {
        const targetIdx = sessId
          ? history.findIndex((h) => h.id === sessId)
          : canonKey
            ? history.findIndex((h) => getPostCanonicalKey(h.postUrl) === canonKey)
            : normUrl
              ? history.findIndex((h) => normalizeUrl(h.postUrl) === normUrl)
              : -1;

        if (targetIdx !== -1) {
          history[targetIdx].profiles = currentProfiles;
          historyUpdated = true;
        }
      }

      const payload = {
        extractedProfiles: currentProfiles,
        viewedByPost: viewedByPost,
        ...extraUpdates
      };
      if (historyUpdated) {
        payload.history = history;
      }

      chrome.storage.local.set(payload);
    });
  }

  // 1-by-1 Next Button -> Marks viewed and opens NEXT profile
  btnReviewNext.addEventListener("click", () => {
    if (!currentProfiles || currentProfiles.length === 0) return;
    if (!canOpenAnotherProfile()) return;

    // Mark current as viewed
    currentProfiles[activeReviewIndex].viewed = true;

    if (activeReviewIndex < currentProfiles.length - 1) {
      activeReviewIndex++;
    } else {
      showToast("🎉 You've reached the last profile!");
    }

    const nextProfile = currentProfiles[activeReviewIndex];
    recordProfileOpened();
    setConnectStatus("", "ok");
    openInCurrentTab(nextProfile.profileUrl);

    saveProfilesAndSyncHistory({ activeReviewIndex: activeReviewIndex });

    updateReviewerUI();
    renderProfiles(getFilteredProfiles());
  });

  // 1-by-1 Prev Button -> Opens PREVIOUS profile
  btnReviewPrev.addEventListener("click", () => {
    if (!currentProfiles || currentProfiles.length === 0) return;

    if (activeReviewIndex > 0) {
      if (!canOpenAnotherProfile()) return;
      activeReviewIndex--;
      const prevProfile = currentProfiles[activeReviewIndex];
      recordProfileOpened();
      setConnectStatus("", "ok");
      openInCurrentTab(prevProfile.profileUrl);

      chrome.storage.local.set({ activeReviewIndex: activeReviewIndex });
      updateReviewerUI();
      renderProfiles(getFilteredProfiles());
    }
  });

  function validateNoteAndCap() {
    if (openLockUntil > Date.now()) {
      const remainingText = formatRemainingTime(openLockUntil - Date.now());
      const lockMsg = `🔒 Locked for ${remainingText}. Enter emergency password in Settings to unlock.`;
      setConnectStatus(lockMsg, "warn");
      showToast(lockMsg);
      updateLockTimerUI();
      return null;
    }
    const noteText = (customConnectNote.value || "").trim();
    if (globalSendWithNote && !noteText) {
      setConnectStatus("Please write a custom note first or switch to Without Note in Settings.", "err");
      showToast("Custom note is required!");
      return null;
    }
    if (requestCap > 0 && requestsSentCount >= requestCap) {
      if (openLockMinutes > 0) {
        openLockUntil = Date.now() + openLockMinutes * 60 * 1000;
        chrome.storage.local.set({ openLockUntil: openLockUntil });
        updateLockTimerUI();
      }
      const capMsg = `Request cap reached (${requestsSentCount}/${requestCap}). Locked for ${openLockMinutes} min.`;
      setConnectStatus(capMsg, "warn");
      showToast(capMsg);
      return null;
    }
    return noteText;
  }

  function setConnectButtonsBusy(busy, activeListBtn = null) {
    isSendingConnection = busy;
    btnReviewConnect.disabled = busy;
    btnReviewConnect.textContent = busy ? "⏳ Sending..." : "🤝 Connect (with Note)";
    if (activeListBtn) {
      activeListBtn.disabled = busy;
      if (busy) activeListBtn.textContent = "⏳ Sending...";
    }
  }

  function cleanNonEmailLinks(rawPortfolio) {
    if (!rawPortfolio || typeof rawPortfolio !== "string") return "";
    return rawPortfolio
      .split(",")
      .map((u) => u.trim())
      .filter((u) => u && !u.includes("@") && !/^mailto:/i.test(u))
      .join(", ");
  }

  function upsertSavedContact(contactInfo, fallbackName = "") {
    if (!contactInfo || !contactInfo.linkedinId) return false;
    const phoneNumber = (contactInfo.phoneNumber || "").trim();
    const portfolioUrl = cleanNonEmailLinks(contactInfo.portfolioUrl || "");
    if (!phoneNumber && !portfolioUrl) return false;

    const idKey = contactInfo.linkedinId.toLowerCase();
    const existingIdx = savedContacts.findIndex(
      (c) => c && c.linkedinId && c.linkedinId.toLowerCase() === idKey
    );
    const existing = existingIdx !== -1 ? savedContacts[existingIdx] : null;

    const record = {
      linkedinId: contactInfo.linkedinId,
      name: contactInfo.name || fallbackName || (existing && existing.name) || contactInfo.linkedinId,
      profileUrl:
        contactInfo.profileUrl ||
        (existing && existing.profileUrl) ||
        `https://www.linkedin.com/in/${contactInfo.linkedinId}/`,
      phoneNumber: phoneNumber || (existing && existing.phoneNumber) || "",
      portfolioUrl: portfolioUrl || (existing && existing.portfolioUrl) || "",
      savedAt: new Date().toISOString()
    };

    const nextList = savedContacts.filter(
      (c) => !(c && c.linkedinId && c.linkedinId.toLowerCase() === idKey)
    );
    nextList.unshift(record);
    savedContacts = nextList;
    chrome.storage.local.set({ savedContacts: savedContacts });
    renderSavedContacts();
    return true;
  }

  function executeConnectOnTab(tabId, noteText, activeListBtn = null) {
    setConnectStatus("Sending request with note & checking Contact Info...", "warn");
    ensureContentScriptInjected(tabId, () => {
      chrome.tabs.sendMessage(
        tabId,
        { action: "SEND_CONNECTION_REQUEST", note: noteText, withNote: globalSendWithNote },
        (res) => {
          setConnectButtonsBusy(false, activeListBtn);

          if (chrome.runtime.lastError) {
            const errMsg = "Could not reach LinkedIn tab. Refresh the profile (F5) and try again.";
            setConnectStatus(errMsg, "err");
            showToast("Refresh LinkedIn profile (F5)");
            renderProfiles(getFilteredProfiles());
            return;
          }

          if (res && res.success) {
            requestsSentCount++;
            const reqUpdates = { requestsSentCount: requestsSentCount };
            if (
              lockOnRequestCap &&
              requestCap > 0 &&
              requestsSentCount >= requestCap &&
              openLockMinutes > 0 &&
              openLockUntil <= Date.now()
            ) {
              openLockUntil = Date.now() + openLockMinutes * 60 * 1000;
              reqUpdates.openLockUntil = openLockUntil;
              updateLockTimerUI();
            }
            chrome.storage.local.set(reqUpdates);

            const contactInfo = res.contactInfo || {};
            let matchedProfileName = res.profileName || "";

            if (res.profileId && currentProfiles.length > 0) {
              const idx = currentProfiles.findIndex(
                (p) => p.id && p.id.toLowerCase() === res.profileId.toLowerCase()
              );
              if (idx !== -1) {
                currentProfiles[idx].connectionStatus = "sent";
                currentProfiles[idx].viewed = true;
                currentProfiles[idx].noteSent = res.note || noteText;
                if (contactInfo.phoneNumber) {
                  currentProfiles[idx].phoneNumber = contactInfo.phoneNumber;
                }
                if (contactInfo.portfolioUrl) {
                  currentProfiles[idx].portfolioUrl = contactInfo.portfolioUrl;
                }
                matchedProfileName = matchedProfileName || currentProfiles[idx].name || "";
                saveProfilesAndSyncHistory();
              }
            }

            const didSaveContact = upsertSavedContact(
              {
                ...contactInfo,
                linkedinId: contactInfo.linkedinId || res.profileId,
                name: contactInfo.name || matchedProfileName
              },
              matchedProfileName
            );

            updateCapAndNoteUI();
            updateReviewerUI();
            renderProfiles(getFilteredProfiles());
            setConnectStatus(res.message || "Connection request sent with note!", "ok");
            showToast(
              didSaveContact
                ? "🤝 Request sent & contact info saved!"
                : "🤝 Connection request sent with note!"
            );
          } else {
            const status = res && res.status;
            if (
              res &&
              res.profileId &&
              currentProfiles.length > 0 &&
              (status === "pending" || status === "already_connected")
            ) {
              const idx = currentProfiles.findIndex(
                (p) => p.id && p.id.toLowerCase() === res.profileId.toLowerCase()
              );
              if (idx !== -1) {
                currentProfiles[idx].connectionStatus =
                  status === "pending" ? "pending" : "connected";
                saveProfilesAndSyncHistory();
                updateReviewerUI();
              }
            }

            renderProfiles(getFilteredProfiles());
            const failMsg = (res && res.message) || "Could not send connection request.";
            setConnectStatus(failMsg, status === "pending" ? "warn" : "err");
            showToast(failMsg);
          }
        }
      );
    });
  }

  function waitForTabAndConnect(tabId, currentStatus, noteText, activeListBtn = null) {
    if (currentStatus && currentStatus !== "complete") {
      setConnectStatus("Waiting for LinkedIn profile to finish loading...", "warn");
      let started = false;
      const finishWaiting = () => {
        if (started) return;
        started = true;
        chrome.tabs.onUpdated.removeListener(onTabUpdated);
        clearTimeout(fallbackTimer);
        setTimeout(() => executeConnectOnTab(tabId, noteText, activeListBtn), 800);
      };
      const onTabUpdated = (tid, changeInfo) => {
        if (tid === tabId && changeInfo.status === "complete") {
          finishWaiting();
        }
      };
      chrome.tabs.onUpdated.addListener(onTabUpdated);
      const fallbackTimer = setTimeout(finishWaiting, 12000);
    } else {
      executeConnectOnTab(tabId, noteText, activeListBtn);
    }
  }

  // Pinned Connect Button -> Sends connection request WITH custom note to currently open LinkedIn profile
  btnReviewConnect.addEventListener("click", () => {
    if (isSendingConnection) return;

    const noteText = validateNoteAndCap();
    if (!noteText) {
      if (!(customConnectNote.value || "").trim()) customConnectNote.focus();
      return;
    }

    getActiveTab((activeTab) => {
      const tabUrl = (activeTab && (activeTab.pendingUrl || activeTab.url)) || "";
      if (!activeTab || !activeTab.id || !/linkedin\.com\/in\//i.test(tabUrl)) {
        const msg = "Open a LinkedIn profile (/in/...) in the active tab first, then click Connect.";
        setConnectStatus(msg, "warn");
        showToast("Open a LinkedIn profile first!");
        return;
      }

      setConnectButtonsBusy(true);
      waitForTabAndConnect(activeTab.id, activeTab.status, noteText);
    });
  });

  // ==========================================
  // RENDER PROFILES LIST
  // ==========================================
  function renderProfiles(profilesToRender) {
    badgeCount.textContent = `${profilesToRender.length} IDs`;
    if (tabListCount) {
      tabListCount.textContent = currentProfiles.length;
    }

    if (!profilesToRender || profilesToRender.length === 0) {
      emptyState.classList.remove("hidden");
      profilesList.innerHTML = "";
      return;
    }

    emptyState.classList.add("hidden");
    profilesList.innerHTML = "";

    profilesToRender.forEach((profile) => {
      const originalIndex = currentProfiles.findIndex((p) => p.id === profile.id);
      const isActive = originalIndex === activeReviewIndex;
      const isViewed = !!profile.viewed;

      let statusBadge = isViewed
        ? `<span class="badge-viewed">✓ Viewed</span>`
        : `<span class="badge-new">New</span>`;
      if (profile.previouslyViewed) {
        statusBadge = `<span class="badge-repeat-viewed">🔁 Viewed in History</span>`;
      }

      let connectStatusBadge = "";
      if (profile.connectionStatus === "sent") {
        connectStatusBadge = `<span class="badge-sent">🤝 Sent</span>`;
      } else if (profile.connectionStatus === "pending") {
        connectStatusBadge = `<span class="badge-pending">⏳ Pending</span>`;
      } else if (profile.connectionStatus === "connected") {
        connectStatusBadge = `<span class="badge-connected">✓ Connected</span>`;
      }

      const li = document.createElement("li");
      li.className = `profile-item ${profile.previouslyViewed ? "repeat-viewed " : ""}${isActive ? "active-profile" : ""
        }`.trim();

      const firstLetter = (profile.name || profile.id || "L").charAt(0).toUpperCase();

      let reqLabel = "Request 🤝";
      let reqDisabled = false;
      if (profile.connectionStatus === "sent") {
        reqLabel = "Sent ✓";
        reqDisabled = true;
      } else if (profile.connectionStatus === "pending") {
        reqLabel = "Pending ⏳";
        reqDisabled = true;
      } else if (profile.connectionStatus === "connected") {
        reqLabel = "Connected";
        reqDisabled = true;
      }

      li.innerHTML = `
        <div class="profile-avatar">${firstLetter}</div>
        <div class="profile-info">
          <div class="profile-name-row">
            <span class="profile-name" title="Click to view in current tab">${escapeHtml(profile.name)}</span>
            ${statusBadge}
            ${connectStatusBadge}
          </div>
          <div class="profile-headline" title="${escapeHtml(profile.headline)}">${escapeHtml(profile.headline)}</div>
          <div class="profile-id-row">
            <span class="id-chip" title="Click to copy ID">@${escapeHtml(profile.id)}</span>
          </div>
          <div class="review-contact-row hidden"></div>
          ${profile.commentText
          ? `<div class="profile-comment-snippet" title="${escapeHtml(profile.commentText)}">💬 "${escapeHtml(profile.commentText)}"</div>`
          : ""
        }
        </div>
        <div class="profile-actions">
          <button class="btn-open-sm" title="Open in active tab">
            Open 🌐
          </button>
          <button class="btn-request-sm" title="Send connection request with custom note" ${reqDisabled ? "disabled" : ""}>
            ${reqLabel}
          </button>
        </div>
      `;

      // Select and Open profile on click
      const selectAndOpen = () => {
        if (!canOpenAnotherProfile()) return;
        if (originalIndex !== -1) {
          activeReviewIndex = originalIndex;
        }
        profile.viewed = true;
        recordProfileOpened();
        setConnectStatus("", "ok");
        saveProfilesAndSyncHistory({ activeReviewIndex: activeReviewIndex });

        openInCurrentTab(profile.profileUrl);
        updateReviewerUI();
        renderProfiles(getFilteredProfiles());
      };

      li.querySelector(".profile-name").addEventListener("click", (e) => {
        e.stopPropagation();
        selectAndOpen();
      });

      li.querySelector(".btn-open-sm").addEventListener("click", (e) => {
        e.stopPropagation();
        selectAndOpen();
      });

      const reqBtn = li.querySelector(".btn-request-sm");
      reqBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (isSendingConnection || reqDisabled) return;

        const noteText = validateNoteAndCap();
        if (!noteText) return;

        if (originalIndex !== -1) {
          activeReviewIndex = originalIndex;
        }

        getActiveTab((activeTab) => {
          const currentUrl = (activeTab && (activeTab.pendingUrl || activeTab.url)) || "";
          const targetSlug = (profile.id || "").toLowerCase();
          const isAlreadyOnProfile =
            activeTab &&
            activeTab.id &&
            targetSlug &&
            currentUrl.toLowerCase().includes(`/in/${targetSlug}`);

          if (isAlreadyOnProfile) {
            profile.viewed = true;
            saveProfilesAndSyncHistory({ activeReviewIndex: activeReviewIndex });
            updateReviewerUI();
            setConnectButtonsBusy(true, reqBtn);
            waitForTabAndConnect(activeTab.id, activeTab.status, noteText, reqBtn);
            return;
          }

          if (!canOpenAnotherProfile()) return;
          profile.viewed = true;
          recordProfileOpened();
          saveProfilesAndSyncHistory({ activeReviewIndex: activeReviewIndex });
          updateReviewerUI();

          setConnectButtonsBusy(true, reqBtn);
          setConnectStatus(`Opening ${profile.name || profile.id} to send request...`, "warn");

          openInCurrentTab(profile.profileUrl, (targetTab) => {
            if (!targetTab || !targetTab.id) {
              setConnectButtonsBusy(false, reqBtn);
              setConnectStatus("Could not open profile tab.", "err");
              renderProfiles(getFilteredProfiles());
              return;
            }
            waitForTabAndConnect(targetTab.id, "loading", noteText, reqBtn);
          });
        });
      });

      li.addEventListener("click", () => {
        selectAndOpen();
      });

      li.querySelector(".id-chip").addEventListener("click", (e) => {
        e.stopPropagation();
        copyToClipboard(profile.id, `Copied ID: ${profile.id}`);
      });

      const savedMatch = getSavedContactForId(profile.id);
      renderContactChipsInto(
        li.querySelector(".review-contact-row"),
        profile.phoneNumber || (savedMatch && savedMatch.phoneNumber) || "",
        profile.portfolioUrl || (savedMatch && savedMatch.portfolioUrl) || ""
      );

      profilesList.appendChild(li);
    });
  }

  // ==========================================
  // SAFE TAB NAVIGATION (SIDE PANEL COMPATIBLE)
  // ==========================================
  function openInCurrentTab(url, onTabReady) {
    if (!url) return;

    getActiveTab((activeTab) => {
      // If active tab is a restricted browser internal page (like chrome://extensions), create tab
      if (!activeTab || isRestrictedUrl(activeTab.url)) {
        chrome.tabs.create({ url: url, active: true }, (newTab) => {
          if (newTab) activeTabId = newTab.id;
          if (typeof onTabReady === "function") onTabReady(newTab);
        });
        return;
      }

      // Safe update using callback with lastError check
      try {
        chrome.tabs.update(activeTab.id, { url: url }, (updatedTab) => {
          if (chrome.runtime.lastError || !updatedTab) {
            console.warn("[SidePanel] tabs.update was rejected, opening tab:", chrome.runtime.lastError?.message);
            chrome.tabs.create({ url: url, active: true }, (newTab) => {
              if (newTab) activeTabId = newTab.id;
              if (typeof onTabReady === "function") onTabReady(newTab);
            });
          } else if (typeof onTabReady === "function") {
            onTabReady(updatedTab);
          }
        });
      } catch (err) {
        console.warn("[SidePanel] Exception updating tab:", err);
        chrome.tabs.create({ url: url, active: true }, (newTab) => {
          if (newTab) activeTabId = newTab.id;
          if (typeof onTabReady === "function") onTabReady(newTab);
        });
      }
    });
  }

  // ==========================================
  // EXTRACTION EXECUTION (LIMITS UP TO 1000)
  // ==========================================
  if (selMaxLimit) {
    selMaxLimit.addEventListener("change", () => {
      if (selMaxLimit.value === "custom") {
        inputCustomLimit.classList.remove("hidden");
        inputCustomLimit.focus();
      } else {
        inputCustomLimit.classList.add("hidden");
      }
    });
  }

  function getMaxLimitValue() {
    let limit = 1000;
    if (selMaxLimit && selMaxLimit.value === "custom") {
      limit = parseInt(inputCustomLimit.value, 10) || 1000;
    } else if (selMaxLimit) {
      limit = parseInt(selMaxLimit.value, 10) || 1000;
    }
    return Math.min(1000, Math.max(1, limit));
  }

  btnQuick.addEventListener("click", () => {
    getActiveTab((activeTab) => {
      if (!activeTab || !activeTab.url || !activeTab.url.includes("linkedin.com")) {
        alert("Please open a LinkedIn post in the active tab to scan comments.");
        return;
      }

      const targetLimit = getMaxLimitValue();

      setExtractingState(true);
      updateStatus("Quick Scanning...", `Extracting visible commenter IDs (Limit: ${targetLimit})...`, 50);

      ensureContentScriptInjected(activeTab.id, () => {
        chrome.tabs.sendMessage(activeTab.id, { action: "QUICK_EXTRACT", maxLimit: targetLimit }, (res) => {
          setExtractingState(false);
          if (chrome.runtime.lastError) {
            console.warn("[SidePanel] QUICK_EXTRACT error:", chrome.runtime.lastError.message);
            updateStatus("Could not connect", "Please refresh the LinkedIn page (F5) and try again.", 0);
            showToast("Please refresh the LinkedIn page (F5)");
            return;
          }
          if (res && res.profiles && res.profiles.length > 0) {
            currentProfiles = res.profiles;
            activeReviewIndex = 0;
            updateReviewerUI();
            renderProfiles(getFilteredProfiles());
            updateStatus("Scan Complete!", `Found ${res.count} LinkedIn IDs.`, 100);
            showToast(`Quick Scan: Found ${res.count} IDs!`);
          } else {
            updateStatus("Scan Finished", "No commenter IDs found on this page.", 100);
            showToast("No commenter IDs found on this page.");
          }
          setTimeout(() => statusCard.classList.add("hidden"), 3000);
        });
      });
    });
  });

  btnStart.addEventListener("click", () => {
    const inputUrl = postUrlInput.value.trim();
    const autoExpand = chkAutoExpand.checked;
    const maxRounds = parseInt(selMaxRounds.value, 10) || 100;
    const maxLimit = getMaxLimitValue();

    getActiveTab((activeTab) => {
      const currentTabUrl = activeTab ? activeTab.url : "";
      let targetUrl = inputUrl || currentTabUrl;

      if (!targetUrl || !targetUrl.includes("linkedin.com")) {
        alert("Please enter a valid LinkedIn post link or open a LinkedIn post tab.");
        postUrlInput.focus();
        return;
      }

      setExtractingState(true);
      updateStatus("Starting extraction...", `Target limit: ${maxLimit} IDs (${maxRounds} max rounds)...`, 15);

      const isSamePage = normalizeUrl(targetUrl) === normalizeUrl(currentTabUrl);

      if (isSamePage && activeTab && activeTab.id) {
        ensureContentScriptInjected(activeTab.id, () => {
          chrome.tabs.sendMessage(
            activeTab.id,
            {
              action: "START_EXTRACTION",
              autoExpand: autoExpand,
              maxExpandRounds: maxRounds,
              maxLimit: maxLimit,
              sourceUrl: targetUrl
            },
            (res) => {
              if (chrome.runtime.lastError) {
                console.warn("[SidePanel] START_EXTRACTION error:", chrome.runtime.lastError.message);
                setExtractingState(false);
                updateStatus("Could not connect", "Please refresh the LinkedIn page (F5) and try again.", 0);
                showToast("Please refresh the LinkedIn page (F5)");
              }
            }
          );
        });
      } else {
        const startExtractionOnLoad = (targetTabId) => {
          let hasStarted = false;
          const trigger = () => {
            if (hasStarted) return;
            hasStarted = true;
            chrome.tabs.onUpdated.removeListener(listener);
            updateStatus("Page loaded", `Scanning comments (Limit: ${maxLimit})...`, 35);
            setTimeout(() => {
              ensureContentScriptInjected(targetTabId, () => {
                chrome.tabs.sendMessage(
                  targetTabId,
                  {
                    action: "START_EXTRACTION",
                    autoExpand: autoExpand,
                    maxExpandRounds: maxRounds,
                    maxLimit: maxLimit,
                    sourceUrl: targetUrl
                  },
                  (res) => {
                    if (chrome.runtime.lastError) {
                      console.warn("[SidePanel] START_EXTRACTION error:", chrome.runtime.lastError.message);
                      setExtractingState(false);
                      updateStatus("Could not connect", "Please refresh the LinkedIn page (F5) and try again.", 0);
                      showToast("Please refresh the LinkedIn page (F5)");
                    }
                  }
                );
              });
            }, 2000);
          };

          const listener = (tid, changeInfo) => {
            if (tid === targetTabId && changeInfo.status === "complete") {
              trigger();
            }
          };
          chrome.tabs.onUpdated.addListener(listener);
          setTimeout(trigger, 4000);
        };

        if (!activeTab || isRestrictedUrl(currentTabUrl)) {
          updateStatus("Opening post tab...", "Loading LinkedIn post", 20);
          chrome.tabs.create({ url: targetUrl, active: true }, (newTab) => {
            if (newTab) {
              activeTabId = newTab.id;
              startExtractionOnLoad(newTab.id);
            }
          });
        } else {
          updateStatus("Navigating to post...", "Loading LinkedIn post", 20);
          chrome.tabs.update(activeTab.id, { url: targetUrl }, (updatedTab) => {
            if (chrome.runtime.lastError || !updatedTab) {
              console.warn("[SidePanel] tabs.update failed, opening in new tab:", chrome.runtime.lastError?.message);
              chrome.tabs.create({ url: targetUrl, active: true }, (newTab) => {
                if (newTab) {
                  activeTabId = newTab.id;
                  startExtractionOnLoad(newTab.id);
                }
              });
              return;
            }
            startExtractionOnLoad(activeTab.id);
          });
        }
      }
    });
  });

  btnStop.addEventListener("click", () => {
    getActiveTab((activeTab) => {
      if (activeTab && activeTab.id) {
        chrome.tabs.sendMessage(activeTab.id, { action: "STOP_EXTRACTION" });
      }
    });
    setExtractingState(false);
    updateStatus("Extraction stopped.", "Saved extracted IDs.", 100);
    setTimeout(() => statusCard.classList.add("hidden"), 2500);
  });

  // Message listener from content script
  chrome.runtime.onMessage.addListener((request) => {
    if (request.action === "EXTRACTION_STATUS") {
      updateStatus(request.message, "Analyzing comments container...", 20);
    } else if (request.action === "EXTRACTION_PROGRESS") {
      const maxLimit = request.maxLimit || getMaxLimitValue();
      const percent = Math.min(95, Math.round((request.count / maxLimit) * 100));
      updateStatus(`Expanding comments... (${request.count}/${maxLimit} IDs)`, request.message, percent);
      badgeCount.textContent = `${request.count} IDs`;
      if (tabListCount) {
        tabListCount.textContent = request.count;
      }
    } else if (request.action === "EXTRACTION_COMPLETE") {
      setExtractingState(false);
      updateStatus("Extraction Complete!", request.message, 100);
      currentProfiles = request.profiles || [];
      activeReviewIndex = 0;
      if (request.sessionId) activeSessionId = request.sessionId;
      if (request.sourceUrl) activePostUrl = request.sourceUrl;
      updateReviewerUI();
      renderProfiles(getFilteredProfiles());
      const repeatCount = currentProfiles.filter((p) => p.previouslyViewed).length;
      if (repeatCount > 0) {
        showToast(`Extracted ${request.count} IDs (${repeatCount} viewed before in light red).`);
      } else {
        showToast(`Success! Extracted ${request.count} LinkedIn IDs.`);
      }
      setTimeout(() => statusCard.classList.add("hidden"), 3000);
    } else if (request.action === "EXTRACTION_ERROR") {
      setExtractingState(false);
      updateStatus("Error during extraction", request.error, 0);
      showToast("Error: " + request.error);
    }
  });

  function setExtractingState(extracting) {
    isExtracting = extracting;
    if (extracting) {
      btnStart.classList.add("hidden");
      btnQuick.classList.add("hidden");
      btnStop.classList.remove("hidden");
      statusCard.classList.remove("hidden");
    } else {
      btnStart.classList.remove("hidden");
      btnQuick.classList.remove("hidden");
      btnStop.classList.add("hidden");
    }
  }

  function updateStatus(title, detail, progressPercent) {
    statusTitle.textContent = title;
    statusDetail.textContent = detail;
    if (progressPercent !== undefined) {
      progressBar.style.width = `${progressPercent}%`;
    }
  }

  const CONTENT_SCRIPT_VERSION = "2.3.1";

  function ensureContentScriptInjected(tabId, callback) {
    chrome.tabs.sendMessage(tabId, { action: "PING" }, (response) => {
      if (
        chrome.runtime.lastError ||
        !response ||
        response.status !== "pong" ||
        response.version !== CONTENT_SCRIPT_VERSION
      ) {
        console.log("[SidePanel] PING failed or stale, injecting content.js into tab", tabId);
        chrome.scripting.executeScript(
          {
            target: { tabId: tabId },
            files: ["content.js"]
          },
          (results) => {
            if (chrome.runtime.lastError) {
              console.warn("[SidePanel] executeScript error:", chrome.runtime.lastError.message);
            }
            setTimeout(callback, 300);
          }
        );
      } else {
        callback();
      }
    });
  }

  function normalizeUrl(url) {
    if (!url) return "";
    return url.split("?")[0].split("#")[0].replace(/\/+$/, "").toLowerCase();
  }

  // ==========================================
  // EXPORT TOOLBAR ACTIONS
  // ==========================================
  btnCopyIds.addEventListener("click", () => {
    const profiles = getFilteredProfiles();
    if (profiles.length === 0) return showToast("No profiles to copy.");
    const idsText = profiles.map((p) => p.id).join("\n");
    copyToClipboard(idsText, `Copied ${profiles.length} IDs to clipboard!`);
  });

  btnCopyUrls.addEventListener("click", () => {
    const profiles = getFilteredProfiles();
    if (profiles.length === 0) return showToast("No profiles to copy.");
    const urlsText = profiles.map((p) => p.profileUrl).join("\n");
    copyToClipboard(urlsText, `Copied ${profiles.length} Profile URLs!`);
  });

  btnExportCsv.addEventListener("click", () => {
    const profiles = getFilteredProfiles();
    if (profiles.length === 0) return showToast("No profiles to export.");

    let csvContent = "LinkedIn ID,Name,Headline,Phone Number,Portfolio URL,Profile URL,Viewed,Connection Status,Extracted At\n";
    profiles.forEach((p) => {
      const savedMatch = getSavedContactForId(p.id);
      const phone = p.phoneNumber || (savedMatch && savedMatch.phoneNumber) || "";
      const portfolio = p.portfolioUrl || (savedMatch && savedMatch.portfolioUrl) || "";
      const row = [
        `"${escapeCsv(p.id)}"`,
        `"${escapeCsv(p.name)}"`,
        `"${escapeCsv(p.headline)}"`,
        `"${escapeCsv(phone)}"`,
        `"${escapeCsv(portfolio)}"`,
        `"${escapeCsv(p.profileUrl)}"`,
        `"${p.viewed ? "Yes" : "No"}"`,
        `"${escapeCsv(p.connectionStatus || "")}"`,
        `"${escapeCsv(p.extractedAt || "")}"`
      ];
      csvContent += row.join(",") + "\n";
    });

    downloadBlob(csvContent, "text/csv;charset=utf-8;", `linkedin_ids_${Date.now()}.csv`);
    showToast("CSV file downloaded!");
  });

  btnExportJson.addEventListener("click", () => {
    const profiles = getFilteredProfiles();
    if (profiles.length === 0) return showToast("No profiles to export.");
    const jsonStr = JSON.stringify(profiles, null, 2);
    downloadBlob(jsonStr, "application/json;charset=utf-8;", `linkedin_ids_${Date.now()}.json`);
    showToast("JSON file downloaded!");
  });

  btnClearResults.addEventListener("click", () => {
    if (confirm("Clear extracted profiles list?")) {
      currentProfiles = [];
      activeReviewIndex = 0;
      activeSessionId = null;
      activePostUrl = "";
      chrome.storage.local.set(
        {
          extractedProfiles: [],
          activeReviewIndex: 0,
          activeSessionId: null,
          activePostUrl: ""
        },
        () => {
          updateReviewerUI();
          renderProfiles([]);
          checkPostUrlInHistory();
          showToast("Extracted profiles cleared.");
        }
      );
    }
  });

  // ==========================================
  // SAVED CONTACTS VIEW (NUMBER / PORTFOLIO / LINKEDIN ID)
  // ==========================================
  function getFilteredSavedContacts() {
    const q = contactsSearchFilter ? contactsSearchFilter.value.toLowerCase().trim() : "";
    if (!q) return savedContacts;
    return savedContacts.filter(
      (c) =>
        (c.linkedinId && c.linkedinId.toLowerCase().includes(q)) ||
        (c.name && c.name.toLowerCase().includes(q)) ||
        (c.phoneNumber && c.phoneNumber.toLowerCase().includes(q)) ||
        (c.portfolioUrl && c.portfolioUrl.toLowerCase().includes(q))
    );
  }

  function renderSavedContacts() {
    if (tabContactsCount) {
      tabContactsCount.textContent = savedContacts.length;
    }
    if (!contactsList || !contactsBadgeCount || !contactsEmpty) return;

    const list = getFilteredSavedContacts();
    contactsBadgeCount.textContent = `${list.length} saved`;

    if (list.length === 0) {
      contactsEmpty.classList.remove("hidden");
      contactsList.innerHTML = "";
      return;
    }

    contactsEmpty.classList.add("hidden");
    contactsList.innerHTML = "";

    list.forEach((contact) => {
      const li = document.createElement("li");
      li.className = "contact-card";

      const formattedDate = contact.savedAt
        ? new Date(contact.savedAt).toLocaleString()
        : "";

      const portfolioLinks = cleanNonEmailLinks(contact.portfolioUrl || "")
        .split(",")
        .map((u) => u.trim())
        .filter(Boolean);
      const profileHref =
        contact.profileUrl || `https://www.linkedin.com/in/${contact.linkedinId}/`;

      const portfolioRowsHtml = portfolioLinks
        .map(
          (link) => `
          <div class="contact-detail-row">
            <span>🌐</span>
            <a class="contact-detail-value contact-detail-link" href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(link)}">${escapeHtml(link)}</a>
            <button class="btn-text btn-copy-portfolio" data-link="${escapeHtml(link)}" title="Copy link">Copy</button>
          </div>`
        )
        .join("");

      li.innerHTML = `
        <div class="contact-card-header">
          <div class="contact-card-title">
            <span class="contact-card-name" style="cursor:pointer" title="Open LinkedIn profile">${escapeHtml(contact.name || contact.linkedinId)}</span>
            <span class="id-chip" title="Open LinkedIn profile">@${escapeHtml(contact.linkedinId)}</span>
          </div>
          <div class="contact-card-actions">
            <button class="tool-btn btn-open-contact-profile" title="Open LinkedIn profile">🌐</button>
            <button class="tool-btn tool-btn-danger btn-del-contact" title="Delete saved contact">✕</button>
          </div>
        </div>
        ${contact.phoneNumber
          ? `<div class="contact-detail-row">
                <span>📞</span>
                <span class="contact-detail-value" title="${escapeHtml(contact.phoneNumber)}">${escapeHtml(contact.phoneNumber)}</span>
                <button class="btn-text btn-copy-phone" title="Copy phone number">Copy</button>
              </div>`
          : ""
        }
        ${portfolioRowsHtml}
        ${formattedDate ? `<div class="contact-card-meta">Saved ${escapeHtml(formattedDate)}</div>` : ""}
      `;

      li.querySelector(".contact-card-name").addEventListener("click", () => {
        openInCurrentTab(profileHref);
      });

      li.querySelector(".id-chip").addEventListener("click", () => {
        openInCurrentTab(profileHref);
      });

      li.querySelector(".btn-open-contact-profile").addEventListener("click", () => {
        openInCurrentTab(contact.profileUrl || `https://www.linkedin.com/in/${contact.linkedinId}/`);
      });

      li.querySelector(".btn-del-contact").addEventListener("click", () => {
        const targetId = (contact.linkedinId || "").toLowerCase();
        savedContacts = savedContacts.filter(
          (c) => !(c && c.linkedinId && c.linkedinId.toLowerCase() === targetId)
        );
        chrome.storage.local.set({ savedContacts: savedContacts }, () => {
          renderSavedContacts();
          updateReviewerUI();
          renderProfiles(getFilteredProfiles());
          showToast("Contact removed.");
        });
      });

      const copyPhoneBtn = li.querySelector(".btn-copy-phone");
      if (copyPhoneBtn) {
        copyPhoneBtn.addEventListener("click", () => {
          copyToClipboard(contact.phoneNumber, `Copied phone: ${contact.phoneNumber}`);
        });
      }

      li.querySelectorAll(".btn-copy-portfolio").forEach((copyPortBtn) => {
        copyPortBtn.addEventListener("click", () => {
          const link = copyPortBtn.getAttribute("data-link") || "";
          copyToClipboard(link, `Copied link: ${link}`);
        });
      });

      contactsList.appendChild(li);
    });
  }

  if (contactsSearchFilter) {
    contactsSearchFilter.addEventListener("input", renderSavedContacts);
  }

  if (btnCopyContacts) {
    btnCopyContacts.addEventListener("click", () => {
      const list = getFilteredSavedContacts();
      if (list.length === 0) return showToast("No saved contacts to copy.");
      const text = list
        .map((c) => `${c.linkedinId}\t${c.phoneNumber || "-"}\t${c.portfolioUrl || "-"}`)
        .join("\n");
      copyToClipboard(text, `Copied ${list.length} saved contact(s)!`);
    });
  }

  if (btnExportContactsCsv) {
    btnExportContactsCsv.addEventListener("click", () => {
      const list = getFilteredSavedContacts();
      if (list.length === 0) return showToast("No saved contacts to export.");
      let csvContent = "LinkedIn ID,Name,Phone Number,Portfolio URL,Profile URL,Saved At\n";
      list.forEach((c) => {
        const row = [
          `"${escapeCsv(c.linkedinId)}"`,
          `"${escapeCsv(c.name)}"`,
          `"${escapeCsv(c.phoneNumber)}"`,
          `"${escapeCsv(c.portfolioUrl)}"`,
          `"${escapeCsv(c.profileUrl)}"`,
          `"${escapeCsv(c.savedAt)}"`
        ];
        csvContent += row.join(",") + "\n";
      });
      downloadBlob(csvContent, "text/csv;charset=utf-8;", `linkedin_contacts_${Date.now()}.csv`);
      showToast("Contacts CSV downloaded!");
    });
  }

  if (btnExportContactsJson) {
    btnExportContactsJson.addEventListener("click", () => {
      const list = getFilteredSavedContacts();
      if (list.length === 0) return showToast("No saved contacts to export.");
      downloadBlob(
        JSON.stringify(list, null, 2),
        "application/json;charset=utf-8;",
        `linkedin_contacts_${Date.now()}.json`
      );
      showToast("Contacts JSON downloaded!");
    });
  }

  if (btnClearContacts) {
    btnClearContacts.addEventListener("click", () => {
      if (confirm("Clear all saved contacts?")) {
        savedContacts = [];
        chrome.storage.local.set({ savedContacts: [] }, () => {
          renderSavedContacts();
          updateReviewerUI();
          renderProfiles(getFilteredProfiles());
          showToast("Saved contacts cleared.");
        });
      }
    });
  }

  // ==========================================
  // HISTORY SESSIONS VIEW
  // ==========================================
  function renderHistory() {
    chrome.storage.local.get(["history", "viewedByPost"], (res) => {
      const history = res.history || [];
      const viewedByPost = res.viewedByPost || {};
      if (history.length === 0) {
        historyEmpty.classList.remove("hidden");
        historyList.innerHTML = "";
        return;
      }

      historyEmpty.classList.add("hidden");
      historyList.innerHTML = "";

      // Count how many times each post URL appears in history
      const postCounts = {};
      const viewedIdsByPost = {};
      history.forEach((sess) => {
        const norm = getPostCanonicalKey(sess.postUrl) || normalizeUrl(sess.postUrl);
        const rawNorm = normalizeUrl(sess.postUrl);
        if (!norm) return;
        postCounts[norm] = (postCounts[norm] || 0) + 1;
        if (!viewedIdsByPost[norm]) viewedIdsByPost[norm] = new Map();

        const savedMap = {
          ...(rawNorm && viewedByPost[rawNorm] ? viewedByPost[rawNorm] : {}),
          ...(viewedByPost[norm] ? viewedByPost[norm] : {})
        };
        Object.entries(savedMap).forEach(([idKey, info]) => {
          if (info && info.viewed) {
            const lower = idKey.toLowerCase();
            if (!viewedIdsByPost[norm].has(lower)) {
              viewedIdsByPost[norm].set(lower, idKey);
            }
          }
        });
        (sess.profiles || []).forEach((p) => {
          if (p && p.id && (p.viewed || p.previouslyViewed || p.connectionStatus)) {
            viewedIdsByPost[norm].set(p.id.toLowerCase(), p.id);
          }
        });
      });

      history.forEach((session, idx) => {
        const norm = getPostCanonicalKey(session.postUrl) || normalizeUrl(session.postUrl);
        const isRepeatPost = norm && postCounts[norm] > 1;
        const viewedList =
          norm && viewedIdsByPost[norm] ? Array.from(viewedIdsByPost[norm].values()) : [];

        const li = document.createElement("li");
        li.className = `history-item ${isRepeatPost ? "history-repeat" : ""}`.trim();

        const viewedChipsHtml =
          isRepeatPost && viewedList.length > 0
            ? `<div class="history-viewed-box">
                <span class="history-viewed-label">Viewed IDs (${viewedList.length}):</span>
                <div class="history-viewed-list">
                  ${viewedList
              .map(
                (id) =>
                  `<span class="history-viewed-chip" data-id="${escapeHtml(id)}" title="Click to copy @${escapeHtml(id)}">@${escapeHtml(id)}</span>`
              )
              .join("")}
                </div>
              </div>`
            : "";

        li.innerHTML = `
          <div class="history-top-row">
            <div class="history-info">
              <div class="history-date-row">
                <div class="history-date">${escapeHtml(session.date || "Unknown Date")}</div>
                ${isRepeatPost ? `<span class="history-repeat-badge">🔁 Repeat Post</span>` : ""}
              </div>
              <div class="history-url" title="${escapeHtml(session.postUrl || "")}">${escapeHtml(session.postUrl || "LinkedIn Post")}</div>
              <div class="history-count">📊 ${session.count || 0} IDs extracted${viewedList.length > 0 ? ` • ${viewedList.length} viewed` : ""
          }</div>
            </div>
            <div class="history-actions">
              <button class="tool-btn btn-load-session" data-index="${idx}">Load</button>
              <button class="tool-btn tool-btn-danger btn-del-session" data-index="${idx}">✕</button>
            </div>
          </div>
          ${viewedChipsHtml}
        `;

        li.querySelectorAll(".history-viewed-chip").forEach((chip) => {
          chip.addEventListener("click", (e) => {
            e.stopPropagation();
            const idVal = chip.getAttribute("data-id");
            if (idVal) copyToClipboard(idVal, `Copied ID: ${idVal}`);
          });
        });

        li.querySelector(".btn-load-session").addEventListener("click", () => {
          const viewedLowerSet = new Set(viewedList.map((id) => id.toLowerCase()));
          currentProfiles = (session.profiles || []).map((p) => {
            const key = (p.id || "").toLowerCase();
            if (isRepeatPost && (p.viewed || p.previouslyViewed || viewedLowerSet.has(key))) {
              return { ...p, viewed: true, previouslyViewed: true };
            }
            if (viewedLowerSet.has(key)) {
              return { ...p, viewed: true };
            }
            return p;
          });
          activeReviewIndex = 0;
          activeSessionId = session.id || null;
          activePostUrl = session.postUrl || "";

          chrome.storage.local.set(
            {
              extractedProfiles: currentProfiles,
              activeReviewIndex: 0,
              activeSessionId: activeSessionId,
              activePostUrl: activePostUrl
            },
            () => {
              switchTab(isRepeatPost && viewedList.length > 0 ? "list" : "extract");
              updateReviewerUI();
              renderProfiles(getFilteredProfiles());
              showToast(`Loaded ${currentProfiles.length} IDs from session.`);
            }
          );
        });

        li.querySelector(".btn-del-session").addEventListener("click", () => {
          history.splice(idx, 1);
          chrome.storage.local.set({ history: history }, () => {
            renderHistory();
            showToast("Session removed.");
          });
        });

        historyList.appendChild(li);
      });
    });
  }

  btnClearHistory.addEventListener("click", () => {
    if (confirm("Clear all saved history sessions?")) {
      chrome.storage.local.set({ history: [] }, () => {
        renderHistory();
        showToast("History cleared.");
      });
    }
  });

  // ==========================================
  // UTILITY HELPERS
  // ==========================================
  function copyToClipboard(text, successMsg) {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        showToast(successMsg || "Copied to clipboard!");
      })
      .catch(() => {
        const ta = document.createElement("textarea");
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        showToast(successMsg || "Copied to clipboard!");
      });
  }

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.remove("hidden");
    toast.style.opacity = "1";
    setTimeout(() => {
      toast.style.opacity = "0";
      setTimeout(() => toast.classList.add("hidden"), 300);
    }, 2500);
  }

  function escapeHtml(str) {
    if (!str) return "";
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function escapeCsv(str) {
    if (!str) return "";
    return str.toString().replace(/"/g, '""');
  }

  function downloadBlob(content, type, filename) {
    const blob = new Blob([content], { type: type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 200);
  }

  // ==========================================
  // LINKEDIN SEARCH BUILDER (PROFILES & HIRING POSTS)
  // ==========================================
  (function initLinkedInSearchBuilder() {
    const btnModePeople = document.getElementById("btn-mode-people");
    const btnModePosts = document.getElementById("btn-mode-posts");
    const peoplePanel = document.getElementById("search-people-panel");
    const postsPanel = document.getElementById("search-posts-panel");
    const btnSearchReset = document.getElementById("btn-search-reset");

    if (!btnModePeople || !btnModePosts || !peoplePanel || !postsPanel) return;

    // People inputs
    const spRole = document.getElementById("sp-role");
    const spSkills = document.getElementById("sp-skills");
    const spCompany = document.getElementById("sp-company");
    const spExtra = document.getElementById("sp-extra");
    const spColleges = document.getElementById("sp-colleges");
    const spGradFrom = document.getElementById("sp-grad-from");
    const spGradTo = document.getElementById("sp-grad-to");
    const spUsRegion = document.getElementById("sp-us-region");
    const spCustomLocation = document.getElementById("sp-custom-location");
    const spDeg1 = document.getElementById("sp-deg-1");
    const spDeg2 = document.getElementById("sp-deg-2");
    const spDeg3 = document.getElementById("sp-deg-3");
    const spOpenWork = document.getElementById("sp-open-work");
    const spQueryPreview = document.getElementById("sp-query-preview");
    const btnSpOpen = document.getElementById("btn-sp-open");
    const btnSpScan = document.getElementById("btn-sp-scan");
    const btnSpCopy = document.getElementById("btn-sp-copy");

    // Posts inputs
    const postRole = document.getElementById("post-role");
    const postSkills = document.getElementById("post-skills");
    const postWorkType = document.getElementById("post-work-type");
    const postExpLevel = document.getElementById("post-exp-level");
    const postUsRegion = document.getElementById("post-us-region");
    const postCustomRegion = document.getElementById("post-custom-region");
    const postDatePosted = document.getElementById("post-date-posted");
    const postSortBy = document.getElementById("post-sort-by");
    const postQueryPreview = document.getElementById("post-query-preview");
    const btnPostOpen = document.getElementById("btn-post-open");
    const btnPostCopy = document.getElementById("btn-post-copy");

    let activeIntentChip = "hiring";

    function quoteOrGroup(items) {
      const clean = items.map((s) => s.trim()).filter(Boolean);
      if (clean.length === 0) return "";
      if (clean.length === 1) return clean[0].includes(" ") ? `"${clean[0]}"` : clean[0];
      return `(${clean.map((x) => (x.includes(" ") ? `"${x}"` : x)).join(" OR ")})`;
    }

    function buildPeopleSearch() {
      const parts = [];
      const roleVal = (spRole.value || "").trim();
      if (roleVal) parts.push(roleVal.includes(" ") ? `"${roleVal}"` : roleVal);

      const skills = (spSkills.value || "").split(",").map((s) => s.trim()).filter(Boolean);
      if (skills.length > 0) parts.push(skills.map((s) => (s.includes(" ") ? `"${s}"` : s)).join(" AND "));

      const companyVal = (spCompany.value || "").trim();
      if (companyVal) parts.push(companyVal.includes(" ") ? `"${companyVal}"` : companyVal);

      const colleges = (spColleges.value || "")
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (colleges.length > 0) parts.push(quoteOrGroup(colleges));

      const fromYr = parseInt(spGradFrom.value, 10);
      const toYr = parseInt(spGradTo.value, 10);
      if (!isNaN(fromYr) || !isNaN(toYr)) {
        const start = !isNaN(fromYr) ? fromYr : toYr;
        const end = !isNaN(toYr) ? toYr : fromYr;
        const lo = Math.min(start, end);
        const hi = Math.max(start, end);
        const years = [];
        for (let y = lo; y <= Math.min(hi, lo + 15); y++) {
          years.push(`"${y}"`);
        }
        if (years.length > 0) parts.push(`(${years.join(" OR ")})`);
      }

      if (spOpenWork && spOpenWork.checked) {
        parts.push(`("Open to work" OR "seeking opportunities")`);
      }

      const extraVal = (spExtra.value || "").trim();
      if (extraVal) parts.push(extraVal);

      const regionVal = spUsRegion ? spUsRegion.value : "";
      if (regionVal === "remote") parts.push(`"Remote"`);

      const customLoc = (spCustomLocation.value || "").trim();
      if (customLoc) parts.push(customLoc.includes(" ") ? `"${customLoc}"` : customLoc);

      const keywords = parts.join(" ");
      const params = new URLSearchParams();
      if (keywords) params.set("keywords", keywords);
      params.set("origin", "FACETED_SEARCH");

      if (regionVal && regionVal !== "remote") {
        params.set("geoUrn", `["${regionVal}"]`);
      }

      const degrees = [];
      if (spDeg1 && spDeg1.checked) degrees.push(`"F"`);
      if (spDeg2 && spDeg2.checked) degrees.push(`"S"`);
      if (spDeg3 && spDeg3.checked) degrees.push(`"O"`);
      if (degrees.length > 0 && degrees.length < 3) {
        params.set("network", `[${degrees.join(",")}]`);
      }

      const url = `https://www.linkedin.com/search/results/people/?${params.toString()}`;
      if (spQueryPreview) {
        spQueryPreview.textContent = keywords || "(Set role, college, class range, or location)";
      }
      return url;
    }

    function buildPostsSearch() {
      const parts = [];
      if (activeIntentChip) {
        parts.push(activeIntentChip.includes(" ") ? `"${activeIntentChip}"` : activeIntentChip);
      }

      const roleVal = (postRole.value || "").trim();
      if (roleVal) parts.push(roleVal.includes(" ") ? `"${roleVal}"` : roleVal);

      const skills = (postSkills.value || "").split(",").map((s) => s.trim()).filter(Boolean);
      if (skills.length > 0) parts.push(skills.map((s) => (s.includes(" ") ? `"${s}"` : s)).join(" AND "));

      const workType = postWorkType ? postWorkType.value : "";
      if (workType) parts.push(`"${workType}"`);

      const expLevel = postExpLevel ? postExpLevel.value : "";
      if (expLevel) parts.push(`"${expLevel}"`);

      const usRegion = postUsRegion ? postUsRegion.value : "";
      if (usRegion) {
        parts.push(usRegion.includes(" OR ") ? `(${usRegion})` : `"${usRegion}"`);
      }

      const customReg = (postCustomRegion.value || "").trim();
      if (customReg) parts.push(customReg.includes(" ") ? `"${customReg}"` : customReg);

      const keywords = parts.join(" ");
      const params = new URLSearchParams();
      if (keywords) params.set("keywords", keywords);
      params.set("origin", "FACETED_SEARCH");

      if (postDatePosted && postDatePosted.value) {
        params.set("datePosted", `"${postDatePosted.value}"`);
      }
      if (postSortBy && postSortBy.value) {
        params.set("sortBy", `"${postSortBy.value}"`);
      }

      const url = `https://www.linkedin.com/search/results/content/?${params.toString()}`;
      if (postQueryPreview) {
        postQueryPreview.textContent = keywords || "(Set hiring intent, role, or US region)";
      }
      return url;
    }

    function setSearchMode(mode) {
      const isPeople = mode === "people";
      btnModePeople.classList.toggle("active", isPeople);
      btnModePosts.classList.toggle("active", !isPeople);
      peoplePanel.classList.toggle("hidden", !isPeople);
      postsPanel.classList.toggle("hidden", isPeople);
    }

    btnModePeople.addEventListener("click", () => setSearchMode("people"));
    btnModePosts.addEventListener("click", () => setSearchMode("posts"));

    document.querySelectorAll("#people-role-chips .search-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        document.querySelectorAll("#people-role-chips .search-chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        spRole.value = chip.getAttribute("data-value") || "";
        buildPeopleSearch();
      });
    });

    document.querySelectorAll("#posts-intent-chips .search-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        document.querySelectorAll("#posts-intent-chips .search-chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        activeIntentChip = chip.getAttribute("data-value") || "hiring";
        buildPostsSearch();
      });
    });

    [spRole, spSkills, spCompany, spExtra, spColleges, spGradFrom, spGradTo, spUsRegion, spCustomLocation, spDeg1, spDeg2, spDeg3, spOpenWork]
      .filter(Boolean)
      .forEach((el) => {
        el.addEventListener("input", buildPeopleSearch);
        el.addEventListener("change", buildPeopleSearch);
      });

    [postRole, postSkills, postWorkType, postExpLevel, postUsRegion, postCustomRegion, postDatePosted, postSortBy]
      .filter(Boolean)
      .forEach((el) => {
        el.addEventListener("input", buildPostsSearch);
        el.addEventListener("change", buildPostsSearch);
      });

    const btnSlidePrev = document.getElementById("btn-slide-prev");
    const btnSlideNext = document.getElementById("btn-slide-next");
    const sliderSlideTitle = document.getElementById("slider-slide-title");
    const sliderDots = document.querySelectorAll(".slider-dot");
    const searchSlide1 = document.getElementById("search-slide-1");
    const searchSlide2 = document.getElementById("search-slide-2");

    const spProgressRingFill = document.getElementById("sp-progress-ring-fill");
    const spRingCount = document.getElementById("sp-ring-count");
    const spRingPct = document.getElementById("sp-ring-pct");
    const spSkipCount = document.getElementById("sp-skip-count");
    const spCustomNote = document.getElementById("sp-custom-note");
    const spNoteCharCount = document.getElementById("sp-note-char-count");
    const spNoteTypingIndicator = document.getElementById("sp-note-typing-indicator");
    const btnSpInsertName = document.getElementById("btn-sp-insert-name");
    const chkSpSendWithNote = document.getElementById("chk-sp-send-with-note");

    function syncSpNoteUI(val) {
      const text = typeof val === "string" ? val : "";
      if (spCustomNote && document.activeElement !== spCustomNote && spCustomNote.value !== text) {
        spCustomNote.value = text;
      }
      if (spNoteCharCount) {
        spNoteCharCount.textContent = `${text.length} / 300`;
        spNoteCharCount.classList.toggle("near-limit", text.length > 200);
      }
    }

    chrome.storage.local.get(["customConnectNote"], (res) => {
      syncSpNoteUI(typeof res.customConnectNote === "string" ? res.customConnectNote : customNote);
    });

    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === "local" && changes.customConnectNote !== undefined) {
        syncSpNoteUI(
          typeof changes.customConnectNote.newValue === "string"
            ? changes.customConnectNote.newValue
            : DEFAULT_CONNECT_NOTE
        );
      }
    });

    if (spCustomNote) {
      spCustomNote.addEventListener("input", () => {
        customNote = spCustomNote.value;
        chrome.storage.local.set({ customConnectNote: customNote });
        syncSpNoteUI(customNote);
        updateCapAndNoteUI();
        triggerTypingAnimation(spCustomNote, spNoteTypingIndicator);
      });
    }

    if (btnSpInsertName && spCustomNote) {
      btnSpInsertName.addEventListener("click", () => {
        const token = "{name}";
        const start = spCustomNote.selectionStart ?? spCustomNote.value.length;
        const end = spCustomNote.selectionEnd ?? spCustomNote.value.length;
        const nextVal = (spCustomNote.value.slice(0, start) + token + spCustomNote.value.slice(end)).slice(0, 300);
        spCustomNote.value = nextVal;
        customNote = nextVal;
        spCustomNote.focus();
        const newPos = Math.min(start + token.length, nextVal.length);
        spCustomNote.setSelectionRange(newPos, newPos);
        chrome.storage.local.set({ customConnectNote: customNote });
        syncSpNoteUI(customNote);
        updateCapAndNoteUI();
      });
    }

    const spRunCapInput = document.getElementById("sp-run-cap");
    const chkSpAutoNextPage = document.getElementById("chk-sp-auto-next-page");
    const spRunCounterChip = document.getElementById("sp-run-counter-chip");

    const btnSpAutoConnect = document.getElementById("btn-sp-auto-connect");
    const btnSpPauseConnect = document.getElementById("btn-sp-pause-connect");
    const btnSpStopConnect = document.getElementById("btn-sp-stop-connect");
    const spAutoConnectStatus = document.getElementById("sp-auto-connect-status");

    let activeSlideIndex = 0;
    let searchRunCap = 15;
    let searchRunSent = 0;
    let isSearchPaused = false;
    let activeSearchTabId = null;

    const RING_CIRCUMFERENCE = 2 * Math.PI * 50; // r = 50 -> 314.16

    function setSearchSlide(idx) {
      activeSlideIndex = ((idx % 2) + 2) % 2;
      if (searchSlide1) searchSlide1.classList.toggle("active", activeSlideIndex === 0);
      if (searchSlide2) searchSlide2.classList.toggle("active", activeSlideIndex === 1);
      if (sliderSlideTitle) {
        sliderSlideTitle.textContent = activeSlideIndex === 0 ? "Auto Connect" : "Search Filters";
      }
      sliderDots.forEach((dot, i) => dot.classList.toggle("active", i === activeSlideIndex));
    }

    if (btnSlidePrev) btnSlidePrev.addEventListener("click", () => setSearchSlide(activeSlideIndex - 1));
    if (btnSlideNext) btnSlideNext.addEventListener("click", () => setSearchSlide(activeSlideIndex + 1));
    sliderDots.forEach((dot) => {
      dot.addEventListener("click", () => {
        const idx = parseInt(dot.getAttribute("data-slide"), 10) || 0;
        setSearchSlide(idx);
      });
    });

    function updateProgressRing(sent, cap) {
      const safeCap = Math.max(1, cap || 15);
      const safeSent = Math.max(0, sent || 0);
      const pct = Math.min(100, Math.round((safeSent / safeCap) * 100));
      if (spProgressRingFill) {
        const offset = RING_CIRCUMFERENCE - (pct / 100) * RING_CIRCUMFERENCE;
        spProgressRingFill.style.strokeDasharray = `${RING_CIRCUMFERENCE}`;
        spProgressRingFill.style.strokeDashoffset = `${offset}`;
      }
      if (spRingCount) spRingCount.textContent = `${safeSent}`;
      if (spRingPct) spRingPct.textContent = `${pct}%`;
      if (spRunCounterChip) spRunCounterChip.textContent = `${safeSent} / ${safeCap}`;
    }

    if (spRunCapInput) {
      chrome.storage.local.get(["searchRunCap"], (res) => {
        if (res && typeof res.searchRunCap === "number") {
          searchRunCap = normalizePositiveInt(res.searchRunCap, 15, 1, 50);
          spRunCapInput.value = searchRunCap;
        }
        updateProgressRing(searchRunSent, searchRunCap);
      });
      spRunCapInput.addEventListener("input", () => {
        const val = parseInt(spRunCapInput.value, 10);
        if (!isNaN(val)) {
          searchRunCap = Math.min(50, Math.max(1, val));
          chrome.storage.local.set({ searchRunCap: searchRunCap });
          updateProgressRing(searchRunSent, searchRunCap);
        }
      });
      spRunCapInput.addEventListener("blur", () => {
        searchRunCap = normalizePositiveInt(spRunCapInput.value, 15, 1, 50);
        spRunCapInput.value = searchRunCap;
        chrome.storage.local.set({ searchRunCap: searchRunCap });
        updateProgressRing(searchRunSent, searchRunCap);
      });
    }

    function setSearchConnectStatus(msg, level = "ok") {
      if (!spAutoConnectStatus) return;
      if (!msg) {
        spAutoConnectStatus.classList.add("hidden");
        spAutoConnectStatus.textContent = "";
        spAutoConnectStatus.className = "review-connect-status hidden";
      } else {
        spAutoConnectStatus.textContent = msg;
        spAutoConnectStatus.className = `review-connect-status status-${level}`;
      }
    }

    function setSearchConnectBusy(busy) {
      if (btnSpAutoConnect) btnSpAutoConnect.disabled = busy;
      if (btnSpPauseConnect) {
        btnSpPauseConnect.disabled = !busy;
        if (!busy) {
          isSearchPaused = false;
          btnSpPauseConnect.textContent = "⏸ Pause";
        }
      }
      if (btnSpStopConnect) btnSpStopConnect.disabled = !busy;
      if (spRunCapInput) spRunCapInput.disabled = busy;
    }

    chrome.runtime.onMessage.addListener((msg) => {
      if (!msg || msg.action !== "SEARCH_CONNECT_PROGRESS") return;
      searchRunSent = msg.sentInRun || 0;
      updateProgressRing(searchRunSent, searchRunCap);
      if (spSkipCount && typeof msg.skippedInRun === "number") {
        spSkipCount.textContent = `${msg.skippedInRun}`;
      }

      if (!msg.done) {
        setSearchConnectStatus(
          `⏳ Sent ${searchRunSent}/${searchRunCap} — ${msg.personName}...`,
          "warn"
        );
      } else {
        setSearchConnectBusy(false);
        if (msg.stoppedByCap) {
          setSearchConnectStatus(msg.message || "Limit reached — locked.", "warn");
          updateLockTimerUI();
        } else if (msg.aborted) {
          setSearchConnectStatus(`⏹ Stopped. Sent ${searchRunSent} request(s).`, "warn");
        } else {
          setSearchConnectStatus(`✅ Done! Sent ${searchRunSent} connection request(s).`, "ok");
        }
      }
    });

    if (btnSpAutoConnect) {
      btnSpAutoConnect.addEventListener("click", () => {
        const withNote = chkSpSendWithNote ? chkSpSendWithNote.checked : true;
        if (openLockUntil > Date.now()) {
          const remainingText = formatRemainingTime(openLockUntil - Date.now());
          const lockMsg = `🔒 Locked for ${remainingText}. Enter emergency password in Settings to unlock.`;
          setSearchConnectStatus(lockMsg, "warn");
          showToast(lockMsg);
          return;
        }
        if (requestCap > 0 && requestsSentCount >= requestCap) {
          if (openLockMinutes > 0) {
            openLockUntil = Date.now() + openLockMinutes * 60 * 1000;
            chrome.storage.local.set({ openLockUntil: openLockUntil });
            updateLockTimerUI();
          }
          setSearchConnectStatus(`Request cap reached (${requestsSentCount}/${requestCap}).`, "warn");
          return;
        }
        const noteText = spCustomNote ? spCustomNote.value.trim() : (customConnectNote.value || "").trim();
        if (withNote && !noteText) {
          setSearchConnectStatus("Please write a custom note first or uncheck 'Send with note'.", "err");
          if (spCustomNote) spCustomNote.focus();
          return;
        }

        getActiveTab((tab) => {
          if (!tab || !tab.url || !tab.url.includes("linkedin.com/search/results/people")) {
            showToast("Open a LinkedIn People Search results page first!");
            setSearchConnectStatus("Open a LinkedIn People Search page first.", "err");
            return;
          }
          activeSearchTabId = tab.id;
          searchRunSent = 0;
          isSearchPaused = false;
          if (spSkipCount) spSkipCount.textContent = "0";
          updateProgressRing(0, searchRunCap);
          setSearchConnectBusy(true);
          setSearchConnectStatus(
            withNote ? `⏳ Starting with note (0/${searchRunCap})...` : `⏳ Starting without note (0/${searchRunCap})...`,
            "warn"
          );

          ensureContentScriptInjected(tab.id, () => {
            const autoNextPage = chkSpAutoNextPage ? chkSpAutoNextPage.checked : true;
            chrome.tabs.sendMessage(
              tab.id,
              {
                action: "SEND_SEARCH_RESULTS_ONE_BY_ONE",
                note: noteText,
                withNote: withNote,
                runCap: searchRunCap,
                autoNextPage
              },
              (res) => {
                setSearchConnectBusy(false);
                if (chrome.runtime.lastError) {
                  setSearchConnectStatus("Refresh LinkedIn search tab (F5) and retry.", "err");
                  return;
                }
                if (res && !res.success && res.message) {
                  setSearchConnectStatus(res.message, "warn");
                }
              }
            );
          });
        });
      });
    }

    if (btnSpPauseConnect) {
      btnSpPauseConnect.addEventListener("click", () => {
        if (!activeSearchTabId) return;
        isSearchPaused = !isSearchPaused;
        chrome.tabs.sendMessage(activeSearchTabId, {
          action: isSearchPaused ? "PAUSE_SEARCH_CONNECT" : "RESUME_SEARCH_CONNECT"
        });
        btnSpPauseConnect.textContent = isSearchPaused ? "▶ Resume" : "⏸ Pause";
        setSearchConnectStatus(
          isSearchPaused
            ? `⏸ Paused at ${searchRunSent}/${searchRunCap}.`
            : `▶ Resuming (${searchRunSent}/${searchRunCap})...`,
          "warn"
        );
      });
    }

    if (btnSpStopConnect) {
      btnSpStopConnect.addEventListener("click", () => {
        if (activeSearchTabId) {
          chrome.tabs.sendMessage(activeSearchTabId, { action: "STOP_SEARCH_CONNECT" });
        }
        setSearchConnectBusy(false);
        setSearchConnectStatus("⏹ Stopping after current request...", "warn");
      });
    }

    btnSpOpen.addEventListener("click", () => openInCurrentTab(buildPeopleSearch()));
    btnSpCopy.addEventListener("click", () => copyToClipboard(buildPeopleSearch(), "Copied Profile Search URL!"));

    btnSpScan.addEventListener("click", () => {
      getActiveTab((tab) => {
        if (!tab || !tab.url || !tab.url.includes("linkedin.com")) {
          showToast("Open a LinkedIn Search Results tab first!");
          return;
        }
        ensureContentScriptInjected(tab.id, () => {
          chrome.tabs.sendMessage(tab.id, { action: "EXTRACT_SEARCH_PROFILES" }, (res) => {
            if (chrome.runtime.lastError || !res || !Array.isArray(res.profiles)) {
              showToast("Refresh LinkedIn search tab (F5) and try again.");
              return;
            }
            if (res.profiles.length === 0) {
              showToast("No profile results found on this page.");
              return;
            }
            currentProfiles = res.profiles;
            activeReviewIndex = 0;
            activePostUrl = tab.url;
            chrome.storage.local.set(
              { extractedProfiles: currentProfiles, activeReviewIndex: 0, activePostUrl: tab.url },
              () => {
                updateReviewerUI();
                renderProfiles(getFilteredProfiles());
                switchTab("extract");
                showToast(`Imported ${res.profiles.length} profiles from search!`);
              }
            );
          });
        });
      });
    });

    btnPostOpen.addEventListener("click", () => openInCurrentTab(buildPostsSearch()));
    btnPostCopy.addEventListener("click", () => copyToClipboard(buildPostsSearch(), "Copied Hiring Posts URL!"));

    if (btnSearchReset) {
      btnSearchReset.addEventListener("click", () => {
        [spRole, spSkills, spCompany, spExtra, spColleges, spGradFrom, spGradTo, spCustomLocation, postRole, postSkills, postCustomRegion]
          .filter(Boolean)
          .forEach((el) => (el.value = ""));
        if (spUsRegion) spUsRegion.value = "103644278";
        if (postUsRegion) postUsRegion.value = "United States";
        if (postDatePosted) postDatePosted.value = "past-week";
        if (postSortBy) postSortBy.value = "date_posted";
        if (postWorkType) postWorkType.value = "";
        if (postExpLevel) postExpLevel.value = "";
        if (spOpenWork) spOpenWork.checked = false;
        document.querySelectorAll("#people-role-chips .search-chip").forEach((c) => c.classList.remove("active"));
        buildPeopleSearch();
        buildPostsSearch();
        showToast("Search filters cleared.");
      });
    }

    buildPeopleSearch();
    buildPostsSearch();
  })();

  // ==========================================
  // AUTO OPEN, MATCH & CONNECT (EXTRACTED / SEARCH IDs)
  // ==========================================
  (function initAutoMatchRunner() {
    const amEduFromMonth = document.getElementById("am-edu-from-month");
    const amEduFrom = document.getElementById("am-edu-from");
    const amEduToMonth = document.getElementById("am-edu-to-month");
    const amEduTo = document.getElementById("am-edu-to");
    const btnAmStart = document.getElementById("btn-am-start");
    const btnAmStop = document.getElementById("btn-am-stop");
    const amStatus = document.getElementById("am-status");

    if (!btnAmStart || !btnAmStop) return;

    let isAutoMatchRunning = false;
    let abortAutoMatch = false;

    function setAmStatus(msg, level = "ok") {
      if (!amStatus) return;
      if (!msg) {
        amStatus.classList.add("hidden");
        amStatus.textContent = "";
        amStatus.className = "review-connect-status hidden";
      } else {
        amStatus.textContent = msg;
        amStatus.className = `review-connect-status status-${level}`;
      }
    }

    function setAmBusy(busy) {
      isAutoMatchRunning = busy;
      btnAmStart.classList.toggle("hidden", busy);
      btnAmStop.classList.toggle("hidden", !busy);
      if (amEduFromMonth) amEduFromMonth.disabled = busy;
      if (amEduFrom) amEduFrom.disabled = busy;
      if (amEduToMonth) amEduToMonth.disabled = busy;
      if (amEduTo) amEduTo.disabled = busy;
    }

    function openTabAndWait(tabId, url) {
      return new Promise((resolve) => {
        const listener = (updatedTabId, changeInfo) => {
          if (updatedTabId === tabId && changeInfo.status === "complete") {
            chrome.tabs.onUpdated.removeListener(listener);
            setTimeout(() => resolve(true), 1400);
          }
        };
        chrome.tabs.onUpdated.addListener(listener);
        chrome.tabs.update(tabId, { url }, () => {
          if (chrome.runtime.lastError) {
            chrome.tabs.onUpdated.removeListener(listener);
            resolve(false);
          }
        });
      });
    }

    function evaluateTabProfile(tabId, options) {
      return new Promise((resolve) => {
        ensureContentScriptInjected(tabId, () => {
          chrome.tabs.sendMessage(
            tabId,
            { action: "EVALUATE_AND_ACT_PROFILE", options },
            (res) => {
              if (chrome.runtime.lastError) {
                resolve({ success: false, action: "error", message: chrome.runtime.lastError.message });
              } else {
                resolve(res || { success: false, action: "error" });
              }
            }
          );
        });
      });
    }

    btnAmStop.addEventListener("click", () => {
      abortAutoMatch = true;
      setAmStatus("⏹ Stopping after current profile...", "warn");
    });

    btnAmStart.addEventListener("click", async () => {
      if (isAutoMatchRunning) return;
      if (!currentProfiles || currentProfiles.length === 0) {
        showToast("No extracted IDs! Scan a search page or post first.");
        return;
      }

      const noteText = (customConnectNote.value || "").trim();
      if (globalSendWithNote && !noteText) {
        setAmStatus("Write a custom note in Settings or switch to Without Note.", "err");
        return;
      }

      const eduFromMonth = parseInt(amEduFromMonth ? amEduFromMonth.value : "1", 10) || 1;
      const eduFrom = parseInt(amEduFrom ? amEduFrom.value : "2024", 10) || 2024;
      const eduToMonth = parseInt(amEduToMonth ? amEduToMonth.value : "12", 10) || 12;
      const eduTo = parseInt(amEduTo ? amEduTo.value : "2027", 10) || 2027;

      const targetTab = await new Promise((resolve) => getActiveTab(resolve));
      if (!targetTab || !targetTab.id) {
        showToast("No active browser tab found.");
        return;
      }

      abortAutoMatch = false;
      setAmBusy(true);

      let sentCount = 0;
      let savedCount = 0;
      let skippedCount = 0;

      for (let i = activeReviewIndex; i < currentProfiles.length; i++) {
        if (abortAutoMatch) break;
        if (!canOpenAnotherProfile()) break;
        if (requestCap > 0 && requestsSentCount >= requestCap) {
          setAmStatus(`🔒 Request limit (${requestsSentCount}/${requestCap}) reached.`, "warn");
          break;
        }

        activeReviewIndex = i;
        const prof = currentProfiles[i];
        if (!prof || !prof.profileUrl) continue;

        updateReviewerUI();
        setAmStatus(`🌐 Opening ${i + 1}/${currentProfiles.length}: ${prof.name || prof.id}...`, "warn");

        const loaded = await openTabAndWait(targetTab.id, prof.profileUrl);
        if (!loaded || abortAutoMatch) break;

        recordProfileOpened();
        prof.viewed = true;

        setAmStatus(`🔍 Checking Location, Edu (${eduFromMonth}/${eduFrom}-${eduToMonth}/${eduTo}) & Featured...`, "warn");
        const res = await evaluateTabProfile(targetTab.id, {
          eduFrom,
          eduFromMonth,
          eduTo,
          eduToMonth,
          note: noteText,
          withNote: globalSendWithNote
        });

        if (res && res.action === "connected") {
          sentCount++;
          requestsSentCount++;
          const reqUpdates = { requestsSentCount };
          if (
            lockOnRequestCap &&
            requestCap > 0 &&
            requestsSentCount >= requestCap &&
            openLockMinutes > 0 &&
            openLockUntil <= Date.now()
          ) {
            openLockUntil = Date.now() + openLockMinutes * 60 * 1000;
            reqUpdates.openLockUntil = openLockUntil;
          }
          chrome.storage.local.set(reqUpdates);
          prof.connectionStatus = "sent";
          if (res.contactInfo) {
            if (res.contactInfo.phoneNumber) prof.phoneNumber = res.contactInfo.phoneNumber;
            if (res.contactInfo.portfolioUrl) prof.portfolioUrl = res.contactInfo.portfolioUrl;
            if (upsertSavedContact(res.contactInfo, prof.name)) savedCount++;
          }
          updateCapAndNoteUI();
          updateLockTimerUI();
          setAmStatus(`✅ Sent to ${prof.name || prof.id} (Edu: ${res.latestEndYear})`, "ok");
        } else if (res && res.action === "saved_portfolio") {
          if (res.contactInfo && upsertSavedContact(res.contactInfo, prof.name)) {
            savedCount++;
          }
          skippedCount++;
          setAmStatus(`💾 Saved portfolio for ${prof.name || prof.id} (Edu: ${res.latestEndYear ?? "N/A"})`, "ok");
        } else {
          skippedCount++;
          setAmStatus(`⏭️ ${res && res.message ? res.message : "Skipped"}`, "warn");
        }

        saveProfilesAndSyncHistory({ activeReviewIndex: i });
        const nextDelayMs = res && res.action === "connected" ? 2000 : 1000;
        await new Promise((r) => setTimeout(r, nextDelayMs));
      }

      setAmBusy(false);
      setAmStatus(
        `Done! Sent: ${sentCount} | Saved: ${savedCount} | Skipped: ${skippedCount}`,
        "ok"
      );
    });
  })();
});
