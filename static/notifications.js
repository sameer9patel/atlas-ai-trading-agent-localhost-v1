// =====================================================================
// ATLAS AI 3.0 - INSTITUTIONAL SMART TRADE NOTIFICATION SYSTEM
// Real-Time Notification Center, Audio Synthesizer & Desktop Alerts
// =====================================================================

let notifDrawerOpen = false;
let currentNotifFilter = "all";
let notifSearchQuery = "";
let notifSettings = {
  notifications_enabled: true,
  sound_enabled: true,
  master_volume: 0.8,
  desktop_notifications: true,
  categories: { trade: true, ai: true, system: true, risk: true }
};

// ---------------------------------------------------------------------
// Master Notification ON / OFF Controller
// ---------------------------------------------------------------------
function toggleMasterNotifications(forcedState) {
  if (forcedState !== undefined) {
    notifSettings.notifications_enabled = forcedState;
  } else {
    notifSettings.notifications_enabled = (notifSettings.notifications_enabled === false) ? true : false;
  }

  // Synchronize audio alert with master toggle
  if (!notifSettings.notifications_enabled) {
    notifSettings.sound_enabled = false;
  } else {
    notifSettings.sound_enabled = true;
  }

  // Persist locally
  try {
    localStorage.setItem('atlas_notifs_enabled', notifSettings.notifications_enabled ? 'true' : 'false');
  } catch (e) {}

  // Update all UI toggle buttons & badges
  updateNotificationToggleUI();

  // Save to backend settings API
  saveNotificationSettings();

  // Show visual feedback toast
  showToggleFeedback(notifSettings.notifications_enabled);
}

function updateNotificationToggleUI() {
  const isEnabled = notifSettings.notifications_enabled !== false;

  // 1. Header Navbar Master Slider Toggle Switch
  const switchTrack = document.getElementById("notif-switch-track");
  const switchStatus = document.getElementById("notif-switch-status");
  const switchIcon = document.getElementById("notif-switch-icon");
  const switchWrap = document.getElementById("notif-toggle-switch");

  if (switchTrack) {
    switchTrack.className = "notif-switch-track " + (isEnabled ? "on" : "off");
  }
  if (switchStatus) {
    switchStatus.className = "notif-switch-status " + (isEnabled ? "on" : "off");
    switchStatus.textContent = isEnabled ? "ON" : "OFF";
  }
  if (switchIcon) {
    switchIcon.textContent = isEnabled ? "🔔" : "🔕";
  }
  if (switchWrap) {
    switchWrap.title = isEnabled ? "Alerts & Audio are ON. Click slider to Mute / Turn OFF" : "Alerts & Audio are OFF. Click slider to Turn ON";
  }

  // Also update pill button if present
  const headerBtn = document.getElementById("btn-toggle-notifs");
  const iconSpan = document.getElementById("notif-toggle-icon");
  const textSpan = document.getElementById("notif-toggle-text");
  const bellIcon = document.getElementById("header-bell-icon");

  if (headerBtn) {
    if (isEnabled) {
      headerBtn.className = "btn-notif-toggle on";
      if (iconSpan) iconSpan.textContent = "🔔";
      if (textSpan) textSpan.textContent = "Alerts: ON";
    } else {
      headerBtn.className = "btn-notif-toggle off";
      if (iconSpan) iconSpan.textContent = "🔕";
      if (textSpan) textSpan.textContent = "Alerts: OFF";
    }
  }

  if (bellIcon) {
    bellIcon.textContent = isEnabled ? "🔔" : "🔕";
    bellIcon.style.opacity = isEnabled ? "1" : "0.5";
  }

  // 2. Drawer Header Slider Toggle Switch
  const drawerTrack = document.getElementById("drawer-notif-switch-track");
  const drawerStatus = document.getElementById("drawer-notif-switch-status");
  const drawerIcon = document.getElementById("drawer-notif-switch-icon");
  if (drawerTrack) drawerTrack.className = "notif-switch-track " + (isEnabled ? "on" : "off");
  if (drawerStatus) {
    drawerStatus.className = "notif-switch-status " + (isEnabled ? "on" : "off");
    drawerStatus.textContent = isEnabled ? "ON" : "OFF";
  }
  if (drawerIcon) drawerIcon.textContent = isEnabled ? "🔔" : "🔕";

  const drawerBtn = document.getElementById("drawer-notif-toggle-btn");
  if (drawerBtn) {
    drawerBtn.className = "btn-notif-toggle " + (isEnabled ? "on" : "off");
  }

  // 3. Settings Modal Slider Toggle Switch & Card
  const modalTrack = document.getElementById("modal-notif-switch-track");
  const modalStatus = document.getElementById("modal-notif-switch-status");
  const modalBtn = document.getElementById("modal-notif-master-btn");
  const modalTitle = document.getElementById("modal-notif-master-title");

  if (modalTrack) modalTrack.className = "notif-switch-track " + (isEnabled ? "on" : "off");
  if (modalStatus) {
    modalStatus.className = "notif-switch-status " + (isEnabled ? "on" : "off");
    modalStatus.textContent = isEnabled ? "ON" : "OFF";
  }
  if (modalBtn) {
    modalBtn.textContent = isEnabled ? "TURN OFF" : "TURN ON";
    modalBtn.style.background = isEnabled ? "#dc2626" : "#059669";
  }
  if (modalTitle) {
    modalTitle.textContent = isEnabled ? "🔔 All Trade Alerts & Notifications: ACTIVE" : "🔕 All Trade Alerts & Notifications: MUTED / OFF";
    modalTitle.style.color = isEnabled ? "#4ade80" : "#f87171";
  }

  const soundCheck = document.getElementById("setting-sound-toggle");
  if (soundCheck) {
    soundCheck.checked = isEnabled && (notifSettings.sound_enabled !== false);
  }
}

function showToggleFeedback(isEnabled) {
  let container = document.getElementById("notif-toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "notif-toast-container";
    container.className = "notif-toast-container";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = `notif-toast ${isEnabled ? 'green' : 'red'}`;
  toast.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:2px;">
      <span style="font-size:10px; font-weight:800; letter-spacing:0.5px; text-transform:uppercase;">ALERT SYSTEM CONTROL</span>
      <span class="notif-tag-pill ${isEnabled ? 'buy' : 'critical'}">${isEnabled ? 'ACTIVE' : 'MUTED'}</span>
    </div>
    <div style="font-size:14px; font-weight:800; margin:2px 0; display:flex; align-items:center; gap:6px;">
      <span>${isEnabled ? '🔔' : '🔕'}</span>
      <span>${isEnabled ? 'Notifications & Sound: ENABLED' : 'Notifications & Sound: MUTED / OFF'}</span>
    </div>
    <div style="font-size:11px; opacity:0.85;">
      ${isEnabled ? 'Real-time trade entries, targets, SL & sound chimes are now ACTIVE.' : 'All in-app toasts, sound chimes & desktop alerts are now MUTED.'}
    </div>
  `;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("fade-out");
    setTimeout(() => toast.remove(), 350);
  }, 3000);
}

let audioCtx = null;
function getAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

// ---------------------------------------------------------------------
// 1. Procedural Web Audio API Sound Synthesizer (Zero External Audio Files)
// ---------------------------------------------------------------------
function playNotificationSound(type) {
  if (!notifSettings.sound_enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const vol = Math.max(0.05, Math.min(1.0, notifSettings.master_volume || 0.8));
  const now = ctx.currentTime;

  try {
    if (type === "entry") {
      // Crisp rising institutional chime (C5 -> E5 -> G5)
      const freqs = [523.25, 659.25, 783.99];
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);

        gain.gain.setValueAtTime(0.001, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(vol * 0.4, now + idx * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.28);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.3);
      });
    } else if (type === "target" || type === "target_hit") {
      // Triumphant target achieved fanfare (G5 -> C6)
      const freqs = [783.99, 1046.50];
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);

        gain.gain.setValueAtTime(0.001, now + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(vol * 0.5, now + idx * 0.12 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.12 + 0.45);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 0.5);
      });
    } else if (type === "stop_loss" || type === "sl_hit") {
      // Low dual warning pulse
      [220.0, 180.0].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, now + idx * 0.1);

        gain.gain.setValueAtTime(0.001, now + idx * 0.1);
        gain.gain.exponentialRampToValueAtTime(vol * 0.3, now + idx * 0.1 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.1 + 0.22);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.1);
        osc.stop(now + idx * 0.1 + 0.25);
      });
    } else if (type === "rejection" || type === "order_rejected") {
      // Dissonant alert buzzer
      [150.0, 210.0].forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(vol * 0.4, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.28);
      });
    } else if (type === "risk" || type === "risk_alert") {
      // Urgent triple pulse
      for (let i = 0; i < 3; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(320.0, now + i * 0.09);

        gain.gain.setValueAtTime(0.001, now + i * 0.09);
        gain.gain.exponentialRampToValueAtTime(vol * 0.25, now + i * 0.09 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.07);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.08);
      }
    } else {
      // Subtle pulse for info / AI
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(440.0, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(vol * 0.25, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.22);
    }
  } catch (err) {
    console.warn("Audio synthesis error:", err);
  }
}

// ---------------------------------------------------------------------
// 2. Desktop Push Notification API
// ---------------------------------------------------------------------
function requestDesktopNotificationPermission() {
  if (!("Notification" in window)) {
    alert("Desktop notifications are not supported by this browser.");
    return;
  }
  Notification.requestPermission().then(function(permission) {
    if (permission === "granted") {
      new Notification("ATLAS AI 3.0", {
        body: "Institutional Trade Notifications Enabled!",
        icon: "/static/favicon.ico"
      });
      notifSettings.desktop_notifications = true;
      saveNotificationSettings();
    }
  });
}

function showDesktopNotification(n) {
  if (!notifSettings.desktop_notifications) return;
  if (!("Notification" in window) || Notification.permission !== "granted") return;

  try {
    let bodyText = n.reason || `${n.action} ${n.instrument}`;
    if (n.net_pnl !== null && n.net_pnl !== undefined) {
      bodyText = `${n.net_pnl >= 0 ? '+' : ''}₹${n.net_pnl.toLocaleString('en-IN')} | ${bodyText}`;
    }

    const notif = new Notification(n.title, {
      body: bodyText,
      icon: "/static/favicon.ico",
      tag: n.id,
      silent: true // Audio is handled by Web Audio API
    });

    notif.onclick = function() {
      window.focus();
      openNotificationCenter();
    };
  } catch (e) {
    console.warn("Desktop notification display error:", e);
  }
}

// ---------------------------------------------------------------------
// 3. Floating In-App Toast Alerts
// ---------------------------------------------------------------------
function showInAppToast(n) {
  let container = document.getElementById("notif-toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "notif-toast-container";
    container.className = "notif-toast-container";
    document.body.appendChild(container);
  }

  const isBuyOrTarget = (n.action === "BUY" || n.event_type === "target_hit" || (n.net_pnl && n.net_pnl > 0));
  const isLossOrReject = (n.event_type === "sl_hit" || n.priority === "CRITICAL" || n.event_type === "order_rejected" || (n.net_pnl && n.net_pnl < 0));
  const colorClass = isBuyOrTarget ? "green" : (isLossOrReject ? "red" : (n.category === "ai" ? "blue" : "amber"));

  const toast = document.createElement("div");
  toast.className = `notif-toast ${colorClass}`;
  
  let headlineText = n.instrument || n.symbol;
  if (n.event_type === "target_hit" && n.net_pnl) {
    headlineText = `+ ₹${n.net_pnl.toLocaleString('en-IN')}`;
  } else if (n.event_type === "sl_hit" && n.net_pnl) {
    headlineText = `- ₹${Math.abs(n.net_pnl).toLocaleString('en-IN')}`;
  }

  toast.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
      <span style="font-size:10px; font-weight:800; letter-spacing:0.5px; text-transform:uppercase;">${n.title}</span>
      <span class="notif-tag-pill ${n.action ? n.action.toLowerCase() : 'system'}">${n.action || n.priority}</span>
    </div>
    <div style="font-size:15px; font-weight:800; margin:2px 0;">${headlineText}</div>
    <div style="font-size:11px; opacity:0.85; line-height:1.3; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${n.reason || ''}</div>
    <div class="notif-toast-progress"></div>
  `;

  toast.onclick = function() {
    toast.remove();
    openNotificationCenter();
  };

  container.appendChild(toast);

  // Auto-dismiss after 6 seconds (or keep if critical)
  if (n.priority !== "CRITICAL") {
    setTimeout(() => {
      toast.classList.add("fade-out");
      setTimeout(() => toast.remove(), 350);
    }, 6000);
  }
}

// ---------------------------------------------------------------------
// 4. Notification Center Drawer & UI Controller
// ---------------------------------------------------------------------
function toggleNotificationCenter(forceState) {
  const drawer = document.getElementById("notif-drawer");
  const backdrop = document.getElementById("notif-backdrop");
  if (!drawer || !backdrop) return;

  if (forceState !== undefined) {
    notifDrawerOpen = forceState;
  } else {
    notifDrawerOpen = !notifDrawerOpen;
  }

  if (notifDrawerOpen) {
    drawer.classList.add("open");
    backdrop.classList.add("open");
    loadNotifications();
  } else {
    drawer.classList.remove("open");
    backdrop.classList.remove("open");
  }
}

function openNotificationCenter() {
  toggleNotificationCenter(true);
}

function closeNotificationCenter() {
  toggleNotificationCenter(false);
}

function setNotificationFilter(category) {
  currentNotifFilter = category;
  document.querySelectorAll(".notif-tab-pill").forEach(el => {
    el.classList.toggle("active", el.dataset.cat === category);
  });
  loadNotifications();
}

async function loadNotifications() {
  const listEl = document.getElementById("notif-cards-list");
  if (!listEl) return;

  try {
    let url = `/api/notifications?limit=60`;
    if (currentNotifFilter && currentNotifFilter !== "all") {
      url += `&category=${encodeURIComponent(currentNotifFilter)}`;
    }
    if (notifSearchQuery) {
      url += `&search=${encodeURIComponent(notifSearchQuery)}`;
    }

    const res = await fetch(url);
    const data = await res.json();
    if (data.success) {
      renderNotificationCards(data.notifications || []);
      updateUnreadBadge(data.unread || {});
    }
  } catch (err) {
    console.error("Failed to load notifications:", err);
  }
}

function renderNotificationCards(notifications) {
  const listEl = document.getElementById("notif-cards-list");
  if (!listEl) return;

  if (!notifications || notifications.length === 0) {
    listEl.innerHTML = `
      <div class="notif-empty-state">
        <span>🔔</span>
        <b>No Notifications</b>
        <p>You're all caught up! Real-time trading, exit, and system alerts will appear here.</p>
      </div>
    `;
    return;
  }

  listEl.innerHTML = notifications.map(n => renderSingleCardHTML(n)).join("");
}

function renderSingleCardHTML(n) {
  const isBuyOrTarget = (n.action === "BUY" || n.event_type === "target_hit" || (n.net_pnl && n.net_pnl > 0));
  const isLossOrReject = (n.event_type === "sl_hit" || n.priority === "CRITICAL" || n.event_type === "order_rejected" || (n.net_pnl && n.net_pnl < 0));
  const colorClass = isBuyOrTarget ? "green" : (isLossOrReject ? "red" : (n.category === "ai" ? "blue" : "amber"));
  
  // Tag Pill determination
  let pillClass = "system";
  let pillText = n.action || n.priority;
  if (n.event_type === "entry") {
    pillClass = "buy";
    pillText = n.action || "BUY";
  } else if (n.event_type === "target_hit" || n.event_type === "exit" || n.event_type === "partial_exit") {
    pillClass = "exit";
    pillText = "EXIT";
  } else if (n.priority === "CRITICAL" || n.event_type === "order_rejected") {
    pillClass = "critical";
    pillText = "CRITICAL";
  } else if (n.category === "ai") {
    pillClass = "ai";
    pillText = "AI INTEL";
  }

  // Headline
  let headline = n.instrument || n.symbol;
  let subline = "Real-time verified execution";

  if (n.event_type === "entry") {
    headline = n.instrument || n.symbol;
    subline = "Illustrative trade execution · Position active";
  } else if (n.event_type === "target_hit" && n.net_pnl !== null) {
    headline = `+ ₹${Number(n.net_pnl).toLocaleString('en-IN')}`;
    subline = "Illustrative net P&L · Target Achieved";
  } else if (n.event_type === "sl_hit" && n.net_pnl !== null) {
    headline = `- ₹${Math.abs(Number(n.net_pnl)).toLocaleString('en-IN')}`;
    subline = "Capital Protection Exit · Stop Loss Hit";
  } else if (n.event_type === "order_rejected") {
    headline = n.instrument || n.symbol || "BROKER ORDER";
    subline = "Order blocked or rejected by broker RMS";
  }

  // Metrics Grid
  let metricsHTML = "";
  if (n.event_type === "entry") {
    metricsHTML = `
      <div class="notif-metrics-grid">
        <div class="notif-metric-row"><label>Entry Price:</label> <b>₹${n.entry_price ? Number(n.entry_price).toFixed(2) : '—'}</b></div>
        <div class="notif-metric-row"><label>Quantity:</label> <b>${n.qty || '—'}</b></div>
        <div class="notif-metric-row"><label>Stop Loss:</label> <b>₹${n.stop_loss ? Number(n.stop_loss).toFixed(2) : '—'}</b></div>
        <div class="notif-metric-row"><label>Target:</label> <b>₹${n.target ? Number(n.target).toFixed(2) : '—'}</b></div>
        ${n.confidence ? `<div class="notif-metric-row" style="grid-column:1/-1;"><label>AI Confidence:</label> <b style="color:#4ade80;">${n.confidence}% [STRONG]</b></div>` : ''}
      </div>
    `;
  } else if (n.net_pnl !== null && n.net_pnl !== undefined) {
    metricsHTML = `
      <div class="notif-metrics-grid">
        <div class="notif-metric-row"><label>Entry Price:</label> <b>₹${n.entry_price ? Number(n.entry_price).toFixed(2) : '—'}</b></div>
        <div class="notif-metric-row"><label>Exit Price:</label> <b>₹${n.exit_price ? Number(n.exit_price).toFixed(2) : '—'}</b></div>
        <div class="notif-metric-row"><label>Gross P&L:</label> <b>₹${n.gross_pnl ? Number(n.gross_pnl).toLocaleString('en-IN') : '—'}</b></div>
        <div class="notif-metric-row"><label>Charges:</label> <b>₹${n.charges ? Number(n.charges).toFixed(2) : '0.00'}</b></div>
      </div>
    `;
  }

  const unreadClass = n.read_status === 0 ? "unread" : "";
  const timeFormatted = n.time_formatted || (n.timestamp ? n.timestamp.split(" ")[1] : "");

  return `
    <div class="notif-card ${colorClass} ${unreadClass}" onclick="markNotificationSingleRead('${n.id}')">
      <div class="notif-card-header">
        <span class="notif-card-title">${n.title}</span>
        <span class="notif-tag-pill ${pillClass}">${pillText}</span>
      </div>

      <div class="notif-card-headline">${headline}</div>
      <div class="notif-card-subline">${subline}</div>

      ${metricsHTML}

      ${n.reason ? `<div style="font-size:11px; color:#cbd5e1; margin:6px 0; line-height:1.4;">${n.reason}</div>` : ''}

      <div class="notif-card-footer">
        <span>${n.order_id ? `ID: ${n.order_id}` : (n.trade_id ? `ID: ${n.trade_id}` : 'ATLAS AI')}</span>
        <span>${timeFormatted}</span>
      </div>
    </div>
  `;
}

function updateUnreadBadge(unreadCounts) {
  const badge = document.getElementById("notif-badge");
  const total = unreadCounts.total || 0;

  if (badge) {
    if (total > 0) {
      badge.textContent = total > 99 ? "99+" : total;
      badge.style.display = "flex";
    } else {
      badge.style.display = "none";
    }
  }

  // Update tab counts
  const allCount = document.getElementById("notif-count-all");
  const tradeCount = document.getElementById("notif-count-trade");
  const aiCount = document.getElementById("notif-count-ai");
  const sysCount = document.getElementById("notif-count-system");

  if (allCount) allCount.textContent = total;
  if (tradeCount) tradeCount.textContent = unreadCounts.trade || 0;
  if (aiCount) aiCount.textContent = unreadCounts.ai || 0;
  if (sysCount) sysCount.textContent = unreadCounts.system || 0;
}

async function markNotificationSingleRead(notifId) {
  try {
    await fetch("/api/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: notifId })
    });
    loadNotifications();
  } catch (e) {
    console.error("Mark read error:", e);
  }
}

async function markAllNotificationsRead() {
  try {
    const res = await fetch("/api/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true })
    });
    const data = await res.json();
    if (data.success) {
      loadNotifications();
    }
  } catch (e) {
    console.error("Mark all read error:", e);
  }
}

async function clearAllNotifications() {
  if (!confirm("Are you sure you want to clear all notification history?")) return;
  try {
    const res = await fetch("/api/notifications?all=true", { method: "DELETE" });
    const data = await res.json();
    if (data.success) {
      loadNotifications();
    }
  } catch (e) {
    console.error("Clear all error:", e);
  }
}

async function simulateNotification(scenario) {
  try {
    const res = await fetch("/api/notifications/simulate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scenario: scenario })
    });
    const data = await res.json();
    if (data.success && data.notification) {
      handleIncomingNotification(data.notification);
    }
  } catch (e) {
    console.error("Simulation error:", e);
  }
}

// ---------------------------------------------------------------------
// 5. Incoming Real-Time Event Dispatcher
// ---------------------------------------------------------------------
function handleIncomingNotification(n) {
  if (!n) return;

  // Master ON / OFF Silence Guard
  if (notifSettings.notifications_enabled === false) {
    // When notifications are turned OFF, suppress sounds, toasts, and desktop alerts
    const badge = document.getElementById("notif-badge");
    if (badge) {
      const curr = parseInt(badge.textContent || "0", 10) || 0;
      badge.textContent = curr + 1;
      badge.style.display = "flex";
    }
    if (notifDrawerOpen) {
      loadNotifications();
    }
    return;
  }

  // 1. Play procedural sound alert
  let soundType = n.event_type || "info";
  if (n.priority === "CRITICAL" || n.event_type === "order_rejected") soundType = "rejection";
  else if (n.event_type === "sl_hit") soundType = "stop_loss";
  else if (n.event_type === "target_hit") soundType = "target";
  else if (n.event_type === "entry") soundType = "entry";
  else if (n.category === "risk") soundType = "risk";

  playNotificationSound(soundType);

  // 2. Display In-App floating toast
  showInAppToast(n);

  // 3. Native desktop push
  showDesktopNotification(n);

  // 4. Update badge and prepend if drawer open
  const badge = document.getElementById("notif-badge");
  if (badge) {
    const curr = parseInt(badge.textContent || "0", 10) || 0;
    badge.textContent = curr + 1;
    badge.style.display = "flex";
  }

  if (notifDrawerOpen) {
    loadNotifications();
  }
}

// ---------------------------------------------------------------------
// 6. Settings Modal Handlers
// ---------------------------------------------------------------------
function openNotificationSettingsModal() {
  const m = document.getElementById("notif-settings-modal");
  if (m) m.style.display = "flex";
  updateNotificationToggleUI();
}

function closeNotificationSettingsModal() {
  const m = document.getElementById("notif-settings-modal");
  if (m) m.style.display = "none";
}

function toggleSoundMaster(enabled) {
  notifSettings.sound_enabled = enabled;
  if (enabled && notifSettings.notifications_enabled === false) {
    notifSettings.notifications_enabled = true;
  }
  updateNotificationToggleUI();
  saveNotificationSettings();
}

function setMasterVolume(val) {
  notifSettings.master_volume = parseFloat(val);
  saveNotificationSettings();
}

async function saveNotificationSettings() {
  try {
    await fetch("/api/notifications/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(notifSettings)
    });
  } catch (e) {
    console.warn("Could not save notification settings:", e);
  }
}

// ---------------------------------------------------------------------
// 7. Initialization & WebSocket Listener
// ---------------------------------------------------------------------
document.addEventListener("DOMContentLoaded", function() {
  // 0. Load persisted master notification switch
  try {
    const savedMaster = localStorage.getItem('atlas_notifs_enabled');
    if (savedMaster === 'false') {
      notifSettings.notifications_enabled = false;
      notifSettings.sound_enabled = false;
    } else {
      notifSettings.notifications_enabled = true;
    }
  } catch (e) {}

  // Fetch backend settings to sync
  fetch('/api/notifications/settings')
    .then(r => r.json())
    .then(data => {
      if (data && data.settings) {
        if (data.settings.notifications_enabled !== undefined) {
          notifSettings.notifications_enabled = data.settings.notifications_enabled;
        }
        if (data.settings.sound_enabled !== undefined) {
          notifSettings.sound_enabled = data.settings.sound_enabled;
        }
        if (data.settings.master_volume !== undefined) {
          notifSettings.master_volume = data.settings.master_volume;
        }
      }
      updateNotificationToggleUI();
    })
    .catch(() => {
      updateNotificationToggleUI();
    });

  updateNotificationToggleUI();

  // 1. Initial notification fetch
  setTimeout(loadNotifications, 1000);

  // 2. Check desktop permission state
  if ("Notification" in window && Notification.permission === "granted") {
    notifSettings.desktop_notifications = true;
  }

  // 3. Connect dedicated notification WebSocket
  connectNotificationWebSocket();
});

function connectNotificationWebSocket() {
  const loc = window.location;
  const wsProto = loc.protocol === "https:" ? "wss:" : "ws:";
  const wsUrl = `${wsProto}//${loc.host}/ws/notifications`;

  try {
    const ws = new WebSocket(wsUrl);
    ws.onmessage = function(event) {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "trade_notification" && msg.notification) {
          handleIncomingNotification(msg.notification);
        } else if (msg.type === "init") {
          if (msg.summary && msg.summary.unread) {
            updateUnreadBadge(msg.summary.unread);
          }
        }
      } catch (err) {
        console.warn("Notif WS message parse error:", err);
      }
    };
    ws.onclose = function() {
      // Reconnect after 4s
      setTimeout(connectNotificationWebSocket, 4000);
    };
  } catch (e) {
    console.warn("Could not connect /ws/notifications:", e);
  }
}
