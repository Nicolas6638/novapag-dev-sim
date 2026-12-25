def resumo_vendas(valores: list[float]) -> dict[str, int | float | None]:
    """Calcula quantidade, total, média, maior e menor valor de vendas."""
    if not valores:
        return {
            "quantidade": 0,
            "total": 0.0,
            "media": 0.0,
            "maior": None,
            "menor": None,
        }

    qtd = len(valores)
    total_raw = sum(valores)
    return {
        "quantidade": qtd,
        "total": round(float(total_raw), 2),
        "media": round(float(total_raw / qtd), 2),
        "maior": float(max(valores)),
        "menor": float(min(valores)),
    }
