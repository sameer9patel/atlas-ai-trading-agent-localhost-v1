// =====================================================================
// ATLAS AI 3.0 - INDIAN STOCK MARKET HOLIDAY & TRADING SUSPENSION SYSTEM
// Real-Time NSE / BSE Holiday Calendar, Status Sync & Interlock Controller
// =====================================================================

let currentHolidayData = null;

async function fetchMarketHolidayStatus() {
  try {
    const res = await fetch('/api/market/holidays');
    const json = await res.json();
    if (json.status === 'SUCCESS' && json.data) {
      currentHolidayData = json.data;
      updateHolidayUI(json.data);
    }
  } catch (err) {
    console.warn('[HolidayCalendar] Failed to fetch holiday status:', err);
  }
}

function updateHolidayUI(data) {
  if (!data) return;

  // 1. Update Header Live Badge if holiday
  const badge = document.getElementById('engine-badge');
  const wsBadge = document.getElementById('ws-badge') || document.querySelector('.stream-badge');
  
  if (data.is_holiday) {
    if (badge) {
      badge.textContent = `🛑 HOLIDAY: ${data.holiday_name || 'MARKET CLOSED'}`;
      badge.style.background = '#450a0a';
      badge.style.borderColor = '#dc2626';
      badge.style.color = '#fca5a5';
      badge.title = `Indian Stock Exchanges (NSE & BSE) are closed today for ${data.holiday_name}. Live tick stream and bot trading are safely dormant.`;
    }
    
    // Show Top Notification Banner if today is a holiday
    showHolidayBanner(data);
  }

  // 2. Update Settings Summary Row
  const settingsLabel = document.getElementById('holiday-today-label');
  const forceBtn = document.getElementById('btn-toggle-force-holiday');
  
  if (settingsLabel) {
    if (data.is_holiday) {
      settingsLabel.innerHTML = `<span style="color:#f87171; font-weight:800;">🛑 TODAY IS A TRADING HOLIDAY:</span> <b>${data.holiday_name}</b> (Exchanges Closed)`;
    } else if (data.is_weekend) {
      settingsLabel.innerHTML = `<span style="color:#fdba74; font-weight:700;">⏸ WEEKEND:</span> Exchanges closed (${data.day_name}). Regular session resumes Monday.`;
    } else {
      settingsLabel.innerHTML = `<span style="color:#4ade80; font-weight:700;">🟢 ACTIVE SESSION DAY:</span> Standard NSE/BSE Trading Hours Active.`;
    }
  }

  if (forceBtn) {
    if (data.force_holiday_mode) {
      forceBtn.textContent = 'Clear Forced Holiday';
      forceBtn.style.background = '#059669';
      forceBtn.title = 'Manual holiday override is ON. Click to resume normal exchange schedule.';
    } else {
      forceBtn.textContent = 'Declare Today as Holiday';
      forceBtn.style.background = '#dc2626';
      forceBtn.title = 'Click to immediately suspend trading and mark today as an Exchange Holiday.';
    }
  }

  // 3. Update Modal if open
  if (document.getElementById('holiday-calendar-modal') && document.getElementById('holiday-calendar-modal').style.display === 'flex') {
    renderHolidayModalBody(data);
  }
}

function showHolidayBanner(data) {
  let banner = document.getElementById('market-holiday-global-banner');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'market-holiday-global-banner';
    banner.style.cssText = `
      background: linear-gradient(90deg, #450a0a 0%, #1e1b4b 100%);
      border-bottom: 1px solid #dc2626;
      color: #fca5a5;
      padding: 8px 16px;
      font-size: 11px;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: space-between;
      z-index: 1000;
      box-shadow: 0 2px 10px rgba(220, 38, 38, 0.3);
    `;
    const container = document.querySelector('.app') || document.body;
    container.insertBefore(banner, container.firstChild);
  }

  banner.innerHTML = `
    <div style="display:flex; align-items:center; gap:8px;">
      <span style="font-size:16px;">🛑</span>
      <span>
        <b style="color:#ffffff; text-transform:uppercase; letter-spacing:0.5px;">NSE & BSE Trading Holiday:</b>
        ${data.holiday_name} (${data.formatted_date}) — Terminal Dormant. Live tick collection, scanner loops, and automated trading bots are safely paused.
      </span>
    </div>
    <div style="display:flex; align-items:center; gap:8px;">
      <button onclick="openHolidayCalendarModal()" style="background:rgba(255,255,255,0.15); border:1px solid rgba(255,255,255,0.3); color:#fff; padding:3px 10px; border-radius:4px; font-size:10px; cursor:pointer; font-weight:800;">
        📅 Holiday Calendar
      </button>
      <button onclick="this.parentElement.parentElement.style.display='none'" style="background:transparent; border:none; color:#fca5a5; font-size:16px; cursor:pointer; padding:0 4px;">&times;</button>
    </div>
  `;
}

function openHolidayCalendarModal() {
  const modal = document.getElementById('holiday-calendar-modal');
  if (modal) {
    modal.style.display = 'flex';
    fetchMarketHolidayStatus();
  }
}

function closeHolidayCalendarModal() {
  const modal = document.getElementById('holiday-calendar-modal');
  if (modal) {
    modal.style.display = 'none';
  }
}

function renderHolidayModalBody(data) {
  const todayBox = document.getElementById('modal-holiday-today-box');
  const listEl = document.getElementById('modal-holiday-list-body');
  
  if (todayBox) {
    if (data.is_holiday) {
      todayBox.style.borderColor = '#dc2626';
      todayBox.style.background = 'rgba(220, 38, 38, 0.12)';
      todayBox.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="font-size:10px; color:#f87171; font-weight:800; text-transform:uppercase; letter-spacing:0.5px;">TODAY'S EXCHANGE STATUS</div>
            <div style="font-size:16px; font-weight:800; color:#fca5a5; margin:2px 0;">🛑 TRADING HOLIDAY: ${data.holiday_name}</div>
            <div style="font-size:11px; color:#cbd5e1;">${data.description}</div>
          </div>
          <span style="font-size:24px;">🛑</span>
        </div>
      `;
    } else if (data.is_weekend) {
      todayBox.style.borderColor = '#d97706';
      todayBox.style.background = 'rgba(217, 119, 6, 0.12)';
      todayBox.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="font-size:10px; color:#fbbf24; font-weight:800; text-transform:uppercase; letter-spacing:0.5px;">TODAY'S EXCHANGE STATUS</div>
            <div style="font-size:16px; font-weight:800; color:#fde68a; margin:2px 0;">⏸ WEEKEND CLOSED (${data.day_name})</div>
            <div style="font-size:11px; color:#cbd5e1;">Regular Indian trading sessions run Monday to Friday from 09:00 AM to 03:30 PM IST.</div>
          </div>
          <span style="font-size:24px;">⏸</span>
        </div>
      `;
    } else {
      todayBox.style.borderColor = '#059669';
      todayBox.style.background = 'rgba(16, 185, 129, 0.12)';
      todayBox.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="font-size:10px; color:#4ade80; font-weight:800; text-transform:uppercase; letter-spacing:0.5px;">TODAY'S EXCHANGE STATUS</div>
            <div style="font-size:16px; font-weight:800; color:#86efac; margin:2px 0;">🟢 REGULAR TRADING DAY (${data.formatted_date})</div>
            <div style="font-size:11px; color:#cbd5e1;">Official trading session active from 09:00 AM to 03:30 PM IST.</div>
          </div>
          <span style="font-size:24px;">🟢</span>
        </div>
      `;
    }
  }

  if (listEl && data.upcoming_holidays) {
    if (data.upcoming_holidays.length === 0) {
      listEl.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:16px; color:#64748b;">No upcoming holidays found.</td></tr>';
      return;
    }

    listEl.innerHTML = data.upcoming_holidays.map((h, i) => {
      const isToday = h.is_today;
      const rowBg = isToday ? 'background:rgba(220, 38, 38, 0.15);' : (i % 2 === 0 ? 'background:rgba(255,255,255,0.02);' : '');
      const badgeClass = isToday ? 'color:#f87171; font-weight:800;' : 'color:#38bdf8;';
      const daysText = isToday ? '<b style="color:#ef4444; background:rgba(239,68,68,0.2); padding:2px 6px; border-radius:4px;">TODAY</b>' : `${h.days_away} days`;

      return `
        <tr style="${rowBg} border-bottom:1px solid #1e293b; font-size:11px;">
          <td style="padding:10px 12px; font-family:monospace; font-weight:700; color:#f8fafc;">${h.formatted_date}</td>
          <td style="padding:10px 12px; color:#94a3b8;">${h.day_name}</td>
          <td style="padding:10px 12px; font-weight:700; ${badgeClass}">
            ${h.name}
            ${h.description ? `<br><small style="font-weight:normal; color:#64748b;">${h.description}</small>` : ''}
          </td>
          <td style="padding:10px 12px; font-family:monospace; font-size:11px;">${daysText}</td>
          <td style="padding:10px 12px; text-align:right;">
            <button onclick="deleteCustomHoliday('${h.date}')" style="background:transparent; border:none; color:#64748b; font-size:13px; cursor:pointer;" title="Remove this holiday date">&times;</button>
          </td>
        </tr>
      `;
    }).join('');
  }
}

async function toggleForceHolidayMode() {
  try {
    const res = await fetch('/api/market/holidays/toggle-force', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    const json = await res.json();
    if (json.status === 'SUCCESS') {
      currentHolidayData = json.data;
      updateHolidayUI(json.data);
      alert(json.force_holiday_mode ? '🛑 Force Holiday Mode ENABLED. Terminal is now dormant and will not trade today.' : '🟢 Force Holiday Mode DISABLED. Normal exchange schedule restored.');
    }
  } catch (err) {
    alert('Error toggling force holiday mode: ' + err.message);
  }
}

async function submitCustomHoliday(e) {
  if (e && e.preventDefault) e.preventDefault();
  const dateInput = document.getElementById('input-custom-holiday-date');
  const nameInput = document.getElementById('input-custom-holiday-name');
  const descInput = document.getElementById('input-custom-holiday-desc');
  
  if (!dateInput || !nameInput || !dateInput.value || !nameInput.value) {
    alert('Please enter both date and holiday name.');
    return;
  }

  try {
    const res = await fetch('/api/market/holidays/custom', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        date: dateInput.value.trim(),
        name: nameInput.value.trim(),
        description: descInput ? descInput.value.trim() : ''
      })
    });
    const json = await res.json();
    if (json.success) {
      alert(`Holiday declared for ${json.date}: ${json.name}`);
      dateInput.value = '';
      nameInput.value = '';
      if (descInput) descInput.value = '';
      fetchMarketHolidayStatus();
    } else {
      alert('Failed: ' + (json.message || 'Unknown error'));
    }
  } catch (err) {
    alert('Failed to add custom holiday: ' + err.message);
  }
}

async function deleteCustomHoliday(dateStr) {
  if (!confirm(`Are you sure you want to remove the holiday on ${dateStr}?`)) return;
  try {
    const res = await fetch(`/api/market/holidays/custom?date=${encodeURIComponent(dateStr)}`, {
      method: 'DELETE'
    });
    const json = await res.json();
    if (json.success) {
      fetchMarketHolidayStatus();
    }
  } catch (err) {
    alert('Failed to remove holiday: ' + err.message);
  }
}

// Auto-initialize on load
document.addEventListener('DOMContentLoaded', function() {
  fetchMarketHolidayStatus();
  // Poll holiday status every 5 minutes to stay synchronized
  setInterval(fetchMarketHolidayStatus, 300000);
});
