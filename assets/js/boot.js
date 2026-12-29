/* Marca que o JS está ativo antes da renderização (evita flash do menu). Arquivo externo para não precisar de 'unsafe-inline'/hash na CSP. */
document.documentElement.classList.add('js');
