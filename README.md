# Volante: Fogo na Caatinga

Jogo de tiro em primeira pessoa no sertão nordestino. Você é o soldado Severino, da volante, e enfrenta o bando de cangaceiros na Caatinga: pedras para se proteger, facão para abrir caminho na jurema, bois, cabras, aves e riacho.

## Baixar no Android

1. No celular, abra a página **Releases** deste repositório (à direita, em "Releases").
2. Toque em **Volante-Fogo-na-Caatinga.apk** para baixar.
3. Abra o arquivo e permita **instalar de fontes desconhecidas** quando o Android pedir.

## As 5 fases

| Fase | Lugar | Chefão |
|---|---|---|
| 1 | Lajedo do Sol | Mói de Chifre |
| 2 | Beira do Riacho | Urêa Seca |
| 3 | Fazenda Abandonada | Tripa Pôdi |
| 4 | Caatinga Fechada | Risca Faca |
| 5 | Grota da Serra Vermelha | Jega Prenha |

Cada fase dura cerca de 5 minutos. O jogador tem 5 vidas, cada uma com 5 bloquinhos de energia. A caixa branca com cruz vermelha enche a energia, e o patuá dourado dá uma vida a mais.

## Controles

- **Celular:** lado esquerdo anda, lado direito olha. Botões de FOGO, MIRA, PULAR, AGACHAR, RECARREGAR, ARMA e FACÃO.
- **Computador:** WASD, mouse, clique atira, botão direito mira, Espaço pula, C agacha, R recarrega, 1/2/3 trocam a arma.

## Como o projeto é feito

- `www/`: o jogo em HTML5 e JavaScript com [three.js](https://threejs.org) (gráficos 3D), sons sintetizados com Web Audio.
- `android/`: o app Android (um WebView que abre o jogo) e o script `build.ps1` que gera o APK com as ferramentas do Android SDK.
