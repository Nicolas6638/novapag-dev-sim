def dividir_parcelas(total_reais: float, parcelas: int) -> list[float]:
    """Divide o valor total em parcelas exatas usando centavos inteiros."""
    if parcelas <= 0 or total_reais < 0:
        raise ValueError("Parcelas deve ser > 0 e total_reais não pode ser negativo.")

    total_centavos = int(round(total_reais * 100))
    base, resto = divmod(total_centavos, parcelas)
    return [
        round((base + (1 if idx < resto else 0)) / 100, 2)
        for idx in range(parcelas)
    ]
