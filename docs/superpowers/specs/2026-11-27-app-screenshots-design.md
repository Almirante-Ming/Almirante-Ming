# App screenshots in containers — design

- **Data:** 2026-11-27
- **Status:** aguardando revisão
- **Relacionado:** `docs/superpowers/specs/2026-11-26-portfolio-site-design.md`

## 1. Objetivo

Rodar alguns projetos do portfólio em containers descartáveis, capturar screenshots e anexá-los às páginas de cada um no site. Além disso, documentar no README de cada app o setup que foi necessário para ele subir.

Critérios de sucesso:

1. Cada app do escopo sobe num container com um único comando, sem instalar nada no host além do Docker.
2. As imagens ficam em `site/src/assets/projects/<slug>/` e o `.md` do projeto referencia `cover` e `gallery`. O build e os testes do site continuam verdes.
3. Ao final não sobra nada: nenhum container, rede, volume ou imagem construída localmente. Imagens base baixadas (`python`, `postgres`, Playwright, JDK) também são removidas.
4. Nenhuma imagem de projeto privado mostra URL, domínio, e-mail ou credencial.

Fora do escopo:

- ztOS: pesado demais, porque é um SO de celular.
- takedawn: é um jogo, precisa do disco original.
- Fluxos longos ou vídeos; só screenshots estáticos.
- Manter os containers no CI. É uma execução manual e pontual.

## 2. Escopo por projeto

| Projeto | Visibilidade | Como sobe | O que capturar |
|---|---|---|---|
| prosecco | público | `python:3.12` + `pip install -r requerements.txt`, SQLite, `flask db upgrade`, servidor de dev em HTTP (sem o TLS de teste do repo) | login, painel admin, tela de exibição (1920×1080) |
| wistoria | privado | `docker compose` do repo, só `db` + `redis` + `web`. Fica sem `cloudflared`, `nginx`, `worker` e `beat`. Usa `.env` local com valores descartáveis | painel web do Django (login e telas principais). O app Expo em modo web é opcional: tento uma vez e, se não subir em ~10 min, fica de fora |
| loudiction | privado | container JDK 25 rodando `./gradlew :server:bootRun`, porta 8765 | `/app/`: tela principal, metrônomo/afinador, editor de notas |
| lychee | público | sem container | o `.md` ganha uma seção "Como usar" com o fluxo do CLI em bloco de código |
| django-db-portability | público | sem container | o `.md` ganha uma seção "Como usar" com `extract_database` / `import_database` e um exemplo de settings |

Dados: só dados fictícios criados para a captura. Usuário admin de teste, nunca dados reais.

## 3. Arquitetura

Tudo fica em `tools/screenshots/` neste repo:

```
tools/screenshots/
├── README.md               como rodar, o que cada app precisa
├── run.sh <app>            sobe o app, captura e derruba tudo (trap EXIT)
├── apps/<app>/             Dockerfile/compose override + seed de dados, um por app
└── capture/
    ├── capture.mjs         Playwright: lê shots.<app>.json, salva PNGs
    └── shots.<app>.json    lista de telas: { name, path, viewport, actions[] }
```

Fluxo do `run.sh <app>`:

1. Clona o repo do app num diretório temporário (`gh repo clone`, `--depth 1`).
2. Cria uma rede `shots-<app>` e sobe o app com o label `portfolio-shots=1`.
3. Espera o healthcheck HTTP responder 200.
4. Roda o seed de dados fictícios.
5. Roda o container `mcr.microsoft.com/playwright` na mesma rede e executa o `capture.mjs`, que grava os PNGs em `site/src/assets/projects/<slug>/`.
6. **Limpeza** em `trap EXIT`, que roda também se algo falhar no meio:
   - `docker compose down -v --rmi local`, ou `docker rm -f` nos containers com o label;
   - remove a rede, os volumes e as imagens construídas;
   - remove as imagens base baixadas que não existiam antes da execução (o script anota o `docker image ls` inicial);
   - apaga o clone temporário.

## 4. Imagens

- **Nomes neutros:** `cover.png`, `1.png`, `2.png`… Nada de nome do app ou domínio no arquivo.
- **Formato:**
  - Viewport 1440×900 no desktop e 1920×1080 na tela de exibição do prosecco.
  - PNG, e o Astro converte para WebP no build.
  - Tema escuro do app, se ele tiver.
- **Revisão manual de cada imagem antes do commit:**
  - Abro e confiro todas.
  - Nos privados, descarto ou corto qualquer imagem que mostre URL, domínio, e-mail, token ou dado que pareça real.
  - O teste de vazamento do site não enxerga texto dentro de imagem, então essa checagem é humana.
- **`.md` de cada projeto:**
  - `cover` aponta para a melhor tela.
  - `gallery` lista as demais, cada uma com `alt` descritivo e sem URL.

## 5. READMEs dos apps

Para prosecco, wistoria e loudiction: atualizar o README **no repo do próprio app** com o setup que foi preciso para ele subir (versões, variáveis de ambiente, comandos, portas, dados iniciais, armadilhas encontradas). Cada um vai numa branch `docs/setup` com um commit. **O push ou PR em cada repo só acontece com a sua confirmação**, porque são repos fora deste.

## 6. Achado de segurança (para decidir à parte)

O repo público `prosecco` versiona:
- um `.env` com `SECRET_KEY`;
- uma chave privada TLS (`liave.key`) e o certificado (`wine.crt`).

O README diz que são "para teste". Mesmo assim, qualquer um pode ler essas chaves. Não faz parte desta entrega: só registro aqui.

## 7. Verificação

- Para cada app: `run.sh <app>` termina com código 0 e gera ≥ 2 PNGs.
- Depois da limpeza, `docker ps -a --filter label=portfolio-shots=1`, `docker network ls`, `docker volume ls` e `docker image ls` não mostram nada criado pela execução.
- `cd site && npm run check && npm test` continua verde com os novos `cover`/`gallery`.
- Revisão visual de todas as imagens, registrada na mensagem final: imagem → ok ou descartada e por quê.

## 8. Riscos

- **wistoria:** pode depender de variáveis que só existem no `.env` real (Supabase, chaves). Uso valores falsos. Se uma tela exigir serviço externo, ela fica de fora.
- **loudiction:** precisa de JDK 25 e de um build Gradle pesado; o primeiro build pode levar vários minutos. Os navegadores precisam de WebAssembly GC, e o Chromium do Playwright atende.
- **prosecco:** o rate limiter usa Redis (`RATELIMIT_STORAGE_URL`). Uso storage em memória ou subo um Redis efêmero.
