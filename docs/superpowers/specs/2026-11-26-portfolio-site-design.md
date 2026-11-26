# Portfolio site — design

- **Data:** 2026-11-26
- **Status:** aguardando revisão
- **Repo:** `Almirante-Ming/Almirante-Ming`, pasta `site/`
- **URL:** `https://almirante-ming.github.io/Almirante-Ming/`

## 1. Objetivo

Um site no GitHub Pages que funcione como portfólio dos projetos do Almirante-Ming. Público-alvo: recrutadores e clientes.

Critérios de sucesso:

1. Adicionar ou editar um projeto exige apenas criar ou editar um arquivo `.md` (mais imagens opcionais) e fazer push.
2. O deploy é automático a cada push na `main`.
3. Os badges são reais: linguagem, commit, stars e licença vêm do shields.io; a cobertura vem do Codecov. Nada é escrito à mão, salvo o fallback explícito `coverage.value`.
4. O conteúdo é legível e editável por agentes (Claude, Codex etc.) sem tocar em HTML. Existem um `AGENTS.md`, um `/llms.txt` e o `.md` cru de cada projeto.
5. Projetos privados aparecem apenas como prova de existência e não vazam URL de repositório nem de site oficial.

Fora do escopo:

- Criar workflows de cobertura (Codecov) nos repositórios dos projetos. Isso será um sub-projeto separado, um por repo.
- Versão bilíngue. O site é em PT-BR, com termos técnicos em inglês.
- Screenshots reais dos projetos. Nesta etapa entram placeholders gerados.
- Domínio próprio.

## 2. Stack

- **Astro** (última versão estável no momento da implementação; 7.x hoje), com Content Collections e schema zod.
- **TypeScript**, CSS próprio com tokens. Sem framework CSS.
- **Vitest** para testes unitários e testes sobre o `dist/`.
- **GitHub Actions** + `actions/deploy-pages`. A source do Pages é "GitHub Actions".
- `astro.config.mjs`: `site: 'https://almirante-ming.github.io'`, `base: '/Almirante-Ming/'`.

## 3. Estrutura

```
site/
├── AGENTS.md                    instruções para agentes
├── astro.config.mjs
├── package.json
├── scripts/copy-cv.mjs          prebuild: copia ../curriculum/*.pdf → public/cv.pdf
├── public/                      (cv.pdf gerado, no .gitignore)
├── src/
│   ├── content.config.ts        schemas das collections
│   ├── content/
│   │   ├── about.md             bio + stack
│   │   └── projects/<slug>.md   um arquivo por projeto
│   ├── assets/projects/<slug>/  cover + galeria
│   ├── lib/                     funções puras (badges, filtros, sanitização)
│   ├── components/              Badge, BadgeRow, ProjectCard, Gallery, StackFilter, ThemeToggle
│   ├── layouts/Base.astro
│   └── pages/
│       ├── index.astro
│       ├── projects/[slug].astro
│       ├── projects/[slug].md.ts
│       └── llms.txt.ts
└── tests/
    ├── unit/                    schema, badges, sanitização
    └── dist/                    vazamento, links internos (rodam após o build)
.github/workflows/pages.yml
```

## 4. Modelo de conteúdo

### 4.1 `projects` (frontmatter)

| Campo | Tipo | Obrigatório | Notas |
|---|---|---|---|
| `title` | string | sim | |
| `summary` | string (≤ 160) | sim | uma linha; usada no card e no `llms.txt` |
| `visibility` | `public` \| `private` | não (padrão `public`) | |
| `repo` | `owner/name` | público: sim · privado: **proibido** | gera os badges automáticos |
| `fork` | `{ upstream: owner/name }` | não | mostra "fork · contribuições" e linka o upstream; proibido se privado |
| `status` | `active` \| `maintained` \| `wip` \| `archived` | sim | |
| `stack` | string[] (≥ 1) | sim | alimenta o filtro |
| `featured` | boolean | não (padrão `false`) | |
| `order` | number | não (padrão `100`) | menor = primeiro |
| `cover` | image() | não | sem capa, usa o placeholder gerado |
| `gallery` | `{ src: image(), alt: string }[]` | não | |
| `coverage` | `{ codecov: true }` \| `{ value: 0–100 }` | não | proibido se privado |
| `links` | `{ demo?: url, docs?: url, related?: slug[] }` | não | proibido **inteiro** se privado |
| `badges` | `{ label, src: url, href?: url }[]` | não | proibido se privado |

Regras de validação, implementadas com `superRefine` no zod:

- Se `visibility === 'private'`, rejeitar a presença de `repo`, `fork`, `coverage`, `links` e `badges`.
- Se `visibility === 'public'`, exigir `repo`.
- Em privados, o corpo do markdown deve ser vazio ou ter no máximo um parágrafo curto (≤ 400 caracteres) e **não pode conter URLs** (regex `https?://` e `www.`). O teste e o build falham se houver.
- `links.related` deve referenciar slugs existentes. Essa checagem roda num teste, porque o zod não enxerga outras entradas.

### 4.2 `about` (arquivo único)

Frontmatter com `name`, `role`, `github`, `email?`, `linkedin?` e `stack: { group: string, items: { label, src, href? }[] }[]`, reaproveitando os badges do README atual. O corpo é a bio.

### 4.3 Projetos iniciais

| Slug | Visibilidade | Observação |
|---|---|---|
| rose | public | featured; related: tinto |
| tinto | public | featured; related: rose |
| django-agnostic-db-manager | public | featured |
| prosecco | public | |
| lychee | public | |
| pega-voo | public | |
| capybank | public | |
| b3-decompiled | public | |
| qbitswarm | public | |
| ztos | public + fork | featured |
| takedawn | public + fork | |
| orchid | private | prévia |
| wistoria | private | prévia |
| loudiction | private | prévia |

Ficam de fora por ora (basta criar o `.md` para incluir): playground, course_preview, Merlot, oficina_godot, to_do_list e os demais forks.

Os textos iniciais saem da descrição do GitHub e do README de cada repo público. Os privados recebem apenas título, uma linha de ideia geral, stack e status, escritos sem detalhes.

## 5. Badges (`src/lib/badges.ts`)

`buildBadges(project) → Badge[]`, uma função pura:

- Retorna `[]` para projetos privados.
- Para públicos com `repo`, gera:
  - linguagem principal: `https://img.shields.io/github/languages/top/{repo}`
  - último commit: `https://img.shields.io/github/last-commit/{repo}`
  - stars: `https://img.shields.io/github/stars/{repo}`
  - licença: `https://img.shields.io/github/license/{repo}`
- Cobertura:
  - `codecov: true` → `https://codecov.io/gh/{repo}/branch/main/graph/badge.svg`, com href para `https://codecov.io/gh/{repo}`.
  - `value: n` → `https://img.shields.io/badge/coverage-{n}%25-{cor}`. Cor por faixa: `<50` red, `<80` yellow, senão brightgreen.
- Os `badges` extras são anexados ao final.

Cada badge é um `<img loading="lazy">`. Se o serviço externo falhar, o layout não quebra.

## 6. Páginas

- **`/`**:
  - Hero com nome, papel, bio e botões CV (`cv.pdf`), GitHub e contato.
  - Faixa de stack.
  - Seção "Destaques", com os projetos `featured`.
  - Grade "Projetos", com todos os projetos ordenados por `order` e depois por `title`.
  - Chips de filtro por stack. É JS mínimo: alterna `hidden` pelo atributo `data-stack`. Sem JS, todos os projetos aparecem.
- **`/projects/<slug>/`**:
  - Capa, título, status e badges.
  - Link do repo ou do upstream (apenas para públicos).
  - Corpo renderizado e galeria com lightbox (`<dialog>`).
  - Relacionados.
  - Privado: selo "Em desenvolvimento · privado", ideia, stack e galeria, nada mais.
- **`/projects/<slug>.md`**:
  - Público: o arquivo original (frontmatter + corpo).
  - Privado: um markdown reconstruído só com `title`, `summary`, `stack` e `status`, sem nenhum outro campo.
- **`/llms.txt`**: segue o formato llms.txt. Contém o título do site, a bio em uma linha e a lista `- [title](url do .md): summary`, com os privados marcados como "(privado)".
- **Placeholder de capa**: um SVG gerado em build com o título e a stack, nas cores do tema.

Visual:
- Tema escuro por padrão, com alternância para claro (`data-theme`, preferência salva em `localStorage` dentro de try/catch).
- Fonte mono só em detalhes (badges, status, chips).
- Responsivo: grade de 1 a 3 colunas.

## 7. `AGENTS.md`

Conteúdo:
- Propósito do site.
- Como adicionar um projeto: copiar o template, nomear o slug em kebab-case e colocar as imagens em `src/assets/projects/<slug>/`.
- Tabela do schema.
- Regras para projetos privados, em destaque: nunca incluir URL, repo, site oficial ou detalhes de implementação.
- Como validar: `npm run check && npm test`.
- Onde ficam os badges.
- Um template de frontmatter público e outro privado.

## 8. Build e deploy

`.github/workflows/pages.yml`:

- **Gatilhos:** `push` na `main` com paths `site/**`, `curriculum/**` e o próprio workflow; mais `workflow_dispatch`.
- **Permissões:** `pages: write`, `id-token: write`, `contents: read`.
- **Job `build`:**
  1. Node LTS
  2. `npm ci`
  3. `npm run check` (astro check)
  4. `npm run test:unit -- --coverage`
  5. `npm run build`
  6. `npm run test:dist`
  7. `upload-pages-artifact` de `site/dist`
- **Job `deploy`:** `deploy-pages`.
- Os PRs rodam o job `build` sem deploy.

Configuração única, feita com confirmação do usuário: habilitar o Pages com source "GitHub Actions" (`gh api -X POST repos/Almirante-Ming/Almirante-Ming/pages -f build_type=workflow`).

O README do perfil ganha uma linha com o link do portfólio e o badge do workflow.

## 9. Testes

| Suite | O que garante |
|---|---|
| `unit/schema.test.ts` | Fixtures válidas passam. Falham: privado com `repo`, `links`, `coverage`, `fork` ou `badges`; privado com URL no corpo; público sem `repo`; `status` inválido; `coverage.value` fora de 0–100. |
| `unit/badges.test.ts` | URLs exatas por cenário; `[]` para privado; cores das faixas de cobertura. |
| `unit/content.test.ts` | Todos os `.md` reais passam no schema; `related` aponta para slugs existentes; slugs são únicos e em kebab-case. |
| `dist/leak.test.ts` | Para cada privado: o HTML da página, o `.md` cru, o `llms.txt` e o `index.html` não contêm `github.com/Almirante-Ming/<slug>` nem `<slug>` em nenhuma URL externa. |
| `dist/links.test.ts` | Todo `href`/`src` interno em `dist/**/*.html` começa com `/Almirante-Ming/` e resolve para um arquivo existente. |

A cobertura do vitest (v8) é medida sobre `src/lib/**`, com meta de ≥ 90%.

## 10. Erros e casos-limite

- Frontmatter inválido: o build falha com arquivo e campo apontados pelo zod.
- Imagem inexistente: o build falha, porque o `image()` do Astro valida.
- Projeto sem capa: usa o placeholder SVG.
- Sem JS: filtro e lightbox degradam (tudo visível, imagens abrem como link).
- O PDF do CV muda de nome: o `copy-cv.mjs` pega o PDF mais recente de `curriculum/`. Se não houver nenhum, o botão de CV some.
