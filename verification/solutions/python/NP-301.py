from __future__ import annotations


class SaldoInsuficienteError(Exception):
    """Exceção lançada quando o saldo é insuficiente para saque."""


class CarteiraDigital:
    """Carteira digital com saldo em centavos inteiros e histórico protegido."""

    def __init__(self, titular: str, saldo_inicial: float = 0.0) -> None:
        """Inicializa a carteira validando saldo inicial não negativo."""
        if saldo_inicial < 0:
            raise ValueError("Saldo inicial não pode ser negativo.")
        self.titular = titular
        self._saldo_centavos = int(round(saldo_inicial * 100))
        self._historico: list[dict[str, str | float]] = []

    @property
    def saldo(self) -> float:
        """Retorna o saldo atual em reais (somente leitura)."""
        return round(self._saldo_centavos / 100, 2)

    def depositar(self, valor: float) -> None:
        """Adiciona valor positivo à carteira e registra no histórico."""
        if valor <= 0:
            raise ValueError("Valor de depósito deve ser maior que zero.")
        centavos = int(round(valor * 100))
        self._saldo_centavos += centavos
        self._historico.append({"tipo": "deposito", "valor": round(centavos / 100, 2)})

    def sacar(self, valor: float) -> None:
        """Remove valor positivo da carteira se houver saldo suficiente."""
        if valor <= 0:
            raise ValueError("Valor de saque deve ser maior que zero.")
        centavos = int(round(valor * 100))
        if centavos > self._saldo_centavos:
            raise SaldoInsuficienteError("Saldo insuficiente para este saque.")
        self._saldo_centavos -= centavos
        self._historico.append({"tipo": "saque", "valor": round(centavos / 100, 2)})

    def historico(self) -> list[dict[str, str | float]]:
        """Retorna cópias dos registros de movimentação."""
        return [dict(item) for item in self._historico]
