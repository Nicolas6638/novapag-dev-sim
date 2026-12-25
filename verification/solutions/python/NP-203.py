from datetime import datetime


def parsear_log_pagamento(linhas: list[str]) -> dict[str, list[dict] | int | float]:
    """Extrai eventos válidos de logs pipe-delimited ignorando linhas malformadas."""
    status_aceitos = {"PAGO", "FALHOU", "ESTORNADO"}
    eventos: list[dict] = []
    ignoradas = 0
    total_pago = 0.0

    for linha in linhas:
        limpa = linha.strip()
        partes = limpa.split("|")
        if len(partes) != 4:
            ignoradas += 1
            continue

        ts_str, tx_id, valor_str, status = (p.strip() for p in partes)
        if not tx_id or status not in status_aceitos:
            ignoradas += 1
            continue

        try:
            datetime.fromisoformat(ts_str)
            valor = float(valor_str)
        except ValueError:
            ignoradas += 1
            continue

        if valor <= 0:
            ignoradas += 1
            continue

        eventos.append(
            {
                "timestamp": ts_str,
                "tx_id": tx_id,
                "valor": valor,
                "status": status,
            }
        )
        if status == "PAGO":
            total_pago += valor

    return {
        "eventos": eventos,
        "ignoradas": ignoradas,
        "total_pago": round(total_pago, 2),
    }
