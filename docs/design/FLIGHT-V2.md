# Idle Space Game V2 – flyging og automatisk industri

V2 bygger på avklaringene med eieren 16. desember 2026. Den har en egen inngang i `v2.html` og en separat lagring. Denne beskrivelsen gjelder V2. [Arbeidsplanen](../../Arbeidsplan.md) er fortsatt prosjektets eneste arbeidsliste.

## Friendly og Survival

Friendly er den opprinnelige, endeløse V2-flygingen. Den beholder samme lagringsnøkkel, industri og prestisje. Knappen **Survival** åpner Blackout (`v2.html#survival`) med et eget skip og lagringen `idle-space-game.flight2.prototype.1.survival`. Pauseknappen eller Esc åpner menyen der **Back to Friendly** tar deg tilbake til den fredelige flygingen. Ved gjenåpning venter en aktiv runde på **Resume flight**.

Survival starter med én lett kanon. Den gjør 3 skade per skudd, har rekkevidde 35,5 m og lader på 1,5 sekunder. Første jeger trenger tre treff. I pausemenyen kan du velge **New run** og bekrefte at runden skal erstattes. Rekordene blir med videre.

Før avgang velger du **Orra**, **Kaar** eller **Vael**. Valget gjelder hele runden, også sjefer og forsterkninger. En ny runde husker forrige valg og lar deg velge på nytt. Lagrede runder uten fraksjon fortsetter med Orra.

Hver fraksjon har seks vanlige fiendetyper. Av 20 vanlige fiender følger 16 skipet, to flyr sakte i mønster og to driver rundt og skifter kurs. Orra flyr i åttetall, Kaar går i bane rundt en stein i nærheten og Vael flyr i S-svinger. Fiender skader skipet ved kontakt.

Hver bølge varer i 70 sekunder. Alle fiender flyr inn fra utsiden av kamerabildet. Startposisjonen følger utsnitt, zoom og kameravinkel. Første jeger kommer etter fem sekunder. Deretter kommer én om gangen med omtrent 10–12 sekunders mellomrom i første bølge. I andre bølge starter den andre angriperen 7 m lenger unna enn i senere bølger. Ved kontakt tar skipet 2 mindre skade i første bølge og 1 mindre i andre. Fra tredje bølge gjelder vanlig skade. Gruppene vokser med ett individ per bølge opp til elleve, og tiden mellom gruppene blir kortere.

Etter sju minutter kommer den første sjefen. En stiplet linje varsler retningen før et utfall. Ett minutt senere kommer en sjef som tilkaller forsterkninger. De to veksler hvert minutt. Orra har The Maw og Brood Mother, Kaar har Stone Warden og Moonheart, og Vael har Triarch og Hive Carrier. Etter første sjef øker fiendenes helse raskere for å holde tritt med våpenkjøpene.

**Skrogreparasjon.** Etter fire sekunder uten treff reparerer skipet automatisk ett skrogpoeng i sekundet. Hver Vacuum flask gir ett ekstra poeng i sekundet. Skrogmåleren viser nedtellingen etter treff og blir grønn mens reparasjonen pågår.

**Kamp og gjenstander.** Fiender slipper turkise kjerner som gir XP når de fanges opp. Fire kjerner fra jegere gir første nivåvalg. Fra nivå L krever neste nivå 4 + (L − 1) × (L + 2) XP. Fra nivå 5, 10 og 20 kreves henholdsvis 32, 112 og 422 XP. Overskytende XP blir med videre. Velg én av tre belønninger med mus, berøring eller 1–3. Hver monterte våpentype under Mk 10 legger ett kort for gratis oppgradering i kortstokken. Kortet trekkes med samme vekt som en vanlig gjenstand. Det gir ett våpennivå og bruker ett valg. Når alle monterte våpen er på maks, tilbys tre gjenstander. Flere eksemplarer av samme gjenstand øker effekten. Det finnes 76 gjenstander fordelt på tre sjeldenhetsgrader. Sjeldne gjenstander dukker opp fra nivå 4. De to første valgene inkluderer alltid Tungsten core. Menyer og nivåvalg setter hele runden på pause.

**Menyer.** Build har Mining, Crafting, Ship og Combat. Under Ship kan du plassere solcellepaneler, bygge på skroget, installere motor nummer to og kjøpe fraktboter fra 110 kreditter. Upgrade viser Combat, Ship, Crafting og Mining. Skipet åpnes i pause, og et trykk på pilen over en installasjon viser pris og en sammenligning av verdiene før og etter oppgraderingen. Bestilte nivåer inngår i utgangspunktet for neste bestilling. Ved lukking fortsetter den forrige kameravisningen. Callum og Ellie sitter i stolene sine. Forskning og Crew er kun i Friendly.

**Items.** Alle 76 gjenstander og sju våpen har egne 2D-illustrasjoner. Nivåkort, pausemeny, butikk og frontkapsel bruker de samme motivene. Hver gjenstandstype har ett feste på nesen, kragen eller langs kanten av frontkapselen. Velg en montert gjenstand under Items for å finne den med ring og navneskilt. Flere eksemplarer øker effekten. Items viser alle monterte effekter og katalogen. Våpentilbehør krever at våpenet er installert før det kan trekkes. Trigger spring gir 5 % høyere skuddtakt, Sunglasses gir fem prosentpoeng ekstra sjanse for kritiske treff, og Space Cocaine gir 15 % høyere angrepshastighet i fire sekunder etter et drap.

**Inventory.** Workforce viser uteflygende gruveboter og opptatte fraktboter mot total kapasitet. Utvunnet malm telles ved utvinning, og salg telles ved retur. Balansen er forskjellen i antall enheter de siste 60 spillsekundene. Lager viser tilgjengelig beholdning. Malm under transport, på maskiner og i salgspoden er ikke inkludert i beholdningen.

**Våpen.** Build → Combat viser våpen du kan kjøpe. Upgrade → Combat viser bare monterte våpen. Du har fem våpenplasser inkludert startkanonen. Du kan bygge flere av samme type, også startkanonen. Hver installasjon bruker én plass. Kopiene deler våpennivå og skyter fra hvert sitt feste. Flere Razor halo gir flere blader i samme ring. Eldre runder beholder alle monterte våpen og kan oppgradere dem. Du kan kjøpe raketter, gjennomtrengende stråle, roterende blader, kjedelyn, bombekaster og angrepsboter. Våpnene skyter automatisk på skapninger og kan oppgraderes til Mk 10. Våpen, gjenstander og kreditter følger runden. Lagring og gjenopptakelse bevarer dem.

**Attack bots.** Ett kjøp gir to angrepsboter og bruker én våpenplass. Grunnprisen er 180 kreditter. Botene velger helst forskjellige mål innenfor 50 m fra skipet, skyter med blå laser fra opptil 35 m og vender tilbake når det er tomt for mål. Hver bot gjør 4 skade per treff på Mk 1 og får 2 ekstra per nivå. Flere sett deler oppgraderinger og har uavhengige skuddtider. De bruker ingen gruveplasser.

**Gruvedrift.** Startboten går automatisk etter nærmeste tillatte malm fra første øyeblikk. Klikk på en asteroide for å prioritere den. Når feltet er tomt, fly videre til neste forekomst. Kjøp gruve- eller boretårn under Build → Mining. Fem tårn er maks, inkludert starttårnet og bestillinger. Hvert tårn har én bot fra start, to fra Mk 4 og tre fra Mk 9. Opptil 15 boter flyr med egne avgangstider og egen last. Første nivåvalg tilbyr raskere gruvedrift. Deretter kommer et gruvevalg minst ved nivå 5, 8, 11 og videre. Gjenstander kan øke arbeidstempo, flyfart, rekkevidde eller kraft. Under Upgrade → Mining velger du bot per plass. Gruveboten gjør ett kutt innenfor 69,5 m. Boreboten velger et mål innenfor 42 m og blir der til asteroiden er tom. Hvert kutt tar 45 % lengre tid. Hele lasten følger boten hjem til skipet, også ved sektorskifte. Slår du av malmen i filteret, avbrytes jobben og boten tar med det den har hentet. Endringer gjelder neste tur. Alle plasser deler oppgraderinger. Eldre gruvekanoner i Survival blir til botplasser. Sektorprober, handelsruter og passiv malm fra flåten er deaktivert i Survival.

**Påbygg.** Nye tårn, maskiner og kampvåpen inkluderer en skrogseksjon. Velg et festepunkt på skipet eller i listen før kjøpet. I Survival vises fem ledige sideplasser på hoveddekket. Hvert nytt påbygg flytter den valgte kanten ett rom utover. Dette gjelder også tomme skrogseksjoner. Gamle skip beholder formen sin. Oppgraderinger beholder plasseringen. Maskiner og tårn må monteres av mekanikere før de kan brukes. På gruvetårnet vises én skinne per bot. Boretårnet har en todelt takluke som åpner seg for avgang og retur. Våpen står på pansrede dreiekranser. Kun smelter, presse og montør finnes i rommenyen. Ved innlasting av eldre runder refunderes utgåtte rom og handelsruter. Ekstra tårn over grensen legges på lager.

Utenfor startsektoren trekkes hematitt (Fe) med 56 %, kobberkis (Cu) med 28 %, rutil (Ti) med 12 % og gibbsitt (Al) med 4 %. Titan krever Mk 2 og aluminium krever Mk 3 på gruvetårnene. Startsektoren har jern og kobber. Salgspoden drar som standard med seks enheter, og første rundtur tar 30 sekunder før bonuser. På nivå 4 tar turen 24 sekunder og på nivå 120 tar den 20 sekunder. De tre første salgene i hver runde gir 6 ekstra kreditter per enhet for opptil seks enheter per last. Seks Fe gir dermed 108 kreditter i starten og deretter 72 før andre bonuser. Allerede etter første last kan du oppgradere startkanonen for 70 eller gruvetårnet for 95. Poden beholder avtalt pris hvis spillet oppdateres underveis.

**Gullårer.** Utenfor startsektoren har 9 % av jern- og kobberasteroidene gullårer. Se etter gylne striper og Au-merket på radaren. Gruve- og boreboter leverer vanlig malm og gir i tillegg 6 kreditter per enhet når de kommer hjem. Gull bruker ingen egne lagerplasser og teller ikke som et podsalg.

| Vare | Malm | Stang | Plate | Ferdig del |
| --- | ---: | ---: | ---: | ---: |
| Fe | 12 | 24 | 42 | 78 |
| Cu | 18 | 36 | 63 | 117 |
| Ti | 30 | 60 | 105 | 195 |
| Al | 45 | 90 | 158 | 293 |

Tabellen viser kreditter per enhet før gjenstander og salgsbonuser. Tårn nummer 2–5 koster 240, 420, 720 og 1 140 kreditter. Bestillinger teller med. Første felles tårnoppgradering koster 95. Det første ekstra solpanelet koster 60 kreditter. Startpanelet gir 4 kW, nok til smelteren. Flere paneler og økt solcelleeffektivitet dekker resten. Ved innlasting refunderes tidligere investeringer i reaktor, botaktuatorer, lugar og flycomputer. Hvis det mangler strøm til installerte eller bestilte maskiner etterpå, legges det til solpaneler.

**Kjøpsvalg.** I [Vampire Survivors](https://vampire.survivors.wiki/w/PowerUps) påvirkes prisen på permanente forbedringer av både rang og tidligere kjøp. I [Deep Rock Galactic: Survivor](https://deeprockgalactic.wiki.gg/wiki/Survivor%3AMid-dive_Upgrades) finansierer mineraler ulike typer oppgraderinger mellom etappene. Her har spilleren én lommebok og kan handle gjennom hele runden. Et nytt kampvåpen koster grunnprisen ganger 1 + 0,09 × N × (N + 3), avrundet til nærmeste kreditt. N er antall tilleggsvåpen allerede montert. Oppgradering av et montert våpen følger bare våpenets egen rang. Dette gjør det mulig å spesialisere seg uten at alle oppgraderinger blir dyrere.

**Produksjon.** Smeltere lager stenger, presser lager plater og montører lager deler. Du kan bygge fem av hver type, inkludert bestillinger i kø. Maskiner av samme type deler oppgraderinger og kan arbeide parallelt. Hvert trinn behandler alle fire materialene fra første nivå. Sluttproduktene er panser (Fe), induktor (Cu), turbinrotor (Ti) og radiator (Al). Botene flytter lasten automatisk. Valg i Sales pod styrer hva som selges. Maskinene starter på henholdsvis 135, 330 og 650 kreditter. Prisen per nivå er grunnpris ganger 1,75 opphøyd i gjeldende nivå, avrundet til hele kreditter. Ingen fast nivågrense. Hvert nivå øker farten, mens kapasiteten øker ved milepæler. Friendly beholder de opprinnelige maskinene, oppskriftene, mineralene, prisene og gruvevåpnene.

Når skroget når null, er runden slutt. Neste runde starter med nytt skip, null last og grunnutstyr. Rundeteller og rekorder beholdes. Prestisje er forbeholdt Friendly.

## Du har alltid roret

Du velger hvor du flyr, hva du selger og hvordan du bygger ut skipet. Pip er i drift fra starten og fordeler senere arbeidet med botene du finner. Callum og Ellie har sitt eget hverdagsliv om bord. Søvn, måltider, installasjoner og oppdrag skal aldri ta styringen fra spilleren.

Startskipet har én sentrert motor, to små maskinplasser, last og lugar. Kjøkkenet er fjernet. Den første motoroppgraderingen gir to motorer når mekanikerne er ferdige. Skipet er en åpen 3D-modell i Three.js. Kameraet ser rett ned på skroget under flyging og vipper 27 grader når dekket åpnes. Visningen kan roteres i planet uavhengig av skipet. Skroget kan svinge jevnt gjennom 360 grader. Interiøret, glassbroen, reaktoren og personene vises i samme perspektiv. Skjermbildet eieren sendte er stilreferanse for lesbarhet, varme arbeidslys og kalde flater. 3D er standard. Knappen **3D / PIXEL** eller G bytter grafikk mens spillet går. Pikselvisningen bruker V1-tegningene av Callum, Ellie og Pip på åpent dekk og i mannskapsmenyen. Skrog, påbygg, rom, spesialanimasjoner og verdensrom tegnes på et grovere pikselrutenett med egen palett. Styring, zoom og fremdrift er felles. Nettleseren husker grafikkvalget separat fra lagringen.

- W gir skyv fremover. S gir revers. A og D svinger. Sideveis drift dempes i svingene. Når du slipper gassen, glir skipet et kort stykke og stanser. Hold mellomrom eller Brake for å stoppe helt.
- Dra i verdensrommet med mus eller finger for å styre mot en retning. Kort drag gir lite skyv. Hjulet eller pluss og minus justerer zoom mellom 0,25× og 2,6×. Utvidet sikt endrer ikke rekkevidden for gruvedrift og sonder.
- Hold høyre museknapp og dra sidelengs for å rotere kartet. Q og E roterer, og R tilbakestiller kamera og zoom. På berøringsskjerm kan kameraknappen velges før du drar. Trykk igjen for å styre skipet.
- Maksimal svingfart er omtrent 53°/s. Skipet bruker nær sju sekunder på en hel runde. Vanlige sektorer har null til to asteroider. Planetene er tatt ut inntil videre. Bakgrunnen og stjernene er dempet.
- Klikk en asteroide for å prioritere den innenfor rekkevidde. Én Prospector og vanlige våpen velger ellers den nærmeste tillatte asteroiden innen rekkevidde. Flere Prospectors fordeler seg først på asteroider med færrest droner og velger tilfeldig ved lik bemanning. Gruveboten leverer direkte til skipet. Løse malmbiter fra andre våpen ligger igjen ved asteroiden til de er innenfor magnetfeltet. Den stiplede sirkelen viser feltet og tallet ved nærmeste malmhaug viser hvor mye nærmere du må fly. Startfeltet har 18 m radius. Magneten gir 2,5 m ekstra radius per nivå i 40 trinn uten å endre rekkevidden til gruveverktøyene. Malm på vei inn følger skipet. Malm som ligger igjen, lagres på stedet.
- Klikk salgspoden i det egne rommet akter på styrbord side eller åpne Sales pod. Kryss av varene du vil selge. Som standard drar full pod selv. Startpoden har 18 plasser. Velg Full, 6 eller 12 under Auto-send. Etter hvert får du flere valg. Send now sender den tidligere. Først ved retur får du betalt.

- Odyssey er valgt ved første åpning av denne utgaven. Eldre V2-lagringer får dette utseendet én gang. Startpanelet har tre felt og gir 4 kW. De tre første effektivitetsoppgraderingene folder ut to felt til på hvert panel. Build → Hull → Starter panel flytter startpanelet gratis mellom sidene. Nye paneler monteres vinkelrett på babord eller styrbord side. Salgspoden har gullfolie og egen sluse. Motorene har blått eksoslys.
- Skroget åpnes ved 1,4× zoom og lukkes igjen ved 1,25×. V eller lagknappen bytter visning manuelt. I Build → Hull kan du bla gratis mellom ti spillbare visuelle stiler. Hver har egen 3D-geometri, materialer og lys. De deler lager, produksjon, oppgraderinger og lagring. Odyssey har egen romplan med glassbro og en utvendig sluse for hvert maskinrom. Valget endrer ingen verdier i økonomien.
- Ti ekstra festepunkter kan fylles fra et utvalg på 19 gruveverktøy. Build → Mining lar deg montere flere av samme type, også ekstra Mining Cannon. Hver kanon har egen skuddtakt og eget feste. Eksemplarer av samme type deler oppgraderinger. Den innebygde Prospector Bay har eget feste og deler oppgraderinger med ekstra gruveboter. Første oppgradering koster 58 kreditter. Nye våpen starter på 6 300 kreditter. Legg en montert kanon på lager med Store under Upgrade for å frigjøre festet og effekten. Mekanikerne kan montere den gratis på nytt fra Build. Hver type har egen rekkevidde, rytme og utvinning. Prioritert mål gjelder alle innen rekkevidde. Asteroiden krymper og avgir steinsplinter. Ved levering til lageret summeres funn for samme grunnstoff i korte puljer, for eksempel +4 Fe. Lageret skiller fremdeles mineralene.

## Fra malm til salg

I starten selges rå malm til faste priser. Målet er 10–15 minutter med aktiv flyging til første smelter. Smelteren koster 720 kreditter. Tempoet avhenger av kurs, tidligere kjøp og hva du beholder.

| Utstyr | Automatisk produksjon | Grunnpris |
| --- | --- | --- |
| Uten maskiner | Hematitt, kobberkis, rutil | 2, 3, 5 |
| Smelter I | Jernmalm → jernstang | 5 |
| Smelter II | Også kobbermalm → kobberstang | 7 |
| Smelter III | Også titanmalm → titanstang | 10 |
| Komponentpresse | Jernstang + kobberstang → krets | 21 |
| Monteringsmaskin | Krets + titanstang → drivkjerne | 55 |
| Spolevikler | Drivkjerne → fluksspole | 105 |
| Ionekammer | Fluksspole → ionemotor | 210 |
| Hoppmotorsmie | Ionemotor → hoppmotor | 460 |

Hver råvare følger én produksjonslinje. Forskning forbedrer utgaven og verdien automatisk med samme innsatsvarer. Utvinning og varetransport gir bedre ferdigheter ved bruk. Metallurgi øker verdien på alle foredlede varer ved hvert nytt trinn, også varer på lager. Prisen for en utsendt pod er låst.

Siste avklaring om salg gjelder hele lageret. Spillet fjerner automatisk salgskrysset for innsatsvarer når en ny oppskrift blir tilgjengelig. Du kan krysse dem av igjen. Lasting prioriteres når det er plass i en tilkoblet pod. Ledige materialer kan fortsatt brukes mens poden er borte. Uten kobber blir usolgte jernstenger liggende til pressen kan bruke dem.

## Mineraler og foredling

Radar → Minerals viser sektorene i et felt på 11 × 11. Spilleren kan søke på mineral, kjemisk formel, grunnstoff, symbol eller produkt. Avstandsknappen markerer nærmeste forekomst. Registeret teller mineraler som er hentet om bord ved utvinning i denne ekspedisjonen. Åpne en produksjonslinje for å se innsatsvarer, nivåkrav og priser. Sales pod har søk når mer enn åtte varetyper er tilgjengelige.

Det finnes 75 mineraler. Hvert smelteverksnivå åpner tre mineraler som gir det samme grunnstoffet. De første tre nivåene gir jern (Fe), kobber (Cu) og titan (Ti). Deretter følger Al, Zn, Sn, Pb, Si, Mg, Ni, Cr, Mn, Co, Ca, Li, Sb, Bi, V, Nb, Mo, W, Ag, Au, Pd og Pt. Mineralnavn og idealiserte formler bygger blant annet på [Australian Museum](https://australian.museum/learn/minerals/what-are-minerals/mineral-groups/) og [Handbook of Mineralogy](https://handbookofmineralogy.org/pdf-search/). Ett utvunnet produkt per mineral, mengder, priser og forekomster er spillregler.

I Radar → Ore filter kan du slå et helt grunnstoff av eller på, velge Only for å bare utvinne dette grunnstoffet, eller åpne Minerals og velge de enkelte mineralene. Valgene lagres separat fra salgsfilteret. All aktiverer også framtidige funn når de låses opp. None stanser utvinning. Last som er utvunnet, kommer fortsatt hjem. Beltedroner og sektorsonder følger valgene så langt ressursene deres rekker. Vrakfunn er berging.

Hvert våpen må selv oppfylle nivåkravet og eventuelt typekravet. Dette gjelder også for manuell prioritering, eksplosjoner, sprett og målsøkende raketter. Startskipet kan hente jern og kobber. Titan og aluminium åpner på våpennivå 2. De neste grunnstoffene frem til vanadium krever gradvis høyere nivå. Filteret viser de nøyaktige kravene.

| Grunnstoff | Våpennivå | Tillatte våpen |
| --- | --- | --- |
| Nb, Mo, W | 14, 16, 18 | Sonic core, Quarry bomb, Delay dart, Orbit saw, Rift projector |
| Ag, Au | 20, 22 | Prism array, Horizon lance, Solar cutter, Rift projector |
| Pd, Pt | 24, 26 | Gravity well, Rift projector |

Nye mineraler dukker opp utenfor startområdet på 3 × 3 sektorer. Tetthet, koordinater og ID-er er uendret. Tidligere påbegynte asteroider beholder sin opprinnelige malm. Utenfor startområdet har mer verdifull malm lavere sannsynlighet og krever mer gruvearbeid per enhet. Hematitt har 100 HP per enhet. Mineraler verdt mer enn åtte kreditter får ekstra motstand som vokser kvadratisk med prisen. Våpenoppgraderinger gir gradvis bedre gjennomtrengning. Ved nivå 31 gjenstår mineralets grunnmotstand. Målvisningen og radaren viser gjenværende HP til neste enhet. Fremdriften deles av våpnene og lagres på hver asteroide. Bare hele enheter gir malm og XP. Utstyr spesialisert på Fe, Cu eller Ti virker på alle tre mineralene i gruppen.

De 135 oppskriftene består av 75 smelteoppskrifter, fem ledd fra jernstang til hoppmotor, elleve legeringer og 44 videreforedlinger. Hvert trinn har én vei videre. Komponentpressen, monteringsmaskinen, spolevikleren, ionekammeret og hoppmotorsmien har hver elleve ekstra oppskrifter på nivå 2–12. Tabellen viser nivået hver maskin må ha for å lage sitt produkt i raden. Smelteverket har egne krav.

| Nivå | Presse | Montering | Vikling | Ionekammer | Smie |
| --- | --- | --- | --- | --- | --- |
| 2 | Al–Zn alloy | Honeycomb panel | Filament-wound shell | Ion-hardened shell | Micrometeoroid shield |
| 3 | Sn–Pb solder | Soldered terminal | Relay winding | Sealed contactor | Power distribution unit |
| 4 | Mg–Si alloy | Thermal fin | Helical heat pipe | Plasma-coated radiator | Heat rejection array |
| 5 | Nichrome | Resistance wire | Heating coil | Insulated heater | Thermal control unit |
| 6 | Co–Mn alloy | Magnetic core | Stator winding | Magnetic bearing | Reaction wheel |
| 7 | Ca–Li alloy | Anode foil | Wound electrode | Ion cell | Battery module |
| 8 | Bi–Sb alloy | Thermoelectric junction | Thermopile | Passivated sensor | Infrared spectrometer |
| 9 | Nb–V alloy | Superconducting strand | Solenoid | Confinement magnet | Plasma confinement ring |
| 10 | Mo–W alloy | Refractory filament | Cathode coil | Electron source | Ion thruster |
| 11 | Electrum | Signal contact | Antenna helix | RF resonator | Deep-space transceiver |
| 12 | Pd–Pt alloy | Catalyst mesh | Spiral catalyst bed | Catalytic reactor | Fuel cell stack |

## Gruveverktøy i bevegelse

Mass driver skyter enkeltprosjektiler. Ricochet spretter mellom opptil tre forskjellige asteroider. Quarry bomb har lang pause og påvirker også stein i nærheten. Seeker rocket søker nytt mål hvis den første asteroiden er tom. Prospector Bay starter med tre gruvekraft og seks sekunders syklus. Flere droner tar av med varierende mellomrom, følger ulike buer og fordeler seg rundt asteroiden. Hver tur får litt ulik ladetid og returfart. Avstanden i tid mellom oppskytingene skaleres med antall fester og oppgraderinger. De reserverer bare så mye arbeid som gjenstår, også når du har prioritert et mål. Dronen har to blå motorer og skyver fram to skjærehoder når den utvinner malm. Med last får den en gyllen kasse på ryggen og følger skipet tilbake til sitt eget feste. Delay dart teller ned tre sekunder fra treff. Orbit saw går i bane og kutter fire ganger. Gravity well trekker ut malm i tre pulser fra opptil fire asteroider. Verktøyene følger automatisk målvalg og prioritering. Flyging, nedtelling og botlast lagres når spillet lukkes.

## Bygging og strøm

Åpne Build, velg maskin og velg plass før bestilling. Bruk Upgrade for å forbedre utstyr du allerede har eller har bestilt. Du kan bestille flere ting på én gang. Opptil sju serviceskip arbeider parallelt. Flere jobber på samme sted venter på tur, og rom, effekt og nødvendig produksjonsutstyr må være på plass før avhengige jobber starter. Hver bestilling tar 12 sekunder før bonuser fra mekanikere og byggere. Prisen, monteringsstedet og ledig effekt regnes med alle tidligere bestillinger i køen. Køen lagres når spillet lukkes. Serviceskipene manøvrerer ved siden av skroget. Hvert sender ut to mekanikerboter som sveiser på flere steder og vender tilbake før avreise. Betaling skjer ved bestilling, kapasiteten blir tilgjengelig ved ferdig montering. For lite ledig strøm blokkerer kjøpet. Spilleren kan utvide eller forbedre solcelleanlegget og oppgradere reaktor, motor, magnet, gruveutstyr og pod.

### Livet om bord

I Odyssey følger bregnene den buede vinduskarmen på broen. En belyst dyrkingshylle er bygget inn ved skrivebordet i lugaren. Rankene henger over hyllekanten. Plantene er en del av innredningen og krever ingen oppfølging.

Lugaren har vevd løper, leselys, familiebilder og to køyer med hvert sitt lappeteppe. Ellie har med bamsen. Teppene følger døgnrytmen til Callum og Ellie. Påbyggene har vinduer som vises fra begge sider av skroget. Et ledig rom brukes til oppbevaring frem til maskiner blir montert.

Ett døgn tar 36 minutter med aktiv simulering. Lys og familierutiner følger klokken i lagringen. Ny flyging starter kl. 08.00. Crew viser pågående aktivitet og de neste tre gjøremålene per person. Callum sitter ved spakene, går til arbeidsstedene, inspiserer reaktoren, spiser med Ellie og legger henne før han går siste runde og sover. Ellie har eget sete ved siden av piloten. Alle ti skrogene følger døgnrytmen med elleve leker og tre felles hendelser fra V1. Crew → Family memories lagrer første gang de leker sammen, vasker hendene sammen og leser ved leggetid. Ellie ser på opptak fra skanninger i sitt eget sete og beundrer botenes medaljer når hun bygger lekemuseum. Glassruten på broen er synlig med åpent tak.

### Rom og dekk

I Build → Hull → Hull extension viser gult på plantegningen hvor bestillingen havner. Lengthen flytter motorene og reaktoren akterover og føyer til en seksjon med gjennomgående midtgang og ett rom på hver side. Sju seksjoner gir 14 nye romplasser og mer enn dobbel lengde. Along hull bruker ledige sidefester. Beside bygger sidefløyer og Link forlenger en fløy på langs mellom stasjonsseksjoner. Above og Below gir to dekk over og to under hoveddekket. Klikk på markørene på skipet for å plassere rom, maskiner, våpen og solcellepaneler. Listen kan skjules. Du kan bestille 48 utvidelser og bruke rom i kø som fundament. V åpner interiøret. Velg D1–D3 eller B1–B2 for å se rommene. Botene tar heisen mellom dekkene.

Rom kjøpes fra Build → Rooms. Alle kan forbedres til nivå 25 fra Upgrade → Rooms. Smelteverk, presse og monteringsmaskin foredler varene. Laboratoriet øker forskningsfarten, verkstedet bygger ekstra boter ved bestemte nivåer, observatoriet utvider rekkevidden, hangaren øker sondelasten og fraktterminalen gir større pod og bedre priser. Grunnskipet har også oppgraderinger av lugar, bro og transportboter.

Alle seks produksjonsmaskiner og alle seks støtterom kan bygges flere ganger. Hver kopi krever en egen plass og egen strøm, og alle av samme type deler oppgraderingsnivå. Produksjonsmaskiner behandler ett, to eller tre sett med råvarer på de første nivåene. Deretter kommer et ekstra sett hvert tredje nivå og høyere fart ved hvert kjøp. Hver produksjonsmaskin har egen kø og plass til én ferdig serie. Hager deler vekstsyklus, og flere hager gir større avling. Verkstedene gir opptil seks boter hver og øker transportfarten.

Pip og de andre botene patruljerer i ledige perioder. Tiden regnes ut fra hele reisen, inkludert etasjeskift og returen til patruljeruten. De kan frakte opptil tre varer per tur til poden, kurérer tar seks. Crew → Bot roster viser sju spesialiteter, gjeldende oppdrag og medaljer for første vellykkede levering. Boter etter Pip får også ett av seks understell i fast rekkefølge. Vedlikeholdsboten øker produksjonsfarten, kartleggingsdronen korter ned undersøkelser, kuréren øker nyttelasten, restaurerte boter henter titan fra vrak, universalboten frakter raskere og kombidronen hjelper til med både gruvedrift og berging. I Hydroponic garden sår, vanner og høster botene mat til måltidene. Et måltid gir 25 % ekstra XP og 15 % ekstra produksjonsfart i fire minutter.

### Langsiktige oppgraderinger

Motor, reaktor og botmotorer har 30 trinn. Solcelleeffektivitet, bro og lugar har 25. Med startpanelet er det mulig å ha 15 solcellepaneler. Senere oppgraderinger forbedrer ytelsen innenfor den eksisterende 3D-modellen. Verkstedene gir én bot per nivå til og med nivå 3 og videre ved nivå 10, 17 og 24. Hvert nivå etter det første øker også transportfarten.

Upgrade → Mining viser ytelsen med bestillinger i kø og hva neste kjøp gir. Alle 19 våpentyper går fra nivå 1 til 31. Verktøyene beholder nivået ved lagring og remontering. Mining cycle har 40 felles trinn. Prisene vokser raskere etter de første fem kjøpene.

- Ricochet starter med to sprett og får ett nytt per nivå. Den velger først nye steiner og kan deretter sprette tilbake til steiner med malm igjen.
- Seeker starter med én rakett, får én ekstra på nivå 2 og 3 og deretter hver tredje gang, opptil 12. De flyr i separate spiraler og søker nytt mål når en stein går tom.
- De andre verktøyene utvikler blant annet ladetid, utbytte, rekkevidde, antall mål, pulsrytme og last. En utsendt enhet beholder egenskapene fra utskytingen.

Upgrade → Ship gir salgspoden 120 trinn. De første fire gir tre plasser hver og reduserer grunnreisen fra 40 til 28 sekunder. Deretter gir hvert trinn én plass, ett prosentpoeng bedre pris og en litt kortere tur. På nivå 120 er det 146 plasser, 20 sekunders grunnreise og 116 % tillegg før fraktterminalen. Handel kan redusere reisetiden med opptil 25 %. Minstetiden er 15 sekunder. Avgang og innflyging tar 6,35 sekunder hver, inkludert åpning eller lukking av slusen. Prisen og reisetiden låses ved avreise.

Når en lokal spillfil finner en lagring fra før malmfilteret ble lagt til, får du velge mellom å starte på nytt og å fortsette. Crew → Reset flight lar deg slette hele den lokale V2-fremdriften, inkludert prestisje. Lyd og grafikk beholdes. Tiden står stille til spilleren velger Start flight eller styrer skipet.

## Nivåer og forskning

Research → Projects har fem fagfelt med 16 trinn. Det fjerde trinnet oppfyller fortsatt Odyssey-målet. Første trinn krever 100 RP, det fjerde 1 400 RP og det siste 304 000 RP i feltet. Utvinning, automatisering, logistikk, utforsking og handel har hver sin bonus. Velg hvilket felt som får poengene. Arbeidet fortsetter automatisk på neste uferdige felt. Laboratoriet gir ekstra poeng mens spillet går. Metallurgi forbedrer varene automatisk etter 150, 300 og 450 produksjonspoeng og deretter med økende mellomrom til Mk 20 ved 390 000 poeng. Hver foredlet enhet gir ett poeng og hver fullført skanning gir ti.

Skills viser fem ferdigheter med 30 trinn hver. Første trinn krever henholdsvis 400 utvunne malmenheter, 200 botleveranser, 48 nye sektorer, 20 salg eller 6 ekspedisjoner. Etter grunntrinnene øker kravet per nivå. Eldre lagringer får overført opptjente nivåer og fremdrift uten å endre faktisk antall salg, leveranser eller utvunnet malm. Handelsnivå 6–30 gir to prosentpoeng bedre salgspris per nivå. Flyging til nye sektorer, utvinning, produksjon, salg, installasjon og ekspedisjoner gir XP. Hvert nytt nivå gir fem forskningspoeng. Missions gir 15 mål i rekkefølge og tar hensyn til arbeid gjort før målet ble aktivt. Etter de første ti solgte drivkjernene teller også fluksspoler, ionemotorer og hoppmotorer i fraktoppdragene. De to første krever 20 enheter hver og gir 600 kreditter og 200 grunn-XP. Deretter øker kravet med fem enheter og betalingen med to kreditter per enhet for hvert oppdrag.

## Flåte og prestisje

Upgrade → Fleet åpner etter første smelteverk. Hver gruvedrone leverer én enhet av hver valgt og tilgjengelig basismalm (hematitt, kobberkis og rutil) til lageret hvert 30. sekund mens spillet går. Første drone koster 240 kreditter og prisen øker med 45 % per kjøp. Første handelsrute koster 1 200 kreditter og prisen øker med 32 %. Hver rute ganger salgsverdien med 1,10 og hver tiende gir i tillegg en faktor på 1,50. Verken droner eller ruter har fast nivågrense.

Research → Prestige viser stjernene en frivillig omstart gir. Stjerne nummer n krever 10 000 × n² kreditter i samlede betalte podsalg. Salg utover grensen teller videre. Bare nye stjerner kan hentes, og spilleren må bekrefte før skipet erstattes. Stjernene gir 10 prosentpoeng høyere salgspris hver selv etter at de er brukt.

Et nytt skip beholder familie, Pip, utseende, innstillinger, stjerner, salgshistorikk for prestisje og permanente fordeler. Rom, varer, aktive oppdrag, ferdigheter, forskning, flåte og vanlige oppgraderinger starter på nytt. Hvert trinn i en permanent fordel koster like mange stjerner som trinnnummeret. Velg mellom 180 kreditter nå og ved hver ny start, én fast gruvedrone, 15 % høyere bot- og produksjonsfart eller 15 % mer forskning fra aktivitet.

## Utforsking

Radar og sektorkart beholdes. All flyging er manuell. V1s biomer og koordinatsystem gir varierende råvarer. Flytt kartutsnittet med pilene og velg en sektor for å vise retning og avstand til sentrum. Radar → Send probe henter inntil 12 kobbermalm og 6 titanmalm én gang per sektor, avhengig av våpen og malmfilter. Hangaren øker mengden. Sonden er ute i 75 sekunder før ferdighetsbonuser. Du kan fly videre. Sonder som allerede var på vei til en planet får fullføre i eldre lagringer. Et sjeldent vraksignal gjelder sektoren, og du leter selv etter vraket. Send en bergingsbot når du finner det. Anomalier, romdyr og ruiner er svært sjeldne. Bare én kandidat i en radius på fem sektorer kan bli synlig. Startområdet har ingen nye signaler. Eldre skanninger og undersøkte signaler beholdes. Anomalier vises underveis med gjenværende tid, og etterpå merkes de som undersøkt. Hvert signal gir forskningspoeng én gang. Arbeid utenfor skipet utføres av boter. Oppdrag finner tilbake til skipet selv etter sektorbytte.

## Lyd i V2

Trykk M eller bruk høyttaleren under zoomknappene. Lyd er av første gang. Lydmikseren vises ved berøring, peker eller tastaturfokus. Volume styrer hele miksen. Mining styrer gruveverktøy og treff, Ore styrer innsamling, Ship styrer motor, mannskap, maskiner og radar, og Rewards styrer belønninger og salg. Volum og demping huskes separat fra spillet, og etter gjenåpning starter lyden først ved brukerhandling.

V2 lager 55 stereolyder lokalt, inkludert fire sammenhengende lydsløyfer. En bakgrunnstråd forbereder lydene ved aktivering. Ved behov kan spillet også lage enkeltlyder direkte. De opprinnelige OGG-filene er bevart i V1. Milepæler får lyd når det aktuelle kortet vises. Berging viser serienummer, opphav, egenskaper og en kort historie. Crew → Recent rewards lagrer de siste 48 kortene. De kan åpnes igjen uten å gi dobbel belønning. Gruveverktøyene har i tillegg egne korte trefflyder. Du hører motorpådrag, innsamling, salg, sjeldne signaler, oppdrag, installasjoner, forskning og nivåer. Åpne Radar for manuell ping. I interiøret med V høres også skipet, skritt, botene, sveising, sluser og aktivt maskineri. Stjernene har ingen lydkulisse eller kontinuerlig musikk.

Ved bytte til en skjult fane stopper lydene. Ved retur starter bare løpende aktivitet på nytt. Korte lyder har en felles grense på tre samtidige avspillinger. Det er ingen lydkø i lagrede spill.

## Grafikk på mobil

Når trykk er den primære pekemetoden, tegner både Friendly og Survival opptil 30 bilder i sekundet. Flyging og kamp følger medgått spilletid. 3D-visningen bruker opptil 1,2 millioner piksler, uten dynamiske skygger og flersampling. Tekst og markører tegnes separat med høyere oppløsning. I pauset Survival tegnes scenen på nytt når du endrer visningen eller snur skjermen. Løpende motor- og maskinlyder stopper i pausen.

## Lagring og kjøring

Eldre V2-lagringer beholder lager, kreditter og bestillinger. Ved første åpning beregnes XP og forskning fra tilgjengelig historikk. Tidligere rom på nesen flyttes til de nye seksjonene med innhold og bestillinger i behold. Prisene og progresjonen må fortsatt vurderes i en lengre spilløkt.

Kjør `npm run dev` og åpne `/v2.html`. Kjør `npm run build:v2` for én lokal HTML-fil i `dist/v2/v2.html`. Standardbygget skriver til `dist` og kan rydde bort denne filen. V2 trenger WebGL 2. Fremdrift lagres i nettleseren under `idle-space-game.flight2.prototype.1`. Gjenåpne samme fil i samme nettleser. Det opptjenes ingenting mens spillet er lukket. Bruk én fane om gangen.

Kjør `npm test -- tests/flightV2.test.ts tests/flightDeckV2.test.ts tests/flightSound.test.ts tests/shipAudio.test.ts` for den isolerte simuleringen.
