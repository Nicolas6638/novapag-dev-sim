def contar_maiores(numeros: list[float], limite: float) -> int:
    """Conta quantos valores da lista são >= ao limite."""
    contador = 0
    for numero in numeros:
        if numero >= limite:
            contador += 1
    return contador
