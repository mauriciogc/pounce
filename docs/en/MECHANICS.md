# Mechanics

[Español](../es/MECANICAS.md) · English

Everything in Pounce! and why it's there. To get to know the game, see the [README](README.md); how it is programmed, in [Development](DEVELOPMENT.md). The game is in Spanish; here the names are translated.

- [The rules behind it](#the-rules-behind-it)
- [A jump, step by step](#a-jump-step-by-step)
- [The points](#the-points)
- [The pieces](#the-pieces)
- [The living pieces](#the-living-pieces)
- [Expert mode](#expert-mode)
- [What you can win](#what-you-can-win)
- [Coats](#coats)
- [Accessories](#accessories)
- [Poses](#poses)
- [The sounds](#the-sounds)
- [What was removed](#what-was-removed)

## The rules behind it

- **Just jumps.** One finger, one game, and again. There are no missions or challenges.
- **Everything is won by playing.** No ads, no purchases and no lives.
- **If it looks like it landed, it counts.** The whole top of the piece is good, the edge included.
- **Losing doesn't scold you.** The cat gets dizzy, disappears in a puff and you see your score.
- **The normal game never gets harder.** Whoever wants a challenge has Expert mode.
- **What matters is the cat and the objects.** That is why the floor is plain, a single colour.

## A jump, step by step

<table>
<tr><td width="280" align="center" valign="top"><img src="../img/juego-cargar.webp" alt="Charge" width="250"><br><b>Charge</b><br><sub>The cat crouches while you hold</sub></td><td width="280" align="center" valign="top"><img src="../img/juego-saltar.webp" alt="Jump" width="250"><br><b>Jump</b><br><sub>The longer the charge, the further it goes</sub></td><td width="280" align="center" valign="top"><img src="../img/juego-caer.webp" alt="Land" width="250"><br><b>Land</b><br><sub>Golden rings if it was in the middle</sub></td></tr>
</table>

- **The next piece** comes up on the left or on the right, never the same as the one you are on. The distance changes with every jump and grows a little over the first 50.
- **At the edge** the cat wobbles and waves its arms, but it is safe. If it just missed, it slips; if it hits the side, it bounces off and falls.
- **Soft things sink when you land, never while you charge.** *Why:* if the piece moves while you aim, it gets in the way.

## The points

<table>
<tr><td width="230" align="center"><img src="../img/juego-orilla.webp" alt="The cat at the edge of a suitcase" width="210"></td><td>

| Where it lands | Points |
|---|---|
| **Centre** | 5 for each centre in a row: 5, 10, 15, 20... |
| **Close** (the inner half) | 2 |
| **Edge** | 1 |

Landing outside the centre takes the combo back to zero.

*Why:* at first everything was worth almost the same. This way aiming for the middle is always worth it, and what hurts is losing the combo, not the jump.

</td></tr>
</table>

## The pieces

There are 45: 28 that keep still and 17 living ones. It is all what you find in a house halfway through a move. The size of several changes a little each time, and almost all of them react when you land.

<table>
<tr><td width="230" align="center"><img src="../img/juego-nueva.webp" alt="The note for a new piece" width="210"></td><td><b>They come in one by one</b><br>The first time, you start with just the box. Every 3 pieces a new one comes in, with its note: one living piece for every two still ones. The ones you already know are in the mix from the third piece of each game, except those that spin, which wait their turn.<br><br><i>Why:</i> They used to come in by score and many showed up at once. One at a time lets you get to know it.</td></tr>
</table>

<table>
<tr><td width="210" align="center" valign="top"><img src="../img/pieza-caja.webp" alt="Box" width="190"><br><b>Box</b><br><sub>Firm and wide. You start on it</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-maleta.webp" alt="Suitcase" width="190"><br><b>Suitcase</b><br><sub>With wheels, a zip and stickers</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-libros.webp" alt="Books" width="190"><br><b>Books</b><br><sub>Each pile has different titles</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-cobijas.webp" alt="Folded blankets" width="190"><br><b>Folded blankets</b><br><sub>They sink a little when you land</sub></td></tr>
<tr><td width="210" align="center" valign="top"><img src="../img/pieza-lavadora.webp" alt="Washing machine" width="190"><br><b>Washing machine</b><br><sub>The door opens, and there are clothes inside</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-puff.webp" alt="Pouf" width="190"><br><b>Pouf</b><br><sub>Soft: it sinks and springs back</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-estufa.webp" alt="Stove" width="190"><br><b>Stove</b><br><sub>The oven opens, with bread inside</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-canasta.webp" alt="Laundry basket" width="190"><br><b>Laundry basket</b><br><sub>The laundry sinks; the basket doesn’t</sub></td></tr>
<tr><td width="210" align="center" valign="top"><img src="../img/pieza-microondas.webp" alt="Microwave" width="190"><br><b>Microwave</b><br><sub>It opens: there is soup heating up</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-bolsa.webp" alt="Shopping bag" width="190"><br><b>Shopping bag</b><br><sub>Checked and tightly closed</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-tele.webp" alt="Old TV" width="190"><br><b>Old TV</b><br><sub>It turns on when you step on it and off when you leave</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-frigobar.webp" alt="Small fridge" width="190"><br><b>Small fridge</b><br><sub>The freezer throws out ice cubes</sub></td></tr>
<tr><td width="210" align="center" valign="top"><img src="../img/pieza-torre.webp" alt="Tower of boxes" width="190"><br><b>Tower of boxes</b><br><sub>Two boxes, one on top of the other</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-olla.webp" alt="Clay pot" width="190"><br><b>Clay pot</b><br><sub>Round: mind the edge</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-tapete.webp" alt="Rolled-up rug" width="190"><br><b>Rolled-up rug</b><br><sub>Rolled up: the top is curved</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-sillas.webp" alt="Stacked chairs" width="190"><br><b>Stacked chairs</b><br><sub>Plastic, with the price tag still on</sub></td></tr>
<tr><td width="210" align="center" valign="top"><img src="../img/pieza-banco.webp" alt="Tall stool" width="190"><br><b>Tall stool</b><br><sub>A small seat: the hard one</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-baul.webp" alt="Toy chest" width="190"><br><b>Toy chest</b><br><sub>Long and low: one of the easy ones</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-sillon.webp" alt="Grandma's armchair" width="190"><br><b>Grandma's armchair</b><br><sub>The cushion sinks a little</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-papel.webp" alt="Toilet paper" width="190"><br><b>Toilet paper</b><br><sub>Twelve rolls, nice and soft</sub></td></tr>
<tr><td width="210" align="center" valign="top"><img src="../img/pieza-galletas.webp" alt="Biscuit tin" width="190"><br><b>Biscuit tin</b><br><sub>The tin where the sewing thread is kept</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-buro.webp" alt="Nightstand with lamp" width="190"><br><b>Nightstand with lamp</b><br><sub>The drawer opens and the lamp shakes</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-cubeta.webp" alt="Upturned bucket" width="190"><br><b>Upturned bucket</b><br><sub>It slides and nearly tips over</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-pastel.webp" alt="Three-tier cake" width="190"><br><b>Three-tier cake</b><br><sub>Land between the candles</sub></td></tr>
<tr><td width="210" align="center" valign="top"><img src="../img/pieza-rascador.webp" alt="Scratching post" width="190"><br><b>Scratching post</b><br><sub>Stay a while and the cat lies down to play</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-pecera.webp" alt="Fishbowl with a board" width="190"><br><b>Fishbowl with a board</b><br><sub>Fall off the edge and the board goes with you</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-platos.webp" alt="Stack of plates" width="190"><br><b>Stack of plates</b><br><sub>Small and crooked: one plate slides out</sub></td><td width="210" align="center" valign="top"><img src="../img/pieza-garrafon.webp" alt="Water jug" width="190"><br><b>Water jug</b><br><sub>Only in Expert</sub></td></tr>
</table>

## The living pieces

They do something as soon as you land. One comes up every 3 or 4 still ones, and the last one you discovered comes up more often.

<table>
<tr><td width="280" align="center" valign="top"><img src="../img/pieza-almohada.webp" alt="Floor cushion" width="260"><br><b>Floor cushion</b><br><sub>Land near the middle and it slides you in: it counts as a centre</sub></td><td width="280" align="center" valign="top"><img src="../img/pieza-gelatina.webp" alt="Jelly" width="260"><br><b>Jelly</b><br><sub>It bounces you to the middle of the next piece</sub></td><td width="280" align="center" valign="top"><img src="../img/pieza-fragil.webp" alt="Fragile box" width="260"><br><b>Fragile box</b><br><sub>The tape peels off in 2.6 seconds. Still there? You fall in</sub></td></tr>
<tr><td width="280" align="center" valign="top"><img src="../img/pieza-libro.webp" alt="Giant cookbook" width="260"><br><b>Giant cookbook</b><br><sub>Three tugs, and after 2.5 seconds it slams shut and throws you off</sub></td><td width="280" align="center" valign="top"><img src="../img/pieza-hielo.webp" alt="Block of ice" width="260"><br><b>Block of ice</b><br><sub>You slide forward; you can charge meanwhile</sub></td><td width="280" align="center" valign="top"><img src="../img/pieza-globo.webp" alt="Crate with balloons" width="260"><br><b>Crate with balloons</b><br><sub>It rises, and from up there you jump further. Until they pop</sub></td></tr>
<tr><td width="280" align="center" valign="top"><img src="../img/pieza-ventilador.webp" alt="Floor fan" width="260"><br><b>Floor fan</b><br><sub>You float, and the jump goes 20% further</sub></td><td width="280" align="center" valign="top"><img src="../img/pieza-tostador.webp" alt="Toaster" width="260"><br><b>Toaster</b><br><sub>The toast pops and launches you to the middle of the next one</sub></td><td width="280" align="center" valign="top"><img src="../img/pieza-sorpresa.webp" alt="Jack-in-the-box" width="260"><br><b>Jack-in-the-box</b><br><sub>The crank turns by itself and the spring launches you to the middle of the next one</sub></td></tr>
<tr><td width="280" align="center" valign="top"><img src="../img/pieza-hamaca.webp" alt="Hammock" width="260"><br><b>Hammock</b><br><sub>It swings you: you jump from wherever it is</sub></td><td width="280" align="center" valign="top"><img src="../img/pieza-estambre.webp" alt="Ball of yarn" width="260"><br><b>Ball of yarn</b><br><sub>It rolls with you towards the next one</sub></td><td width="280" align="center" valign="top"><img src="../img/pieza-presion.webp" alt="Pressure cooker" width="260"><br><b>Pressure cooker</b><br><sub>Each puff of steam lifts you; the third throws you off</sub></td></tr>
<tr><td width="280" align="center" valign="top"><img src="../img/pieza-despertador.webp" alt="Alarm clock" width="260"><br><b>Alarm clock</b><br><sub>It rings, hops and throws you off sideways</sub></td><td width="280" align="center" valign="top"><img src="../img/pieza-tren.webp" alt="Train wagon" width="260"><br><b>Train wagon</b><br><sub>It goes back and forth: let go on the right side</sub></td><td width="280" align="center" valign="top"><img src="../img/pieza-charola.webp" alt="Table with a turning tray" width="260"><br><b>Table with a turning tray</b><br><sub>It turns with you and stops when you press: you jump the way you are facing</sub></td></tr>
<tr><td width="280" align="center" valign="top"><img src="../img/pieza-silla.webp" alt="Office chair" width="260"><br><b>Office chair</b><br><sub>The same: press when you are facing the next one</sub></td><td width="280" align="center" valign="top"><img src="../img/pieza-aspiradora.webp" alt="Robot vacuum" width="260"><br><b>Robot vacuum</b><br><sub>It turns on the spot; you have to aim here too</sub></td></tr>
</table>

- **The fragile box and the book don't wait for you:** they carry on even while you charge. *Why:* when we tried it there was enough time, and the rush is the fun part.
- **The ones that launch you, launch you well.** The jelly, the toaster and the jack-in-the-box always drop you in the middle of the next piece. *Why:* a jump you didn't make shouldn't make you lose.
- **The ones that spin come last:** the tray, the chair and the vacuum. *Why:* they are the hardest, because you also have to aim.

## Expert mode

<table>
<tr><td width="230" align="center"><img src="../img/juego-experto.webp" alt="Expert mode, in the late afternoon" width="210"></td><td>It opens with a record of 500 and you choose it on the cover. It has its own record, its own prizes and another floor colour, so you always know which one you are in.<br><br>

- Smaller pieces, at 78% of their size, and 30% further apart
- The centre is smaller and worth double: 10, 20, 30...
- All the still pieces can come up from the start
- The living pieces come in from the 10th, one in every 3, and move 30% faster
- One piece the normal game doesn't have: the water jug

*Why:* The normal game is about having fun and piling up points. Whoever wants to suffer can turn this on.

</td></tr>
</table>

## What you can win

<table>
<tr><td width="280" align="center" valign="top"><img src="../img/juego-fin.webp" alt="At the end" width="250"><br><b>At the end</b><br><sub>Your score, your best combo and what you won</sub></td><td width="280" align="center" valign="top"><img src="../img/juego-album.webp" alt="Álbum (album)" width="250"><br><b>Álbum (album)</b><br><sub>A piece is yours when you land in its centre</sub></td><td width="280" align="center" valign="top"><img src="../img/juego-gato.webp" alt="Tu gato (your cat)" width="250"><br><b>Tu gato (your cat)</b><br><sub>You dress it and turn it with your finger</sub></td></tr>
</table>

Each prize is won in one of these ways:

| | How |
|---|---|
| **Record** | Reach that score in one game in normal mode |
| **Centres** | Those of all your games, in either mode, added up |
| **A piece** | Land in its centre. Two per game go into the album, at most |
| **Expert record** | Reach that score in Expert |

*Why:* with a single way, whoever doesn't beat their record wins nothing. This way even a short game adds up. And prizes go with their piece: the chef's hat with the cookbook, the wings with the balloons.

## Coats

There are 20. Lilac is the usual one.

<table>
<tr><td width="170" align="center" valign="top"><img src="../img/pelaje-lila.webp" alt="Lilac" width="150"><br><b>Lilac</b><br><sub>Yours from the start</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-atigrado.webp" alt="Orange tabby" width="150"><br><b>Orange tabby</b><br><sub>Record of 300</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-gris.webp" alt="Pearl grey" width="150"><br><b>Pearl grey</b><br><sub>100 centres</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-menta.webp" alt="Mint" width="150"><br><b>Mint</b><br><sub>Centre of: Small fridge</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-rosa.webp" alt="Cotton pink" width="150"><br><b>Cotton pink</b><br><sub>Record of 1,500</sub></td></tr>
<tr><td width="170" align="center" valign="top"><img src="../img/pelaje-cafe.webp" alt="Brown tabby" width="150"><br><b>Brown tabby</b><br><sub>300 centres</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-esmoquin.webp" alt="Tuxedo" width="150"><br><b>Tuxedo</b><br><sub>Record of 4,000</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-noche.webp" alt="Night" width="150"><br><b>Night</b><br><sub>Centre of: Folded blankets</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-tigre.webp" alt="Tiger" width="150"><br><b>Tiger</b><br><sub>Record of 5,000</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-vaquita.webp" alt="Little cow" width="150"><br><b>Little cow</b><br><sub>500 centres</sub></td></tr>
<tr><td width="170" align="center" valign="top"><img src="../img/pelaje-calico.webp" alt="Calico" width="150"><br><b>Calico</b><br><sub>Centre of: Grandma's armchair</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-puntas.webp" alt="Chocolate points" width="150"><br><b>Chocolate points</b><br><sub>Record of 7,500</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-carey.webp" alt="Tortoiseshell" width="150"><br><b>Tortoiseshell</b><br><sub>Centre of: Scratching post</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-nevado.webp" alt="Snowy" width="150"><br><b>Snowy</b><br><sub>1,000 centres</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-atardecer.webp" alt="Sunset" width="150"><br><b>Sunset</b><br><sub>Centre of: Hammock</sub></td></tr>
<tr><td width="170" align="center" valign="top"><img src="../img/pelaje-galaxia.webp" alt="Galaxy" width="150"><br><b>Galaxy</b><br><sub>Record of 10,000</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-arcoiris.webp" alt="Rainbow" width="150"><br><b>Rainbow</b><br><sub>1,500 centres</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-dorado.webp" alt="Golden" width="150"><br><b>Golden</b><br><sub>Record of 15,000</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-brasa.webp" alt="Ember" width="150"><br><b>Ember</b><br><sub>Expert record of 200</sub></td><td width="170" align="center" valign="top"><img src="../img/pelaje-eclipse.webp" alt="Eclipse" width="150"><br><b>Eclipse</b><br><sub>Expert record of 600</sub></td></tr>
</table>

## Accessories

There are 18. The cat wears one in each place at a time: head, eyes, muzzle, chest and back. The scarf never comes off.

<table>
<tr><td width="170" align="center" valign="top"><img src="../img/accesorio-gorrito.webp" alt="Knitted hat" width="150"><br><b>Knitted hat</b><br><sub>25 centres</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-palma.webp" alt="Palm hat" width="150"><br><b>Palm hat</b><br><sub>50 centres</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-corazon.webp" alt="Heart glasses" width="150"><br><b>Heart glasses</b><br><sub>80 centres</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-lentes.webp" alt="Round glasses" width="150"><br><b>Round glasses</b><br><sub>120 centres</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-gorra.webp" alt="Cap" width="150"><br><b>Cap</b><br><sub>Record of 800</sub></td></tr>
<tr><td width="170" align="center" valign="top"><img src="../img/accesorio-bigote.webp" alt="Moustache" width="150"><br><b>Moustache</b><br><sub>200 centres</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-delantal.webp" alt="Apron" width="150"><br><b>Apron</b><br><sub>Centre of: Stove</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-chef.webp" alt="Chef's hat" width="150"><br><b>Chef's hat</b><br><sub>Centre of: Giant cookbook</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-oscuros.webp" alt="Sunglasses" width="150"><br><b>Sunglasses</b><br><sub>Record of 1,500</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-mochila.webp" alt="Shopping backpack" width="150"><br><b>Shopping backpack</b><br><sub>Centre of: Shopping bag</sub></td></tr>
<tr><td width="170" align="center" valign="top"><img src="../img/accesorio-fiesta.webp" alt="Party hat" width="150"><br><b>Party hat</b><br><sub>Centre of: Jelly</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-tortuga.webp" alt="Turtle backpack" width="150"><br><b>Turtle backpack</b><br><sub>350 centres</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-corona.webp" alt="Paper crown" width="150"><br><b>Paper crown</b><br><sub>Record of 4,000</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-medalla.webp" alt="Gold medal" width="150"><br><b>Gold medal</b><br><sub>Record of 2,500</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-capa.webp" alt="Cape" width="150"><br><b>Cape</b><br><sub>Centre of: Office chair</sub></td></tr>
<tr><td width="170" align="center" valign="top"><img src="../img/accesorio-ninja.webp" alt="Ninja headband" width="150"><br><b>Ninja headband</b><br><sub>Expert record of 100</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-piloto.webp" alt="Pilot's goggles" width="150"><br><b>Pilot's goggles</b><br><sub>Expert record of 300</sub></td><td width="170" align="center" valign="top"><img src="../img/accesorio-alas.webp" alt="Little wings" width="150"><br><b>Little wings</b><br><sub>Centre of: Crate with balloons</sub></td></tr>
</table>

## Poses

<table>
<tr><td width="230" align="center"><img src="../img/juego-portada.webp" alt="The cover, with the cat in The nap" width="210"></td><td>There are 16. Every time you open the game, the cat greets you in one of those you have won.<br><br>Leave it alone for 3 or 4 minutes in the middle of a game and it will also start doing one.</td></tr>
</table>

<table>
<tr><td width="210" align="center" valign="top"><img src="../img/pose-caja.webp" alt="Sitting on the box" width="190"><br><b>Sitting on the box</b><br><sub>Yours from the start</sub></td><td width="210" align="center" valign="top"><img src="../img/pose-siesta.webp" alt="The nap" width="190"><br><b>The nap</b><br><sub>Yours from the start</sub></td><td width="210" align="center" valign="top"><img src="../img/pose-lavar.webp" alt="Washing its face" width="190"><br><b>Washing its face</b><br><sub>Record of 150</sub></td><td width="210" align="center" valign="top"><img src="../img/pose-estira.webp" alt="Stretching" width="190"><br><b>Stretching</b><br><sub>Record of 450</sub></td></tr>
<tr><td width="210" align="center" valign="top"><img src="../img/pose-mariposa.webp" alt="The butterfly" width="190"><br><b>The butterfly</b><br><sub>Record of 1,200</sub></td><td width="210" align="center" valign="top"><img src="../img/pose-cola.webp" alt="Its tail" width="190"><br><b>Its tail</b><br><sub>Record of 2,000</sub></td><td width="210" align="center" valign="top"><img src="../img/pose-bostezo.webp" alt="The yawn" width="190"><br><b>The yawn</b><br><sub>100 centres</sub></td><td width="210" align="center" valign="top"><img src="../img/pose-digno.webp" alt="Very dignified" width="190"><br><b>Very dignified</b><br><sub>250 centres</sub></td></tr>
<tr><td width="210" align="center" valign="top"><img src="../img/pose-estambre.webp" alt="The ball of yarn" width="190"><br><b>The ball of yarn</b><br><sub>500 centres</sub></td><td width="210" align="center" valign="top"><img src="../img/pose-pan.webp" alt="The loaf" width="190"><br><b>The loaf</b><br><sub>Centre of: Laundry basket</sub></td><td width="210" align="center" valign="top"><img src="../img/pose-amasar.webp" alt="Kneading" width="190"><br><b>Kneading</b><br><sub>Centre of: Floor cushion</sub></td><td width="210" align="center" valign="top"><img src="../img/pose-luz.webp" alt="The dot of light" width="190"><br><b>The dot of light</b><br><sub>Centre of: Old TV</sub></td></tr>
<tr><td width="210" align="center" valign="top"><img src="../img/pose-vista.webp" alt="Looking far away" width="190"><br><b>Looking far away</b><br><sub>Centre of: Tower of boxes</sub></td><td width="210" align="center" valign="top"><img src="../img/pose-sacude.webp" alt="Shaking itself" width="190"><br><b>Shaking itself</b><br><sub>Centre of: Block of ice</sub></td><td width="210" align="center" valign="top"><img src="../img/pose-reverencia.webp" alt="The bow" width="190"><br><b>The bow</b><br><sub>Expert record of 400</sub></td><td width="210" align="center" valign="top"><img src="../img/pose-trofeo.webp" alt="On the water jug" width="190"><br><b>On the water jug</b><br><sub>Expert record of 800</sub></td></tr>
</table>

## The sounds

There isn't a single audio file: everything is made on the spot.

- **It purrs while it charges,** and lets out a "mrrp" when it jumps.
- **Each centre in a row sounds one note higher,** on a marimba. You can hear the combo without looking at the score.
- **Landing sounds like what you step on:** cardboard, metal, wood, cloth, plastic, china or cake.
- **On phones that allow it,** landing also vibrates.

## What was removed

| | Why it went |
|---|---|
| Pieces squashing while you charged | It didn't feel right. Now only the cat bends |
| The market and the street, with their own pieces | Better one house done well than three places half done |
| Drawn floors and decoration | They took attention away from the cat and the objects |
| The cat turning to look at you on every jump | It looks where it is going |
| The vacuum wandering around the floor | Now it turns on the spot and stops when you press |
| The open box the cat climbed into | It didn't convince us |
| The bow and four other accessories | They didn't suit it |
| Challenges, a cat's notebook and an adventure with goals | Thought about and never made: here you just jump |
