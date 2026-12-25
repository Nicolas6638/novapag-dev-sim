"""Verify every ticket's referenceSolution passes cleanly (incl. Clean Code) and broken starters fail."""

from __future__ import annotations

import json
import sys
from pathlib import Path

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "public" / "runner"))

from py_evaluator import evaluate_submission  # noqa: E402

SOLUTIONS_DIR = ROOT / "verification" / "solutions" / "python"
BROKEN_STARTER_TYPES = {"bugfix", "refactor", "performance", "incident"}


def main() -> int:
    raw = sys.stdin.read()
    if not raw.strip():
        print("ERROR: nenhum ticket recebido via stdin", file=sys.stderr)
        return 1

    tickets = json.loads(raw)
    if not isinstance(tickets, list) or len(tickets) == 0:
        print("ERROR: lista de tickets vazia", file=sys.stderr)
        return 1

    errors: list[str] = []
    for ticket in tickets:
        tid = ticket["id"]
        ttype = ticket["type"]
        tests = list(ticket.get("publicTests", [])) + list(ticket.get("hiddenTests", []))
        rules = list(ticket.get("reviewRules", []))

        sol_path = SOLUTIONS_DIR / f"{tid}.py"
        if not sol_path.exists():
            errors.append(f"{tid}: solução de referência ausente em {sol_path}")
            continue

        sol_code = sol_path.read_text(encoding="utf-8")
        res = evaluate_submission(
            {
                "requestId": f"verify-ref-{tid}",
                "mode": "pr",
                "code": sol_code,
                "tests": tests,
                "reviewRules": rules,
            }
        )

        if res["status"] != "ok":
            errors.append(f"{tid} [ref]: status={res['status']} tb={res.get('traceback', '')}")
        failed_tests = [t for t in res["tests"] if not t["passed"]]
        for ft in failed_tests:
            errors.append(f"{tid} [ref test {ft['id']}]: {ft.get('message', 'falhou')}")
        for f in res["findings"]:
            errors.append(f"{tid} [ref finding {f['severity']} {f['id']}]: {f['message']}")

        if ttype in BROKEN_STARTER_TYPES:
            starter_res = evaluate_submission(
                {
                    "requestId": f"verify-starter-{tid}",
                    "mode": "pr",
                    "code": ticket["starterCode"],
                    "tests": tests,
                    "reviewRules": rules,
                }
            )
            starter_blocking = [
                f for f in starter_res["findings"] if f["severity"] == "blocking"
            ]
            starter_failed_tests = [t for t in starter_res["tests"] if not t["passed"]]
            if (
                starter_res["status"] == "ok"
                and len(starter_failed_tests) == 0
                and len(starter_blocking) == 0
            ):
                errors.append(
                    f"{tid} [starter]: código inicial do tipo '{ttype}' passou inesperadamente em todos os testes e regras bloqueantes!"
                )
            elif ttype == "refactor" and (starter_res["status"] != "ok" or len(starter_failed_tests) > 0):
                errors.append(
                    f"{tid} [starter]: código inicial de 'refactor' deve passar nos testes funcionais e falhar apenas nas regras de AST bloqueantes."
                )

    if errors:
        print("VERIFICAÇÃO FALHOU:")
        for err in errors:
            print(f"  - {err}")
        return 1

    print(f"{len(tickets)}/{len(tickets)} tickets verified (reference passed + clean code; broken starters failed)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
