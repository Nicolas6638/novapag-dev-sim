def _avaliar_valor(transacao: dict) -> tuple[int, str | None]:
    """Avalia risco associado ao valor da transação."""
    valor = transacao.get("valor")
    if valor is None:
        return 0, None
    if valor > 10000:
        return 60, "valor_muito_alto"
    if valor > 5000:
        return 30, "valor_alto"
    return 0, None


def _avaliar_origem(transacao: dict) -> tuple[int, str | None]:
    """Avalia risco geográfico para transações internacionais."""
    if "pais" not in transacao or transacao["pais"] == "BR":
        return 0, None
    if transacao.get("primeira_compra", False):
        return 45, "internacional_nova_conta"
    return 20, "compra_internacional"


def _avaliar_tentativas(transacao: dict) -> tuple[int, str | None]:
    """Avalia risco por excesso de tentativas na última hora."""
    tentativas = transacao.get("tentativas_1h")
    if tentativas is None:
        return 0, None
    if tentativas >= 5:
        return 50, "excesso_tentativas"
    if tentativas >= 3:
        return 20, "muitas_tentativas"
    return 0, None


def _avaliar_dispositivo(transacao: dict) -> tuple[int, str | None]:
    """Avalia risco de acesso por dispositivo novo."""
    if transacao.get("dispositivo_novo", False):
        return 15, "dispositivo_novo"
    return 0, None


def _classificar_score(score: int) -> str:
    """Converte o score numérico na decisão antifraude."""
    if score >= 80:
        return "BLOQUEAR"
    if score >= 40:
        return "REVISAR"
    return "APROVAR"


def motor_antifraude(transacao: dict | None) -> dict[str, str | int | list[str]]:
    """Avalia o risco de uma transação compondo regras independentes."""
    if transacao is None:
        return {"decisao": "APROVAR", "score": 0, "motivos": []}

    regras = (_avaliar_valor, _avaliar_origem, _avaliar_tentativas, _avaliar_dispositivo)
    score = 0
    motivos: list[str] = []
    for regra in regras:
        pontos, motivo = regra(transacao)
        score += pontos
        if motivo is not None:
            motivos.append(motivo)

    return {"decisao": _classificar_score(score), "score": score, "motivos": motivos}
