def classificar_frete(valor: float) -> str:
    """Retorna 'gratis' para compras a partir de 100, senão 'pago'."""
    if valor >= 100:
        return "gratis"
    return "pago"
