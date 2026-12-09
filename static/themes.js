// ====================================================================
// ATLAS AI 3.0 - 5 DESIGN THEME SYSTEM
// ====================================================================

const ATLAS_THEMES = {
  'cyber-neon': {
    name: 'Cyber Neon',
    icon: '⚡',
    desc: 'OLED pitch black with glowing neon cyan & lime HUD',
    swatch: 'linear-gradient(135deg, #030712 50%, #00f5ff 100%)'
  },
  'bloomberg-pro': {
    name: 'Bloomberg Pro',
    icon: '🏛',
    desc: 'Wall Street CRT carbon black & phosphor amber terminal',
    swatch: 'linear-gradient(135deg, #000000 50%, #ff9900 100%)'
  },
  'tradingview-pro': {
    name: 'TradingView Pro',
    icon: '📈',
    desc: 'Midnight slate navy with royal blue focus borders',
    swatch: 'linear-gradient(135deg, #131722 50%, #2962ff 100%)'
  },
  'fintech-glass': {
    name: 'Fintech Glass',
    icon: '💎',
    desc: 'Modern translucent glass cards with vibrant mint accents',
    swatch: 'linear-gradient(135deg, #0b0f19 50%, #10b981 100%)'
  },
  'quant-lab': {
    name: 'Quant Lab',
    icon: '📊',
    desc: 'Institutional hedge fund backtest slate & precision grid',
    swatch: 'linear-gradient(135deg, #0d1117 50%, #3fb950 100%)'
  }
};

function getActiveTheme() {
  try {
    return localStorage.getItem('atlas_theme') || 'cyber-neon';
  } catch(e) {
    return 'cyber-neon';
  }
}

function applyTheme(themeKey) {
  if (!ATLAS_THEMES[themeKey]) {
    themeKey = 'cyber-neon';
  }

  // 1. Update DOM attribute
  document.documentElement.setAttribute('data-theme', themeKey);

  // 2. Persist in localStorage
  try {
    localStorage.setItem('atlas_theme', themeKey);
  } catch(e) {}

  // 3. Update Header Trigger UI
  const themeInfo = ATLAS_THEMES[themeKey];
  const labelEl = document.getElementById('current-theme-name');
  const iconEl = document.getElementById('current-theme-icon');
  if (labelEl) labelEl.textContent = themeInfo.name;
  if (iconEl) iconEl.textContent = themeInfo.icon;

  // 4. Update Header Dropdown active class
  document.querySelectorAll('.theme-option').forEach(el => {
    if (el.getAttribute('data-theme-key') === themeKey) {
      el.classList.add('active');
    } else {
      el.classList.remove('active');
    }
  });

  // 5. Update Sidebar Pills
  document.querySelectorAll('.theme-pill-btn').forEach(btn => {
    if (btn.getAttribute('data-theme-key') === themeKey) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  // 6. Update Settings Cards
  document.querySelectorAll('.theme-card-preview').forEach(card => {
    if (card.getAttribute('data-theme-key') === themeKey) {
      card.classList.add('active');
    } else {
      card.classList.remove('active');
    }
  });

  // 7. Close dropdown menu
  closeThemeMenu();

  // 8. Re-render any charts or canvases if needed
  try {
    if (typeof triggerChartRedraw === 'function') {
      triggerChartRedraw();
    }
    window.dispatchEvent(new CustomEvent('atlasThemeChanged', { detail: { theme: themeKey } }));
  } catch(e) {}
}

function toggleThemeMenu() {
  const menu = document.getElementById('theme-dropdown-menu');
  if (menu) {
    menu.classList.toggle('show');
  }
}

function closeThemeMenu() {
  const menu = document.getElementById('theme-dropdown-menu');
  if (menu) {
    menu.classList.remove('show');
  }
}

// Global click listener to close dropdown when clicking outside
document.addEventListener('click', function(e) {
  const wrap = document.getElementById('theme-dropdown-wrap');
  if (wrap && !wrap.contains(e.target)) {
    closeThemeMenu();
  }
});

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', function() {
  const current = getActiveTheme();
  applyTheme(current);
});
