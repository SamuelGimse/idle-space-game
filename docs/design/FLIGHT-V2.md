# Idle Space Game V2 – flyging og automatisk industri

Spillprøven bygger på avklaringene med eieren 16. desember 2026. Den har en egen inngang i `v2.html` og en separat lagring. Denne beskrivelsen gjelder V2. [Arbeidsplanen](../../Arbeidsplan.md) er fortsatt prosjektets eneste arbeidsliste.

## Du har alltid roret

Du velger hvor du flyr, hva du selger og hvordan du bygger ut skipet. Pip er i drift fra starten og fordeler senere arbeidet med botene du finner. Callum og Ellie har sitt eget hverdagsliv om bord. Søvn, måltider, installasjoner og oppdrag skal aldri ta styringen fra spilleren.

Skipet er en åpen 3D-modell i Three.js. Kameraet ser ned på dekket fra en fast vinkel. Skroget kan svinge jevnt gjennom 360 grader. Interiøret, glassbroen, reaktoren og personene vises i samme perspektiv. Skjermbildet eieren sendte er stilreferanse for lesbarhet, varme arbeidslys og kalde flater. Spillet bruker ingen pikselgrafikk eller ferdigtegnede retninger.

- W gir skyv fremover. S gir revers. A og D svinger. Slipper du, fortsetter skipet av egen fart. Hold mellomrom eller Brake for å stoppe helt.
- Dra i verdensrommet med mus eller finger for å styre mot en retning. Kort drag gir lite skyv. Hjulet eller pluss og minus justerer zoom.
- Klikk en asteroide for å prioritere den innenfor rekkevidde. Ellers velger den lille Mining Cannon nærmeste mål. Synlige fragmenter trekkes inn med magnet og går rett på lager.
- Klikk salgspoden ved broen eller åpne Sales pod. Kryss av varene du vil selge. Full pod drar selv. Send now sender den tidligere. Først ved retur får du betalt.

## Fra malm til salg

I starten selges rå malm til faste priser. Målet er 10–15 minutter med aktiv flyging til første smelter. Prøven bruker 720 kreditter. Tempoet avhenger av kurs, tidligere kjøp og hva du beholder.

| Utstyr | Automatisk produksjon | Grunnpris i prøven |
| --- | --- | --- |
| Uten maskiner | Jernmalm, kobbermalm, titanmalm | 2, 3, 5 |
| Smelter I | Jernmalm → jernstang | 5 |
| Smelter II | Også kobbermalm → kobberstang | 7 |
| Smelter III | Også titanmalm → titanstang | 10 |
| Komponentpresse | Jernstang + kobberstang → krets | 21 |
| Monteringsmaskin | Krets + titanstang → drivkjerne | 55 |

Hver råvare følger én produksjonslinje. Forskning forbedrer utgaven og verdien automatisk med samme innsatsvarer. Utvinning og varetransport gir bedre ferdigheter ved bruk. I prøven øker forskning verdien på alle foredlede varer i tre trinn, også varer på lager. Prisen for en utsendt pod er låst.

Siste avklaring om salg gjelder hele lageret. Prøven fjerner automatisk salgskrysset for innsatsvarer når en ny oppskrift blir tilgjengelig. Du kan krysse dem av igjen. Lasting prioriteres når det er plass i en tilkoblet pod. Ledige materialer kan fortsatt brukes mens poden er borte. Uten kobber blir usolgte jernstenger liggende til pressen kan bruke dem.

## Bygging og strøm

Åpne Shipyard, velg maskin og velg plass før bestilling. Et serviceskip følger deg. Mekanikerbotene monterer utstyret på turen. Betaling skjer ved bestilling, kapasiteten blir tilgjengelig ved ferdig montering. For lite ledig strøm blokkerer kjøpet. Spilleren kan utvide eller forbedre solcelleanlegget og oppgradere reaktor, motor, magnet, gruveutstyr og pod.

## Utforsking

Radar og sektorkart beholdes. All flyging er manuell. V1s biomer og koordinatsystem gir varierende råvarer og planettyper. Planetene er landemerker. En sonde kan hente mineraler mens du flyr videre. Et sjeldent vraksignal gjelder sektoren, og du leter selv etter vraket. Send en bergingsbot når du finner det. Andre signaler kan undersøkes med skanning og oppdrag. Arbeid utenfor skipet utføres av boter. Oppdrag finner tilbake til skipet selv etter sektorbytte.

## Hva prøven dekker

Den lokale prøven har to ledige maskinplasser og én utvidelse, en lokal kartvisning på 5 × 5 sektorer og en enkel oppdragslogg. Vrak gir én hjelper hver. Dyr, ruiner og anomalier vises som undersøkbare signaler. Callum og Ellie har enkle bevegelser. Omfattende familierutiner, visuelle arter, hele galaksekartet og fri bygging av vilkårlige rom er ikke implementert. Priser, oppdragstider, effektbehov, oppskrifter og funnrater er foreløpige testverdier.

Kjør `npm run dev` og åpne `/v2.html`. Kjør `npm run build:v2` for én lokal HTML-fil i `dist/v2/v2.html`. Standardbygget skriver til `dist` og kan rydde bort denne filen. V2 trenger WebGL 2. Fremdrift lagres i nettleseren under `idle-space-game.flight2.prototype.1`. Gjenåpne samme fil i samme nettleser. Det opptjenes ingenting mens spillet er lukket. Bruk én fane om gangen.

Kjør `npm test -- tests/flightV2.test.ts` for den isolerte simuleringen.
