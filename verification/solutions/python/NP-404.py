from collections import OrderedDict, deque


class RateLimiterLRU:
    """Rate limiter por janela deslizante com cache LRU limitado em O(1)."""

    def __init__(
        self,
        limite_req: int,
        janela_segundos: int,
        capacidade_clientes: int,
    ) -> None:
        """Valida limites e inicializa cache LRU."""
        if limite_req <= 0 or janela_segundos <= 0 or capacidade_clientes <= 0:
            raise ValueError("Todos os parâmetros devem ser maiores que zero.")
        self.limite_req = limite_req
        self.janela_segundos = janela_segundos
        self.capacidade_clientes = capacidade_clientes
        self._cache: OrderedDict[str, deque[float]] = OrderedDict()

    def permitir(self, cliente_id: str, timestamp: float) -> bool:
        """Retorna True se a requisição estiver dentro do limite na janela."""
        if cliente_id in self._cache:
            self._cache.move_to_end(cliente_id)
            fila = self._cache[cliente_id]
        else:
            if len(self._cache) >= self.capacidade_clientes:
                self._cache.popitem(last=False)
            fila = deque()
            self._cache[cliente_id] = fila

        limite_expiracao = timestamp - self.janela_segundos
        while fila and fila[0] <= limite_expiracao:
            fila.popleft()

        if len(fila) >= self.limite_req:
            return False

        fila.append(timestamp)
        return True

    def clientes_em_cache(self) -> int:
        """Retorna o total de clientes atualmente mantidos no cache LRU."""
        return len(self._cache)
