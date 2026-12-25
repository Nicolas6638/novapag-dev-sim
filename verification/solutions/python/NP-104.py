def agrupar_por_categoria(vendas: list[dict]) -> dict[str, float]:
    """Agrupa e soma valores de vendas por categoria de forma resiliente."""
    totais: dict[str, float] = {}
    for venda in vendas:
        valor = venda.get("valor")
        if valor is None:
            continue
        categoria = venda.get("categoria") or "sem_categoria"
        totais[categoria] = totais.get(categoria, 0.0) + float(valor)
    return {cat: round(total, 2) for cat, total in totais.items()}
