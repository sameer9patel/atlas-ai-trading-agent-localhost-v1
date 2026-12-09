# -*- coding: utf-8 -*-
"""
ATLAS AI 3.0 - Institutional Smart Trade Notification Service
Provides persistent storage, real-time dispatch, deduplication,
and lifecycle event tracking for trading alerts.
"""

import json
import sqlite3
import time
import uuid
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Dict, List, Optional, Any

IST = timezone(timedelta(hours=5, minutes=30))
BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)
DB_PATH = DATA_DIR / "notifications.db"
SETTINGS_PATH = DATA_DIR / "notification_settings.json"

DEFAULT_SETTINGS = {
    "notifications_enabled": True,
    "sound_enabled": True,
    "master_volume": 0.8,
    "desktop_notifications": True,
    "quiet_hours_enabled": False,
    "quiet_hours_start": "23:00",
    "quiet_hours_end": "08:00",
    "categories": {
        "trade": True,
        "ai": True,
        "system": True,
        "risk": True
    },
    "sounds": {
        "entry": True,
        "target": True,
        "stop_loss": True,
        "rejection": True,
        "risk": True
    }
}


class NotificationService:
    def __init__(self, db_path: Path = DB_PATH):
        self.db_path = db_path
        self._recent_events: Dict[str, float] = {}  # Deduplication cache {event_key: timestamp}
        self._dedup_window_sec = 60.0  # Ignore identical events within 60s
        self.ws_broadcast_callback = None
        self._init_db()

    def _get_connection(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path, timeout=15.0)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_db(self):
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS notifications (
                    id TEXT PRIMARY KEY,
                    timestamp TEXT NOT NULL,
                    created_at REAL NOT NULL,
                    category TEXT NOT NULL,       -- 'trade', 'ai', 'system', 'risk'
                    event_type TEXT NOT NULL,     -- 'entry', 'target_hit', 'sl_hit', 'exit', 'order_rejected', etc.
                    priority TEXT NOT NULL,       -- 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'
                    title TEXT NOT NULL,
                    instrument TEXT,
                    symbol TEXT,
                    action TEXT,                  -- 'BUY', 'SELL', 'EXIT', 'HOLD'
                    entry_price REAL,
                    exit_price REAL,
                    qty INTEGER,
                    gross_pnl REAL,
                    charges REAL,
                    net_pnl REAL,
                    stop_loss REAL,
                    target REAL,
                    confidence REAL,
                    reason TEXT,
                    order_id TEXT,
                    trade_id TEXT,
                    duration TEXT,
                    read_status INTEGER DEFAULT 0, -- 0 = unread, 1 = read
                    payload_json TEXT
                )
            """)
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_notif_created ON notifications(created_at DESC)")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_notif_category ON notifications(category)")
            cursor.execute("CREATE INDEX IF NOT EXISTS idx_notif_read ON notifications(read_status)")
            conn.commit()

    def set_ws_broadcast_callback(self, callback):
        """Register async or sync callback to broadcast to connected clients."""
        self.ws_broadcast_callback = callback

    def _is_duplicate(self, dedup_key: str) -> bool:
        if not dedup_key:
            return False
        now = time.time()
        # Clean old keys
        expired = [k for k, ts in self._recent_events.items() if now - ts > self._dedup_window_sec]
        for k in expired:
            del self._recent_events[k]

        if dedup_key in self._recent_events:
            return True
        self._recent_events[dedup_key] = now
        return False

    def create_notification(
        self,
        category: str,
        event_type: str,
        priority: str,
        title: str,
        instrument: str = "",
        symbol: str = "",
        action: str = "",
        entry_price: Optional[float] = None,
        exit_price: Optional[float] = None,
        qty: Optional[int] = None,
        gross_pnl: Optional[float] = None,
        charges: Optional[float] = None,
        net_pnl: Optional[float] = None,
        stop_loss: Optional[float] = None,
        target: Optional[float] = None,
        confidence: Optional[float] = None,
        reason: str = "",
        order_id: str = "",
        trade_id: str = "",
        duration: str = "",
        payload: Optional[Dict[str, Any]] = None,
        dedup_key: Optional[str] = None
    ) -> Optional[Dict[str, Any]]:
        """Core method to create, persist and broadcast a notification."""
        
        # Deduplication check
        if dedup_key and self._is_duplicate(dedup_key):
            return None

        notif_id = f"NOTIF-{int(time.time() * 1000)}-{uuid.uuid4().hex[:6]}"
        now_dt = datetime.now(IST)
        timestamp_str = now_dt.strftime("%Y-%m-%d %H:%M:%S")
        time_formatted = now_dt.strftime("%I:%M:%S %p")
        created_at = now_dt.timestamp()

        notif_dict = {
            "id": notif_id,
            "timestamp": timestamp_str,
            "time_formatted": time_formatted,
            "created_at": created_at,
            "category": category,
            "event_type": event_type,
            "priority": priority.upper(),
            "title": title,
            "instrument": instrument or symbol,
            "symbol": symbol,
            "action": action.upper() if action else "",
            "entry_price": float(entry_price) if entry_price is not None else None,
            "exit_price": float(exit_price) if exit_price is not None else None,
            "qty": int(qty) if qty is not None else None,
            "gross_pnl": float(gross_pnl) if gross_pnl is not None else None,
            "charges": float(charges) if charges is not None else None,
            "net_pnl": float(net_pnl) if net_pnl is not None else None,
            "stop_loss": float(stop_loss) if stop_loss is not None else None,
            "target": float(target) if target is not None else None,
            "confidence": float(confidence) if confidence is not None else None,
            "reason": reason,
            "order_id": order_id,
            "trade_id": trade_id,
            "duration": duration,
            "read_status": 0,
            "payload": payload or {}
        }

        # Persist to SQLite
        try:
            with self._get_connection() as conn:
                cursor = conn.cursor()
                cursor.execute("""
                    INSERT INTO notifications (
                        id, timestamp, created_at, category, event_type, priority,
                        title, instrument, symbol, action, entry_price, exit_price,
                        qty, gross_pnl, charges, net_pnl, stop_loss, target,
                        confidence, reason, order_id, trade_id, duration,
                        read_status, payload_json
                    ) VALUES (
                        ?, ?, ?, ?, ?, ?,
                        ?, ?, ?, ?, ?, ?,
                        ?, ?, ?, ?, ?, ?,
                        ?, ?, ?, ?, ?,
                        ?, ?
                    )
                """, (
                    notif_dict["id"],
                    notif_dict["timestamp"],
                    notif_dict["created_at"],
                    notif_dict["category"],
                    notif_dict["event_type"],
                    notif_dict["priority"],
                    notif_dict["title"],
                    notif_dict["instrument"],
                    notif_dict["symbol"],
                    notif_dict["action"],
                    notif_dict["entry_price"],
                    notif_dict["exit_price"],
                    notif_dict["qty"],
                    notif_dict["gross_pnl"],
                    notif_dict["charges"],
                    notif_dict["net_pnl"],
                    notif_dict["stop_loss"],
                    notif_dict["target"],
                    notif_dict["confidence"],
                    notif_dict["reason"],
                    notif_dict["order_id"],
                    notif_dict["trade_id"],
                    notif_dict["duration"],
                    0,
                    json.dumps(notif_dict["payload"])
                ))
                conn.commit()
        except Exception as e:
            print(f"[NotificationService] DB Insert Error: {e}")

        # Broadcast via WebSocket if callback is set
        if self.ws_broadcast_callback:
            try:
                self.ws_broadcast_callback(notif_dict)
            except Exception as e:
                print(f"[NotificationService] WS Broadcast Error: {e}")

        return notif_dict

    # -------------------------------------------------------------
    # Specialized High-Level Notification Dispatchers
    # -------------------------------------------------------------

    def notify_trade_entry(
        self,
        symbol: str,
        action: str,
        entry_price: float,
        qty: int,
        order_id: str,
        stop_loss: Optional[float] = None,
        target: Optional[float] = None,
        confidence: Optional[float] = None,
        strategy_name: str = "Central Council Confluence",
        reason: str = "Multi-Agent Consensus Triggered",
        instrument_type: str = "OPTIONS"
    ) -> Optional[Dict[str, Any]]:
        """Emits 'NEW TRADE EXECUTED' with green accent and full order specifications."""
        dedup = f"ENTRY-{order_id}-{symbol}"
        title = "NEW TRADE EXECUTED"
        
        # Determine contract / display name
        instrument = symbol
        if "CE" in symbol:
            instrument = f"{symbol.split()[0]} CE" if len(symbol.split()) > 1 else symbol
        elif "PE" in symbol:
            instrument = f"{symbol.split()[0]} PE" if len(symbol.split()) > 1 else symbol

        return self.create_notification(
            category="trade",
            event_type="entry",
            priority="HIGH",
            title=title,
            instrument=instrument,
            symbol=symbol,
            action=action.upper(),
            entry_price=entry_price,
            qty=qty,
            stop_loss=stop_loss,
            target=target,
            confidence=confidence,
            reason=f"{strategy_name} · {reason}" if strategy_name else reason,
            order_id=order_id,
            dedup_key=dedup,
            payload={
                "instrument_type": instrument_type,
                "strategy": strategy_name
            }
        )

    def notify_trade_exit(
        self,
        exit_type: str,  # 'target', 'stop_loss', 'trailing_sl', 'manual', 'time_based', 'emergency'
        symbol: str,
        action: str,
        entry_price: float,
        exit_price: float,
        qty: int,
        gross_pnl: float,
        charges: float,
        net_pnl: float,
        reason: str,
        trade_id: str = "",
        duration: str = ""
    ) -> Optional[Dict[str, Any]]:
        """Emits trade exit alert (TARGET ACHIEVED, STOP LOSS HIT, POSITION EXITED)."""
        dedup = f"EXIT-{trade_id}-{exit_type}-{symbol}"
        
        # Title and Priority mapping
        if exit_type == "target":
            title = "TARGET ACHIEVED"
            priority = "HIGH"
            event_type = "target_hit"
        elif exit_type == "stop_loss":
            title = "STOP LOSS HIT"
            priority = "CRITICAL"
            event_type = "sl_hit"
        elif exit_type == "trailing_sl":
            title = "TRAILING SL EXIT"
            priority = "HIGH"
            event_type = "trailing_sl_hit"
        elif exit_type == "emergency":
            title = "EMERGENCY SQUARE-OFF"
            priority = "CRITICAL"
            event_type = "emergency_exit"
        elif exit_type == "partial":
            title = "PARTIAL PROFIT BOOKED"
            priority = "MEDIUM"
            event_type = "partial_exit"
        else:
            title = "POSITION EXITED"
            priority = "HIGH" if net_pnl >= 0 else "MEDIUM"
            event_type = "exit"

        # Determine contract / display name
        instrument = symbol
        if "CE" in symbol:
            instrument = f"{symbol.split()[0]} CE" if len(symbol.split()) > 1 else symbol
        elif "PE" in symbol:
            instrument = f"{symbol.split()[0]} PE" if len(symbol.split()) > 1 else symbol

        return self.create_notification(
            category="trade",
            event_type=event_type,
            priority=priority,
            title=title,
            instrument=instrument,
            symbol=symbol,
            action="EXIT",
            entry_price=entry_price,
            exit_price=exit_price,
            qty=qty,
            gross_pnl=gross_pnl,
            charges=charges,
            net_pnl=net_pnl,
            reason=reason,
            trade_id=trade_id,
            duration=duration,
            dedup_key=dedup,
            payload={
                "exit_type": exit_type,
                "is_profit": net_pnl >= 0
            }
        )

    def notify_order_status(
        self,
        status: str,  # 'SUBMITTED', 'ACCEPTED', 'PENDING', 'FILLED', 'REJECTED', 'CANCELLED'
        symbol: str,
        action: str,
        qty: int,
        price: Optional[float] = None,
        reason: str = "",
        order_id: str = "",
        broker: str = "Dhan"
    ) -> Optional[Dict[str, Any]]:
        """Emits order lifecycle alerts (ORDER REJECTED, ORDER FILLED, etc.)."""
        status_upper = status.upper()
        dedup = f"ORDSTATUS-{order_id}-{status_upper}"
        
        if status_upper == "REJECTED":
            title = "ORDER REJECTED"
            priority = "CRITICAL"
            event_type = "order_rejected"
        elif status_upper == "CANCELLED":
            title = "ORDER CANCELLED"
            priority = "MEDIUM"
            event_type = "order_cancelled"
        elif status_upper == "FILLED":
            title = "ORDER FULLY FILLED"
            priority = "HIGH"
            event_type = "order_filled"
        else:
            title = f"ORDER {status_upper}"
            priority = "LOW"
            event_type = f"order_{status.lower()}"

        return self.create_notification(
            category="system",
            event_type=event_type,
            priority=priority,
            title=title,
            instrument=symbol,
            symbol=symbol,
            action=action.upper(),
            entry_price=price,
            qty=qty,
            reason=f"Broker: {broker} · {reason}" if reason else f"Broker: {broker}",
            order_id=order_id,
            dedup_key=dedup,
            payload={
                "broker": broker,
                "status": status_upper
            }
        )

    def notify_ai_intelligence(
        self,
        symbol: str,
        action: str,
        conviction: float,
        agreement: float,
        strategy: str = "Central AI Research Council",
        synthesis: str = ""
    ) -> Optional[Dict[str, Any]]:
        """Emits AI Research Desk high-conviction opportunity alert."""
        dedup = f"AI-INTEL-{symbol}-{action}-{int(time.time() / 300)}"  # max 1 per 5 mins per symbol
        title = "AI RESEARCH OPPORTUNITY"
        priority = "HIGH" if conviction >= 75 else "MEDIUM"

        return self.create_notification(
            category="ai",
            event_type="ai_signal",
            priority=priority,
            title=title,
            instrument=symbol,
            symbol=symbol,
            action=action.upper(),
            confidence=conviction,
            reason=f"Conviction: {conviction}% · Agreement: {agreement}% · {synthesis}",
            dedup_key=dedup,
            payload={
                "strategy": strategy,
                "agreement": agreement
            }
        )

    def notify_risk_alert(
        self,
        alert_type: str,  # 'DAILY_LOSS_LIMIT', 'MAX_DRAWDOWN', 'EXPOSURE_BREACH'
        message: str,
        current_value: Optional[float] = None,
        limit_value: Optional[float] = None
    ) -> Optional[Dict[str, Any]]:
        """Emits risk management guardrail breach alert."""
        dedup = f"RISK-{alert_type}-{int(time.time() / 180)}"
        title = f"RISK ALERT: {alert_type.replace('_', ' ')}"

        return self.create_notification(
            category="risk",
            event_type="risk_alert",
            priority="CRITICAL",
            title=title,
            reason=message,
            dedup_key=dedup,
            payload={
                "alert_type": alert_type,
                "current_value": current_value,
                "limit_value": limit_value
            }
        )

    def notify_broker_connection(
        self,
        status: str,  # 'LOST', 'RESTORED'
        broker: str = "Dhan API",
        details: str = ""
    ) -> Optional[Dict[str, Any]]:
        """Emits broker connection alerts."""
        dedup = f"BROKER-CONN-{status}-{int(time.time() / 60)}"
        is_lost = status.upper() == "LOST"
        title = "BROKER CONNECTION LOST" if is_lost else "BROKER CONNECTION RESTORED"
        priority = "CRITICAL" if is_lost else "HIGH"

        return self.create_notification(
            category="system",
            event_type="broker_connection",
            priority=priority,
            title=title,
            reason=details or f"Connection to {broker} has been {status.lower()}.",
            dedup_key=dedup,
            payload={"broker": broker, "status": status.upper()}
        )

    def notify_daily_summary(self, stats: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Emits end-of-day trading session performance recap."""
        today = datetime.now(IST).strftime("%Y-%m-%d")
        dedup = f"DAILY-SUMMARY-{today}"
        
        net_pnl = stats.get("net_pnl", 0.0)
        win_rate = stats.get("win_rate", 0.0)
        total_trades = stats.get("total_trades", 0)
        title = "DAILY TRADING SESSION SUMMARY"

        reason = (
            f"Trades: {total_trades} | Win Rate: {win_rate:.1f}% | "
            f"Gross P&L: ₹{stats.get('gross_pnl', 0.0):,.2f} | "
            f"Charges: ₹{stats.get('total_charges', 0.0):,.2f} | "
            f"Net P&L: ₹{net_pnl:,.2f}"
        )

        return self.create_notification(
            category="trade",
            event_type="daily_summary",
            priority="HIGH",
            title=title,
            gross_pnl=stats.get("gross_pnl"),
            charges=stats.get("total_charges"),
            net_pnl=net_pnl,
            reason=reason,
            dedup_key=dedup,
            payload=stats
        )

    # -------------------------------------------------------------
    # Query & Maintenance Methods
    # -------------------------------------------------------------

    def get_notifications(
        self,
        category: Optional[str] = None,
        unread_only: bool = False,
        limit: int = 50,
        offset: int = 0,
        search: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        query = "SELECT * FROM notifications WHERE 1=1"
        params: List[Any] = []

        if category and category != "all":
            query += " AND category = ?"
            params.append(category)

        if unread_only:
            query += " AND read_status = 0"

        if search:
            query += " AND (title LIKE ? OR symbol LIKE ? OR instrument LIKE ? OR reason LIKE ?)"
            term = f"%{search}%"
            params.extend([term, term, term, term])

        query += " ORDER BY created_at DESC LIMIT ? OFFSET ?"
        params.extend([limit, offset])

        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute(query, params)
            rows = cursor.fetchall()
            results = []
            for r in rows:
                d = dict(r)
                if d.get("payload_json"):
                    try:
                        d["payload"] = json.loads(d["payload_json"])
                    except Exception:
                        d["payload"] = {}
                else:
                    d["payload"] = {}
                d.pop("payload_json", None)
                results.append(d)
            return results

    def mark_as_read(self, notif_id: Optional[str] = None, mark_all: bool = False) -> int:
        with self._get_connection() as conn:
            cursor = conn.cursor()
            if mark_all:
                cursor.execute("UPDATE notifications SET read_status = 1 WHERE read_status = 0")
            elif notif_id:
                cursor.execute("UPDATE notifications SET read_status = 1 WHERE id = ?", (notif_id,))
            conn.commit()
            return cursor.rowcount

    def clear_notifications(self, notif_id: Optional[str] = None, clear_all: bool = False) -> int:
        with self._get_connection() as conn:
            cursor = conn.cursor()
            if clear_all:
                cursor.execute("DELETE FROM notifications")
            elif notif_id:
                cursor.execute("DELETE FROM notifications WHERE id = ?", (notif_id,))
            conn.commit()
            return cursor.rowcount

    def get_unread_count(self) -> Dict[str, int]:
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT COUNT(*) FROM notifications WHERE read_status = 0")
            total_unread = cursor.fetchone()[0]

            cursor.execute("SELECT category, COUNT(*) FROM notifications WHERE read_status = 0 GROUP BY category")
            cat_counts = {row[0]: row[1] for row in cursor.fetchall()}

            return {
                "total": total_unread,
                "trade": cat_counts.get("trade", 0),
                "ai": cat_counts.get("ai", 0),
                "system": cat_counts.get("system", 0),
                "risk": cat_counts.get("risk", 0)
            }

    def get_summary(self) -> Dict[str, Any]:
        counts = self.get_unread_count()
        with self._get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT COUNT(*) FROM notifications")
            total = cursor.fetchone()[0]
            return {
                "total_stored": total,
                "unread": counts,
                "server_time": datetime.now(IST).strftime("%Y-%m-%d %H:%M:%S")
            }

    def get_settings(self) -> Dict[str, Any]:
        if SETTINGS_PATH.exists():
            try:
                with open(SETTINGS_PATH, "r", encoding="utf-8") as f:
                    return {**DEFAULT_SETTINGS, **json.load(f)}
            except Exception:
                pass
        return DEFAULT_SETTINGS.copy()

    def save_settings(self, new_settings: Dict[str, Any]) -> Dict[str, Any]:
        current = self.get_settings()
        updated = {**current, **new_settings}
        try:
            with open(SETTINGS_PATH, "w", encoding="utf-8") as f:
                json.dump(updated, f, indent=2)
        except Exception as e:
            print(f"[NotificationService] Settings save error: {e}")
        return updated


# Global Singleton Instance
notification_service = NotificationService()
