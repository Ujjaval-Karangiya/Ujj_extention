// content.js - LinkedIn Comment ID Extractor & 1-by-1 Reviewer

(function () {
  console.log("%c[LinkedIn Extractor]%c Script injected & active.", "color: #0a66c2; font-weight: bold;", "");

  let isExtracting = false;
  let abortExtraction = false;

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const NON_PROFILE_SLUGS = new Set([
    "feed", "jobs", "mynetwork", "messaging", "notifications", "me", "recent",
    "search", "learning", "in", "pub", "company", "school", "showcase", "groups",
    "events", "pulse", "help", "post", "posts", "detail", "analytics", "newsletters",
    "salary", "services", "settings", "premium", "checkpoint", "authwall"
  ]);

  function extractIdFromUrl(url) {
    if (!url || typeof url !== "string") return null;
    try {
      const match = url.match(/\/in\/([^\/\?#&]+)/i);
      if (match && match[1]) {
        let cleanId = decodeURIComponent(match[1]).replace(/\/+$/, "").trim();
        if (cleanId && !NON_PROFILE_SLUGS.has(cleanId.toLowerCase())) {
          return cleanId;
        }
      }
    } catch (e) { }
    return null;
  }

  function cleanProfileUrl(id) {
    return `https://www.linkedin.com/in/${id}/`;
  }

  // ==========================================
  // POST COMMENTS EXTRACTION ENGINE
  // ==========================================
  async function ensureCommentsAreOpened() {
    // 1. Check if comments or comment elements already exist on page
    const existingComments = document.querySelectorAll(
      "article[class*='comment'], div[class*='comments-comment-item'], [data-test-comment-item], .comments-comments-list, [class*='comments-container'], form[class*='comments-comment-box'], div.comments-comment-texteditor"
    );
    if (existingComments.length > 0) {
      console.log("[LinkedIn Extractor] Comments section is already open/visible.");
      return true;
    }

    // 2. If on dedicated post URL, comments will load directly without toggling
    const isDedicatedPost =
      window.location.href.includes("/feed/update/") ||
      window.location.href.includes("/posts/") ||
      window.location.href.includes("/pulse/");
    if (isDedicatedPost) {
      console.log("[LinkedIn Extractor] On dedicated post URL.");
      return true;
    }

    // 3. Otherwise (e.g. browsing main feed), find comment button to open comments
    const commentToggleSelectors = [
      "button[aria-label*='comment' i]",
      "button[data-field='comments']",
      "button.comment-button",
      ".social-details-social-counts__comments",
      "button[class*='social-actions__comment']",
      "span[class*='social-details-social-counts__comments']"
    ];

    for (const sel of commentToggleSelectors) {
      const btn = document.querySelector(sel);
      if (btn && btn.offsetParent !== null) {
        try {
          btn.scrollIntoView({ behavior: "smooth", block: "center" });
          btn.click();
          await sleep(1500);
          return true;
        } catch (e) { }
      }
    }
    return false;
  }

  async function switchSortToAllComments() {
    try {
      const sortButtons = document.querySelectorAll(
        "button[aria-label*='sort' i], button.comments-sort-order-toggle, button[class*='sort-order']"
      );
      for (const btn of sortButtons) {
        const text = (btn.innerText || "").toLowerCase();
        if (text.includes("relevant") || text.includes("most")) {
          btn.click();
          await sleep(500);
          const menuItems = document.querySelectorAll(
            "[role='menuitem'], .artdeco-dropdown__item, button[class*='dropdown-item']"
          );
          for (const item of menuItems) {
            const itemText = (item.innerText || "").toLowerCase();
            if (itemText.includes("all") || itemText.includes("most recent") || itemText.includes("recent")) {
              item.click();
              await sleep(1200);
              return;
            }
          }
        }
      }
    } catch (e) { }
  }

  function findExpandButtons() {
    const found = [];
    const candidates = document.querySelectorAll(
      "button, [role='button'], a.show-prev-comments, a.load-more-comments"
    );

    const matchTerms = [
      "more comments", "previous comments", "show comments", "load comments", "see comments",
      "more replies", "previous replies", "see replies", "load replies", "show replies", "view replies",
      "load more", "show more", "see more", "show previous", "load previous", "previous",
      "más comentarios", "comentarios anteriores", "plus de commentaires", "commentaires précédents",
      "weitere kommentare", "vorherige kommentare"
    ];

    candidates.forEach((btn) => {
      if (!btn || btn.disabled || btn.offsetParent === null) return;
      if (btn.closest("header#global-nav, nav, footer, #compactheader, aside, .scaffold-layout__aside")) return;

      const text = (btn.innerText || "").toLowerCase().trim();
      const aria = (btn.getAttribute("aria-label") || "").toLowerCase().trim();
      const className = (btn.className || "").toString().toLowerCase();

      // Skip reactions/like/comment-toggle buttons
      if (
        text === "like" || text === "comment" || text === "repost" || text === "send" ||
        aria === "like" || aria === "comment" || aria === "repost" || aria === "send" ||
        className.includes("reaction") || className.includes("feed-shared-social-action")
      ) {
        return;
      }

      let isMatch = matchTerms.some((term) => text.includes(term) || aria.includes(term));

      if (
        !isMatch &&
        (className.includes("load-more-comments") ||
          className.includes("show-prev-comments") ||
          className.includes("comments-comments-list__load-more") ||
          className.includes("comments-comments-list__pagination") ||
          className.includes("load-more-replies") ||
          className.includes("show-previous-replies") ||
          btn.hasAttribute("data-test-load-more-comments-button") ||
          btn.hasAttribute("data-test-load-more-replies-button"))
      ) {
        isMatch = true;
      }

      // Check replies button patterns like "1 reply", "5 replies", "12 replies"
      if (!isMatch && (/\b\d+\s+repl(y|ies)\b/i.test(text) || /\b\d+\s+repl(y|ies)\b/i.test(aria))) {
        isMatch = true;
      }

      if (isMatch) found.push(btn);
    });

    return found;
  }

  function getPostAuthorId() {
    try {
      const postHeader = document.querySelector(
        ".feed-shared-actor, .update-components-actor, header[class*='actor'], .feed-shared-update-v2__content header"
      );
      if (postHeader) {
        const authorLink = postHeader.querySelector("a[href*='/in/']");
        if (authorLink) return extractIdFromUrl(authorLink.href);
      }
    } catch (e) { }
    return null;
  }

  function extractCurrentProfiles() {
    const profilesMap = new Map();
    const postAuthorId = getPostAuthorId();

    // Strategy 1: Find individual comment cards / items
    const commentSelectors = [
      "article.comments-comment-item",
      "article[class*='comment']",
      "div.comments-comment-item",
      "div[class*='comments-comment-item']",
      "div[class*='comment-item']",
      "li.comments-comments-list__comment-item",
      "li[class*='comments-comment']",
      "div.comments-reply-item",
      "div[class*='comments-reply-item']",
      "div[class*='comment-reply']",
      "[data-test-comment-item]",
      "[data-id*='comment']",
      "[data-view-name*='comment']"
    ];

    let commentElements = [];
    for (const sel of commentSelectors) {
      const matches = document.querySelectorAll(sel);
      if (matches.length > 0) commentElements.push(...Array.from(matches));
    }
    commentElements = Array.from(new Set(commentElements));

    commentElements.forEach((el) => {
      const links = el.querySelectorAll("a[href*='/in/']");
      if (links.length === 0) return;

      let primaryId = null;
      let primaryName = "";
      let primaryHeadline = "";

      for (const a of links) {
        const id = extractIdFromUrl(a.href);
        if (!id) continue;

        if (!primaryId) primaryId = id;

        // Try to get commenter name
        const nameTextEl = a.querySelector(
          ".comments-post-meta__name-text, span[aria-hidden='true'], span[dir='ltr'], span.comments-post-meta__name"
        );
        let nameCandidate = "";
        if (nameTextEl && nameTextEl.innerText && nameTextEl.innerText.trim()) {
          nameCandidate = nameTextEl.innerText.trim();
        } else if (a.innerText && a.innerText.trim()) {
          nameCandidate = a.innerText.trim().split("\n")[0].trim();
        } else {
          const img = a.querySelector("img[alt]");
          if (img && img.alt) nameCandidate = img.alt.trim();
        }

        if (nameCandidate && !primaryName) {
          primaryName = nameCandidate;
          primaryId = id;
        }
      }

      if (!primaryId) return;

      // Headline
      const headEl = el.querySelector(
        ".comments-post-meta__headline, .comments-post-meta__subtitle, [class*='headline'], [class*='subtitle']"
      );
      if (headEl && headEl.innerText) {
        primaryHeadline = headEl.innerText.trim();
      }

      // Comment Text
      let commentText = "";
      const cEl = el.querySelector(
        ".comments-comment-item-content-body, .comments-comment-item__main-content, .update-components-text, [class*='inline-show-more-text'], [class*='comment-item__text']"
      );
      if (cEl && cEl.innerText) {
        commentText = cEl.innerText.trim().substring(0, 300);
      }

      if (!profilesMap.has(primaryId.toLowerCase())) {
        profilesMap.set(primaryId.toLowerCase(), {
          id: primaryId,
          profileUrl: cleanProfileUrl(primaryId),
          name: primaryName || primaryId,
          headline: primaryHeadline || "LinkedIn Member",
          commentText: commentText,
          viewed: false,
          extractedAt: new Date().toISOString()
        });
      }
    });

    // Strategy 2: Comments container scan
    const commentsAreas = document.querySelectorAll(
      ".comments-comments-list, [data-test-comments-list], [class*='comments-container'], [class*='comments-list'], section[class*='comments'], form[class*='comments-comment-box'] ~ *"
    );

    commentsAreas.forEach((area) => {
      const anchors = area.querySelectorAll("a[href*='/in/']");
      anchors.forEach((a) => {
        const id = extractIdFromUrl(a.href);
        if (id && !profilesMap.has(id.toLowerCase())) {
          let name = (a.innerText || "").trim().split("\n")[0];
          const img = a.querySelector("img[alt]");
          if (!name && img && img.alt) name = img.alt.trim();

          profilesMap.set(id.toLowerCase(), {
            id: id,
            profileUrl: cleanProfileUrl(id),
            name: name || id,
            headline: "LinkedIn Member",
            commentText: "",
            viewed: false,
            extractedAt: new Date().toISOString()
          });
        }
      });
    });

    // Strategy 3: Page-wide fallback (excluding nav, footer, and sidebar suggestions)
    if (profilesMap.size === 0) {
      const allAnchors = document.querySelectorAll("a[href*='/in/']");
      allAnchors.forEach((a) => {
        if (
          a.closest(
            "header#global-nav, nav, footer, #compactheader, aside, .scaffold-layout__aside, section[aria-label*='More profiles' i], section[aria-label*='People also viewed' i], div[class*='right-rail']"
          )
        ) {
          return;
        }

        const id = extractIdFromUrl(a.href);
        if (id && (!postAuthorId || id.toLowerCase() !== postAuthorId.toLowerCase())) {
          if (!profilesMap.has(id.toLowerCase())) {
            let name = (a.innerText || "").trim().split("\n")[0];
            const img = a.querySelector("img[alt]");
            if (!name && img && img.alt) name = img.alt.trim();

            profilesMap.set(id.toLowerCase(), {
              id: id,
              profileUrl: cleanProfileUrl(id),
              name: name || id,
              headline: "LinkedIn Member",
              commentText: "",
              viewed: false,
              extractedAt: new Date().toISOString()
            });
          }
        }
      });
    }

    // Strategy 4: If page is a profile page (/in/username)
    if (profilesMap.size === 0) {
      const profileMatch = window.location.pathname.match(/\/in\/([^\/\?#&]+)/i);
      if (profileMatch && profileMatch[1]) {
        const currentProfileId = decodeURIComponent(profileMatch[1]).replace(/\/+$/, "").trim();
        if (currentProfileId && !NON_PROFILE_SLUGS.has(currentProfileId.toLowerCase())) {
          const h1 = document.querySelector("h1");
          const name = h1 ? h1.innerText.trim() : currentProfileId;
          const headlineEl = document.querySelector(".text-body-medium, [class*='headline']");
          const headline = headlineEl ? headlineEl.innerText.trim() : "LinkedIn Member";

          profilesMap.set(currentProfileId.toLowerCase(), {
            id: currentProfileId,
            profileUrl: cleanProfileUrl(currentProfileId),
            name: name,
            headline: headline,
            commentText: "Current profile",
            viewed: false,
            extractedAt: new Date().toISOString()
          });
        }
      }
    }

    const result = Array.from(profilesMap.values());
    console.log(`[LinkedIn Extractor] Found ${result.length} unique profiles.`);
    return result;
  }

  async function autoExpandComments(maxRounds = 100, maxLimit = 1000, onProgress) {
    let rounds = 0;
    let consecutiveNoButtons = 0;

    console.log(`[LinkedIn Extractor] Auto-expand started: maxRounds=${maxRounds}, maxLimit=${maxLimit}`);

    await ensureCommentsAreOpened();
    await sleep(800);
    await switchSortToAllComments();
    await sleep(800);

    while (rounds < maxRounds && !abortExtraction) {
      rounds++;

      const commentSection = document.querySelector(
        ".comments-comments-list, [class*='comments-container'], [class*='comments-comment-item']"
      );
      if (commentSection) {
        commentSection.scrollIntoView({ behavior: "smooth", block: "end" });
      } else {
        window.scrollBy({ top: 600, behavior: "smooth" });
      }

      await sleep(1000);

      const expandBtns = findExpandButtons();
      console.log(`[LinkedIn Extractor] Round ${rounds}: Found ${expandBtns.length} expand buttons.`);

      if (expandBtns.length === 0) {
        consecutiveNoButtons++;
        if (consecutiveNoButtons >= 3) {
          console.log("[LinkedIn Extractor] No more expand buttons found after 3 checks. Stopping expand.");
          break;
        }
      } else {
        consecutiveNoButtons = 0;
        for (const btn of expandBtns) {
          if (abortExtraction) break;
          try {
            btn.scrollIntoView({ behavior: "smooth", block: "center" });
            btn.click();
            await sleep(900);
          } catch (e) { }
        }
      }

      const currentList = extractCurrentProfiles();
      const currentCount = currentList.length;

      if (onProgress) {
        onProgress({
          round: rounds,
          maxRounds: maxRounds,
          count: currentCount,
          maxLimit: maxLimit,
          status: `Expanding comments (Round ${rounds}/${maxRounds}). Found ${currentCount}/${maxLimit} IDs...`
        });
      }

      if (maxLimit && currentCount >= maxLimit) {
        console.log(`[LinkedIn Extractor] Target limit of ${maxLimit} IDs reached!`);
        break;
      }

      await sleep(1000);
    }
  }

  function normalizePostUrl(url) {
    if (!url || typeof url !== "string") return "";
    return url
      .split("?")[0]
      .split("#")[0]
      .replace(/\/+$/, "")
      .toLowerCase()
      .replace("://www.linkedin.com", "://linkedin.com");
  }

  function getPostCanonicalKey(url) {
    if (!url || typeof url !== "string") return "";
    const urnMatch = url.match(/urn:li:(?:activity|ugcPost|share):(\d+)/i);
    if (urnMatch && urnMatch[1]) return `post:${urnMatch[1]}`;
    const slugMatch = url.match(/(?:activity|ugcPost|share)-(\d+)/i);
    if (slugMatch && slugMatch[1]) return `post:${slugMatch[1]}`;
    return normalizePostUrl(url);
  }

  function mergeRepeatedPostHistory(profiles, postUrl, history = [], viewedByPost = {}) {
    const normUrl = normalizePostUrl(postUrl);
    const canonKey = getPostCanonicalKey(postUrl);
    if (!normUrl && !canonKey) return profiles;

    const matchingSessions = (history || []).filter(
      (s) =>
        s &&
        ((canonKey && getPostCanonicalKey(s.postUrl) === canonKey) ||
          (normUrl && normalizePostUrl(s.postUrl) === normUrl))
    );
    const savedMap = {
      ...(viewedByPost && viewedByPost[normUrl] ? viewedByPost[normUrl] : {}),
      ...(viewedByPost && canonKey && viewedByPost[canonKey] ? viewedByPost[canonKey] : {})
    };
    const isRepeatPost = matchingSessions.length > 0 || Object.keys(savedMap).length > 0;
    if (!isRepeatPost) return profiles;

    const prevStateById = new Map();
    for (const [idKey, info] of Object.entries(savedMap)) {
      if (info && (info.viewed || info.connectionStatus)) {
        prevStateById.set(idKey.toLowerCase(), info);
      }
    }
    for (const sess of matchingSessions) {
      for (const p of sess.profiles || []) {
        if (!p || !p.id) continue;
        if (p.viewed || p.previouslyViewed || p.connectionStatus) {
          const key = p.id.toLowerCase();
          const prev = prevStateById.get(key) || {};
          prevStateById.set(key, {
            viewed: !!(prev.viewed || p.viewed || p.previouslyViewed),
            connectionStatus: prev.connectionStatus || p.connectionStatus || ""
          });
        }
      }
    }

    return profiles.map((p) => {
      const key = (p.id || "").toLowerCase();
      const prev = prevStateById.get(key);
      if (prev && prev.viewed) {
        return {
          ...p,
          viewed: true,
          previouslyViewed: true,
          connectionStatus: p.connectionStatus || prev.connectionStatus || undefined
        };
      }
      return p;
    });
  }

  function saveExtractionSession(profiles, sourceUrl, messageText) {
    chrome.storage.local.get(["history", "viewedByPost"], (data) => {
      const history = data.history || [];
      const viewedByPost = data.viewedByPost || {};
      const mergedProfiles = mergeRepeatedPostHistory(profiles, sourceUrl, history, viewedByPost);

      const sessionRecord = {
        id: Date.now(),
        date: new Date().toLocaleString(),
        postUrl: sourceUrl,
        count: mergedProfiles.length,
        profiles: mergedProfiles
      };

      const updatedHistory = [sessionRecord, ...history].slice(0, 30);

      chrome.storage.local.set(
        {
          extractedProfiles: mergedProfiles,
          lastSession: sessionRecord,
          history: updatedHistory,
          activeSessionId: sessionRecord.id,
          activePostUrl: sourceUrl,
          activeReviewIndex: 0
        },
        () => {
          chrome.runtime.sendMessage({
            action: "EXTRACTION_COMPLETE",
            profiles: mergedProfiles,
            count: mergedProfiles.length,
            sourceUrl: sourceUrl,
            sessionId: sessionRecord.id,
            message: messageText
          });
        }
      );
    });
  }

  async function runExtraction(options = {}) {
    if (isExtracting) return;
    isExtracting = true;
    abortExtraction = false;

    const autoExpand = options.autoExpand !== false;
    const maxRounds = options.maxExpandRounds || 100;
    const maxLimit = options.maxLimit || 1000;
    const sourceUrl = options.sourceUrl || window.location.href;

    try {
      chrome.runtime.sendMessage({
        action: "EXTRACTION_STATUS",
        status: "starting",
        count: 0,
        message: `Scanning post & comments (Target limit: ${maxLimit} IDs)...`
      });

      if (autoExpand) {
        await autoExpandComments(maxRounds, maxLimit, (progress) => {
          chrome.runtime.sendMessage({
            action: "EXTRACTION_PROGRESS",
            round: progress.round,
            maxRounds: progress.maxRounds,
            count: progress.count,
            maxLimit: progress.maxLimit,
            message: progress.status
          });
        });
      }

      let profiles = extractCurrentProfiles();
      if (maxLimit && profiles.length > maxLimit) {
        profiles = profiles.slice(0, maxLimit);
      }

      saveExtractionSession(
        profiles,
        sourceUrl,
        `Finished! Extracted ${profiles.length} LinkedIn IDs.`
      );

      return profiles;
    } catch (err) {
      console.error("[LinkedIn Extractor] Error:", err);
      chrome.runtime.sendMessage({ action: "EXTRACTION_ERROR", error: err.message });
    } finally {
      isExtracting = false;
    }
  }

  async function runQuickExtract(maxLimit = 1000) {
    await ensureCommentsAreOpened();
    let profiles = extractCurrentProfiles();
    if (maxLimit && profiles.length > maxLimit) {
      profiles = profiles.slice(0, maxLimit);
    }

    const sourceUrl = window.location.href;
    saveExtractionSession(
      profiles,
      sourceUrl,
      `Quick scan extracted ${profiles.length} LinkedIn IDs.`
    );

    return profiles;
  }

  // ==========================================
  // PROFILE CONNECTION REQUEST ENGINE (WITH NOTE)
  // ==========================================
  function isElementVisible(el) {
    if (!el) return false;
    try {
      const style = window.getComputedStyle(el);
      if (style.visibility === "hidden" || style.opacity === "0") {
        return false;
      }
      if (style.display === "none") {
        return false;
      }
      if (style.display === "contents") {
        return Array.from(el.children).some((child) => isElementVisible(child));
      }
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    } catch (e) {
      return false;
    }
  }

  function isElementEnabled(el) {
    if (!el) return false;
    return !el.disabled && el.getAttribute("aria-disabled") !== "true";
  }

  function queryAllDeep(root, selector) {
    const results = [];
    const seen = new Set();

    const walk = (node) => {
      if (!node || !node.querySelectorAll) return;
      try {
        node.querySelectorAll(selector).forEach((el) => {
          if (!seen.has(el)) {
            seen.add(el);
            results.push(el);
          }
        });
        node.querySelectorAll("*").forEach((el) => {
          if (el.shadowRoot) walk(el.shadowRoot);
          if (el.tagName === "IFRAME") {
            try {
              if (el.contentDocument) walk(el.contentDocument);
            } catch (e) { }
          }
        });
      } catch (e) { }
    };

    walk(root);
    return results;
  }

  function closestDeep(el, selector) {
    let cur = el;
    while (cur) {
      if (cur.nodeType === 1 && cur.matches && cur.matches(selector)) {
        return cur;
      }
      if (cur.parentElement) {
        cur = cur.parentElement;
      } else {
        const root = cur.getRootNode ? cur.getRootNode() : null;
        cur = root && root.host ? root.host : null;
      }
    }
    return null;
  }

  function isExcludedContainer(el) {
    if (
      closestDeep(
        el,
        "#lic-floating-request-root, header#global-nav, nav, footer, aside, .scaffold-layout__aside, #msg-overlay, .msg-overlay-list-bubble, section[aria-label*='More profiles' i], section[aria-label*='People also viewed' i], section[aria-label*='People you may know' i]"
      )
    ) {
      return true;
    }

    // Check only the immediate card/section so a multi-column wrapper isn't misclassified
    const card = closestDeep(el, "section, .artdeco-card");
    if (card) {
      const firstHeading = queryAllDeep(card, "h2, h3")[0];
      if (firstHeading) {
        const hText = (firstHeading.innerText || "").trim().toLowerCase();
        if (
          hText.startsWith("more profiles for you") ||
          hText.startsWith("people also viewed") ||
          hText.startsWith("people you may know")
        ) {
          return true;
        }
      }
    }
    return false;
  }

  function getActionTextAndAria(el) {
    const text = (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
    const aria = (el.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim().toLowerCase();
    const href = (el.getAttribute("href") || "").toLowerCase();
    return { text, aria, href };
  }

  function collectTopCardActions() {
    const visibleMains = queryAllDeep(document, "main").filter((m) => isElementVisible(m));
    const mainEl = visibleMains[0] || document.body;

    const headings = queryAllDeep(mainEl, "h1, h2").filter(
      (h) => !isExcludedContainer(h) && isElementVisible(h)
    );
    const h1 =
      headings.find((h) => h.tagName === "H1") ||
      headings.find((h) => h.getBoundingClientRect().top + window.scrollY < 750) ||
      null;

    const asideEl = queryAllDeep(document, "aside, .scaffold-layout__aside").find((a) =>
      isElementVisible(a)
    );
    let asideLeft = asideEl ? asideEl.getBoundingClientRect().left : window.innerWidth;

    const rightRailHeading = queryAllDeep(document, "h2, h3").find((heading) => {
      if (!isElementVisible(heading)) return false;
      const t = (heading.innerText || "").trim().toLowerCase();
      return (
        t.startsWith("more profiles for you") ||
        t.startsWith("people also viewed") ||
        t.startsWith("people you may know")
      );
    });
    if (rightRailHeading) {
      const railLeft = rightRailHeading.getBoundingClientRect().left;
      const h1Right = h1 ? h1.getBoundingClientRect().left + 120 : 300;
      if (railLeft > h1Right) {
        asideLeft = Math.min(asideLeft, railLeft - 16);
      }
    }

    const h1AbsTop = h1 ? h1.getBoundingClientRect().top + window.scrollY : null;
    const minAbsTop = h1AbsTop !== null ? Math.max(0, h1AbsTop - 180) : 0;
    const maxAbsTop = h1AbsTop !== null ? h1AbsTop + 520 : 1150;

    let actions = queryAllDeep(mainEl, "button, a, [role='button']").filter((el) => {
      if (isExcludedContainer(el) || !isElementVisible(el)) return false;
      const rect = el.getBoundingClientRect();
      const absTop = rect.top + window.scrollY;
      return absTop >= minAbsTop && absTop <= maxAbsTop && rect.left < asideLeft;
    });

    // Fallback across whole document (minus excluded regions) if mainEl yielded nothing
    if (actions.length === 0) {
      actions = queryAllDeep(document, "button, a, [role='button']").filter((el) => {
        if (isExcludedContainer(el) || !isElementVisible(el)) return false;
        const rect = el.getBoundingClientRect();
        const absTop = rect.top + window.scrollY;
        return absTop >= minAbsTop && absTop <= maxAbsTop && rect.left < asideLeft;
      });
    }

    actions.sort((a, b) => {
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      return ra.top - rb.top || ra.left - rb.left;
    });

    return { mainEl, h1, actions };
  }

  function isConnectMatch({ text, aria, href }) {
    if (
      text.includes("remove connection") ||
      text.includes("disconnect") ||
      text.includes("connections") ||
      text.includes("mutual connection") ||
      aria.includes("remove connection") ||
      aria.includes("disconnect") ||
      aria.includes("connections")
    ) {
      return false;
    }
    if (text === "connect" || text === "connect +" || text.startsWith("connect ")) return true;
    if (aria === "connect" || /^invite\s+.+\s+to\s+connect/.test(aria) || aria.includes("to connect")) return true;
    if (aria.startsWith("connect with ") && !aria.includes("connections")) return true;
    if (href.includes("custom-invite")) return true;
    return false;
  }

  function findThreeDotButton(actions) {
    // Pass 1: Explicit aria-label / text / icon / attribute match
    for (const el of actions) {
      if (!isElementEnabled(el)) continue;
      const { text, aria } = getActionTextAndAria(el);
      const cls = (el.className || "").toString().toLowerCase();
      const id = (el.id || "").toLowerCase();
      const viewName = (el.getAttribute("data-view-name") || "").toLowerCase();
      const testId = (el.getAttribute("data-testid") || el.getAttribute("data-test-id") || "").toLowerCase();

      if (
        aria === "more actions" ||
        aria.includes("more actions") ||
        aria === "more" ||
        aria.includes("more options") ||
        aria.includes("show more actions") ||
        text === "more" ||
        text === "..." ||
        text === "•••" ||
        text === "⋯" ||
        id.includes("overflow") ||
        viewName.includes("overflow") ||
        testId.includes("overflow") ||
        !!el.querySelector(
          "[data-test-icon*='overflow'], svg[id*='overflow'], use[href*='overflow'], li-icon[type*='overflow']"
        ) ||
        (cls.includes("artdeco-dropdown__trigger") &&
          !aria.includes("message") &&
          !aria.includes("follow") &&
          !aria.includes("notification") &&
          (aria.includes("more") || text === "more" || !!el.querySelector("svg, li-icon")))
      ) {
        return el;
      }
    }

    // Pass 2: Positional fallback in the CTA row (circular icon-only button next to Message / Follow / Sales Nav)
    const anchorCta = actions.find((el) => {
      const meta = getActionTextAndAria(el);
      return (
        meta.text === "message" ||
        meta.text === "follow" ||
        meta.text === "following" ||
        meta.text === "pending" ||
        meta.text.includes("save in sales navigator") ||
        isConnectMatch(meta)
      );
    });

    if (anchorCta) {
      const anchorRect = anchorCta.getBoundingClientRect();
      const rowCandidates = actions.filter((el) => {
        if (el === anchorCta || !isElementEnabled(el)) return false;
        const { text, aria } = getActionTextAndAria(el);
        if (text.length > 4) return false;
        if (aria.includes("message") || aria.includes("follow") || aria.includes("bell") || aria.includes("notification")) {
          return false;
        }
        const rect = el.getBoundingClientRect();
        return Math.abs(rect.top - anchorRect.top) <= 24 && rect.width <= 60 && !!el.querySelector("svg, li-icon");
      });

      if (rowCandidates.length > 0) {
        return rowCandidates[rowCandidates.length - 1];
      }
    }

    return null;
  }

  function isPendingMatch({ text, aria }) {
    return (
      text === "pending" ||
      aria === "pending" ||
      aria.includes("pending, click to withdraw") ||
      aria.includes("withdraw invitation")
    );
  }

  function isRemoveConnectionMatch({ text, aria }) {
    return (
      text.includes("remove connection") ||
      text.includes("disconnect") ||
      aria.includes("remove connection") ||
      aria.includes("disconnect")
    );
  }

  function findVisibleModal() {
    const modals = queryAllDeep(
      document,
      "dialog[open], dialog, [role='dialog'], [role='alertdialog'], [aria-modal='true'], .artdeco-modal, .send-invite, [data-test-modal-id]"
    );
    for (const modal of modals) {
      if (closestDeep(modal, "#msg-overlay, .msg-overlay-list-bubble")) continue;
      if (isElementVisible(modal)) {
        if (isContactInfoModal(modal)) continue;
        // Confirm it isn't an unrelated tiny tooltip/popover if multiple dialogs exist
        const txt = (modal.innerText || "").toLowerCase();
        if (
          txt.includes("add a note") ||
          txt.includes("send without a note") ||
          txt.includes("invitation") ||
          txt.includes("weekly") ||
          txt.includes("email") ||
          findVisibleTextarea(modal)
        ) {
          return modal;
        }
      }
    }

    // Fallback: locate the visible "Add a note" / "Send without a note" / invite textarea directly
    const inviteTrigger = queryAllDeep(document, "button, a, [role='button']").find((el) => {
      if (!isElementVisible(el)) return false;
      const { text, aria } = getActionTextAndAria(el);
      return (
        text === "add a note" ||
        aria === "add a note" ||
        text === "send without a note" ||
        aria === "send without a note" ||
        text === "send invitation" ||
        aria === "send invitation"
      );
    });
    if (inviteTrigger) {
      const dialogAncestor = closestDeep(
        inviteTrigger,
        "dialog, [role='dialog'], [role='alertdialog'], [aria-modal='true'], .artdeco-modal, .send-invite, div[class*='modal'], div[class*='dialog']"
      );
      if (dialogAncestor && isElementVisible(dialogAncestor)) return dialogAncestor;

      // Walk up a few levels to cover both the heading, textarea, and buttons
      let cur = inviteTrigger.parentElement;
      for (let i = 0; i < 8 && cur && cur !== document.body; i++) {
        const curText = (cur.innerText || "").toLowerCase();
        const btns = queryAllDeep(cur, "button, a, [role='button']").filter((b) => isElementVisible(b));
        if (
          btns.length >= 2 &&
          isElementVisible(cur) &&
          (curText.includes("invitation") || curText.includes("personalize") || !!findVisibleTextarea(cur))
        ) {
          return cur;
        }
        const root = cur.getRootNode ? cur.getRootNode() : null;
        cur = cur.parentElement || (root && root.host ? root.host : null);
      }
      return inviteTrigger.parentElement || document.body;
    }

    const activeTextarea = findVisibleTextarea(document);
    if (activeTextarea) {
      const dialogAncestor = closestDeep(
        activeTextarea,
        "dialog, [role='dialog'], [role='alertdialog'], [aria-modal='true'], .artdeco-modal, .send-invite"
      );
      if (dialogAncestor && isElementVisible(dialogAncestor)) return dialogAncestor;

      let cur = activeTextarea.parentElement;
      for (let i = 0; i < 8 && cur && cur !== document.body; i++) {
        const curText = (cur.innerText || "").toLowerCase();
        const btns = queryAllDeep(cur, "button, [role='button']").filter((b) => isElementVisible(b));
        if (btns.length >= 2 && (curText.includes("send") || curText.includes("cancel"))) {
          return cur;
        }
        const root = cur.getRootNode ? cur.getRootNode() : null;
        cur = cur.parentElement || (root && root.host ? root.host : null);
      }
      return activeTextarea.closest("form, div") || document.body;
    }

    return null;
  }

  function dismissModal(modal) {
    if (!modal) return;
    const dismissBtn = queryAllDeep(
      modal,
      "button[aria-label='Dismiss'], button[aria-label='Close'], button[aria-label='Cancel'], button.artdeco-modal__dismiss"
    ).find((b) => isElementVisible(b));
    if (dismissBtn) {
      dismissBtn.click();
    } else {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    }
  }

  function findVisibleTextarea(container) {
    if (!container) return null;
    const inputs = queryAllDeep(
      container,
      "textarea[name='message'], textarea#custom-message, textarea, [role='textbox'][contenteditable='true'], [contenteditable='true']"
    );
    for (const el of inputs) {
      if (closestDeep(el, "header#global-nav, nav, #msg-overlay, .msg-overlay-list-bubble")) continue;
      if (isElementVisible(el)) return el;
    }
    return null;
  }

  async function clickAndWriteNote(inputEl, value) {
    const doc = inputEl.ownerDocument || document;
    const win = doc.defaultView || window;

    // 1. Click inside the note box first so LinkedIn activates the field
    inputEl.scrollIntoView({ behavior: "instant", block: "center" });
    ["pointerdown", "mousedown", "pointerup", "mouseup"].forEach((evtType) => {
      try {
        inputEl.dispatchEvent(new MouseEvent(evtType, { bubbles: true, cancelable: true, view: win }));
      } catch (e) { }
    });
    inputEl.click();
    inputEl.focus();
    await sleep(1000);

    // 2. Animated typing into the note/message box
    const isTextArea = inputEl.tagName === "TEXTAREA" || inputEl.tagName === "INPUT";
    try {
      inputEl.focus();
      if (isTextArea && typeof inputEl.select === "function") {
        inputEl.select();
      } else {
        const range = doc.createRange();
        range.selectNodeContents(inputEl);
        const sel = win.getSelection();
        if (sel) {
          sel.removeAllRanges();
          sel.addRange(range);
        }
      }
      doc.execCommand("delete", false);

      const stepSize = value.length > 140 ? 3 : value.length > 60 ? 2 : 1;
      const delayMs = value.length > 140 ? 12 : 18;
      for (let i = 0; i < value.length; i += stepSize) {
        const chunk = value.slice(i, i + stepSize);
        doc.execCommand("insertText", false, chunk);
        await sleep(delayMs);
      }
    } catch (e) { }

    const currentVal = isTextArea
      ? (inputEl.value || "")
      : (inputEl.innerText || inputEl.textContent || "");

    if (currentVal.trim() !== value.trim()) {
      try {
        if (inputEl._valueTracker) {
          inputEl._valueTracker.setValue("");
        }
      } catch (e) { }

      if (isTextArea) {
        const proto =
          inputEl.tagName === "INPUT"
            ? win.HTMLInputElement.prototype
            : win.HTMLTextAreaElement.prototype;
        const descriptor = Object.getOwnPropertyDescriptor(proto, "value");
        if (descriptor && descriptor.set) {
          descriptor.set.call(inputEl, value);
        } else {
          inputEl.value = value;
        }
      } else {
        inputEl.textContent = value;
      }

      try {
        inputEl.dispatchEvent(
          new InputEvent("input", {
            bubbles: true,
            composed: true,
            inputType: "insertText",
            data: value
          })
        );
      } catch (e) {
        inputEl.dispatchEvent(new Event("input", { bubbles: true }));
      }
      inputEl.dispatchEvent(new Event("change", { bubbles: true }));
      inputEl.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
      inputEl.dispatchEvent(new KeyboardEvent("keyup", { key: " ", bubbles: true }));
    }

    await sleep(1000);
  }

  async function waitForProfilePageLoaded(maxWaitMs = 15000) {
    const start = Date.now();
    while (Date.now() - start < maxWaitMs) {
      const ready = document.readyState === "complete";
      const visibleMains = queryAllDeep(document, "main").filter((m) => isElementVisible(m));
      const mainEl = visibleMains[0] || document.body;

      const hasHeading = queryAllDeep(mainEl, "h1, h2").some(
        (h) => !isExcludedContainer(h) && isElementVisible(h) && (h.innerText || "").trim().length > 0
      );

      const { actions } = collectTopCardActions();
      const hasCta = actions.some((el) => {
        const { text, aria, href } = getActionTextAndAria(el);
        return (
          isConnectMatch({ text, aria, href }) ||
          isPendingMatch({ text, aria }) ||
          text === "message" ||
          text === "follow" ||
          text === "following" ||
          text === "more" ||
          aria.includes("more actions") ||
          text.includes("save in sales navigator")
        );
      });

      if (ready && hasHeading && hasCta) {
        return true;
      }
      await sleep(300);
    }
    return false;
  }

  function scrollToProfileTopFast() {
    let scrolled = false;
    const scrollEl = document.scrollingElement || document.documentElement;

    if (window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: "instant" });
      scrolled = true;
    }
    if (scrollEl && scrollEl.scrollTop > 0) {
      scrollEl.scrollTop = 0;
      scrolled = true;
    }
    if (document.documentElement.scrollTop > 0) {
      document.documentElement.scrollTop = 0;
      scrolled = true;
    }
    if (document.body && document.body.scrollTop > 0) {
      document.body.scrollTop = 0;
      scrolled = true;
    }

    // Walk only ancestors of <main> (a handful of nodes, never scanning "*")
    const mainEl = document.querySelector("main") || document.body;
    let cur = mainEl;
    while (cur && cur !== document.documentElement) {
      if (cur.scrollTop && cur.scrollTop > 0) {
        cur.scrollTop = 0;
        scrolled = true;
      }
      const root = cur.getRootNode ? cur.getRootNode() : null;
      cur = cur.parentElement || (root && root.host ? root.host : null);
    }

    return scrolled;
  }

  async function sendConnectionRequestOnProfile(noteTemplate, withNote = true) {
    console.log("[LinkedIn Extractor v2.2.5] sendConnectionRequestOnProfile started.");
    const profileId = extractIdFromUrl(window.location.href);
    if (!profileId || !/\/in\//i.test(window.location.pathname)) {
      return {
        success: false,
        status: "not_profile_page",
        message: "Active tab is not a LinkedIn profile page (/in/...)."
      };
    }

    // Dismiss any previously opened Contact Info modal so top-card CTAs are unobstructed
    const openContactModal = findContactInfoModal();
    if (openContactModal) {
      dismissModal(openContactModal);
      await sleep(400);
    }

    // Instantly scroll to top if user was scrolled down
    scrollToProfileTopFast();

    // Wait only if page/top-card CTAs are still loading
    await waitForProfilePageLoaded(15000);

    // Quick guard in case hydration shifted scroll, then wait 1 sec before step 1
    scrollToProfileTopFast();
    await sleep(1000);

    let { h1, actions: topActions } = collectTopCardActions();
    const fullName = h1 ? h1.innerText.replace(/\s+/g, " ").trim() : profileId;
    const firstName = (fullName.split(/\s+/)[0] || profileId || "there").trim();

    const rawTemplate = (noteTemplate || "").trim();
    if (withNote && !rawTemplate) {
      return {
        success: false,
        status: "empty_note",
        profileId,
        message: "Custom note is empty. Switch to Without Note or write a note in Settings."
      };
    }

    const finalNote = withNote
      ? rawTemplate
          .replace(/\{\{?\s*fullName\s*\}?\}/gi, fullName)
          .replace(/\{\{?\s*(?:name|firstName)\s*\}?\}/gi, firstName)
          .trim()
      : "";

    if (withNote && !finalNote) {
      return {
        success: false,
        status: "empty_note",
        profileId,
        message: "Custom note is empty after formatting."
      };
    }

    // Step 0: ALWAYS open Contact Info first before sending connection request
    const contactInfo = await openAndExtractContactInfo(profileId, fullName);
    await sleep(600);
    scrollToProfileTopFast();
    ({ h1, actions: topActions } = collectTopCardActions());

    for (const el of topActions) {
      const meta = getActionTextAndAria(el);
      if (isPendingMatch(meta)) {
        return {
          success: false,
          status: "pending",
          profileId,
          profileName: fullName,
          message: "Connection request is already Pending."
        };
      }
    }

    let connectClicked = false;
    let methodUsed = "";
    let moreBtnSeen = false;
    let menuLabelsSeen = [];

    // If the LinkedIn invite modal is already open on screen, reuse it directly
    let modal = findVisibleModal();
    if (modal) {
      connectClicked = true;
      methodUsed = "existing_modal";
    }

    const tryDirectConnect = async (actions) => {
      for (const el of actions) {
        if (!isElementEnabled(el)) continue;
        const meta = getActionTextAndAria(el);
        if (isConnectMatch(meta)) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          await sleep(1000);
          el.click();
          return true;
        }
      }
      return false;
    };

    // Step 1: First check if there is a direct Connect button and use it
    if (await tryDirectConnect(topActions)) {
      connectClicked = true;
      methodUsed = "direct_button";
    }

    // Step 2: If no direct Connect button, wait 1 sec, open 3-dot section, wait 1 sec, and connect
    if (!connectClicked) {
      await sleep(1000);
      ({ actions: topActions } = collectTopCardActions());

      if (await tryDirectConnect(topActions)) {
        connectClicked = true;
        methodUsed = "direct_button";
      }
    }

    if (!connectClicked) {
      const moreBtn = findThreeDotButton(topActions);

      if (moreBtn) {
        moreBtnSeen = true;
        const itemSelector =
          "[role='menuitem'], [role='option'], [role='button'], button, a, li, div[tabindex], span[role='button']";
        const beforeVisibleItems = new Set(
          queryAllDeep(document, itemSelector).filter((el) => isElementVisible(el))
        );
        const beforeBodyChildren = new Set(
          document.body ? Array.from(document.body.children) : []
        );

        moreBtn.scrollIntoView({ behavior: "instant", block: "center" });
        await sleep(300);
        moreBtn.focus();
        moreBtn.click();
        await sleep(900);

        const collectOpenedMenuItems = () => {
          const dropdownScope = [];
          const controlsId = moreBtn.getAttribute("aria-controls") || moreBtn.getAttribute("aria-owns");
          if (controlsId) {
            const controlledEl = document.getElementById(controlsId);
            if (controlledEl) dropdownScope.push(controlledEl);
          }
          if (moreBtn.id) {
            dropdownScope.push(
              ...queryAllDeep(document, `[aria-labelledby='${CSS.escape(moreBtn.id)}']`)
            );
          }

          const localDropdown = closestDeep(moreBtn, ".artdeco-dropdown");
          if (localDropdown) {
            dropdownScope.push(
              ...queryAllDeep(localDropdown, ".artdeco-dropdown__content, [role='menu'], [role='listbox']")
            );
          }
          dropdownScope.push(
            ...queryAllDeep(
              document,
              ".artdeco-dropdown__content--is-open, .artdeco-dropdown__content[aria-hidden='false'], [role='menu'], [role='listbox'], [role='dialog'], .pvs-overflow-actions-dropdown__content, [data-test-overflow-menu], [data-popover-content], [data-radix-popper-content-wrapper], [data-floating-ui-portal], [popover], div[class*='popover'], div[class*='dropdown__content']"
            )
          );

          // Also include any new portal containers appended directly to document.body
          if (document.body) {
            Array.from(document.body.children).forEach((child) => {
              if (
                !beforeBodyChildren.has(child) &&
                child.id !== "lic-floating-request-root" &&
                isElementVisible(child)
              ) {
                dropdownScope.push(child);
              }
            });
          }

          const uniqueMenus = Array.from(new Set(dropdownScope)).filter((m) => isElementVisible(m));
          const menuItems = [];
          for (const menu of uniqueMenus) {
            menuItems.push(...queryAllDeep(menu, itemSelector));
            // Also catch custom React menu rows using plain div/span/p without ARIA roles
            queryAllDeep(menu, "div, span, p").forEach((el) => {
              const t = (el.innerText || "").replace(/\s+/g, " ").trim().toLowerCase();
              if (t && t.length <= 35 && (t === "connect" || t.includes("remove connection") || t === "pending")) {
                menuItems.push(el);
              }
            });
          }

          // Also include any items that newly appeared in the DOM after clicking More
          const newlyAppeared = queryAllDeep(document, itemSelector).filter(
            (el) => !beforeVisibleItems.has(el) && isElementVisible(el) && !isExcludedContainer(el)
          );

          return Array.from(new Set([...menuItems, ...newlyAppeared])).filter((item) =>
            isElementVisible(item)
          );
        };

        let visibleItems = collectOpenedMenuItems();

        // Fallback 1: Dispatch real PointerEvent + MouseEvent sequence for Radix/React-Aria/SDUI triggers
        if (visibleItems.length === 0) {
          const rect = moreBtn.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          try {
            moreBtn.dispatchEvent(
              new PointerEvent("pointerdown", {
                bubbles: true, cancelable: true, view: window,
                pointerId: 1, pointerType: "mouse", isPrimary: true,
                clientX: cx, clientY: cy
              })
            );
          } catch (e) { }
          ["mousedown", "pointerup", "mouseup", "click"].forEach((evtType) => {
            try {
              const Ctor = evtType.startsWith("pointer") && typeof PointerEvent === "function"
                ? PointerEvent
                : MouseEvent;
              moreBtn.dispatchEvent(
                new Ctor(evtType, {
                  bubbles: true, cancelable: true, view: window,
                  clientX: cx, clientY: cy
                })
              );
            } catch (e) { }
          });
          await sleep(900);
          visibleItems = collectOpenedMenuItems();
        }

        // Fallback 2: Keyboard Enter on focused More button
        if (visibleItems.length === 0) {
          try {
            moreBtn.focus();
            moreBtn.dispatchEvent(
              new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, bubbles: true, cancelable: true })
            );
            moreBtn.dispatchEvent(
              new KeyboardEvent("keyup", { key: "Enter", code: "Enter", keyCode: 13, bubbles: true, cancelable: true })
            );
          } catch (e) { }
          await sleep(900);
          visibleItems = collectOpenedMenuItems();
        }

        menuLabelsSeen = visibleItems
          .map((item) => {
            const { text, aria } = getActionTextAndAria(item);
            return text || aria;
          })
          .filter(Boolean)
          .slice(0, 12);

        for (const item of visibleItems) {
          const meta = getActionTextAndAria(item);
          if (isPendingMatch(meta)) {
            document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
            return {
              success: false,
              status: "pending",
              profileId,
              profileName: fullName,
              message: "Connection request is already Pending."
            };
          }
          if (isRemoveConnectionMatch(meta)) {
            document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
            return {
              success: false,
              status: "already_connected",
              profileId,
              profileName: fullName,
              message: "Already connected with this profile."
            };
          }
        }

        for (const item of visibleItems) {
          if (!isElementEnabled(item)) continue;
          const meta = getActionTextAndAria(item);
          if (isConnectMatch(meta)) {
            await sleep(1000);
            item.click();
            connectClicked = true;
            methodUsed = "more_menu";
            break;
          }
        }

        if (!connectClicked) {
          document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        }
      }
    }

    if (!connectClicked) {
      const seenLabels = topActions
        .map((el) => {
          const { text, aria } = getActionTextAndAria(el);
          return text || aria;
        })
        .filter(Boolean)
        .slice(0, 8)
        .join(", ");
      const menuInfo = moreBtnSeen
        ? ` | More clicked, menu items (${menuLabelsSeen.length}): ${menuLabelsSeen.join(", ") || "none"}`
        : " | No More/3-dot button found";
      console.warn("[LinkedIn Extractor] Connect option not found.", seenLabels, menuInfo);
      return {
        success: false,
        status: "unavailable",
        profileId,
        profileName: fullName,
        message: `Connect option not found (top: ${seenLabels || "none"}${menuInfo}).`
      };
    }

    // Wait for invitation modal to appear
    if (!modal) {
      for (let i = 0; i < 25; i++) {
        await sleep(200);
        modal = findVisibleModal();
        if (modal) break;
      }
    }

    if (!modal) {
      return {
        success: false,
        status: "no_modal",
        profileId,
        profileName: fullName,
        message: "Invitation modal did not open; could not attach note."
      };
    }

    const modalText = (modal.innerText || "").toLowerCase();
    if (
      modalText.includes("weekly invitation limit") ||
      modalText.includes("reached the weekly limit")
    ) {
      dismissModal(modal);
      return {
        success: false,
        status: "linkedin_limit",
        profileId,
        profileName: fullName,
        message: "LinkedIn weekly invitation limit reached."
      };
    }

    if (
      queryAllDeep(modal, "input[name='email'], input[type='email']").length > 0 ||
      modalText.includes("enter their email")
    ) {
      dismissModal(modal);
      return {
        success: false,
        status: "email_required",
        profileId,
        profileName: fullName,
        message: "LinkedIn requires this member's email address to connect."
      };
    }

    if (withNote) {
      // Ensure "Add a note" textarea is open
      let textarea = findVisibleTextarea(modal);
      if (!textarea) {
        const modalButtons = queryAllDeep(modal, "button, a, [role='button']").filter((b) =>
          isElementVisible(b)
        );
        const addNoteBtn = modalButtons.find((b) => {
          const { text, aria } = getActionTextAndAria(b);
          return (
            aria === "add a note" ||
            text === "add a note" ||
            text.includes("add a note") ||
            text.includes("add note") ||
            text.includes("with note") ||
            aria.includes("add a note")
          );
        });

        if (!addNoteBtn || !isElementEnabled(addNoteBtn)) {
          dismissModal(modal);
          return {
            success: false,
            status: "note_unavailable",
            profileId,
            profileName: fullName,
            message: "'Add a note' option is unavailable; request was NOT sent."
          };
        }

        await sleep(1000);
        addNoteBtn.click();

        for (let i = 0; i < 20; i++) {
          await sleep(150);
          textarea = findVisibleTextarea(modal) || findVisibleTextarea(document);
          if (textarea) {
            modal = findVisibleModal() || modal;
            break;
          }
        }
      }

      if (!textarea) {
        dismissModal(modal);
        return {
          success: false,
          status: "note_unavailable",
          profileId,
          profileName: fullName,
          message: "Note input box did not appear; request was NOT sent."
        };
      }

      const domMaxAttr = textarea.getAttribute("maxlength");
      const domMax = domMaxAttr ? parseInt(domMaxAttr, 10) : 300;
      const maxAllowed = !isNaN(domMax) && domMax > 0 ? domMax : 300;

      if (finalNote.length > maxAllowed) {
        dismissModal(modal);
        return {
          success: false,
          status: "note_too_long",
          profileId,
          profileName: fullName,
          message: `Note (${finalNote.length} chars) exceeds LinkedIn's ${maxAllowed}-char limit. Shorten note and retry.`
        };
      }

      await sleep(1000);
      await clickAndWriteNote(textarea, finalNote);
    }

    // Find "Send" button (or "Send without a note" when withNote is false)
    const matchSendButton = (btns) =>
      btns.find((b) => {
        const { text, aria } = getActionTextAndAria(b);
        if (text.includes("cancel") || text.includes("dismiss")) {
          return false;
        }
        if (!withNote && (text === "send without a note" || aria === "send without a note")) {
          return true;
        }
        if (withNote && (text.includes("without a note") || aria.includes("without a note"))) {
          return false;
        }
        return (
          aria === "send invitation" ||
          aria === "send now" ||
          aria === "send" ||
          text === "send" ||
          text === "send invitation" ||
          text === "send now" ||
          text === "send with note"
        );
      });

    const findSendBtn = () => {
      const modalBtns = queryAllDeep(modal, "button, [role='button']").filter((b) => isElementVisible(b));
      let btn = matchSendButton(modalBtns);
      if (!btn) {
        const docBtns = queryAllDeep(document, "button, [role='button']").filter((b) => isElementVisible(b));
        btn = matchSendButton(docBtns);
      }
      return btn;
    };

    let sendBtn = findSendBtn();
    if (!sendBtn) {
      dismissModal(modal);
      return {
        success: false,
        status: "send_not_found",
        profileId,
        profileName: fullName,
        message: "Send button not found in invite modal."
      };
    }

    if (!isElementEnabled(sendBtn)) {
      await clickAndWriteNote(textarea, finalNote);
      await sleep(1000);
      sendBtn = findSendBtn();
    }

    if (!sendBtn || !isElementEnabled(sendBtn)) {
      dismissModal(modal);
      return {
        success: false,
        status: "send_disabled",
        profileId,
        profileName: fullName,
        message: "Send button stayed disabled. Check your custom note and retry."
      };
    }

    await sleep(1000);
    sendBtn.click();

    let sendErrorMsg = null;
    for (let i = 0; i < 18; i++) {
      await sleep(250);
      const stillOpenModal = findVisibleModal();
      if (!stillOpenModal) break;
      const errEl = queryAllDeep(stillOpenModal, ".artdeco-inline-feedback--error, [role='alert']")[0];
      if (errEl && isElementVisible(errEl)) {
        sendErrorMsg = errEl.innerText.trim() || "LinkedIn returned an error when sending the invitation.";
        dismissModal(stillOpenModal);
        break;
      }
      // Fallback click once if modal stayed open after 1.5s without error
      if (i === 6) {
        const retryBtn = findSendBtn();
        if (retryBtn && isElementEnabled(retryBtn)) {
          retryBtn.click();
        }
      }
    }

    if (sendErrorMsg) {
      return {
        success: false,
        status: "send_error",
        profileId,
        profileName: fullName,
        message: sendErrorMsg
      };
    }

    // Wait 2 sec after request is sent before moving to the next part
    await sleep(2000);

    const savedParts = [];
    if (contactInfo.phoneNumber) savedParts.push(`Phone: ${contactInfo.phoneNumber}`);
    if (contactInfo.portfolioUrl) savedParts.push(`Portfolio: ${contactInfo.portfolioUrl}`);

    const noteModeLabel = withNote ? "with note" : "without note";
    let statusDetailMsg = `Connection request sent ${noteModeLabel} (${methodUsed === "more_menu" ? "More menu" : "Connect button"}).`;
    if (contactInfo.opened) {
      statusDetailMsg +=
        savedParts.length > 0
          ? ` Saved ${savedParts.join(" | ")}.`
          : " Contact Info opened (no phone or portfolio found).";
    } else {
      statusDetailMsg += " Could not open Contact Info.";
    }

    return {
      success: true,
      status: "sent",
      method: methodUsed,
      profileId,
      profileName: fullName,
      note: finalNote,
      contactInfo,
      message: statusDetailMsg
    };
  }

  // ==========================================
  // CONTACT INFO OPENER & PORTFOLIO/PHONE EXTRACTOR
  // ==========================================
  function isContactInfoModal(modal) {
    if (!modal) return false;
    const txt = (modal.innerText || "").toLowerCase();
    if (
      txt.includes("add a note") ||
      txt.includes("send without a note") ||
      txt.includes("weekly invitation limit")
    ) {
      return false;
    }
    if (
      queryAllDeep(
        modal,
        ".pv-contact-info, .ci-vanity-url, .ci-phone, .ci-websites, .ci-email, .pv-contact-info__contact-type"
      ).length > 0
    ) {
      return true;
    }
    const headings = queryAllDeep(modal, "h1, h2, h3");
    if (headings.some((h) => (h.innerText || "").toLowerCase().includes("contact info"))) {
      return true;
    }
    if (
      window.location.href.toLowerCase().includes("/overlay/contact-info") &&
      (txt.includes("profile") || txt.includes("phone") || txt.includes("website") || txt.includes("email") || txt.includes("contact info"))
    ) {
      return true;
    }
    return false;
  }

  function findContactInfoModal() {
    const modals = queryAllDeep(
      document,
      "dialog[open], dialog, [role='dialog'], [role='alertdialog'], [aria-modal='true'], .artdeco-modal, [data-test-modal-id]"
    );
    for (const modal of modals) {
      if (closestDeep(modal, "#msg-overlay, .msg-overlay-list-bubble")) continue;
      if (isElementVisible(modal) && isContactInfoModal(modal)) {
        return modal;
      }
    }
    return null;
  }

  function findContactInfoTrigger() {
    const visibleMains = queryAllDeep(document, "main").filter((m) => isElementVisible(m));
    const mainEl = visibleMains[0] || document.body;

    const searchScopes = [mainEl, document];
    for (const scope of searchScopes) {
      const candidates = queryAllDeep(scope, "a, button, [role='button']").filter(
        (el) => !isExcludedContainer(el) && isElementVisible(el) && isElementEnabled(el)
      );

      // Pass 1: Explicit Contact Info id or overlay href
      const byHrefOrId = candidates.find((el) => {
        const href = (el.getAttribute("href") || "").toLowerCase();
        const id = (el.id || "").toLowerCase();
        return id === "top-card-text-details-contact-info" || href.includes("/overlay/contact-info");
      });
      if (byHrefOrId) return byHrefOrId;

      // Pass 2: Text / aria-label match
      const byLabel = candidates.find((el) => {
        const { text, aria } = getActionTextAndAria(el);
        return (
          text === "contact info" ||
          aria === "contact info" ||
          (text.length <= 35 && /\bcontact info\b/i.test(text)) ||
          /\bcontact info\b/i.test(aria)
        );
      });
      if (byLabel) return byLabel;
    }

    return null;
  }

  function unwrapExternalUrl(rawHref) {
    if (!rawHref || typeof rawHref !== "string") return "";
    let href = rawHref.trim();
    if (!href || href.startsWith("#") || /^(javascript|mailto|tel):/i.test(href)) {
      return "";
    }
    try {
      const parsed = new URL(href, window.location.origin);
      const host = parsed.hostname.toLowerCase();
      if (
        host.endsWith("linkedin.com") &&
        (parsed.pathname.includes("/redir/redirect") || parsed.pathname.includes("/safety/go"))
      ) {
        const target = parsed.searchParams.get("url") || parsed.searchParams.get("u");
        if (target) {
          return decodeURIComponent(target).trim();
        }
      }
      return parsed.href;
    } catch (e) {
      return href;
    }
  }

  function isExternalPortfolioUrl(urlStr) {
    if (!urlStr || typeof urlStr !== "string") return false;
    const raw = urlStr.trim();
    if (!raw || /^mailto:/i.test(raw) || raw.includes("@")) return false;
    try {
      const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
      const parsed = new URL(normalized);
      const host = parsed.hostname.toLowerCase();
      if (!host || !host.includes(".")) return false;
      if (
        host === "linkedin.com" ||
        host.endsWith(".linkedin.com") ||
        host === "licdn.com" ||
        host.endsWith(".licdn.com")
      ) {
        return false;
      }
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch (e) {
      return false;
    }
  }

  function normalizeExternalUrl(rawUrl) {
    if (!rawUrl) return "";
    const trimmed = rawUrl.trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(trimmed)) {
      return `https://${trimmed}`;
    }
    return trimmed;
  }

  function cleanPhoneCandidate(raw) {
    if (!raw || typeof raw !== "string") return "";
    let cleaned = raw
      .replace(/\((?:mobile|work|home|other|main|office|cell|fax|personal)\)/gi, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!cleaned) return "";
    const digits = (cleaned.match(/\d/g) || []).length;
    if (digits < 7 || digits > 18) return "";
    if (!/^[+\d\s().-]{7,28}(?:\s*(?:ext\.?|x)\s*\d{1,6})?$/i.test(cleaned)) return "";
    return cleaned;
  }

  function extractContactDetailsFromModal(modal, profileId) {
    const phoneSet = new Set();
    const portfolioEntries = [];
    const seenUrls = new Set();

    const addPortfolio = (url, isPriorityPortfolio = false) => {
      const unwrapped = unwrapExternalUrl(url) || url;
      const normalized = normalizeExternalUrl(unwrapped);
      if (!isExternalPortfolioUrl(normalized)) return;
      const key = normalized.toLowerCase().replace(/\/+$/, "");
      if (seenUrls.has(key)) return;
      seenUrls.add(key);
      portfolioEntries.push({ url: normalized, priority: isPriorityPortfolio ? 1 : 0 });
    };

    // 1. Direct tel: links anywhere in modal
    queryAllDeep(modal, "a[href^='tel:']").forEach((a) => {
      const rawTel = (a.getAttribute("href") || "").replace(/^tel:/i, "").trim() || (a.innerText || "");
      const phone = cleanPhoneCandidate(rawTel);
      if (phone) phoneSet.add(phone);
    });

    // 2. Classic LinkedIn Contact Info sections
    const phoneSections = queryAllDeep(modal, ".ci-phone, section[class*='ci-phone']");
    phoneSections.forEach((sec) => {
      queryAllDeep(sec, "li, span, a, p").forEach((el) => {
        if (!isElementVisible(el)) return;
        const phone = cleanPhoneCandidate(el.innerText || el.textContent || "");
        if (phone) phoneSet.add(phone);
      });
    });

    const websiteSections = queryAllDeep(modal, ".ci-websites, section[class*='ci-websites']");
    websiteSections.forEach((sec) => {
      queryAllDeep(sec, "li, div").forEach((row) => {
        const rowText = (row.innerText || "").toLowerCase();
        const isPriority = rowText.includes("portfolio");
        queryAllDeep(row, "a[href]").forEach((a) => {
          const href = a.getAttribute("href") || "";
          const label = (a.innerText || "").trim();
          addPortfolio(href || label, isPriority);
        });
      });
      queryAllDeep(sec, "a[href]").forEach((a) => {
        const parentText = (a.parentElement ? a.parentElement.innerText : "").toLowerCase();
        addPortfolio(a.getAttribute("href") || a.innerText || "", parentText.includes("portfolio"));
      });
    });

    // 3. Generic / SDUI React section scanning by heading label ("Phone", "Website", "Portfolio")
    const sectionHeadingNodes = queryAllDeep(modal, "h2, h3, h4, p, span, div").filter((el) => {
      if (!isElementVisible(el)) return false;
      const t = (el.innerText || "").replace(/\s+/g, " ").trim().toLowerCase();
      return (
        t === "phone" ||
        t === "phone number" ||
        t === "phone numbers" ||
        t === "mobile" ||
        t === "website" ||
        t === "websites" ||
        t === "portfolio" ||
        t === "company website" ||
        t === "personal website"
      );
    });

    const KNOWN_CONTACT_LABELS = new Set([
      "phone",
      "phone number",
      "phone numbers",
      "mobile",
      "website",
      "websites",
      "portfolio",
      "company website",
      "personal website",
      "email",
      "birthday",
      "connected",
      "address",
      "im"
    ]);

    const findSectionContainer = (labelEl) => {
      let cur = labelEl.parentElement;
      for (let i = 0; i < 4 && cur && cur !== modal; i++) {
        const headingsInside = queryAllDeep(cur, "h2, h3, h4").filter((h) => isElementVisible(h));
        const labelHits = queryAllDeep(cur, "h2, h3, h4, p, span, div").filter((node) => {
          if (!isElementVisible(node) || node.children.length > 0) return false;
          const nt = (node.innerText || "").replace(/\s+/g, " ").trim().toLowerCase();
          return KNOWN_CONTACT_LABELS.has(nt);
        });
        if (headingsInside.length <= 1 && labelHits.length <= 1) {
          const curTxt = (cur.innerText || "").trim();
          const lblTxt = (labelEl.innerText || "").trim();
          if (curTxt.length > lblTxt.length || queryAllDeep(cur, "a[href]").length > 0) {
            return cur;
          }
        }
        cur = cur.parentElement;
      }
      return labelEl.parentElement;
    };

    sectionHeadingNodes.forEach((lbl) => {
      const t = (lbl.innerText || "").replace(/\s+/g, " ").trim().toLowerCase();
      const container = findSectionContainer(lbl);
      if (!container) return;

      if (t.includes("phone") || t === "mobile") {
        queryAllDeep(container, "li, span, p, a, div").forEach((el) => {
          if (el === lbl || !isElementVisible(el)) return;
          const phone = cleanPhoneCandidate(el.innerText || el.textContent || "");
          if (phone) phoneSet.add(phone);
        });
      } else if (t.includes("website") || t.includes("portfolio")) {
        const isPortfolioHeading = t.includes("portfolio");
        queryAllDeep(container, "a[href]").forEach((a) => {
          const parentText = (a.parentElement ? a.parentElement.innerText : "").toLowerCase();
          addPortfolio(
            a.getAttribute("href") || a.innerText || "",
            isPortfolioHeading || parentText.includes("portfolio")
          );
        });
        // Plain-text URL fallback inside Website/Portfolio section
        const lines = (container.innerText || "").split(/\r?\n/);
        lines.forEach((line) => {
          const cleanLine = line.replace(/\((?:portfolio|personal|company|blog|other|rss feed)\)/gi, "").trim();
          if (
            cleanLine &&
            cleanLine.toLowerCase() !== t &&
            (/^(?:https?:\/\/|www\.)/i.test(cleanLine) || /^[a-z0-9-]+(?:\.[a-z0-9-]+)+\/\S*$/i.test(cleanLine))
          ) {
            addPortfolio(cleanLine, isPortfolioHeading || line.toLowerCase().includes("portfolio"));
          }
        });
      }
    });

    // 4. Fallback: external non-LinkedIn links inside Contact Info modal (excluding IM/Twitter/Email/Profile sections)
    if (portfolioEntries.length === 0) {
      queryAllDeep(modal, "a[href]").forEach((a) => {
        if (!isElementVisible(a)) return;
        if (
          closestDeep(
            a,
            ".ci-vanity-url, .ci-email, .ci-phone, .ci-ims, .ci-twitter, .ci-address, .ci-birthday, .ci-connected"
          )
        ) {
          return;
        }
        const href = a.getAttribute("href") || "";
        const parentText = (a.parentElement ? a.parentElement.innerText : "").toLowerCase();
        addPortfolio(href, parentText.includes("portfolio"));
      });
    }

    // Sort explicit (Portfolio) entries first while preserving discovery order otherwise
    portfolioEntries.sort((a, b) => b.priority - a.priority);

    return {
      linkedinId: profileId,
      phoneNumbers: Array.from(phoneSet),
      portfolioUrls: portfolioEntries.map((e) => e.url)
    };
  }

  async function closeContactInfoModal(modal) {
    if (!modal) return true;

    const findCloseBtn = (container) =>
      queryAllDeep(
        container,
        "button[aria-label*='dismiss' i], button[aria-label*='close' i], [role='button'][aria-label*='dismiss' i], [role='button'][aria-label*='close' i], button.artdeco-modal__dismiss, [data-test-modal-close-btn]"
      ).find((b) => isElementVisible(b) && isElementEnabled(b));

    const closeBtn = findCloseBtn(modal) || findCloseBtn(document);
    if (closeBtn) {
      closeBtn.click();
    } else {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    }

    for (let i = 0; i < 10; i++) {
      await sleep(200);
      if (!findContactInfoModal()) return true;
      if (i === 3) {
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      }
      if (i === 6 && window.location.href.toLowerCase().includes("/overlay/contact-info")) {
        window.history.back();
      }
    }

    return !findContactInfoModal();
  }

  async function openAndExtractContactInfo(profileId, fullName) {
    scrollToProfileTopFast();
    await sleep(500);

    let trigger = findContactInfoTrigger();
    if (!trigger) {
      await sleep(800);
      trigger = findContactInfoTrigger();
    }

    if (!trigger) {
      return {
        opened: false,
        linkedinId: profileId,
        profileUrl: cleanProfileUrl(profileId),
        name: fullName,
        phoneNumber: "",
        phoneNumbers: [],
        portfolioUrl: "",
        portfolioUrls: []
      };
    }

    trigger.scrollIntoView({ behavior: "smooth", block: "center" });
    await sleep(400);
    trigger.click();

    let modal = null;
    for (let i = 0; i < 25; i++) {
      await sleep(250);
      modal = findContactInfoModal();
      if (modal) break;
      if (i === 5) {
        ["pointerdown", "mousedown", "pointerup", "mouseup"].forEach((evtType) => {
          try {
            trigger.dispatchEvent(new MouseEvent(evtType, { bubbles: true, cancelable: true, view: window }));
          } catch (e) { }
        });
      }
    }

    if (!modal) {
      return {
        opened: false,
        linkedinId: profileId,
        profileUrl: cleanProfileUrl(profileId),
        name: fullName,
        phoneNumber: "",
        phoneNumbers: [],
        portfolioUrl: "",
        portfolioUrls: []
      };
    }

    // Wait for Contact Info details inside modal to finish loading
    for (let i = 0; i < 12; i++) {
      const loader = queryAllDeep(modal, ".artdeco-loader, [role='progressbar']").find((el) =>
        isElementVisible(el)
      );
      const hasSection =
        queryAllDeep(modal, ".pv-contact-info__contact-type, a[href], section").length > 0;
      if (!loader && hasSection) break;
      await sleep(250);
    }
    await sleep(500);

    const extracted = extractContactDetailsFromModal(modal, profileId);
    await sleep(300);
    const closed = await closeContactInfoModal(modal);

    return {
      opened: true,
      closed,
      linkedinId: profileId,
      profileUrl: cleanProfileUrl(profileId),
      name: fullName,
      phoneNumber: extracted.phoneNumbers.join(", "),
      phoneNumbers: extracted.phoneNumbers,
      portfolioUrl: extracted.portfolioUrls.join(", "),
      portfolioUrls: extracted.portfolioUrls
    };
  }

  // ==========================================
  // FLOATING "+" CONNECTION REQUEST BUTTON (ANIMATION ONLY)
  // ==========================================
  (function initFloatingRequestButton() {
    if (typeof window.__licFloatingBtnCleanup === "function") {
      try {
        window.__licFloatingBtnCleanup();
      } catch (e) { }
    }

    const HOST_ID = "lic-floating-request-root";
    const DEFAULT_NOTE =
      "Hi {name}, I came across your profile on LinkedIn and would love to connect!";

    let hostEl = null;
    let shadow = null;
    let fabBtn = null;
    let isSending = false;
    let stateTimer = null;

    const THEME_COLORS = {
      "linkedin-dark": { bg: "#0a66c2", hover: "#004182" },
      "linkedin-light": { bg: "#0a66c2", hover: "#004182" },
      "midnight-blue": { bg: "#2563eb", hover: "#1d4ed8" },
      "emerald-green": { bg: "#2d7a5e", hover: "#23604a" },
      "royal-purple": { bg: "#5259b5", hover: "#424899" },
      "crimson-red": { bg: "#9e3d45", hover: "#823037" },
      "amber-gold": { bg: "#996d2f", hover: "#7d5824" },
      "ocean-teal": { bg: "#2d7a74", hover: "#23615c" },
      "rose-pink": { bg: "#8f475b", hover: "#733748" },
      "slate-mint": { bg: "#0f766e", hover: "#0d5e58" },
      "nano-banana": { bg: "#3d3a4b", hover: "#2c2938" }
    };

    let currentCap = 50;
    let currentSent = 0;
    let currentNote = DEFAULT_NOTE;
    let currentTheme = "linkedin-dark";
    let fabEnabled = true;
    let fabPositionLocked = true;
    let fabRightPx = 38;
    let fabBottomPx = 57;
    let fabJustDragged = false;
    let removeDragListeners = null;

    function applyFabPosition() {
      if (!hostEl) return;
      hostEl.style.right = `${fabRightPx}px`;
      hostEl.style.bottom = `${fabBottomPx}px`;
    }

    function applyFabLockStyle() {
      if (!fabBtn) return;
      fabBtn.classList.toggle("is-unlocked", !fabPositionLocked);
    }

    function applyFabTheme(themeId) {
      let resolved = themeId || "auto";
      if (resolved === "auto") {
        const prefersDark =
          window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
        resolved = prefersDark ? "linkedin-dark" : "linkedin-light";
      }
      currentTheme = resolved;
      if (!hostEl) return;
      const palette = THEME_COLORS[currentTheme] || THEME_COLORS["linkedin-dark"];
      hostEl.style.setProperty("--lic-fab-bg", palette.bg);
      hostEl.style.setProperty("--lic-fab-hover", palette.hover);
    }

    function isProfilePage() {
      return (
        /\/in\//i.test(window.location.pathname) &&
        Boolean(extractIdFromUrl(window.location.href))
      );
    }

    function setFabState(state) {
      if (!fabBtn) return;
      if (stateTimer) {
        clearTimeout(stateTimer);
        stateTimer = null;
      }
      fabBtn.classList.remove("is-sending", "is-success", "is-error", "is-warn");
      if (state) {
        fabBtn.classList.add(`is-${state}`);
      }
      if (state === "success" || state === "error" || state === "warn") {
        stateTimer = setTimeout(() => {
          if (fabBtn) {
            fabBtn.classList.remove("is-success", "is-error", "is-warn");
          }
        }, 1800);
      }
    }

    function syncStateFromStorage() {
      try {
        chrome.storage.local.get(
          [
            "requestCap",
            "requestsSentCount",
            "customConnectNote",
            "selectedTheme",
            "floatingBtnEnabled",
            "fabPositionLocked",
            "fabRightPx",
            "fabBottomPx"
          ],
          (res) => {
            if (chrome.runtime.lastError) return;
            currentCap = Math.max(1, parseInt(res.requestCap, 10) || 50);
            currentSent = Math.max(0, parseInt(res.requestsSentCount, 10) || 0);
            currentNote =
              typeof res.customConnectNote === "string"
                ? res.customConnectNote
                : DEFAULT_NOTE;
            fabEnabled = res.floatingBtnEnabled !== false;
            fabPositionLocked = res.fabPositionLocked !== false;
            fabRightPx = Math.max(0, parseInt(res.fabRightPx, 10) || 38);
            fabBottomPx = Math.max(0, parseInt(res.fabBottomPx, 10) || 57);
            applyFabTheme(res.selectedTheme || "linkedin-dark");
            applyFabPosition();
            applyFabLockStyle();
            refreshVisibility();
          }
        );
      } catch (e) { }
    }

    function saveSuccessToStorage(res, noteText) {
      try {
        chrome.storage.local.get(
          ["requestsSentCount", "savedContacts", "extractedProfiles"],
          (data) => {
            if (chrome.runtime.lastError) return;

            const nextSent = (Math.max(0, parseInt(data.requestsSentCount, 10) || 0)) + 1;
            const updates = { requestsSentCount: nextSent };

            const contactInfo = (res && res.contactInfo) || {};
            const profileId = (contactInfo.linkedinId || (res && res.profileId) || "").trim();
            const phoneNumber = (contactInfo.phoneNumber || "").trim();
            const portfolioUrl = (contactInfo.portfolioUrl || "").trim();

            if (profileId && (phoneNumber || portfolioUrl)) {
              const savedContacts = Array.isArray(data.savedContacts) ? data.savedContacts : [];
              const idKey = profileId.toLowerCase();
              const existing = savedContacts.find(
                (c) => c && c.linkedinId && c.linkedinId.toLowerCase() === idKey
              );
              const record = {
                linkedinId: profileId,
                name:
                  contactInfo.name ||
                  (res && res.profileName) ||
                  (existing && existing.name) ||
                  profileId,
                profileUrl:
                  contactInfo.profileUrl ||
                  (existing && existing.profileUrl) ||
                  `https://www.linkedin.com/in/${profileId}/`,
                phoneNumber: phoneNumber || (existing && existing.phoneNumber) || "",
                portfolioUrl: portfolioUrl || (existing && existing.portfolioUrl) || "",
                savedAt: new Date().toISOString()
              };
              const filtered = savedContacts.filter(
                (c) => !(c && c.linkedinId && c.linkedinId.toLowerCase() === idKey)
              );
              filtered.unshift(record);
              updates.savedContacts = filtered;
            }

            if (profileId && Array.isArray(data.extractedProfiles) && data.extractedProfiles.length > 0) {
              const idx = data.extractedProfiles.findIndex(
                (p) => p && p.id && p.id.toLowerCase() === profileId.toLowerCase()
              );
              if (idx !== -1) {
                const nextProfiles = [...data.extractedProfiles];
                nextProfiles[idx] = {
                  ...nextProfiles[idx],
                  connectionStatus: "sent",
                  viewed: true,
                  noteSent: (res && res.note) || noteText,
                  ...(phoneNumber ? { phoneNumber } : {}),
                  ...(portfolioUrl ? { portfolioUrl } : {})
                };
                updates.extractedProfiles = nextProfiles;
              }
            }

            chrome.storage.local.set(updates);
          }
        );
      } catch (e) { }
    }

    async function handleSendClick() {
      if (fabJustDragged) {
        fabJustDragged = false;
        return;
      }
      if (isSending) return;

      const latest = await new Promise((resolve) => {
        try {
          chrome.storage.local.get(
            [
              "requestCap",
              "requestsSentCount",
              "openLockUntil",
              "openLockMinutes",
              "customConnectNote",
              "globalSendWithNote"
            ],
            (res) => resolve(res || {})
          );
        } catch (e) {
          resolve({});
        }
      });

      currentCap = Math.max(1, parseInt(latest.requestCap, 10) || 50);
      currentSent = Math.max(0, parseInt(latest.requestsSentCount, 10) || 0);
      const lockUntil = Math.max(0, parseInt(latest.openLockUntil, 10) || 0);
      const lockMins = Math.max(0, parseInt(latest.openLockMinutes, 10) || 90);
      const withNote = latest.globalSendWithNote !== false;
      currentNote =
        typeof latest.customConnectNote === "string"
          ? latest.customConnectNote
          : DEFAULT_NOTE;

      if (lockUntil > Date.now()) {
        setFabState("warn");
        return;
      }

      const noteText = (currentNote || "").trim();
      if (withNote && !noteText) {
        setFabState("error");
        return;
      }

      if (currentCap > 0 && currentSent >= currentCap) {
        if (lockMins > 0) {
          try {
            chrome.storage.local.set({ openLockUntil: Date.now() + lockMins * 60 * 1000 });
          } catch (e) { }
        }
        setFabState("warn");
        return;
      }

      isSending = true;
      fabBtn.disabled = true;
      setFabState("sending");

      try {
        const res = await sendConnectionRequestOnProfile(noteText, withNote);
        if (res && res.success) {
          saveSuccessToStorage(res, noteText);
          setFabState("success");
        } else {
          setFabState(res && res.status === "pending" ? "warn" : "error");
        }
      } catch (err) {
        setFabState("error");
      } finally {
        isSending = false;
        if (fabBtn) fabBtn.disabled = false;
      }
    }

    function createWidget() {
      if (removeDragListeners) removeDragListeners();
      const existing = document.getElementById(HOST_ID);
      if (existing) existing.remove();

      hostEl = document.createElement("div");
      hostEl.id = HOST_ID;
      hostEl.style.cssText =
        `position: fixed; right: ${fabRightPx}px; bottom: ${fabBottomPx}px; z-index: 2147483647;`;

      shadow = hostEl.attachShadow({ mode: "open" });

      const style = document.createElement("style");
      style.textContent = `
        :host {
          all: initial;
        }
        .lic-fab {
          position: relative;
          width: 48px;
          height: 48px;
          border-radius: 50%;
          border: 1px solid rgba(255, 255, 255, 0.2);
          background: var(--lic-fab-bg, #0a66c2);
          color: #ffffff;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.32);
          transition: background-color 0.2s ease, opacity 0.2s ease, box-shadow 0.2s ease;
          padding: 0;
          outline: none;
        }
        .lic-fab:hover:not(:disabled) {
          background: var(--lic-fab-hover, #004182);
          box-shadow: 0 6px 18px rgba(0, 0, 0, 0.42);
        }
        .lic-fab:disabled {
          cursor: wait;
        }
        .lic-icon {
          width: 22px;
          height: 22px;
          display: block;
          transition: opacity 0.2s ease;
        }
        .lic-fab.is-sending {
          opacity: 0.65;
        }
        .lic-check {
          display: none;
        }
        .lic-fab.is-success {
          background: #057642;
          box-shadow: 0 4px 14px rgba(5, 118, 66, 0.4);
        }
        .lic-fab.is-success .lic-plus { display: none; }
        .lic-fab.is-success .lic-check { display: block; }
        .lic-fab.is-error {
          background: #cc1016;
          box-shadow: 0 4px 14px rgba(204, 16, 22, 0.4);
        }
        .lic-fab.is-warn {
          background: #b24020;
          box-shadow: 0 4px 14px rgba(178, 64, 32, 0.4);
        }
        .lic-fab.is-unlocked {
          cursor: grab;
          outline: 2px dashed rgba(255, 255, 255, 0.85);
          outline-offset: 3px;
        }
        .lic-fab.is-unlocked:active {
          cursor: grabbing;
        }
      `;

      fabBtn = document.createElement("button");
      fabBtn.type = "button";
      fabBtn.className = "lic-fab";
      fabBtn.setAttribute("aria-label", "Send Connection Request");

      fabBtn.innerHTML = `
        <svg class="lic-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <g class="lic-plus">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </g>
          <polyline class="lic-check" points="5 13 10 18 19 7"></polyline>
        </svg>
      `;

      fabBtn.addEventListener("click", handleSendClick);

      // Drag & drop only when unlocked in Settings
      let dragging = false;
      let moved = false;
      let startX = 0;
      let startY = 0;
      let origRight = fabRightPx;
      let origBottom = fabBottomPx;

      fabBtn.addEventListener("mousedown", (e) => {
        if (fabPositionLocked || e.button !== 0) return;
        e.preventDefault();
        dragging = true;
        moved = false;
        startX = e.clientX;
        startY = e.clientY;
        origRight = fabRightPx;
        origBottom = fabBottomPx;
      });

      const onMouseMove = (e) => {
        if (!dragging || fabPositionLocked || !hostEl) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
          moved = true;
        }
        const maxRight = Math.max(0, window.innerWidth - 56);
        const maxBottom = Math.max(0, window.innerHeight - 56);
        fabRightPx = Math.min(Math.max(0, Math.round(origRight - dx)), maxRight);
        fabBottomPx = Math.min(Math.max(0, Math.round(origBottom - dy)), maxBottom);
        applyFabPosition();
      };

      const onMouseUp = () => {
        if (!dragging) return;
        dragging = false;
        if (moved) {
          fabJustDragged = true;
          setTimeout(() => { fabJustDragged = false; }, 100);
          try {
            chrome.storage.local.set({ fabRightPx: fabRightPx, fabBottomPx: fabBottomPx });
          } catch (err) { }
        }
      };

      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);

      shadow.appendChild(style);
      shadow.appendChild(fabBtn);
      (document.body || document.documentElement).appendChild(hostEl);
      applyFabTheme(currentTheme);
      applyFabLockStyle();

      return () => {
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
      };
    }

    function refreshVisibility() {
      if (fabEnabled && isProfilePage()) {
        if (!hostEl || !document.contains(hostEl)) {
          if (removeDragListeners) removeDragListeners();
          removeDragListeners = createWidget();
          syncStateFromStorage();
        }
      } else if (hostEl) {
        if (removeDragListeners) {
          removeDragListeners();
          removeDragListeners = null;
        }
        hostEl.remove();
        hostEl = null;
        shadow = null;
        fabBtn = null;
      }
    }

    const storageListener = (changes, areaName) => {
      if (areaName !== "local") return;
      if (changes.requestCap !== undefined) {
        currentCap = Math.max(1, parseInt(changes.requestCap.newValue, 10) || 50);
      }
      if (changes.requestsSentCount !== undefined) {
        currentSent = Math.max(0, parseInt(changes.requestsSentCount.newValue, 10) || 0);
      }
      if (changes.customConnectNote !== undefined) {
        currentNote =
          typeof changes.customConnectNote.newValue === "string"
            ? changes.customConnectNote.newValue
            : DEFAULT_NOTE;
      }
      if (changes.selectedTheme !== undefined) {
        applyFabTheme(changes.selectedTheme.newValue);
      }
      if (changes.floatingBtnEnabled !== undefined) {
        fabEnabled = changes.floatingBtnEnabled.newValue !== false;
        refreshVisibility();
      }
      if (changes.fabPositionLocked !== undefined) {
        fabPositionLocked = changes.fabPositionLocked.newValue !== false;
        applyFabLockStyle();
      }
      if (changes.fabRightPx !== undefined) {
        fabRightPx = Math.max(0, parseInt(changes.fabRightPx.newValue, 10) || 38);
        applyFabPosition();
      }
      if (changes.fabBottomPx !== undefined) {
        fabBottomPx = Math.max(0, parseInt(changes.fabBottomPx.newValue, 10) || 57);
        applyFabPosition();
      }
    };

    try {
      chrome.storage.onChanged.addListener(storageListener);
    } catch (e) { }

    window.addEventListener("popstate", refreshVisibility);
    window.addEventListener("hashchange", refreshVisibility);
    const navInterval = setInterval(refreshVisibility, 800);

    syncStateFromStorage();
    refreshVisibility();

    window.__licFloatingBtnCleanup = () => {
      clearInterval(navInterval);
      if (stateTimer) clearTimeout(stateTimer);
      window.removeEventListener("popstate", refreshVisibility);
      window.removeEventListener("hashchange", refreshVisibility);
      try {
        chrome.storage.onChanged.removeListener(storageListener);
      } catch (e) { }
      if (removeDragListeners) removeDragListeners();
      const existing = document.getElementById(HOST_ID);
      if (existing) existing.remove();
    };
  })();

  // ==========================================
  // EXTENSION MESSAGING LISTENER
  // ==========================================
  if (window.__licExtMsgListener) {
    try {
      chrome.runtime.onMessage.removeListener(window.__licExtMsgListener);
    } catch (e) { }
  }

  let isSearchConnecting = false;
  let isSearchPaused = false;
  let abortSearchConnect = false;

  async function sendSearchResultsOneByOne(
    noteTemplate,
    runCap = 15,
    autoNextPage = true,
    withNote = true
  ) {
    if (isSearchConnecting) {
      return { success: false, message: "Already sending requests on this search page." };
    }
    const rawTemplate = (noteTemplate || "").trim();
    if (withNote && !rawTemplate) {
      return { success: false, message: "Custom note is required before sending." };
    }

    isSearchConnecting = true;
    isSearchPaused = false;
    abortSearchConnect = false;
    const maxRunCap = Math.max(1, parseInt(runCap, 10) || 15);
    const randBetween = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

    let sentInRun = 0;
    let skippedInRun = 0;
    let pageNum = 1;

    while (!abortSearchConnect && sentInRun < maxRunCap) {
      const mainRoot = document.querySelector("main") || document.body;
      const allBtns = queryAllDeep(mainRoot, "button, a, [role='button']").filter(
        (el) => !isExcludedContainer(el) && isElementVisible(el) && isElementEnabled(el)
      );
      const connectBtns = allBtns.filter((el) => isConnectMatch(getActionTextAndAria(el)));

      // Count visible result cards on this page that don't have a Connect button (Follow/Pending/Message)
      const resultCards = queryAllDeep(
        mainRoot,
        "li, div[class*='entity-result'], div[data-view-name*='search-entity']"
      ).filter((card) => {
        if (isExcludedContainer(card) || !isElementVisible(card)) return false;
        const hasProfile = queryAllDeep(card, "a[href*='/in/']").length > 0;
        if (!hasProfile) return false;
        const hasConnect = queryAllDeep(card, "button, a, [role='button']").some(
          (el) => isElementVisible(el) && isElementEnabled(el) && isConnectMatch(getActionTextAndAria(el))
        );
        return !hasConnect;
      });
      skippedInRun += resultCards.length;

      if (connectBtns.length === 0 && pageNum === 1) {
        try {
          chrome.runtime.sendMessage({
            action: "SEARCH_CONNECT_PROGRESS",
            done: true,
            sentInRun: 0,
            skippedInRun,
            totalFound: 0
          });
        } catch (e) { }
        isSearchConnecting = false;
        return { success: false, sentCount: 0, skippedCount: skippedInRun, message: "No Connect buttons found on this search page." };
      }

      for (let i = 0; i < connectBtns.length; i++) {
        while (isSearchPaused && !abortSearchConnect) {
          await sleep(250);
        }
        if (abortSearchConnect || sentInRun >= maxRunCap || !autoNextPage) break;

        const state = await new Promise((resolve) => {
          try {
            chrome.storage.local.get(
              ["requestCap", "requestsSentCount", "openLockUntil", "openLockMinutes"],
              (res) => resolve(res || {})
            );
          } catch (e) {
            resolve({});
          }
        });

        const cap = Math.max(1, parseInt(state.requestCap, 10) || 50);
        const sent = Math.max(0, parseInt(state.requestsSentCount, 10) || 0);
        const lockUntil = Math.max(0, parseInt(state.openLockUntil, 10) || 0);
        const lockMins = Math.max(0, parseInt(state.openLockMinutes, 10) || 90);

        if (lockUntil > Date.now() || (cap > 0 && sent >= cap)) {
          if (lockUntil <= Date.now() && lockMins > 0) {
            try {
              chrome.storage.local.set({ openLockUntil: Date.now() + lockMins * 60 * 1000 });
            } catch (e) { }
          }
          try {
            chrome.runtime.sendMessage({
              action: "SEARCH_CONNECT_PROGRESS",
              done: true,
              stoppedByCap: true,
              sentInRun,
              skippedInRun,
              totalFound: connectBtns.length,
              message: `Reached limit (${sent}/${cap}). Locked for ${lockMins} min.`
            });
          } catch (e) { }
          isSearchConnecting = false;
          return { success: sentInRun > 0, sentCount: sentInRun, stoppedByCap: true };
        }

        const btn = connectBtns[i];
        if (!document.contains(btn) || !isElementVisible(btn)) continue;

        const card = closestDeep(
          btn,
          "li, div[class*='entity-result'], div[data-view-name*='search-entity']"
        );
        let personName = "there";
        if (card) {
          const profileLink = queryAllDeep(card, "a[href*='/in/']").find((a) => {
            const txt = (a.innerText || "").replace(/\s+/g, " ").trim();
            return txt.length > 1 && txt.length < 70;
          });
          if (profileLink) {
            const cleanName = (profileLink.innerText || "")
              .replace(/View\s+.+?profile/i, "")
              .replace(/•.*$/, "")
              .replace(/\s+/g, " ")
              .trim();
            if (cleanName) personName = cleanName.split(/\s+/)[0];
          }
        }

        const finalNote = rawTemplate.replace(/\{\{?\s*(?:name|firstName)\s*\}?\}/gi, personName).trim();

        // 5-6 sec total human pacing to send request
        btn.scrollIntoView({ behavior: "smooth", block: "center" });
        await sleep(randBetween(1200, 1600));
        btn.click();

        let modal = null;
        for (let t = 0; t < 16; t++) {
          await sleep(250);
          modal = findVisibleModal();
          if (modal) break;
        }

        if (!modal) {
          skippedInRun++;
          continue;
        }

        if (withNote) {
          const addNoteBtn = queryAllDeep(modal, "button, a, [role='button']").find((el) => {
            if (!isElementVisible(el)) return false;
            const { text, aria } = getActionTextAndAria(el);
            return text.includes("add a note") || aria.includes("add a note");
          });

          if (addNoteBtn) {
            await sleep(randBetween(600, 900));
            addNoteBtn.click();
            await sleep(700);
          }

          const textarea = findVisibleTextarea(modal) || findVisibleTextarea(document);
          if (textarea) {
            await clickAndWriteNote(textarea, finalNote);
          }
        }

        const sendBtn = queryAllDeep(modal, "button, [role='button']").find((el) => {
          if (!isElementVisible(el) || !isElementEnabled(el)) return false;
          const { text, aria } = getActionTextAndAria(el);
          if (!withNote && (text === "send without a note" || aria === "send without a note")) {
            return true;
          }
          return text === "send" || text === "send invitation" || aria === "send invitation";
        });

        if (sendBtn) {
          await sleep(randBetween(1600, 2300));
          sendBtn.click();
          sentInRun++;
          const nextSent = sent + 1;
          const updates = { requestsSentCount: nextSent };
          if (cap > 0 && nextSent >= cap && lockMins > 0) {
            updates.openLockUntil = Date.now() + lockMins * 60 * 1000;
          }
          try {
            chrome.storage.local.set(updates);
          } catch (e) { }

          try {
            chrome.runtime.sendMessage({
              action: "SEARCH_CONNECT_PROGRESS",
              done: false,
              sentInRun,
              skippedInRun,
              currentIndex: i + 1,
              totalFound: connectBtns.length,
              personName: `${personName} (p.${pageNum})`
            });
          } catch (e) { }
        } else {
          skippedInRun++;
          dismissModal(modal);
        }

        // 2-3 sec cooldown after request sent
        await sleep(randBetween(2000, 3000));
      }

      if (abortSearchConnect || sentInRun >= maxRunCap || !autoNextPage) break;

      // Auto-jump to Next search page
      window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
      await sleep(1200);

      const nextPageBtn = queryAllDeep(
        document,
        "button[aria-label='Next' i], button.artdeco-pagination__button--next, [data-testid='pagination-controls-next-button-visible'], button"
      ).find((el) => {
        if (!isElementVisible(el) || !isElementEnabled(el)) return false;
        const { text, aria } = getActionTextAndAria(el);
        return (
          aria === "next" ||
          text === "next" ||
          el.classList.contains("artdeco-pagination__button--next") ||
          el.getAttribute("data-testid") === "pagination-controls-next-button-visible"
        );
      });

      if (!nextPageBtn) break;

      pageNum++;
      try {
        chrome.runtime.sendMessage({
          action: "SEARCH_CONNECT_PROGRESS",
          done: false,
          sentInRun,
          currentIndex: sentInRun,
          totalFound: maxRunCap,
          personName: `Jumping to page ${pageNum}...`
        });
      } catch (e) { }

      nextPageBtn.scrollIntoView({ behavior: "smooth", block: "center" });
      await sleep(800);
      nextPageBtn.click();
      await sleep(4000);
      window.scrollTo({ top: 0, behavior: "instant" });
      await sleep(800);
    }

    isSearchConnecting = false;
    try {
      chrome.runtime.sendMessage({
        action: "SEARCH_CONNECT_PROGRESS",
        done: true,
        aborted: abortSearchConnect,
        sentInRun,
        skippedInRun,
        totalFound: sentInRun
      });
    } catch (e) { }
    return { success: true, sentCount: sentInRun, skippedCount: skippedInRun };
  }

  // ==========================================
  // AUTO-MATCH PROFILE ENGINE (LOCATION -> EDUCATION -> FEATURED -> CONNECT)
  // ==========================================
  const US_STATE_NAMES = [
    "alabama", "alaska", "arizona", "arkansas", "california", "colorado", "connecticut",
    "delaware", "florida", "georgia", "hawaii", "idaho", "illinois", "indiana", "iowa",
    "kansas", "kentucky", "louisiana", "maine", "maryland", "massachusetts", "michigan",
    "minnesota", "mississippi", "missouri", "montana", "nebraska", "nevada", "new hampshire",
    "new jersey", "new mexico", "new york", "north carolina", "north dakota", "ohio",
    "oklahoma", "oregon", "pennsylvania", "rhode island", "south carolina", "south dakota",
    "tennessee", "texas", "utah", "vermont", "virginia", "washington", "west virginia",
    "wisconsin", "wyoming", "district of columbia", "bay area", "silicon valley", "nyc"
  ];
  const US_STATE_ABBR_RE = /,\s*(AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC)\b/;

  function isUnitedStatesLocation(text) {
    if (!text) return false;
    const lower = text.toLowerCase();
    if (lower.includes("united states") || /\busa\b/.test(lower) || /\bu\.s\.a?\b/.test(lower)) {
      return true;
    }
    if (US_STATE_ABBR_RE.test(text)) return true;
    return US_STATE_NAMES.some((st) => lower.includes(st));
  }

  function findProfileSectionByHeading(headingName) {
    const target = headingName.toLowerCase();
    const mainRoot = document.querySelector("main") || document.body;

    // 1. Check LinkedIn anchor IDs (e.g. #education, #featured)
    const anchor = document.getElementById(target);
    if (anchor && mainRoot.contains(anchor)) {
      const sec = closestDeep(anchor, "section, .artdeco-card");
      if (sec) return sec;
    }

    // 2. Check section headings (including duplicate visually-hidden text like "Education Education")
    const headings = queryAllDeep(mainRoot, "h2, h3, span").filter((el) => {
      if (isExcludedContainer(el) || !isElementVisible(el)) return false;
      const t = (el.innerText || "").replace(/\s+/g, " ").trim().toLowerCase();
      return t === target || t === `${target} ${target}`;
    });
    for (const h of headings) {
      const sec = closestDeep(h, "section, .artdeco-card");
      if (sec) return sec;
    }
    return null;
  }

  function getTopCardLocationText() {
    const { h1 } = collectTopCardActions();
    const topCard = h1 ? closestDeep(h1, "section, .artdeco-card") : (document.querySelector("main") || document.body);
    if (!topCard) return "";
    const candidates = queryAllDeep(topCard, "span, div, p").filter((el) => {
      if (!isElementVisible(el) || el.children.length > 0) return false;
      const t = (el.innerText || "").replace(/\s+/g, " ").trim();
      return t.length >= 4 && t.length <= 90 && (t.includes(",") || isUnitedStatesLocation(t));
    });
    const usMatch = candidates.find((el) => isUnitedStatesLocation(el.innerText || ""));
    if (usMatch) return (usMatch.innerText || "").trim();
    const locFallback = candidates.find((el) => {
      const t = (el.innerText || "").toLowerCase();
      return !t.includes("connection") && !t.includes("follower") && !t.includes("mutual");
    });
    return locFallback ? (locFallback.innerText || "").trim() : "";
  }

  const MONTH_MAP = {
    jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
    may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8,
    sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12
  };

  function getLatestEducationEndDate(eduSection) {
    if (!eduSection) return null;
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    const text = eduSection.innerText || "";
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const entries = [];

    const parseMonth = (str) => {
      const m = str.match(/\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i);
      return m ? (MONTH_MAP[m[1].toLowerCase()] || null) : null;
    };

    for (const line of lines) {
      if (!/[-–—]/.test(line)) continue;
      const parts = line.split(/[-–—]/);
      if (parts.length < 2) continue;
      const rightSide = parts[parts.length - 1].trim().toLowerCase();
      if (rightSide.includes("present") || rightSide.includes("expected")) {
        const yrMatch = rightSide.match(/\b(19\d{2}|20\d{2})\b/);
        const mo = parseMonth(rightSide);
        entries.push({
          year: yrMatch ? parseInt(yrMatch[1], 10) : currentYear,
          month: mo || currentMonth,
          hasMonth: Boolean(mo || !yrMatch)
        });
      } else {
        const yrMatch = rightSide.match(/\b(19\d{2}|20\d{2})\b/);
        if (yrMatch) {
          const mo = parseMonth(rightSide);
          entries.push({
            year: parseInt(yrMatch[1], 10),
            month: mo || 12,
            hasMonth: Boolean(mo)
          });
        }
      }
    }

    if (entries.length === 0) {
      const allYears = Array.from(text.matchAll(/\b(19\d{2}|20\d{2})\b/g)).map((m) => parseInt(m[1], 10));
      if (allYears.length > 0) {
        return { year: Math.max(...allYears), month: 12, hasMonth: false };
      }
      return null;
    }

    entries.sort((a, b) => (b.year * 12 + b.month) - (a.year * 12 + a.month));
    return entries[0];
  }

  async function evaluateProfileAndAct(options = {}) {
    const profileId = extractIdFromUrl(window.location.href);
    if (!profileId || !/\/in\//i.test(window.location.pathname)) {
      return { success: false, action: "not_profile", message: "Not a profile page." };
    }

    const highlightSectionBlue = (el) => {
      if (!el) return () => {};
      const prevOutline = el.style.outline;
      const prevOutlineOffset = el.style.outlineOffset;
      const prevBoxShadow = el.style.boxShadow;
      const prevRadius = el.style.borderRadius;
      const prevTransition = el.style.transition;
      el.style.transition = "outline 0.2s ease, box-shadow 0.2s ease";
      el.style.outline = "2.5px solid #0a66c2";
      el.style.outlineOffset = "2px";
      el.style.boxShadow = "0 0 0 4px rgba(10, 102, 194, 0.22)";
      el.style.borderRadius = "10px";
      return () => {
        el.style.outline = prevOutline;
        el.style.outlineOffset = prevOutlineOffset;
        el.style.boxShadow = prevBoxShadow;
        el.style.borderRadius = prevRadius;
        el.style.transition = prevTransition;
      };
    };

    const smoothScrollToY = (targetY) => {
      try {
        window.scrollTo({ top: targetY, behavior: "smooth" });
      } catch (e) { }
      const mainEl = document.querySelector("main") || document.body;
      let cur = mainEl;
      while (cur && cur !== document.documentElement) {
        if (cur.scrollHeight > cur.clientHeight + 20) {
          try {
            cur.scrollTo({ top: targetY, behavior: "smooth" });
          } catch (e) {
            cur.scrollTop = targetY;
          }
        }
        cur = cur.parentElement;
      }
    };

    const getScrollHeight = () => {
      const mainEl = document.querySelector("main") || document.body;
      let maxH = Math.max(document.body.scrollHeight || 0, document.documentElement.scrollHeight || 0);
      let cur = mainEl;
      while (cur && cur !== document.documentElement) {
        if (cur.scrollHeight > maxH) maxH = cur.scrollHeight;
        cur = cur.parentElement;
      }
      return maxH;
    };

    await waitForProfilePageLoaded(15000);
    smoothScrollToY(0);
    await sleep(1000);

    const { h1 } = collectTopCardActions();
    const fullName = h1 ? h1.innerText.replace(/\s+/g, " ").trim() : profileId;
    const topCardSection = h1 ? closestDeep(h1, "section, .artdeco-card") : null;
    const clearTopHighlight = highlightSectionBlue(topCardSection);
    await sleep(1000);
    clearTopHighlight();

    const locationText = getTopCardLocationText();
    if (!isUnitedStatesLocation(locationText)) {
      return {
        success: true,
        action: "skipped_location",
        profileId,
        profileName: fullName,
        locationText,
        message: `Skipped: Location "${locationText || "none"}" is not United States.`
      };
    }

    // Smooth scroll animation down the profile until Education is found
    let eduSection = findProfileSectionByHeading("Education");
    for (const frac of [0.28, 0.52, 0.75, 0.92]) {
      if (eduSection) break;
      smoothScrollToY(Math.round(getScrollHeight() * frac));
      await sleep(900);
      eduSection = findProfileSectionByHeading("Education");
    }

    // Step 2: Wait 1 sec -> scroll Education to center of screen -> wait 1 sec -> blue border -> wait 1 sec -> check
    await sleep(1000);
    let clearEduHighlight = () => {};
    if (eduSection) {
      eduSection.scrollIntoView({ behavior: "smooth", block: "center" });
      await sleep(1000);
      clearEduHighlight = highlightSectionBlue(eduSection);
    }
    await sleep(1000);

    const latestEnd = getLatestEducationEndDate(eduSection);
    clearEduHighlight();
    const eduFrom = parseInt(options.eduFrom, 10) || 2024;
    const eduFromMonth = parseInt(options.eduFromMonth, 10) || 1;
    const eduTo = parseInt(options.eduTo, 10) || 2027;
    const eduToMonth = parseInt(options.eduToMonth, 10) || 12;
    const minScore = Math.min(eduFrom * 12 + eduFromMonth, eduTo * 12 + eduToMonth);
    const maxScore = Math.max(eduFrom * 12 + eduFromMonth, eduTo * 12 + eduToMonth);

    let eduMatched = false;
    if (latestEnd) {
      if (latestEnd.hasMonth) {
        const score = latestEnd.year * 12 + latestEnd.month;
        eduMatched = score >= minScore && score <= maxScore;
      } else {
        eduMatched = (latestEnd.year * 12 + 12) >= minScore && (latestEnd.year * 12 + 1) <= maxScore;
      }
    }
    const latestEndYear = latestEnd
      ? (latestEnd.hasMonth ? `${latestEnd.month}/${latestEnd.year}` : `${latestEnd.year}`)
      : null;

    // Step 3: Scroll smoothly to Featured section -> wait 1 sec -> blue border -> wait 1 sec
    const featuredSection = findProfileSectionByHeading("Featured");
    const hasFeatured = Boolean(featuredSection);
    if (featuredSection) {
      featuredSection.scrollIntoView({ behavior: "smooth", block: "center" });
      await sleep(800);
      const clearFeatHighlight = highlightSectionBlue(featuredSection);
      await sleep(1000);
      clearFeatHighlight();
    } else {
      await sleep(1000);
    }

    // Scroll back smoothly to top-card so Contact Info / Connect happen visibly on screen
    smoothScrollToY(0);
    await sleep(1000);

    if (eduMatched) {
      const connectResult = await sendConnectionRequestOnProfile(
        options.note,
        options.withNote !== false
      );
      return {
        success: Boolean(connectResult && connectResult.success),
        action: connectResult && connectResult.success ? "connected" : "connect_failed",
        profileId,
        profileName: fullName,
        locationText,
        latestEndYear,
        hasFeatured,
        contactInfo: connectResult && connectResult.contactInfo,
        connectResult,
        message: connectResult ? connectResult.message : "Failed to connect."
      };
    }

    // Education did NOT match -> open Contact Info (1 sec) visibly on screen and save if portfolio exists
    const contactInfo = await openAndExtractContactInfo(profileId, fullName);
    await sleep(1000);
    const hasPortfolio = Boolean(contactInfo && contactInfo.portfolioUrl && contactInfo.portfolioUrl.trim());

    if (hasPortfolio) {
      return {
        success: true,
        action: "saved_portfolio",
        profileId,
        profileName: fullName,
        locationText,
        latestEndYear,
        hasFeatured,
        contactInfo,
        message: `Edu (${latestEndYear ?? "N/A"}) outside range, saved portfolio.`
      };
    }

    return {
      success: true,
      action: "skipped_education",
      profileId,
      profileName: fullName,
      locationText,
      latestEndYear,
      hasFeatured,
      message: `Skipped: Edu end year (${latestEndYear ?? "N/A"}) not in ${eduFrom}-${eduTo}.`
    };
  }

  window.__licExtMsgListener = (request, sender, sendResponse) => {
    console.log("[LinkedIn Extractor] Message received:", request.action);
    if (request.action === "START_EXTRACTION") {
      runExtraction(request);
      sendResponse({ status: "extraction_started" });
    } else if (request.action === "STOP_EXTRACTION") {
      abortExtraction = true;
      isExtracting = false;
      sendResponse({ status: "extraction_stopping" });
    } else if (request.action === "SEND_SEARCH_RESULTS_ONE_BY_ONE") {
      sendSearchResultsOneByOne(
        request.note,
        request.runCap || 15,
        request.autoNextPage !== false,
        request.withNote !== false
      ).then((res) => sendResponse(res));
      return true;
    } else if (request.action === "PAUSE_SEARCH_CONNECT") {
      isSearchPaused = true;
      sendResponse({ status: "paused" });
    } else if (request.action === "RESUME_SEARCH_CONNECT") {
      isSearchPaused = false;
      sendResponse({ status: "resumed" });
    } else if (request.action === "STOP_SEARCH_CONNECT") {
      abortSearchConnect = true;
      isSearchPaused = false;
      sendResponse({ status: "stopping" });
    } else if (request.action === "QUICK_EXTRACT") {
      runQuickExtract(request.maxLimit || 1000).then((profiles) => {
        sendResponse({ profiles: profiles, count: profiles.length });
      });
      return true;
    } else if (request.action === "SEND_CONNECTION_REQUEST") {
      sendConnectionRequestOnProfile(request.note, request.withNote !== false)
        .then((res) => sendResponse(res))
        .catch((err) =>
          sendResponse({
            success: false,
            status: "error",
            message: err && err.message ? err.message : "Failed to send connection request."
          })
        );
      return true;
    } else if (request.action === "EVALUATE_AND_ACT_PROFILE") {
      evaluateProfileAndAct(request.options || {})
        .then((res) => sendResponse(res))
        .catch((err) =>
          sendResponse({
            success: false,
            action: "error",
            message: err && err.message ? err.message : "Failed to evaluate profile."
          })
        );
      return true;
    } else if (request.action === "EXTRACT_SEARCH_PROFILES") {
      const seen = new Set();
      const results = [];
      const mainRoot = document.querySelector("main") || document.body;
      const anchors = mainRoot.querySelectorAll("a[href*='/in/']");
      anchors.forEach((a) => {
        if (isExcludedContainer(a)) return;
        const id = extractIdFromUrl(a.getAttribute("href") || "");
        if (!id || seen.has(id.toLowerCase())) return;
        const rawText = (a.innerText || "").replace(/\s+/g, " ").trim();
        if (!rawText || rawText.length > 90) return;
        const name = rawText.replace(/View\s+.+?profile/i, "").trim() || id;
        const card = a.closest("li, div[class*='entity-result'], div[data-view-name*='search-entity']");
        let headline = "";
        if (card) {
          const sub = card.querySelector(
            ".entity-result__primary-subtitle, div[class*='primary-subtitle'], p[class*='subtitle']"
          );
          if (sub) headline = (sub.innerText || "").replace(/\s+/g, " ").trim();
        }
        seen.add(id.toLowerCase());
        results.push({
          id,
          name,
          headline,
          profileUrl: cleanProfileUrl(id),
          viewed: false,
          connectionStatus: ""
        });
      });
      sendResponse({ profiles: results, count: results.length });
    } else if (request.action === "PING") {
      sendResponse({ status: "pong", version: "2.3.1", url: window.location.href });
    }
    return true;
  };

  chrome.runtime.onMessage.addListener(window.__licExtMsgListener);
})();
