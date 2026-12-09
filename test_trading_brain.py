import importlib.util
import json
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch


class TradingBrainLearningTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp_dir = tempfile.TemporaryDirectory()
        source = Path(__file__).with_name("trading_brain.py")
        isolated_source = Path(cls.temp_dir.name) / "trading_brain.py"
        isolated_source.write_text(source.read_text(encoding="utf-8"), encoding="utf-8")
        spec = importlib.util.spec_from_file_location("isolated_trading_brain", isolated_source)
        cls.brain_module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(cls.brain_module)

    @classmethod
    def tearDownClass(cls):
        cls.temp_dir.cleanup()

    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.journal_path = Path(self.temp_dir.name) / "journal.json"
        self.memory_path = Path(self.temp_dir.name) / "memory.json"
        self.brain_module.JOURNAL_PATH = self.journal_path
        self.brain_module.BRAIN_MEMORY_PATH = self.memory_path

    def tearDown(self):
        self.temp_dir.cleanup()

    def write_journal(self, trades):
        self.journal_path.write_text(json.dumps(trades), encoding="utf-8")

    @staticmethod
    def trade(trade_id, status, pnl, net_pnl, symbol, entry_time, exit_time="2026-12-01 10:30"):
        return {
            "id": trade_id,
            "status": status,
            "pnl": pnl,
            "net_pnl": net_pnl,
            "symbol": symbol,
            "entry_time": entry_time,
            "exit_time": exit_time,
        }

    def test_relearn_uses_net_pnl_and_ignores_open_positions(self):
        self.write_journal([
            self.trade("A", "WIN", 100, -10, "NIFTY CE", "2026-12-01 11:10"),
            self.trade("B", "LOSS", -40, -25, "NIFTY CE", "2026-12-01 12:00"),
            self.trade("C", "WIN", 50, 80, "SENSEX CE", "2026-12-01 10:15"),
            self.trade("E", "WIN", 30, 0, "SENSEX CE", "2026-12-01 10:45"),
            self.trade("D", "OPEN", 500, 450, "NIFTY CE", "2026-12-01 11:20", ""),
        ])
        brain = self.brain_module.TradingBrain()
        metrics = brain.state["metrics"]

        self.assertEqual(metrics["total_trades_analyzed"], 4)
        self.assertEqual(metrics["win_count"], 1)
        self.assertEqual(metrics["loss_count"], 2)
        self.assertEqual(metrics["breakeven_count"], 1)
        self.assertEqual(metrics["total_realized_pnl"], 45)
        self.assertEqual(metrics["profit_factor"], 2.29)
        self.assertEqual(brain.state["underlying_stats"]["NIFTY"]["pnl"], -35)

    def test_learning_rebuild_is_idempotent_and_updates_full_journal(self):
        closed = self.trade("A", "WIN", 100, 90, "NIFTY CE", "2026-12-01 10:15")
        self.write_journal([closed])
        brain = self.brain_module.TradingBrain()
        added_trade = self.trade("B", "LOSS", -20, -25, "NIFTY CE", "2026-12-01 12:15")
        self.write_journal([added_trade, closed])

        fake_market = SimpleNamespace(cached_state=None)
        with patch.dict("sys.modules", {"cross_market_intelligence": SimpleNamespace(cross_market_engine=fake_market)}):
            brain.learn_from_trade(added_trade)
            first_metrics = dict(brain.state["metrics"])
            brain.learn_from_trade(added_trade)

        self.assertEqual(brain.state["metrics"], first_metrics)
        self.assertEqual(first_metrics["total_trades_analyzed"], 2)
        self.assertEqual(first_metrics["total_realized_pnl"], 65)
        self.assertEqual(
            sum(lesson["trade_id"] == "B" for lesson in brain.state["recent_reflections"]),
            1,
        )

    def test_startup_refreshes_stale_memory_from_journal(self):
        self.write_journal([
            self.trade("A", "LOSS", -10, -15, "NIFTY CE", "2026-12-01 12:15")
        ])
        self.memory_path.write_text(
            json.dumps({"metrics": {"total_trades_analyzed": 999}, "rules": []}),
            encoding="utf-8",
        )

        brain = self.brain_module.TradingBrain()

        self.assertEqual(brain.state["metrics"]["total_trades_analyzed"], 1)
        self.assertEqual(brain.state["metrics"]["total_realized_pnl"], -15)

    def test_negative_midday_pnl_does_not_create_golden_window_rule(self):
        rules = self.brain_module.brain_engine._derive_rules(
            {},
            {
                "11": {"total": 10, "win": 9, "loss": 1, "win_rate": 90, "pnl": -200},
                "12": {"total": 10, "win": 9, "loss": 1, "win_rate": 90, "pnl": 100},
            },
            90,
            overall_pnl=-100,
            overall_profit_factor=0.8,
            total_trades=20,
        )

        rule_ids = {rule["id"] for rule in rules}
        self.assertNotIn("RULE-TIME-GOLDEN", rule_ids)
        self.assertIn("RULE-OVERALL-NEGATIVE-EXPECTANCY", rule_ids)

    def test_prompt_does_not_flag_low_win_rate_when_net_results_are_not_materially_negative(self):
        brain = self.brain_module.brain_engine
        brain.state = {
            "metrics": {},
            "rules": [],
            "hourly_stats": {
                "09": {
                    "total": 53,
                    "win_rate": 28.3,
                    "pnl": 640.05,
                    "profit_factor": 1.02,
                }
            },
            "recent_reflections": [],
            "cross_market_synapses": {},
        }

        context = brain.get_prompt_memory_context(current_hour=9)

        self.assertIn("No material net edge established", context)
        self.assertNotIn("High failure rate window", context)

    def test_loss_lesson_does_not_invent_a_market_cause(self):
        lesson = self.brain_module.brain_engine._generate_trade_lesson({
            "id": "LOSS-1",
            "symbol": "NIFTY CE",
            "status": "LOSS",
            "pnl": -200,
            "net_pnl": -225,
            "entry_time": "2026-12-01 10:15",
        })

        self.assertEqual(lesson["status"], "LOSS")
        self.assertIn("journal does not identify a verified market cause", lesson["reflection"])


if __name__ == "__main__":
    unittest.main()
