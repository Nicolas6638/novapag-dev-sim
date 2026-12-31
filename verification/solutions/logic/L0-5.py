def buscar_taxa(metodo: str) -> float:
    """Retorna a taxa do método de pagamento ou 0.05 se desconhecido."""
    taxas = {
        "pix": 0.0,
        "debito": 0.01,
        "credito": 0.03,
    }
    chave = metodo.strip().lower()
    return taxas.get(chave, 0.05)
