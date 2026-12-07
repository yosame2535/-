import { Kuji3DStage } from "/kuji3d.js";
import { kujiAudio } from "/audio.js";

const STORAGE_KEY = "kuji_saved_pools_v1";

function makeSvgArtwork(emoji, bg1, bg2, label) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs>
    <rect width="240" height="240" rx="28" fill="url(#g)"/>
    <circle cx="120" cy="105" r="64" fill="rgba(255,255,255,0.16)"/>
    <text x="120" y="124" font-size="68" text-anchor="middle">${emoji}</text>
    <text x="120" y="205" font-family="sans-serif" font-weight="900" font-size="22" fill="#fff" text-anchor="middle">${label}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const PRESET_POOLS = [
  {
    id: "preset-dragon",
    title: "一番賞 龍族覺醒 ～傳說之戰～",
    sourceUrl: "",
    countsEstimated: false,
    prizes: [
      { rank: "A賞", name: "極限覺醒・蒼炎龍騎士 模型公仔 (28cm)", count: 2, isLastOne: false, image: makeSvgArtwork("🐉", "#f59e0b", "#b45309", "A賞 FIGURE") },
      { rank: "B賞", name: "暗黑魔導皇 MASTERLISE 公仔", count: 2, isLastOne: false, image: makeSvgArtwork("🧙", "#e11d48", "#881337", "B賞 FIGURE") },
      { rank: "C賞", name: "烈焰雙劍士 造型公仔", count: 3, isLastOne: false, image: makeSvgArtwork("⚔️", "#db2777", "#831843", "C賞 FIGURE") },
      { rank: "D賞", name: "角色立體造型馬克杯（全3種）", count: 8, isLastOne: false, image: makeSvgArtwork("☕", "#7c3aed", "#4c1d95", "D賞 MUG") },
      { rank: "E賞", name: "壓克力角色立牌（全8種）", count: 18, isLastOne: false, image: makeSvgArtwork("✨", "#2563eb", "#1e3a8a", "E賞 STAND") },
      { rank: "F賞", name: "收藏毛巾／手帕（全6種）", count: 22, isLastOne: false, image: makeSvgArtwork("🧣", "#0d9488", "#115e59", "F賞 TOWEL") },
      { rank: "G賞", name: "燙金明信片與貼紙組（全10種）", count: 25, isLastOne: false, image: makeSvgArtwork("🃏", "#475569", "#1e293b", "G賞 CARD") },
      { rank: "Last One賞", name: "黃金神龍 特別電鍍塗裝 Ver.", count: 1, isLastOne: true, image: makeSvgArtwork("👑", "#fbbf24", "#92400e", "LAST ONE") },
    ],
  },
  {
    id: "preset-cyber",
    title: "一番賞 賽博龐克：霓虹都市 2099",
    sourceUrl: "",
    countsEstimated: false,
    prizes: [
      { rank: "A賞", name: "霓虹魅影・機械姬 1/7 比例模型", count: 2, isLastOne: false, image: makeSvgArtwork("🤖", "#06b6d4", "#1d4ed8", "A賞 SCALE") },
      { rank: "B賞", name: "重裝駭客 Q版絨毛玩偶", count: 3, isLastOne: false, image: makeSvgArtwork("🎧", "#ec4899", "#9d174d", "B賞 PLUSH") },
      { rank: "C賞", name: "發光壓克力場景燈板", count: 4, isLastOne: false, image: makeSvgArtwork("🌃", "#8b5cf6", "#4338ca", "C賞 BOARD") },
      { rank: "D賞", name: "金屬質感鑰匙圈（全6種）", count: 15, isLastOne: false, image: makeSvgArtwork("🔑", "#0284c7", "#0c4a6e", "D賞 CHARM") },
      { rank: "E賞", name: "全息雷射資料夾組", count: 26, isLastOne: false, image: makeSvgArtwork("💿", "#0d9488", "#134e4a", "E賞 FILE") },
      { rank: "F賞", name: "像素風角色橡膠吊飾", count: 30, isLastOne: false, image: makeSvgArtwork("👾", "#475569", "#0f172a", "F賞 STRAP") },
      { rank: "Last One賞", name: "機械姬 夜光覺醒配色 Ver.", count: 1, isLastOne: true, image: makeSvgArtwork("⚡", "#f59e0b", "#b91c1c", "LAST ONE") },
    ],
  },
  {
    id: "preset-cafe",
    title: "一番賞 療癒森友會甜點派對",
    sourceUrl: "",
    countsEstimated: false,
    prizes: [
      { rank: "A賞", name: "草莓鬆餅鬆軟大抱枕", count: 2, isLastOne: false, image: makeSvgArtwork("🍓", "#fb7185", "#be123c", "A賞 CUSHION") },
      { rank: "B賞", name: "小熊咖啡師 造型小夜燈", count: 2, isLastOne: false, image: makeSvgArtwork("🧸", "#f59e0b", "#b45309", "B賞 LAMP") },
      { rank: "C賞", name: "下午茶陶瓷點心盤", count: 4, isLastOne: false, image: makeSvgArtwork("🍰", "#a855f7", "#6b21a8", "C賞 PLATE") },
      { rank: "D賞", name: "絨毛飲料提袋", count: 12, isLastOne: false, image: makeSvgArtwork("🧋", "#14b8a6", "#0f766e", "D賞 BAG") },
      { rank: "E賞", name: "迷你甜點磁鐵組", count: 25, isLastOne: false, image: makeSvgArtwork("🍩", "#3b82f6", "#1d4ed8", "E賞 MAGNET") },
      { rank: "F賞", name: "和紙膠帶與便條紙", count: 25, isLastOne: false, image: makeSvgArtwork("🎀", "#64748b", "#334155", "F賞 NOTE") },
      { rank: "Last One賞", name: "巨大珍珠奶茶造型抱枕", count: 1, isLastOne: true, image: makeSvgArtwork("🏆", "#f59e0b", "#92400e", "LAST ONE") },
    ],
  },
];

// App State
const state = {
  pool: null,
  editDraft: null,
  tickets: [],
  history: [],
  lastOneWon: false,
  editMode: false,
  soundMuted: false,
  pendingReveal: null,      // { ticket, prize }
  pendingMultiBatch: null,  // { batch: [{ ticket, prize }] }
};

// DOM Refs
const el = {
  poolTitleHeader: document.getElementById("pool-title-header"),
  remainingCounter: document.getElementById("remaining-counter"),
  lastOnePill: document.getElementById("lastone-status-pill"),
  lastOneText: document.getElementById("lastone-status-text"),
  stageHint: document.getElementById("stage-hint"),
  tearHud: document.getElementById("tear-hud"),
  tearTicketLabel: document.getElementById("tear-ticket-label"),
  tearProgressBar: document.getElementById("tear-progress-bar"),
  btnCancelTear: document.getElementById("btn-cancel-tear"),
  btnAutoTear: document.getElementById("btn-auto-tear"),
  revealCard: document.getElementById("reveal-card"),
  revealRank: document.getElementById("reveal-rank"),
  revealImg: document.getElementById("reveal-img"),
  revealTicketNo: document.getElementById("reveal-ticket-no"),
  revealName: document.getElementById("reveal-name"),
  revealLastOneBonus: document.getElementById("reveal-lastone-bonus"),
  btnCloseReveal: document.getElementById("btn-close-reveal"),
  multiSummary: document.getElementById("multi-summary"),
  multiSummaryGrid: document.getElementById("multi-summary-grid"),
  btnCloseMulti: document.getElementById("btn-close-multi"),
  actionDock: document.getElementById("action-dock"),
  btnDraw1: document.getElementById("btn-draw-1"),
  btnDraw5: document.getElementById("btn-draw-5"),
  btnDraw10: document.getElementById("btn-draw-10"),
  btnDrawAll: document.getElementById("btn-draw-all"),
  sidebarPoolTitle: document.getElementById("sidebar-pool-title"),
  editPoolTitleInput: document.getElementById("edit-pool-title-input"),
  sidebarPoolSource: document.getElementById("sidebar-pool-source"),
  estimatedNotice: document.getElementById("estimated-notice"),
  prizeList: document.getElementById("prize-list"),
  btnOpenSync: document.getElementById("btn-open-sync"),
  btnToggleEdit: document.getElementById("btn-toggle-edit"),
  editFooter: document.getElementById("edit-footer"),
  btnAddPrize: document.getElementById("btn-add-prize"),
  btnAddLastOne: document.getElementById("btn-add-lastone"),
  btnApplyEdit: document.getElementById("btn-apply-edit"),
  historyList: document.getElementById("history-list"),
  historySummary: document.getElementById("history-summary"),
  historyCountBadge: document.getElementById("history-count-badge"),
  btnOpenImport: document.getElementById("btn-open-import"),
  btnResetBox: document.getElementById("btn-reset-box"),
  btnToggleSound: document.getElementById("btn-toggle-sound"),
  importModal: document.getElementById("import-modal"),
  btnCloseImport: document.getElementById("btn-close-import"),
  importUrlInput: document.getElementById("import-url-input"),
  importUrl2Input: document.getElementById("import-url2-input"),
  btnFetchUrl: document.getElementById("btn-fetch-url"),
  importStatus: document.getElementById("import-status"),
  presetButtons: document.getElementById("preset-buttons"),
  importTextTitle: document.getElementById("import-text-title"),
  importTextArea: document.getElementById("import-text-area"),
  btnParseText: document.getElementById("btn-parse-text"),
  importTextStatus: document.getElementById("import-text-status"),
  savedPoolsList: document.getElementById("saved-pools-list"),
  syncCountsUrlInput: document.getElementById("sync-counts-url-input"),
  btnSyncCountsUrl: document.getElementById("btn-sync-counts-url"),
  ocrDropzone: document.getElementById("ocr-dropzone"),
  ocrFileInput: document.getElementById("ocr-file-input"),
  syncStatus: document.getElementById("sync-status"),
  syncPreviewWrap: document.getElementById("sync-preview-wrap"),
  syncPreviewList: document.getElementById("sync-preview-list"),
  btnApplySyncCounts: document.getElementById("btn-apply-sync-counts"),
  syncRawDetails: document.getElementById("sync-raw-details"),
  syncRawText: document.getElementById("sync-raw-text"),
};

let stage3D = null;

function proxyImgSrc(url) {
  if (!url) return "";
  if (url.startsWith("data:") || url.startsWith("/")) return url;
  return `/api/proxy-image?url=${encodeURIComponent(url)}`;
}

function rankCssClass(rank) {
  const r = (rank || "").toUpperCase();
  if (r.includes("LAST") || r.includes("最後")) return "rank-Last";
  if (r.startsWith("SP")) return "rank-SP";
  const letter = r.charAt(0);
  if (["A", "B", "C", "D", "E"].includes(letter)) return `rank-${letter}`;
  return "rank-other";
}

function isTopTier(rank) {
  const r = (rank || "").toUpperCase();
  return r.includes("LAST") || r.includes("最後") || r.startsWith("A") || r.startsWith("B") || r.startsWith("C") || r.startsWith("SP");
}

function tierLevelForAudio(rank) {
  const r = (rank || "").toUpperCase();
  if (r.includes("LAST") || r.includes("最後") || r.startsWith("A") || r.startsWith("SP")) return "top";
  if (r.startsWith("B") || r.startsWith("C")) return "high";
  return "normal";
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function normalizePool(pool) {
  const prizes = (pool.prizes || []).map((p, idx) => {
    const explicitLastOne = typeof p.isLastOne === "boolean" ? p.isLastOne : null;
    const isLastOne = explicitLastOne !== null
      ? explicitLastOne
      : /last\s*one|最後|最終|ラストワン|ラスト賞/i.test(p.rank || "");
    const rawCount = p.count;
    const parsedCount = rawCount !== undefined && rawCount !== null && rawCount !== ""
      ? Math.max(0, parseInt(rawCount, 10) || 0)
      : 1;
    return {
      id: p.id || `prize-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      rank: String(p.rank || `${String.fromCharCode(65 + idx)}賞`).trim(),
      name: String(p.name || p.rank || "神秘獎品").trim(),
      image: String(p.image || "").trim(),
      count: isLastOne ? (parsedCount === 0 ? 0 : 1) : parsedCount,
      isLastOne,
    };
  });
  return {
    id: pool.id || `pool-${Date.now()}`,
    title: String(pool.title || "未命名卡池").trim(),
    sourceUrl: String(pool.sourceUrl || "").trim(),
    countsEstimated: Boolean(pool.countsEstimated),
    prizes,
  };
}

function loadPoolIntoBox(poolInput, saveToStorage = false) {
  const pool = normalizePool(poolInput);
  state.pool = pool;
  state.editDraft = null;
  state.history = [];
  state.lastOneWon = false;
  state.editMode = false;
  state.pendingReveal = null;
  state.pendingMultiBatch = null;

  // Build shuffled tickets for all non-LastOne prizes
  const prizeSlots = [];
  for (const p of pool.prizes) {
    if (p.isLastOne) continue;
    for (let i = 0; i < p.count; i++) {
      prizeSlots.push(p.id);
    }
  }
  shuffle(prizeSlots);

  state.tickets = prizeSlots.map((prizeId, idx) => ({
    number: idx + 1,
    prizeId,
    drawn: false,
  }));

  if (saveToStorage) {
    savePoolToLocal(pool);
  }

  hideOverlays();
  stage3D.closeHeroTicket();
  stage3D.rebuildTickets(state.tickets);
  renderAll();
}

function getSavedPools() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function savePoolToLocal(pool) {
  try {
    const existing = getSavedPools().filter((p) => p.title !== pool.title);
    existing.unshift(pool);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(existing.slice(0, 15)));
  } catch {
    // Ignore localStorage quota overflow if many large images are uploaded
  }
}

function resizeImageFileToDataUrl(file, maxSize = 520) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("圖片讀取失敗"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("不支援的圖片格式"));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        const outType = file.type === "image/png" || file.type === "image/webp" ? "image/webp" : "image/jpeg";
        resolve(canvas.toDataURL(outType, 0.86));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function hideOverlays() {
  el.tearHud.classList.add("hidden");
  el.revealCard.classList.add("hidden");
  el.multiSummary.classList.add("hidden");
  el.actionDock.classList.remove("hidden");
}

function renderAll() {
  renderHeader();
  renderPrizeList();
  renderHistory();
  renderDrawButtons();
}

function renderHeader() {
  const total = state.tickets.length;
  const remaining = state.tickets.filter((t) => !t.drawn).length;
  el.poolTitleHeader.textContent = state.pool.title;
  el.remainingCounter.textContent = `${remaining} / ${total}`;

  const hasLastOne = state.pool.prizes.some((p) => p.isLastOne);
  if (!hasLastOne) {
    el.lastOnePill.classList.remove("won");
    el.lastOneText.textContent = "無設定";
  } else if (state.lastOneWon) {
    el.lastOnePill.classList.add("won");
    el.lastOneText.textContent = "已送出 ★";
  } else {
    el.lastOnePill.classList.remove("won");
    el.lastOneText.textContent = "尚未抽出";
  }
}

function renderDrawButtons() {
  const remaining = state.tickets.filter((t) => !t.drawn).length;
  const busy = stage3D && stage3D.mode !== "idle";
  el.btnDraw1.disabled = busy || remaining < 1;
  el.btnDraw5.disabled = busy || remaining < 1;
  el.btnDraw10.disabled = busy || remaining < 1;
  el.btnDrawAll.disabled = busy || remaining < 1;

  if (remaining === 0) {
    el.stageHint.textContent = "此卡池已全數抽完！可點擊右上角「重置籤箱」或匯入新卡池。";
  } else {
    el.stageHint.textContent = `剩餘 ${remaining} 張籤：點擊畫面中的 3D 籤紙選號，或用下方按鈕抽取`;
  }
}

function renderPrizeList() {
  const activeData = state.editMode && state.editDraft ? state.editDraft : state.pool;
  el.sidebarPoolTitle.textContent = activeData.title;
  el.sidebarPoolTitle.classList.toggle("hidden", state.editMode);
  el.editPoolTitleInput.classList.toggle("hidden", !state.editMode);
  if (state.editMode) {
    el.editPoolTitleInput.value = activeData.title;
  }

  if (state.pool.sourceUrl && !state.editMode) {
    el.sidebarPoolSource.href = state.pool.sourceUrl;
    el.sidebarPoolSource.classList.remove("hidden");
  } else {
    el.sidebarPoolSource.classList.add("hidden");
  }

  el.estimatedNotice.classList.toggle("hidden", !state.pool.countsEstimated || state.editMode);
  el.editFooter.classList.toggle("hidden", !state.editMode);
  el.btnToggleEdit.textContent = state.editMode ? "取消編輯" : "✏️ 編輯配率";

  const remainingTotal = state.tickets.filter((t) => !t.drawn).length;
  const remainingByPrize = new Map();
  for (const t of state.tickets) {
    if (!t.drawn) {
      remainingByPrize.set(t.prizeId, (remainingByPrize.get(t.prizeId) || 0) + 1);
    }
  }

  el.prizeList.innerHTML = "";
  activeData.prizes.forEach((prize, idx) => {
    const card = document.createElement("div");
    const rem = prize.isLastOne ? (state.lastOneWon ? 0 : 1) : (remainingByPrize.get(prize.id) || 0);
    card.className = `prize-card ${!state.editMode && rem === 0 ? "sold-out" : ""} ${prize.isLastOne ? "is-lastone-card" : ""}`;

    // Thumbnail (+ upload trigger in edit mode)
    const thumbWrap = document.createElement("div");
    thumbWrap.className = "prize-thumb-wrap";

    if (prize.image) {
      const img = document.createElement("img");
      img.className = "prize-thumb";
      img.src = proxyImgSrc(prize.image);
      img.alt = prize.name;
      img.onerror = () => {
        const fb = document.createElement("div");
        fb.className = `prize-thumb-fallback ${rankCssClass(prize.rank)}`;
        fb.textContent = prize.rank.replace("賞", "").replace("獎", "").slice(0, 4);
        img.replaceWith(fb);
      };
      thumbWrap.appendChild(img);
    } else {
      const fb = document.createElement("div");
      fb.className = `prize-thumb-fallback ${rankCssClass(prize.rank)}`;
      fb.textContent = prize.rank.replace("賞", "").replace("獎", "").slice(0, 4);
      thumbWrap.appendChild(fb);
    }

    if (state.editMode) {
      const uploadLabel = document.createElement("label");
      uploadLabel.className = "thumb-upload-btn";
      uploadLabel.title = "從電腦上傳獎品圖片";
      uploadLabel.innerHTML = `<span>📷</span><span>上傳</span>`;
      const fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.accept = "image/*";
      fileInput.hidden = true;
      fileInput.addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          prize.image = await resizeImageFileToDataUrl(file);
          renderPrizeList();
        } catch (err) {
          alert(err.message || "圖片上傳失敗");
        }
      });
      uploadLabel.appendChild(fileInput);
      thumbWrap.appendChild(uploadLabel);
    }

    card.appendChild(thumbWrap);

    const body = document.createElement("div");
    body.className = "prize-body";

    if (state.editMode) {
      const fields = document.createElement("div");
      fields.className = "prize-edit-fields";
      fields.innerHTML = `
        <input type="text" data-field="rank" value="${escapeHtml(prize.rank)}" placeholder="賞別" />
        <input type="text" data-field="name" value="${escapeHtml(prize.name)}" placeholder="獎品名稱" />
        <input type="number" data-field="count" min="1" max="100" value="${prize.isLastOne ? 1 : prize.count}" ${prize.isLastOne ? "disabled title='最後賞不計入常規抽數'" : ""} />
      `;
      fields.querySelectorAll("input").forEach((inp) => {
        inp.addEventListener("input", () => {
          const f = inp.dataset.field;
          if (f === "count") {
            prize.count = Math.max(1, parseInt(inp.value, 10) || 1);
          } else {
            prize[f] = inp.value;
          }
        });
      });
      body.appendChild(fields);

      const subrow = document.createElement("div");
      subrow.className = "prize-edit-subrow";

      const urlWrap = document.createElement("div");
      urlWrap.className = "prize-edit-url-row";
      const urlInput = document.createElement("input");
      urlInput.type = "url";
      urlInput.placeholder = "圖片網址（或左側點擊上傳）";
      urlInput.value = prize.image.startsWith("data:") ? "" : prize.image;
      urlInput.addEventListener("change", () => {
        prize.image = urlInput.value.trim();
        renderPrizeList();
      });
      urlWrap.appendChild(urlInput);

      const lastOneBtn = document.createElement("button");
      lastOneBtn.type = "button";
      lastOneBtn.className = `btn-lastone-toggle ${prize.isLastOne ? "active" : ""}`;
      lastOneBtn.title = "切換此獎項是否為最後賞（最後賞不計入抽籤箱內，抽完最後一抽時贈送）";
      lastOneBtn.textContent = prize.isLastOne ? "👑 最後賞" : "🎟 卡池內";
      lastOneBtn.addEventListener("click", () => {
        prize.isLastOne = !prize.isLastOne;
        if (prize.isLastOne) prize.count = 1;
        renderPrizeList();
      });

      subrow.appendChild(urlWrap);
      subrow.appendChild(lastOneBtn);
      body.appendChild(subrow);

      const delBtn = document.createElement("button");
      delBtn.className = "btn btn-small btn-ghost";
      delBtn.textContent = "🗑";
      delBtn.title = "刪除此獎項";
      delBtn.addEventListener("click", () => {
        if (activeData.prizes.length <= 1) return;
        activeData.prizes.splice(idx, 1);
        renderPrizeList();
      });
      card.appendChild(body);
      card.appendChild(delBtn);
    } else {
      const pct = prize.isLastOne
        ? "最後1抽"
        : remainingTotal > 0
          ? `${((rem / remainingTotal) * 100).toFixed(1)}%`
          : "0%";

      body.innerHTML = `
        <div class="prize-row-top">
          <span class="rank-pill ${rankCssClass(prize.rank)}">${escapeHtml(prize.rank)}</span>
          <span class="prize-odds">${prize.isLastOne ? "★ 最後賞 · " : ""}<strong>${rem}</strong> / ${prize.count} · ${pct}</span>
        </div>
        <div class="prize-title">${escapeHtml(prize.name)}</div>
      `;
      card.appendChild(body);
    }

    el.prizeList.appendChild(card);
  });
}

function renderHistory() {
  el.historyCountBadge.textContent = String(state.history.length);
  const topCount = state.history.filter((h) => isTopTier(h.rank)).length;
  el.historySummary.innerHTML = `
    <span>已抽：<strong>${state.history.length}</strong> 抽</span>
    <span>上位賞 (A/B/C/SP/Last)：<strong>${topCount}</strong> 個</span>
  `;

  if (state.history.length === 0) {
    el.historyList.innerHTML = `<div class="empty-state">尚未開始抽獎，點擊 3D 籤紙或下方抽獎按鈕開始體驗！</div>`;
    return;
  }

  el.historyList.innerHTML = "";
  for (let i = state.history.length - 1; i >= 0; i--) {
    const item = state.history[i];
    const row = document.createElement("div");
    row.className = "history-item";
    row.innerHTML = `
      <span class="history-ticket-no">${item.isLastOneBonus ? "★LAST" : `#${String(item.ticketNumber).padStart(2, "0")}`}</span>
      <span class="rank-pill ${rankCssClass(item.rank)}">${escapeHtml(item.rank)}</span>
      <span class="prize-title">${escapeHtml(item.name)}</span>
    `;
    el.historyList.appendChild(row);
  }
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function findPrizeById(id) {
  return state.pool.prizes.find((p) => p.id === id) || state.pool.prizes[0];
}

function rebuildBoardExcludingHeld() {
  const heldNumbers = new Set();
  if (state.pendingMultiBatch) {
    for (const item of state.pendingMultiBatch.batch) {
      heldNumbers.add(item.ticket.number);
    }
  } else if (state.pendingReveal) {
    heldNumbers.add(state.pendingReveal.ticket.number);
  }
  stage3D.rebuildTickets(state.tickets.filter((t) => !t.drawn && !heldNumbers.has(t.number)));
}

function drawSpecificTicket(ticket) {
  if (!ticket || ticket.drawn || stage3D.mode !== "idle") return;
  const prize = findPrizeById(ticket.prizeId);

  state.pendingReveal = { ticket, prize };
  state.pendingMultiBatch = null;

  rebuildBoardExcludingHeld();
  renderDrawButtons();

  el.actionDock.classList.add("hidden");
  el.revealCard.classList.add("hidden");
  el.multiSummary.classList.add("hidden");
  el.tearHud.classList.remove("hidden");
  el.btnCancelTear.disabled = false;
  el.btnCancelTear.textContent = "🔄 更換其他籤紙";
  el.tearTicketLabel.textContent = `第 #${String(ticket.number).padStart(2, "0")} 號籤`;
  el.tearProgressBar.style.width = "0%";
  el.stageHint.textContent = "未拉開前可更換；一旦開始拉開封條即鎖定此籤！";

  stage3D.openTicketForTear(ticket, prize);
}

function drawRandomBatch(count) {
  if (stage3D.mode !== "idle") return;
  const remaining = state.tickets.filter((t) => !t.drawn);
  if (remaining.length === 0) return;

  const takeCount = Math.min(count, remaining.length);
  if (takeCount === 1) {
    const pick = remaining[Math.floor(Math.random() * remaining.length)];
    kujiAudio.playPick();
    drawSpecificTicket(pick);
    return;
  }

  // Multi-draw: pick random N tickets, hold them until tear completes so user can still cancel/re-pick
  const poolCopy = shuffle([...remaining]);
  const chosen = poolCopy.slice(0, takeCount);
  const batch = chosen.map((t) => ({ ticket: t, prize: findPrizeById(t.prizeId) }));

  // Pick best rank item to tear open in 3D as the showcase ticket
  const rankScore = (r) => {
    const u = (r || "").toUpperCase();
    if (u.startsWith("SP")) return 0;
    const m = u.match(/^([A-Z])/);
    return m ? m[1].charCodeAt(0) : 999;
  };
  const showcase = [...batch].sort((a, b) => rankScore(a.prize.rank) - rankScore(b.prize.rank))[0];

  state.pendingReveal = { ticket: showcase.ticket, prize: showcase.prize };
  state.pendingMultiBatch = { batch };

  rebuildBoardExcludingHeld();
  renderDrawButtons();

  el.actionDock.classList.add("hidden");
  el.tearHud.classList.remove("hidden");
  el.btnCancelTear.disabled = false;
  el.btnCancelTear.textContent = "🔄 更換其他籤紙";
  el.tearTicketLabel.textContent = `${takeCount} 連抽代表籤 #${String(showcase.ticket.number).padStart(2, "0")}`;
  el.tearProgressBar.style.width = "0%";
  el.stageHint.textContent = `已選出 ${takeCount} 張！未拉開前可更換，一旦拉開即鎖定開獎`;

  kujiAudio.playPick();
  stage3D.openTicketForTear(showcase.ticket, showcase.prize);
}

function lockCancelTear() {
  el.btnCancelTear.disabled = true;
  el.btnCancelTear.textContent = "🔒 已拉開，無法更換";
  el.stageHint.textContent = "已開始撕開封條，請完成撕開此籤！";
}

function cancelPendingTear() {
  if (stage3D.mode !== "tearing" || stage3D.hasStartedTearing) return;
  state.pendingReveal = null;
  state.pendingMultiBatch = null;
  hideOverlays();
  stage3D.closeHeroTicket();
  stage3D.rebuildTickets(state.tickets);
  renderDrawButtons();
  kujiAudio.playPick();
}

function handleTearComplete() {
  el.tearHud.classList.add("hidden");

  if (state.pendingMultiBatch) {
    const { batch } = state.pendingMultiBatch;
    for (const item of batch) {
      item.ticket.drawn = true;
      state.history.push({
        ticketNumber: item.ticket.number,
        rank: item.prize.rank,
        name: item.prize.name,
        isLastOneBonus: false,
      });
    }

    const remainingAfter = state.tickets.filter((t) => !t.drawn).length;
    let lastOnePrize = null;
    if (remainingAfter === 0 && !state.lastOneWon) {
      lastOnePrize = state.pool.prizes.find((p) => p.isLastOne) || null;
      if (lastOnePrize) {
        state.lastOneWon = true;
        state.history.push({
          ticketNumber: 0,
          rank: lastOnePrize.rank,
          name: lastOnePrize.name,
          isLastOneBonus: true,
        });
      }
    }

    const hasTop = Boolean(lastOnePrize) || batch.some((b) => tierLevelForAudio(b.prize.rank) === "top");
    kujiAudio.playReveal(hasTop ? "top" : "high", Boolean(lastOnePrize));
    renderAll();
    showMultiSummary(batch, lastOnePrize);
    return;
  }

  const { ticket, prize } = state.pendingReveal;
  ticket.drawn = true;
  state.history.push({
    ticketNumber: ticket.number,
    rank: prize.rank,
    name: prize.name,
    isLastOneBonus: false,
  });

  const remainingAfter = state.tickets.filter((t) => !t.drawn).length;
  let lastOnePrize = null;
  if (remainingAfter === 0 && !state.lastOneWon) {
    lastOnePrize = state.pool.prizes.find((p) => p.isLastOne) || null;
    if (lastOnePrize) {
      state.lastOneWon = true;
      state.history.push({
        ticketNumber: 0,
        rank: lastOnePrize.rank,
        name: lastOnePrize.name,
        isLastOneBonus: true,
      });
    }
  }

  kujiAudio.playReveal(tierLevelForAudio(prize.rank), Boolean(lastOnePrize));
  renderAll();
  showSingleReveal(ticket, prize, lastOnePrize);
}

function showSingleReveal(ticket, prize, lastOnePrize) {
  el.revealRank.textContent = prize.rank;
  el.revealRank.className = `reveal-badge ${rankCssClass(prize.rank)}`;
  el.revealTicketNo.textContent = `#${String(ticket.number).padStart(2, "0")} 號籤中獎！`;
  el.revealName.textContent = prize.name;

  if (prize.image) {
    el.revealImg.src = proxyImgSrc(prize.image);
    el.revealImg.classList.remove("hidden");
    el.revealImg.onerror = () => el.revealImg.classList.add("hidden");
  } else {
    el.revealImg.classList.add("hidden");
  }

  if (lastOnePrize) {
    el.revealLastOneBonus.innerHTML = `✨ 恭喜獲得最後一抽額外大獎：<strong>${escapeHtml(lastOnePrize.rank)} — ${escapeHtml(lastOnePrize.name)}</strong>！`;
    el.revealLastOneBonus.classList.remove("hidden");
  } else {
    el.revealLastOneBonus.classList.add("hidden");
  }

  el.revealCard.classList.remove("hidden");
}

function showMultiSummary(batch, lastOnePrize) {
  el.multiSummaryGrid.innerHTML = "";
  const allItems = [...batch];
  if (lastOnePrize) {
    allItems.unshift({ ticket: { number: "LAST" }, prize: lastOnePrize, isLastOne: true });
  }

  for (const item of allItems) {
    const div = document.createElement("div");
    const top = isTopTier(item.prize.rank);
    div.className = `multi-item ${top ? "top-tier" : ""}`;

    const imgHtml = item.prize.image
      ? `<img src="${escapeHtml(proxyImgSrc(item.prize.image))}" alt="" onerror="this.style.display='none'" />`
      : "";

    div.innerHTML = `
      <span class="rank-pill ${rankCssClass(item.prize.rank)}">${escapeHtml(item.prize.rank)}</span>
      ${imgHtml}
      <div class="multi-item-name">${item.isLastOne ? "★ 最後賞附贈：" : `#${String(item.ticket.number).padStart(2, "0")} `} ${escapeHtml(item.prize.name)}</div>
    `;
    el.multiSummaryGrid.appendChild(div);
  }
  el.multiSummary.classList.remove("hidden");
}

function finishRevealAndReturn() {
  hideOverlays();
  stage3D.closeHeroTicket();
  renderDrawButtons();
}

// Import Modal Logic
function setImportStatus(box, kind, msg) {
  box.className = `import-status ${kind}`;
  box.textContent = msg;
  box.classList.remove("hidden");
}

function renderPresetsAndSaved() {
  el.presetButtons.innerHTML = "";
  for (const preset of PRESET_POOLS) {
    const btn = document.createElement("button");
    btn.className = "btn btn-secondary";
    btn.textContent = preset.title.replace("一番賞 ", "");
    btn.addEventListener("click", () => {
      loadPoolIntoBox(preset, false);
      el.importModal.classList.add("hidden");
    });
    el.presetButtons.appendChild(btn);
  }

  const saved = getSavedPools();
  if (saved.length === 0) {
    el.savedPoolsList.innerHTML = `<div class="empty-state">尚未儲存過任何自訂或網址匯入的卡池。</div>`;
  } else {
    el.savedPoolsList.innerHTML = "";
    saved.forEach((p, idx) => {
      const total = (p.prizes || []).filter((x) => !x.isLastOne).reduce((s, x) => s + (x.count || 1), 0);
      const row = document.createElement("div");
      row.className = "saved-pool-row";
      row.innerHTML = `
        <div class="saved-pool-info">
          <strong>${escapeHtml(p.title)}</strong>
          <span>${p.prizes.length} 個獎項 · 共 ${total} 抽</span>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="btn btn-small btn-primary" data-act="load">載入</button>
          <button class="btn btn-small btn-ghost" data-act="del">🗑</button>
        </div>
      `;
      row.querySelector('[data-act="load"]').addEventListener("click", () => {
        loadPoolIntoBox(p, false);
        el.importModal.classList.add("hidden");
      });
      row.querySelector('[data-act="del"]').addEventListener("click", () => {
        const list = getSavedPools();
        list.splice(idx, 1);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        renderPresetsAndSaved();
      });
      el.savedPoolsList.appendChild(row);
    });
  }
}

async function fetchPoolFromUrl() {
  const url = el.importUrlInput.value.trim();
  const url2 = el.importUrl2Input.value.trim();
  if (!url) {
    setImportStatus(el.importStatus, "error", "請輸入網址 1（獎品內容與圖片網址）。");
    return;
  }

  el.btnFetchUrl.disabled = true;
  setImportStatus(
    el.importStatus,
    "loading",
    url2
      ? "正在同時抓取網址 1（獎品與圖片）與網址 2（各賞總籤數）並自動合併..."
      : "正在連線目標網頁並解析完整卡池與獎項圖片..."
  );

  try {
    const endpoint = url2 ? "/api/fetch-pool-dual" : "/api/fetch-pool";
    const body = url2 ? { contentUrl: url, countsUrl: url2 } : { url };
    const resp = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await resp.json();
    if (!resp.ok || !data.ok) {
      throw new Error(data.error || "抓取失敗");
    }
    const pool = data.pool;
    const regularCount = pool.prizes.filter((p) => !p.isLastOne).reduce((s, p) => s + p.count, 0);
    setImportStatus(
      el.importStatus,
      "success",
      `✅ 成功匯入「${pool.title}」：共 ${pool.prizes.length} 個獎項（總計 ${regularCount} 抽）！`
    );
    loadPoolIntoBox(pool, true);
    renderPresetsAndSaved();
    setTimeout(() => el.importModal.classList.add("hidden"), 650);
  } catch (err) {
    setImportStatus(el.importStatus, "error", `❌ ${err.message}`);
  } finally {
    el.btnFetchUrl.disabled = false;
  }
}

async function parsePoolFromText() {
  const text = el.importTextArea.value.trim();
  const title = el.importTextTitle.value.trim() || "自訂文字卡池";
  if (!text) {
    setImportStatus(el.importTextStatus, "error", "請先貼上獎項文字清單。");
    return;
  }

  try {
    const resp = await fetch("/api/parse-text", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, title }),
    });
    const data = await resp.json();
    if (!resp.ok || !data.ok) {
      throw new Error(data.error || "解析失敗");
    }
    loadPoolIntoBox(data.pool, true);
    renderPresetsAndSaved();
    el.importModal.classList.add("hidden");
  } catch (err) {
    setImportStatus(el.importTextStatus, "error", `❌ ${err.message}`);
  }
}

let pendingSyncRows = [];

function normalizeRankKey(rank) {
  const s = String(rank || "").replace(/\s+/g, "").toUpperCase();
  if (/LAST|最後|最終|ラスト/.test(s)) return "LAST_ONE";
  if (s.startsWith("SP") || s.includes("特別")) return "SP";
  return s.replace(/[賞獎]$/, "");
}

function openImportModal(tabName = "url") {
  renderPresetsAndSaved();
  el.importStatus.classList.add("hidden");
  el.importTextStatus.classList.add("hidden");
  el.syncStatus.classList.add("hidden");
  el.syncPreviewWrap.classList.add("hidden");
  pendingSyncRows = [];

  document.querySelectorAll(".modal-tab").forEach((b) => {
    b.classList.toggle("active", b.dataset.importTab === tabName);
  });
  document.querySelectorAll(".import-pane").forEach((p) => {
    p.classList.toggle("active", p.id === `import-pane-${tabName}`);
  });
  el.importModal.classList.remove("hidden");
}

function populateSyncPreview(counts, rawText = "") {
  const map = new Map();
  for (const item of counts || []) {
    map.set(normalizeRankKey(item.rank), item);
  }

  // Build preview rows aligned with current pool prizes
  pendingSyncRows = state.pool.prizes.map((p) => {
    const key = p.isLastOne ? "LAST_ONE" : normalizeRankKey(p.rank);
    const hit = map.get(key);
    if (hit) map.delete(key);
    return {
      prizeId: p.id,
      rank: p.rank,
      name: p.name,
      isLastOne: p.isLastOne,
      newCount: hit ? hit.count : p.count,
      matched: Boolean(hit),
    };
  });

  renderSyncPreview(rawText);
}

function renderSyncPreview(rawText = "") {
  el.syncPreviewList.innerHTML = "";
  for (const row of pendingSyncRows) {
    const div = document.createElement("div");
    div.className = "sync-preview-row";
    div.innerHTML = `
      <span class="rank-pill ${rankCssClass(row.rank)}">${escapeHtml(row.rank)}</span>
      <span class="prize-title">${escapeHtml(row.name)}${row.matched ? " <em style='color:#34d399;font-style:normal;'>(已辨識)</em>" : ""}</span>
      <input type="number" min="0" max="100" value="${row.newCount}" />
    `;
    const inp = div.querySelector("input");
    inp.addEventListener("input", () => {
      row.newCount = Math.max(0, parseInt(inp.value, 10) || 0);
    });
    el.syncPreviewList.appendChild(div);
  }

  if (rawText) {
    el.syncRawText.textContent = rawText;
    el.syncRawDetails.classList.remove("hidden");
  } else {
    el.syncRawDetails.classList.add("hidden");
  }
  el.syncPreviewWrap.classList.remove("hidden");
}

async function syncCountsFromUrl() {
  const url = el.syncCountsUrlInput.value.trim();
  if (!url) {
    setImportStatus(el.syncStatus, "error", "請輸入包含實際籤數的網頁網址。");
    return;
  }
  el.btnSyncCountsUrl.disabled = true;
  setImportStatus(el.syncStatus, "loading", "正在從網址讀取各賞實際剩餘張數...");
  try {
    const resp = await fetch("/api/sync-counts-url", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    });
    const data = await resp.json();
    if (!resp.ok || !data.ok) {
      throw new Error(data.error || "無法解析數量");
    }
    setImportStatus(el.syncStatus, "success", `✅ 成功辨識 ${data.counts.length} 個賞別的數量，請確認下方預覽後套用！`);
    populateSyncPreview(data.counts, "");
  } catch (err) {
    setImportStatus(el.syncStatus, "error", `❌ ${err.message}`);
  } finally {
    el.btnSyncCountsUrl.disabled = false;
  }
}

async function syncCountsFromImageFile(file) {
  if (!file || !file.type.startsWith("image/")) {
    setImportStatus(el.syncStatus, "error", "請選擇或貼上有效的圖片檔。");
    return;
  }
  setImportStatus(el.syncStatus, "loading", "正在進行圖片文字辨識 (OCR)，請稍候...");
  try {
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("讀取圖片失敗"));
      reader.readAsDataURL(file);
    });
    const resp = await fetch("/api/ocr-counts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageBase64: dataUrl }),
    });
    const data = await resp.json();
    if (!resp.ok || !data.ok) {
      throw new Error(data.error || "圖片辨識失敗");
    }
    if (!data.counts || data.counts.length === 0) {
      setImportStatus(
        el.syncStatus,
        "error",
        "⚠️ 圖片已辨識文字，但未能自動匹配到「A賞 數量」格式。可展開下方原始文字檢查，或手動於預覽中輸入數量。"
      );
    } else {
      setImportStatus(
        el.syncStatus,
        "success",
        `✅ 圖片辨識完成！已匹配 ${data.counts.length} 個賞別，請確認數量後套用。`
      );
    }
    populateSyncPreview(data.counts || [], data.rawText || "");
  } catch (err) {
    setImportStatus(el.syncStatus, "error", `❌ ${err.message}`);
  }
}

function applySyncCountsToPool() {
  if (!pendingSyncRows.length) return;
  const updatedPool = structuredClone(state.pool);

  for (const row of pendingSyncRows) {
    if (row.prizeId) {
      const target = updatedPool.prizes.find((p) => p.id === row.prizeId);
      if (target) {
        target.count = row.newCount;
      }
    } else if (row.newCount > 0 || row.isLastOne) {
      updatedPool.prizes.push({
        id: `prize-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        rank: row.rank,
        name: row.name,
        image: "",
        count: row.newCount,
        isLastOne: row.isLastOne,
      });
    }
  }

  const regularSum = updatedPool.prizes
    .filter((p) => !p.isLastOne)
    .reduce((s, p) => s + (parseInt(p.count, 10) || 0), 0);
  if (regularSum < 1) {
    setImportStatus(el.syncStatus, "error", "常規抽籤張數總和至少需大於 0。");
    return;
  }

  updatedPool.countsEstimated = false;
  loadPoolIntoBox(updatedPool, true);
  renderPresetsAndSaved();
  el.importModal.classList.add("hidden");
}

function bindUI() {
  // Sidebar tabs
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
    });
  });

  // Modal tabs
  document.querySelectorAll(".modal-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".modal-tab").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".import-pane").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`import-pane-${btn.dataset.importTab}`).classList.add("active");
    });
  });

  // Camera presets
  document.querySelectorAll("[data-cam]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-cam]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      stage3D.setCameraPreset(btn.dataset.cam);
    });
  });

  // Draw buttons
  el.btnDraw1.addEventListener("click", () => drawRandomBatch(1));
  el.btnDraw5.addEventListener("click", () => drawRandomBatch(5));
  el.btnDraw10.addEventListener("click", () => drawRandomBatch(10));
  el.btnDrawAll.addEventListener("click", () => {
    const rem = state.tickets.filter((t) => !t.drawn).length;
    if (rem > 0) drawRandomBatch(rem);
  });

  // Tear & Reveal actions
  el.btnCancelTear.addEventListener("click", cancelPendingTear);
  el.btnAutoTear.addEventListener("click", () => stage3D.triggerAutoTear());
  el.btnCloseReveal.addEventListener("click", finishRevealAndReturn);
  el.btnCloseMulti.addEventListener("click", finishRevealAndReturn);
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && stage3D && stage3D.mode === "tearing") {
      cancelPendingTear();
    }
  });

  // Header actions
  el.btnOpenImport.addEventListener("click", () => openImportModal("url"));
  el.btnOpenSync.addEventListener("click", () => openImportModal("sync"));
  el.btnCloseImport.addEventListener("click", () => el.importModal.classList.add("hidden"));
  el.importModal.addEventListener("click", (e) => {
    if (e.target === el.importModal) el.importModal.classList.add("hidden");
  });

  // Sync counts from URL #2 or Screenshot OCR
  el.btnSyncCountsUrl.addEventListener("click", syncCountsFromUrl);
  el.syncCountsUrlInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") syncCountsFromUrl();
  });
  el.ocrDropzone.addEventListener("click", () => el.ocrFileInput.click());
  el.ocrFileInput.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (file) syncCountsFromImageFile(file);
    e.target.value = "";
  });
  el.ocrDropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    el.ocrDropzone.classList.add("dragover");
  });
  el.ocrDropzone.addEventListener("dragleave", () => {
    el.ocrDropzone.classList.remove("dragover");
  });
  el.ocrDropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    el.ocrDropzone.classList.remove("dragover");
    const file = e.dataTransfer?.files?.[0];
    if (file) syncCountsFromImageFile(file);
  });
  window.addEventListener("paste", (e) => {
    if (el.importModal.classList.contains("hidden")) return;
    const syncActive = document.getElementById("import-pane-sync")?.classList.contains("active");
    if (!syncActive) return;
    const items = e.clipboardData?.items || [];
    for (const item of items) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          syncCountsFromImageFile(file);
        }
        break;
      }
    }
  });
  el.btnApplySyncCounts.addEventListener("click", applySyncCountsToPool);

  el.btnResetBox.addEventListener("click", () => {
    if (state.pool) loadPoolIntoBox(state.pool, false);
  });

  el.btnToggleSound.addEventListener("click", () => {
    state.soundMuted = !state.soundMuted;
    kujiAudio.setMuted(state.soundMuted);
    el.btnToggleSound.textContent = state.soundMuted ? "🔇" : "🔊";
  });

  // Edit mode
  el.btnToggleEdit.addEventListener("click", () => {
    state.editMode = !state.editMode;
    if (state.editMode) {
      state.editDraft = structuredClone(state.pool);
    } else {
      state.editDraft = null;
    }
    renderPrizeList();
  });
  el.editPoolTitleInput.addEventListener("input", () => {
    if (state.editDraft) {
      state.editDraft.title = el.editPoolTitleInput.value;
    }
  });
  el.btnAddPrize.addEventListener("click", () => {
    if (!state.editDraft) return;
    state.editDraft.prizes.push({
      id: `prize-${Date.now()}`,
      rank: "G賞",
      name: "新獎項",
      image: "",
      count: 5,
      isLastOne: false,
    });
    renderPrizeList();
  });
  el.btnAddLastOne.addEventListener("click", () => {
    if (!state.editDraft) return;
    const existing = state.editDraft.prizes.find((p) => p.isLastOne);
    if (existing) {
      el.prizeList.scrollTop = el.prizeList.scrollHeight;
      return;
    }
    state.editDraft.prizes.push({
      id: `prize-last-${Date.now()}`,
      rank: "Last One賞",
      name: "自訂最終賞",
      image: "",
      count: 1,
      isLastOne: true,
    });
    renderPrizeList();
    el.prizeList.scrollTop = el.prizeList.scrollHeight;
  });
  el.btnApplyEdit.addEventListener("click", () => {
    if (!state.editDraft) return;
    const regularSum = state.editDraft.prizes
      .filter((p) => !p.isLastOne)
      .reduce((s, p) => s + (parseInt(p.count, 10) || 0), 0);
    if (regularSum < 1) {
      alert("卡池內至少需要 1 張常規抽籤獎項（不能全部都設為最後賞）。");
      return;
    }
    state.editDraft.countsEstimated = false;
    loadPoolIntoBox(state.editDraft, true);
  });

  // Import submit
  el.btnFetchUrl.addEventListener("click", fetchPoolFromUrl);
  el.importUrlInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") fetchPoolFromUrl();
  });
  el.importUrl2Input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") fetchPoolFromUrl();
  });
  el.btnParseText.addEventListener("click", parsePoolFromText);
}

// Bootstrap
function init() {
  const threeContainer = document.getElementById("three-container");
  stage3D = new Kuji3DStage(threeContainer, {
    onTicketPick: (ticket) => drawSpecificTicket(ticket),
    onTearStarted: () => lockCancelTear(),
    onTearProgress: (progress) => {
      el.tearProgressBar.style.width = `${Math.round(progress * 100)}%`;
    },
    onTearComplete: () => handleTearComplete(),
  });

  bindUI();
  renderPresetsAndSaved();
  loadPoolIntoBox(PRESET_POOLS[0], false);
}

init();
