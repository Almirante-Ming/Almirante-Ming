---
title: Prosecco
summary: Aplicação HTTP para exibir imagens e vídeos em telas e painéis de outdoor.
repo: Almirante-Ming/prosecco
status: maintained
stack: [Python, JavaScript, HTML, CSS]
order: 10
cover: ../../assets/projects/prosecco/cover.png
gallery:
  - src: ../../assets/projects/prosecco/1.png
    alt: Painel administrativo com a lista de usuários e dispositivos cadastrados
  - src: ../../assets/projects/prosecco/2.png
    alt: Tela de login
---
Painel de exibição de mídia pensado para tela cheia em 1920×1080 (16:9). Aceita os formatos comuns de imagem (png, jpg, gif, webp, svg…) e vídeo (mp4, webm, mkv…), com cache no navegador.

```bash
pip install poetry taskipy poetry-plugin-shell
poetry shell && poetry install
task init   # primeira execução: cria e popula o banco
task run
```
