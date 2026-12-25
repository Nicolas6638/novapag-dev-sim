def validar_transacoes(transacoes: list[dict]) -> dict[str, list[dict]]:
    """Separa transações em válidas e rejeitadas com motivo objetivo."""
    moedas_aceitas = {"BRL", "USD", "EUR"}
    validas: list[dict] = []
    rejeitadas: list[dict] = []

    for item in transacoes:
        tx_id = item.get("id")
        valor = item.get("valor")
        moeda = item.get("moeda")

        if not isinstance(tx_id, str) or not tx_id.strip():
            rejeitadas.append({"id": tx_id, "motivo": "id ausente ou vazio"})
            continue
        if isinstance(valor, bool) or not isinstance(valor, (int, float)) or valor <= 0:
            rejeitadas.append({"id": tx_id, "motivo": "valor deve ser numérico e maior que zero"})
            continue
        if moeda not in moedas_aceitas:
            rejeitadas.append({"id": tx_id, "motivo": "moeda não suportada"})
            continue

        validas.append(dict(item))

    return {"validas": validas, "rejeitadas": rejeitadas}
