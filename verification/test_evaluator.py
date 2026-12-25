import json
import sys
import unittest
from pathlib import Path

sys.dont_write_bytecode = True
RUNNER_DIR = Path(__file__).resolve().parent.parent / "public" / "runner"
sys.path.insert(0, str(RUNNER_DIR))

from py_evaluator import evaluate_submission, run_json  # noqa: E402


class TestPyEvaluator(unittest.TestCase):
    def test_runs_public_test_and_captures_stdout(self):
        res = evaluate_submission(
            {
                "requestId": "req-1",
                "mode": "local",
                "code": (
                    "def somar(a: int, b: int) -> int:\n"
                    '    print("oi")\n'
                    "    return a + b\n"
                ),
                "tests": [
                    {
                        "id": "t1",
                        "label": "soma simples",
                        "scenario": "soma dois inteiros",
                        "hidden": False,
                        "code": "assert_eq(somar(2, 3), 5)",
                    }
                ],
                "reviewRules": [],
            }
        )
        self.assertEqual(res["status"], "ok")
        self.assertIn("oi", res["stdout"])
        self.assertEqual(len(res["tests"]), 1)
        self.assertTrue(res["tests"][0]["passed"])
        self.assertEqual(res["findings"], [])

    def test_handles_syntax_error_cleanly(self):
        res = evaluate_submission(
            {
                "requestId": "req-2",
                "mode": "pr",
                "code": "def quebrado(:\n    pass\n",
                "tests": [],
                "reviewRules": [],
            }
        )
        self.assertEqual(res["status"], "syntax_error")
        self.assertIn("<solucao.py>", res["traceback"])
        self.assertTrue(any(f["severity"] == "blocking" for f in res["findings"]))

    def test_trims_traceback_to_user_lines_on_zero_division(self):
        res = evaluate_submission(
            {
                "requestId": "req-3",
                "mode": "local",
                "code": "def div(a, b):\n    return a / b\n",
                "tests": [
                    {
                        "id": "t1",
                        "label": "divisao por zero",
                        "scenario": "b == 0",
                        "hidden": False,
                        "code": "assert_eq(div(1, 0), 0)",
                    }
                ],
                "reviewRules": [],
            }
        )
        self.assertEqual(res["status"], "ok")
        self.assertFalse(res["tests"][0]["passed"])
        self.assertIn("ZeroDivisionError", res["tests"][0]["message"])
        self.assertNotIn("py_evaluator.py", res.get("traceback", ""))
        self.assertNotIn("py_evaluator.py", res["tests"][0]["message"])

    def test_input_builtin_raises_friendly_ptbr_error(self):
        res = evaluate_submission(
            {
                "requestId": "req-4",
                "mode": "local",
                "code": "def ler():\n    return input('nome: ')\n",
                "tests": [
                    {
                        "id": "t1",
                        "label": "sem input",
                        "scenario": "tenta usar input()",
                        "hidden": False,
                        "code": "assert_eq(ler(), 'ana')",
                    }
                ],
                "reviewRules": [],
            }
        )
        self.assertFalse(res["tests"][0]["passed"])
        self.assertIn("input() não está disponível", res["tests"][0]["message"])

    def test_isolates_namespace_between_runs(self):
        evaluate_submission(
            {
                "requestId": "req-5a",
                "mode": "local",
                "code": "VAZAMENTO = 42\n",
                "tests": [],
                "reviewRules": [],
            }
        )
        res = evaluate_submission(
            {
                "requestId": "req-5b",
                "mode": "local",
                "code": "def ver():\n    return VAZAMENTO\n",
                "tests": [
                    {
                        "id": "t1",
                        "label": "sem global antigo",
                        "scenario": "namespace limpo",
                        "hidden": False,
                        "code": "assert_eq(ver(), 42)",
                    }
                ],
                "reviewRules": [],
            }
        )
        self.assertFalse(res["tests"][0]["passed"])
        self.assertIn("NameError", res["tests"][0]["message"])

    def test_detects_input_mutation_via_deep_copy(self):
        res = evaluate_submission(
            {
                "requestId": "req-6",
                "mode": "pr",
                "code": (
                    "def dobrar(xs):\n"
                    "    xs.append(99)\n"
                    "    return xs\n"
                ),
                "tests": [
                    {
                        "id": "t1",
                        "label": "nao muta entrada",
                        "scenario": "lista original preservada",
                        "hidden": True,
                        "checkMutation": True,
                        "code": (
                            "orig = [1, 2]\n"
                            "snap = deep_copy(orig)\n"
                            "_ = dobrar(orig)\n"
                            "assert_no_mutation(orig, snap)\n"
                        ),
                    }
                ],
                "reviewRules": [],
            }
        )
        self.assertFalse(res["tests"][0]["passed"])
        self.assertIn("mut", res["tests"][0]["message"].lower())

    def test_ast_blocking_and_suggestion_rules(self):
        bad_code = (
            "def f(a, acc=[]):\n"
            "    list = [1, 2]\n"
            "    try:\n"
            "        if a > 0:\n"
            "            for x in list:\n"
            "                if x > 0:\n"
            "                    if a > 1:\n"
            "                        return x\n"
            "    except:\n"
            "        pass\n"
            "    return acc\n"
        )
        rules = [
            {"id": "sym", "severity": "blocking", "kind": "require_symbol", "target": "outra", "message": "Falta outra"},
            {"id": "yld", "severity": "blocking", "kind": "require_ast_node", "target": "Yield", "message": "Use yield"},
            {"id": "nest", "severity": "blocking", "kind": "max_nesting", "value": 2, "message": "Aninhamento alto"},
            {"id": "minf", "severity": "blocking", "kind": "min_functions", "value": 2, "message": "Divida funções"},
            {"id": "maxl", "severity": "blocking", "kind": "max_function_lines", "value": 5, "message": "Função longa"},
            {"id": "th", "severity": "suggestion", "kind": "require_type_hints", "message": "Adicione type hints"},
            {"id": "ds", "severity": "suggestion", "kind": "require_docstring", "message": "Adicione docstring"},
            {"id": "be", "severity": "suggestion", "kind": "no_bare_except", "message": "Evite except nu"},
            {"id": "bs", "severity": "suggestion", "kind": "no_builtin_shadow", "message": "Não sombreie builtin"},
            {"id": "md", "severity": "suggestion", "kind": "no_mutable_default", "message": "Default mutável"},
        ]
        res = evaluate_submission(
            {"requestId": "req-7a", "mode": "pr", "code": bad_code, "tests": [], "reviewRules": rules}
        )
        ids = {f["id"] for f in res["findings"]}
        self.assertEqual(ids, {"sym", "yld", "nest", "minf", "maxl", "th", "ds", "be", "bs", "md"})

        good_code = (
            "from typing import Iterator\n\n"
            "def _helper(x: int) -> int:\n"
            '    """Multiplica por dois."""\n'
            "    return x * 2\n\n"
            "def outra(a: int) -> Iterator[int]:\n"
            '    """Gera valores transformados."""\n'
            "    if a > 0:\n"
            "        yield _helper(a)\n"
        )
        good_rules = [
            {"id": "sym", "severity": "blocking", "kind": "require_symbol", "target": "outra", "message": "Falta outra"},
            {"id": "yld", "severity": "blocking", "kind": "require_ast_node", "target": "Yield", "message": "Use yield"},
            {"id": "nest", "severity": "blocking", "kind": "max_nesting", "value": 2, "message": "Aninhamento alto"},
            {"id": "minf", "severity": "blocking", "kind": "min_functions", "value": 2, "message": "Divida funções"},
            {"id": "maxl", "severity": "blocking", "kind": "max_function_lines", "value": 8, "message": "Função longa"},
            {"id": "th", "severity": "suggestion", "kind": "require_type_hints", "message": "Adicione type hints"},
            {"id": "ds", "severity": "suggestion", "kind": "require_docstring", "message": "Adicione docstring"},
            {"id": "be", "severity": "suggestion", "kind": "no_bare_except", "message": "Evite except nu"},
            {"id": "bs", "severity": "suggestion", "kind": "no_builtin_shadow", "message": "Não sombreie builtin"},
            {"id": "md", "severity": "suggestion", "kind": "no_mutable_default", "message": "Default mutável"},
        ]
        res_good = evaluate_submission(
            {"requestId": "req-7b", "mode": "pr", "code": good_code, "tests": [], "reviewRules": good_rules}
        )
        self.assertEqual(res_good["findings"], [])

    def test_type_mismatch_reports_bool_int_list_tuple_and_strict_float(self):
        res = evaluate_submission(
            {
                "requestId": "req-8",
                "mode": "local",
                "code": "def noop():\n    return None\n",
                "tests": [
                    {
                        "id": "t_bool",
                        "label": "bool vs int",
                        "scenario": "tipos distintos",
                        "hidden": False,
                        "code": "assert_eq(True, 1)",
                    },
                    {
                        "id": "t_seq",
                        "label": "list vs tuple",
                        "scenario": "tipos distintos",
                        "hidden": False,
                        "code": "assert_eq([1], (1,))",
                    },
                    {
                        "id": "t_float",
                        "label": "float vs int strict",
                        "scenario": "tipos distintos",
                        "hidden": False,
                        "code": "assert_eq(10.0, 10, strict_type=True)",
                    },
                ],
                "reviewRules": [],
            }
        )
        for t in res["tests"]:
            self.assertFalse(t["passed"], f"Expected {t['id']} to fail")
            self.assertIn("tipo", t["message"].lower())

    def test_max_duration_ms_flags_slow_test(self):
        res = evaluate_submission(
            {
                "requestId": "req-9",
                "mode": "pr",
                "code": "import time\ndef lento():\n    time.sleep(0.06)\n    return 1\n",
                "tests": [
                    {
                        "id": "t_perf",
                        "label": "orcamento tempo",
                        "scenario": "estoura tempo",
                        "hidden": True,
                        "maxDurationMs": 20,
                        "code": "assert_eq(lento(), 1)",
                    }
                ],
                "reviewRules": [],
            }
        )
        self.assertFalse(res["tests"][0]["passed"])
        self.assertIn("tempo", res["tests"][0]["message"].lower())

    def test_run_json_roundtrip(self):
        raw = run_json(
            json.dumps(
                {
                    "requestId": "req-json",
                    "mode": "local",
                    "code": "def ok(): return 7\n",
                    "tests": [{"id": "t1", "label": "ok", "scenario": "ok", "hidden": False, "code": "assert_eq(ok(), 7)"}],
                    "reviewRules": [],
                }
            )
        )
        parsed = json.loads(raw)
        self.assertEqual(parsed["requestId"], "req-json")
        self.assertTrue(parsed["tests"][0]["passed"])

    def test_isolates_mutable_module_globals_between_tests_in_same_run(self):
        res = evaluate_submission(
            {
                "requestId": "req-iso",
                "mode": "pr",
                "code": (
                    "STATE = []\n"
                    "def add(x):\n"
                    "    STATE.append(x)\n"
                    "    return list(STATE)\n"
                ),
                "tests": [
                    {"id": "t1", "label": "first", "scenario": "s1", "hidden": False, "code": "assert_eq(add(1), [1])"},
                    {"id": "t2", "label": "second", "scenario": "s2", "hidden": False, "code": "assert_eq(add(2), [2])"},
                ],
                "reviewRules": [],
            }
        )
        self.assertTrue(res["tests"][0]["passed"])
        self.assertTrue(res["tests"][1]["passed"], f"Expected clean module global per test, got: {res['tests'][1]}")

    def test_np301_qa1_catches_shallow_tuple_history_mutation(self):
        import subprocess
        root = Path(__file__).resolve().parent.parent
        dumped = subprocess.check_output(
            ["npx", "tsx", "verification/dump_tickets.ts"],
            cwd=str(root),
            text=True,
        )
        tickets = json.loads(dumped)
        np301 = next(t for t in tickets if t["id"] == "NP-301")
        qa1 = next(t for t in np301["hiddenTests"] if t["id"] == "qa-1")

        leaky_code = (
            "class SaldoInsuficienteError(Exception):\n    pass\n"
            "class CarteiraDigital:\n"
            "    def __init__(self, titular: str, saldo_inicial: float = 0.0) -> None:\n"
            "        self._saldo = saldo_inicial\n"
            "        self._hist = []\n"
            "    @property\n    def saldo(self) -> float:\n        return self._saldo\n"
            "    def depositar(self, valor: float) -> None:\n"
            "        self._saldo += valor\n"
            "        self._hist.append({'tipo': 'deposito', 'valor': valor})\n"
            "    def sacar(self, valor: float) -> None:\n        pass\n"
            "    def historico(self):\n        return tuple(self._hist)\n"
        )
        res = evaluate_submission(
            {"requestId": "req-np301", "mode": "pr", "code": leaky_code, "tests": [qa1], "reviewRules": []}
        )
        self.assertFalse(res["tests"][0]["passed"], "Expected NP-301 qa-1 to catch shallow tuple mutation!")


if __name__ == "__main__":
    unittest.main()
