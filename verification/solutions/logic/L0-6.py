def aplicar_desconto_simples(valor: float, percentual: float) -> float:
    """Aplica percentual de desconto limitado entre 0% e 30%."""
    if valor <= 0:
        return 0.0
    if percentual < 0.0:
        percentual = 0.0
    if percentual > 0.30:
        percentual = 0.30
    return round(float(valor * (1 - percentual)), 2)
