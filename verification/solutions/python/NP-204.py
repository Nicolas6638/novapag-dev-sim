def conciliar_extratos(
    interno: list[dict],
    banco: list[dict],
) -> dict[str, list[str]]:
    """Compara lançamentos internos e bancários usando operações de conjunto."""
    mapa_interno: dict[str, float] = {}
    duplicados: set[str] = set()

    for item in interno:
        tx_id = item["id"]
        if tx_id in mapa_interno:
            duplicados.add(tx_id)
        else:
            mapa_interno[tx_id] = round(float(item["valor"]), 2)

    mapa_banco: dict[str, float] = {
        item["id"]: round(float(item["valor"]), 2)
        for item in banco
    }

    ids_interno = set(mapa_interno.keys())
    ids_banco = set(mapa_banco.keys())

    divergentes = [
        tx_id
        for tx_id in ids_interno & ids_banco
        if mapa_interno[tx_id] != mapa_banco[tx_id]
    ]

    return {
        "somente_interno": sorted(ids_interno - ids_banco),
        "somente_banco": sorted(ids_banco - ids_interno),
        "divergentes": sorted(divergentes),
        "duplicados_interno": sorted(duplicados),
    }
