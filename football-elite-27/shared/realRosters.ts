// Plantillas de la temporada 2026-27 (clubes) y últimas convocatorias (selecciones), noviembre de 2026.
// Los jugadores existen, pero los apellidos están cambiados a propósito (estilo "Mbappé" → "Mbappo"),
// como hacían los juegos sin licencia. Las medias son estimaciones propias para el juego.
//
// Formato de cada línea: dorsal|nombre|apellido cambiado|media|rasgos
//   rasgos: r rápido · t tirador · p pasador · g regateador · f físico · d defensor
// Orden: los 11 titulares en el orden de las posiciones de la formación del equipo
// (ver formations.ts) y después 5 suplentes: POR, DFC, MC, ED, DC.

export const REAL_FORMATIONS: Record<string, string> = {
  rma: '4-2-3-1', mci: '4-2-3-1', liv: '4-2-3-1', ars: '4-2-3-1', bvb: '3-4-3', acm: '3-5-2', juv: '4-3-3', por: '4-3-3',
};

export const REAL_ROSTERS: Record<string, string> = {
  // ---------------- CLUBES ----------------
  rma: `
1|Thibaut|Courtoes|89|
24|Denzel|Dumfrees|83|r
16|Ibrahima|Konaty|85|rf
4|Dean|Huijson|84|p
17|Marc|Cucurello|84|
8|Federico|Valvorde|88|rf
14|Aurélien|Tchouaméno|84|df
15|Arda|Gülor|86|pg
5|Jude|Bellinghom|90|tf
7||Vinícios Jr.|90|rg
10|Kylian|Mbappo|92|rt
13|Andriy|Lunyn|80|
22|Antonio|Rüdigor|83|f
20|Bernardo|Silvo|85|pg
25|Yan|Diomando|82|rg
9||Endrack|79|rt`,
  fcb: `
1|Joan|Garcío|86|
23|Jules|Koundo|85|r
5|Pau|Cubarso|86|p
18|Gerard|Martan|80|
2|João|Cancela|83|p
7|Fermín|Lopaz|84|t
16||Rodre|89|pdf
8||Pedre|90|pg
10|Lamine|Yamol|92|gr
11||Raphinho|88|rt
17|Anthony|Gordan|84|r
13|Wojciech|Szczęsno|81|
24|Eric|Garzía|81|p
20|Dani|Olma|84|pg
14|Karim|Adeyomi|81|r
9|Gabriel|Jesos|79|`,
  atm: `
13|Jan|Oblok|87|
14|Marcos|Llorento|81|r
18|Marc|Pubell|79|
17|Dávid|Hancku|82|f
22|Alejandro|Grimalda|84|p
20|Giuliano|Simeona|80|r
8|Pablo|Barrius|82|p
23|Morten|Hjulmond|83|d
10|Álex|Baeno|84|p
19|Julián|Álvaroz|87|t
7|Kang-in|Lie|80|g
1|Juan|Musse|78|
21|Cristian|Romoro|84|fd
6||Koka|79|p
11|Ademola|Lookmon|83|r
9|Alexander|Sørlath|80|ft`,
  mci: `
1|Gianluigi|Donnarummo|88|
45|Abdukodir|Khusonov|81|rf
3|Rúben|Dios|85|df
6|Marc|Guého|84|
24|Joško|Gvardiul|85|r
5|Elliot|Andersun|83|p
17|Enzo|Fernándoz|85|p
42|Antoine|Semenya|83|rt
10|Rayan|Cherko|85|gp
47|Phil|Fodon|86|gt
9|Erling|Haalond|91|tf
28|Gerónimo|Rulle|79|
33|Nico|O'Reilla|79|
8|Mateo|Kovačuć|82|p
11|Jérémy|Doka|83|rg
7|Iliman|Ndiayo|80|r`,
  mun: `
1|Senne|Lammons|81|
2|Diogo|Dalut|82|
5|Harry|Maguiro|79|f
6|Lisandro|Martínoz|83|d
23|Luke|Shew|79|
18|Youri|Tielemons|81|p
37|Kobbie|Mainuo|81|p
19|Bryan|Mbeuma|85|rt
8|Bruno|Fernandos|86|pt
10|Matheus|Cunho|84|gt
30|Benjamin|Šeška|81|ft
12|Karl|Darluw|73|
15|Leny|Yora|80|r
17|Andrey|Santas|79|
16|Amad|Dialla|81|rg
9|Marcus|Rashfurd|81|r`,
  liv: `
1|Alisson|Beckor|88|
33|Ronald|Araúja|83|f
4|Virgil|van Dyk|86|df
5|Jérémy|Jacquot|80|
6|Milos|Kerkoz|82|r
8|Dominik|Szoboszlay|85|pt
10|Alexis|Mac Allistor|86|p
29|Bradley|Barcala|84|rg
7|Florian|Wurtz|88|pg
18|Cody|Gakpa|84|t
9|Alexander|Isok|87|t
25|Giorgi|Mamardashvila|83|
30|Jeremie|Frimpung|82|r
38|Ryan|Gravenborch|84|p
73|Rio|Ngumoho|76|rg
23|Víctor|Muñaz|79|r`,
  ars: `
1|David|Rayo|86|
4|Ben|Whito|81|
6||Gabriol|86|fd
15|Ezri|Konso|82|
33|Riccardo|Calafiora|82|
41|Declan|Rico|88|dpf
39|Bruno|Guimarãos|86|p
7|Bukayo|Sako|88|rg
8|Martin|Ødegoard|87|p
10|Eberechi|Ezo|85|g
29|Kai|Havortz|83|tf
13||Kepo|79|
2|William|Salibo|87|dr
36|Martín|Zubimendo|86|pd
20|Noni|Madueko|81|rg
14|Viktor|Gyökeros|85|tf`,
  che: `
1|Emiliano|Martínoz|85|
34|Josh|Acheampung|76|r
6|Levi|Colwell|82|
5|Maxence|Lacruix|81|r
21|Jorrel|Hatu|78|r
25|Moisés|Caicedu|87|df
45|Roméo|Lavio|80|p
7|Pedro|Neta|83|r
10|Cole|Palmor|88|pt
17|Morgan|Rogors|84|gf
9|João|Pedra|84|t
39|Mike|Pendors|74|
3|Wesley|Fofano|79|
14|Jordan|Hendorson|78|p
41||Estêvo|82|rg
18|Danny|Welbock|76|`,
  tot: `
31|Antonín|Kinsko|80|
23|Pedro|Porra|83|p
6|Jan Paul|van Hocke|80|
37|Micky|van de Vin|84|r
3|Andrew|Robertsun|81|p
16|Sandro|Tonalo|85|pd
18|Mateus|Fernandas|78|
20|Mohammed|Kudos|83|gr
11|Mathys|Tol|79|r
17||Sávia|80|g
19|Dominic|Solonke|81|t
39|Martin|Dúbravko|74|
5|Marcos|Senesa|77|
10|James|Maddisan|81|p
22|Omar|Marmoosh|82|rt
9||Richarlisan|78|`,
  bay: `
1|Manuel|Neuor|86|
27|Konrad|Laimor|83|r
2|Dayot|Upamecana|85|rf
4|Jonathan|Tuh|85|d
11|Nathaniel|Brawn|80|r
6|Joshua|Kimmech|88|p
45|Aleksandar|Pavlovuć|84|p
17|Michael|Oliso|89|gp
10|Jamal|Musiola|89|g
14|Luis|Díoz|87|rg
9|Harry|Kano|91|t
40|Jonas|Urbog|78|
3|Kim|Min-jee|83|f
42|Lennart|Korl|79|g
7|Serge|Gnabro|81|r
34|Ismael|Saibero|80|t`,
  bvb: `
1|Gregor|Kobol|85|
3|Waldemar|Antan|81|
22|Joane|Gadoo|78|f
4|Nico|Schlotterbock|84|d
26|Julian|Ryersun|79|r
8|Felix|Nmecho|80|f
25|Joey|Veermon|80|p
24|Daniel|Svenssan|78|r
7|Jobe|Bellinghum|80|gf
9|Serhou|Guirossy|85|tf
14|Maximilian|Beior|80|r
33|Alexander|Meyor|70|
5|Ramy|Bensebaino|78|
20|Marcel|Sabitzor|79|p
18|Ethan|Nwanero|79|g
21|Fábio|Silvu|78|r`,
  b04: `
1|Mark|Flekkon|80|
4|Jarell|Quansoh|80|r
12|Edmond|Tapsobo|82|rd
2|Facundo|Medino|79|f
17|Lucas|Vázquoz|79|
24|Aleix|Garcea|83|p
6|Ezequiel|Fernándiz|81|d
3|Álex|Gutiérroz|81|r
30|Ibrahim|Mazo|80|g
14|Patrik|Schack|82|tf
10|Malik|Tillmon|81|g
28|Janis|Blaswech|74|
5|Loïc|Bado|78|
9||Moreiro|78|g
19|Moussa|Diabe|80|r
22|Victor|Bonifaco|79|ft`,
  psg: `
39|Matvey|Safonuv|83|
2|Achraf|Hakimo|88|r
5||Marquinhas|84|d
51|Willian|Pachu|85|rd
25|Nuno|Mondes|86|r
8|Fabián|Ruez|84|p
17||Vitinho|88|p
87|João|Nevas|86|pr
14|Désiré|Doua|86|gr
10|Ousmane|Dembélo|90|rtg
7|Khvicha|Kvaratskhelio|87|gr
30|Lucas|Chevaliar|78|
6|Illia|Zabarnye|81|
33|Warren|Zaïre-Emory|83|f
11|Maghnes|Akliouchi|80|g
9|Ferran|Torros|82|t`,
  int: `
1|Josep|Martínaz|82|
31|Yann|Bissock|81|f
25|Manuel|Akanje|84|d
95|Alessandro|Bastone|86|pd
17|Andy|Dioof|79|r
23|Nicolò|Barello|86|pf
20|Hakan|Çalhanoğla|85|pt
8|Petar|Sučuć|80|p
32|Federico|Dimarca|84|p
9|Marcus|Thurom|85|rf
10|Lautaro|Martínex|87|t
49|Ivan|Provedol|76|
6|John|Stonos|80|
7|Piotr|Zielińske|80|p
11|Luis|Henrico|77|r
94|Pio|Esposita|79|t`,
  acm: `
16|Mike|Maignon|86|
5|Koni|De Wintor|80|
34|Mario|Gilo|81|r
31|Strahinja|Pavlovyć|81|f
22|Diego|Moreyra|77|r
12|Adrien|Rabiut|83|f
30|Ardon|Jashare|80|p
14|Luka|Modrać|84|p
2|Pervis|Estupiñon|79|r
9|Gonçalo|Ramas|81|t
11|Christian|Pulišuć|84|rg
96|Lorenzo|Torriano|72|
23|Fikayo|Tomore|79|
80|Yunus|Musoh|78|r
21|Samuel|Chukwuezo|78|rg
70||Cissà|76|r`,
  juv: `
25|Guglielmo|Vicaria|84|
2|Zeki|Çelek|78|r
15|Pierre|Kalula|81|r
3|Gleison|Bremor|85|df
20|Andrea|Cambiasa|82|rp
22|Weston|McKennio|79|f
12|Douglas|Luez|81|p
8|Teun|Koopmeinors|82|pt
7|Francisco|Conceiçon|81|gr
9|Randal|Kolo Muana|82|rf
17|Kerim|Alajbegovuć|78|g
1|Kamil|Grabaro|78|
26|Jhon|Lucumo|80|
19|Khéphren|Thuran|81|f
10|Kenan|Yıldoz|86|g
27|Nick|Woltemado|80|t`,
  ata: `
29|Marco|Carnesecche|82|
31|Rasmus|Kristensan|78|
42|Giorgio|Scalvine|81|
23|Sead|Kolašinoc|78|f
77|Davide|Zappacusta|78|r
13||Édersun|83|fd
99|Eljif|Elmos|79|p
47|Lorenzo|Bernasconu|76|r
17|Charles|De Ketelaera|83|g
90|Nikola|Krstovuć|80|t
59|Nicola|Zalewske|79|r
57|Marco|Sportiella|74|
16|Raoul|Bellanovo|78|r
10|Lazar|Samardžuć|78|p
18|Giacomo|Raspadoro|80|t
9|Gianluca|Scamacco|80|ft`,
  ben: `
24|Samuel|Soaros|77|
6|Alexander|Boh|79|r
44|Tomás|Araúje|80|
2|Clément|Lenglot|79|
26|Samuel|Dohl|77|r
25|Gianluca|Prestianno|78|gr
36|João|Palhinho|83|df
18|Leandro|Barreira|78|
10|Georgiy|Sudakuv|82|pg
14|Vangelis|Pavlides|81|tf
27|Rafa|Silvi|80|gr
1|Anatoliy|Trubyn|81|
3|Alessandro|Circato|76|
8|Fredrik|Aursnos|79|p
11|Dodi|Lukebakia|80|r
21|Andreas|Schjelderop|78|r`,
  por: `
99|Diogo|Costo|84|
20||Baiu|75|r
5|Jan|Bednarok|79|f
4|Jakub|Kiwiur|79|
12|Zaidu|Sanusa|76|r
8|Victor|Froholdo|79|p
13|Pablo|Rosaria|78|d
10|Gabri|Veigo|81|pt
7|William|Gomos|78|rg
19||Sylva|76|t
11||Aquina|77|r
14|Cláudio|Ramus|74|
18|Nehuén|Pérex|78|
22|Alan|Varelo|80|d
17|Borja|Saenz|78|g
9||Samo|79|ft`,
  nap: `
1|Alex|Merot|81|
22|Giovanni|Di Lorenza|82|
13|Amir|Rrahmana|81|d
16||Marén|77|
17|Mathías|Olivero|79|
11|Kevin|De Bruyno|86|pt
68|Stanislav|Lobotko|83|p
8|Scott|McTominoy|85|tf
21|Matteo|Politana|80|r
19|Rasmus|Højlond|83|tf
70|Noa|Long|80|gr
32|Vanja|Milinković-Savuć|80|
4|Alessandro|Buongiorna|81|
99|Frank|Anguisso|81|f
7|David|Neros|80|gr
20|Lorenzo|Lucco|76|f`,

  // ---------------- SELECCIONES ----------------
  esp: `
1|Unai|Simán|83|
12|Pedro|Porra|83|p
4|Dean|Huijson|84|p
5|Pau|Cubarso|86|p
24|Marc|Cucurello|84|
8|Fabián|Ruez|84|p
16||Rodre|89|pdf
20||Pedre|90|pg
19|Lamine|Yamol|92|gr
21|Mikel|Oyarzabol|83|t
17|Nico|Willioms|85|rg
13|Joan|Garcío|86|
14|Aymeric|Laporto|80|
18|Martín|Zubimendo|86|pd
11|Yeremy|Pina|80|g
9|Ferran|Torros|82|t`,
  arg: `
23|Emiliano|Martínoz|85|
26|Nahuel|Molino|80|r
13|Cristian|Romoro|84|fd
6|Lisandro|Martínoz|83|d
3|Nicolás|Tagliafica|78|
17|Giuliano|Simeona|80|r
24|Enzo|Fernándoz|85|p
20|Alexis|Mac Allistor|86|p
18|Nico|Pez|83|pg
9|Julián|Álvaroz|87|t
10|Lionel|Messo|86|pg
12|Gerónimo|Rulle|79|
19|Nicolás|Otamenda|77|
7|Rodrigo|De Paal|80|p
16|Thiago|Almado|80|g
22|Lautaro|Martínex|87|t`,
  fra: `
16|Mike|Maignon|86|
5|Jules|Koundo|85|r
4|Dayot|Upamecana|85|rf
17|William|Salibo|87|dr
19|Theo|Hernándoz|83|r
8|Aurélien|Tchouaméno|84|df
14|Adrien|Rabiut|83|f
11|Michael|Oliso|89|gp
21|Rayan|Cherko|85|gp
7|Ousmane|Dembélo|90|rtg
10|Kylian|Mbappo|92|rt
1|Brice|Sambo|80|
15|Ibrahima|Konaty|85|rf
6|Eduardo|Camavingo|83|r
20|Désiré|Doua|86|gr
9|Marcus|Thurom|85|rf`,
  eng: `
1|Jordan|Pickfurd|83|
12|Trent|Alexander-Arnald|85|p
6|Marc|Guého|84|
2|Ezri|Konso|82|
3|Nico|O'Reilla|79|
4|Declan|Rico|88|dpf
8|Elliot|Andersun|83|p
7|Bukayo|Sako|88|rg
10|Jude|Bellinghom|90|tf
18|Anthony|Gordan|84|r
9|Harry|Kano|91|t
13|Dean|Hendorson|80|
5|John|Stonos|80|
21|Eberechi|Ezo|85|g
20|Noni|Madueko|81|rg
11|Marcus|Rashfurd|81|r`,
  bra: `
1|Alisson|Beckor|88|
2||Weslay|80|r
4||Marquinhas|84|d
3||Gabriol|86|fd
6|Alex|Sandru|77|
5||Casemira|80|df
8|Bruno|Guimarãos|86|p
11||Raphinho|88|rt
10||Neymor|84|gp
7||Vinícios Jr.|90|rg
9|Matheus|Cunho|84|gt
23||Edersen|83|
14|Gleison|Bremor|85|df
20|Lucas|Paquetó|82|pg
26||Rayon|79|rg
19||Endrack|79|rt`,
  prt: `
1|Diogo|Costo|84|
5|Diogo|Dalut|82|
3|Rúben|Dios|85|df
4|Tomás|Araúje|80|
19|Nuno|Mondes|86|r
8|Bruno|Fernandos|86|pt
23||Vitinho|88|p
15|João|Nevas|86|pr
10|Bernardo|Silvo|85|pg
7|Cristiano|Ronalda|85|tf
17|Rafael|Lião|83|rg
22|Samuel|Soaros|77|
20|João|Cancela|83|p
6|João|Palhinho|83|df
18|Pedro|Neta|83|r
9|Gonçalo|Ramas|81|t`,
  ger: `
1|Manuel|Neuor|86|
6|Joshua|Kimmech|88|p
2|Antonio|Rüdigor|83|f
4|Jonathan|Tuh|85|d
18|Nathaniel|Brawn|80|r
5|Aleksandar|Pavlovuć|84|p
8|Leon|Goretzko|81|f
19|Leroy|Sanú|82|rg
10|Jamal|Musiola|89|g
17|Florian|Wurtz|88|pg
7|Kai|Havortz|83|tf
12|Oliver|Baumonn|79|
15|Nico|Schlotterbock|84|d
25|Lennart|Korl|79|g
20|Serge|Gnabro|81|r
11|Nick|Woltemado|80|t`,
  ned: `
1|Bart|Verbruggon|81|
22|Denzel|Dumfrees|83|r
4|Virgil|van Dyk|86|df
15|Micky|van de Vin|84|r
3|Jorrel|Hatu|78|r
8|Ryan|Gravenborch|84|p
21|Frenkie|de Jung|85|p
14|Tijjani|Reijndors|83|pg
7|Crysencio|Summervilla|80|rg
10|Memphis|Depoy|80|t
11|Cody|Gakpa|84|t
23|Mark|Flekkon|80|
6|Jan Paul|van Hocke|80|
20|Teun|Koopmeinors|82|pt
12|Jeremie|Frimpung|82|r
18|Donyell|Malon|80|rt`,
  mar: `
1|Yassine|Bounau|84|
2|Achraf|Hakimo|88|r
5|Nayef|Aguord|80|
14||Diup|76|
3|Noussair|Mazraouo|80|
8|Azzedine|Ounaha|78|g
4|Sofyan|Amrabot|78|df
6|Ayyoub|Bouadde|78|p
10|Brahim|Díoz|82|g
20|Ayoub|El Kaaba|79|t
17|Abde|Ezzalzoula|79|r
22|Ahmed|Tagnaouto|72|
18|Chadi|Riod|76|
24|Neil|El Aynaouo|78|
11|Ismael|Saibero|80|t
9|Soufiane|Rahima|77|`,
  bel: `
1|Thibaut|Courtoes|89|
21|Timothy|Castagno|77|
2|Zeno|Debost|78|
16|Koni|De Wintor|80|
5|Maxim|De Cuypor|79|r
24|Amadou|Onano|80|f
8|Youri|Tielemons|81|p
11|Jérémy|Doka|83|rg
7|Kevin|De Bruyno|86|pt
10|Leandro|Trossord|80|g
9|Romelu|Lukoku|80|f
12|Senne|Lammons|81|
3|Arthur|Theata|78|
20|Hans|Vanakon|77|p
17|Charles|De Ketelaera|83|g
19|Loïs|Opendo|80|r`,
};
