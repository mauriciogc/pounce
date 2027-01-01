# Desarrollo

Español · [English](../en/DEVELOPMENT.md)

Cómo correr Pounce!, publicarlo, cómo está hecho y qué hace cada archivo. Para conocer el juego, ve el [README](../../README.md); sus piezas y premios, en [Mecánicas](MECANICAS.md).

## Correrlo

No hay nada que instalar ni que armar. Baja el proyecto y sírvelo con cualquier servidor local desde su carpeta:

```sh
python3 -m http.server 5180
```

Abre http://localhost:5180. Abrir `index.html` directo no funciona: el navegador no deja cargar módulos desde un archivo suelto.

Para probarlo en el celular, entra desde la misma red Wi-Fi a la dirección de tu compu, por ejemplo `http://192.168.1.20:5180`.

## Publicarlo

Se publica tal cual en GitHub Pages: cada push a `main` lo actualiza solo. En tu copia del repo, actívalo una vez en Settings › Pages › Deploy from a branch › `main`, carpeta `/ (root)`.

## Cómo está pensado

- **JavaScript puro, con módulos.** El navegador lee los mismos archivos que ves aquí.
- **Cada partida sale de una semilla.** De ella salen qué pieza sigue, hacia dónde, a qué distancia y de qué tamaño. Con la misma semilla y el mismo avance, sale el mismo recorrido.
- **El gato no tiene animaciones grabadas.** En cada cuadro se acomoda con unos cuantos números: qué tan agachado, los brazos, la cola. Los pies se plantan solos en el piso.
- **Las piezas son un objeto con medidas:** su altura, dónde se puede caer y cuánto espacio ocupa. Las que tienen vida agregan qué hacen al caer y en cada cuadro.
- **El detalle va pintado, no modelado.** Cada pieza lleva sus letreros, rayones y costuras en una sola imagen que se pinta con código. Se ve más sin dibujar más.
- **Todo se modela con código.** No hay modelos ni imágenes de terceros.
- **Si el teléfono no aguanta, baja la calidad sola:** primero las sombras, luego la nitidez.

## Agregar una pieza

1. Haz su función en `js/nuevas.js`: regresa el modelo (`g`), su altura (`h`), dónde se puede caer (`hit`) y de qué suena (`mat`). Si hace algo al caer, va en `land()`; si se mueve, en `tick(dt)`.
2. Agrégala a la lista `NUEVAS`, al final de ese archivo.
3. Dale nombre en `js/vivas.js`: en `NEW_PLAIN` si se queda quieta, en `NEW_LIVE` si tiene vida.
4. Escribe su línea para el Álbum en `ABOUT`, en `js/album.js`.

## El Lab

Al terminar una partida, toca 8 veces el número de puntos. Sale un rincón para probar: empezar más adelante, ver una pieza, repetir una semilla, ver todos los premios o poner a jugar al bot. Lleva su propio avance, aparte del tuyo.

## Sin internet

`sw.js` guarda todo el juego la primera vez que se abre. Después busca primero la versión nueva; si no hay red, o tarda más de 4 segundos, abre la guardada. **Si agregas un archivo que el juego carga, ponlo en la lista `CORE` de `sw.js`.**

En `localhost` y en direcciones `192.168.*` no se activa, para que siempre veas tus últimos cambios.

## Qué se guarda

Todo vive en el `localStorage` del navegador, sin servidor ni cuentas, en claves que empiezan con `jump-` (el primer nombre del juego).

| Clave | Qué guarda |
|---|---|
| `jump-best`, `jump-best-x` | El récord normal y el de Experto |
| `jump-centres` | Los centros de todas tus partidas |
| `jump-seen`, `jump-pieces` | Las piezas que has visto y las de tu álbum |
| `jump-coat`, `jump-acc` | Lo que lleva puesto el gato |
| `jump-mode`, `jump-muted` | El modo y el sonido |
| `jump-log` | Las últimas 20 partidas, salto por salto, para el Lab |
| `jump-test:*`, `jump-lab*`, `jump-dev` | El Lab y su avance aparte |

## Los archivos

### Juego

| Archivo | Qué hace |
|---|---|
| `index.html`, `css/game.css` | La página y todo el estilo |
| `js/game.js` | El juego: la escena, la cámara, el salto, los puntos, qué pieza sigue y la tarjeta del final |
| `js/cover.js` | Las poses del gato, en la portada y en la espera larga |
| `js/sound.js` | Los sonidos, hechos con Web Audio |

### El gato y los objetos

| Archivo | Qué hace |
|---|---|
| `js/cat.js` | El gato: un esqueleto propio que se acomoda con números en cada cuadro, y sus pelajes |
| `js/wardrobe.js` | Los accesorios, dónde va cada uno y cómo se gana |
| `js/props.js` | Las primeras piezas, sus reacciones y en qué orden entran |
| `js/vivas.js` | Las primeras ocho piezas con vida y el registro de todas |
| `js/nuevas.js` | Las 19 piezas que llegaron después: sillón, pastel, tren, hamaca... |
| `js/skin.js` | El detalle pintado de cada pieza: letreros, rayones, costuras |
| `js/look.js` | El sombreado de caricatura y el contorno |

### Lo que se gana

| Archivo | Qué hace |
|---|---|
| `js/unlock.js` | Las reglas para ganar cada premio |
| `js/album.js` | Las pantallas de Álbum y Tu gato |
| `js/thumbs.js` | Sus miniaturas, dibujadas con los modelos del juego |

### Pruebas

| Archivo | Qué hace |
|---|---|
| `js/lab.js`, `css/lab.css` | El Lab. Solo se carga si lo prendes |
| `js/bot.js` | El bot que juega cientos de partidas para medir la dificultad |

### Lo demás

| Archivo | Qué hace |
|---|---|
| `sw.js`, `manifest.webmanifest`, `icons/` | Que se instale y abra sin internet |
| `vendor/`, `fonts/` | Three.js r170 y la letra Baloo 2, dentro del proyecto |
| `.nojekyll` | Que GitHub publique los archivos sin tocarlos |
