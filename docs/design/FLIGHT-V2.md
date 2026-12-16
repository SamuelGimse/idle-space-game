# Idle Space Game V2 – flyging og automatisk industri

V2 bygger på avklaringene med eieren 16. desember 2026. Den har en egen inngang i `v2.html` og en separat lagring. Denne beskrivelsen gjelder V2. [Arbeidsplanen](../../Arbeidsplan.md) er fortsatt prosjektets eneste arbeidsliste.

## Du har alltid roret

Du velger hvor du flyr, hva du selger og hvordan du bygger ut skipet. Pip er i drift fra starten og fordeler senere arbeidet med botene du finner. Callum og Ellie har sitt eget hverdagsliv om bord. Søvn, måltider, installasjoner og oppdrag skal aldri ta styringen fra spilleren.

Startskipet har én sentrert motor, to små maskinplasser, last og lugar. Kjøkkenet er fjernet. Den første motoroppgraderingen gir to motorer når mekanikerne er ferdige. Skipet er en åpen 3D-modell i Three.js. Kameraet ser rett ned på skroget under flyging og vipper 27 grader når dekket åpnes. Visningen kan roteres i planet uavhengig av skipet. Skroget kan svinge jevnt gjennom 360 grader. Interiøret, glassbroen, reaktoren og personene vises i samme perspektiv. Skjermbildet eieren sendte er stilreferanse for lesbarhet, varme arbeidslys og kalde flater. Spillet bruker ingen pikselgrafikk eller ferdigtegnede retninger.

- W gir skyv fremover. S gir revers. A og D svinger. Sideveis drift dempes i svingene. Når du slipper gassen, glir skipet et kort stykke og stanser. Hold mellomrom eller Brake for å stoppe helt.
- Dra i verdensrommet med mus eller finger for å styre mot en retning. Kort drag gir lite skyv. Hjulet eller pluss og minus justerer zoom mellom 0,25× og 2,6×. Utvidet sikt endrer ikke rekkevidden for gruvedrift og sonder.
- Hold høyre museknapp og dra sidelengs for å rotere kartet. Q og E roterer, og R tilbakestiller kamera og zoom. På berøringsskjerm kan kameraknappen velges før du drar. Trykk igjen for å styre skipet.
- Maksimal svingfart er omtrent 53°/s. Skipet bruker nær sju sekunder på en hel runde. Vanlige sektorer har null til to asteroider. Planetene er tatt ut inntil videre. Bakgrunnen og stjernene er dempet.
- Klikk en asteroide for å prioritere den innenfor rekkevidde. Ellers velger den lille Mining Cannon nærmeste mål. Malmen ligger igjen ved asteroiden til den er innenfor magnetfeltet. Den stiplede sirkelen viser feltet og tallet ved nærmeste malmhaug viser hvor mye nærmere du må fly. Startfeltet har 18 m radius. Magneten gir 2,5 m ekstra radius per nivå i 40 trinn uten å endre rekkevidden til gruveverktøyene. Malm på vei inn følger skipet. Malm som ligger igjen, lagres på stedet.
- Klikk salgspoden i det egne rommet akter på styrbord side eller åpne Sales pod. Kryss av varene du vil selge. Som standard drar full pod selv. Når det er plass til mer enn seks varer, kan du også velge et fast antall under Auto-send. Send now sender den tidligere. Først ved retur får du betalt.

- Odyssey er valgt ved første åpning av denne utgaven. Eldre V2-lagringer får dette utseendet én gang. Startpanelet har fem felt og gir 4 kW. Hver effektivitetsoppgradering folder ut tre felt til på hvert panel. Solcellevingene sitter på et felles stag, salgspoden har en egen sluse og nye maskiner og oppgraderinger vises på utsiden etter montering.
- Skroget åpnes ved 1,4× zoom og lukkes igjen ved 1,25×. V eller lagknappen bytter visning manuelt. I Build → Hull kan du bla gratis mellom ti spillbare visuelle stiler. Hver har egen 3D-geometri, materialer og lys. De deler lager, produksjon, oppgraderinger og lagring. Odyssey har egen romplan med glassbro og en utvendig sluse for hvert maskinrom. Valget endrer ingen verdier i økonomien.
- Ti ekstra festepunkter kan fylles fra et utvalg på 18 gruveverktøy. Legg en montert kanon på lager med Store under Upgrade for å frigjøre festet og effekten. Mekanikerne kan montere den gratis på nytt fra Build. Hver type har egen rekkevidde, rytme og utvinning. Prioritert mål gjelder alle innen rekkevidde. Asteroiden krymper og avgir steinsplinter. Kun malmbitene som når skipet vises som plussmeldinger og går inn på lager.

## Fra malm til salg

I starten selges rå malm til faste priser. Målet er 10–15 minutter med aktiv flyging til første smelter. Smelteren koster 720 kreditter. Tempoet avhenger av kurs, tidligere kjøp og hva du beholder.

| Utstyr | Automatisk produksjon | Grunnpris |
| --- | --- | --- |
| Uten maskiner | Jernmalm, kobbermalm, titanmalm | 2, 3, 5 |
| Smelter I | Jernmalm → jernstang | 5 |
| Smelter II | Også kobbermalm → kobberstang | 7 |
| Smelter III | Også titanmalm → titanstang | 10 |
| Komponentpresse | Jernstang + kobberstang → krets | 21 |
| Monteringsmaskin | Krets + titanstang → drivkjerne | 55 |

Hver råvare følger én produksjonslinje. Forskning forbedrer utgaven og verdien automatisk med samme innsatsvarer. Utvinning og varetransport gir bedre ferdigheter ved bruk. Metallurgi øker verdien på alle foredlede varer i tre trinn, også varer på lager. Prisen for en utsendt pod er låst.

Siste avklaring om salg gjelder hele lageret. Spillet fjerner automatisk salgskrysset for innsatsvarer når en ny oppskrift blir tilgjengelig. Du kan krysse dem av igjen. Lasting prioriteres når det er plass i en tilkoblet pod. Ledige materialer kan fortsatt brukes mens poden er borte. Uten kobber blir usolgte jernstenger liggende til pressen kan bruke dem.

## Gruveverktøy i bevegelse

Mass driver skyter enkeltprosjektiler. Ricochet spretter mellom opptil tre forskjellige asteroider. Quarry bomb har lang pause og påvirker også stein i nærheten. Seeker rocket søker nytt mål hvis den første asteroiden er tom. Prospector bay sender en egen gruvebot som henter inntil fem malmbiter og følger etter skipet til lasten er levert. Delay dart teller ned tre sekunder fra treff. Orbit saw går i bane og kutter fire ganger. Gravity well trekker ut malm i tre pulser fra opptil fire asteroider. Verktøyene følger automatisk målvalg og prioritering. Flyging, nedtelling og botlast lagres når spillet lukkes.

## Bygging og strøm

Åpne Build, velg maskin og velg plass før bestilling. Bruk Upgrade for å forbedre utstyr du allerede har eller har bestilt. Du kan bestille flere ting på én gang. Mekanikerne tar én jobb om gangen i bestillingsrekkefølge. Hver bestilling tar 12 sekunder. Prisen, monteringsstedet og ledig effekt regnes med alle tidligere bestillinger i køen. Køen lagres når spillet lukkes. Et serviceskip følger deg. Mekanikerbotene monterer utstyret på turen. Betaling skjer ved bestilling, kapasiteten blir tilgjengelig ved ferdig montering. For lite ledig strøm blokkerer kjøpet. Spilleren kan utvide eller forbedre solcelleanlegget og oppgradere reaktor, motor, magnet, gruveutstyr og pod.

### Rom og dekk

I Build → Hull → Hull extension velger du Along hull for å feste et rom i skroget, Stack for å bygge oppå et eksisterende rom eller Outward for å fortsette utover på samme dekk. Det gule feltet i tverrsnittet viser den nye plassen. Også rom i kø kan være fundament. Plasseringen lagres med feste, rad og dekk. Skipet starter med to plasser og kan få åtte, fordelt over opptil tre dekk og fire rader per feste. V åpner interiøret. Deck viser valgt dekk og etasjene under.

Rom kjøpes fra Build → Rooms. Alle kan forbedres til nivå tre fra Upgrade → Rooms. Smelteverk, presse og monteringsmaskin foredler varene. Laboratoriet øker forskningsfarten, verkstedet bygger én ekstra bot per nivå, observatoriet utvider rekkevidden, hangaren øker sondelasten og fraktterminalen gir større pod og bedre priser. Grunnskipet har også oppgraderinger av lugar, bro og transportboter.

### Langsiktige oppgraderinger

Upgrade → Mining viser ytelsen med bestillinger i kø og hva neste kjøp gir. Startkanonen går fra 0 til 30 og de 18 ekstraverktøyene fra 1 til 31. Verktøyene beholder nivået ved lagring og remontering. Mining cycle har 20 felles trinn. Prisene vokser raskere etter de første fem kjøpene.

- Ricochet starter med to sprett og får ett nytt per nivå. Den velger først nye steiner og kan deretter sprette tilbake til steiner med malm igjen.
- Seeker starter med én rakett, får én ekstra på nivå 2 og 3 og deretter hver tredje gang, opptil 12. De flyr i separate spiraler og søker nytt mål når en stein går tom.
- De andre verktøyene utvikler blant annet ladetid, utbytte, rekkevidde, antall mål, pulsrytme og last. En utsendt enhet beholder egenskapene fra utskytingen.

Upgrade → Ship gir salgspoden 120 trinn. De første fire gir tre plasser hver og reduserer grunnreisen fra 12 til 4 sekunder. Deretter gir hvert trinn én plass og ett prosentpoeng bedre pris. På nivå 120 er det 134 plasser og 116 % tillegg før fraktterminalen. Reisen tar minst tre sekunder. Prisen og reisetiden låses ved avreise.

## Nivåer og forskning

Research → Projects har fem fagfelt med fire trinn. Utvinning, automatisering, logistikk, utforsking og handel har hver sin bonus. Velg hvilket felt som får poengene. Arbeidet fortsetter automatisk på neste uferdige felt. Laboratoriet gir ekstra poeng mens spillet går. Metallurgi forbedrer varene automatisk etter 50, 100 og 150 produksjonspoeng. Hver leverte produksjonsrunde gir ett poeng og hver fullført skanning gir ti.

Skills viser fem ferdigheter som utvikles ved bruk. Flyging til nye sektorer, utvinning, produksjon, salg, installasjon og ekspedisjoner gir XP. Hvert nytt nivå gir fem forskningspoeng. Missions gir 15 mål i rekkefølge og tar hensyn til arbeid gjort før målet ble aktivt. Etter siste mål gir hver tjuende solgte drivkjerne utover de første ti en ny fraktbonus på 600 kreditter og 200 grunn-XP.

## Utforsking

Radar og sektorkart beholdes. All flyging er manuell. V1s biomer og koordinatsystem gir varierende råvarer. Flytt kartutsnittet med pilene og velg en sektor for å vise retning og avstand til sentrum. Radar → Send probe henter 12 kobbermalm og 6 titanmalm én gang per sektor. Sonden er ute i 75 sekunder før ferdighetsbonuser. Du kan fly videre. Sonder som allerede var på vei til en planet får fullføre i eldre lagringer. Et sjeldent vraksignal gjelder sektoren, og du leter selv etter vraket. Send en bergingsbot når du finner det. Anomalier, romdyr og ruiner er svært sjeldne. Bare én kandidat i en radius på fem sektorer kan bli synlig. Startområdet har ingen nye signaler. Eldre skanninger og undersøkte signaler beholdes. Anomalier vises underveis med gjenværende tid, og etterpå merkes de som undersøkt. Hvert signal gir forskningspoeng én gang. Arbeid utenfor skipet utføres av boter. Oppdrag finner tilbake til skipet selv etter sektorbytte.

## Lyd i V2

Trykk M eller bruk høyttaleren under zoomknappene. Lyd er av første gang. Volumkontrollen vises ved berøring, peker eller tastaturfokus. Volum og demping huskes separat fra spillet, og etter gjenåpning starter lyden først ved brukerhandling.

Spillet bygger inn 19 av de opprinnelige OGG-filene og bruker den samme syntesen som V1 for utvinning og belønninger. Gruveverktøyene har i tillegg egne korte trefflyder. Du hører motorpådrag, innsamling, salg, sjeldne signaler, oppdrag, installasjoner, forskning og nivåer. Åpne Radar for manuell ping. I interiøret med V høres også skipet, skritt, botene, sveising, sluser og aktivt maskineri. Stjernene har ingen lydkulisse eller kontinuerlig musikk.

Ved bytte til en skjult fane stopper lydene. Ved retur starter bare løpende aktivitet på nytt. Korte lyder har en felles grense på to samtidige avspillinger. Det er ingen lydkø i lagrede spill.

## Lagring og kjøring

Eldre V2-lagringer beholder lager, kreditter og bestillinger. Ved første åpning beregnes XP og forskning fra tilgjengelig historikk. Lagringer uten romkoordinater beholder de tidligere festeplassene. Prisene og progresjonen må fortsatt vurderes i en lengre spilløkt.

Kjør `npm run dev` og åpne `/v2.html`. Kjør `npm run build:v2` for én lokal HTML-fil i `dist/v2/v2.html`. Standardbygget skriver til `dist` og kan rydde bort denne filen. V2 trenger WebGL 2. Fremdrift lagres i nettleseren under `idle-space-game.flight2.prototype.1`. Gjenåpne samme fil i samme nettleser. Det opptjenes ingenting mens spillet er lukket. Bruk én fane om gangen.

Kjør `npm test -- tests/flightV2.test.ts tests/flightDeckV2.test.ts tests/flightSound.test.ts tests/shipAudio.test.ts` for den isolerte simuleringen.
