def calcular_taxa_progressiva(valor: float) -> float:
    """Calcula a taxa progressiva por fatia de faturamento."""
    if valor < 0:
        raise ValueError("Valor não pode ser negativo.")

    faixas = (
        (1000.0, 0.05),
        (5000.0, 0.03),
        (float("inf"), 0.015),
    )

    taxa = 0.0
    limite_anterior = 0.0
    for teto, aliquota in faixas:
        if valor <= limite_anterior:
            break
        fatia = min(valor, teto) - limite_anterior
        taxa += fatia * aliquota
        limite_anterior = teto

    return round(float(taxa), 2)
