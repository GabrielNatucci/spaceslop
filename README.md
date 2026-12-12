# 🪐 Spaceslop

**Oito planetas transmitem trechos de uma mesma canção. Você pilota a nave que vai juntá-los.**

![Voo livre no sistema Aurora, com Verdália à esquerda, Nimbo ao centro e os anéis de Âmbar à direita](docs/screenshots/voo.jpg)

[Como jogar](#como-jogar) · [Rodar localmente](#rodar-localmente) · [Controles](#controles) · [Por dentro do jogo](#por-dentro-do-jogo)

## De onde veio a ideia

E se a gente levasse a brincadeira de *Fishslop* para o espaço? Foi assim que o Spaceslop começou, depois de ver o jogo que o Theo, do T3, mostrou. O desafio era construir, em parceria com o Codex, um jogo 3D que desse vontade de explorar e coubesse em um único arquivo HTML.

De *Outer Wilds* veio a inspiração para a escala do sistema solar. Da pista de decolagem já dá para ver os anéis de Âmbar. Poucos segundos depois, você pode estar voando entre eles. O que liga os oito planetas do sistema Aurora é o som. Cada um guarda uma história curta e uma melodia que só se revela de perto.

## Como jogar

1. **Ligue o som com `M`.** O jogo começa no mudo. Na Base Aurora, pressione `W` ou clique em **Decolar**.
2. **Escolha um ponto no céu.** Terminada a subida, clique na cena para pilotar com o mouse. Solte o acelerador para manter a velocidade e use `S` para frear.
3. **Chegue a menos de 100 m da superfície.** A nave capta o sinal automaticamente. Não precisa pousar.
4. **Abra o mapa com `Tab`.** Consulte as histórias que encontrou ou selecione outro planeta para ativar o piloto automático. Ao reunir os oito sinais, volte ao mapa para ouvir a **Canção de Aurora**.

| Plataforma 01 | Ignição |
| :---: | :---: |
| [![Nave na pista da Base Aurora, entre duas torres de iluminação](docs/screenshots/base.jpg)](docs/screenshots/base.jpg) | [![Propulsores acesos e faíscas sobre a plataforma durante a subida](docs/screenshots/ignicao.jpg)](docs/screenshots/ignicao.jpg) |
| **Aproximação de Âmbar** | **Primeiro sinal registrado** |
| [![Nave se aproximando dos anéis de Âmbar com o piloto automático ligado](docs/screenshots/ambar.jpg)](docs/screenshots/ambar.jpg) | [![Mapa estelar com a história de Âmbar e as distâncias até os outros planetas](docs/screenshots/mapa.jpg)](docs/screenshots/mapa.jpg) |

## Expedições de superfície

Os oito planetas têm uma lua cada. No mapa, escolha um dos **16 destinos** e, quando aparecer a opção **Pousar**, toque nela ou pressione `L`. Se continuar se aproximando, a assistência de pouso entra em ação sozinha.

Na superfície, segure `W` para deslocar a nave e vire com o mouse ou as setas. Siga a indicação de direção e distância até passar a menos de 5 m do feixe luminoso. Há **três relíquias por destino**, 48 no total. O mapa mostra quantas você recuperou em cada lugar. Use `L` para voltar ao espaço.

| Planeta | Lua | Destino na superfície |
| --- | --- | --- |
| Verdália | Pólen | Bosque dos Ecos |
| Âmbar | Faísca | Estação dos Anéis |
| Nimbo | Neve | Arquivo Glacial |
| Brasa | Cinza | Forja Antiga |
| Íris | Véu | Farol Violeta |
| Maré | Gota | Boias de Sonar |
| Citrino | Ocre | Templo Solar |
| Boreal | Lume | Observatório Polar |

![Nave flutuando no oceano de Maré diante de uma boia de sonar](docs/screenshots/mare.jpg)

**Experimente Maré.** Pare a nave sobre a água e observe a flutuação. Ao navegar, olhe para a espuma atrás dos motores. A lua Gota desloca as marés à medida que avança pela órbita.

A física privilegia a pilotagem. A gravidade local diminui com o quadrado da distância ao centro, com alcance limitado e amortecimento. O piloto automático compensa a atração durante a aproximação. As luas seguem órbitas predefinidas. O oceano de Maré usa ondas e marés calculadas em tempo real, com uma mola amortecida para a flutuação. A água de Verdália continua sendo parte da paisagem.

## Rodar localmente

Use Node.js 22 ou superior, npm e um navegador com WebGL 2. Na pasta do projeto, instale as dependências uma vez.

```sh
npm ci
```

### Para jogar a versão de produção

```sh
npm run build
npx vite preview
```

Abra [localhost:4173](http://localhost:4173) ou o endereço indicado pelo Vite se a porta estiver ocupada.

**Para jogar offline**, abra `dist/index.html` diretamente no navegador depois do build. Esse arquivo já contém o jogo, as fontes e os estilos. Dá para copiar só ele para outro computador.

O navegador salva as relíquias, os sinais coletados e a sensibilidade do mouse em `localStorage`. Para continuar de onde parou, use o mesmo navegador e endereço. O arquivo aberto diretamente e o servidor local podem ter progressos separados.

### Para desenvolver

```sh
npm run dev
```

Abra [localhost:5173](http://localhost:5173). O Vite atualiza o jogo quando você altera o código.

## Controles

| Comando | Ação |
| --- | --- |
| `W` / `S` | Decolar e acelerar / frear |
| Clique na cena e mova o mouse | Pilotar em voo livre. Quando o mouse para, a nave mantém a direção |
| `Esc` | Liberar o cursor. Com o cursor livre, pausar |
| `←` `→` `↑` `↓` | Pilotar pelo teclado |
| `Shift` | Usar o turbo enquanto houver carga |
| `Espaço` | Parar a nave em voo |
| `L` | Pousar a menos de 140 m ou decolar da superfície |
| `Tab` | Abrir ou fechar o mapa estelar |
| `M` | Ligar ou desligar o som |
| `P` | Pausar, ajustar a sensibilidade ou voltar à plataforma |

**No celular**, toque em **Decolar**, deslize o dedo para virar e use os botões no canto inferior direito para frear, acelerar e ativar o turbo. Toque no ícone de órbita para abrir o mapa.

## Por dentro do jogo

A nave, os planetas e a base são construídos em JavaScript com **Three.js**. A sequência de decolagem acontece no mesmo espaço 3D do voo livre. Quando a câmera se estabiliza, a nave já está a 80 m/s e o controle passa para você.

| Arquivo | O que explorar |
| --- | --- |
| [main.js](main.js) | Simulação de voo, piloto automático, radar, progresso e melodias sintetizadas com Web Audio |
| [world.js](world.js) | Céu procedural, cinturão de asteroides e os oito planetas com suas histórias |
| [exploration.js](exploration.js) | Órbitas das luas, marés, flutuação da nave e expedições de superfície |
| [ship.js](ship.js) | Geometria da nave, cabine e propulsores |
| [launch.js](launch.js) | Base Aurora, trajetória de subida, câmera, faíscas e iluminação da ignição |
| [controls.js](controls.js) | Captura do mouse, gestos de toque e sensibilidade |
| [index.html](index.html) e [style.css](style.css) | Painel de voo, menus e controles para telas pequenas |
| [vite.config.js](vite.config.js) | Empacotamento em um único HTML com `vite-plugin-singlefile` |

### Testar uma viagem

```sh
npx playwright install chromium
npm test
```

O [teste de navegação](check.mjs) gera a versão de produção e abre o HTML no Chromium. Ele verifica a decolagem, a pausa, a resposta ao toque, a coleta de um sinal pelo piloto automático, o pouso, a recuperação de uma relíquia e a persistência do progresso e da sensibilidade após recarregar a página.
