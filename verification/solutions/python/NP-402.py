from collections.abc import Callable, Iterable, Iterator
from typing import Any


def leitor_lotes_stream(
    itens: Iterable[Any],
    tamanho_lote: int,
    filtro: Callable[[Any], Any] | None = None,
) -> Iterator[list[Any]]:
    """Emite lotes sob demanda usando yield sem materializar o iterável."""
    if tamanho_lote <= 0:
        raise ValueError("tamanho_lote deve ser maior que zero.")

    lote: list[Any] = []
    for item in itens:
        if filtro is not None and not filtro(item):
            continue
        lote.append(item)
        if len(lote) == tamanho_lote:
            yield lote
            lote = []

    if lote:
        yield lote
