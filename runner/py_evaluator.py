"""Isolated Python test runner and AST code review engine for NovaPag Dev Sim."""

from __future__ import annotations

import ast
import builtins
import contextlib
import copy
import io
import json
import time
import traceback
from typing import Any

USER_FILENAME = "<solucao.py>"
TEST_FILENAME = "<teste.py>"

SHADOW_SENSITIVE_BUILTINS = {
    "list",
    "dict",
    "set",
    "tuple",
    "str",
    "int",
    "float",
    "bool",
    "sum",
    "min",
    "max",
    "len",
    "map",
    "filter",
    "id",
    "type",
    "object",
    "input",
    "format",
    "range",
    "next",
}


class _ComparisonError(AssertionError):
    def __init__(self, message: str, expected: str | None = None, actual: str | None = None):
        super().__init__(message)
        self.expected = expected
        self.actual = actual


def _disabled_input(*_args: Any, **_kwargs: Any) -> str:
    raise RuntimeError(
        "input() não está disponível neste ambiente. Use os parâmetros da função."
    )


def _make_safe_builtins() -> dict[str, Any]:
    safe = dict(builtins.__dict__)
    safe["input"] = _disabled_input
    return safe


def _deep_copy(value: Any) -> Any:
    return copy.deepcopy(value)


def _short_repr(value: Any, limit: int = 160) -> str:
    try:
        text = repr(value)
    except Exception:
        text = f"<{type(value).__name__}>"
    if len(text) > limit:
        return text[: limit - 3] + "..."
    return text


def _has_type_mismatch(actual: Any, expected: Any, strict_type: bool) -> bool:
    if isinstance(actual, bool) != isinstance(expected, bool):
        return True
    if isinstance(actual, (list, tuple)) and isinstance(expected, (list, tuple)):
        if type(actual) is not type(expected):
            return True
    if strict_type and type(actual) is not type(expected):
        return True
    return False


def _values_equal(actual: Any, expected: Any, strict_type: bool) -> bool:
    if _has_type_mismatch(actual, expected, strict_type):
        return False
    if isinstance(actual, dict) and isinstance(expected, dict):
        if set(actual.keys()) != set(expected.keys()):
            return False
        return all(_values_equal(actual[k], expected[k], strict_type) for k in expected)
    if isinstance(actual, (list, tuple)) and isinstance(expected, (list, tuple)):
        if len(actual) != len(expected):
            return False
        return all(_values_equal(a, e, strict_type) for a, e in zip(actual, expected))
    return actual == expected


def _assert_eq(
    actual: Any,
    expected: Any,
    msg: str = "",
    *,
    strict_type: bool = False,
) -> None:
    if _has_type_mismatch(actual, expected, strict_type):
        detail = (
            f"Tipo incorreto: retornou {type(actual).__name__} ({_short_repr(actual)}), "
            f"esperado {type(expected).__name__} ({_short_repr(expected)})."
        )
        raise _ComparisonError(
            f"{msg} — {detail}" if msg else detail,
            expected=_short_repr(expected),
            actual=_short_repr(actual),
        )
    if not _values_equal(actual, expected, strict_type):
        detail = f"Esperado {_short_repr(expected)}, mas retornou {_short_repr(actual)}."
        raise _ComparisonError(
            f"{msg} — {detail}" if msg else detail,
            expected=_short_repr(expected),
            actual=_short_repr(actual),
        )


def _assert_no_mutation(current: Any, snapshot: Any, msg: str = "") -> None:
    if not _values_equal(current, snapshot, strict_type=True):
        detail = "A função mutou os dados de entrada do chamador em vez de preservar o original."
        raise _ComparisonError(
            f"{msg} — {detail}" if msg else detail,
            expected=_short_repr(snapshot),
            actual=_short_repr(current),
        )


def _assert_raises(exc_type: type[BaseException] | tuple[type[BaseException], ...], fn: Any, *args: Any, **kwargs: Any) -> BaseException:
    try:
        fn(*args, **kwargs)
    except exc_type as exc:
        return exc
    expected_name = (
        ", ".join(e.__name__ for e in exc_type)
        if isinstance(exc_type, tuple)
        else exc_type.__name__
    )
    raise _ComparisonError(
        f"Esperava exceção {expected_name}, mas nenhuma exceção compatível foi lançada.",
        expected=expected_name,
        actual="sem exceção",
    )


def _trim_traceback(exc: BaseException) -> str:
    tb = traceback.TracebackException.from_exception(exc)
    kept_frames = [f for f in tb.stack if f.filename == USER_FILENAME]
    lines: list[str] = []
    if kept_frames:
        lines.append("Traceback (código do desenvolvedor):")
        for frame in kept_frames:
            lines.append(f'  Arquivo "{frame.filename}", linha {frame.lineno}, em {frame.name}')
            if frame.line:
                lines.append(f"    {frame.line.strip()}")
    exc_type = type(exc).__name__
    lines.append(f"{exc_type}: {exc}")
    return "\n".join(lines)


def _nesting_depth(node: ast.AST, current: int = 0) -> int:
    block_nodes = (ast.If, ast.For, ast.AsyncFor, ast.While, ast.With, ast.AsyncWith, ast.Try)
    best = current
    for child in ast.iter_child_nodes(node):
        if isinstance(child, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            continue
        next_depth = current + 1 if isinstance(child, block_nodes) else current
        # Count elif chained under orelse as same depth rather than extra nesting
        if (
            isinstance(node, ast.If)
            and child in node.orelse
            and len(node.orelse) == 1
            and isinstance(child, ast.If)
        ):
            next_depth = current
        best = max(best, _nesting_depth(child, next_depth))
    return best


def _all_functions(tree: ast.Module) -> list[ast.FunctionDef | ast.AsyncFunctionDef]:
    return [
        node
        for node in ast.walk(tree)
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef))
    ]


def _top_level_functions_and_methods(tree: ast.Module) -> list[ast.FunctionDef | ast.AsyncFunctionDef]:
    items: list[ast.FunctionDef | ast.AsyncFunctionDef] = []
    for node in tree.body:
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            items.append(node)
        elif isinstance(node, ast.ClassDef):
            for child in node.body:
                if isinstance(child, (ast.FunctionDef, ast.AsyncFunctionDef)):
                    items.append(child)
    return items


def _find_builtin_shadow(tree: ast.Module) -> tuple[str, int] | None:
    for node in ast.walk(tree):
        if isinstance(node, ast.Assign):
            for target in node.targets:
                if isinstance(target, ast.Name) and target.id in SHADOW_SENSITIVE_BUILTINS:
                    return (target.id, node.lineno)
        elif isinstance(node, ast.AnnAssign):
            if isinstance(node.target, ast.Name) and node.target.id in SHADOW_SENSITIVE_BUILTINS:
                return (node.target.id, node.lineno)
    return None


def _find_mutable_default(tree: ast.Module) -> tuple[str, int] | None:
    for fn in _all_functions(tree):
        defaults = list(fn.args.defaults) + [d for d in fn.args.kw_defaults if d is not None]
        for default in defaults:
            if isinstance(default, (ast.List, ast.Dict, ast.Set)):
                return (fn.name, default.lineno)
    return None


def _function_has_complete_hints(fn: ast.FunctionDef | ast.AsyncFunctionDef) -> bool:
    if fn.name.startswith("__") and fn.name.endswith("__") and fn.name != "__init__":
        return True
    args = list(fn.args.posonlyargs) + list(fn.args.args) + list(fn.args.kwonlyargs)
    for idx, arg in enumerate(args):
        if idx == 0 and arg.arg in ("self", "cls"):
            continue
        if arg.annotation is None:
            return False
    if fn.name != "__init__" and fn.returns is None:
        return False
    return True


def _run_review_rules(
    tree: ast.Module,
    namespace: dict[str, Any],
    rules: list[dict[str, Any]],
    mode: str,
) -> list[dict[str, Any]]:
    findings: list[dict[str, Any]] = []
    node_types = {type(n).__name__ for n in ast.walk(tree)}
    top_funcs = _top_level_functions_and_methods(tree)
    all_funcs = _all_functions(tree)

    for rule in rules:
        kind = rule.get("kind")
        severity = rule.get("severity", "suggestion")
        # In local mode only check required symbols so learners can iterate freely.
        if mode == "local" and kind != "require_symbol":
            continue

        rule_id = rule.get("id", kind or "rule")
        message = rule.get("message", "Verifique esta regra de revisão.")
        target = rule.get("target")
        value = rule.get("value")

        if kind == "require_symbol":
            if target and target not in namespace:
                findings.append({"id": rule_id, "severity": severity, "message": message})

        elif kind == "require_ast_node":
            if target and target not in node_types:
                findings.append({"id": rule_id, "severity": severity, "message": message})

        elif kind == "max_nesting":
            limit = int(value) if value is not None else 3
            for fn in all_funcs:
                depth = _nesting_depth(fn)
                if depth > limit:
                    findings.append(
                        {
                            "id": rule_id,
                            "severity": severity,
                            "message": f"{message} ({fn.name}: profundidade {depth}, máximo {limit})",
                            "line": fn.lineno,
                        }
                    )
                    break

        elif kind == "max_function_lines":
            limit = int(value) if value is not None else 25
            for fn in all_funcs:
                end = getattr(fn, "end_lineno", fn.lineno) or fn.lineno
                length = end - fn.lineno + 1
                if length > limit:
                    findings.append(
                        {
                            "id": rule_id,
                            "severity": severity,
                            "message": f"{message} ({fn.name}: {length} linhas, máximo {limit})",
                            "line": fn.lineno,
                        }
                    )
                    break

        elif kind == "min_functions":
            minimum = int(value) if value is not None else 2
            # Count distinct defined functions (top-level or methods).
            if len(all_funcs) < minimum:
                findings.append(
                    {
                        "id": rule_id,
                        "severity": severity,
                        "message": f"{message} (encontradas {len(all_funcs)}, mínimo {minimum})",
                    }
                )

        elif kind == "require_type_hints":
            missing = [fn for fn in top_funcs if not _function_has_complete_hints(fn)]
            if missing:
                findings.append(
                    {
                        "id": rule_id,
                        "severity": severity,
                        "message": message,
                        "line": missing[0].lineno,
                    }
                )

        elif kind == "require_docstring":
            targets = [fn for fn in top_funcs if not fn.name.startswith("__")]
            missing = [fn for fn in targets if not ast.get_docstring(fn)]
            if missing:
                findings.append(
                    {
                        "id": rule_id,
                        "severity": severity,
                        "message": message,
                        "line": missing[0].lineno,
                    }
                )

        elif kind == "no_bare_except":
            for node in ast.walk(tree):
                if isinstance(node, ast.ExceptHandler) and node.type is None:
                    findings.append(
                        {
                            "id": rule_id,
                            "severity": severity,
                            "message": message,
                            "line": node.lineno,
                        }
                    )
                    break

        elif kind == "no_builtin_shadow":
            hit = _find_builtin_shadow(tree)
            if hit:
                name, lineno = hit
                findings.append(
                    {
                        "id": rule_id,
                        "severity": severity,
                        "message": f"{message} ('{name}')",
                        "line": lineno,
                    }
                )

        elif kind == "no_mutable_default":
            hit = _find_mutable_default(tree)
            if hit:
                name, lineno = hit
                findings.append(
                    {
                        "id": rule_id,
                        "severity": severity,
                        "message": f"{message} (em {name})",
                        "line": lineno,
                    }
                )

        elif kind == "prefer_pythonic_hint":
            if target and target in node_types:
                findings.append({"id": rule_id, "severity": severity, "message": message})

        elif kind == "custom_check":
            if target:
                try:
                    check_ns = {
                        "tree": tree,
                        "ast": ast,
                        "namespace": namespace,
                        "passed": True,
                    }
                    exec(compile(target, "<regra.py>", "exec"), check_ns)
                    if not check_ns.get("passed", True):
                        findings.append({"id": rule_id, "severity": severity, "message": message})
                except Exception:
                    pass

    return findings


def _compile_and_exec_user_code(
    code: str,
    stdout_buf: io.StringIO,
    stderr_buf: io.StringIO,
) -> tuple[ast.Module | None, dict[str, Any], dict[str, Any] | None]:
    try:
        tree = ast.parse(code, filename=USER_FILENAME)
    except SyntaxError as exc:
        line_text = f"    {exc.text.rstrip()}\n" if exc.text else ""
        tb_text = (
            f'Arquivo "{USER_FILENAME}", linha {exc.lineno}\n'
            f"{line_text}"
            f"SyntaxError: {exc.msg}"
        )
        return (
            None,
            {},
            {
                "status": "syntax_error",
                "traceback": tb_text,
                "finding": {
                    "id": "syntax-error",
                    "severity": "blocking",
                    "message": f"Erro de sintaxe na linha {exc.lineno}: {exc.msg}",
                    "line": exc.lineno,
                },
            },
        )

    compiled = compile(tree, USER_FILENAME, "exec")
    namespace: dict[str, Any] = {"__builtins__": _make_safe_builtins(), "__name__": "__main__"}
    try:
        with contextlib.redirect_stdout(stdout_buf), contextlib.redirect_stderr(stderr_buf):
            exec(compiled, namespace)
    except BaseException as exc:
        if isinstance(exc, (KeyboardInterrupt, SystemExit)):
            message = "A execução foi encerrada pelo código (evite exit()/quit())."
        else:
            message = f"{type(exc).__name__}: {exc}"
        return (
            tree,
            {},
            {
                "status": "runtime_error",
                "traceback": _trim_traceback(exc),
                "finding": {
                    "id": "runtime-error",
                    "severity": "blocking",
                    "message": f"Erro ao carregar seu código: {message}",
                },
            },
        )

    return tree, namespace, None


def evaluate_submission(payload: dict[str, Any]) -> dict[str, Any]:
    request_id = str(payload.get("requestId", ""))
    code = str(payload.get("code", ""))
    tests = list(payload.get("tests") or [])
    mode = payload.get("mode", "local")
    review_rules = list(payload.get("reviewRules") or [])

    started_total = time.perf_counter()
    stdout_buf = io.StringIO()
    stderr_buf = io.StringIO()

    tree, namespace, load_err = _compile_and_exec_user_code(code, stdout_buf, stderr_buf)
    if load_err is not None:
        return {
            "requestId": request_id,
            "status": load_err["status"],
            "stdout": stdout_buf.getvalue(),
            "stderr": stderr_buf.getvalue(),
            "traceback": load_err["traceback"],
            "tests": [],
            "findings": [load_err["finding"]],
            "totalDurationMs": round((time.perf_counter() - started_total) * 1000, 2),
        }

    assert tree is not None
    compiled_user = compile(tree, USER_FILENAME, "exec")
    findings = _run_review_rules(tree, namespace, review_rules, mode)
    outcomes: list[dict[str, Any]] = []

    for test in tests:
        test_id = str(test.get("id", ""))
        label = str(test.get("label", test_id))
        scenario = str(test.get("scenario", label))
        hidden = bool(test.get("hidden", False))
        test_code = str(test.get("code", ""))
        max_duration_ms = test.get("maxDurationMs")

        # Execute user module in a fresh namespace per test to isolate module-level globals.
        fresh_ns: dict[str, Any] = {"__builtins__": _make_safe_builtins(), "__name__": "__main__"}
        try:
            with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
                exec(compiled_user, fresh_ns)
        except BaseException:
            fresh_ns = dict(namespace)

        test_ns: dict[str, Any] = dict(fresh_ns)
        test_ns["assert_eq"] = _assert_eq
        test_ns["assert_no_mutation"] = _assert_no_mutation
        test_ns["assert_raises"] = _assert_raises
        test_ns["deep_copy"] = _deep_copy
        test_ns["__builtins__"] = _make_safe_builtins()

        t0 = time.perf_counter()
        passed = False
        expected: str | None = None
        actual: str | None = None
        message: str | None = None

        try:
            compiled_test = compile(test_code, TEST_FILENAME, "exec")
            with contextlib.redirect_stdout(stdout_buf), contextlib.redirect_stderr(stderr_buf):
                exec(compiled_test, test_ns)
            elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)
            if max_duration_ms is not None and elapsed_ms > float(max_duration_ms):
                passed = False
                expected = f"<= {int(max_duration_ms)} ms"
                actual = f"{elapsed_ms:.1f} ms"
                message = (
                    f"Tempo excedido: levou {elapsed_ms:.1f} ms "
                    f"(limite de {int(max_duration_ms)} ms). Otimize a complexidade do algoritmo."
                )
            else:
                passed = True
        except _ComparisonError as exc:
            elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)
            expected = exc.expected
            actual = exc.actual
            message = str(exc)
        except AssertionError as exc:
            elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)
            message = str(exc) or "Asserção de teste falhou."
        except BaseException as exc:
            elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)
            message = _trim_traceback(exc)

        outcome: dict[str, Any] = {
            "id": test_id,
            "label": label,
            "scenario": scenario,
            "hidden": hidden,
            "passed": passed,
            "durationMs": elapsed_ms,
        }
        if expected is not None:
            outcome["expected"] = expected
        if actual is not None:
            outcome["actual"] = actual
        if message is not None:
            outcome["message"] = message
        outcomes.append(outcome)

    return {
        "requestId": request_id,
        "status": "ok",
        "stdout": stdout_buf.getvalue(),
        "stderr": stderr_buf.getvalue(),
        "tests": outcomes,
        "findings": findings,
        "totalDurationMs": round((time.perf_counter() - started_total) * 1000, 2),
    }


def run_json(payload_json: str) -> str:
    payload = json.loads(payload_json)
    result = evaluate_submission(payload)
    return json.dumps(result, ensure_ascii=False)
