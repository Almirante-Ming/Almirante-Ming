---
title: Burnout 3 — recompilação estática
summary: Tradução do executável do Burnout 3 (Xbox) para C, com runtime que substitui kernel, GPU, APU e USB do console.
repo: Almirante-Ming/b3_decompiled
status: active
stack: [Python, C, Java, Shell]
order: 4
---
Roda o Burnout 3 do Xbox nativamente em x86, sem emular a CPU. O `default.xbe` do disco é traduzido para C, compilado e ligado a um runtime que substitui o kernel do Xbox, a GPU NV2A, a APU e o USB. Não é emulador e não contém nada do jogo: **você precisa do seu próprio disco.**

O que já funciona, tudo medido:
- vídeo via Direct3D 11 a 59,5–60 fps
- dois controles via OHCI
- áudio com oito vozes

Pendências: o jogo trava na criação de perfil, o boot em PAL 50 Hz trava, os vídeos de introdução estão sem som e o DSP do MCPX ainda é stub.
