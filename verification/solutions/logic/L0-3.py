def normalizar_codigo(texto: str | None) -> str:
    """Devolve o código limpo em maiúsculas ou '' quando for None."""
    if texto is None:
        return ""
    return texto.strip().upper()
