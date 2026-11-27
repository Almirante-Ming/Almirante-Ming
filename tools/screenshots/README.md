# Screenshots dos apps

Sobe um app do portfólio num container descartável, captura telas com Playwright e apaga tudo no final.

```bash
./run.sh <app>              # grava em site/src/assets/projects/<slug>/
OUT=/tmp/x ./run.sh <app>   # grava em outro diretório (para revisar antes)
./verify-clean.sh <app>     # confirma que não sobrou container, rede, volume ou imagem
```

Só precisa de Docker e do `gh` autenticado (o repo é clonado com `gh repo clone --depth 1`).
`SRC_DIR=/caminho` usa um clone local em vez de clonar.

## O que o `run.sh` faz

1. Anota as imagens Docker que já existem (linha de base).
2. Clona o repo, cria a rede `shots-<app>` e sobe o app (`Dockerfile` ou `docker compose`).
3. Espera `HEALTH_PATH` responder, roda `seed.sh` se houver, e roda `capture/capture.mjs` num container
   `mcr.microsoft.com/playwright`, na mesma rede. O app é acessado como `http://web-under-test:<PORT>`.
4. **Limpeza em `trap EXIT`**, que roda também em caso de erro: containers, redes e volumes com o label
   `portfolio-shots=1`, toda imagem que não estava na linha de base, o cache de build e o clone.

## Um app = uma pasta em `apps/<app>/`

| Arquivo | Para quê |
|---|---|
| `app.env` | `REPO`, `SLUG`, `PORT`, `MODE=dockerfile\|compose`, `HEALTH_PATH`, `HEALTH_TIMEOUT`; opcionais `COMPOSE_SERVICES`, `CLONE_SUBMODULES`, `FILES_DIR` |
| `Dockerfile` | `MODE=dockerfile`: build com o repo como contexto e esta pasta como contexto `shots` |
| `compose.override.yml`, `dot.env` | `MODE=compose`: mesclado sobre o compose do repo; `dot.env` vira `.env` (só valores falsos) |
| `seed.sh` | dados fictícios, depois que o app sobe |
| `shots.json` | lista de telas |

`shots.json`: `[{ name, path?, viewport?, waitFor?, delay?, fullPage?, actions? }]`. As ações rodam em
ordem: `goto`, `fill`+`value`, `click`, `press`, `wait`, `waitFor`, `evaluate`, `waitFunction`,
`mouse: [x, y]`, `upload`+`trigger` (responde um seletor de arquivos com um arquivo de `FILES_DIR`).
PNGs abaixo de 15 KB fazem a captura falhar, porque costumam ser tela em branco.

## Antes de commitar

Revise cada imagem. Nos projetos privados, descarte qualquer uma que mostre URL, domínio, e-mail,
token ou dado que pareça real: o teste de vazamento do site não lê texto dentro de imagem.
