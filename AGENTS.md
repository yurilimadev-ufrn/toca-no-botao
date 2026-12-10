# AGENTS.md

Diretrizes gerais para trabalhar neste repositório (`toca-no-botao`).

## Filosofia e Convenções

- **Idioma:** usar Português do Brasil (`pt-BR`) na interface, textos e código do projeto.
- **Minimalismo:** manter o mínimo de código e dependências possível; não adicionar frameworks CSS (como Tailwind) ou bibliotecas extras sem necessidade explícita.
- **Next.js App Router:** manter layouts e páginas como Server Components, restringindo `"use client"` apenas aos componentes interativos folha.
- **Arquivos estáticos:** recursos servidos na raiz do site devem ficar em `public/`.

## Comandos

```bash
npm run dev        # Servidor de desenvolvimento
npm run build      # Build de produção e checagem de tipos
npm run start      # Executa o build de produção
npx tsc --noEmit   # Verificação de tipos TypeScript
```

> Não use `next lint` nos scripts do projeto (comando removido no Next.js 16).
