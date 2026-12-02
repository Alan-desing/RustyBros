# RustyBros

**Editor de video + videojuego de plataformas con Tauri 2, Rust, React y Phaser 3.**

RustyBros reúne dos experiencias en una aplicación de escritorio: un editor que importa, recorta, aplica efectos y exporta videos, y un videojuego de plataformas que permanece integrado en la misma ventana. Las acciones realizadas en el editor generan recompensas para el juego, mientras que el progreso del jugador se refleja en el panel de logros.

## Contenido

- [Funcionalidades](#funcionalidades)
- [Tecnologías](#tecnologías)
- [Arquitectura](#arquitectura)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Requisitos previos](#requisitos-previos)
- [Instalación](#instalación)
- [Ejecución](#ejecución)
- [Procesamiento de video](#procesamiento-de-video)
- [Juego](#juego)
- [Comunicación y estado compartido](#comunicación-y-estado-compartido)
- [Servidor de sincronización](#servidor-de-sincronización)
- [Compilación e instalador](#compilación-e-instalador)
- [Comandos principales](#comandos-principales)

## Funcionalidades

| ID | Funcionalidad | Implementación |
|---|---|---|
| RB1 | Ventana principal con editor | Vista previa, timeline, panel de efectos y exportación |
| RB2 | Importar videos | MP4, MOV, AVI, MKV y WebM; metadatos mediante FFprobe |
| RB3 | Recortar video | Controles de inicio y final arrastrables en el timeline |
| RB4 | Aplicar efectos | Grayscale, sepia, blur, sharpen, pixelate y glitch procesados con FFmpeg desde Rust |
| RB5 | Exportar video | MP4, WebM y GIF, con calidad, resolución y FPS configurables |
| RB6 | Progreso de exportación | Eventos de progreso emitidos desde Rust hacia React |
| RB7 | Juego de plataformas | Tres niveles, jugador, enemigos, monedas, power-ups y bandera de finalización |
| RB8 | Física del juego | Gravedad, colisiones, salto, movimiento y animación del personaje |
| RB9 | HUD | Puntuación, vidas, monedas, nivel y tiempo |
| RB10 | Eventos editor → juego | Aplicar un efecto o exportar un video genera puntos, monedas y power-ups |
| RB11 | Eventos juego → editor | El juego envía el progreso y los logros al panel del editor |
| RB12 | Estado compartido en Rust | `Mutex<GameState>` y commands `get_game_state` / `update_game_state` |
| RB13 | Empaquetado | Configuración de Tauri para instaladores Windows MSI y NSIS |
| RB14 | Instalador integrado | La aplicación instalada abre el editor y el juego Phaser en la misma ventana |

## Tecnologías

| Tecnología | Uso |
|---|---|
| Tauri 2 | Aplicación de escritorio y comunicación IPC |
| Rust | Backend nativo, comandos, estado compartido y procesamiento |
| React 19 | Interfaz del editor y panel de progreso |
| Vite 8 | Servidor de desarrollo y compilación del frontend |
| Phaser 3 | Juego de plataformas 2D con Arcade Physics |
| FFmpeg | Aplicación de efectos y exportación de video |
| FFprobe | Lectura de metadatos de los archivos de video |
| Rayon | Procesamiento paralelo por lotes en Rust |
| Node.js | Herramientas del frontend y servidor de sincronización |
| pnpm | Administración de dependencias |
| WebSocket | Sincronización opcional entre clientes |

## Arquitectura

La aplicación utiliza una arquitectura de escritorio con Tauri 2. React presenta la interfaz, Phaser ejecuta el juego y Rust realiza las operaciones que necesitan acceso nativo al sistema.

```text
┌──────────────────────────── RustyBros Desktop ─────────────────────────────┐
│                                                                            │
│   React                                                                   │
│   ├── Editor de video                                                     │
│   ├── Timeline y selección de recorte                                    │
│   ├── Panel de efectos y exportación                                     │
│   ├── Panel de progreso y logros                                         │
│   │                                                                       │
│   └── Phaser 3                                                            │
│       ├── Level1                                                         │
│       ├── Level2                                                         │
│       ├── Level3                                                         │
│       └── HudScene                                                       │
│                                                                            │
│                         IPC: invoke / events                              │
│                                  ↕                                        │
│   Tauri 2 + Rust                                                          │
│   ├── commands/video.rs                                                   │
│   ├── commands/export.rs                                                  │
│   ├── commands/game.rs                                                    │
│   ├── FFmpeg / FFprobe                                                   │
│   └── Mutex<GameState>                                                    │
│                                                                            │
└────────────────────────────────────────────────────────────────────────────┘
                                  ↕
                   Servidor WebSocket opcional
```

### Responsabilidades

**React:** administra los controles del editor, el archivo seleccionado, el recorte, los parámetros de exportación, el progreso y los logros.

**Tauri:** conecta la interfaz con Rust, muestra los diálogos nativos para seleccionar y guardar archivos y permite distribuir la aplicación como instalador.

**Rust:** obtiene los metadatos con FFprobe, procesa los efectos y exporta videos utilizando FFmpeg. También mantiene el estado compartido del juego protegido por un `Mutex`.

**Phaser:** ejecuta la física, los niveles, el personaje, los enemigos, las monedas, los power-ups y el HUD.

## Estructura del proyecto

```text
RustyBros/
├── src/
│   ├── components/
│   │   ├── EditorPanel.jsx
│   │   ├── Timeline.jsx
│   │   ├── EffectsPanel.jsx
│   │   ├── ExportPanel.jsx
│   │   └── GameCanvas.jsx
│   ├── game/
│   │   ├── Game.js
│   │   ├── entities/
│   │   │   ├── Player.js
│   │   │   ├── Enemy.js
│   │   │   └── Coin.js
│   │   └── scenes/
│   │       ├── LevelScene.js
│   │       ├── Level1.js
│   │       ├── Level2.js
│   │       ├── Level3.js
│   │       └── HudScene.js
│   ├── services/
│   │   ├── tauriBridge.js
│   │   └── sync.js
│   ├── App.jsx
│   ├── main.jsx
│   └── styles.css
├── src-tauri/
│   ├── capabilities/
│   │   └── default.json
│   ├── src/
│   │   ├── commands/
│   │   │   ├── mod.rs
│   │   │   ├── video.rs
│   │   │   ├── export.rs
│   │   │   └── game.rs
│   │   ├── game_state.rs
│   │   ├── lib.rs
│   │   └── main.rs
│   ├── Cargo.toml
│   ├── build.rs
│   └── tauri.conf.json
├── sync-server/
│   ├── package.json
│   └── server.js
├── docs/
│   ├── CAPTURAS.md
│   └── DEMO.md
├── index.html
├── package.json
├── pnpm-workspace.yaml
├── vite.config.js
├── run-rustybros.bat
├── run-web-preview.bat
├── run-sync-server.bat
└── build-windows.bat
```

## Requisitos previos

Para desarrollar en Windows se necesitan:

1. Node.js 20.19 o superior. El proyecto fue preparado para Node.js 24.
2. pnpm 11.
3. Rust mediante rustup, con la toolchain `stable-msvc`.
4. Microsoft C++ Build Tools con la carga **Desarrollo para el escritorio con C++**.
5. Microsoft Edge WebView2 Runtime.
6. FFmpeg y FFprobe disponibles en `PATH`.

Tauri utiliza WebView2 para mostrar la interfaz y las herramientas de compilación de C++ junto con Rust para generar la aplicación nativa.

### Instalar Rust

Descargá rustup desde el sitio oficial:

https://www.rust-lang.org/tools/install

Durante la instalación de Windows seleccioná la toolchain MSVC. Después abrí una CMD nueva y ejecutá:

```cmd
rustup default stable-msvc
rustc --version
cargo --version
```

La versión actual de `tauri-plugin-dialog` requiere Rust 1.94 o superior.

### Instalar C++ Build Tools

Descarga:

https://visualstudio.microsoft.com/visual-cpp-build-tools/

En el instalador seleccioná **Desarrollo para el escritorio con C++**.

### Instalar FFmpeg

Descarga las opciones para Windows desde la página oficial de FFmpeg:

https://ffmpeg.org/download.html

La página oficial enlaza compilaciones para Windows. Una vez instalado, agregá la carpeta `bin` de FFmpeg al `PATH` de Windows.

Comprobá desde CMD:

```cmd
ffmpeg -version
ffprobe -version
```

También se pueden definir rutas completas mediante las variables de entorno `FFMPEG_PATH` y `FFPROBE_PATH` si los ejecutables no están en `PATH`.

## Instalación

Abrí CMD en la carpeta del proyecto. Por ejemplo:

```cmd
cd /d "C:\Proyectos\RustyBros"
pnpm install
```

Este comando instala las dependencias del frontend y del servidor de sincronización del workspace.

## Ejecución

### Aplicación de escritorio

La forma principal de ejecutar RustyBros es con Tauri:

```cmd
cd /d "C:\Proyectos\RustyBros"
pnpm tauri dev
```

También podés iniciar el mismo proceso ejecutando `run-rustybros.bat` desde el Explorador de archivos o desde CMD.

La primera compilación de Rust puede tardar más porque Cargo descarga y compila las dependencias.

### Vista previa web

Para abrir la interfaz en el navegador:

```cmd
cd /d "C:\Proyectos\RustyBros"
pnpm dev
```

Abrí http://127.0.0.1:5173. En este modo se puede probar el juego Phaser y la vista previa del video. El procesamiento nativo de FFmpeg requiere iniciar la aplicación con Tauri.

## Procesamiento de video

### Importar

El botón **Importar video** abre el diálogo nativo de Tauri. Se admiten archivos MP4, MOV, AVI, MKV y WebM. FFprobe obtiene:

- Duración.
- Ancho y alto.
- Frecuencia de cuadros.
- Formato del contenedor.
- Tamaño del archivo.

### Recortar

El timeline contiene dos controles arrastrables: inicio y final. Estos valores se envían a Rust al exportar el video.

### Efectos

Los efectos disponibles son:

| Efecto | Filtro FFmpeg |
|---|---|
| Grayscale | `hue=s=0` |
| Sepia | `colorchannelmixer` |
| Blur | `boxblur` |
| Sharpen | `unsharp` |
| Pixelate | `scale` con interpolación `neighbor` |
| Glitch | `rgbashift` |

Cada efecto genera un nuevo archivo MP4 en la carpeta temporal del sistema, sin sobrescribir el archivo original.

### Exportar

La exportación permite seleccionar:

- Formato: MP4, WebM o GIF.
- Resolución: original, 1080p, 720p o 480p.
- FPS: 24, 30 o 60.
- Calidad: 40% a 100%.

Rust ejecuta FFmpeg y lee su salida `-progress pipe:1`. Los avances se emiten mediante el evento `video-progress` y actualizan la barra de progreso de React.

## Juego

El videojuego cuenta con tres niveles. Cada uno utiliza una configuración diferente de plataformas, monedas, enemigos y power-ups.

**Controles:**

- Flecha izquierda / A: moverse a la izquierda.
- Flecha derecha / D: moverse a la derecha.
- Espacio / Flecha arriba / W: saltar.
- También hay controles táctiles dentro del panel del juego.

La física se implementa con Arcade Physics de Phaser: gravedad, colisiones, velocidad, salto y detección de contacto con enemigos, monedas, power-ups y bandera final.

Al recoger monedas se suman puntos. Al derrotar enemigos saltando sobre ellos también se suman puntos. Los power-ups agregan una vida y puntos. Al completar cada nivel se desbloquea un logro.

## Comunicación y estado compartido

### Commands Rust

| Command | Función |
|---|---|
| `get_video_metadata` | Obtiene metadatos mediante FFprobe |
| `apply_video_effect` | Procesa un efecto sobre el video |
| `batch_apply_effects` | Procesa varios videos en paralelo mediante Rayon |
| `export_video` | Exporta y emite eventos de progreso |
| `get_game_state` | Devuelve el estado compartido |
| `update_game_state` | Actualiza el estado compartido |
| `reset_game_state` | Reinicia el progreso |

### Eventos

| Evento | Dirección | Uso |
|---|---|---|
| `video-progress` | Rust → React | Avance de exportación |
| `video-exported` | Rust → React | Resultado de exportación |
| `editor-reward` | Rust → Phaser | Recompensas por acciones del editor |
| `game-progress` | Rust → React | Estado y progreso del juego |
| `game-state` | Phaser → React/Rust | Cambios de puntuación, vidas, monedas y tiempo |
| `achievement` | Phaser → React | Logros al completar niveles |

`GameStateStore` contiene `Mutex<GameState>`. De esta manera los commands Rust consultan y actualizan el progreso mediante un estado protegido y compartido.

## Servidor de sincronización

El proyecto incluye un servidor Node.js con WebSocket y HTTP para compartir el estado del juego entre clientes.

Para ejecutarlo localmente, abrí otra CMD:

```cmd
cd /d "C:\Proyectos\RustyBros"
run-sync-server.bat
```

El servidor queda disponible en:

- Estado: http://localhost:8787/health
- API: http://localhost:8787/api/state
- WebSocket: ws://localhost:8787/sync

Para conectar la aplicación, copiá `.env.example` como `.env` y configurá:

```env
VITE_SYNC_SERVER_URL=http://localhost:8787
```

Reiniciá Vite/Tauri después de modificar `.env`.

El servicio también contiene `render.yaml` para configurar el despliegue del servidor en Render. La URL pública se configura en `VITE_SYNC_SERVER_URL`.

## Compilación e instalador

Para generar los instaladores de Windows:

```cmd
cd /d "C:\Proyectos\RustyBros"
pnpm tauri build
```

También podés ejecutar `build-windows.bat`.

Los instaladores se generan dentro de:

```text
src-tauri/target/release/bundle/msi/
src-tauri/target/release/bundle/nsis/
```

La configuración de Tauri genera paquetes MSI y NSIS. El instalador abre la misma ventana principal que incluye el editor y el juego Phaser.

## Comandos principales

| Comando | Uso |
|---|---|
| `pnpm install` | Instala las dependencias |
| `pnpm dev` | Inicia la vista previa web |
| `pnpm build` | Compila el frontend |
| `pnpm tauri dev` | Inicia la aplicación de escritorio |
| `pnpm tauri build` | Genera los instaladores |
| `pnpm --dir sync-server start` | Inicia el servidor de sincronización |

## Documentación y entrega

- `INFORME.md`: informe técnico con arquitectura, componentes, decisiones de diseño y procedimiento de validación.
- `docs/CAPTURAS.md`: lista de capturas recomendadas para documentar la ejecución real.
- `docs/DEMO.md`: guion para grabar el video demostrativo de 2 a 3 minutos solicitado en la actividad.

Para preparar la entrega, agregá las capturas reales dentro de `docs/capturas/`, grabá el video demostrativo y conservá el instalador generado en `src-tauri/target/release/bundle/`. El código fuente se versiona en Git sin incluir `node_modules`, `dist` ni `src-tauri/target`.
