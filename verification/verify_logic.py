"""Verify every Chapter 0 logic phase passes with reference solution, fails with starter, and has valid reasoning puzzle."""

from __future__ import annotations

import json
import sys
from pathlib import Path

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "public" / "runner"))

from py_evaluator import evaluate_submission  # noqa: E402

SOLUTIONS_DIR = ROOT / "verification" / "solutions" / "logic"


def main() -> int:
    raw = sys.stdin.read()
    if not raw.strip():
        print("ERROR: nenhuma fase de lógica recebida via stdin", file=sys.stderr)
        return 1

    phases = json.loads(raw)
    if not isinstance(phases, list) or len(phases) != 6:
        print(f"ERROR: esperado 6 fases de lógica, recebido {len(phases) if isinstance(phases, list) else type(phases)}", file=sys.stderr)
        return 1

    errors: list[str] = []
    for phase in phases:
        pid = phase["id"]
        reasoning = phase.get("reasoning", {})
        options = reasoning.get("options", [])
        option_ids = [opt.get("id") for opt in options]

        if len(options) < 3:
            errors.append(f"{pid} [reasoning]: esperado >= 3 opções, encontrado {len(options)}")
        if len(set(option_ids)) != len(option_ids):
            errors.append(f"{pid} [reasoning]: IDs de opções duplicados: {option_ids}")
        if reasoning.get("correctOptionId") not in option_ids:
            errors.append(f"{pid} [reasoning]: correctOptionId inválido: {reasoning.get('correctOptionId')}")
        for opt in options:
            if not str(opt.get("feedback", "")).strip():
                errors.append(f"{pid} [reasoning opt {opt.get('id')}]: feedback vazio")

        challenge = phase["codeChallenge"]
        tests = list(challenge.get("tests", []))
        if len(tests) < 3:
            errors.append(f"{pid} [code]: esperado >= 3 testes, encontrado {len(tests)}")

        sol_path = SOLUTIONS_DIR / f"{pid}.py"
        if not sol_path.exists():
            errors.append(f"{pid}: solução de referência ausente em {sol_path}")
            continue

        sol_code = sol_path.read_text(encoding="utf-8")
        res = evaluate_submission(
            {
                "requestId": f"verify-logic-ref-{pid}",
                "mode": "local",
                "code": sol_code,
                "tests": tests,
                "reviewRules": [],
            }
        )
        if res["status"] != "ok":
            errors.append(f"{pid} [ref]: status={res['status']} tb={res.get('traceback', '')}")
        for t in res["tests"]:
            if not t["passed"]:
                errors.append(f"{pid} [ref test {t['id']}]: {t.get('message', 'falhou')}")

        starter_res = evaluate_submission(
            {
                "requestId": f"verify-logic-starter-{pid}",
                "mode": "local",
                "code": challenge["starterCode"],
                "tests": tests,
                "reviewRules": [],
            }
        )
        starter_failed = [t for t in starter_res["tests"] if not t["passed"]]
        if starter_res["status"] == "ok" and len(starter_failed) == 0:
            errors.append(f"{pid} [starter]: código inicial passou inesperadamente em todos os testes!")

    if errors:
        print("VERIFICAÇÃO DE LÓGICA FALHOU:")
        for err in errors:
            print(f"  - {err}")
        return 1

    print(f"{len(phases)}/{len(phases)} logic phases verified (reference passed; starters failed; reasoning valid)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
