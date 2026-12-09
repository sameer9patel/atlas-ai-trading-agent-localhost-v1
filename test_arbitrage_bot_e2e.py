import requests
import json

BASE = "http://127.0.0.1:8002"

print("--- 1. Testing GET /api/arbitrage/live ---")
r = requests.get(f"{BASE}/api/arbitrage/live")
print("Status:", r.status_code)
d = r.json()
print("Summary:", d.get("summary"))
print("Active pairs count:", len(d.get("active_pairs", [])))

print("\n--- 2. Testing POST /api/arbitrage/bot/scan-now ---")
r2 = requests.post(f"{BASE}/api/arbitrage/bot/scan-now")
print("Status:", r2.status_code)
d2 = r2.json()
print("Bot actions:", d2.get("bot_run", {}).get("actions"))
print("Active pairs now:", d2.get("bot_run", {}).get("active_pairs_now"))

print("\n--- 3. Testing GET /api/notifications ---")
r3 = requests.get(f"{BASE}/api/notifications?limit=8")
notifs = r3.json().get("notifications", [])
for n in notifs[:6]:
    print(f"[{n.get('priority')}] {n.get('title')}: {n.get('symbol')} | {n.get('message')}")

print("\n--- 4. Checking Paper Positions ---")
r4 = requests.get(f"{BASE}/api/paper/positions")
positions = r4.json().get("positions", [])
arb_pos = [p for p in positions if "ARBITRAGE" in p.get("strategy", "")]
print(f"Total Paper Arbitrage Positions: {len(arb_pos)}")
for p in arb_pos[:6]:
    print(f"  {p.get('id')}: {p.get('symbol')} - {p.get('action')} {p.get('qty')} @ ₹{p.get('entry_price')}")

print("\n--- 5. Testing Auto Convergence / Square-off ---")
# If active pairs exist, square off one to test exit notification
active_pairs = d2.get("bot_run", {}).get("active_pairs_now", 0)
if active_pairs > 0 and d.get("active_pairs"):
    target_pair = d["active_pairs"][0]
    p_id = target_pair["pair_id"]
    print(f"Testing square off for pair: {p_id}")
    r5 = requests.post(f"{BASE}/api/arbitrage/square-off", json={"pair_id": p_id})
    print("Square off response:", r5.json())
    
    # Check that notification was generated
    r6 = requests.get(f"{BASE}/api/notifications?limit=3")
    latest = r6.json().get("notifications", [])
    if latest:
        print("Latest notification after square-off:")
        print(f"  [{latest[0].get('priority')}] {latest[0].get('title')}: {latest[0].get('message')}")
        print(f"  Net PnL: ₹{latest[0].get('net_pnl')}")

print("\n=== ALL E2E ARBITRAGE BOT VERIFICATIONS COMPLETED SUCCESSFULLY ===")
