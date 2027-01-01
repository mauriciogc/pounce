# Mecánicas

Español · [English](../en/MECHANICS.md)

Todo lo que tiene Pounce! y por qué está ahí. Para conocer el juego, ve el [README](../../README.md); cómo está programado, en [Desarrollo](DESARROLLO.md).

- [Las reglas detrás](#las-reglas-detrás)
- [Un salto, paso a paso](#un-salto-paso-a-paso)
- [Los puntos](#los-puntos)
- [Las piezas](#las-piezas)
- [Las piezas con vida](#las-piezas-con-vida)
- [Modo Experto](#modo-experto)
- [Lo que se gana](#lo-que-se-gana)
- [Pelajes](#pelajes)
- [Accesorios](#accesorios)
- [Poses](#poses)
- [Los sonidos](#los-sonidos)
- [Lo que se quitó](#lo-que-se-quitó)

## Las reglas detrás

- **Solo saltos.** Un dedo, una partida y otra vez. No hay misiones ni retos.
- **Todo se gana jugando.** Sin anuncios, sin compras y sin vidas.
- **Si se ve que cayó, cuenta.** Vale toda la cara de arriba de la pieza, también la orilla.
- **Perder no regaña.** El gato se marea, desaparece en una nube y sale tu puntaje.
- **El juego normal no se endurece.** Quien quiera algo más difícil tiene el modo Experto.
- **Lo importante son el gato y los objetos.** Por eso el piso es liso, de un solo color.

## Un salto, paso a paso

<table>
<tr><td width="280" align="center" valign="top"><img src="../img/juego-cargar.webp" alt="Cargar" width="250"><br><b>Cargar</b><br><sub>El gato se agacha mientras presionas</sub></td><td width="280" align="center" valign="top"><img src="../img/juego-saltar.webp" alt="Saltar" width="250"><br><b>Saltar</b><br><sub>Entre más cargaste, más lejos llega</sub></td><td width="280" align="center" valign="top"><img src="../img/juego-caer.webp" alt="Caer" width="250"><br><b>Caer</b><br><sub>Aros dorados si fue en el centro</sub></td></tr>
</table>

- **La siguiente pieza** sale a la izquierda o a la derecha, nunca igual a la que pisas. La distancia cambia en cada salto y crece un poco durante los primeros 50.
- **En la orilla** el gato se tambalea y mueve los brazos, pero se salva. Si le faltó muy poco, resbala; si pega de lado, rebota y cae.
- **Lo suave se hunde al caer, nunca al cargar.** *Por qué:* si la pieza se mueve mientras apuntas, estorba.

## Los puntos

<table>
<tr><td width="230" align="center"><img src="../img/juego-orilla.webp" alt="El gato en la orilla de una maleta" width="210"></td><td>

| Dónde cae | Puntos |
|---|---|
| **Centro** | 5 por cada centro seguido: 5, 10, 15, 20... |
| **Cerca** (la mitad de adentro) | 2 |
| **Orilla** | 1 |

Caer fuera del centro regresa el combo a cero.

*Por qué:* al principio todo valía casi lo mismo. Así, apuntar al centro siempre vale la pena, y perder el combo es lo que duele, no el salto.

</td></tr>
</table>

## Las piezas

Son 45: 28 que se quedan quietas y 17 con vida. Todo es lo que hay en una casa a medio mudar. El tamaño de varias cambia un poco cada vez, y casi todas reaccionan cuando caes.

<table>
<tr><td width="230" align="center"><img src="../img/juego-nueva.webp" alt="El aviso de una pieza nueva" width="210"></td><td><b>Entran una por una</b><br>La primera vez empiezas solo con la caja. Cada 3 piezas entra una nueva, con su aviso: una con vida por cada dos de las quietas. Las que ya conoces salen revueltas desde la tercera pieza de cada partida, menos las que giran, que esperan su turno.<br><br><i>Por qué:</i> Primero entraban según tus puntos y salían muchas juntas. Una a la vez da tiempo de conocerla.</td></tr>
</table>

<table>
<tr><td width="210" align="center" valign="top"><img src="../img/pieza-caja.webp" alt="Caja" width="190"><br><b>Caja</b><br><sub>Firme y ancha. Con ella empiezas</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-maleta.webp" alt="Maleta" width="190"><br><b>Maleta</b><br><sub>Con ruedas, cierre y calcomanías</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-libros.webp" alt="Libros" width="190"><br><b>Libros</b><br><sub>Cada pila trae otros títulos</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-cobijas.webp" alt="Cobijas dobladas" width="190"><br><b>Cobijas dobladas</b><br><sub>Se hunden un poco al caer</sub></td></tr>
<tr><td width="210" align="center" valign="top"><img src="../img/pieza-lavadora.webp" alt="Lavadora" width="190"><br><b>Lavadora</b><br><sub>La puerta se abre y adentro hay ropa</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-puff.webp" alt="Puf" width="190"><br><b>Puf</b><br><sub>Suave: se hunde y rebota</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-estufa.webp" alt="Estufa" width="190"><br><b>Estufa</b><br><sub>Se abre el horno, con pan adentro</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-canasta.webp" alt="Canasta de ropa" width="190"><br><b>Canasta de ropa</b><br><sub>La ropa se hunde; el cesto, no</sub></td></tr>
<tr><td width="210" align="center" valign="top"><img src="../img/pieza-microondas.webp" alt="Microondas" width="190"><br><b>Microondas</b><br><sub>Se abre: hay una sopa calentándose</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-bolsa.webp" alt="Bolsa del mandado" width="190"><br><b>Bolsa del mandado</b><br><sub>A cuadros y bien cerrada</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-tele.webp" alt="Tele de bulto" width="190"><br><b>Tele de bulto</b><br><sub>Se prende al pisarla y se apaga al irte</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-frigobar.webp" alt="Frigobar" width="190"><br><b>Frigobar</b><br><sub>El congelador avienta hielos</sub></td></tr>
<tr><td width="210" align="center" valign="top"><img src="../img/pieza-torre.webp" alt="Torre de cajas" width="190"><br><b>Torre de cajas</b><br><sub>Dos cajas, una sobre otra</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-olla.webp" alt="Olla de barro" width="190"><br><b>Olla de barro</b><br><sub>Redonda: cuidado con la orilla</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-tapete.webp" alt="Tapete enrollado" width="190"><br><b>Tapete enrollado</b><br><sub>Enrollado: arriba es curvo</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-sillas.webp" alt="Sillas apiladas" width="190"><br><b>Sillas apiladas</b><br><sub>De plástico, con la etiqueta del precio</sub></td></tr>
<tr><td width="210" align="center" valign="top"><img src="../img/pieza-banco.webp" alt="Banco alto" width="190"><br><b>Banco alto</b><br><sub>De asiento chico: la difícil</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-baul.webp" alt="Baúl de juguetes" width="190"><br><b>Baúl de juguetes</b><br><sub>Largo y bajito: de los fáciles</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-sillon.webp" alt="Sillón de la abuela" width="190"><br><b>Sillón de la abuela</b><br><sub>El cojín se hunde un poquito</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-papel.webp" alt="Papel de baño" width="190"><br><b>Papel de baño</b><br><sub>Doce rollos, suavecito</sub></td></tr>
<tr><td width="210" align="center" valign="top"><img src="../img/pieza-galletas.webp" alt="Lata de galletas" width="190"><br><b>Lata de galletas</b><br><sub>La lata donde se guardan los hilos</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-buro.webp" alt="Buró con lámpara" width="190"><br><b>Buró con lámpara</b><br><sub>Se abre el cajón y tiembla la lámpara</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-cubeta.webp" alt="Cubeta volteada" width="190"><br><b>Cubeta volteada</b><br><sub>Se arrastra y casi se voltea</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-pastel.webp" alt="Pastel de tres pisos" width="190"><br><b>Pastel de tres pisos</b><br><sub>Cae entre las velitas</sub></td></tr>
<tr><td width="210" align="center" valign="top"><img src="../img/pieza-rascador.webp" alt="Rascador" width="190"><br><b>Rascador</b><br><sub>Si te quedas, se acuesta a jugar</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-pecera.webp" alt="Pecera con tabla" width="190"><br><b>Pecera con tabla</b><br><sub>Si te caes de la orilla, te llevas la tabla</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-platos.webp" alt="Pila de platos" width="190"><br><b>Pila de platos</b><br><sub>Chica y chueca: se sale un plato</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-garrafon.webp" alt="Garrafón de agua" width="190"><br><b>Garrafón de agua</b><br><sub>Solo en Experto</sub></td></tr>
</table>

## Las piezas con vida

Hacen algo en cuanto caes. Sale una cada 3 o 4 de las quietas, y la última que descubriste sale más seguido.

<table>
<tr><td width="280" align="center" valign="top"><img src="../img/pieza-almohada.webp" alt="Cojín de piso" width="260"><br><b>Cojín de piso</b><br><sub>Si caes cerca del centro, te acomoda y cuenta como centro</sub></td><td width="280" align="center" valign="top"><img src="../img/pieza-gelatina.webp" alt="Gelatina" width="260"><br><b>Gelatina</b><br><sub>Te rebota sola al centro de la siguiente</sub></td><td width="280" align="center" valign="top"><img src="../img/pieza-fragil.webp" alt="Caja frágil" width="260"><br><b>Caja frágil</b><br><sub>La cinta se despega en 2.6 segundos. Si sigues ahí, caes adentro</sub></td></tr>
<tr><td width="280" align="center" valign="top"><img src="../img/pieza-libro.webp" alt="Recetario gigante" width="260"><br><b>Recetario gigante</b><br><sub>Da tres jalones y a los 2.5 segundos se cierra y te avienta</sub></td><td width="280" align="center" valign="top"><img src="../img/pieza-hielo.webp" alt="Bloque de hielo" width="260"><br><b>Bloque de hielo</b><br><sub>Resbalas hacia adelante; puedes cargar mientras tanto</sub></td><td width="280" align="center" valign="top"><img src="../img/pieza-globo.webp" alt="Caja con globos" width="260"><br><b>Caja con globos</b><br><sub>Sube, y desde arriba llegas más lejos. Hasta que revientan</sub></td></tr>
<tr><td width="280" align="center" valign="top"><img src="../img/pieza-ventilador.webp" alt="Ventilador de piso" width="260"><br><b>Ventilador de piso</b><br><sub>Flotas, y el salto llega 20 % más lejos</sub></td><td width="280" align="center" valign="top"><img src="../img/pieza-tostador.webp" alt="Tostador" width="260"><br><b>Tostador</b><br><sub>Salta el pan y te lanza al centro de la siguiente</sub></td><td width="280" align="center" valign="top"><img src="../img/pieza-sorpresa.webp" alt="Caja sorpresa" width="260"><br><b>Caja sorpresa</b><br><sub>La manivela gira sola y el resorte te lanza al centro de la siguiente</sub></td></tr>
<tr><td width="280" align="center" valign="top"><img src="../img/pieza-hamaca.webp" alt="Hamaca" width="260"><br><b>Hamaca</b><br><sub>Te columpia: saltas desde donde vaya</sub></td><td width="280" align="center" valign="top"><img src="../img/pieza-estambre.webp" alt="Bola de estambre" width="260"><br><b>Bola de estambre</b><br><sub>Rueda contigo hacia la siguiente</sub></td><td width="280" align="center" valign="top"><img src="../img/pieza-presion.webp" alt="Olla exprés" width="260"><br><b>Olla exprés</b><br><sub>Cada vapor te da un saltito; al tercero, fuera</sub></td></tr>
<tr><td width="280" align="center" valign="top"><img src="../img/pieza-despertador.webp" alt="Despertador" width="260"><br><b>Despertador</b><br><sub>Suena, brinca y te avienta de lado</sub></td><td width="280" align="center" valign="top"><img src="../img/pieza-tren.webp" alt="Vagón de tren" width="260"><br><b>Vagón de tren</b><br><sub>Va y viene: suelta del lado bueno</sub></td><td width="280" align="center" valign="top"><img src="../img/pieza-charola.webp" alt="Mesa con charola giratoria" width="260"><br><b>Mesa con charola giratoria</b><br><sub>Gira contigo y se para al presionar: saltas hacia donde miras</sub></td></tr>
<tr><td width="280" align="center" valign="top"><img src="../img/pieza-silla.webp" alt="Silla de oficina" width="260"><br><b>Silla de oficina</b><br><sub>Igual: presiona cuando mires a la siguiente</sub></td><td width="280" align="center" valign="top"><img src="../img/pieza-aspiradora.webp" alt="Aspiradora robot" width="260"><br><b>Aspiradora robot</b><br><sub>Da vueltas en su lugar; también hay que apuntar</sub></td></tr>
</table>

- **La caja frágil y el libro no te esperan:** siguen aunque estés cargando. *Por qué:* al probarlo sí daba tiempo, y la prisa es lo divertido.
- **Las que te lanzan, te lanzan bien.** La gelatina, el tostador y la caja sorpresa siempre te dejan en el centro de la siguiente. *Por qué:* un salto que no hiciste tú no debe hacerte perder.
- **Las que giran salen al último:** la charola, la silla y la aspiradora. *Por qué:* son las más difíciles, porque también hay que apuntar.

## Modo Experto

<table>
<tr><td width="230" align="center"><img src="../img/juego-experto.webp" alt="El modo Experto, de tarde" width="210"></td><td>Se abre con un récord de 500 y se elige en la portada. Tiene su propio récord, sus propios premios y otro color de piso, para que siempre sepas en cuál estás.<br><br>

- Piezas más chicas, al 78 % de su tamaño, y 30 % más lejos
- El centro es más chico y vale el doble: 10, 20, 30...
- Todas las piezas quietas pueden salir desde el principio
- Las piezas con vida entran desde la 10, una de cada 3, y se mueven 30 % más rápido
- Sale una pieza que el normal no tiene: el garrafón de agua

*Por qué:* La idea del juego normal es divertirse y juntar puntos. El que quiera sufrir, que lo prenda.

</td></tr>
</table>

## Lo que se gana

<table>
<tr><td width="280" align="center" valign="top"><img src="../img/juego-fin.webp" alt="Al terminar" width="250"><br><b>Al terminar</b><br><sub>Tu puntaje, tu mejor combo y lo que ganaste</sub></td><td width="280" align="center" valign="top"><img src="../img/juego-album.webp" alt="Álbum" width="250"><br><b>Álbum</b><br><sub>Una pieza es tuya cuando caes en su centro</sub></td><td width="280" align="center" valign="top"><img src="../img/juego-gato.webp" alt="Tu gato" width="250"><br><b>Tu gato</b><br><sub>Lo vistes y lo giras con el dedo</sub></td></tr>
</table>

Cada premio se gana de una de estas formas:

| | Cómo |
|---|---|
| **Récord** | Llegar a esos puntos en una partida del modo normal |
| **Centros** | Los de todas tus partidas, en cualquier modo, sumados |
| **Una pieza** | Caer en su centro. Se pegan al álbum dos por partida, máximo |
| **Récord Experto** | Llegar a esos puntos en Experto |

*Por qué:* con una sola forma, quien no rompe su récord no gana nada. Así, hasta una partida corta suma. Y los premios van con su pieza: el gorro de chef con el recetario, las alitas con los globos.

## Pelajes

Son 20. El Lila es el de siempre.

<table>
<tr><td width="170" align="center" valign="top"><img src="../img/pelaje-lila.webp" alt="Lila" width="150"><br><b>Lila</b><br><sub>Tuyo desde el principio</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-atigrado.webp" alt="Naranja atigrado" width="150"><br><b>Naranja atigrado</b><br><sub>Récord de 300</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-gris.webp" alt="Gris perla" width="150"><br><b>Gris perla</b><br><sub>100 centros</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-menta.webp" alt="Menta" width="150"><br><b>Menta</b><br><sub>Centro de: Frigobar</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-rosa.webp" alt="Rosa algodón" width="150"><br><b>Rosa algodón</b><br><sub>Récord de 1,500</sub></td></tr>
<tr><td width="170" align="center" valign="top"><img src="../img/pelaje-cafe.webp" alt="Atigrado café" width="150"><br><b>Atigrado café</b><br><sub>300 centros</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-esmoquin.webp" alt="Esmoquin" width="150"><br><b>Esmoquin</b><br><sub>Récord de 4,000</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-noche.webp" alt="Noche" width="150"><br><b>Noche</b><br><sub>Centro de: Cobijas dobladas</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-tigre.webp" alt="Tigre" width="150"><br><b>Tigre</b><br><sub>Récord de 5,000</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-vaquita.webp" alt="Vaquita" width="150"><br><b>Vaquita</b><br><sub>500 centros</sub></td></tr>
<tr><td width="170" align="center" valign="top"><img src="../img/pelaje-calico.webp" alt="Calicó" width="150"><br><b>Calicó</b><br><sub>Centro de: Sillón de la abuela</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-puntas.webp" alt="Puntas chocolate" width="150"><br><b>Puntas chocolate</b><br><sub>Récord de 7,500</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-carey.webp" alt="Carey" width="150"><br><b>Carey</b><br><sub>Centro de: Rascador</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-nevado.webp" alt="Nevado" width="150"><br><b>Nevado</b><br><sub>1,000 centros</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-atardecer.webp" alt="Atardecer" width="150"><br><b>Atardecer</b><br><sub>Centro de: Hamaca</sub></td></tr>
<tr><td width="170" align="center" valign="top"><img src="../img/pelaje-galaxia.webp" alt="Galaxia" width="150"><br><b>Galaxia</b><br><sub>Récord de 10,000</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-arcoiris.webp" alt="Arcoíris" width="150"><br><b>Arcoíris</b><br><sub>1,500 centros</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-dorado.webp" alt="Dorado" width="150"><br><b>Dorado</b><br><sub>Récord de 15,000</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-brasa.webp" alt="Brasa" width="150"><br><b>Brasa</b><br><sub>Récord Experto de 200</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-eclipse.webp" alt="Eclipse" width="150"><br><b>Eclipse</b><br><sub>Récord Experto de 600</sub></td></tr>
</table>

## Accesorios

Son 18. El gato lleva uno en cada lugar a la vez: cabeza, ojos, hocico, pecho y espalda. La bufanda nunca se la quita.

<table>
<tr><td width="170" align="center" valign="top"><img src="../img/accesorio-gorrito.webp" alt="Gorrito tejido" width="150"><br><b>Gorrito tejido</b><br><sub>25 centros</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-palma.webp" alt="Sombrero de palma" width="150"><br><b>Sombrero de palma</b><br><sub>50 centros</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-corazon.webp" alt="Lentes de corazón" width="150"><br><b>Lentes de corazón</b><br><sub>80 centros</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-lentes.webp" alt="Lentes redondos" width="150"><br><b>Lentes redondos</b><br><sub>120 centros</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-gorra.webp" alt="Gorra" width="150"><br><b>Gorra</b><br><sub>Récord de 800</sub></td></tr>
<tr><td width="170" align="center" valign="top"><img src="../img/accesorio-bigote.webp" alt="Bigote" width="150"><br><b>Bigote</b><br><sub>200 centros</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-delantal.webp" alt="Delantal" width="150"><br><b>Delantal</b><br><sub>Centro de: Estufa</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-chef.webp" alt="Gorro de chef" width="150"><br><b>Gorro de chef</b><br><sub>Centro de: Recetario gigante</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-oscuros.webp" alt="Lentes oscuros" width="150"><br><b>Lentes oscuros</b><br><sub>Récord de 1,500</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-mochila.webp" alt="Mochilita del mandado" width="150"><br><b>Mochilita del mandado</b><br><sub>Centro de: Bolsa del mandado</sub></td></tr>
<tr><td width="170" align="center" valign="top"><img src="../img/accesorio-fiesta.webp" alt="Gorrito de fiesta" width="150"><br><b>Gorrito de fiesta</b><br><sub>Centro de: Gelatina</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-tortuga.webp" alt="Mochila de tortuga" width="150"><br><b>Mochila de tortuga</b><br><sub>350 centros</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-corona.webp" alt="Corona de papel" width="150"><br><b>Corona de papel</b><br><sub>Récord de 4,000</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-medalla.webp" alt="Medalla de oro" width="150"><br><b>Medalla de oro</b><br><sub>Récord de 2,500</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-capa.webp" alt="Capa" width="150"><br><b>Capa</b><br><sub>Centro de: Silla de oficina</sub></td></tr>
<tr><td width="170" align="center" valign="top"><img src="../img/accesorio-ninja.webp" alt="Banda ninja" width="150"><br><b>Banda ninja</b><br><sub>Récord Experto de 100</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-piloto.webp" alt="Visor de piloto" width="150"><br><b>Visor de piloto</b><br><sub>Récord Experto de 300</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-alas.webp" alt="Alitas" width="150"><br><b>Alitas</b><br><sub>Centro de: Caja con globos</sub></td></tr>
</table>

## Poses

<table>
<tr><td width="230" align="center"><img src="../img/juego-portada.webp" alt="La portada, con el gato en La siesta" width="210"></td><td>Son 16. Cada vez que abres el juego, el gato te recibe en una de las que has ganado.<br><br>Si lo dejas quieto 3 o 4 minutos a media partida, también se pone a hacer una.</td></tr>
</table>

<table>
<tr><td width="210" align="center" valign="top"><img src="../img/pose-caja.webp" alt="Sentado en la caja" width="190"><br><b>Sentado en la caja</b><br><sub>Tuyo desde el principio</sub></td><td width="210" align="center" valign="top"><img src="../img/pose-siesta.webp" alt="La siesta" width="190"><br><b>La siesta</b><br><sub>Tuyo desde el principio</sub></td><td width="210" align="center" valign="top"><img src="../img/pose-lavar.webp" alt="Lavándose la cara" width="190"><br><b>Lavándose la cara</b><br><sub>Récord de 150</sub></td><td width="210" align="center" valign="top"><img src="../img/pose-estira.webp" alt="Estirándose" width="190"><br><b>Estirándose</b><br><sub>Récord de 450</sub></td></tr>
<tr><td width="210" align="center" valign="top"><img src="../img/pose-mariposa.webp" alt="La mariposa" width="190"><br><b>La mariposa</b><br><sub>Récord de 1,200</sub></td><td width="210" align="center" valign="top"><img src="../img/pose-cola.webp" alt="Su cola" width="190"><br><b>Su cola</b><br><sub>Récord de 2,000</sub></td><td width="210" align="center" valign="top"><img src="../img/pose-bostezo.webp" alt="El bostezo" width="190"><br><b>El bostezo</b><br><sub>100 centros</sub></td><td width="210" align="center" valign="top"><img src="../img/pose-digno.webp" alt="Muy digno" width="190"><br><b>Muy digno</b><br><sub>250 centros</sub></td></tr>
<tr><td width="210" align="center" valign="top"><img src="../img/pose-estambre.webp" alt="La bola de estambre" width="190"><br><b>La bola de estambre</b><br><sub>500 centros</sub></td><td width="210" align="center" valign="top"><img src="../img/pose-pan.webp" alt="El pan" width="190"><br><b>El pan</b><br><sub>Centro de: Canasta de ropa</sub></td><td width="210" align="center" valign="top"><img src="../img/pose-amasar.webp" alt="Amasando" width="190"><br><b>Amasando</b><br><sub>Centro de: Cojín de piso</sub></td><td width="210" align="center" valign="top"><img src="../img/pose-luz.webp" alt="El puntito de luz" width="190"><br><b>El puntito de luz</b><br><sub>Centro de: Tele de bulto</sub></td></tr>
<tr><td width="210" align="center" valign="top"><img src="../img/pose-vista.webp" alt="Viendo lejos" width="190"><br><b>Viendo lejos</b><br><sub>Centro de: Torre de cajas</sub></td><td width="210" align="center" valign="top"><img src="../img/pose-sacude.webp" alt="Sacudiéndose" width="190"><br><b>Sacudiéndose</b><br><sub>Centro de: Bloque de hielo</sub></td><td width="210" align="center" valign="top"><img src="../img/pose-reverencia.webp" alt="La reverencia" width="190"><br><b>La reverencia</b><br><sub>Récord Experto de 400</sub></td><td width="210" align="center" valign="top"><img src="../img/pose-trofeo.webp" alt="En el garrafón" width="190"><br><b>En el garrafón</b><br><sub>Récord Experto de 800</sub></td></tr>
</table>

## Los sonidos

No hay un solo archivo de audio: todo se arma al momento.

- **Al cargar, ronronea,** y al saltar suelta un «mrrp».
- **Cada centro seguido suena una nota más arriba,** en marimba. El combo se oye sin ver el marcador.
- **La caída suena a lo que pisas:** cartón, metal, madera, tela, plástico, loza o pastel.
- **En los celulares que lo permiten,** la caída también vibra.

## Lo que se quitó

| | Por qué se fue |
|---|---|
| Que las piezas se aplastaran al cargar | No se sentía bien. Ahora solo se dobla el gato |
| El mercado y la calle, con sus propias piezas | Mejor una casa bien hecha que tres lugares a medias |
| Pisos dibujados y decoración | Distraían del gato y de los objetos |
| Que el gato volteara a verte en cada salto | Él mira a donde va |
| La aspiradora que paseaba por el piso | Ahora gira en su lugar y se frena cuando presionas |
| La caja abierta, donde el gato se metía | No convenció |
| El moño y otros cuatro accesorios | No le quedaban |
| Retos, libreta del gato y aventura con metas | Se pensaron y no se hicieron: aquí solo se salta |
