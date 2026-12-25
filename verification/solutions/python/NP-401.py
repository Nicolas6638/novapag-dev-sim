from collections.abc import Callable
from functools import wraps
import time
from typing import Any


def retry_com_backoff(
    tentativas: int = 3,
    atraso_base: float = 1.0,
    excecoes: tuple[type[BaseException], ...] = (Exception,),
    sleep_fn: Callable[[float], None] = time.sleep,
) -> Callable[[Callable[..., Any]], Callable[..., Any]]:
    """Decorator parametrizado que tenta novamente com backoff exponencial."""
    if tentativas < 1 or atraso_base < 0:
        raise ValueError("tentativas deve ser >= 1 e atraso_base >= 0.")

    def decorator(func: Callable[..., Any]) -> Callable[..., Any]:
        """Envolve a função aplicando novas tentativas."""

        @wraps(func)
        def wrapper(*args: Any, **kwargs: Any) -> Any:
            """Executa a função alvo com retry controlado."""
            for idx in range(tentativas):
                try:
                    return func(*args, **kwargs)
                except excecoes:
                    if idx == tentativas - 1:
                        raise
                    sleep_fn(atraso_base * (2**idx))
            raise RuntimeError("Fluxo inalcançável no retry.")

        return wrapper

    return decorator
