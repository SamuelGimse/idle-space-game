# Idle Space Game — full spill- og innholdsaudit

**13. desember 2026 · Compact Starter v4 / Deep Space**  
**Undersøkt main:** `f2345be65c8c4996a455f719e9672f9b7681a074`  
**Publisert kilde ifølge manifest:** `587ef562e4e2da0a472ee91ee3b36b53b00368fa`  
**Dokumentstatus:** audit og forslag til prioritering. Ikke ny aktiv arbeidsplan, ikke vedtatte balanseringstall.

## 1. Konklusjon

Spillet har nå en fungerende fysisk kjerne for flyging, restaurering, materialtransport, mining, familie, EVA og utforskning. Det er likevel vesentlig mindre innhold i den spillbare økonomien enn i den opprinnelige systemkatalogen. De fleste opprinnelige oppskrifter, teknologier og maskiner er bevart som design, ikke implementert som faktisk gameplay.

Det viktigste avviket er arkitekturen: dagens produksjon, byggeordrer, lagerreservasjoner og knapper er bygget rundt én materialtype per oppskrift og et lite antall globale maskintyper. Den opprinnelige katalogen har 74 av 79 oppskrifter med flere forskjellige ingredienser. En utvidelse til hele katalogen må derfor begynne med dette systemet, ikke med å tegne hundre nye rom eller kopiere eksisterende knapper.

**Anbefalt retning:** Behold det kompakte, mørke startskipet. La spilleren bygge et stort, individuelt skip med fysiske maskiner, alternative våpen- og utvinningsmoduler, selvstendige produksjonslinjer, forskning, sjeldne materialer, unike funn og gradvis automasjon. Behold eksisterende kostnader og lagringer mens grunnsystemene utvides. Teknologinivå må skilles fra maskinens tallnivå.

### 1.1 Nøkkeltall

| Område | Nåværende kildekode | Opprinnelig design / gap |
| --- | --- | --- |
| Materialer i hovedlager | 11 MaterialId-er | 30 opprinnelige ressurs-/komponenttyper, hvorav 25 faste og 5 tankstoffer. Seks gamle typer har direkte funksjonell motpart; Drive Fuel har en forenklet prototype. |
| Oppskrifter | 23 oppskriftsfamilier i recipes.ts: 4 smelting/gjenvinning, 5 crafting, 10 installasjon/drivstoff, 4 dynamiske utstyrsoppgraderinger | 79 R-oppskrifter. 74 bruker flere materialtyper. 28 av 79 lager en katalogført materialtype. Dagens ni ordinære vareproduserende oppskrifter er ikke samme sett. |
| Rom | 6 ordinære startrom + fast cockpit og motorrom + korridor | 12 ekstra rom foreslått i originalen. Fire funksjonelle spesialmoduler kan bygges nå, i tillegg til tre generiske romskall. Vanlige rom begrenset til 12 totalt. |
| Maskiner | Et begrenset sett startmaskiner, fire spesialiserte modul-fixtures og enkelte installasjoner | 59 opprinnelige M-oppføringer omfatter maskiner, romskall, verktøy, møbler og grunnfunksjoner. Ikke 59 unike industrimaskiner. |
| Forskning | Discovery Archive med 3 nivåer; utstyrsnivåer og lokale låser | 29 T-teknologier inkludert T00. Ingen samlet, kjørbar T00–T28-forskningsgraf funnet i src. |
| Utstyrsnivå | Smelter, greenhouse, workshop, probe, kanon og collector opptil L100; radar egen L1–3 | 6 opprinnelige femtrinns teknologiserier og 19 U-oppgraderinger. 71 visuelle familier / 355 nivåoppgaver i Nivakatalogen; dette er en kunstplan, ikke 355 fungerende maskiner. |
| Roboter | Pip transport/byggeverktøy, enkel mining-drone og prosessorkapasitet | 7 roller, 14 opphav og 42 navngitte robotforslag i robotkatalogen. Ikke 42 spillbare roboter. |
| Utforskning | 12 biomer, 8 planetmiljøer, 10 encounter-typer, 8 fauna-typer, 9 megastrukturtyper | Verden er kommet langt; mangler i hovedsak kobling til materialer, teknologier og varige gjenstandsinstanser. |
| Sjeldenhet | Arkiverte funn, prøver, sjeldne møter og unike Svale-funn | Common–Cosmic, individuelle egenskaper, opphav, museet og utvinning av Legendary-egenskaper er planlagt, ikke full implementasjon. |

**Avgrensning:** Tallene beskriver kode og kataloger på den låste revisjonen. Mat, drivstoff i separat tank, arkivbevis, restaureringer, byggeordre og utstyrsnivåer telles ikke som ekstra `MaterialId`-er eller ordinære vareoppskrifter. De historiske 42d/42e-byggene er ikke målet for denne auditen.

## 2. Hva som faktisk finnes i spillet

| System | Kildestatus | Viktigste gjenstående arbeid |
| --- | --- | --- |
| Startskip | Kompakt layout, rom og låst restaurering, fungerende PCs etter opplåsing. | Flere rommaler, fysisk installasjon av inventar, mer fleksibel ekspansjon. |
| Kjerneøkonomi | Lager, reservasjoner, kø, fysisk transport, smelting, crafting og installasjon. | Atomiske flerressursoppskrifter, per-maskin-kø, flere samtidige produksjonslinjer. |
| Restaurering | Cargo, smelter, workshop, maskiner og Pip; airlock og fysisk EVA. | Bruk samme jobbmodell for nye enheter. Ikke gjør Construction PC til krav for tidlig reparasjon. |
| Bygging | Blueprint, materialleveranse, korridorer, rom, flytting og fysisk arbeid. | Rom med egne installasjoner, duplikater, større skip, flere samtidige arbeidere. |
| Mining | Fysiske prosjektiler, health, fragmenter, magnet, unloading, scrapdrift, orbital debris. | Alternative extractor-typer, selvstendige mounts, selektive mineraler, is og dype lag. |
| Navigasjon | Manual, auto, cruise, orbit, kollisjon, bremse, grunnmotor/boost, kart. | Modulær motorflåte, forbedret kraftnett, warp, teknologibasert ressursjakt. |
| EVA | Drakt/tether, sluse, reparasjon, ruin- og faunaekspedisjoner. | Utskiftbart verktøy, installasjon på nye hardpoints, bedre service- og henteoppdrag. |
| Planetsonde | Fysisk launch/recovery og mining/survey i bane. | Velg mineral- og prøvetyper, flere sonderekkefølger og dedikerte hangarer. |
| Roboter | Pip, lading, transport og byggeverktøy. En basic mining-drone, prosessorslots. | Flere selvstendige roboter/droner, verktøyroller og produksjon av dem. |
| Kraft | Ett grunnsolpanel, batteri, effektfordeling; grunnleggende fuel feed. | Byggbare paneler/batterier/reaktorer, tank- og rørnett, kjøling og generatorer. |
| Familie | Callum er eneste menneskelige arbeidskraft. Ellie har døgnrytme, aktiviteter, måltider og observasjoner. | Mer variert hjem, egne rom, flere planter og hverdagsinteraksjoner; ingen industrielle barneoppgaver. |
| Forskning | Lab-fixture og restaurering, arkiv og discoveries. | Faktisk forskningsjobbkø, materialkostnader, teknologigraf og XP. |
| Loot | Svale-kiste, frø og registrerte artefakt-/faunabevis. | Individuell fysisk gjenstand, rarity, kvalitet, tradeoffs, identitet, museumsdisplay. |
| UI | Objektmenyer, HUD, Work PC, Construction PC, materialikoner med kostnad på handlinger. | Kategorisert byggekatalog, flerressurskostnader, per-maskin/mount-UI, teknologigraf. |
| Visuelt og lyd | Eksisterende pixelgrafikk, lys, karakteranimasjoner og spilllyd. | Nye funksjonelle silhuetter, av/på/damaged/byggestater, skalerbar assetkatalog. |
| Persistens og QA | Save/load, validering, migrering og CI/browser-suiter. | Generalisert migrering for maskininstanser og flerressursordrer; store skip, langtidsøkonomi og balansert playtest. |

Dette er en kode-/designdokumentaudit. Ingen ny testkjøring, manuell playthrough, ytelsesmåling eller visuell godkjenning ble utført i forbindelse med denne rapporten. Pages-deployment på undersøkt main var vellykket ved kontroll; main sin Phase 4-verifisering pågikk. Det er ikke en ny full releasegodkjenning.

## 3. Rom og byggearkitektur

### 3.1 Kompakt startskip — behold

| Fysisk rom | Utstyr / rolle i dag | Utvidelse |
| --- | --- | --- |
| Cockpit | Pilot, radar, Work PC, Construction PC, Ellies observasjonssete | Behold hele bredden. Oppgrader instrumenter; ikke dupliser fast cockpit. |
| Engine Bay | Reaktor, batteri og fuel tank | Behold fast akterseksjon. Nye motorer og kraftrom avlaster denne. |
| Cargo + Collection | Lager, magnetinntak, ladedokker | Skill mottak, lager og robotservice i utvidelser. |
| Greenhouse + Galley | Plante, kultivator, kjøleskap, kjøkken | Utvid til flere vekstbed og egen kjøkkenseksjon. |
| Living Quarters | To soveplasser, sitteplass, TV | Flyttbare møbler og flere familieaktiviteter uten tap av identitet. |
| Airlock + Probe | EVA og sonde | Dedikert probehangar, ekstra sluser senere. |
| Smelter | Ovn, sheet press, rod machine | Flere ovner og separat støperi/maskinering. |
| Workshop + Research | Workbench, fabricator, lab | Fysisk crafting og forskningslaboratorium skilles. |
| Korridor | Sammenhengende passasje og utvidelseshatcher | Retningsvalg, forgrening, forbindelse, trygge gangveier. |

Startskipet har seks ordinære rom på 5 × 5 gulvruter. Cockpit/motorrom er permanente endeseksjoner. Nåværende Construction PC har 11 byggeslag: tre generiske romskall (`workshop`, `storage`, `hullRoom`), fire spesialmoduler og fire korridortyper. Spesialmoduler er Advanced Workshop, Robot Bay, Probe Bay og Drone Dock. Generisk Workshop/Storage i kompakt utbygging tilfører ikke en ny funksjonell maskin gjennom `expansionEquipment`. Fire spesialmoduler tillates bare én gang hver. Grensen på 12 ordinære rom inkluderer de seks som finnes fra start, så det er bare seks nye ordinære romplasser i dagens modell. Denne grensen blokkerer et større romkatalogsystem.

### 3.2 Alle de 12 utvidelsesrommene i den gamle planen

De opprinnelige R- og T-ID-ene nedenfor er referanser til designkatalogen, ikke bekreftede runtime-unlocks. Prioritet er forslag til videre arbeid.

| Rom | Opprinnelig shell / tech | Planlagt størrelse | Audit av dagens funksjon | Prioritet |
| --- | --- | --- | --- | --- |
| Research Room | R05 / T01 | 5 × 5 | Lab i Workshop; ingen egen forskningsjobb eller tech-graf | P0 |
| Power Room | R59 / T03 | 5 × 5 | Ett batteri i Engine Bay, ikke utvidbar batteribank | P0 |
| Robotics Workshop | R16 / T04 | 6 × 5 | Robot Bay-spesialmodul og processor finnes; robotfabrikk mangler | P1 |
| Signal Room | R59 / T06 | 5 × 5 | Radar og arkiv finnes i cockpit; dedikert signalanalyse mangler | P1 |
| Salvage Shop | R16 / T02 | 6 × 5 | Smelter gjenvinner scrap; sortering og demontering mangler | P0 |
| Refining Room | R16 / T09 | 6 × 5 | Kun grunnleggende drivstoffoppskrift ved tanken | P1 |
| Drone Hangar | R16 / T11 | 6 × 5 | Drone Dock med basic mining-drone; flere droner og salvage mangler | P1 |
| Warp Chamber | R59 / T23 | 5 × 5 | Warp-/langreiseutstyr ikke funnet som spillbar funksjon | P3 |
| Greenhouse | R59 / T01 | 5 × 5 | Grønnsaker og kultivator finnes i Galley; eget rom mangler | P1 |
| Family Lounge | R16 / T01 | 6 × 5 | Deler av innholdet finnes i Cabin; byggbart rom mangler | P2 |
| Washroom | R59 / T01 | 5 × 5 | Eldre layout har bad; kompakt separat rom mangler | P2 |
| Museum | R59 / T01 | 5 × 5 | Digitalt arkiv; fysisk utstilling og unike item-instanser mangler | P2 |

### 3.3 Anbefalt komplett romkatalog etter starter-fasen

Følgende er en utvidet mål-katalog. Flere maskiner kan etter hvert ligge i samme rom. Rom er fysisk plass; maskinen er en egen enhet med eget nivå, oppskrift og status. Ikke bygg et eget rom for hver av de 79 oppskriftene. Alle nye navn og størrelser i denne tabellen er forslag, bortsett fra uttrykkelig nevnte eksisterende funksjoner.

| Kategori | Romtype | Formål / maskiner | Startstørrelse (forslag) | Fase |
| --- | --- | --- | --- | --- |
| Produksjon | Smelter Room | Flere ovner, iron/copper/glass; behold eksisterende ovn | 5 × 5 | P0 |
| Produksjon | Foundry | Furnace II/III, alloy, ceramic og varmebehandling | 7 × 7 | P1 |
| Produksjon | Workshop | Workbench, håndverktøy, enkel komponentproduksjon | 5 × 5 | P0 |
| Produksjon | Machine Shop | Sheet press, rod machine, dreiebenk, mekaniske deler og drive units | 7 × 5 | P0 |
| Produksjon | Advanced Fabrication | Fabricator, presisjonsdeler, Heat Sink, Flux Coil | 7 × 5 | P1 |
| Produksjon | Electronics Lab | Circuit, solar cell, sensors og optikk | 5 × 5 | P1 |
| Produksjon | Salvage & Recycling | Recycler, sortering, demontering av funn og gamle maskiner | 6 × 5 | P0 |
| Produksjon | Refinery | Gass, is, coolant, drive fuel, fusion fuel | 7 × 5 | P1 |
| Produksjon | Precision Optics | Prism Glass, Phase Lens, optisk kalibrering | 5 × 5 | P3 |
| Logistikk | Cargo Hold | Buffer, vanlige kasser og tilgang til den unike kisten | 5 × 5 | P0 |
| Logistikk | Collection Room | Magnet, inntak og fysisk lossing | 5 × 5 | P0 |
| Logistikk | Fluid Storage | Modulære tanker med navngitt stoff, porter og rør | 5 × 5 | P1 |
| Logistikk | Dispatch Hub | Ruting, målbeholdning, leveringsprioritet og korte gangveier | 5 × 5 | P2 |
| Energi | Power Room | Battery Bank, power bus, sikringer og effektprioritet | 5 × 5 | P0 |
| Energi | Generator Room | Tidlig generator og senere fission-kjerne | 7 × 7 | P2 |
| Energi | Cooling Room | Pumper, coolant, radiatorer, varmevekslere | 5 × 5 | P2 |
| Energi | Fusion Chamber | Fusion Plant og drivstofftilførsel | 9 × 7 | P3 |
| Fremdrift | Engine Service Bay | Vedlikehold, ekstra motorer, boost og rørporter | 5 × 5 | P1 |
| Fremdrift | Warp Chamber | Warp Drive, eget energilager, kjøling, kalibrering | 7 × 7 | P3 |
| Utvinning | Mining Control | Kanon-/lasergrupper, målprioritet og effektfordeling | 5 × 5 | P1 |
| Utvinning | Mining Rig Bay | Kontaktbor, deep rig, prøvemottak og service | 7 × 5 | P1 |
| Utvinning | Probe Bay | Egen gulvluke, fysisk sonde og lossing | 5 × 5 | P1 |
| Utvinning | Drone Hangar | Mining-, survey- og salvage-dokk; fri yttervegg | 7 × 5 | P1 |
| Roboter | Robotics Workshop | Bygge og reparere robotrammer og moduler | 6 × 5 | P1 |
| Roboter | Charging Room | Flere ladere, fysisk tilgang og kø | 5 × 5 | P1 |
| Roboter | Processor Room | CPU-kapasitet, styring og oppgraderbare prosessorer | 5 × 5 | P2 |
| Roboter | Maintenance Workshop | Service Kit, robotverktøy, utskiftbare enheter | 5 × 5 | P1 |
| Forskning | Research Lab | Forskningsordre, prøveanalyse og teknologi | 5 × 5 | P0 |
| Forskning | Signal & Survey Room | Dekoding, radarsveip, koordinater og sjeldne spor | 5 × 5 | P1 |
| Forskning | Xenobiology Lab | Faunaprøver, planetøkologi og organisk materiale | 6 × 5 | P2 |
| Forskning | Relic Lab | Analyser og identifiser sjeldne teknologier | 5 × 5 | P2 |
| Forskning | Archive & Museum | Historikk, fysiske utstillingsgjenstander og logger | 6 × 5 | P2 |
| Forskning | Echo Chamber | Sen, reversibel overføring av en unik effekt | 5 × 5 | P3 |
| EVA | Airlock | Trykksekvens, drakt, tether, retur og manuell nødåpning | 5 × 5 | P0 |
| EVA | Suit & Tool Room | Drakter, verktøy, kit og lastesele | 5 × 5 | P1 |
| Hjem | Greenhouse | Planter, vekstbed, frø, vann og høsting | 5 × 5 | P1 |
| Hjem | Galley | Kjøleskap, matproduksjon, kjøkken og måltider | 5 × 5 | P1 |
| Hjem | Cabin | Seng, Ellies køye, bøker og personlige ting | 5 × 5 | P1 |
| Hjem | Family Lounge | Sofa, TV, lek og felles aktiviteter | 6 × 5 | P2 |
| Hjem | Washroom | Dusj og hverdagsaktivitet; ingen ny straffemåler nødvendig | 5 × 5 | P2 |
| Hjem | Observation Room | Panoramavindu, teleskop og observasjon av fauna | 5 × 5 | P2 |
| Hjem | Infirmary / quiet room | Restitusjon og ro; avansert helsesystem er valgfritt | 5 × 5 | P3 |

**Prinsipp:** Korridorer (straight, corner, tee, cross), hatches, junctions, hardpoints, truss og blanke romskall er byggedeler, ikke selvstendige produksjonsrom. Ikke alle romtyper skal være obligatoriske. Spilleren velger hvilke som trengs. Et skip kan ha flere smeltere, drivstofftanker og robothangarer, men fortsatt bare én original Svale-kiste, én fast cockpit og én Callum.

## 4. Materialaudit — hele originalkatalogen I01–I30

Status **F** = tilsvarende vare finnes i spillbar økonomi; **P** = forenklet/delvis motpart, ikke samme oppskrift eller materialkjede; **M** = katalogført, men ingen tilsvarende material-ID eller komplett kjede funnet i nåværende kode. Originale kilder og bruksområder er design, ikke nye krav som er implementert.

| ID | Trinn | Materiale | Opprinnelig kilde | Lager | Status | Runtime-gap |
| --- | --- | --- | --- | --- | --- | --- |
| I01 | 0 | Iron Ore | Vanlige asteroider | Coffin | F | ironOre, fysisk mining og salvage |
| I02 | 0 | Copper Ore | Blandede/mineral-asteroider | Coffin | F | copperOre, smelter L10 for raffinering |
| I03 | 0 | Silicates | Lyse steinlag/månebelte | Coffin | M | Mangler råstoff, utvinning og glassproduksjon |
| I04 | 0 | Wreck Scrap | Vrak, berging | Coffin | F | scrap; også drifting/orbital debris |
| I05 | 0 | Broken Board | Defekte vrakpaneler | Coffin | M | Elektronikk-berging mangler |
| I06 | 1 | Water Ice | Isfelt ved måner | Coffin | M | Kometsystem finnes; fast is som råstoff mangler |
| I07 | 1 | Robot Parts | Verkstedvrak | Coffin | M | Generisk robotdel og funnet kropp må skilles |
| I08 | 2 | Titanium Ore | Dypere lag | Coffin | F | titaniumOre; tilgjengelig mineralasteroide, ikke original deep-rig-gate |
| I09 | 2 | Cloud Gas | Øvre lag i gasskjemper | Tank | M | Gas Scoop og stoffspesifikk tank mangler |
| I10 | 3 | Core Mineral | Dype skannede mineraler | Coffin | M | Deep Rig / Deep Radar-kjede mangler |
| I11 | 3 | Stellar Plasma | Stjernekorona | Tank | M | Star Collector og plasmabeholder mangler |
| I12 | 4 | Prism Dust | Pulsarer og gamle samlere | Coffin | M | Sjeldent pulsfelt og utvinning mangler |
| I13 | 0 | Iron Ingot | Furnace / Recycler | Coffin | F | ironBar |
| I14 | 0 | Copper Ingot | Furnace | Coffin | F | copperBar, få bruksområder utover oppgradering |
| I15 | 0 | Glass | Silicates i Furnace | Coffin | M | Mangler, blokkerer mange opprinnelige recipes |
| I16 | 1 | Frame | Workbench / Fabricator | Coffin | M | metalPlate/metalRod er prototypedeler, ikke Frame |
| I17 | 1 | Circuit | Workbench / Fabricator / Recycler | Coffin | M | mechanicalPart er ikke elektronikk |
| I18 | 1 | Service Kit | Workbench / Fabricator / Recycler | Coffin | M | Reparasjon finnes, kitøkonomien mangler |
| I19 | 1 | Drive Unit | Workbench / Fabricator / Recycler | Coffin | M | Enkel installasjon bruker mechanicalPart; egen Drive Unit mangler |
| I20 | 1 | Solar Cell | Crafting / gamle solfelt | Coffin | M | Solpanel finnes, ingen Solar Cell-vare |
| I21 | 2 | Titanium Alloy | Furnace II / gamle måleanlegg | Coffin | M | titaniumBar finnes, men legering av titanmalm + jernmalm mangler |
| I22 | 2 | Heat Ceramic | Furnace II / varmeverksteder | Coffin | M | Varmebestandig materialkjede mangler |
| I23 | 2 | Coolant | Refinery | Tank | M | Mangler væskeproduksjon og distribusjon |
| I24 | 2 | Drive Fuel | Refinery | Tank | P | Basic fuel fra ironOre i eksisterende tank. Original gass + is mangler. |
| I25 | 2 | Heat Sink | Fabricator / varmeverksted | Coffin | M | Mangler varme- og industrikjede |
| I26 | 3 | Reactor Cell | Fabricator | Coffin | M | Kjernebrensel og fission mangler |
| I27 | 3 | Fusion Fuel | Refinery | Tank | M | Plasma/gass-kjede og fusjon mangler |
| I28 | 3 | Flux Coil | Fabricator | Coffin | M | Flerressurs-/fluidkomponent mangler |
| I29 | 4 | Prism Glass | Furnace III | Coffin | M | Mangler Prism Dust og Furnace III-recipe |
| I30 | 4 | Phase Lens | Fabricator | Coffin | M | Avansert optikk mangler |

### 4.1 Nye prototypevarer som må beholdes

| Runtime-ID | Bruk |
| --- | --- |
| `metalPlate` | Byggeskall, crafting, enkelte oppgraderinger. |
| `metalRod` | Maskinering, modulbygging, robotverktøy. |
| `mechanicalPart` | Enkle installasjoner og drone/processor. |
| `titaniumBar` | Metall som smeltes direkte fra titaniumOre; skill fra Titanium Alloy. |
| `frozenSeeds` | Særegent kometfunn, ikke vanlig Water Ice. |

Disse fem kommer i tillegg til de seks direkte motpartene. Hvis originalens 30 typer innføres uten å fjerne disse fem, vil katalogen ha 35 vare-/stofftyper (30 faste/tankstoffer fra originalen, fem nåværende tilleggsvarer). Mat og unike ikke-stablebare gjenstander kommer utenom. Unngå å fjerne prototypens gamle ID-er; alias for navn og migrering av oppskrifter er bedre enn save wipe.

### 4.2 Ressurskilder og sjeldne materialer

| Kilde | Faktisk nå | Anbefalt utbytte etter opplåsing |
| --- | --- | --- |
| Fritt rom / orbit | Scrap og ironOre; planetringer med scrap | Fortsatt vanlige lavverdifragmenter; sjeldne funn må komme fra egne definerte kilder. |
| Vanlig asteroide | Jern, kobber og titan via eksisterende mineraler | Silicates og blandet malm; variert materialprofil. |
| Isfelt / komet | Frozen seeds i enkelte kometer | Water Ice som vanlig stoff; frø som separat funn. |
| Wreck / Silent Fleet | Svale og berging/arkivbevis | Broken Board, Robot Parts, skrap, intakte komponenter og unike objekter. |
| Planet / probe | Mining og økologiske prøver | Overflateis, silikater og mineraler; dype lag krever rigg. |
| Gas giant / nebula | Miljø og signaler; ingen komplett gasøkonomi | Cloud Gas med Gas Scoop og riktig tank. |
| Dype mineralfelt | Ingen egen Core Mineral-kjede | Core Mineral, sjeldnere titan- og legeringsråstoff. |
| Stjerne | Stellar objects og biomer | Stellar Plasma med Star Collector og varmevern. |
| Pulsar / krystallfelt | Optiske og fremmede miljøer | Prism Dust med Deep Radar, Deep Rig og presisjonsutstyr. |
| Megastruktur / fauna | EVA/probe, dokking, prøver og archive | Unike blueprint-fragmenter, optiske deler og forskningsprøver. Ikke alle funn skal være crafting-stoff. |

**Forslag etter at originalkatalogen er innført:** Carbons, Nickel, Cobalt, Tungsten, Lithium, Rare Earth Minerals, Exotic Isotope og Alien Composite kan utvide økonomien hvis hver har en konkret ny bruk og kilde. Ikke introduser dem som samtidige blokkeringer i starter-oppskriftene. Biomenes ressurser må hentes fra faktiske deterministiske forekomster, ikke bare pynt i UI.

### 4.3 Sjeldenhet og kvalitet — behold den opprinnelige planen

Arbeidsplanen og robotkatalogen angir Common–Cosmic, med individuelle egenskaper, opphav, alder og museum. Selve mellomnivåene og sannsynlighetene er ikke fastlagt i auditen. Forslag til tydelig skala:

| Rarity | Forslag til bruk |
| --- | --- |
| Common | Jern, scrap, standarddeler og ordinært utstyr. |
| Uncommon | Intakte deler, kobberfelt, bedre fabrikkdeler. |
| Rare | Spesialiserte robotmoduler, sjeldne prøver og forbedrede instrumenter. |
| Epic | Avansert industriutstyr og prototyper fra krevende ruiner. |
| Legendary | Navngitte gjenstander med unik effekt, historie og tradeoff. |
| Mythic | Ekstremt sjeldne fremmede prototyper; valgfri progresjon. |
| Cosmic | Helt særegne sent-spill-funn med visuelt preg og permanent identitet. |

Råstoffets forekomst, en del sin kvalitet og en unik gjenstands rarity er tre separate dimensjoner. Jernmalm trenger ikke individuelle tilfeldig rullede stats. Et funnet robotindivid eller artefakt trenger det. Et unikt item bør ha `instanceId`, `definitionId`, `sourceId`, opprinnelse, alder, rarity, kvalitet, egenskaper, ulemper, grafikkvariant, generatorversjon og plassering/custody. Trekk egenskapene én gang per kilde; reload, rescanning og gjentatt inspeksjon må ikke gi ny trekning. Museet viser originalen og beskytter den mot ufrivillig konsum. Den unike Svale-kisten skal fortsatt ikke kunne masseproduseres. Echo Cradle er sen, valgfri og må unngå duplisering av effekter.

## 5. Crafting — gjeninnfør originalens produksjon på riktig grunnlag

### 5.1 Dagens oppskriftssamling

| Kategori | Oppskrifter | Gap |
| --- | --- | --- |
| Smelting / reclamation | Iron Ore → Iron Bar; 2 Scrap → Iron Bar; Copper Ore → Copper Bar (L10); Titanium Ore → Titanium Bar (L20) | Glass, alloy, ceramic, prismglass og flere kilder mangler. |
| Basic crafting | Iron Bar → Metal Plate; Iron Bar → Mechanical Part | Ingen sammensatte komponenter, flere råstoffvalg eller kvalitet. |
| Maskinering | Iron Bar → Metal Plate (press); Iron Bar → Metal Rod; Metal Rod → Mechanical Part (advanced bench) | Egen maskinering fungerer, men lite forskjell i produktfamilier. |
| Installasjon | Work PC, radar, basic processor, Pip builder tool, prototype collector, auxiliary electric/boost drive, tank, pipe og basic fuel | Forenklede éningrediensoppskrifter; collector-funksjon er utstyrs-/edition-avhengig. |
| Utstyrsoppgraderinger | Smelter, greenhouse, workshop, probe; cannon/collector egne systemer | L1–L100 er nivåkurve, ikke en komplett teknologikjede. |

### 5.2 Originalens fem teknologitrinn

| Trinn | Opprinnelige materialer | R-oppskrifter | M-oppføringer | T-noder | Spillbar betydning når innført |
| --- | ---: | ---: | ---: | ---: | --- |
| 0 · Grunnskip | 8 | 10 | 15 | 1 | Jern/kobber/silikater, glass, grunnmaskiner og første rom. |
| 1 · Workshop | 7 | 32 | 18 | 6 | Rammer, kretser, servicekit, motorenheter, robotbygging og kraft. |
| 2 · Industri | 7 | 19 | 14 | 9 | Titanlegering, keramikk, gass, kjøling, drivstoff, automatisering og droner. |
| 3 · Avansert industri | 5 | 12 | 8 | 8 | Core Mineral, plasma, kjerne-/fusjonskraft, dype utvinningslag, flux coil. |
| 4 · Deep Space | 3 | 6 | 4 | 5 | Prism Dust, prismglass, phase lens, warp, Echo Cradle og avansert solkraft. |
| Totalt | 30 | 79 | 59 | 29 | 19 U-oppgraderinger i tillegg. |

Følgende produksjonskjeder er særlig viktige å få tilbake. Mengdene er hentet fra den gamle katalogen; de er utgangspunkt for balansering, ikke ordre om å overskrive dagens fungerende kostnader.

| Kjede | Original recipe | Hva den åpner |
| --- | --- | --- |
| Silicates → Glass | R08: 1 → 1 | Optikk, solar, circuit, lab og tanker. |
| Iron + Copper → Frame | R09/R60: 2 iron + 1 copper → 1 frame | Rom og industrimaskiner. |
| Copper + Glass → Circuit | R10/R61: 1 + 1 → 2 circuit | Radar, roboter, prosessor og styring. |
| Iron + Copper → Drive Unit | R11/R62: 1 iron + 2 copper → 1 | Motorer, roboter, mining rig og droner. |
| Iron + Copper → Service Kit | R12/R63: 1 + 1 → 2 | Vedlikehold og reparasjon. |
| Glass + Copper → Solar Cell | R13/R64: 1 + 1 → 1 | Flere solpaneler og avansert kraft. |
| Titanium Ore + Iron Ore → Titanium Alloy | R65: 2 + 1 → 1 | Varmebestandige og avanserte maskiner. |
| Silicates + Titanium Ore → Heat Ceramic | R66: 2 + 1 → 1 | Varmevern, Heat Sink og reaktorbrensel. |
| Heat Ceramic + Copper → Heat Sink | R67: 1 + 1 → 1 | Kjøling, deep radar, kraft og warp. |
| Water Ice + Silicates → Coolant | R68: 2 + 1 → 2 | Kjøling og avansert utstyr. |
| Cloud Gas + Water Ice → Drive Fuel | R69: 2 + 1 → 2 | Reell boost-fuel-kjede. |
| Core Mineral + Heat Ceramic → Reactor Cell | R70: 1 + 1 → 1 | Fission-kraft. |
| Copper + Titanium Alloy + Stellar Plasma + Coolant → Flux Coil | R71: 2 + 1 + 1 + 1 → 1 | Fusjon og warp. Krever både faststoff og fluid-port. |
| Stellar Plasma + Cloud Gas → Fusion Fuel | R72: 2 + 1 → 2 | Fusjonskraft. |
| Prism Dust + Silicates → Prism Glass | R73: 1 + 2 → 1 | Presisjonsoptikk. |
| Prism Glass + Copper + Glass → Phase Lens | R74: 1 + 1 + 1 → 1 | Warp, prism-array og Echo Cradle. |

### 5.3 Hvorfor produksjonen må refaktoreres først

- `Recipe.input` i `src/content/recipes.ts` er ett `{ material, quantity }`-objekt. `BuildQueue` har én `buildMaterial` og `buildQuantity`; inventarreservasjonen er også én materialtype per reservasjons-ID. Det er ikke nok å endre UI til en liste.
- Generaliser samme lagerledger til atomisk reservasjon av en materialliste. Hvis én ingrediens mangler, skal jobben ikke konsumere eller reservere en ufullstendig pakke permanent. Unngå dobbeltforbruk mellom to ordre. Avbestilling før henting frigir hele pakken.
- Flere fysiske leveranser kan fullføre samme recipe. Lagre hvilken ingrediens som er reservert, plukket, levert, prosessert og ferdig; behold custody ved pause, avbrudd, aktørbytte og reload. Fysisk transport beholdes.
- `ProductionOrders.inFlight` er nå én global aktiv produksjonskjede. Flytt begrensningen til hver maskininstans og skill maskinarbeid fra transportoppdrag. Ett menneske kan ikke være flere steder samtidig; flere maskiner kan prosessere samtidig når materiale og kraft er tilført.
- Gi maskiner stabil `instanceId`, `definitionId`, `roomId`, orientering, egen level/tech, inputbuffer, outputbuffer, effektkrav og servicepunkt. Dagens `Fixture.id` brukes som type/identitet; duplikater må ikke gjøre `stationFor` tvetydig.
- Bruk eksisterende ressursikonkomponenter og vis *alle* inngangene på knappen. Vis nødvendig antall, mangel som rød tilgjengelig/nødvendig, og sikret som grønn/hake. Bruk navn i tooltip og tilgjengelighetsbeskrivelse, ikke som visuell ingrediensliste. Behold gratismerking og køadferd.
- Væske/gass/plasma skal reserveres i riktig tank og føres via fungerende rør/porter, ikke teleporter inn i Coffin. Hold enhetssystemet konsekvent med faktiske W og energilager; den gamle katalogen bruker P/E.
- Oppgraderinger lagrer oppskrift, target instance og avtalt input. En ny tech skal ikke omskrive en påbegynt bestilling. Gamle single-input-ordre migreres til én linje i ny materialliste. Behold tidligere produksjon og materialer.

### 5.4 Fem teknologifamilier, ikke bare mer av samme maskin

Behold dagens L1–100 der det fungerer. Legg teknologisk evolusjon over eksisterende tallnivå: skrap → verksted → industri → presisjon → spissteknologi. En ny maskinfamilie skal ha en *annen* evne eller begrensning (nye råstoff, ny tilførsel, bedre kvalitet, lavere forbruk, større parallellitet), ikke bare +1 hastighet. Den gamle femtrinns grafikkplanen og dagens visuelle milepæler hver 10. level kan samordnes, men eksakt nivåmapping er åpent. Ikke gjør allerede opptjent level ugyldig.

## 6. Kanoner, mining-utstyr og utvendig konstruksjon

Dagens kode har to reparerbare bow-mounts, men én `MiningCannon`-modell i `PhysicalMining`. De deler level, cooldown, automatikk og hovedoppgradering; fysiske kanoner kan flyttes i eksisterende festevalg, ikke bygges som separate maskiner fra fri katalog. I kompakt L1 er grunnrekkevidde 250 px, cooldown 3 s, spredning 16 grader og damage 1; de historiske standardverdiene er andre. Ikke endre dem som del av denne auditen.

### 6.1 Foreslått utvinnings- og kanonkatalog

Disse familiene er forslag til nytt spillinnhold. Originalen inneholder Mining Laser, Mining Rig, Deep Rig, Gas Scoop, Star Collector og Salvage Arm; det nyere starterdesignet har fysisk Mining Cannon og magnet. De må kombineres i ett utstyrsregister, ikke konkurrerende systemer. Prioriter industriell bruk. Et militært kampsystem er ikke en del av eksisterende kjerneplan og bør ikke være en forutsetning for mining.

| Familie | Funksjon / særpreg | Begrensning / kostnadstype | Opplåsing (forslag) |
| --- | --- | --- | --- |
| Scrap Mining Cannon | Eksisterende grunnkanon; skyter på vanlige asteroider/kometer | Kort rekkevidde, upresis, lavt ressurskrav | Starter |
| Light Mining Turret | Raskere skudd mot små fragmentkilder | Lav skade per skudd, relativt lav kraft | Workshop |
| Heavy Mining Cannon | Tyngre stein brytes raskere | Mer masse, lengre cooldown, høyere energibehov | Industrimaskinering |
| Precision Mining Laser | Kontrollert fokusert uttak fra materiallag | Kontinuerlig effekt, begrenset mineraltype/varme | Spectral Survey |
| Pulse Mining Laser | Korte energipulser; selektivt arbeid i hardere stein | Kjøling og energilager | High Heat |
| Mining Rig | Kontaktbor for planet/asteroidelag | Krever bane eller trygg stasjonering og fri utvendig plass | Orbital Mining |
| Deep Rig | Åpner Core Mineral og Prism Dust-kilder | Deep Radar, legeringer og varmevern | Deep Survey |
| Salvage Cutter / Arm | Henter intakte vrakdeler uten å ødelegge unike funn | Presis posisjonering og lengre arbeid | Field Service |
| Gas Scoop | Fanger Cloud Gas i bane | Tank, rør og kapasitet | Fluid Systems |
| Star Collector | Samler Stellar Plasma | Kraftig varmevern og tank | Stellar Harvest |
| Magnetic Collector | Eksisterende fragmentfangst, nye inntak | Tilførsel, lossing, kapasitet og kraft | Starter / Workshop |
| Tractor / Precision Collector | Målrettet innsamling av valgt fragment eller last | Kraft og spesialoptikk; ikke automatisk sjeldenhetsduplisering | Prism Optics |
| Survey / Mining Probe | Fysisk sondering av planet og prøver | Hangar, bane, retur og kapasitetsgrense | Eksisterende, senere tech |
| Salvage / Mining Drone | Mobil uttak/berging med retur til egen dokk | Processor, lading, dronens egen kapasitet | Remote Operations |

### 6.2 Byggbare hardpoints

- Construction PC viser grupper: Hull, Industry, Power, Propulsion, Extraction, Exterior, Robotics, Science, Home. Utvendige enheter plasseres på en gyldig skrogkant med reelt areal, kollisjon og fri servicevei.
- Én mount-instance per enhet, med unik ID, familie, retning, posisjon, level, strømforbruk, cooldown/arbeidsprosess, condition, automatikk, målprofil og oppgradering. Eksisterende port/starboard-ID-er migreres til de første to mount-instanser.
- Størrelsesklasser, effekt, vekt og tilgjengelig plass gir reelle valg. Ikke legg inn fri ubegrenset kanonspam. Start med et par installasjonsplasser, utvid skrog og servicekapasitet etter hvert.
- Mount-posisjon og oppgraderinger skal påvirke faktiske skudd, hindringer, range-visning og grafikk. Sett prioritet til f.eks. Iron, Copper, Ice, Salvage, sjeldne lag eller nærmeste gyldige mål.
- Bruk dagens EVA-arbeidsmodell til utvendig bygging/reparasjon når det er relevant. Startskipets allerede monterte skadde kanoner må fortsatt kunne repareres før de brukes til å skaffe de første jernbarrene.
- Delte mål og mining stock må reserveres trygt mellom kanon, laser, rigg, probe og drone. Ingen dobbeltuttak. Materialfragmentene skal fortsatt gå via mottak og lager, ikke direkte teleportering.

### 6.3 Kraft, drivstoff og utstyrsvalg

| Serie | Opprinnelige 5 nivåer | Status nå |
| --- | --- | --- |
| Solar | Solar Panel, Twin Panel, Solar Array, Folding Array, Prism Array | Ett grunnpanel med fast effekt; full modulserie mangler. |
| Battery | Battery Bank, Cell Rack, Grid Bank, Thermal Bank, Crystal Bank | Ett grunnbatteri; ikke flere uavhengige banker. |
| Main Engine | Electric, Tuned, Boost, Vector, Ion Ring | Electric + grunn auxiliary/boost; flere motorfamilier og full refit mangler. |
| Drive Reactor | Drive Reactor, Copper Coil, Ring Reactor, Field Reactor, Suspended Core | Grunnfunksjon; modulær utvikling mangler. |
| Radar | Ship Scanner, Survey, Tracking, Deep, Prism Radar | L1–3 radar og separat discovery-rank; opprinnelige teknologier mangler. |
| Ship Computer | Ship, Workshop, Routing, Survey, Expedition PC | Work/Build PC og kø; full variantserie/teknologigates mangler. |

De 19 U-oppgraderingene i originalen knytter seg til disse seks sporene. Nye R-produkter kan bygges på nytt feste eller erstatte en enhet; U er ombygging på eksisterende enhet. Skill dette fra dagens globale level-kjøp. Strøm prioriteres etter faktisk forbruk og tilgjengelig produksjon. Ved mangel må jobben vente, ikke miste delene. Fission og fusion må få egne brensels- og kjølekjeder; først deretter warp.

## 7. Forskning, XP, roboter og langsiktig progresjon

### 7.1 Forskning

Discovery Archive er en reell og nyttig base for bevis, skanninger og funn, men det gir ikke automatisk hele opprinnelige T-treet. Bruk discoveries som hendelsesforutsetninger. Innfør et fysisk laboratorium der Callum eller en kvalifisert forskningsrobot leverer materialer og arbeider. Felles forutsetninger for flere teknologier skal bare fullføres én gang. Skjulte grener blir synlige når et virkelig funn er registrert.

Eksempel på original avhengighetskjede:

Ship Basics → Workshop Methods → Spectral Survey → Orbital Mining → High Heat → Deep Survey → Stellar Harvest → Fusion Power. Prism Optics åpner sen optikk; Warp Navigation krever både Prism Optics og Stellar Harvest. Feltservice, solar og robotgrenene ligger parallelt. Se komplett T00–T28 i vedlegg C.

### 7.2 De ni planlagte fagene

| Fag | Forventet reell XP-kilde / effekt |
| --- | --- |
| Engineering | Fullført konstruksjon; byggetid og effektive installasjoner. |
| Mechanics | Reparasjon og vedlikehold; service og pålitelighet. |
| Crafting | Ferdig produksjon; kvalitet/presisjonsdel og automatisering. |
| Piloting | Utført navigasjon; svingfart, energieffektivitet og tryggere kursvalg. |
| Mining | Faktisk utvunnet materiale; bedre utbytte og prospektering. |
| Exploration | Verifisert funn; bedre søk/observasjon. |
| Robotics | Utført robotarbeid og kalibrering; effektivitet. |
| Logistics | Levert last; bæreevne, ruting og samlast. |
| Research | Fullført eksperiment; forskningsfart og nye valg. |

XP skal gis én gang per fullført relevant handling, ikke ved klikk, kansellering, lastegjentakelse eller uendelig gratis orders. Original skill-guide og audit skal brukes til kalibrering. Dagens utstyrsnivå er ikke et ferdig ferdighetstre.

### 7.3 Roboter og droner

Den opprinnelige robotkatalogen har 7 rollefamilier, 14 opphav, 42 navngitte individer. Roller og navn er ikke bevis på ferdig runtime. Bygg videre på Pip, transport, lading, Processor og den eksisterende mining-dronen. Foreslått rekkefølge: selvstendige transportroboter → builder → repair → research → utility/universal → salvage/survey-droner og bevarte sjeldne robotindivider. Én processor-slot eller faktisk definert slotkostnad per aktiv enhet. Fysisk rute, ladeplass, verksted og custody er samme modell som allerede fungerer. Hver drone må ha egen ID, last, oppdrag, strøm og hjemmedokk. Et funnet individ kan ikke resirkuleres og restaureres samtidig.

### 7.4 Verdensinnhold må skape nye mål

De nye biomene, romdyrene og megastrukturene er et godt grunnlag. De bør gi konkrete årsaker til å reise: nye råstoff → ny maskin → ny kilde → nytt forskningsmål → bedre reise. Bruk miljøbasert ressursdistribusjon, ikke bare mer av samme jern. Ruiner kan gi alternative blueprint-fragmenter og intakte deler, men kritiske teknologier må ha en forutsigbar vei. Spilleren skal ikke måtte finne én ekstremt sjelden Cosmic-gjenstand for å få en fungerende motor, sluse eller grunnleggende mat.

## 8. Kritiske systemgap og foreslått implementeringsrekkefølge

Denne prioriteringen er et auditforslag som plan-chatten må overføre til `Arbeidsplan.md`. Ikke en ny vedtatt roadmap.

| ID | Prioritet | Leveranse | Akseptanse |
| --- | --- | --- | --- |
| A01 | P0 | Felles flerressurs-recipe- og kostmodell | To forskjellige materialer reserveres atomisk, fysisk leveranse, korrekt ikon per material, ingen dobbeltforbruk, gammelt save lastes. |
| A02 | P0 | Maskin- og rominstanser | To smeltere kan bygges, ha forskjellige recipes og arbeide samtidig; hver har eget klikkfelt, nivå og save-state. |
| A03 | P0 | Utvidbar byggekatalog og romplass | Valider tilkobling, rotasjon, fixture-tilgang og kollisjon; flere av samme rom; trinnvis kapasitet i stedet for permanent 12-romsgrense. |
| A04 | P0 | Grunnressursene I03/I05 + Glass, Frame, Circuit, Drive Unit | Spillbar kjede fra jern/kobber/silikater/vrak til faktisk komponent. Behold dagens plate/rod/part. |
| A05 | P0 | Research Lab og tidlig T00–T06 | Arbeid utføres ved lab; reelle materialer og krav; låser korrekt opp; save/load midt i forskning. |
| A06 | P0 | Byggbar kraft / batteri / ekstra motor og mounts | Installer én ny faktisk enhet med reelt effektbidrag. Isolert skade, fysisk plass og kjøle-/strømreserve. |
| A07 | P1 | Mining Cannon, Light/Heavy, Mining Laser, Salvage Arm | Uavhengig per mount; egne mål, range og kostnader; magnet og custody gjenbrukes. |
| A08 | P1 | Recycler og avansert crafting | Skrap, Broken Board, Robot Parts → faktiske nye komponenter; behold unike funn. |
| A09 | P1 | Mining Rig, Furnace II, Heat Ceramic og Titanium Alloy | Åpne nye planet-/asteroidelag; original materialoppskrift, egen stasjon og strøm. |
| A10 | P1 | Fluid Systems, gas, water ice, coolant og refinery | To tanks, riktige fluid-porttyper, stopp ved frakoblet rør, ingen vareduplisering. |
| A11 | P1 | Robotics Workshop og flere roboter/droner | Bygg, tildel, lad og lagre minst to selvstendige roboter, test samtidig levering. |
| A12 | P2 | Deep Survey, Core Mineral, stellar plasma og kraft | Nye kilder i faktisk univers, power room og brensel; gamle systemer fungerer ved tom tank. |
| A13 | P2 | XP og unike item-instanser, museum | Én XP-belønning og ett loot-roll per kilde; opphav og egenskaper overlever flytting og reload. |
| A14 | P3 | Prism Optics, Furnace III, Phase Lens, warp og Echo | Flernivåkjede og sen reise; reversibel, unik effekt uten duplisering. |
| A15 | P2–P3 | Hjem, flere planter, rom og aktiviteter | Fysisk gangvei, tilpasset familiehverdagen; kun Callum/roboter gjør industriarbeid. |
| A16 | Løpende | Storskala QA, art, UI og økonomi | Start-til-slutt playtest, langtidsøkonomi, ytelse, touch, save-migrering, release-evidence. |

### 8.1 Byggesystemets nødvendige kontrakter

1. Skill `RoomDefinition` fra `RoomInstance`. Definisjonen sier mål, mulig innredning, porter og tech. Instansen har identitet, rotasjon, posisjon, tilstand og innhold.
2. En tom hullseksjon kan innredes med en validert maskin. Et ferdig rom-blueprint kan kombinere skall og førstegangsinnredning. Unngå at ett romtype-ID automatisk er global maskin-ID.
3. Utvid gradvis grensen for skipets areal/masse og romantall. Start med 12 som tidlig mål, deretter større kapasitet. Før 30+ rom må routing, kollisjon, portgraf, rendering og saves testes ved større skip. Antall og kostnader fastsettes ved playtest.
4. Bruk eksisterende corridor-system og fysisk gulvplass. Krev fri gangvei til hver maskins betjeningsside, sluser og soveplasser. Ikke la en utbygging sperre returruten fra EVA.
5. Bevar skipets art: original cockpit, mørk restaureringsstemning, pixelgrid, faktiske maskinbevegelser og selektivt lys. Skall, møbler og utstyr må få gjenbrukbare plasseringer, animasjonsstater og tydelige klikkfelt.

### 8.2 QA og balansering

| Testområde | Nødvendig kontroll |
| --- | --- |
| Fresh start | Restaurer cargo og smelter, reparer minst én kanon, hent kisten, få jern, workshop, Pip og første rom uten nye sirkulære materialkrav. |
| Flerressursøkonomi | Alle-eller-ingen reservasjon, flere leveranser, pause/avbestilling, reload, konkurrentordre, buffergrenser og korrekt batch. |
| Parallelle maskiner | To ulike enheter med ulike recipes/levels, separate power states; transport dispatcher leverer riktig til hver. |
| Utvendig bygging | Feste, kollisjon, EVA, strøm, salvage, skade, gjenplassering og range-UI bruker samme mount-instance. |
| Teknologigraf | Gyldige referanser, ingen sirkulære første-opplåsinger, hver påkrevd prøve kan oppnås før tech, alternative veier og skjulte grener. |
| Lange løp | Materialforbruk, drift, strøm, last og research over representative tidlige/mellom/sene sesjoner. Ingen evig fastlåst økt eller free-resource exploit. |
| Sjeldne funn | Deterministiske loot-rolls, source-ID, unik identitet, ikke ny roll på reload, museum sikrer original, ingen duplisert effekt. |
| Familie | Måltider, søvn, aktiviteter og Ellie sin sikkerhet fungerer mens skipet vokser. Ikke tving familie inn i industriell kø. |
| Store skip | Representative 12, 24 og 48 rom i testfixtures (forslag, ikke ferdige unlocks); CPU/render, oppdateringsfrekvens, pathfinding, save-størrelse og touch. |
| Release | Node 24 verify, separat relevant browser/playthrough, eksakt artifact og Pages. Ikke likestill grønn unit-test med ferdig design. |

### 8.3 Beslutninger som må godkjennes

- Skal nye rom ha preset med maskiner, fritt innredbart skall, eller begge? Anbefaling: begge på samme instansmodell.
- Eksisterende 12-romsgrense: endre til opplåsbar plass/massekapasitet, ikke fjerne alle sikkerhetsgrenser uten storskala QA.
- Original tech T01–T28 vs nye unlocks: behold ID-er og opprinnelige avhengigheter der de gir mening; dokumenter avvik fra kompakt starter.
- Oppskriftskostnader, nivåbånd, antall hardpoints, ressurs- og loot-sannsynligheter må balanseres i faktisk gameplay. Alle nye rom, kanonfamilier og mellomnivåer for rarity her er forslag.
- Ikke endre den fungerende introduksjonen, eksisterende material-ID-er, save namespace, karakterenes identitet eller Svale-funnet for å få old design parity.

---

## Vedlegg A — komplett audit av 79 originale R-oppskrifter

Originale kostnader, output, stasjon, tid og P-enhet er gjengitt fra `Idle_Space_Ship_Systems_v0.2.json`. Tallet angir opprinnelig design, ikke runtimebalanse. **G** = tilsvarende grunnfunksjon finnes; **P** = delvis/prototype; **M** = mangler som opprinnelig oppskrift/funksjon. Ingen rad merkes som eksakt fullimplementert oppskrift: originalens tech-gates, kostnader og enheter må sammenlignes separat. P betyr ikke at originalens vare-ID er implementert.

Crosswalk: 3 tilsvarende grunnfunksjoner, 30 delvise motparter og 46 manglende originale recipe-funksjoner etter denne klassifiseringen. Dette er auditvurdering, ikke en målt prosent ferdigstillelse.

| R-ID | Trinn | Output | Original input | Stasjon | Tech | s / P | Status | Gap |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R01 | 0 | Workbench ×1 | 2 Iron Ingot + 1 Copper Ingot | Build Site | Ship Basics | 30 / 0 | P | Startbenk finnes; separat byggbar benk mangler. |
| R02 | 0 | Furnace ×1 | 4 Iron Ingot + 2 Copper Ingot | Build Site | Ship Basics | 60 / 0 | P | Eksisterende ovn restaureres, ikke fritt byggbar ekstra ovn. |
| R03 | 0 | Solar Panel ×1 | 1 Iron Ingot + 1 Copper Ingot + 1 Glass | Build Site | Ship Basics | 45 / 0 | P | Startpanel; ekstra fysisk paneloppskrift mangler. |
| R04 | 0 | Electric Engine ×1 | 3 Iron Ingot + 2 Copper Ingot | Build Site | Ship Basics | 50 / 0 | P | Basic auxiliary drive finnes, kun tre ironBar. |
| R05 | 0 | Hull Section ×1 | 1 Iron Ingot | Build Site | Ship Basics | 60 / 0 | G | Hull room finnes; dagens 3 metalPlate / 180 s beholdes. |
| R06 | 0 | Iron Ingot ×1 | 1 Iron Ore | Furnace | Ship Basics | 10 / 4 | G | smeltIron, 12 s / 60 W i prototypen før skalering. |
| R07 | 0 | Copper Ingot ×1 | 1 Copper Ore | Furnace | Ship Basics | 10 / 4 | G | smeltCopper, L10 og 15 s før skalering. |
| R08 | 0 | Glass ×1 | 1 Silicates | Furnace | Ship Basics | 12 / 4 | M | Mangler begge material-ID-er. |
| R09 | 1 | Frame ×1 | 2 Iron Ingot + 1 Copper Ingot | Workbench | Workshop Methods | 15 / 1 | M | Frame er ikke Metal Plate. |
| R10 | 1 | Circuit ×2 | 1 Copper Ingot + 1 Glass | Workbench | Workshop Methods | 12 / 1 | M | Mangler Circuit og Glass. |
| R11 | 1 | Drive Unit ×1 | 1 Iron Ingot + 2 Copper Ingot | Workbench | Workshop Methods | 18 / 1 | M | Mangler Drive Unit. |
| R12 | 1 | Service Kit ×2 | 1 Iron Ingot + 1 Copper Ingot | Workbench | Field Service | 10 / 1 | M | Mangler Service Kit. |
| R13 | 1 | Solar Cell ×1 | 1 Glass + 1 Copper Ingot | Workbench | Solar Engineering | 15 / 1 | M | Mangler Solar Cell. |
| R14 | 1 | Fabricator ×1 | 2 Iron Ingot + 1 Copper Ingot + 1 Glass | Build Site | Workshop Methods | 45 / 0 | P | Crafting-maskin finnes i Workshop; fri installasjon mangler. |
| R15 | 1 | Research Lab ×1 | 2 Iron Ingot + 1 Copper Ingot + 1 Glass | Build Site | Workshop Methods | 45 / 0 | P | Restaurerbar lab-fixture; faktisk tech-forskning og ny installasjon mangler. |
| R16 | 1 | Workshop Bay ×1 | 2 Frame + 2 Iron Ingot | Build Site | Workshop Methods | 90 / 0 | P | Byggbare workshop-skall / Advanced Workshop, andre kostnader. |
| R17 | 1 | Museum Case ×1 | 1 Iron Ingot + 2 Glass | Build Site | Workshop Methods | 25 / 0 | M | Digitalt arkiv er ikke fysisk museum. |
| R18 | 1 | Recycler ×1 | 1 Frame + 1 Circuit + 2 Iron Ingot | Build Site | Field Service | 50 / 0 | M | Egen recycler mangler. |
| R19 | 1 | Tool Pack ×1 | 1 Iron Ingot + 1 Copper Ingot + 1 Service Kit | Workbench | Field Service | 20 / 1 | M | Byggbar/utskiftbar verktøypakke mangler. |
| R20 | 1 | Battery Bank ×1 | 2 Iron Ingot + 2 Copper Ingot + 1 Glass | Build Site | Solar Engineering | 40 / 0 | P | Grunnbatteri finnes; ekstra bank mangler. |
| R21 | 1 | Solar Array ×1 | 1 Frame + 2 Solar Cell + 1 Circuit | Build Site | Solar Engineering | 55 / 0 | M | Utvidbar solarray mangler. |
| R22 | 1 | Processor ×1 | 1 Iron Ingot + 2 Circuit | Build Site | Crew Automation | 25 / 0 | P | Basic processor via én mechanicalPart. |
| R23 | 1 | Charger ×1 | 1 Iron Ingot + 1 Copper Ingot + 1 Circuit | Build Site | Crew Automation | 25 / 0 | P | Lading finnes, ny selvstendig charger-instans mangler. |
| R24 | 1 | Robot Bay ×1 | 2 Frame + 1 Circuit + 1 Drive Unit | Build Site | Crew Automation | 60 / 0 | P | Robot Bay kan bygges med prototypedel; én spesialmodul. |
| R25 | 1 | Hauler Bot ×1 | 1 Frame + 1 Drive Unit + 2 Circuit | Robot Bay | Crew Automation | 30 / 4 | P | Pip repareres; frie nye transportroboter mangler. |
| R26 | 1 | Cargo Suit ×1 | 1 Frame + 1 Drive Unit + 1 Glass | Fabricator | Cargo Routing | 35 / 3 | M | EVA-drakt finnes; Cargo Suit crafting mangler. |
| R27 | 1 | Survey Radar ×1 | 2 Glass + 1 Circuit + 1 Copper Ingot | Build Site | Spectral Survey | 35 / 0 | P | Radaroppgradering bruker metalPlate, ikke tech/opprinnelig recipe. |
| R28 | 2 | Mining Rig ×1 | 2 Frame + 1 Drive Unit + 2 Circuit | Build Site | Orbital Mining | 75 / 0 | M | Sonde/kanon finnes; egen rigg og dype lag mangler. |
| R29 | 2 | Furnace II ×1 | 2 Titanium Ore + 2 Frame + 1 Circuit | Build Site | High Heat | 70 / 0 | P | Ovn level 10/20 åpner metall; ikke original alloy/ceramic tier. |
| R30 | 2 | Fluid Tank ×1 | 2 Iron Ingot + 1 Glass | Build Site | Fluid Systems | 30 / 0 | P | Basic drive tank; generell fluid-tank mangler. |
| R31 | 2 | Pipe ×1 | 1 Iron Ingot + 1 Copper Ingot | Build Site | Fluid Systems | 10 / 0 | P | Basic fuel pipe; generelle nettverk mangler. |
| R32 | 2 | Refinery ×1 | 2 Frame + 2 Glass + 1 Circuit | Build Site | Fluid Systems | 60 / 0 | M | Basic fuel er ikke egen refinery-maskin. |
| R33 | 2 | Gas Scoop ×1 | 1 Frame + 1 Glass + 1 Drive Unit | Build Site | Fluid Systems | 55 / 0 | M | Cloud Gas-kilde og maskin mangler. |
| R34 | 2 | Boost Engine ×1 | 2 Frame + 2 Drive Unit + 1 Circuit | Build Site | Boost Flight | 70 / 0 | P | Grunnrefit bruker 2 mechanicalPart. |
| R35 | 2 | Drone Dock ×1 | 1 Frame + 1 Drive Unit + 1 Circuit | Build Site | Remote Operations | 60 / 0 | P | Dock koster 2 mechanicalPart og gir første drone. |
| R36 | 2 | Mining Drone ×1 | 1 Frame + 1 Drive Unit + 2 Circuit | Robot Bay | Remote Operations | 40 / 4 | P | Fungerende første drone; individuell crafting mangler. |
| R37 | 2 | Salvage Drone ×1 | 1 Frame + 1 Glass + 2 Circuit | Robot Bay | Remote Operations | 40 / 4 | M | Robotrolle er ikke nok; live salvage-drone mangler. |
| R38 | 2 | Builder Bot ×1 | 2 Frame + 1 Drive Unit + 1 Circuit | Robot Bay | Shared Tools | 45 / 4 | P | Pip builder tool, ikke egen byggebot. |
| R39 | 2 | Repair Bot ×1 | 1 Frame + 2 Service Kit + 1 Circuit | Robot Bay | Shared Tools | 45 / 4 | M | Egen repair bot mangler. |
| R40 | 2 | Research Bot ×1 | 1 Frame + 1 Glass + 3 Circuit | Robot Bay | Lab Network | 45 / 4 | M | Egen research bot mangler. |
| R41 | 3 | Deep Radar ×1 | 2 Glass + 1 Heat Sink + 2 Circuit | Build Site | Deep Survey | 50 / 0 | P | Radar L3/discovery finnes; deep mineral/tech-gate mangler. |
| R42 | 3 | Deep Rig ×1 | 2 Titanium Alloy + 1 Heat Sink + 1 Drive Unit | Build Site | Deep Survey | 80 / 0 | M | Mangler maskin og mineraler. |
| R43 | 3 | Fission Plant ×1 | 3 Titanium Alloy + 2 Heat Sink + 2 Circuit | Build Site | Core Power | 100 / 0 | M | Mangler generator/brenselskjede. |
| R44 | 3 | Star Collector ×1 | 2 Titanium Alloy + 2 Heat Sink + 2 Solar Cell | Build Site | Stellar Harvest | 100 / 0 | M | Stjerner i universet, ikke plasmahøsting. |
| R45 | 3 | Fusion Plant ×1 | 3 Titanium Alloy + 2 Flux Coil + 2 Heat Sink + 2 Circuit | Build Site | Fusion Power | 150 / 0 | M | Mangler fusion. |
| R46 | 3 | Universal Bot ×1 | 2 Titanium Alloy + 1 Drive Unit + 2 Circuit + 1 Heat Sink | Robot Bay | Adaptive Tools | 75 / 4 | M | Pip kan bytte rolle, ikke original Universal Bot. |
| R47 | 3 | Restored Bot ×1 | 1 Robot Parts + 1 Service Kit + 1 Circuit | Robot Bay | Machine Memory | 50 / 4 | P | Pip repair finnes; generell unik robotrestaurering mangler. |
| R48 | 3 | Heat Plaque ×1 | 1 Heat Ceramic + 1 Copper Ingot | Workbench | Thermal Script | 20 / 1 | M | Skjult lore-recipe mangler. |
| R49 | 4 | Furnace III ×1 | 2 Titanium Alloy + 2 Heat Sink + 2 Circuit | Build Site | Prism Optics | 90 / 0 | M | Høyt numeric level er ikke prismovn. |
| R50 | 4 | Warp Drive ×1 | 2 Phase Lens + 2 Flux Coil + 3 Titanium Alloy + 2 Heat Sink | Build Site | Warp Navigation | 180 / 0 | M | Tanknavn er ikke fungerende warp. |
| R51 | 4 | Echo Cradle ×1 | 1 Phase Lens + 1 Flux Coil + 2 Circuit | Build Site | Echo Transfer | 110 / 0 | M | Unik effektkobling mangler. |
| R52 | 2 | Home Light ×1 | 1 Copper Ingot + 1 Glass | Workbench | Home Signal | 15 / 1 | P | Lysstyring finnes; original skjult tech/item mangler. |
| R53 | 4 | Prism Array ×1 | 2 Phase Lens + 3 Solar Cell + 2 Titanium Alloy | Build Site | Light Harvest | 150 / 0 | M | Avansert solkraft mangler. |
| R54 | 0 | Bunk ×1 | 1 Iron Ingot + 1 Glass | Build Site | Ship Basics | 20 / 0 | P | Ellies køye finnes; ny byggbar møbelinstans mangler. |
| R55 | 0 | Coffee Maker ×1 | 1 Copper Ingot + 1 Glass | Build Site | Ship Basics | 20 / 0 | P | Kaffe i eldre hjem/arbeidsfunksjoner; kompakt recipe mangler. |
| R56 | 1 | Speaker ×1 | 1 Copper Ingot + 1 Circuit | Workbench | Workshop Methods | 15 / 1 | P | Stereo/lyd finnes, crafting og plassering mangler. |
| R57 | 1 | Wall Screen ×1 | 1 Glass + 1 Circuit | Workbench | Workshop Methods | 18 / 1 | P | TV finnes; fri screen-crafting mangler. |
| R58 | 1 | Photo Display ×1 | 1 Iron Ingot + 1 Glass | Workbench | Workshop Methods | 12 / 1 | M | Fysisk flyttbar minnegjenstand mangler. |
| R59 | 1 | Utility Room ×1 | 2 Iron Ingot + 1 Copper Ingot | Build Site | Workshop Methods | 75 / 0 | P | Romskall finnes, fri innredning og original recipe mangler. |
| R60 | 1 | Frame ×1 | 2 Iron Ingot + 1 Copper Ingot | Fabricator | Workshop Methods | 8 / 3 | M | Frame mangler, skal være raskere alternativ til R09. |
| R61 | 1 | Circuit ×2 | 1 Copper Ingot + 1 Glass | Fabricator | Workshop Methods | 6 / 3 | M | Circuit mangler, raskere alternativ til R10. |
| R62 | 1 | Drive Unit ×1 | 1 Iron Ingot + 2 Copper Ingot | Fabricator | Workshop Methods | 9 / 3 | M | Drive Unit mangler, raskere alternativ til R11. |
| R63 | 1 | Service Kit ×2 | 1 Iron Ingot + 1 Copper Ingot | Fabricator | Field Service | 5 / 3 | M | Service Kit mangler, raskere alternativ til R12. |
| R64 | 1 | Solar Cell ×1 | 1 Glass + 1 Copper Ingot | Fabricator | Solar Engineering | 8 / 3 | M | Solar Cell mangler, raskere alternativ til R13. |
| R65 | 2 | Titanium Alloy ×1 | 2 Titanium Ore + 1 Iron Ore | Furnace II | High Heat | 20 / 6 | M | Titanium Bar er ikke denne legeringen. |
| R66 | 2 | Heat Ceramic ×1 | 2 Silicates + 1 Titanium Ore | Furnace II | High Heat | 18 / 6 | M | Keramikk mangler. |
| R67 | 2 | Heat Sink ×1 | 1 Heat Ceramic + 1 Copper Ingot | Fabricator | High Heat | 15 / 3 | M | Heat Sink mangler. |
| R68 | 2 | Coolant ×2 | 2 Water Ice + 1 Silicates | Refinery | Fluid Systems | 15 / 4 | M | Kjølevæske og tankleveranse mangler. |
| R69 | 2 | Drive Fuel ×2 | 2 Cloud Gas + 1 Water Ice | Refinery | Boost Flight | 18 / 4 | P | Basic fuel fra én ironOre er annen kjede. |
| R70 | 3 | Reactor Cell ×1 | 1 Core Mineral + 1 Heat Ceramic | Fabricator | Core Power | 30 / 3 | M | Brensel mangler. |
| R71 | 3 | Flux Coil ×1 | 2 Copper Ingot + 1 Titanium Alloy + 1 Stellar Plasma + 1 Coolant | Fabricator | Stellar Harvest | 25 / 3 | M | Flerressurs + fluid-mating mangler. |
| R72 | 3 | Fusion Fuel ×2 | 2 Stellar Plasma + 1 Cloud Gas | Refinery | Fusion Power | 28 / 8 | M | Fusion fuel mangler. |
| R73 | 4 | Prism Glass ×1 | 1 Prism Dust + 2 Silicates | Furnace III | Prism Optics | 30 / 8 | M | Prismglass mangler. |
| R74 | 4 | Phase Lens ×1 | 1 Prism Glass + 1 Copper Ingot + 1 Glass | Fabricator | Prism Optics | 22 / 3 | M | Phase Lens mangler. |
| R75 | 1 | Iron Ingot ×1 | 3 Wreck Scrap | Recycler | Field Service | 12 / 2 | P | Reclaim scrap ved ovn bruker 2 scrap/14 s, annen maskin og kostnad. |
| R76 | 1 | Circuit ×2 | 1 Broken Board + 1 Copper Ingot | Recycler | Field Service | 8 / 2 | M | Elektronikkgjenvinning mangler. |
| R77 | 1 | Drive Unit ×1 | 1 Robot Parts + 1 Iron Ingot | Recycler | Field Service | 10 / 2 | M | Robotdelgjenvinning mangler. |
| R78 | 1 | Service Kit ×1 | 1 Wreck Scrap + 1 Copper Ingot | Recycler | Field Service | 8 / 2 | M | Service Kit-gjenvinning mangler. |
| R79 | 3 | Heat Sink ×1 | 1 Heat Ceramic + 1 Wreck Scrap | Fabricator | Thermal Script | 12 / 3 | M | Alternativ varmedel-recipe mangler. |

## Vedlegg B — komplett maskin-/funksjonskatalog M01–M59

G = grunnfunksjon finnes, P = delvis, M = mangler. M-ID-ene er fra designkatalogen. Gradering gjelder den faktiske rollen, ikke eksakt opprinnelig balanse. En start-fixture eller asset alene regnes ikke som fungerende produksjon.

Klassifisering i denne auditen: 21 grunnfunksjoner, 17 delvise, 21 manglende. Dette må ikke tolkes som eksakt prosentvis prosjektprogresjon.

| M-ID | Trinn | Maskin / funksjon | Status | Gap |
| --- | --- | --- | --- | --- |
| M01 | 0 | Build Site | G | Fysiske blueprints, reservasjon og byggearbeid finnes. |
| M02 | 0 | Ship Computer | G | Work PC og Construction PC finnes, original plassering endret. |
| M03 | 0 | Pilot Seat | G | Manuell/auto flight og pilotsete. |
| M04 | 0 | Ship Scanner | G | Radar, kurs og survey finnes; original scanner-tech ikke fullført. |
| M05 | 0 | Mining Laser | P | Fysisk Mining Cannon erstatter grunnuttak; laserfamilie mangler. |
| M06 | 0 | Black Hole Storage Coffin | G | Unikt funn og ubegrenset hovedlager. |
| M07 | 0 | Drive Reactor | G | Grunnreaktor/drive; nivåserie mangler. |
| M08 | 0 | Workbench | G | Basic crafting; flere installasjoner mangler. |
| M09 | 0 | Furnace | G | Smelting, strøm og L1–100, én hovedovn. |
| M10 | 0 | Solar Panel | G | Ett grunnpanel; utvidelse mangler. |
| M11 | 0 | Electric Engine | G | Grunnmotor og auxiliary. |
| M12 | 0 | Hull Section | G | Bygging og plassering av rom. |
| M13 | 1 | Fabricator | G | Enkel komponentstasjon, ikke full original recipe-katalog. |
| M14 | 1 | Research Lab | P | Lab/restaurering, ingen full forskningsmotor. |
| M15 | 1 | Workshop Bay | P | Workshop-modul; fritt maskininnhold mangler. |
| M16 | 1 | Museum Case | M | Ingen fysisk unik item-utstilling. |
| M17 | 1 | Recycler | P | Smelter reclaim scrap; egen recycler mangler. |
| M18 | 1 | Tool Pack | M | EVA-verktøy finnes, byggbar tool pack-effekt mangler. |
| M19 | 1 | Battery Bank | G | Grunnbatteri; flere banker mangler. |
| M20 | 1 | Solar Array | M | Utvidbar panelserie. |
| M21 | 1 | Processor | G | Slots og basic installasjon; videre kapasitet/instanser. |
| M22 | 1 | Charger | G | Lading og startdokker, nye frie installasjoner mangler. |
| M23 | 1 | Robot Bay | P | Byggbar bay; full robotproduksjon mangler. |
| M24 | 1 | Hauler Bot | G | Pip transport; flere bot-instanser mangler. |
| M25 | 1 | Cargo Suit | M | Egen cargo suit med crafting og effekt mangler. |
| M26 | 1 | Survey Radar | P | Radaroppgradering, ikke full tech/stoffsøk. |
| M27 | 2 | Mining Rig | M | Dypere lag, ekstern rigg mangler. |
| M28 | 2 | Furnace II | P | Numeriske upgrades og copper/titanium, ikke alloy/ceramic. |
| M29 | 2 | Fluid Tank | P | Basic fuel tank, ikke generell stoffspesifikk tank. |
| M30 | 2 | Pipe | P | Basic fuel pipe; ikke generelle koblinger. |
| M31 | 2 | Refinery | M | Ingen generell refinery-machine. |
| M32 | 2 | Gas Scoop | M | Gasshøsting. |
| M33 | 2 | Boost Engine | P | Basic refit og fuel, ikke original gas/is-kjede. |
| M34 | 2 | Drone Dock | G | Fysisk dock, én første mining-drone. |
| M35 | 2 | Mining Drone | G | Fysisk sortie, retur og last; flere modeller mangler. |
| M36 | 2 | Salvage Drone | M | Egen drone for vrakberging. |
| M37 | 2 | Builder Bot | P | Pip builder tool; egen bot mangler. |
| M38 | 2 | Repair Bot | M | Generell robotreparatør. |
| M39 | 2 | Research Bot | M | Fysisk researcharbeider. |
| M40 | 3 | Deep Radar | P | Radar L3/discovery-rank; dype materiallag mangler. |
| M41 | 3 | Deep Rig | M | Core Mineral/Prism Dust-utvinning. |
| M42 | 3 | Fission Plant | M | Kjernekraft og Reactor Cell. |
| M43 | 3 | Star Collector | M | Plasmahøsting. |
| M44 | 3 | Fusion Plant | M | Fusjonskraft og fuel. |
| M45 | 3 | Universal Bot | M | Flerverktøysrobot som selvstendig item. |
| M46 | 3 | Restored Bot | P | Pip repair; generisk bevaring av funnet robotindivid mangler. |
| M47 | 3 | Heat Plaque | M | Lore-relikvie med original effekt. |
| M48 | 4 | Furnace III | M | Prism Glass-prosess. |
| M49 | 4 | Warp Drive | M | Faktisk warphopp. |
| M50 | 4 | Echo Cradle | M | Unik, reversibel effektbinding. |
| M51 | 2 | Home Light | P | Lys finnes, egen teknologi/item mangler. |
| M52 | 4 | Prism Array | M | Sen prismasolarray. |
| M53 | 0 | Bunk | G | Søvn og Ellies køye. |
| M54 | 0 | Coffee Maker | P | Kaffe/hverdag i eldre funksjoner; egen kompakt installasjon mangler. |
| M55 | 1 | Speaker | P | Stereo/lyd; fri utstyrskonstruksjon mangler. |
| M56 | 1 | Wall Screen | G | TV/familieaktivitet; crafting mangler. |
| M57 | 1 | Photo Display | M | Fysisk utstilling av individuelle bilder/minner. |
| M58 | 1 | Utility Room | P | Generiske romskall; fri maskinplassering mangler. |
| M59 | 0 | Airlock | G | Fysisk EVA, sluse, tether og retur. |

## Vedlegg C — alle originale teknologier T00–T28

Følgende graf finnes i design, ikke som komplett runtime-graf. T00 er oppstartsfunksjonene som finnes; enkelte T-noders effekter finnes i enklere form, men selve forskningsjobben/gaten er ikke verifisert i dagens kode. Originale kostnader og tidsverdier beholdes som referanse.

| T-ID | Trinn | Teknologi | Krever | Trigger | Materialer | s | Unlock |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T00 | 0 | Ship Basics | – | Startskip | – | 0 | Startsystemer og første rom. |
| T01 | 1 | Workshop Methods | Ship Basics | Fullfør første rom | – | 0 | Frame, Circuit, Drive Unit, Fabricator, Research Lab, Utility Room. |
| T02 | 1 | Field Service | Workshop Methods | Undersøk vrakskrap | 1 Wreck Scrap + 1 Iron Ingot | 45 | Service Kit, Recycler, Tool Pack. |
| T03 | 1 | Solar Engineering | Workshop Methods | Les panelmaks | 1 Copper Ingot + 1 Glass | 60 | Solar Cell, Battery Bank, Solar Array. |
| T04 | 1 | Crew Automation | Workshop Methods | Registrer levering | 1 Frame + 1 Circuit | 90 | Processor, Charger, Robot Bay, Hauler Bot. |
| T05 | 1 | Cargo Routing | Crew Automation | Første robotlevering | 2 Circuit + 1 Iron Ingot | 60 | Målbeholdning, samlast, Cargo Suit. |
| T06 | 1 | Spectral Survey | Workshop Methods | Skann isfelt | 1 Glass + 1 Circuit | 60 | Survey Radar, dype lag og gassfelt. |
| T07 | 2 | Orbital Mining | Spectral Survey | Se dypt metallag | 1 Frame + 1 Drive Unit | 120 | Mining Rig. |
| T08 | 2 | High Heat | Orbital Mining | Hent titanprøve | 1 Titanium Ore + 1 Iron Ingot | 120 | Furnace II, Titanium Alloy, Heat Ceramic, Heat Sink. |
| T09 | 2 | Fluid Systems | Spectral Survey | Første isprøve | 1 Water Ice + 1 Copper Ingot | 90 | Fluid Tank, Pipe, Refinery, Gas Scoop, Coolant. |
| T10 | 2 | Boost Flight | Fluid Systems | Første gassprøve | 1 Circuit + 1 Copper Ingot | 100 | Boost Engine, Drive Fuel. |
| T11 | 2 | Remote Operations | Crew Automation + Spectral Survey | Skann vrak med deler | 2 Circuit + 1 Drive Unit | 120 | Drone Dock, Mining Drone, Salvage Drone. |
| T12 | 2 | Shared Tools | Field Service + Crew Automation | Få robot i drift | 1 Service Kit + 1 Drive Unit | 110 | Builder Bot, Repair Bot. |
| T13 | 2 | Lab Network | Crew Automation + Spectral Survey | Fullfør to ulike forsøk | 2 Circuit + 1 Glass | 135 | Research Bot, delte labdata. |
| T14 | 2 | Supply Search | Cargo Routing + Spectral Survey + Solar Engineering | Ordre mangler kjent råstoff | 2 Circuit + 1 Solar Cell | 120 | Autopilot søker råstoff. |
| T15 | 3 | Deep Survey | High Heat + Fluid Systems | Skann lagdelt planet | 1 Heat Ceramic + 1 Titanium Alloy + 1 Circuit | 180 | Deep Radar, Deep Rig. |
| T16 | 3 | Core Power | Deep Survey | Analyser kjerneprøve | 1 Core Mineral + 1 Heat Sink | 210 | Fission Plant, Reactor Cell. |
| T17 | 3 | Stellar Harvest | Deep Survey + Boost Flight + Solar Engineering | Kartlegg stjernelag | 1 Heat Sink + 1 Solar Cell + 1 Circuit | 210 | Star Collector, Flux Coil. |
| T18 | 3 | Fusion Power | Stellar Harvest | Fyll plasmatank | 1 Heat Sink + 1 Titanium Alloy + 1 Circuit | 240 | Fusion Plant, Fusion Fuel. |
| T19 | 3 | Adaptive Tools | Shared Tools + Lab Network + High Heat | Registrer to verktøy | 1 Heat Sink + 1 Drive Unit + 2 Circuit | 200 | Universal Bot. |
| T20 | 3 | Machine Memory | Field Service + Lab Network | Skjult: robot med minne | 1 Service Kit + 1 Circuit | 150 | Restored Bot, bevar serienummer. |
| T21 | 3 | Thermal Script | High Heat + Lab Network | Skjult: varmemønster i vrak | 1 Glass + 1 Copper Ingot | 160 | Heat Plaque, alternativ Heat Sink. |
| T22 | 4 | Prism Optics | Deep Survey + Lab Network | Prøve fra pulsfelt | 1 Prism Dust + 1 Glass | 240 | Furnace III, Prism Glass, Phase Lens. |
| T23 | 4 | Warp Navigation | Prism Optics + Stellar Harvest | Mål to pulskilder | 1 Phase Lens + 1 Flux Coil | 300 | Warp Drive. |
| T24 | 4 | Echo Transfer | Prism Optics + Machine Memory + Stellar Harvest | Skjult: kompatibelt Legendary-funn | 1 Phase Lens + 2 Circuit | 320 | Echo Cradle, reversibel effektbinding. |
| T25 | 4 | Long Voyage | Warp Navigation | Rute med to kartlagte mål | 1 Flux Coil + 1 Circuit | 360 | Gjentakbar energieffektivitet. |
| T26 | 2 | Home Signal | Workshop Methods | Skjult: lysspor/opptak | – | 0 | Home Light. |
| T27 | 3 | Safe Passage | Supply Search + Boost Flight + High Heat | Registrer automatisk stans | 1 Heat Sink + 1 Circuit | 150 | Tryggere navigasjon og stans ved funn. |
| T28 | 4 | Light Harvest | Prism Optics + Solar Engineering | Skjult: gammel solsamler | 1 Phase Lens + 1 Solar Cell | 210 | Prism Array. |

## Vedlegg D — originale 19 U-oppgraderinger

Originale ombygginger på eksisterende enheter. Disse inngår ikke i tallet 79 R-oppskrifter. R-nivåer i de seks seriene er allerede i vedlegg A.

| ID | Enhet / nivå | Original input | Tech | Sekunder |
| --- | --- | --- | --- | --- |
| U01 | Solar L2 Twin Panel | 1 Copper Ingot + 1 Glass | T01 | 25 |
| U02 | Solar L4 Folding Array | 2 Solar Cell + 1 Titanium Alloy + 1 Heat Sink | T17 | 85 |
| U03 | Battery L2 Cell Rack | 2 Copper Ingot + 1 Circuit | T03 | 35 |
| U04 | Battery L3 Grid Bank | 1 Titanium Alloy + 1 Circuit | T08 | 55 |
| U05 | Battery L4 Thermal Bank | 2 Heat Sink + 1 Titanium Alloy | T16 | 80 |
| U06 | Battery L5 Crystal Bank | 2 Prism Glass + 2 Circuit + 1 Heat Sink | T22 | 115 |
| U07 | Engine L2 Tuned Engine | 1 Drive Unit + 1 Copper Ingot | T01 | 40 |
| U08 | Engine L4 Vector Engine | 2 Titanium Alloy + 1 Drive Unit + 1 Heat Sink | T15 | 90 |
| U09 | Engine L5 Ion Ring | 1 Phase Lens + 2 Titanium Alloy + 1 Heat Sink | T22 | 130 |
| U10 | Reactor L2 Copper Coil | 2 Copper Ingot + 1 Circuit | T01 | 40 |
| U11 | Reactor L3 Ring Reactor | 1 Titanium Alloy + 2 Circuit | T08 | 65 |
| U12 | Reactor L4 Field Reactor | 1 Flux Coil + 1 Heat Sink | T17 | 100 |
| U13 | Reactor L5 Suspended Core | 2 Phase Lens + 1 Titanium Alloy | T22 | 130 |
| U14 | Radar L3 Tracking Radar | 2 Circuit + 1 Titanium Alloy | T08 | 55 |
| U15 | Radar L5 Prism Radar | 1 Phase Lens + 2 Circuit + 1 Heat Sink | T22 | 105 |
| U16 | PC L2 Workshop PC | 1 Circuit + 1 Glass | T01 | 30 |
| U17 | PC L3 Routing PC | 2 Circuit + 1 Frame | T05 | 50 |
| U18 | PC L4 Survey PC | 3 Circuit + 1 Glass | T14 | 75 |
| U19 | PC L5 Expedition PC | 1 Phase Lens + 2 Circuit + 1 Heat Sink | T23 | 120 |

## Kildegrunnlag og etterprøvbarhet

Auditens primærkilder er filene i GitHub på den undersøkte SHA-en. Den gamle systemkatalogen merker seg selv «Design proposal, not implemented». Den aktive arbeidsplanen tilhører planner-chatten. Nyere kompaktbeslutninger har forrang over historiske utkast. Katalog-ID-er er bevart; norske forklaringer og prioriteringer i denne rapporten er auditvurdering.

- [Opprinnelig 30/59/79/29-katalog og 19 U](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/docs/design/Idle_Space_Ship_Systems_v0.2.json)
- [Nivåkatalog (71 familier, 355 nivåoppgaver)](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/docs/design/Nivakatalog.md)
- [Aktiv arbeidsplan og eldre M7/M8-akseptanse](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/Arbeidsplan.md)
- [Prosjektregler / beslutningspresedens](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/LLM-ENTRY.md)
- [Kompakt starter-design](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/docs/ship-design/COMPACT-STARTER.md)
- [Release og manifest](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/docs/RELEASES.md)
- [Publisert artifact-metadata](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/docs/starter-deck-build.json)
- [Fase 4-kontrakt](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/docs/PHASE-4.md)
- [Recovery-status](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/docs/RECOVERY-STATUS.md)
- [Ferdighetstrær v0.2](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/docs/design/Idle_Space_Skill_Trees_v0.2.md)
- [Robotkatalog](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/docs/design/Idle-Space-Bots.json)
- [Startskipets rom og fixtures](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/src/content/starterDeck.ts)
- [Romtype og fixture-ID](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/src/sim/ship.ts)
- [Fire utbyggingsmoduler](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/src/content/expansionEquipment.ts)
- [Romgrense og planConstruction](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/src/sim/constructionLayout.ts)
- [Byggematerialer og typebegrensninger](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/src/sim/buildQueue.ts)
- [MaterialId og lagerreservasjoner](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/src/sim/inventory.ts)
- [Oppskriftssamling](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/src/content/recipes.ts)
- [Restaureringskatalog](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/src/content/restorationCatalog.ts)
- [Produksjon og global inFlight](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/src/sim/production.ts)
- [Integrasjon og levelstate](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/src/sim/session.ts)
- [Fysiske mining-systemer](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/src/sim/physicalMining.ts)
- [Kanonkatalog](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/src/content/miningCannonCatalog.ts)
- [Utstyrsnivåer](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/src/content/equipmentProgression.ts)
- [Ressurskostnadsmodell](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/src/sim/materialCost.ts)
- [Kostnads-UI](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/src/ui/ResourceCost.vue)
- [Kraft og fremdrift](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/src/sim/flight.ts)
- [Fluid feed](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/src/sim/fluidFeed.ts)
- [Discovery archive](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/src/sim/deepSpace.ts)
- [Biomer og planetmiljøer](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/src/sim/spaceBiomes.ts)
- [Encounters](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/src/sim/spaceEncounters.ts)
- [Fauna](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/src/sim/spaceFauna.ts)
- [Megastrukturer](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/src/sim/megaStructures.ts)
- [Processor](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/src/sim/robotProcessor.ts)
- [Mat](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/src/sim/domesticFood.ts)
- [Save](https://github.com/SamuelGimse/idle-space-game/blob/f2345be65c8c4996a455f719e9672f9b7681a074/src/sim/saveSlot.ts)

### Begrensninger

Ingen kildekode eller GitHub-arbeidsliste er endret. Ingen nye runtime-features er implementert av rapporten. Gjeldende konfigurasjonsfiler er kjent fra repoet; de gamle navngitte `.eslintrc.cjs`, `.prettierrc.cjs`, `jsRules.md`, `vueRules.md`, `sqlRules.md` og `O365DataObject.md` er ikke påvist. Rapporten påstår ikke ny lint-, browser- eller art-akseptanse. Klassifiseringene G/P/M beskriver funksjonell motpart etter statisk lesing, ikke eksakt paritet eller spillets subjektive kvalitet. Detaljer i den opprinnelige planen er forslag og kan komme i konflikt med nyere godkjente beslutninger. Avvik i kostnad, tech-gates og ressurskilder skal løses eksplisitt i plan-chatten.
