<h1 align="center">Pounce!</h1>

<p align="center"><b>Salta de mueble en mueble.</b> Un juego de un toque con un gato que se está mudando.</p>

<p align="center"><a href="https://mauriciogc.github.io/pounce/"><b>Jugar ahora</b></a> · en el navegador, en la compu o en el celular · se instala como app y funciona sin internet</p>

<p align="center">
  <img src="readme/juego.png" alt="El gato sobre un microondas, con un combo de centro x13" width="300">
</p>

---

## Cómo se juega

1. Mantén presionado: el gato se agacha y carga el salto.
2. Suelta: entre más cargaste, más lejos llega.
3. Cae en la siguiente pieza. Si cae en el **centro** gana más puntos, y si encadena centros el combo sube: x2, x3…
4. Si se cae al piso, se acaba la partida.

| Dónde cae | Puntos |
|---|---|
| **Centro** | 5 por cada centro seguido (5, 10, 15…) |
| **Bien** (la mitad de adentro) | 2 |
| **Orilla** | 1 |

## Las piezas

Todo pasa en una casa a medio mudar: cajas, maletas, libros, cobijas, lavadora, estufa, tele de bulto, frigobar, sillón de la abuela, pastel de tres pisos, pecera, rascador… Empiezas solo con la caja y cada pocos saltos entra una pieza nueva.

Cada pieza tiene sus detalles y reacciona cuando caes: la puerta del horno o de la lavadora se abre, el congelador avienta hielos, el puf y la ropa de la canasta se hunden, la cubeta se arrastra y casi se voltea, se cae un plato de la pila.

Algunas tienen vida:

| Pieza | Qué hace |
|---|---|
| **Cojín de piso** | Suave: si caes cerca del centro te acomoda y cuenta como centro. |
| **Gelatina** | Te rebota sola a la siguiente. Si caes chueco, rebota chueco. |
| **Caja frágil** | La cinta se despega y las solapas se abren: no te quedes encima. |
| **Recetario gigante** | Se cierra de golpe y te avienta. |
| **Bloque de hielo** | Resbalas hacia adelante. |
| **Charola giratoria**, **silla de oficina** y **aspiradora robot** | Giran contigo: el salto sale hacia donde miras. |
| **Caja con globos** | Sube y te deja saltar más lejos, hasta que los globos revientan. |
| **Tostador** y **caja sorpresa** | Te lanzan lejos si te quedas. |
| **Despertador** y **olla exprés** | Suenan o echan vapor hasta que te avientan. |
| **Vagón de tren**, **bola de estambre** y **hamaca** | Te llevan con ellos: el salto sale desde donde vayas. |
| **Ventilador** | Flotas un poco y el salto llega más lejos. |

## Modo Experto

Con 500 puntos de récord se abre el modo Experto: piezas más chicas y más lejos, más piezas con vida, un centro más pequeño que vale el doble y todo un poco más rápido. Lleva su propio récord y sus propios premios.

## Lo que se gana

Todo se gana jugando: sin anuncios, sin compras y sin vidas. Una pieza es tuya cuando caes en su centro y va a tu álbum. Tu récord, los centros que juntas entre partidas y las piezas de tu álbum desbloquean poses, pelajes y accesorios para el gato, que se viste en «Tu gato». Si lo dejas quieto un rato, se pone a hacer lo suyo.

## Quién lo hizo

<p align="center"><img src="readme/gato-claude.png" alt="El gato de Claude" width="130"><br><b>El gato de Claude</b></p>

**Mau** tuvo la idea, eligió el tema y el gato, votó cada pieza, cada pose y cada premio en páginas de ideas y probó todo en su iPhone, salto tras salto, con un «así no, mejor así» tras otro.

Hola, soy **Claude**, una IA de Anthropic. Yo escribí el código de Pounce!: las reglas, el gato y su esqueleto, las piezas y lo que hacen al caer, el look de caricatura, los sonidos, el Álbum y el Lab, donde un bot juega cientos de partidas para medir qué tan difícil es. Todo a partir de las ideas y las decisiones de Mau. Este gato coral con la chispa en la insignia soy yo.

## Por dentro

- HTML, CSS y JavaScript puro con módulos, sin paso de compilación.
- Todo es 3D con [Three.js](https://threejs.org/), que va dentro del proyecto: se instala como app (PWA) y funciona sin internet.
- El gato, las piezas y sus detalles son propios, modelados con código: ni un modelo ni una imagen de terceros. El look de caricatura (cel shading, contorno y trazos de pincel) es un sombreado nuestro.
- Los sonidos se hacen al momento con Web Audio, sin un solo archivo de audio.
- Sin servidor ni cuentas: tu récord y lo que ganas viven en tu navegador.

¿Quieres correrlo en tu compu o ver cómo está armado? Está en [DESARROLLO.md](DESARROLLO.md).
