// ====================================================================
// ATLAS AI 3.0 - CENTRAL AI RESEARCH COUNCIL CLIENT MODULE
// Orchestrates 7 Specialized AI Research Teams
// ====================================================================

let councilCurrentSymbol = "NIFTY 50";
let lastCouncilData = null;
let councilSignalsHistory = [];

async function scanResearchCouncil(symbol) {
  if (symbol) councilCurrentSymbol = symbol;
  const targetSymbol = councilCurrentSymbol;
  
  const scanBtn = document.getElementById("btn-council-scan-now");
  const badge = document.getElementById("council-status-badge");
  if (scanBtn) {
    scanBtn.disabled = true;
    scanBtn.innerHTML = "⏳ Convening 7 Teams...";
  }
  if (badge) {
    badge.textContent = "CONVENING 7 TEAMS...";
    badge.style.background = "#1e1b4b";
    badge.style.borderColor = "#6366f1";
    badge.style.color = "#a5b4fc";
  }

  try {
    const res = await fetch("/api/ai/council/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ symbol: targetSymbol })
    });
    const data = await res.json();
    if (data.success && data.report) {
      lastCouncilData = data.report;
      renderCouncilUI(data.report);
      renderOverviewCouncilWidget(data.report);
      appendSignalRow(data.report);
    } else {
      console.error("Council scan failed:", data);
    }
  } catch (err) {
    console.error("Error invoking AI Research Council:", err);
  } finally {
    if (scanBtn) {
      scanBtn.disabled = false;
      scanBtn.innerHTML = "⚡ Run 7-Team Council Scan";
    }
  }
}

async function loadLatestCouncilReport() {
  try {
    const res = await fetch(`/api/ai/council/latest?symbol=${encodeURIComponent(councilCurrentSymbol)}`);
    const data = await res.json();
    if (data.success && data.report) {
      lastCouncilData = data.report;
      renderCouncilUI(data.report);
      renderOverviewCouncilWidget(data.report);
      appendSignalRow(data.report);
    }
  } catch (e) {
    console.warn("Could not load latest council report:", e);
  }
}

function renderCouncilUI(report) {
  if (!report) return;

  // 1. Header & Consensus Decision
  const symbolEl = document.getElementById("council-active-symbol");
  const timeEl = document.getElementById("council-last-time");
  const badge = document.getElementById("council-status-badge");
  const decisionBadge = document.getElementById("council-decision-badge");
  const convMeter = document.getElementById("council-conviction-meter");
  const convValue = document.getElementById("council-conviction-value");
  const agreeValue = document.getElementById("council-agreement-value");
  const synthesisEl = document.getElementById("council-synthesis-text");

  if (symbolEl) symbolEl.textContent = report.symbol;
  if (timeEl) timeEl.textContent = report.timestamp;
  if (badge) {
    badge.textContent = "7 TEAMS SYNCHRONIZED";
    badge.style.background = "#052e16";
    badge.style.borderColor = "#16a34a";
    badge.style.color = "#4ade80";
  }

  const isBuy = (report.action || "").includes("BUY");
  const isSell = (report.action || "").includes("SELL");

  if (decisionBadge) {
    decisionBadge.textContent = `${report.action} (${report.conviction_score}% ${report.conviction_classification})`;
    decisionBadge.className = isBuy ? "badge-buy" : (isSell ? "badge-sell" : "badge-wait");
    decisionBadge.style.fontSize = "13px";
    decisionBadge.style.padding = "6px 14px";
  }

  if (convValue) convValue.textContent = `${report.conviction_score}% [${report.conviction_classification}]`;
  if (agreeValue && report.votes_breakdown) {
    agreeValue.textContent = `${report.research_agreement_pct}% (${report.votes_breakdown.bullish} Bullish, ${report.votes_breakdown.bearish} Bearish, ${report.votes_breakdown.neutral} Neutral)`;
  }
  if (convMeter) {
    convMeter.style.width = `${Math.min(100, report.conviction_score)}%`;
    convMeter.style.background = isBuy ? "linear-gradient(90deg, #10b981, #00f5ff)" : (isSell ? "linear-gradient(90deg, #f43f5e, #ff0055)" : "#eab308");
  }

  if (synthesisEl) synthesisEl.textContent = report.council_synthesis;

  // 2. Contradiction Alert Box
  const contraBox = document.getElementById("council-contradiction-box");
  if (contraBox) {
    if (report.contradiction_detected) {
      contraBox.style.display = "block";
      contraBox.innerHTML = `⚠️ <b>Contradiction Detected Across Teams:</b> Opposing research views detected between Bullish and Bearish teams. A disciplinary contradiction penalty of <b>-${report.contradiction_penalty} pts</b> was applied to prevent false breakouts.`;
    } else {
      contraBox.style.display = "none";
    }
  }

  // 3. Trade Plan Box
  const tp = report.trade_plan || {};
  const planEntry = document.getElementById("council-plan-entry");
  const planSL = document.getElementById("council-plan-sl");
  const planTP1 = document.getElementById("council-plan-tp1");
  const planTP2 = document.getElementById("council-plan-tp2");
  const planRR = document.getElementById("council-plan-rr");
  const planInval = document.getElementById("council-plan-inval");

  if (planEntry) planEntry.textContent = tp.entry_zone || "—";
  if (planSL) planSL.textContent = tp.stop_loss ? `₹${Number(tp.stop_loss).toLocaleString('en-IN')}` : "—";
  if (planTP1) planTP1.textContent = tp.target_1 ? `₹${Number(tp.target_1).toLocaleString('en-IN')}` : "—";
  if (planTP2) planTP2.textContent = tp.target_2 ? `₹${Number(tp.target_2).toLocaleString('en-IN')}` : "—";
  if (planRR) planRR.textContent = tp.risk_reward_ratio || "—";
  if (planInval) planInval.textContent = tp.invalidation_condition || "—";

  // 4. Render All 7 Individual Team Cards
  const teams = report.research_teams || {};
  renderIndividualTeamCard("team-card-market-research", teams.market_research);
  renderIndividualTeamCard("team-card-news-intelligence", teams.news_intelligence);
  renderIndividualTeamCard("team-card-technical-analysis", teams.technical_analysis);
  renderIndividualTeamCard("team-card-risk-decision", teams.risk_decision_engine);
  renderIndividualTeamCard("team-card-time-machine", teams.ai_time_machine);
  renderIndividualTeamCard("team-card-backtesting-lab", teams.backtesting_lab);
  renderIndividualTeamCard("team-card-chart-analyst", teams.chart_analyst_dhan);

  // 5. Update Overview Pipeline 05, 06, 07 if present
  const p5 = document.getElementById("pipe-5");
  const ps5 = document.getElementById("pipe-status-5");
  if (p5 && teams.ai_time_machine) {
    p5.textContent = teams.ai_time_machine.summary || "Analog pattern match active";
    if (ps5) ps5.textContent = `${teams.ai_time_machine.bias} (${teams.ai_time_machine.confidence_score}%)`;
  }
  const p6 = document.getElementById("pipe-6");
  const ps6 = document.getElementById("pipe-status-6");
  if (p6 && teams.backtesting_lab) {
    p6.textContent = teams.backtesting_lab.summary || "Quant backtest validated";
    if (ps6) ps6.textContent = `${teams.backtesting_lab.bias} (${teams.backtesting_lab.confidence_score}%)`;
  }
  const p7 = document.getElementById("pipe-7");
  const ps7 = document.getElementById("pipe-status-7");
  if (p7 && teams.chart_analyst_dhan) {
    p7.textContent = teams.chart_analyst_dhan.summary || "SMC structure confirmed";
    if (ps7) ps7.textContent = `${teams.chart_analyst_dhan.bias} (${teams.chart_analyst_dhan.confidence_score}%)`;
  }
}

function renderIndividualTeamCard(containerId, team) {
  const container = document.getElementById(containerId);
  if (!container || !team) return;

  const isBuy = (team.bias || "").includes("BULL") || (team.bias || "").includes("BUY");
  const isSell = (team.bias || "").includes("BEAR") || (team.bias || "").includes("SELL");
  const badgeClass = isBuy ? "badge-buy" : (isSell ? "badge-sell" : "badge-wait");

  let metricsHtml = "";
  if (team.metrics) {
    metricsHtml = Object.entries(team.metrics).map(([k, v]) => `
      <div style="background:rgba(0,0,0,0.3); padding:7px 9px; border-radius:6px; border:1px solid rgba(255,255,255,0.06);">
        <small style="color:#64748b; font-size:9px; text-transform:uppercase; font-weight:700; display:block;">${k.replace(/_/g, ' ')}</small>
        <b style="font-size:11px; color:#e2e8f0; display:block; margin-top:2px;">${v}</b>
      </div>
    `).join("");
  }

  container.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:8px;">
      <div>
        <span style="font-size:9px; font-weight:800; color:#38bdf8; letter-spacing:1px;">${team.team_id}</span>
        <h3 style="margin:2px 0 0; font-size:13px; color:#ffffff; font-weight:800;">${team.name}</h3>
        <small style="color:#94a3b8; font-size:10px;">${team.role || ""}</small>
      </div>
      <div style="text-align:right;">
        <span class="${badgeClass}">${team.bias} (${team.confidence_score}%)</span>
        <small style="display:block; color:#64748b; font-size:9px; margin-top:3px; font-family:monospace;">${team.timestamp || ""}</small>
      </div>
    </div>
    <p style="font-size:11px; color:#cbd5e1; line-height:1.45; margin:6px 0 10px;">${team.summary}</p>
    <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap:6px;">
      ${metricsHtml}
    </div>
  `;
}

function renderOverviewCouncilWidget(report) {
  if (!report) return;

  const ovScore = document.getElementById("overview-council-score");
  const ovAction = document.getElementById("overview-council-action");
  const ovAgreement = document.getElementById("overview-council-agreement");
  const ovPattern = document.getElementById("overview-council-pattern");
  const ovStrategy = document.getElementById("overview-council-strategy");
  const ovChart = document.getElementById("overview-council-chart");
  const ovSlTp = document.getElementById("overview-council-sltp");

  if (ovScore) ovScore.textContent = `${report.conviction_score}% [${report.conviction_classification}]`;
  if (ovAction) {
    ovAction.textContent = report.action;
    ovAction.style.color = (report.action || "").includes("BUY") ? "#4ade80" : ((report.action || "").includes("SELL") ? "#f87171" : "#fbbf24");
  }
  if (ovAgreement) ovAgreement.textContent = `${report.research_agreement_pct}% consensus`;

  const tm = report.research_teams?.ai_time_machine?.metrics;
  if (ovPattern && tm) {
    ovPattern.textContent = `${tm.pattern_similarity_pct} (${tm.closest_historical_date})`;
  }

  const bt = report.research_teams?.backtesting_lab?.metrics;
  if (ovStrategy && bt) {
    ovStrategy.textContent = `${bt.top_strategy_name} (${bt.backtest_win_rate})`;
  }

  const ca = report.research_teams?.chart_analyst_dhan?.metrics;
  if (ovChart && ca) {
    ovChart.textContent = ca.institutional_quality_grade || "Institutional A+";
  }

  const tp = report.trade_plan;
  if (ovSlTp && tp) {
    ovSlTp.textContent = `SL: ₹${tp.stop_loss || 0} | TP: ₹${tp.target_1 || 0}`;
  }
}

function appendSignalRow(report) {
  const tbody = document.getElementById("council-signals-tbody");
  if (!tbody || !report) return;

  const isBuy = (report.action || "").includes("BUY");
  const isSell = (report.action || "").includes("SELL");
  const badgeClass = isBuy ? "badge-buy" : (isSell ? "badge-sell" : "badge-wait");
  const tp = report.trade_plan || {};

  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td style="font-family:monospace; font-size:11px; color:#cbd5e1;">${report.timestamp || new Date().toLocaleTimeString()}</td>
    <td><b style="color:#38bdf8;">${report.symbol}</b></td>
    <td><span class="${badgeClass}">${report.action}</span></td>
    <td><b style="color:${report.conviction_score >= 75 ? '#4ade80' : (report.conviction_score >= 60 ? '#60a5fa' : '#fbbf24')};">${report.conviction_score}%</b> <small style="color:#64748b;">[${report.conviction_classification}]</small></td>
    <td style="color:#e2e8f0;">${report.research_agreement_pct}%</td>
    <td style="font-family:monospace; color:#38bdf8;">${tp.entry_zone || "—"}</td>
    <td style="font-family:monospace; color:#f87171;">₹${tp.stop_loss ? Number(tp.stop_loss).toLocaleString('en-IN') : "—"}</td>
    <td style="font-family:monospace; color:#4ade80;">₹${tp.target_1 ? Number(tp.target_1).toLocaleString('en-IN') : "—"}</td>
    <td style="font-family:monospace; color:#facc15;">${tp.risk_reward_ratio || "—"}</td>
    <td>
      <button type="button" class="btn-primary" onclick="executeCouncilPaperTrade()" style="padding:4px 10px; font-size:10px; background:#16a34a; font-weight:700; cursor:pointer;">
        🚀 Route Paper
      </button>
    </td>
  `;

  // Prepend to show latest on top
  if (tbody.children.length > 0 && tbody.children[0].innerText.includes("Awaiting latest signal")) {
    tbody.innerHTML = "";
  }
  tbody.insertBefore(tr, tbody.firstChild);
}

async function executeCouncilPaperTrade() {
  if (!lastCouncilData) {
    alert("Please run or wait for a 7-Team Council scan to finish.");
    return;
  }

  const action = lastCouncilData.action;
  const isActionable = action.includes("BUY") || action.includes("SELL");

  if (!isActionable) {
    const override = confirm(
      `⚠️ Strict Capital Protection Guardrail!\n\n` +
      `The Central AI Research Council calibrated "${action}" with ${lastCouncilData.conviction_score}% conviction.\n\n` +
      `Are you sure you want to proceed with a paper execution despite insufficient council consensus?`
    );
    if (!override) return;
  }

  const symbol = lastCouncilData.symbol || "NIFTY 50";
  const lotSize = symbol.includes("BANK") ? 15 : 50;
  const tp = lastCouncilData.trade_plan || {};
  const orderAction = action.includes("SELL") ? "SELL" : "BUY";

  // Parse entry price numeric if available
  let entryPrice = null;
  if (tp.entry_zone) {
    const match = tp.entry_zone.match(/[\d,.]+/);
    if (match) entryPrice = parseFloat(match[0].replace(/,/g, ''));
  }

  try {
    const res = await fetch("/api/paper/order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        symbol: symbol,
        action: orderAction,
        qty: lotSize,
        price: entryPrice,
        stop_loss: tp.stop_loss || null,
        target: tp.target_1 || null
      })
    });
    const result = await res.json();
    if (result.success || result.order_id) {
      alert(`✅ Institutional Paper Order Executed!\n\nSymbol: ${symbol}\nAction: ${orderAction}\nQty: ${lotSize}\nEntry: ₹${entryPrice || 'Market'}\nSL: ₹${tp.stop_loss || 'Dynamic'}\nTarget: ₹${tp.target_1 || 'Dynamic'}\n\nPosition routed to Paper Trading ledger.`);
      if (typeof switchTab === 'function') switchTab('paper');
      if (typeof loadPaperPortfolio === 'function') loadPaperPortfolio();
    } else {
      alert(`Execution Error: ${result.message || 'Order could not be routed'}`);
    }
  } catch (err) {
    console.error("Failed to execute council paper trade:", err);
    alert(`Execution Failed: ${err.message}`);
  }
}

function openMobileModal() {
  const m = document.getElementById('mobile-qr-modal');
  if (m) m.style.display = 'flex';
}

function closeMobileModal() {
  const m = document.getElementById('mobile-qr-modal');
  if (m) m.style.display = 'none';
}

// Auto-initialize on DOM ready
document.addEventListener("DOMContentLoaded", function() {
  setTimeout(loadLatestCouncilReport, 1200);
});
