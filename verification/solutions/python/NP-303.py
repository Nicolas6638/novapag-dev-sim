import heapq
from typing import Any


class FilaPrioridadeEventos:
    """Fila de prioridade baseada em min-heap com desempate FIFO."""

    def __init__(self) -> None:
        """Inicializa heap vazio e contador sequencial."""
        self._heap: list[tuple[int, int, Any]] = []
        self._seq = 0

    def enfileirar(self, evento: Any, prioridade: int) -> None:
        """Insere um evento com prioridade inteira (menor sai antes)."""
        heapq.heappush(self._heap, (prioridade, self._seq, evento))
        self._seq += 1

    def proximo(self) -> Any:
        """Remove e retorna o próximo evento prioritário, ou None se vazia."""
        if not self._heap:
            return None
        return heapq.heappop(self._heap)[2]

    def espiar(self) -> Any:
        """Retorna o próximo evento sem removê-lo, ou None se vazia."""
        if not self._heap:
            return None
        return self._heap[0][2]

    def tamanho(self) -> int:
        """Retorna a quantidade de eventos aguardando processamento."""
        return len(self._heap)
