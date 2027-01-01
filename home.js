"use strict";
(function(){
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

  const INTENTIONALLY_DISABLED = new Set([
    "qingfeng-intraday-watchdog",
    "intraday-watchdog"
  ]);

  const TOKYO_LIVE_URLS = [
    "https://raw.githubusercontent.com/cccute866/qingfeng-studio/tokyo-live/live/tokyo_status.json",
    "https://api.github.com/repos/cccute866/qingfeng-studio/contents/live/tokyo_status.json?ref=tokyo-live",
    "live/tokyo_status.json"
  ];

  let TH = null;
  let studioLoaded = false;
  let studioLoading = false;

  function fmtPct(v){
    if(v == null || Number.isNaN(Number(v))) return "缺";
    const n = Number(v);
    const sign = n > 0 ? "+" : "";
    return sign + n.toFixed(2) + "%";
  }

  function valClass(v){
    if(v == null || Number.isNaN(Number(v))) return "val-miss";
    const n = Number(v);
    if(n > 0) return "val-pos";
    if(n < 0) return "val-neg";
    return "val-flat";
  }

  function evaluateHostHealth(tokyo){
    if(!tokyo || tokyo.available === false){
      return {
        level: "red",
        label: "主機異常",
        reason: "東京主機狀態目前無回應，請稍後重整或確認主機連線。",
        asOf: null
      };
    }
    const host = (tokyo.host && typeof tokyo.host === "object") ? tokyo.host : {};
    const asOf = tokyo.asOf || host.heartbeatAt || null;
    const hbAge = host.heartbeatAgeSec;
    if(tokyo.stale === true || (typeof hbAge === "number" && hbAge > 600)){
      const mins = typeof hbAge === "number" ? Math.round(hbAge / 60) : null;
      return {
        level: "red",
        label: "主機異常",
        reason: mins ? ("東京心跳已中斷 " + mins + " 分鐘，請檢查主機常駐服務。") : "東京主機資料過期，心跳未更新。",
        asOf
      };
    }
    if(host.serviceActive === false){
      return { level: "red", label: "主機異常", reason: "東京主機交易主服務未啟動。", asOf };
    }
    const svcs = Array.isArray(tokyo.services) ? tokyo.services : [];
    for(const svc of svcs){
      if(!svc || typeof svc !== "object") continue;
      const sid = String(svc.id || svc.name || "").trim();
      if(INTENTIONALLY_DISABLED.has(sid)) continue;
      const stype = String(svc.type || "simple").toLowerCase();
      const label = String(svc.label || sid);
      if(stype === "oneshot"){
        const res = String(svc.result || "").toLowerCase();
        if(res && res !== "success" && res !== "ok"){
          return { level: "red", label: "排程異常", reason: "排程「" + label + "」上次執行失敗（" + res + "）。", asOf };
        }
      }else{
        const isUp = (typeof svc.running === "boolean") ? svc.running : ((typeof svc.active === "boolean") ? svc.active : true);
        if(!isUp){
          return { level: "red", label: "服務中斷", reason: "核心服務「" + label + "」目前未在跑。", asOf };
        }
      }
    }
    const backup = (tokyo.backup && typeof tokyo.backup === "object") ? tokyo.backup : {};
    if(backup.syncOk === false){
      return { level: "red", label: "同步異常", reason: "東京帳本同步失敗，本機鏡像未更新。", asOf };
    }
    if(backup.backupOk === false){
      return { level: "red", label: "備份異常", reason: "東京帳本每日備份失敗。", asOf };
    }
    const hhmm = (typeof asOf === "string" && asOf.length >= 16) ? asOf.slice(11, 16) : "";
    return {
      level: "green",
      label: "主機正常",
      reason: hhmm ? ("東京心跳正常（" + hhmm + "）· 核心服務運行中") : "東京心跳正常 · 核心服務運行中",
      asOf
    };
  }

  function renderHealth(h){
    const box = $("#th-health");
    const txt = $("#th-health-txt");
    const reasonEl = $("#th-health-reason");
    if(!box || !txt || !h) return;
    box.className = "th-health " + (h.level === "red" ? "is-red" : "is-green");
    if(h.level === "red"){
      txt.textContent = h.label || "主機異常";
      if(reasonEl){
        reasonEl.textContent = h.reason || "主機偵測到異常，請查看東京狀態。";
        reasonEl.hidden = false;
      }
    }else{
      const hhmm = (h.asOf && String(h.asOf).length >= 16) ? String(h.asOf).slice(11, 16) : "";
      txt.textContent = hhmm ? ("主機正常 · " + hhmm) : (h.label || "主機正常");
      if(reasonEl){
        reasonEl.hidden = true;
        reasonEl.textContent = "";
      }
    }
  }

  function renderCurveSVG(curve){
    const el = $("#th-chart-box");
    if(!el) return;
    if(!Array.isArray(curve) || curve.length < 2){
      el.innerHTML = '<div class="th-empty">尚無近期淨值走勢</div>';
      return;
    }
    const W = 340, H = 108, padL = 34, padR = 8, padT = 8, padB = 18;
    const keys = [
      { k: "twEquityReturnPct", color: "#3fd8a0", w: 2.2, dash: "" },
      { k: "bench0050ReturnPct", color: "#64748b", w: 1.5, dash: "3,3" },
      { k: "cryptoEquityReturnPct", color: "#38bdf8", w: 2.0, dash: "" },
      { k: "benchBtcReturnPct", color: "#f59e0b", w: 1.4, dash: "3,3" }
    ];
    const vals = [];
    for(const pt of curve){
      for(const s of keys){
        if(typeof pt[s.k] === "number") vals.push(pt[s.k]);
      }
    }
    if(!vals.length){
      el.innerHTML = '<div class="th-empty">走勢資料缺</div>';
      return;
    }
    let minV = Math.min(...vals, 0), maxV = Math.max(...vals, 0);
    if(maxV - minV < 2){ minV -= 1; maxV += 1; }
    const xOf = i => padL + (i / (curve.length - 1)) * (W - padL - padR);
    const yOf = v => padT + ((maxV - v) / (maxV - minV)) * (H - padT - padB);

    const yZero = yOf(0);
    const ticks = [maxV, 0, minV];
    let grid = "";
    for(const tv of ticks){
      const y = yOf(tv);
      grid += '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="#1f2e40" stroke-width="1"/>';
      grid += '<text x="' + (padL - 4) + '" y="' + (y + 3).toFixed(1) + '" text-anchor="end" fill="#8fa3b8" font-size="9">' + tv.toFixed(0) + '%</text>';
    }
    let paths = "";
    for(const s of keys){
      const pts = [];
      curve.forEach((pt, idx) => {
        if(typeof pt[s.k] === "number") pts.push(xOf(idx).toFixed(1) + "," + yOf(pt[s.k]).toFixed(1));
      });
      if(pts.length >= 2){
        paths += '<polyline fill="none" stroke="' + s.color + '" stroke-width="' + s.w + '"' + (s.dash ? ' stroke-dasharray="' + s.dash + '"' : '') + ' stroke-linecap="round" stroke-linejoin="round" points="' + pts.join(" ") + '"/>';
      }
    }
    const d0 = String(curve[0].date || "").slice(5).replace("-", "/");
    const d1 = String(curve[curve.length - 1].date || "").slice(5).replace("-", "/");
    const labels = '<text x="' + padL + '" y="' + (H - 3) + '" fill="#8fa3b8" font-size="9">' + esc(d0) + '</text>'
      + '<text x="' + (W - padR) + '" y="' + (H - 3) + '" text-anchor="end" fill="#8fa3b8" font-size="9">' + esc(d1) + '</text>';
    el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="起算以來模擬報酬對照">' + grid + paths + labels + '</svg>';
  }

  function renderHome(data){
    TH = data;
    const sum = data.summary || {};
    const tw = sum.tw || {};
    const cr = sum.crypto || {};
    const mtx = sum.mtx || {};

    const upd = data.ledgerUpdated || data.updatedAt || "";
    $("#th-updated").textContent = upd ? ("台北 " + upd.slice(5).replace("-", "/")) : "台北時間";
    $("#th-disclaimer").textContent = data.disclaimer || "模擬結果，非投資建議";
    $("#th-since").textContent = "起算 " + (data.benchmarkStart || "2026-10-29");

    // TW card
    const twCum = $("#tw-cum");
    twCum.textContent = fmtPct(tw.cumReturnPct);
    twCum.className = "th-kpi-val " + valClass(tw.cumReturnPct);
    $("#tw-pos").textContent = (tw.positions != null ? tw.positions : "缺") + " 檔";
    $("#tw-today").textContent = "今日 " + fmtPct(tw.todayReturnPct) + (tw.usagePct != null ? (" · 資金 " + Number(tw.usagePct).toFixed(1) + "%") : "");
    const twDiff = (typeof tw.cumReturnPct === "number" && typeof tw.benchmarkReturnPct === "number")
      ? ("（超額 " + fmtPct(tw.cumReturnPct - tw.benchmarkReturnPct) + "）") : "";
    $("#tw-bench").textContent = "同期 0050 " + fmtPct(tw.benchmarkReturnPct) + twDiff;

    // Crypto card
    const crCum = $("#cr-cum");
    crCum.textContent = fmtPct(cr.cumReturnPct);
    crCum.className = "th-kpi-val " + valClass(cr.cumReturnPct);
    $("#cr-pos").textContent = (cr.positions != null ? cr.positions : "缺") + " 檔";
    $("#cr-today").textContent = "今日 " + fmtPct(cr.todayReturnPct) + (cr.usagePct != null ? (" · 資金 " + Number(cr.usagePct).toFixed(1) + "%") : "");
    const crDiff = (typeof cr.cumReturnPct === "number" && typeof cr.benchmarkReturnPct === "number")
      ? ("（超額 " + fmtPct(cr.cumReturnPct - cr.benchmarkReturnPct) + "）") : "";
    $("#cr-bench").textContent = "同期 BTC " + fmtPct(cr.benchmarkReturnPct) + crDiff;

    // Totals strip
    $("#st-total-pos").textContent = sum.totalPositions != null ? (sum.totalPositions + " 檔") : "缺";
    $("#st-closed").textContent = sum.closedTrades != null ? (sum.closedTrades + " 筆") : "缺";
    $("#st-today-fills").textContent = sum.todayFillCount != null ? (sum.todayFillCount + " 筆") : "缺";
    $("#st-mtx").textContent = mtx.started ? fmtPct(mtx.cumReturnPct) : "未啟用";

    renderHealth(data.hostHealth);
    renderCurveSVG(data.equityCurve);

    // Positions summary
    const posEl = $("#th-positions");
    const posRows = Array.isArray(data.positionsSummary) ? data.positionsSummary : [];
    if(!posRows.length){
      posEl.innerHTML = '<div class="th-empty">目前無持倉（空手）</div>';
    }else{
      posEl.innerHTML = '<ul class="th-list">' + posRows.map(r => {
        const cls = valClass(r.avgUnrealizedPct);
        return '<li class="th-row">'
          + '<div class="th-row-top">'
          + '<span class="th-row-name">' + esc(r.strategyLabel || r.strategyId) + '</span>'
          + '<span class="th-row-val ' + cls + '">均 ' + esc(fmtPct(r.avgUnrealizedPct)) + '</span>'
          + '</div>'
          + '<div class="th-row-sub">'
          + '<span class="th-pill">' + esc(r.market) + ' · ' + esc(r.count) + ' 檔</span>'
          + '<span>進場 ' + esc(r.entryRange) + '</span>'
          + '<span>出場 ' + esc(r.plannedExit) + '</span>'
          + '</div>'
          + '</li>';
      }).join("") + '</ul>';
    }
    if(data.privacyNote) $("#th-privacy-note").textContent = data.privacyNote;
    if(data.privatePage && data.privatePage.url){
      $("#th-private-link").href = data.privatePage.url;
    }

    // Recent fills
    const fillsEl = $("#th-fills");
    const fills = Array.isArray(data.recentFills) ? data.recentFills : [];
    if(!fills.length){
      fillsEl.innerHTML = '<div class="th-empty">近期無成交紀錄</div>';
    }else{
      fillsEl.innerHTML = '<ul class="th-list">' + fills.map(day => {
        const desc = (day.items || []).map(it => esc(it.market + " " + (it.strategyLabel || it.strategyId) + " " + it.side + " " + it.count + " 筆")).join(" · ");
        return '<li class="th-row">'
          + '<div class="th-row-top">'
          + '<span class="th-row-name">' + esc(day.dateLabel) + '</span>'
          + '<span class="th-pill">共 ' + esc(day.totalCount) + ' 筆</span>'
          + '</div>'
          + '<div class="th-row-sub"><span>' + desc + '</span></div>'
          + '</li>';
      }).join("") + '</ul>';
    }

    // Next entry signals
    const sigEl = $("#th-signals");
    const sig = data.nextSignals || {};
    const pend = typeof sig.pendingCount === "number" ? sig.pendingCount : 0;
    sigEl.innerHTML = '<div class="th-sig-top"><span>目前待成交掛單</span><b>' + esc(pend) + ' 筆</b></div>'
      + '<p class="th-sig-note">' + esc(sig.note || "個股訊號僅於私人頁顯示。") + '</p>';

    // Main strategies
    const mainEl = $("#th-main-strategies");
    const mainRows = Array.isArray(data.mainStrategies) ? data.mainStrategies : [];
    if(!mainRows.length){
      mainEl.innerHTML = '<div class="th-empty">尚無策略紀錄</div>';
    }else{
      mainEl.innerHTML = '<ul class="th-list">' + mainRows.map(r => {
        const stCls = r.status === "執行中" ? "st-run" : (r.status === "停新倉" ? "st-halt" : "");
        const metricVal = r.openCount > 0 ? r.avgUnrealizedPct : r.avgClosedPct;
        const metricPrefix = r.openCount > 0 ? "持倉均 " : "單筆均 ";
        return '<li class="th-row">'
          + '<div class="th-row-top">'
          + '<span class="th-row-name">' + esc(r.strategyLabel || r.strategyId) + '</span>'
          + '<span class="th-row-val ' + valClass(metricVal) + '">' + metricPrefix + esc(fmtPct(metricVal)) + '</span>'
          + '</div>'
          + '<div class="th-row-sub">'
          + '<span class="th-pill ' + stCls + '">' + esc(r.status) + '</span>'
          + '<span>' + esc(r.market) + '</span>'
          + '<span>持倉 ' + esc(r.openCount) + ' 檔</span>'
          + '<span>已平倉 ' + esc(r.closedCount) + ' 筆</span>'
          + (r.winRatePct != null ? ('<span>勝率 ' + esc(r.winRatePct) + '%</span>') : '')
          + '</div>'
          + '</li>';
      }).join("") + '</ul>';
    }

    // Shadow candidates
    const shEl = $("#th-shadow-strategies");
    const shRows = Array.isArray(data.shadowCandidates) ? data.shadowCandidates : [];
    if(!shRows.length){
      shEl.innerHTML = '<div class="th-empty">尚無影子帳候選資料</div>';
    }else{
      shEl.innerHTML = '<ul class="th-list">' + shRows.map(r => {
        return '<li class="th-row">'
          + '<div class="th-row-top">'
          + '<span class="th-row-name">' + esc(r.strategyId) + '</span>'
          + '<span class="th-row-val ' + valClass(r.returnPct) + '">' + esc(fmtPct(r.returnPct)) + '</span>'
          + '</div>'
          + '<div class="th-row-sub">'
          + '<span class="th-pill st-obs">' + esc(r.tag || "觀察中") + '</span>'
          + '<span>' + esc(r.market) + '</span>'
          + '<span>交易 ' + esc(r.trades) + ' 筆</span>'
          + '<span>持倉 ' + esc(r.openCount) + ' 檔</span>'
          + (r.asOf ? ('<span>至 ' + esc(String(r.asOf).slice(5).replace("-", "/")) + '</span>') : '')
          + '</div>'
          + '</li>';
      }).join("") + '</ul>';
    }
  }

  function fmtMd(iso){
    const t = String(iso || "");
    if(t.length < 10) return t;
    return Number(t.slice(5, 7)) + "/" + Number(t.slice(8, 10));
  }

  function renderShadowResearch(sr){
    const el = $("#th-shadow-research");
    if(!el) return;
    if(!sr || !Array.isArray(sr.books) || !sr.books.length){
      el.innerHTML = '<div class="th-card"><div class="th-empty">影子帳資料缺</div></div>';
      return;
    }
    const disc = $("#sr-disclaimer");
    if(disc && sr.disclaimer) disc.textContent = sr.disclaimer;
    const books = sr.books.map(b => {
      const rows = (Array.isArray(b.orders) ? b.orders : []).map((o, i, arr) => {
        const label = o.label || "缺";
        // 公開站不列個股代號，多筆台股個股名稱相同；同一本帳內依預定單順序編號，方便逐筆對照數量。
        let tag = "";
        if(label === "台股個股"){
          const total = arr.filter(x => (x.label || "缺") === "台股個股").length;
          const nth = arr.slice(0, i + 1).filter(x => (x.label || "缺") === "台股個股").length;
          if(total > 1) tag = ' <small class="sr-n">' + "第" + nth + "筆" + '</small>';
        }
        return '<li class="sr-order"><span class="sr-side">' + esc(o.side || "買") + '</span>'
        + '<span class="sr-label">' + esc(label) + tag + '</span>'
        + '<span class="sr-qty">' + esc(o.qtyText == null ? "缺" : o.qtyText) + ' <small>' + esc(o.unit || "") + '</small></span></li>';
      }).join("");
      return '<article class="th-card sr-book">'
        + '<div class="sr-book-head"><span class="sr-book-id">' + esc(b.id) + '</span>'
        + '<span class="th-pill">起始 ' + esc(b.capitalWan == null ? "缺" : b.capitalWan) + ' 萬</span></div>'
        + '<div class="sr-book-sub">' + esc(fmtMd(b.startDate)) + ' 預定單，共 ' + esc((b.orders || []).length) + ' 筆</div>'
        + '<ul class="sr-orders">' + rows + '</ul>'
        + '</article>';
    }).join("");
    const r = sr.research || {};
    const v = x => esc(x == null ? "缺" : x);
    const research = '<article class="th-card sr-research">'
      + '<h3 class="sr-h3">今日研究</h3>'
      + '<div class="sr-cmp"><div class="sr-cmp-title">' + v(r.dcaPeriod) + ' 每月定投期末</div>'
      + '<div class="sr-cmp-row"><span>' + v(r.variantLabel) + '</span><b>' + v(r.dcaVt22Wan) + ' 萬</b></div>'
      + '<div class="sr-cmp-row"><span>0050</span><b>' + v(r.dca0050Wan) + ' 萬</b></div></div>'
      + '<div class="sr-cmp"><div class="sr-cmp-title">' + v(r.longPeriod) + ' 年化報酬</div>'
      + '<div class="sr-cmp-row"><span>' + v(r.variantLabel) + '</span><b>+' + v(r.longVt22Pct) + '%</b></div>'
      + '<div class="sr-cmp-row"><span>0050</span><b>+' + v(r.long0050Pct) + '%</b></div></div>'
      + '<div class="sr-cmp"><div class="sr-cmp-title">' + v(r.costPeriod) + ' 成本拖累（年化）</div>'
      + '<div class="sr-cmp-row"><span>總拖累</span><b>' + v(r.costDragPp) + ' 個百分點</b></div>'
      + '<div class="sr-cmp-row"><span>其中融資</span><b>' + v(r.costFinancingPp) + ' 個百分點</b></div></div>'
      + '</article>';
    const srcs = Array.isArray(sr.sources) ? sr.sources : [];
    el.innerHTML = '<p class="sr-lead">四本影子帳各 ' + esc((sr.books[0] || {}).capitalWan == null ? "缺" : sr.books[0].capitalWan) + ' 萬，' + esc(fmtMd((sr.books[0] || {}).startDate)) + ' 開盤開始建倉。</p>'
      + '<div class="sr-books">' + books + '</div>'
      + research
      + (sr.privacyNote ? '<p class="th-privacy-note">' + esc(sr.privacyNote) + '</p>' : '')
      + (srcs.length ? '<p class="sr-src">出處：' + srcs.map(x => esc(x).replace(/\//g, "/<wbr>")).join("、") + '</p>' : '')
      + '<p class="sr-disc">' + esc(sr.disclaimer || "模擬結果，非投資建議") + '</p>';
  }

  async function fetchWithTimeout(url, ms){
    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    const tid = ctrl ? setTimeout(() => ctrl.abort(), ms) : null;
    try{
      const r = await fetch(url, { cache: "no-store", signal: ctrl ? ctrl.signal : undefined });
      return r;
    }finally{
      if(tid) clearTimeout(tid);
    }
  }

  async function fetchLiveTokyoStatus(){
    for(const base of TOKYO_LIVE_URLS){
      try{
        const isApi = base.indexOf("api.github.com") >= 0;
        const url = isApi ? base : (base + "?t=" + Date.now());
        const r = await fetchWithTimeout(url, 8000);
        if(!r || !r.ok) continue;
        const j = await r.json();
        if(isApi && j && typeof j.content === "string"){
          const decoded = JSON.parse(atob(j.content.replace(/\s+/g, "")));
          if(decoded && decoded.asOf) return decoded;
        }else if(j && j.asOf){
          return j;
        }
      }catch(_){}
    }
    return null;
  }

  async function refreshTokyoHealth(){
    const live = await fetchLiveTokyoStatus();
    if(live && live.asOf){
      renderHealth(evaluateHostHealth(live));
    }
  }

  async function loadTradeHome(){
    try{
      const r = await fetch("trade_home.json?t=" + Date.now(), { cache: "no-store" });
      if(!r.ok) return;
      const d = await r.json();
      renderHome(d);
      renderShadowResearch(d.shadowResearch);
      refreshTokyoHealth();
    }catch(e){
      console.warn("trade_home 讀取失敗", e);
    }
  }

  function loadScript(src){
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.body.appendChild(s);
    });
  }

  async function ensureStudioLoaded(){
    if(studioLoaded || studioLoading) return;
    studioLoading = true;
    // Hydrate lazy images inside studio-shell
    document.querySelectorAll("#studio-shell img[data-src]").forEach(img => {
      img.setAttribute("src", img.getAttribute("data-src"));
      img.removeAttribute("data-src");
    });
    // Load studio stylesheet
    if(!document.querySelector('link[href="app.css"]')){
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "app.css";
      document.head.appendChild(link);
    }
    try{
      await loadScript("assets/office_scene.js");
      await loadScript("roster.js");
      await loadScript("iso_states.js");
      await loadScript("app.js");
      studioLoaded = true;
    }catch(e){
      console.warn("工作室模組載入失敗", e);
    }finally{
      studioLoading = false;
    }
  }

  function switchMainTab(mode){
    const isStudio = mode === "studio";
    const tShell = $("#trade-shell");
    const sShell = $("#studio-shell");
    const tabT = $("#tab-trade");
    const tabS = $("#tab-studio");
    if(tShell) tShell.hidden = isStudio;
    if(sShell) sShell.hidden = !isStudio;
    document.body.className = isStudio ? "mode-studio" : "mode-trade";
    if(tabT){ tabT.classList.toggle("is-active", !isStudio); tabT.setAttribute("aria-selected", String(!isStudio)); }
    if(tabS){ tabS.classList.toggle("is-active", isStudio); tabS.setAttribute("aria-selected", String(isStudio)); }
    if(isStudio) ensureStudioLoaded();
  }

  document.addEventListener("click", e => {
    const btn = e.target && e.target.closest ? e.target.closest(".qf-tab") : null;
    if(!btn) return;
    switchMainTab(btn.getAttribute("data-mode"));
  });

  window.QF_HOME = { evaluateHostHealth, switchMainTab, fmtPct };

  if(location.hash === "#studio" || location.hash === "#skills"){
    switchMainTab("studio");
  }
  loadTradeHome();
  setInterval(() => { if(!document.hidden && !$("#trade-shell").hidden) loadTradeHome(); }, 60000);
  setInterval(() => { if(!document.hidden && !$("#trade-shell").hidden) refreshTokyoHealth(); }, 30000);
  document.addEventListener("visibilitychange", () => { if(!document.hidden && !$("#trade-shell").hidden) loadTradeHome(); });
})();
