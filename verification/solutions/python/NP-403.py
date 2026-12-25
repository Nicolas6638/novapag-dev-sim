def detectar_fraude_duplicada(eventos: list[dict], janela_segundos: int) -> list[str]:
    """Detecta IDs de eventos com mesma chave dentro da janela de tempo em O(n log n)."""
    grupos: dict[str, list[dict]] = {}
    for evento in eventos:
        grupos.setdefault(evento["chave"], []).append(evento)

    suspeitos: set[str] = set()
    for grupo in grupos.values():
        if len(grupo) < 2:
            continue
        ordenados = sorted(grupo, key=lambda item: item["ts"])
        for idx in range(1, len(ordenados)):
            anterior = ordenados[idx - 1]
            atual = ordenados[idx]
            if atual["ts"] - anterior["ts"] <= janela_segundos:
                suspeitos.add(anterior["id"])
                suspeitos.add(atual["id"])

    return sorted(suspeitos)
