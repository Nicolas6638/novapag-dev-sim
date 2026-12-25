def aplicar_cupom(
    itens: list[dict],
    percentual: float,
    historico: list[str] | None = None,
) -> tuple[list[dict], list[str]]:
    """Retorna novos itens com desconto e novo histórico sem mutar entradas."""
    if percentual < 0 or percentual > 100:
        raise ValueError("Percentual deve estar entre 0 e 100.")

    novos_itens = [
        {**item, "preco": round(item["preco"] * (1 - percentual / 100), 2)}
        for item in itens
    ]
    novo_historico = list(historico) if historico is not None else []
    novo_historico.append(f"cupom_{percentual}%")
    return novos_itens, novo_historico
