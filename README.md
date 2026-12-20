# LinkedIn Comment ID Extractor & Side Panel 1-by-1 Reviewer

A modern Chrome Extension (Manifest V3) that extracts LinkedIn Profile IDs from post comments or LinkedIn Search, reviews and filters profiles **one by one** in a dedicated **Chrome Side Panel**, and automates personalized connection requests with built-in safety limits.

---

## 🚀 Key Features

### 1. 🪟 Chrome Side Panel (`👤 Profiles` • `📋 All` • `📇 Saved` • `🔍 Search`)
- Opens continuously alongside LinkedIn in the browser's side panel (`chrome.sidePanel`).
- **Top-right quick actions**: Live `Sent/Open` cap pill, **🕒 History**, and **⚙️ Settings**.

### 2. 🤖 Auto Open, Match & Connect (Extracted / Search IDs)
- **Step 1 — Top-Card Location Check**: Verifies the profile is in the **United States** (or any US state/city) with a blue highlight border; skips non-US profiles.
- **Step 2 — Education End-Date Range**: Smoothly scrolls down to **Education**, highlights it with a blue border, checks the latest graduation **Month & Year** against your range, and proceeds.
- **Step 3 — Featured & Contact Info**: Checks for a **Featured** section, always opens **Contact Info** first to save portfolios/phones, and then sends the connection request (with 2s post-send cooldown).
- If Education is outside your range, it still checks **Contact Info** and saves any portfolio link to **📇 Saved**.

### 3. 🔍 LinkedIn Search Builder & 2-Slide Auto-Connect Runner
- **Slide 1 (Auto Connect Runner)**:
  - **Circular Progress Ring** showing live sent count & percentage, plus a **Skipped** square counter.
  - **Search Request Cap**, **Auto-jump to next search page** toggle, **Start / Pause / Stop** controls, and **Customise Message** (`With Note` / `Without Note`).
  - Human-like pacing (5–6s per request, 2–3s cooldown after send).
- **Slide 2 (Search Filters)**:
  - **👥 Profile Search**: Role chips, skills/stack, company, multi-line **Colleges** (`OR` query), **Class Of** year range, US regions, and connection degree.
  - **📢 Hiring Posts Search**: Hiring intent chips, target role, work mode, level, **United States & specific US regions**, date posted, and sort order.

### 4. ➕ Floating `+` Request Button on LinkedIn
- Fixed circular **`+`** button on `/in/...` profile pages with subtle status color transitions.
- Toggle visibility, lock/unlock drag-and-drop positioning, or set exact pixel offsets in **⚙️ Settings**.

### 5. ⚙️ Settings, Themes & Safety Locks
- **Connection Request Mode & Note**: Global **`With Note`** / **`Without Note`** toggle, `+ {name}` & `+ {fullName}` tokens, and animated typing in LinkedIn's note box.
- **Limits & 1.5-Hour Cooldown Lock**: Default **50 Open / 50 Request** limits; hitting either limit locks both opening and sending for **90 min (1.5 hr)** with a live countdown.
- **Emergency Password & Extension Lock**: Password-protected limit editing, early cooldown unlock, **Lock Now**, and **Auto-lock on open**.
- **Themes & Live Profile Preview**: **Auto (System Light / Dark)** plus **10 non-neon LinkedIn themes** with a visual swatch grid and live **Profile Reviewer Card** preview.

### 6. 📇 Saved Contacts, Extraction & Export
- **Saved Contacts**: Automatically extracts phone numbers and portfolio links from Contact Info (excluding emails), displays each link separately, and opens the LinkedIn profile on click.
- **Comment Extraction & History**: Quick Scan or Auto-Expand comments/replies, filter/search, and export to **CSV / JSON**.

---

## 📦 How to Install / Reload

1. Open Chrome and go to `chrome://extensions/`.
2. Turn **ON** **Developer mode** (top-right corner).
3. Click **Load unpacked** (or **Reload (🔄)** on the extension card).
4. Pin the extension icon to your Chrome toolbar and click it to open the **Side Panel**.

