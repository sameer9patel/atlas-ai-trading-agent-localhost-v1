"""
================================================================================
ATLAS AI 3.0 - INSTITUTIONAL INDIAN STOCK MARKET HOLIDAY & CALENDAR ENGINE
Comprehensive NSE & BSE Official Holiday Management, Validation & Bot Interlocks
================================================================================
"""

import os
import json
from pathlib import Path
from datetime import datetime, date, time, timezone, timedelta
from typing import Dict, Any, List, Optional, Tuple

ROOT = Path(__file__).parent
DATA_DIR = ROOT / "data"
HOLIDAYS_FILE = DATA_DIR / "trading_holidays.json"
BOT_CONFIG_FILE = ROOT / "bot_config.json"

try:
    from zoneinfo import ZoneInfo
    IST = ZoneInfo("Asia/Kolkata")
except Exception:
    IST = timezone(timedelta(hours=5, minutes=30))

# ==============================================================================
# MASTER INDIAN STOCK MARKET (NSE & BSE) HOLIDAY CALENDAR DATABASE
# Covers Official Exchange Holidays for Equity, F&O and Currency Segments
# ==============================================================================
MASTER_INDIAN_HOLIDAYS: Dict[str, Dict[str, str]] = {
    # --- 2024 Official NSE/BSE Trading Holidays ---
    "2024-01-22": {"name": "Special Holiday (Ram Mandir Inauguration)", "description": "Special Public Holiday declared by State/Govt & observed by Exchanges"},
    "2024-01-26": {"name": "Republic Day", "description": "National Holiday - Exchanges Closed"},
    "2024-03-08": {"name": "Mahashivratri", "description": "Hindu Festival - Exchanges Closed"},
    "2024-03-25": {"name": "Holi (2nd Day)", "description": "Festival of Colors - Exchanges Closed"},
    "2024-03-29": {"name": "Good Friday", "description": "Christian Holiday - Exchanges Closed"},
    "2024-04-11": {"name": "Id-Ul-Fitr (Ramzan Id)", "description": "Islamic Festival - Exchanges Closed"},
    "2024-04-17": {"name": "Ram Navami", "description": "Hindu Festival - Exchanges Closed"},
    "2024-05-01": {"name": "Maharashtra Day / May Day", "description": "State & International Labor Day - Exchanges Closed"},
    "2024-05-20": {"name": "General Parliamentary Elections (Mumbai)", "description": "Election Commission Holiday for Mumbai Region"},
    "2024-06-17": {"name": "Bakri Id / Eid-ul-Adha", "description": "Islamic Festival - Exchanges Closed"},
    "2024-07-17": {"name": "Muharram", "description": "Islamic Observance - Exchanges Closed"},
    "2024-08-15": {"name": "Independence Day", "description": "National Holiday - Exchanges Closed"},
    "2024-10-02": {"name": "Mahatma Gandhi Jayanti", "description": "National Holiday - Exchanges Closed"},
    "2024-11-01": {"name": "Diwali Laxmi Pujan (Muhurat Only)", "description": "Standard session closed. Only special 1-hour Muhurat Trading permitted."},
    "2024-11-15": {"name": "Gurunanak Jayanti", "description": "Sikh Observance - Exchanges Closed"},
    "2024-11-20": {"name": "Maharashtra Assembly General Election", "description": "Maharashtra State Assembly Election Day"},
    "2024-12-25": {"name": "Christmas", "description": "Christian Holiday - Exchanges Closed"},

    # --- 2025 Official NSE/BSE Trading Holidays ---
    "2025-01-26": {"name": "Republic Day", "description": "National Holiday - Exchanges Closed"},
    "2025-02-26": {"name": "Mahashivratri", "description": "Hindu Festival - Exchanges Closed"},
    "2025-03-14": {"name": "Holi", "description": "Festival of Colors - Exchanges Closed"},
    "2025-03-31": {"name": "Id-Ul-Fitr (Ramzan Eid)", "description": "Islamic Festival - Exchanges Closed"},
    "2025-04-10": {"name": "Mahavir Jayanti", "description": "Jain Observance - Exchanges Closed"},
    "2025-04-14": {"name": "Dr. Baba Saheb Ambedkar Jayanti", "description": "National Observance - Exchanges Closed"},
    "2025-04-18": {"name": "Good Friday", "description": "Christian Observance - Exchanges Closed"},
    "2025-05-01": {"name": "Maharashtra Day / Labour Day", "description": "Exchanges Closed"},
    "2025-06-07": {"name": "Bakri Id / Eid-ul-Adha", "description": "Islamic Festival - Exchanges Closed"},
    "2025-08-15": {"name": "Independence Day", "description": "National Holiday - Exchanges Closed"},
    "2025-08-27": {"name": "Ganesh Chaturthi", "description": "Hindu Festival - Exchanges Closed"},
    "2025-10-02": {"name": "Mahatma Gandhi Jayanti", "description": "National Holiday - Exchanges Closed"},
    "2025-10-21": {"name": "Dussehra / Vijayadashami", "description": "Hindu Festival - Exchanges Closed"},
    "2025-10-22": {"name": "Diwali Balipratipada", "description": "Diwali New Year - Exchanges Closed"},
    "2025-11-05": {"name": "Prakash Gurpurb Sri Guru Nanak Dev", "description": "Sikh Observance - Exchanges Closed"},
    "2025-12-25": {"name": "Christmas", "description": "Christian Holiday - Exchanges Closed"},

    # --- 2026 NSE CM Trading Holidays ---
    "2026-01-15": {"name": "Municipal Corporation Election (Maharashtra)", "description": "NSE CM trading holiday"},
    "2026-01-26": {"name": "Republic Day", "description": "National Holiday - Exchanges Closed"},
    "2026-02-15": {"name": "Mahashivratri", "description": "Hindu Festival - Exchanges Closed"},
    "2026-03-03": {"name": "Holi", "description": "Festival of Colors - Exchanges Closed"},
    "2026-03-21": {"name": "Id-Ul-Fitr (Ramadan Eid)", "description": "Islamic Festival - Exchanges Closed"},
    "2026-03-26": {"name": "Shri Ram Navami", "description": "Hindu Festival - Exchanges Closed"},
    "2026-03-31": {"name": "Mahavir Jayanti", "description": "Jain Observance - Exchanges Closed"},
    "2026-04-03": {"name": "Good Friday", "description": "Christian Observance - Exchanges Closed"},
    "2026-04-14": {"name": "Dr. Baba Saheb Ambedkar Jayanti", "description": "National Observance - Exchanges Closed"},
    "2026-05-01": {"name": "Maharashtra Day / May Day", "description": "State & Labor Holiday - Exchanges Closed"},
    "2026-05-28": {"name": "Bakri Id", "description": "Islamic Festival - Exchanges Closed"},
    "2026-06-26": {"name": "Muharram", "description": "Islamic Observance - Exchanges Closed"},
    "2026-08-15": {"name": "Independence Day", "description": "National Holiday - Exchanges Closed"},
    "2026-09-14": {"name": "Ganesh Chaturthi", "description": "Hindu Festival - Exchanges Closed"},
    "2026-10-02": {"name": "Mahatma Gandhi Jayanti", "description": "National Holiday - Exchanges Closed"},
    "2026-10-20": {"name": "Dussehra / Vijayadashami", "description": "Hindu Festival - Exchanges Closed"},
    "2026-11-08": {"name": "Diwali Laxmi Pujan (Muhurat Only)", "description": "Regular session closed. 1-hour Muhurat Trading only."},
    "2026-11-10": {"name": "Diwali-Balipratipada", "description": "Diwali New Year - Exchanges Closed"},
    "2026-11-24": {"name": "Prakash Gurpurb Sri Guru Nanak Dev", "description": "Sikh Observance - Exchanges Closed"},
    "2026-12-25": {"name": "Christmas", "description": "Christian Holiday - Exchanges Closed"},

    # --- 2027 Projected NSE/BSE Trading Holidays ---
    "2027-01-26": {"name": "Republic Day", "description": "National Holiday - Exchanges Closed"},
    "2027-03-08": {"name": "Mahashivratri", "description": "Hindu Festival - Exchanges Closed"},
    "2027-03-22": {"name": "Holi", "description": "Festival of Colors - Exchanges Closed"},
    "2027-03-26": {"name": "Good Friday", "description": "Christian Observance - Exchanges Closed"},
    "2027-04-14": {"name": "Dr. Ambedkar Jayanti", "description": "National Observance - Exchanges Closed"},
    "2027-05-01": {"name": "Maharashtra Day", "description": "Exchanges Closed"},
    "2027-08-15": {"name": "Independence Day", "description": "National Holiday - Exchanges Closed"},
    "2027-10-02": {"name": "Mahatma Gandhi Jayanti", "description": "National Holiday - Exchanges Closed"},
    "2027-10-10": {"name": "Dussehra", "description": "Hindu Festival - Exchanges Closed"},
    "2027-10-29": {"name": "Diwali Balipratipada", "description": "Diwali New Year - Exchanges Closed"},
    "2027-11-19": {"name": "Guru Nanak Jayanti", "description": "Sikh Observance - Exchanges Closed"},
    "2027-12-25": {"name": "Christmas", "description": "Christian Holiday - Exchanges Closed"}
}

def ensure_data_dir():
    if not DATA_DIR.exists():
        DATA_DIR.mkdir(parents=True, exist_ok=True)

def load_all_holidays() -> Dict[str, Dict[str, str]]:
    """Loads combined master + custom holidays from persistent JSON storage."""
    ensure_data_dir()
    holidays = dict(MASTER_INDIAN_HOLIDAYS)
    
    if HOLIDAYS_FILE.exists():
        try:
            custom_data = json.loads(HOLIDAYS_FILE.read_text(encoding="utf-8"))
            if isinstance(custom_data, dict):
                holidays.update(custom_data)
        except Exception as e:
            print(f"[HolidayManager] Error loading custom holidays: {e}")
    else:
        # Initialize default file
        try:
            HOLIDAYS_FILE.write_text(json.dumps(holidays, indent=2), encoding="utf-8")
        except Exception:
            pass
            
    return holidays

def save_custom_holidays(holidays_dict: Dict[str, Dict[str, str]]):
    """Saves updated holidays dictionary to persistent storage."""
    ensure_data_dir()
    try:
        HOLIDAYS_FILE.write_text(json.dumps(holidays_dict, indent=2), encoding="utf-8")
    except Exception as e:
        print(f"[HolidayManager] Failed to save holidays: {e}")

def is_force_holiday_enabled() -> bool:
    """Checks if manual Force Holiday Mode is turned ON in bot configuration."""
    if BOT_CONFIG_FILE.exists():
        try:
            cfg = json.loads(BOT_CONFIG_FILE.read_text(encoding="utf-8"))
            return bool(cfg.get("force_holiday_mode", False))
        except Exception:
            pass
    return False

def toggle_force_holiday_mode(force_state: Optional[bool] = None) -> bool:
    """Toggles manual force holiday mode in bot_config.json."""
    cfg = {}
    if BOT_CONFIG_FILE.exists():
        try:
            cfg = json.loads(BOT_CONFIG_FILE.read_text(encoding="utf-8"))
        except Exception:
            pass
            
    curr = bool(cfg.get("force_holiday_mode", False))
    new_state = force_state if force_state is not None else not curr
    cfg["force_holiday_mode"] = new_state
    cfg["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    try:
        BOT_CONFIG_FILE.write_text(json.dumps(cfg, indent=2), encoding="utf-8")
    except Exception as e:
        print(f"[HolidayManager] Error updating force_holiday_mode: {e}")
        
    return new_state

def is_trading_holiday(dt: Optional[Any] = None) -> Tuple[bool, Optional[str], Optional[Dict[str, Any]]]:
    """
    Evaluates whether the given date is an Indian Stock Market (NSE & BSE) Trading Holiday.
    
    Returns:
        (is_holiday: bool, holiday_name: str | None, holiday_info: dict | None)
    """
    # 1. Check if user has explicitly declared manual Force Holiday Mode
    if is_force_holiday_enabled():
        return True, "Manual Force Holiday Mode (User Override Active)", {
            "name": "Manual Force Holiday Mode",
            "description": "User has manually paused trading and marked today as an Exchange Holiday.",
            "is_manual_override": True
        }

    # 2. Resolve target date in IST
    if dt is None:
        target_date = datetime.now(IST).date()
    elif isinstance(dt, datetime):
        if dt.tzinfo is None:
            target_date = dt.date()
        else:
            target_date = dt.astimezone(IST).date()
    elif isinstance(dt, date):
        target_date = dt
    else:
        try:
            target_date = datetime.strptime(str(dt)[:10], "%Y-%m-%d").date()
        except Exception:
            target_date = datetime.now(IST).date()

    date_str = target_date.strftime("%Y-%m-%d")
    all_holidays = load_all_holidays()

    if date_str in all_holidays:
        info = all_holidays[date_str]
        hol_name = info.get("name", "Indian Stock Market Holiday")
        return True, hol_name, {
            "date": date_str,
            "name": hol_name,
            "description": info.get("description", "Exchanges (NSE & BSE) Closed."),
            "is_manual_override": False
        }

    return False, None, None

def get_upcoming_holidays(limit: int = 10, from_date: Optional[date] = None) -> List[Dict[str, Any]]:
    """Returns chronologically sorted upcoming Indian market holidays."""
    if from_date is None:
        from_date = datetime.now(IST).date()
        
    all_holidays = load_all_holidays()
    upcoming = []
    
    for date_str in sorted(all_holidays.keys()):
        try:
            h_date = datetime.strptime(date_str, "%Y-%m-%d").date()
            if h_date >= from_date:
                h_info = all_holidays[date_str]
                day_name = h_date.strftime("%A")
                formatted_date = h_date.strftime("%d %b %Y")
                days_away = (h_date - from_date).days
                
                upcoming.append({
                    "date": date_str,
                    "formatted_date": formatted_date,
                    "day_name": day_name,
                    "name": h_info.get("name", "Market Holiday"),
                    "description": h_info.get("description", ""),
                    "days_away": days_away,
                    "is_today": days_away == 0
                })
                if len(upcoming) >= limit:
                    break
        except Exception:
            continue
            
    return upcoming

def add_custom_holiday(date_str: str, name: str, description: str = "") -> Dict[str, Any]:
    """Adds a user-defined custom exchange holiday (e.g., sudden exchange closure, election day)."""
    try:
        # Validate date format YYYY-MM-DD
        dt = datetime.strptime(date_str.strip(), "%Y-%m-%d").date()
        clean_date_str = dt.strftime("%Y-%m-%d")
    except ValueError:
        raise ValueError(f"Invalid date format '{date_str}'. Expected YYYY-MM-DD (e.g. 2026-11-24).")

    all_holidays = load_all_holidays()
    all_holidays[clean_date_str] = {
        "name": name.strip() or "Custom Exchange Holiday",
        "description": description.strip() or "Declared custom trading holiday",
        "added_at": datetime.now(IST).isoformat(),
        "is_custom": True
    }
    save_custom_holidays(all_holidays)
    
    return {
        "success": True,
        "date": clean_date_str,
        "name": all_holidays[clean_date_str]["name"],
        "message": f"Successfully declared {clean_date_str} as Trading Holiday ({all_holidays[clean_date_str]['name']})."
    }

def remove_custom_holiday(date_str: str) -> Dict[str, Any]:
    """Removes a custom holiday date from the active calendar."""
    clean_date_str = str(date_str).strip()[:10]
    all_holidays = load_all_holidays()
    
    if clean_date_str in all_holidays:
        del all_holidays[clean_date_str]
        save_custom_holidays(all_holidays)
        return {
            "success": True,
            "date": clean_date_str,
            "message": f"Holiday {clean_date_str} removed from calendar."
        }
    return {
        "success": False,
        "date": clean_date_str,
        "message": f"Date {clean_date_str} not found in holiday calendar."
    }

def get_market_calendar_summary() -> Dict[str, Any]:
    """Comprehensive real-time market calendar and session status in IST."""
    now_ist = datetime.now(IST)
    weekday = now_ist.weekday()
    day_name = now_ist.strftime("%A")
    date_str = now_ist.strftime("%Y-%m-%d")
    time_str = now_ist.strftime("%H:%M:%S")
    
    is_weekend = weekday in (5, 6)
    is_holiday, hol_name, hol_info = is_trading_holiday(now_ist)
    force_holiday = is_force_holiday_enabled()
    
    mkt_open = now_ist.replace(hour=9, minute=0, second=0, microsecond=0)
    mkt_close = now_ist.replace(hour=15, minute=30, second=0, microsecond=0)
    in_trading_hours = (mkt_open <= now_ist <= mkt_close) and not is_weekend and not is_holiday
    
    if is_holiday:
        status = "CLOSED_HOLIDAY"
        status_label = f"🛑 TRADING HOLIDAY ({hol_name})"
        desc = f"Exchanges (NSE & BSE) are closed today for {hol_name}. Data collection, scanner loops, and trading bots are paused."
    elif is_weekend:
        status = "CLOSED_WEEKEND"
        status_label = f"⏸ WEEKEND CLOSED ({day_name})"
        desc = f"Weekend ({day_name}). Regular trading session resumes on next working Monday at 09:00 AM IST."
    elif now_ist < mkt_open:
        status = "PRE_MARKET"
        status_label = "⏳ PRE-MARKET SESSION"
        desc = f"Pre-market window. Official trading session opens at 09:00 AM IST (Current: {time_str} IST)."
    elif now_ist > mkt_close:
        status = "POST_MARKET"
        status_label = "⏸ MARKET CLOSED"
        desc = f"Session closed at 15:30 IST (Current: {time_str} IST). Trading and tick generation paused."
    else:
        status = "OPEN"
        status_label = "🟢 MARKET OPEN (LIVE)"
        desc = f"Standard Trading Session Active (09:00 AM - 03:30 PM IST). Current: {time_str} IST."

    return {
        "date": date_str,
        "formatted_date": now_ist.strftime("%d %B %Y"),
        "time_ist": time_str,
        "day_name": day_name,
        "status": status,
        "status_label": status_label,
        "description": desc,
        "is_holiday": is_holiday,
        "holiday_name": hol_name,
        "holiday_details": hol_info,
        "is_weekend": is_weekend,
        "in_trading_hours": in_trading_hours,
        "force_holiday_mode": force_holiday,
        "upcoming_holidays": get_upcoming_holidays(limit=6)
    }
