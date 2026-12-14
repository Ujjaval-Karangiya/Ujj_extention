// popup.js - Chrome Side Panel Controller for LinkedIn Comment ID Extractor & 1-by-1 Reviewer

document.addEventListener("DOMContentLoaded", () => {
  // Navigation Tabs (Profiles, All, Saved, History)
  const tabExtractBtn = document.getElementById("tab-extract-btn");
  const tabListBtn = document.getElementById("tab-list-btn");
  const tabListCount = document.getElementById("tab-list-count");
  const tabContactsBtn = document.getElementById("tab-contacts-btn");
  const tabContactsCount = document.getElementById("tab-contacts-count");
  const tabHistoryBtn = document.getElementById("tab-history-btn");

  const extractView = document.getElementById("extract-view");
  const listView = document.getElementById("list-view");
  const contactsView = document.getElementById("contacts-view");
  const historyView = document.getElementById("history-view");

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
  const listConnectStatus = document.getElementById("list-connect-status");

  // Connection Cap & Custom Note Elements
  const btnResetCaps = document.getElementById("btn-reset-caps");
  const inputRequestCap = document.getElementById("input-request-cap");
  const sentCounterLabel = document.getElementById("sent-counter-label");
  const inputOpenCap = document.getElementById("input-open-cap");
  const openCounterLabel = document.getElementById("open-counter-label");
  const customConnectNote = document.getElementById("custom-connect-note");
  const noteCharCount = document.getElementById("note-char-count");
  const btnInsertNameToken = document.getElementById("btn-insert-name-token");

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
  let requestCap = 20;
  let requestsSentCount = 0;
  let openCap = 0;
  let profilesOpenedCount = 0;
  let customNote = DEFAULT_CONNECT_NOTE;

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
        requestCap = normalizePositiveInt(changes.requestCap.newValue, 20, 1, 500);
        updateCapAndNoteUI();
      }
      if (changes.requestsSentCount !== undefined) {
        requestsSentCount = Math.max(0, parseInt(changes.requestsSentCount.newValue, 10) || 0);
        updateCapAndNoteUI();
      }
      if (changes.openCap !== undefined) {
        openCap = normalizePositiveInt(changes.openCap.newValue, 0, 0, 1000);
        updateCapAndNoteUI();
      }
      if (changes.profilesOpenedCount !== undefined) {
        profilesOpenedCount = Math.max(0, parseInt(changes.profilesOpenedCount.newValue, 10) || 0);
        updateCapAndNoteUI();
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

  function switchTab(tab) {
    [tabExtractBtn, tabListBtn, tabContactsBtn, tabHistoryBtn].forEach((btn) =>
      btn.classList.remove("active")
    );
    [extractView, listView, contactsView, historyView].forEach((v) => v.classList.remove("active"));

    if (tab === "extract") {
      tabExtractBtn.classList.add("active");
      extractView.classList.add("active");
    } else if (tab === "list") {
      tabListBtn.classList.add("active");
      listView.classList.add("active");
    } else if (tab === "contacts") {
      tabContactsBtn.classList.add("active");
      contactsView.classList.add("active");
    } else if (tab === "history") {
      tabHistoryBtn.classList.add("active");
      historyView.classList.add("active");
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
        "customConnectNote",
        "savedContacts"
      ],
      (res) => {
        currentProfiles = res.extractedProfiles || [];
        savedContacts = res.savedContacts || [];
        activeReviewIndex = typeof res.activeReviewIndex === "number" ? res.activeReviewIndex : 0;
        activeSessionId = res.activeSessionId || null;
        activePostUrl = res.activePostUrl || "";
        requestCap = normalizePositiveInt(res.requestCap, 20, 1, 500);
        requestsSentCount = Math.max(0, parseInt(res.requestsSentCount, 10) || 0);
        openCap = normalizePositiveInt(res.openCap, 0, 0, 1000);
        profilesOpenedCount = Math.max(0, parseInt(res.profilesOpenedCount, 10) || 0);
        customNote =
          typeof res.customConnectNote === "string" ? res.customConnectNote : DEFAULT_CONNECT_NOTE;

        if (res.customConnectNote === undefined) {
          chrome.storage.local.set({ customConnectNote: customNote });
        }

        updateCapAndNoteUI();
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

  function canOpenAnotherProfile() {
    if (openCap > 0 && profilesOpenedCount >= openCap) {
      const msg = `Profile Open Cap reached (${profilesOpenedCount}/${openCap}). Increase Open Cap or click Reset.`;
      setConnectStatus(msg, "warn");
      showToast(msg);
      return false;
    }
    return true;
  }

  function recordProfileOpened() {
    profilesOpenedCount++;
    chrome.storage.local.set({ profilesOpenedCount: profilesOpenedCount });
    updateCapAndNoteUI();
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
    openCap = normalizePositiveInt(inputOpenCap.value, 0, 0, 1000);
    inputOpenCap.value = openCap;
    chrome.storage.local.set({ openCap: openCap });
    updateCapAndNoteUI();
  });

  customConnectNote.addEventListener("input", () => {
    customNote = customConnectNote.value;
    chrome.storage.local.set({ customConnectNote: customNote });
    updateCapAndNoteUI();
  });

  btnInsertNameToken.addEventListener("click", () => {
    const token = "{name}";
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
  });

  btnResetCaps.addEventListener("click", () => {
    requestsSentCount = 0;
    profilesOpenedCount = 0;
    chrome.storage.local.set({ requestsSentCount: 0, profilesOpenedCount: 0 }, () => {
      updateCapAndNoteUI();
      setConnectStatus("", "ok");
      showToast("Session counters reset!");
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
    const noteText = (customConnectNote.value || "").trim();
    if (!noteText) {
      setConnectStatus("Please write a custom note first — all requests must send with a note.", "err");
      showToast("Custom note is required! Write it in Profiles tab.");
      return null;
    }
    if (requestCap > 0 && requestsSentCount >= requestCap) {
      const capMsg = `Request cap reached (${requestsSentCount}/${requestCap}). Increase cap or Reset.`;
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

  function upsertSavedContact(contactInfo, fallbackName = "") {
    if (!contactInfo || !contactInfo.linkedinId) return false;
    const phoneNumber = (contactInfo.phoneNumber || "").trim();
    const portfolioUrl = (contactInfo.portfolioUrl || "").trim();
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
        { action: "SEND_CONNECTION_REQUEST", note: noteText },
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
            chrome.storage.local.set({ requestsSentCount: requestsSentCount });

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

      li.innerHTML = `
        <div class="contact-card-header">
          <div class="contact-card-title">
            <span class="contact-card-name" title="${escapeHtml(contact.name || contact.linkedinId)}">${escapeHtml(contact.name || contact.linkedinId)}</span>
            <span class="id-chip" title="Click to copy LinkedIn ID">@${escapeHtml(contact.linkedinId)}</span>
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
        ${contact.portfolioUrl
          ? `<div class="contact-detail-row">
                <span>🌐</span>
                <a class="contact-detail-value contact-detail-link" href="${escapeHtml(contact.portfolioUrl.split(",")[0].trim())}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(contact.portfolioUrl)}">${escapeHtml(contact.portfolioUrl)}</a>
                <button class="btn-text btn-copy-portfolio" title="Copy portfolio URL">Copy</button>
              </div>`
          : ""
        }
        ${formattedDate ? `<div class="contact-card-meta">Saved ${escapeHtml(formattedDate)}</div>` : ""}
      `;

      li.querySelector(".id-chip").addEventListener("click", () => {
        copyToClipboard(contact.linkedinId, `Copied ID: ${contact.linkedinId}`);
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

      const copyPortBtn = li.querySelector(".btn-copy-portfolio");
      if (copyPortBtn) {
        copyPortBtn.addEventListener("click", () => {
          copyToClipboard(contact.portfolioUrl, `Copied portfolio: ${contact.portfolioUrl}`);
        });
      }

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
});
