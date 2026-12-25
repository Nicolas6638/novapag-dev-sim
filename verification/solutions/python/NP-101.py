def calcular_desconto(valor: float, cupom: str | None = None) -> float:
    """Calcula o valor final aplicando cupom, bônus de faixa e teto de 40%."""
    if valor <= 0:
        return 0.0

    cupons = {
        "BEMVINDO10": 0.10,
        "VIP20": 0.20,
        "SUPER40": 0.40,
    }
    percentual = 0.0
    if cupom is not None:
        percentual = cupons.get(cupom.strip().upper(), 0.0)

    if valor >= 500.0:
        percentual += 0.05

    percentual = min(percentual, 0.40)
    return round(float(valor * (1.0 - percentual)), 2)
