import heapq


def resolver_dependencias_deploy(servicos: dict[str, list[str]]) -> list[str]:
    """Calcula a ordem topológica alfabética de deploy detectando ciclos."""
    grau_entrada: dict[str, int] = {}
    dependentes: dict[str, list[str]] = {nome: [] for nome in servicos}

    for nome, deps in servicos.items():
        deps_unicas = set(deps)
        for dep in deps_unicas:
            if dep not in servicos:
                raise ValueError(f"Dependência desconhecida '{dep}' em '{nome}'.")
            dependentes[dep].append(nome)
        grau_entrada[nome] = len(deps_unicas)

    prontos = [nome for nome, grau in grau_entrada.items() if grau == 0]
    heapq.heapify(prontos)
    ordem: list[str] = []

    while prontos:
        atual = heapq.heappop(prontos)
        ordem.append(atual)
        for dep_de_atual in dependentes[atual]:
            grau_entrada[dep_de_atual] -= 1
            if grau_entrada[dep_de_atual] == 0:
                heapq.heappush(prontos, dep_de_atual)

    if len(ordem) != len(servicos):
        raise ValueError("Ciclo de dependências detectado no plano de deploy.")

    return ordem
