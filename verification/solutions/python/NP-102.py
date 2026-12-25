def formatar_documento(doc: str) -> str:
    """Remove não-dígitos e formata CPF (11) ou CNPJ (14), rejeitando inválidos."""
    digitos = "".join(ch for ch in doc if ch.isascii() and ch.isdigit())
    if len(digitos) not in (11, 14) or len(set(digitos)) == 1:
        raise ValueError("Documento inválido: informe um CPF ou CNPJ válido.")

    if len(digitos) == 11:
        return f"{digitos[:3]}.{digitos[3:6]}.{digitos[6:9]}-{digitos[9:]}"
    return f"{digitos[:2]}.{digitos[2:5]}.{digitos[5:8]}/{digitos[8:12]}-{digitos[12:]}"
