def calcular_total(preco: float, quantidade: int) -> float:
    """Retorna o total do item ou 0.0 se a quantidade for inválida."""
    if quantidade <= 0:
        return 0.0
    return round(float(preco * quantidade), 2)
