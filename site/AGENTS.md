# AGENTS.md: portfólio Almirante-Ming

> **Regra principal: projetos privados (`visibility: private`) NUNCA podem conter URL, link de repositório, site oficial, demo nem detalhes de implementação.** Eles só mostram que o projeto existe: título, uma linha de ideia geral, stack, status e imagens. O build e os testes falham se essa regra for quebrada.

Este diretório é um site [Astro](https://docs.astro.build) publicado no GitHub Pages em
`https://almirante-ming.github.io/Almirante-Ming/`. Todo o conteúdo vem de arquivos markdown:
para editar o site não é preciso mexer em HTML.

## Onde está cada coisa

| Caminho | O que é |
|---|---|
| `src/content/about.md` | Bio (corpo) + nome, papel, GitHub e grupos de badges da stack (frontmatter) |
| `src/content/projects/<slug>.md` | Um arquivo por projeto |
| `src/content/projects/_templates/` | Templates `public.md.txt` e `private.md.txt` |
| `src/assets/projects/<slug>/` | Capa e imagens da galeria do projeto |
| `src/lib/` | Lógica pura e testada: schema, badges, sanitização, llms.txt |
| `tests/unit/`, `tests/dist/` | Testes unitários e testes sobre o site gerado |

## Adicionar um projeto

1. Copie `src/content/projects/_templates/public.md.txt` (ou `private.md.txt`) para
   `src/content/projects/<slug>.md`. O slug deve estar em kebab-case (`meu-projeto`); ele vira a URL.
2. Preencha o frontmatter (tabela abaixo) e escreva o corpo em markdown, em PT-BR. Para linkar outro projeto no corpo, use o caminho absoluto `/Almirante-Ming/projects/<slug>/` (links relativos quebram no `.md` cru).
3. Imagens (opcional): coloque-as em `src/assets/projects/<slug>/` e referencie com caminho relativo,
   por exemplo `cover: ../../assets/projects/<slug>/cover.png`. Sem `cover`, o site gera uma capa automática.
4. Valide (veja abaixo). Os testes leem os projetos que existem: para remover um projeto basta apagar o `.md`.

## Frontmatter

| Campo | Obrigatório | Valores |
|---|---|---|
| `title` | sim | texto |
| `summary` | sim | uma linha, até 160 caracteres |
| `visibility` | não (`public`) | `public` \| `private` |
| `repo` | público: sim · privado: **proibido** | `owner/name`; gera os badges de linguagem, commit, stars e licença |
| `fork` | não · privado: **proibido** | `{ upstream: owner/name }` |
| `status` | sim | `active` \| `maintained` \| `wip` \| `archived` |
| `stack` | sim | lista com pelo menos 1 item; alimenta o filtro da home |
| `featured` | não (`false`) | `true` coloca o projeto em "Destaques" |
| `order` | não (`100`) | menor aparece primeiro |
| `cover` | não | imagem |
| `gallery` | não | `[{ src: imagem, alt: texto }]` |
| `coverage` | não · privado: **proibido** | `{ codecov: true }` (badge oficial do Codecov) ou `{ value: 0–100 }` |
| `links` | não · privado: **proibido** | `{ demo?, docs?, related?: [slug] }` |
| `badges` | não · privado: **proibido** | `[{ label, src, href? }]`, anexados depois dos automáticos |

Regras extras para privados: `title`, `summary`, itens de `stack`, `alt` e o corpo não podem conter nada que pareça link (`http://`, `https://`, `www.`, `mailto:`, domínios como `nome.app` ou `site.com.br`, ou `host.tld/caminho`),
e o corpo tem no máximo 400 caracteres (o ideal é deixá-lo vazio).

## Validar

```bash
npm ci
npm run check   # tipos e schema do Astro
npm test        # testes unitários + build + testes do site gerado (vazamento, links)
```

## Para agentes lendo o site publicado

- `/Almirante-Ming/llms.txt`: índice de todos os projetos
- `/Almirante-Ming/projects/<slug>.md`: o markdown cru de cada projeto (privados vêm reduzidos ao que a página já mostra)

## Desenvolvimento

`npm run dev` sobe o servidor local em `http://localhost:4321/Almirante-Ming/`. O deploy é automático
via `.github/workflows/pages.yml` a cada push na `main` que altere `site/**` ou `curriculum/**`.
