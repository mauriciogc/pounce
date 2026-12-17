# Pounce! para desarrolladores

Cómo correrlo, publicarlo y qué hace cada archivo. Para conocer el juego, ve el [README](README.md).

## Correrlo

Es un sitio estático: HTML, CSS y JavaScript puro con módulos, sin paso de compilación ni dependencias. Three.js va dentro del proyecto (`vendor/`). Sírvelo con cualquier servidor local desde la carpeta del proyecto:

```bash
python3 -m http.server 5180    # http://localhost:5180
```

Los módulos no funcionan abriendo el archivo directo (`file://`). Para probar en el celular, abre la dirección de tu compu en la misma red Wi-Fi. El service worker no se registra en `localhost` ni en `192.168.*` (para probar siempre lo último); se prende en GitHub Pages.

## Publicarlo (GitHub Pages)

Sin build: se publica tal cual desde la raíz de `main` (Settings › Pages › Deploy from a branch › `main` / `/ (root)`). `.nojekyll` evita que GitHub procese los archivos. El `.gitignore` deja fuera las ideas, notas y herramientas: solo sube el juego, este archivo y el README.

## Sin internet

`manifest.webmanifest` + `sw.js` la vuelven instalable (en iPhone: Compartir › Agregar a inicio). El service worker guarda todo el juego al instalarse y después va primero a la red: si hay conexión toma la versión nueva, si no (o si tarda más de 4 s) sirve la copia guardada. **Si el juego carga un archivo nuevo, agrégalo a `CORE` en `sw.js`.**

## Estructura

| Archivo | Qué hace |
|---|---|
| `js/game.js` | El juego: escena, cámara, salto, puntos, piezas que entran una a una, tarjeta de fin |
| `js/cat.js` | El gato: esqueleto propio posado con números cada cuadro, pelajes |
| `js/props.js` | Las piezas (muebles), sus reacciones al caer y en qué orden entran |
| `js/nuevas.js` | La segunda tanda de piezas (sillón, pastel, tren, hamaca, olla exprés…) |
| `js/vivas.js` | Las piezas con vida y el registro de todas |
| `js/skin.js` | Detalle pintado en una sola textura por pieza (cajas redondeadas, pinceles) |
| `js/look.js` | El cel shading y el contorno |
| `js/cover.js` | La portada y las poses del gato |
| `js/album.js`, `js/thumbs.js`, `js/wardrobe.js`, `js/unlock.js` | El álbum, sus miniaturas, el ropero del gato y las reglas para ganar |
| `js/sound.js` | Sonidos hechos al momento con Web Audio |
| `js/lab.js`, `js/bot.js`, `css/lab.css` | Modo pruebas y bot de dificultad (se cargan solo en pruebas) |
| `css/game.css` | Todo el estilo |
| `icons/`, `manifest.webmanifest`, `sw.js` | App instalable que funciona sin internet |
| `vendor/` | Three.js r170 |

## Guardado

Todo vive en el `localStorage` del navegador, sin servidor. Las claves empiezan con `jump-`: `jump-best` (récord), `jump-best-x` (récord Experto), `jump-seen` (piezas vistas), `jump-muted` (sonido), `jump-coat` y `jump-acc` (look del gato), `jump-centres`, y las del modo pruebas (`jump-dev`, `jump-lab*`).
