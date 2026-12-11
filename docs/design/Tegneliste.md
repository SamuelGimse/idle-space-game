# Idle Space Game · Tegneliste v2.0

**1 088 oppgaver i 64 kategorier.** 71 serier med fem visuelle nivåer er med i totalen. De 733 radene uten eget nivå omfatter blant annet felles deler, animasjoner, brukergrensesnitt, rekvisitter og historiefunn. En tegneoppgave kan omfatte flere bilder eller beskrive en del som deles av flere serier.

[Sammenlign nivåene](Nivakatalog.md) · [Filtrer i Excel](Tegneliste.xlsx) · [JSON](Tegneliste.json) · [Design](DESIGNGUIDE.md) · [Sprites](SPRITEGUIDE.md)

![Ny pikselprøve med to ulike rom](referanser/RoomsPixel.png)

## Bruk lista

- Finn ID-en med tekstsøk. Engelske navn er forslag til visningsnavn i spillet. Tegn uten å bake inn tekst.
- **P0** er første grafikkprøve. **P1** omfatter jern og første utvidelse. **P2** omfatter hverdagsliv og automasjon. **P3** omfatter utforskning og forskning. Prioritetene er forslag til produksjonsrekkefølge.
- **Prøvetegnet** betyr at grunnbilde og lyslag er tegnet. Øvrige tilstander kan gjenstå. **Referanse** betyr et opprinnelig v01-bilde. **Planlagt** er en oppgave for videre arbeid.
- Velg ett grunnbilde, bygg delene det trenger og del arbeidet mellom nivåer. Eksempelvis beskriver vegg-, hjørne- og retningsradene en felles modulserie. Unngå dobbel produksjon.
- Gulvplass viser bredde × dybde i ruter eller montering. Pixelmål er per celle, med unntak der en hel flate er angitt. Strek betyr at målet ikke gjelder eller må vurderes etter montasje.

## Innhold

| Kategori | Rader | Første ID | Siste ID |
| --- | --- | --- | --- |
| Produksjon | 35 | furnaceL1 | repairBenchL5 |
| Kraft | 35 | solarPanelL1 | fuelProcessorL5 |
| Fremdrift | 15 | engineL1 | warpDriveL5 |
| Cockpit | 40 | cockpitL1 | shipComputerL5 |
| Utvinning | 25 | miningLaserL1 | salvageArmL5 |
| Automasjon | 55 | robotChargerL1 | salvageDroneL5 |
| Forskning | 20 | researchLabL1 | relicExtractorL5 |
| Drakt og verktøy | 45 | suitL1 | cargoPackL5 |
| Lugar og kjøkken | 50 | bedL1 | stereoL5 |
| Skrog og interiør | 35 | wallL1 | pipeL5 |
| Cockpitdeler | 14 | frontPane | consoleNote |
| Veggdetaljer | 18 | hullSplice | workStripe |
| Veggmoduler | 8 | beamN | sillW |
| Hjørnemoduler | 8 | convexNW | concaveSE |
| Verksted og lager | 12 | overheadShelf | displayStand |
| Lager | 1 | blackHoleStorageCoffin | blackHoleStorageCoffin |
| Eldre referanser | 12 | refBed | refDoorVerticalOpen |
| Figurvalg | 14 | crew01 | crew14 |
| Gangark | 14 | crew01Walk | crew14Walk |
| Figurlag | 14 | crew01Layers | crew14Layers |
| Egne vaner | 14 | crew01Habit | crew14Habit |
| Funnreaksjoner | 14 | crew01Reaction | crew14Reaction |
| Grunnbevegelser | 5 | poseIdle | poseAutopilot |
| Arbeid | 17 | poseReach | poseExhibit |
| Døgn og pauser | 22 | poseWake | poseWindowCoffee |
| Fritidsaktiviteter | 40 | habitMorningCoffee | habitWatch |
| Lugar | 5 | cabinNightstand | cabinPhoto |
| Hjem og møbler | 14 | homeChair | homePlant |
| Hverdagsobjekter | 38 | propMug | propBrassKey |
| Skjerminnhold | 6 | screenOrbit | screenSong |
| Personlige spor | 17 | personalKnit | personalStarBook |
| Småting | 12 | clutterCanPlant | clutterReceipt |
| Stjerner og rom | 12 | spaceStarField | spaceDust |
| Planet og måne | 10 | planetRock | worldStellarSurvey |
| Asteroider | 8 | rockIron | rockBreak |
| Råstoff | 11 | stockIronOre | stockExotic |
| Materialer | 11 | stockIronIngot | stockFilm |
| Komponenter | 17 | stockPlate | stockSensor |
| Last | 6 | loadTray | loadTransfer |
| Oppskrift | 9 | recipeIron | recipeSalvage |
| Sivilisasjon | 9 | civSpanPort | civUnknown |
| Sektor | 12 | sectorNear | siteShade |
| Vrak og berging | 10 | salvageWreck | salvageRadio |
| Historie og funn | 21 | storySvale | storyBench |
| Museumsfunn | 11 | relicStarMap | relicCore |
| Forlatte skip | 30 | wreckV01 | wreckV30 |
| Vrakfunn | 30 | findV01 | findV30 |
| Fremmed liv | 12 | encounterA01 | encounterA12 |
| Arkivscener | 6 | archiveE01 | archiveE06 |
| Meny | 13 | uiMark | uiMotion |
| Betjening | 23 | uiFrame | uiPin |
| Spillpanel | 23 | uiTopBar | uiCompare |
| Navigasjon | 14 | uiRadar | uiZoomMap |
| Varsler | 15 | uiToast | uiSession |
| Fag | 9 | skillEngineering | skillResearch |
| Faggrener | 18 | skillShipbuilder | skillXenologist |
| Fagvisning | 4 | uiSkillNode | uiSkillXp |
| Sjeldenhet | 8 | uiCommon | uiPowerExtract |
| Byggevisning | 8 | buildGhost | buildBlock |
| Byggetrinn | 8 | siteAnchor | siteTest |
| Rørnett | 10 | networkRun | networkLeak |
| Maskinlag | 14 | stateIndicator | stateGear |
| Lysmasker | 9 | lightFxShadow | lightFxWarning |
| Partikler | 13 | particleDust | particleAnalyze |

## Produksjon · 35

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `furnaceL1` | Smelting Furnace | L1 | Skjevt rustfat på løs tegl, ståltråd og knekt rør | 3 × 3 | 46 × 48 | Kald, mating, glød, tapp, kjøl, feil | P0 | Plan + stilforslag | Prøvetegnet |
| `furnaceL2` | Smelting Furnace | L2 | Boltesveiset jernramme, kobberrør og stor måler | 3 × 3 | 46 × 48 | Kald, mating, glød, tapp, kjøl, feil | P0 | Plan + stilforslag | Prøvetegnet |
| `furnaceL3` | Smelting Furnace | L3 | Doble kjølerør, kraftig sokkel og to rister | 3 × 3 | 46 × 48 | Kald, mating, glød, tapp, kjøl, feil | P0 | Plan + stilforslag | Prøvetegnet |
| `furnaceL4` | Smelting Furnace | L4 | Fire klemmer, ribber og lite digitalt display | 3 × 3 | 46 × 48 | Kald, mating, glød, tapp, kjøl, feil | P0 | Plan + stilforslag | Prøvetegnet |
| `furnaceL5` | Smelting Furnace | L5 | Svevende digel i delt keramisk ring med mørk kjerne | 3 × 3 | 46 × 48 | Kald, mating, glød, tapp, kjøl, feil | P0 | Plan + stilforslag | Prøvetegnet |
| `microFurnaceL1` | Compact Smelter | L1 | Kappet bøtteovn med trang tut og tre steiner | 2 × 2 | 30 × 32 | Kald, glød, tapp, kjøl, feil | P1 | Stilforslag | Planlagt |
| `microFurnaceL2` | Compact Smelter | L2 | Firkantet holder med én måler | 2 × 2 | 30 × 32 | Kald, glød, tapp, kjøl, feil | P1 | Stilforslag | Planlagt |
| `microFurnaceL3` | Compact Smelter | L3 | Kort støpekropp med kjøleribber | 2 × 2 | 30 × 32 | Kald, glød, tapp, kjøl, feil | P2 | Stilforslag | Planlagt |
| `microFurnaceL4` | Compact Smelter | L4 | Innfelt minsteovn med skyvelokk | 2 × 2 | 30 × 32 | Kald, glød, tapp, kjøl, feil | P3 | Stilforslag | Planlagt |
| `microFurnaceL5` | Compact Smelter | L5 | Delt lys porselenskrage rundt minidigelet | 2 × 2 | 30 × 32 | Kald, glød, tapp, kjøl, feil | P3 | Stilforslag | Planlagt |
| `refineryL1` | Refinery | L1 | Ulike blikkspann koblet med slange | 2 × 2 | 32 × 38 | Pump, skill, tapp, spyl | P2 | Plan + stilforslag | Planlagt |
| `refineryL2` | Refinery | L2 | Kobberspiral på stålstativ | 2 × 2 | 32 × 38 | Pump, skill, tapp, spyl | P2 | Plan + stilforslag | Planlagt |
| `refineryL3` | Refinery | L3 | To høye filtertårn og bunnventil | 2 × 2 | 32 × 38 | Pump, skill, tapp, spyl | P2 | Plan + stilforslag | Planlagt |
| `refineryL4` | Refinery | L4 | Tre utskiftbare kassetter med segl | 2 × 2 | 32 × 38 | Pump, skill, tapp, spyl | P3 | Plan + stilforslag | Planlagt |
| `refineryL5` | Refinery | L5 | Gjennomsiktig kammer med spiralformet kjerne | 2 × 2 | 32 × 38 | Pump, skill, tapp, spyl | P3 | Plan + stilforslag | Planlagt |
| `fabricatorL1` | Component Fabricator | L1 | Skrustikke og jigg på kappet pall | 2 × 2 | 32 × 34 | Mat inn, form, lever | P1 | Plan + stilforslag | Planlagt |
| `fabricatorL2` | Component Fabricator | L2 | Håndsveiv, bordpresse og linjal | 2 × 2 | 32 × 34 | Mat inn, form, lever | P1 | Plan + stilforslag | Planlagt |
| `fabricatorL3` | Component Fabricator | L3 | Lukket presse med matebrett | 2 × 2 | 32 × 34 | Mat inn, form, lever | P2 | Plan + stilforslag | Planlagt |
| `fabricatorL4` | Component Fabricator | L4 | Liten styrt arm og roterende emne | 2 × 2 | 32 × 34 | Mat inn, form, lever | P3 | Plan + stilforslag | Planlagt |
| `fabricatorL5` | Component Fabricator | L5 | To svevende føringsbuer rundt et presist byggesjikt | 2 × 2 | 32 × 34 | Mat inn, form, lever | P3 | Plan + stilforslag | Planlagt |
| `recyclerL1` | Recycler | L1 | Rusttrakt og håndsveiv fra skrap | 2 × 2 | 32 × 32 | Åpne, knus, sorter, stopp | P2 | Stilforslag | Planlagt |
| `recyclerL2` | Recycler | L2 | To synlige valsehjul i kasse | 2 × 2 | 32 × 32 | Åpne, knus, sorter, stopp | P2 | Stilforslag | Planlagt |
| `recyclerL3` | Recycler | L3 | Taggvalse med tre sorteringsspor | 2 × 2 | 32 × 32 | Åpne, knus, sorter, stopp | P2 | Stilforslag | Planlagt |
| `recyclerL4` | Recycler | L4 | Lukket kvadratisk kvern med filter | 2 × 2 | 32 × 32 | Åpne, knus, sorter, stopp | P3 | Stilforslag | Planlagt |
| `recyclerL5` | Recycler | L5 | Stille ringseparator med tre flytende skuffer | 2 × 2 | 32 × 32 | Åpne, knus, sorter, stopp | P3 | Stilforslag | Planlagt |
| `workbenchL1` | Workbench | L1 | Dørplate på to kasser, fillete klut | 2 × 1 | 32 × 24 | Åpen skuff, jobb, lampe | P1 | Stilforslag | Planlagt |
| `workbenchL2` | Workbench | L2 | Stålbein med boltet tvinge og verktøylist | 2 × 1 | 32 × 24 | Åpen skuff, jobb, lampe | P1 | Stilforslag | Planlagt |
| `workbenchL3` | Workbench | L3 | Kraftig benk med skuffer og skinne | 2 × 1 | 32 × 24 | Åpen skuff, jobb, lampe | P2 | Stilforslag | Planlagt |
| `workbenchL4` | Workbench | L4 | Finmekanisk lupe og innfelt mal | 2 × 1 | 32 × 24 | Åpen skuff, jobb, lampe | P3 | Stilforslag | Planlagt |
| `workbenchL5` | Workbench | L5 | Selvjusterende flate med små leddarmer | 2 × 1 | 32 × 24 | Åpen skuff, jobb, lampe | P3 | Stilforslag | Planlagt |
| `repairBenchL1` | Repair Station | L1 | Lappet matte og redskaper i kopp | 2 × 1 | 32 × 26 | Feilsøk, bytt del, test | P2 | Stilforslag | Planlagt |
| `repairBenchL2` | Repair Station | L2 | Skruklemme med enkel testlampe | 2 × 1 | 32 × 26 | Feilsøk, bytt del, test | P2 | Stilforslag | Planlagt |
| `repairBenchL3` | Repair Station | L3 | Oppspent ramme og deleskuff | 2 × 1 | 32 × 26 | Feilsøk, bytt del, test | P2 | Stilforslag | Planlagt |
| `repairBenchL4` | Repair Station | L4 | Diagnosebue med bevegelig sonde | 2 × 1 | 32 × 26 | Feilsøk, bytt del, test | P3 | Stilforslag | Planlagt |
| `repairBenchL5` | Repair Station | L5 | Tynn servicekrans med hengende moduler | 2 × 1 | 32 × 26 | Feilsøk, bytt del, test | P3 | Stilforslag | Planlagt |

## Kraft · 35

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `solarPanelL1` | Solar Array | L1 | Mismatchet solglass på bøyd metallist | Ute | 48 × 24 | Foldet, åpen, lys, skade | P1 | Stilforslag | Planlagt |
| `solarPanelL2` | Solar Array | L2 | To skjeve vinger på enkel hengsel | Ute | 48 × 24 | Foldet, åpen, lys, skade | P1 | Stilforslag | Planlagt |
| `solarPanelL3` | Solar Array | L3 | Tre jevne blå felt i fagverk | Ute | 48 × 24 | Foldet, åpen, lys, skade | P2 | Stilforslag | Planlagt |
| `solarPanelL4` | Solar Array | L4 | Fire tynne trekkspillfelt med sølvkant | Ute | 48 × 24 | Foldet, åpen, lys, skade | P3 | Stilforslag | Planlagt |
| `solarPanelL5` | Solar Array | L5 | Halvgjennomsiktig solseil med mørk kjøl | Ute | 48 × 24 | Foldet, åpen, lys, skade | P3 | Stilforslag | Planlagt |
| `batteryL1` | Battery Bank | L1 | To gamle batterier med krokodilleklemmer | 2 × 1 | 32 × 22 | Tom, delvis, full, lading | P1 | Stilforslag | Planlagt |
| `batteryL2` | Battery Bank | L2 | Stropper og håndloddet samleskinne | 2 × 1 | 32 × 22 | Tom, delvis, full, lading | P1 | Stilforslag | Planlagt |
| `batteryL3` | Battery Bank | L3 | Fire like celler under gitter | 2 × 1 | 32 × 22 | Tom, delvis, full, lading | P2 | Stilforslag | Planlagt |
| `batteryL4` | Battery Bank | L4 | Uttrekkbare kassettpar med måler | 2 × 1 | 32 × 22 | Tom, delvis, full, lading | P3 | Stilforslag | Planlagt |
| `batteryL5` | Battery Bank | L5 | En enkelt innkapslet krystall med flytende bånd | 2 × 1 | 32 × 22 | Tom, delvis, full, lading | P3 | Stilforslag | Planlagt |
| `powerBusL1` | Power Distributor | L1 | Skjev sikringstavle og åpen kabel | Vegg | 24 × 20 | Normal, prioritet, brudd | P1 | Stilforslag | Planlagt |
| `powerBusL2` | Power Distributor | L2 | Keramiske sikringer og kneppbryter | Vegg | 24 × 20 | Normal, prioritet, brudd | P1 | Stilforslag | Planlagt |
| `powerBusL3` | Power Distributor | L3 | Låst skap med tydelige kurser | Vegg | 24 × 20 | Normal, prioritet, brudd | P2 | Stilforslag | Planlagt |
| `powerBusL4` | Power Distributor | L4 | Modulære skinner og pulsmåler | Vegg | 24 × 20 | Normal, prioritet, brudd | P3 | Stilforslag | Planlagt |
| `powerBusL5` | Power Distributor | L5 | Smal fordeler med to isolerte feltbaner | Vegg | 24 × 20 | Normal, prioritet, brudd | P3 | Stilforslag | Planlagt |
| `powerPlantL1` | Power Generator | L1 | Reddet turbin i naglet kokehus | 3 × 3 | 46 × 48 | Oppstart, drift, varme, stopp | P3 | Stilforslag | Planlagt |
| `powerPlantL2` | Power Generator | L2 | Rehabilitert generator med aksel | 3 × 3 | 46 × 48 | Oppstart, drift, varme, stopp | P3 | Stilforslag | Planlagt |
| `powerPlantL3` | Power Generator | L3 | Skjermet kjerne og to kjøletårn | 3 × 3 | 46 × 48 | Oppstart, drift, varme, stopp | P3 | Stilforslag | Planlagt |
| `powerPlantL4` | Power Generator | L4 | Fusjonsring med fire magneter | 3 × 3 | 46 × 48 | Oppstart, drift, varme, stopp | P3 | Stilforslag | Planlagt |
| `powerPlantL5` | Power Generator | L5 | Svart linse med svevende ytre skall | 3 × 3 | 46 × 48 | Oppstart, drift, varme, stopp | P3 | Stilforslag | Planlagt |
| `driveReactorL1` | Drive Reactor | L1 | Ulikt viklede spoler på gammel aksel | 3 × 3 | 46 × 48 | Lad, hold, bruk, tom | P1 | Stilforslag | Planlagt |
| `driveReactorL2` | Drive Reactor | L2 | Kobbertråd og skrudd bærebøyle | 3 × 3 | 46 × 48 | Lad, hold, bruk, tom | P1 | Stilforslag | Planlagt |
| `driveReactorL3` | Drive Reactor | L3 | Kraftig spolekrans og tre ledere | 3 × 3 | 46 × 48 | Lad, hold, bruk, tom | P2 | Stilforslag | Planlagt |
| `driveReactorL4` | Drive Reactor | L4 | Konsentriske magneter og kjølefinner | 3 × 3 | 46 × 48 | Lad, hold, bruk, tom | P3 | Stilforslag | Planlagt |
| `driveReactorL5` | Drive Reactor | L5 | Opphengt turkis kjerne og delt mantel | 3 × 3 | 46 × 48 | Lad, hold, bruk, tom | P3 | Stilforslag | Planlagt |
| `fuelTankL1` | Fuel Tank | L1 | To rustne kanner i metallbur | 1 × 2 | 16 × 34 | Tom, halv, full, lekkasje | P2 | Stilforslag | Planlagt |
| `fuelTankL2` | Fuel Tank | L2 | Én sylinder med ettermontert glassrør | 1 × 2 | 16 × 34 | Tom, halv, full, lekkasje | P2 | Stilforslag | Planlagt |
| `fuelTankL3` | Fuel Tank | L3 | Sveiset tank med doble bånd | 1 × 2 | 16 × 34 | Tom, halv, full, lekkasje | P2 | Stilforslag | Planlagt |
| `fuelTankL4` | Fuel Tank | L4 | Liggende kapsel bak skjermet målevindu | 1 × 2 | 16 × 34 | Tom, halv, full, lekkasje | P3 | Stilforslag | Planlagt |
| `fuelTankL5` | Fuel Tank | L5 | Segmentert celle med bevegelig innerring | 1 × 2 | 16 × 34 | Tom, halv, full, lekkasje | P3 | Stilforslag | Planlagt |
| `fuelProcessorL1` | Fuel Processor | L1 | Gammel kanne og sliten spiral | 2 × 2 | 30 × 34 | Inn, skill, fyll, tom | P2 | Stilforslag | Planlagt |
| `fuelProcessorL2` | Fuel Processor | L2 | Kjele med boltet kondensator | 2 × 2 | 30 × 34 | Inn, skill, fyll, tom | P2 | Stilforslag | Planlagt |
| `fuelProcessorL3` | Fuel Processor | L3 | Trykktårn med avtapping på siden | 2 × 2 | 30 × 34 | Inn, skill, fyll, tom | P2 | Stilforslag | Planlagt |
| `fuelProcessorL4` | Fuel Processor | L4 | Tre isolerte kamre og pumpefelt | 2 × 2 | 30 × 34 | Inn, skill, fyll, tom | P3 | Stilforslag | Planlagt |
| `fuelProcessorL5` | Fuel Processor | L5 | Liten lysbue over lukket, blank tank | 2 × 2 | 30 × 34 | Inn, skill, fyll, tom | P3 | Stilforslag | Planlagt |

## Fremdrift · 15

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `engineL1` | Main Engine | L1 | Bulkete dyse med støtter fra stillas | Ute | 48 × 36 | Av, lav, full, brems | P1 | Plan + stilforslag | Planlagt |
| `engineL2` | Main Engine | L2 | Dobbelmuffe og store rørklemmer | Ute | 48 × 36 | Av, lav, full, brems | P1 | Plan + stilforslag | Planlagt |
| `engineL3` | Main Engine | L3 | Ribbet turbinkropp med svart dyse | Ute | 48 × 36 | Av, lav, full, brems | P2 | Plan + stilforslag | Planlagt |
| `engineL4` | Main Engine | L4 | Styrbare segmenter og slanke finner | Ute | 48 × 36 | Av, lav, full, brems | P3 | Plan + stilforslag | Planlagt |
| `engineL5` | Main Engine | L5 | Åpen ionekrans, fri kjerne og keramiske flak | Ute | 48 × 36 | Av, lav, full, brems | P3 | Plan + stilforslag | Planlagt |
| `thrusterL1` | Maneuvering Thruster | L1 | Kappet rør festet med bånd | Ute | 20 × 16 | Av, kort puls, hold | P2 | Stilforslag | Planlagt |
| `thrusterL2` | Maneuvering Thruster | L2 | Dreieledd og én liten dyse | Ute | 20 × 16 | Av, kort puls, hold | P2 | Stilforslag | Planlagt |
| `thrusterL3` | Maneuvering Thruster | L3 | To dyser i støpt sokkel | Ute | 20 × 16 | Av, kort puls, hold | P2 | Stilforslag | Planlagt |
| `thrusterL4` | Maneuvering Thruster | L4 | Tre styrbare trakter i nisje | Ute | 20 × 16 | Av, kort puls, hold | P3 | Stilforslag | Planlagt |
| `thrusterL5` | Maneuvering Thruster | L5 | Plan strålespalte i mørkt glass | Ute | 20 × 16 | Av, kort puls, hold | P3 | Stilforslag | Planlagt |
| `warpDriveL1` | Warp Drive | L1 | Lånt feltspole holdt med skrapstag | 3 × 3 | 46 × 48 | Hvile, lad, sprang, kjøl | P3 | Stilforslag | Planlagt |
| `warpDriveL2` | Warp Drive | L2 | Ujevn dobbelbue med tykke kabler | 3 × 3 | 46 × 48 | Hvile, lad, sprang, kjøl | P3 | Stilforslag | Planlagt |
| `warpDriveL3` | Warp Drive | L3 | Tre ringer i låst stålramme | 3 × 3 | 46 × 48 | Hvile, lad, sprang, kjøl | P3 | Stilforslag | Planlagt |
| `warpDriveL4` | Warp Drive | L4 | Sammenfoldbare symmetriske spoler | 3 × 3 | 46 × 48 | Hvile, lad, sprang, kjøl | P3 | Stilforslag | Planlagt |
| `warpDriveL5` | Warp Drive | L5 | Rammeløs romfold med brutt stjernekant | 3 × 3 | 46 × 48 | Hvile, lad, sprang, kjøl | P3 | Stilforslag | Planlagt |

## Cockpit · 40

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `cockpitL1` | Flight Deck | L1 | Reddet frontrute, lapper og instrumenter i løs kasse | 7 × 5 | 112 × 80 | Front, gjennomgang, natt | P0 | Stilforslag | Planlagt |
| `cockpitL2` | Flight Deck | L2 | Rettede stolper, naglet hylle og avtagbar luke | 7 × 5 | 112 × 80 | Front, gjennomgang, natt | P1 | Stilforslag | Planlagt |
| `cockpitL3` | Flight Deck | L3 | Sammenhengende bærebjelke og innfelt kontrollpult | 7 × 5 | 112 × 80 | Front, gjennomgang, natt | P2 | Stilforslag | Planlagt |
| `cockpitL4` | Flight Deck | L4 | Slanke karbonribber og høye sidemonitorer | 7 × 5 | 112 × 80 | Front, gjennomgang, natt | P3 | Stilforslag | Planlagt |
| `cockpitL5` | Flight Deck | L5 | Rammeløst panoramaglass i delt bue med bevart messinglapp | 7 × 5 | 112 × 80 | Front, gjennomgang, natt | P3 | Stilforslag | Planlagt |
| `pilotSeatL1` | Pilot Seat | L1 | Gjenbrukt bilsete med synlig fjær og teip | 2 × 2 | 30 × 34 | Tom, sitt, styr, reis | P0 | Stilforslag | Planlagt |
| `pilotSeatL2` | Pilot Seat | L2 | Omsydd skinn, håndsveiv og sveiset fot | 2 × 2 | 30 × 34 | Tom, sitt, styr, reis | P1 | Stilforslag | Planlagt |
| `pilotSeatL3` | Pilot Seat | L3 | Polstret rygg med to faste armlener | 2 × 2 | 30 × 34 | Tom, sitt, styr, reis | P2 | Stilforslag | Planlagt |
| `pilotSeatL4` | Pilot Seat | L4 | Leddet sokkel med instrumenter i armlenene | 2 × 2 | 30 × 34 | Tom, sitt, styr, reis | P3 | Stilforslag | Planlagt |
| `pilotSeatL5` | Pilot Seat | L5 | Hengende ergonomisk sete med fleksibel rygg | 2 × 2 | 30 × 34 | Tom, sitt, styr, reis | P3 | Stilforslag | Planlagt |
| `flightConsoleL1` | Flight Console | L1 | Ulike grønnskjermer på slitt plate | 3 × 1 | 48 × 22 | Av, manuell, auto, alarm | P0 | Stilforslag | Planlagt |
| `flightConsoleL2` | Flight Console | L2 | Enkle metallhus og skrudde spaker | 3 × 1 | 48 × 22 | Av, manuell, auto, alarm | P1 | Stilforslag | Planlagt |
| `flightConsoleL3` | Flight Console | L3 | Hel instrumentbue med to sidepaneler | 3 × 1 | 48 × 22 | Av, manuell, auto, alarm | P2 | Stilforslag | Planlagt |
| `flightConsoleL4` | Flight Console | L4 | Tynne skjermer og innfellbar styrebøyle | 3 × 1 | 48 × 22 | Av, manuell, auto, alarm | P3 | Stilforslag | Planlagt |
| `flightConsoleL5` | Flight Console | L5 | Glatt delt ramme og projisert horisont | 3 × 1 | 48 × 22 | Av, manuell, auto, alarm | P3 | Stilforslag | Planlagt |
| `autopilotL1` | Autopilot | L1 | Gammel kursviser med løs bryter | Pult | 16 × 14 | Av, styr, søk, stopp | P2 | Plan + stilforslag | Planlagt |
| `autopilotL2` | Autopilot | L2 | To hjul for fart og kurs | Pult | 16 × 14 | Av, styr, søk, stopp | P2 | Plan + stilforslag | Planlagt |
| `autopilotL3` | Autopilot | L3 | Innkapslet styreenhet med ruteprikker | Pult | 16 × 14 | Av, styr, søk, stopp | P2 | Plan + stilforslag | Planlagt |
| `autopilotL4` | Autopilot | L4 | Lav skjerm med flere samtidige baner | Pult | 16 × 14 | Av, styr, søk, stopp | P3 | Plan + stilforslag | Planlagt |
| `autopilotL5` | Autopilot | L5 | Svevende kurslinje med markert mål | Pult | 16 × 14 | Av, styr, søk, stopp | P3 | Plan + stilforslag | Planlagt |
| `radarL1` | Radar Array | L1 | Bulket skål fra gammelt vrak | Ute | 32 × 28 | Hvile, sveip, funn | P1 | Plan + stilforslag | Planlagt |
| `radarL2` | Radar Array | L2 | Stag, rotasjonsfot og påsatt føler | Ute | 32 × 28 | Hvile, sveip, funn | P1 | Plan + stilforslag | Planlagt |
| `radarL3` | Radar Array | L3 | Kraftig dreiehus og to antenner | Ute | 32 × 28 | Hvile, sveip, funn | P2 | Plan + stilforslag | Planlagt |
| `radarL4` | Radar Array | L4 | Flat fasestyrt plate med flere felt | Ute | 32 × 28 | Hvile, sveip, funn | P3 | Plan + stilforslag | Planlagt |
| `radarL5` | Radar Array | L5 | Segmentkrans med fristilt sensor i midten | Ute | 32 × 28 | Hvile, sveip, funn | P3 | Plan + stilforslag | Planlagt |
| `scannerL1` | Survey Scanner | L1 | Gjenbrukt siktelinse i plateskrot | Ute | 24 × 24 | Søk, lås, analyser | P2 | Stilforslag | Planlagt |
| `scannerL2` | Survey Scanner | L2 | To optiske rør og justeringsskrue | Ute | 24 × 24 | Søk, lås, analyser | P2 | Stilforslag | Planlagt |
| `scannerL3` | Survey Scanner | L3 | Beskyttet linsetrommel med tre filtre | Ute | 24 × 24 | Søk, lås, analyser | P2 | Stilforslag | Planlagt |
| `scannerL4` | Survey Scanner | L4 | Viftende linseblad rundt prismet | Ute | 24 × 24 | Søk, lås, analyser | P3 | Stilforslag | Planlagt |
| `scannerL5` | Survey Scanner | L5 | Tynn lysspalte mellom frie optiske ringer | Ute | 24 × 24 | Søk, lås, analyser | P3 | Stilforslag | Planlagt |
| `commsL1` | Radio Antenna | L1 | Skjev kobbertråd på stag | Ute | 24 × 28 | Send, lytt, svar | P2 | Stilforslag | Planlagt |
| `commsL2` | Radio Antenna | L2 | Kort mast med keramiske ringer | Ute | 24 × 28 | Send, lytt, svar | P2 | Stilforslag | Planlagt |
| `commsL3` | Radio Antenna | L3 | Parabol og mottakerhus | Ute | 24 × 28 | Send, lytt, svar | P2 | Stilforslag | Planlagt |
| `commsL4` | Radio Antenna | L4 | Uttrekkbar dobbelmast med bånd | Ute | 24 × 28 | Send, lytt, svar | P3 | Stilforslag | Planlagt |
| `commsL5` | Radio Antenna | L5 | Delt antenne med lysende signalnode | Ute | 24 × 28 | Send, lytt, svar | P3 | Stilforslag | Planlagt |
| `shipComputerL1` | Ship Computer | L1 | Gulnet bilderør og to løse taster | Pult | 16 × 18 | Av, terminal, spill, jobb | P1 | Stilforslag | Planlagt |
| `shipComputerL2` | Ship Computer | L2 | Fikset tastatur under skrudd skjerm | Pult | 16 × 18 | Av, terminal, spill, jobb | P1 | Stilforslag | Planlagt |
| `shipComputerL3` | Ship Computer | L3 | Robust monitor med integrert tastatur | Pult | 16 × 18 | Av, terminal, spill, jobb | P2 | Stilforslag | Planlagt |
| `shipComputerL4` | Ship Computer | L4 | Tynn delt skjerm og smal leser | Pult | 16 × 18 | Av, terminal, spill, jobb | P3 | Stilforslag | Planlagt |
| `shipComputerL5` | Ship Computer | L5 | Transparent feltplate og lysende kant | Pult | 16 × 18 | Av, terminal, spill, jobb | P3 | Stilforslag | Planlagt |

## Utvinning · 25

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `miningLaserL1` | Mining Laser | L1 | Brukt industrilinse i kort rørramme | Ute | 32 × 20 | Søk, treff, kjøl | P1 | Plan + stilforslag | Planlagt |
| `miningLaserL2` | Mining Laser | L2 | Kjøleslange og beskyttet optikk | Ute | 32 × 20 | Søk, treff, kjøl | P1 | Plan + stilforslag | Planlagt |
| `miningLaserL3` | Mining Laser | L3 | To svære ribber på fast dreiefot | Ute | 32 × 20 | Søk, treff, kjøl | P2 | Plan + stilforslag | Planlagt |
| `miningLaserL4` | Mining Laser | L4 | Fokuskrans med tre bevegelige filtre | Ute | 32 × 20 | Søk, treff, kjøl | P3 | Plan + stilforslag | Planlagt |
| `miningLaserL5` | Mining Laser | L5 | Smal spalte med svevende prisme | Ute | 32 × 20 | Søk, treff, kjøl | P3 | Plan + stilforslag | Planlagt |
| `miningRigL1` | Mining Rig | L1 | Kjededrevet vrakbor på skrå stag | Ute | 32 × 40 | Fold, bor, hent, retur | P2 | Plan + stilforslag | Planlagt |
| `miningRigL2` | Mining Rig | L2 | Vinsj, støttebein og byttbar spiss | Ute | 32 × 40 | Fold, bor, hent, retur | P2 | Plan + stilforslag | Planlagt |
| `miningRigL3` | Mining Rig | L3 | Kraftig boretårn på dobbel sleide | Ute | 32 × 40 | Fold, bor, hent, retur | P2 | Plan + stilforslag | Planlagt |
| `miningRigL4` | Mining Rig | L4 | Teleskoparm med prøvekammer | Ute | 32 × 40 | Fold, bor, hent, retur | P3 | Plan + stilforslag | Planlagt |
| `miningRigL5` | Mining Rig | L5 | Kontaktløs mineralkjerne i delt griper | Ute | 32 × 40 | Fold, bor, hent, retur | P3 | Plan + stilforslag | Planlagt |
| `gasCollectorL1` | Gas Collector | L1 | Lappet sekk i ledningsramme | Ute | 32 × 24 | Fold, sug, mett | P3 | Stilforslag | Planlagt |
| `gasCollectorL2` | Gas Collector | L2 | Trakt med netting og to spiler | Ute | 32 × 24 | Fold, sug, mett | P3 | Stilforslag | Planlagt |
| `gasCollectorL3` | Gas Collector | L3 | Rund turbin med lagdelt filter | Ute | 32 × 24 | Fold, sug, mett | P3 | Stilforslag | Planlagt |
| `gasCollectorL4` | Gas Collector | L4 | Fire justerbare inntaksblader | Ute | 32 × 24 | Fold, sug, mett | P3 | Stilforslag | Planlagt |
| `gasCollectorL5` | Gas Collector | L5 | Tynt seil som leder gassen til en ring | Ute | 32 × 24 | Fold, sug, mett | P3 | Stilforslag | Planlagt |
| `stellarHarvesterL1` | Stellar Harvester | L1 | Sotet varmeskjold fra et funn | Ute | 48 × 32 | Skjerm, samle, trekk inn | P3 | Stilforslag | Planlagt |
| `stellarHarvesterL2` | Stellar Harvester | L2 | Loddede speil i sammenføyd krans | Ute | 48 × 32 | Skjerm, samle, trekk inn | P3 | Stilforslag | Planlagt |
| `stellarHarvesterL3` | Stellar Harvester | L3 | Foldbar vifte med doble kjølerør | Ute | 48 × 32 | Skjerm, samle, trekk inn | P3 | Stilforslag | Planlagt |
| `stellarHarvesterL4` | Stellar Harvester | L4 | Delt oval med presise reflekser | Ute | 48 × 32 | Skjerm, samle, trekk inn | P3 | Stilforslag | Planlagt |
| `stellarHarvesterL5` | Stellar Harvester | L5 | Åpen plasmafanger med flytende blader | Ute | 48 × 32 | Skjerm, samle, trekk inn | P3 | Stilforslag | Planlagt |
| `salvageArmL1` | Salvage Arm | L1 | Håndvinsj og krok på krum bom | Ute | 32 × 32 | Rekk, grip, trekk, slipp | P2 | Stilforslag | Planlagt |
| `salvageArmL2` | Salvage Arm | L2 | Kjede og klype med to tenner | Ute | 32 × 32 | Rekk, grip, trekk, slipp | P2 | Stilforslag | Planlagt |
| `salvageArmL3` | Salvage Arm | L3 | Kraftig arm med synlig stempel | Ute | 32 × 32 | Rekk, grip, trekk, slipp | P2 | Stilforslag | Planlagt |
| `salvageArmL4` | Salvage Arm | L4 | Tre ledd og låsbar presisjonsklo | Ute | 32 × 32 | Rekk, grip, trekk, slipp | P3 | Stilforslag | Planlagt |
| `salvageArmL5` | Salvage Arm | L5 | Magnetfelt i delt ringgriper | Ute | 32 × 32 | Rekk, grip, trekk, slipp | P3 | Stilforslag | Planlagt |

## Automasjon · 55

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `robotChargerL1` | Charging Dock | L1 | Startkabler på skrå fotplate | 1 × 1 | 16 × 20 | Fri, lader, ferdig | P2 | Stilforslag | Planlagt |
| `robotChargerL2` | Charging Dock | L2 | Styreskinner og ladestolpe | 1 × 1 | 16 × 20 | Fri, lader, ferdig | P2 | Stilforslag | Planlagt |
| `robotChargerL3` | Charging Dock | L3 | Låsebøyle og to kraftkontakter | 1 × 1 | 16 × 20 | Fri, lader, ferdig | P2 | Stilforslag | Planlagt |
| `robotChargerL4` | Charging Dock | L4 | Slank kontaktløs ladepute | 1 × 1 | 16 × 20 | Fri, lader, ferdig | P3 | Stilforslag | Planlagt |
| `robotChargerL5` | Charging Dock | L5 | Svevende ladebånd rundt lav sokkel | 1 × 1 | 16 × 20 | Fri, lader, ferdig | P3 | Stilforslag | Planlagt |
| `processorL1` | Robot Processor | L1 | Åpent hovedkort med én lånt vifte | 1 × 1 | 16 × 24 | Belastning, kø, full | P2 | Stilforslag | Planlagt |
| `processorL2` | Robot Processor | L2 | Skrujustert kjøleblokk på kretskort | 1 × 1 | 16 × 24 | Belastning, kø, full | P2 | Stilforslag | Planlagt |
| `processorL3` | Robot Processor | L3 | Stabel med like prosessorskuffer | 1 × 1 | 16 × 24 | Belastning, kø, full | P2 | Stilforslag | Planlagt |
| `processorL4` | Robot Processor | L4 | Kjølekanaler rundt tynn brikke | 1 × 1 | 16 × 24 | Belastning, kø, full | P3 | Stilforslag | Planlagt |
| `processorL5` | Robot Processor | L5 | Synlig optisk kjerne i fritt bur | 1 × 1 | 16 × 24 | Belastning, kø, full | P3 | Stilforslag | Planlagt |
| `robotBayL1` | Robotics Workshop | L1 | Kjettingtalje på skjeve bordbein | 2 × 2 | 32 × 34 | Monter, test, åpne | P2 | Stilforslag | Planlagt |
| `robotBayL2` | Robotics Workshop | L2 | Løftesøyle og skrudd ramme | 2 × 2 | 32 × 34 | Monter, test, åpne | P2 | Stilforslag | Planlagt |
| `robotBayL3` | Robotics Workshop | L3 | To faste armer og delebrett | 2 × 2 | 32 × 34 | Monter, test, åpne | P2 | Stilforslag | Planlagt |
| `robotBayL4` | Robotics Workshop | L4 | Prøvering med fire presisjonsledd | 2 × 2 | 32 × 34 | Monter, test, åpne | P3 | Stilforslag | Planlagt |
| `robotBayL5` | Robotics Workshop | L5 | Stille levitasjonsvugge med leddfri ramme | 2 × 2 | 32 × 34 | Monter, test, åpne | P3 | Stilforslag | Planlagt |
| `droneBayL1` | Drone Bay | L1 | Gjenbrukt lastedør med slakk wire | 2 × 1 | 32 × 24 | Lukket, ut, inn, service | P2 | Stilforslag | Planlagt |
| `droneBayL2` | Drone Bay | L2 | Påsveiset skinne og stoppere | 2 × 1 | 32 × 24 | Lukket, ut, inn, service | P2 | Stilforslag | Planlagt |
| `droneBayL3` | Drone Bay | L3 | Rillet dokk med foldbar klaff | 2 × 1 | 32 × 24 | Lukket, ut, inn, service | P2 | Stilforslag | Planlagt |
| `droneBayL4` | Drone Bay | L4 | Teleskopsluse og lyspiler | 2 × 1 | 32 × 24 | Lukket, ut, inn, service | P3 | Stilforslag | Planlagt |
| `droneBayL5` | Drone Bay | L5 | Feltport med fire korte segmenter | 2 × 1 | 32 × 24 | Lukket, ut, inn, service | P3 | Stilforslag | Planlagt |
| `haulBotL1` | Cargo Bot | L1 | Kasse på to hjul med krok | Mobil | 20 × 20 | 4 retninger, tom, last, lad | P2 | Stilforslag | Planlagt |
| `haulBotL2` | Cargo Bot | L2 | Lastebrett med hjemmelaget bøyle | Mobil | 20 × 20 | 4 retninger, tom, last, lad | P2 | Stilforslag | Planlagt |
| `haulBotL3` | Cargo Bot | L3 | Lav beltevogn med gaffel | Mobil | 20 × 20 | 4 retninger, tom, last, lad | P2 | Stilforslag | Planlagt |
| `haulBotL4` | Cargo Bot | L4 | Hjul i fire selvstendige pods | Mobil | 20 × 20 | 4 retninger, tom, last, lad | P3 | Stilforslag | Planlagt |
| `haulBotL5` | Cargo Bot | L5 | Flytende plattform med synlig lastfelt | Mobil | 20 × 20 | 4 retninger, tom, last, lad | P3 | Stilforslag | Planlagt |
| `buildBotL1` | Construction Bot | L1 | Skjev vogn med hengslet verktøy | Mobil | 20 × 24 | 4 retninger, fest, bygg, lad | P2 | Stilforslag | Planlagt |
| `buildBotL2` | Construction Bot | L2 | Boltarm og kasse med nagler | Mobil | 20 × 24 | 4 retninger, fest, bygg, lad | P2 | Stilforslag | Planlagt |
| `buildBotL3` | Construction Bot | L3 | To stålarmer og gul frontplate | Mobil | 20 × 24 | 4 retninger, fest, bygg, lad | P2 | Stilforslag | Planlagt |
| `buildBotL4` | Construction Bot | L4 | Lang teleskoparm med verktøymagasin | Mobil | 20 × 24 | 4 retninger, fest, bygg, lad | P3 | Stilforslag | Planlagt |
| `buildBotL5` | Construction Bot | L5 | Kompakt svever med to frie gripeledd | Mobil | 20 × 24 | 4 retninger, fest, bygg, lad | P3 | Stilforslag | Planlagt |
| `repairBotL1` | Maintenance Bot | L1 | Boks med løs tang og skjev lykt | Mobil | 18 × 20 | 4 retninger, sjekk, reparer | P2 | Stilforslag | Planlagt |
| `repairBotL2` | Maintenance Bot | L2 | Fjærarm og verktøytrommel | Mobil | 18 × 20 | 4 retninger, sjekk, reparer | P2 | Stilforslag | Planlagt |
| `repairBotL3` | Maintenance Bot | L3 | Lav kropp med finjustert griper | Mobil | 18 × 20 | 4 retninger, sjekk, reparer | P2 | Stilforslag | Planlagt |
| `repairBotL4` | Maintenance Bot | L4 | Kameraøye og tre små armer | Mobil | 18 × 20 | 4 retninger, sjekk, reparer | P3 | Stilforslag | Planlagt |
| `repairBotL5` | Maintenance Bot | L5 | Glatt kuppel med løs inspeksjonsring | Mobil | 18 × 20 | 4 retninger, sjekk, reparer | P3 | Stilforslag | Planlagt |
| `researchBotL1` | Lab Bot | L1 | Kamerahus på en skeiv tralle | Mobil | 18 × 22 | 4 retninger, mål, prøv | P3 | Stilforslag | Planlagt |
| `researchBotL2` | Lab Bot | L2 | Glasslinse og prøverør i bøyle | Mobil | 18 × 22 | 4 retninger, mål, prøv | P3 | Stilforslag | Planlagt |
| `researchBotL3` | Lab Bot | L3 | Roterende hode og lukket prøvekurv | Mobil | 18 × 22 | 4 retninger, mål, prøv | P3 | Stilforslag | Planlagt |
| `researchBotL4` | Lab Bot | L4 | To bevegelige optikkarmer | Mobil | 18 × 22 | 4 retninger, mål, prøv | P3 | Stilforslag | Planlagt |
| `researchBotL5` | Lab Bot | L5 | Frittliggende linse over gjennomsiktig kapsel | Mobil | 18 × 22 | 4 retninger, mål, prøv | P3 | Stilforslag | Planlagt |
| `utilityBotL1` | Utility Bot | L1 | Ramme med en skrudd kontakt | Mobil | 20 × 22 | 4 retninger, bytt, bruk | P2 | Stilforslag | Planlagt |
| `utilityBotL2` | Utility Bot | L2 | Stropp for verktøy og dreiefeste | Mobil | 20 × 22 | 4 retninger, bytt, bruk | P2 | Stilforslag | Planlagt |
| `utilityBotL3` | Utility Bot | L3 | Standardisert verktøykrans | Mobil | 20 × 22 | 4 retninger, bytt, bruk | P2 | Stilforslag | Planlagt |
| `utilityBotL4` | Utility Bot | L4 | Tvillingfeste med hurtiglås | Mobil | 20 × 22 | 4 retninger, bytt, bruk | P3 | Stilforslag | Planlagt |
| `utilityBotL5` | Utility Bot | L5 | Formskiftende port rundt mørk kjerne | Mobil | 20 × 22 | 4 retninger, bytt, bruk | P3 | Stilforslag | Planlagt |
| `miningDroneL1` | Mining Drone | L1 | Skrapboks med skjevt bor | Ute | 20 × 20 | Ut, bor, last, retur | P2 | Stilforslag | Planlagt |
| `miningDroneL2` | Mining Drone | L2 | Sammenboltet front og klype | Ute | 20 × 20 | Ut, bor, last, retur | P2 | Stilforslag | Planlagt |
| `miningDroneL3` | Mining Drone | L3 | To små motorer og sentrert bor | Ute | 20 × 20 | Ut, bor, last, retur | P2 | Stilforslag | Planlagt |
| `miningDroneL4` | Mining Drone | L4 | Foldbare borarmer med sortering | Ute | 20 × 20 | Ut, bor, last, retur | P3 | Stilforslag | Planlagt |
| `miningDroneL5` | Mining Drone | L5 | Magnetisk nesering og lydløs finneramme | Ute | 20 × 20 | Ut, bor, last, retur | P3 | Stilforslag | Planlagt |
| `salvageDroneL1` | Salvage Drone | L1 | Skjev klo fra en ødelagt maskin | Ute | 22 × 20 | Ut, plukk, trekk, inn | P2 | Stilforslag | Planlagt |
| `salvageDroneL2` | Salvage Drone | L2 | Kabeltrommel og gripearm | Ute | 22 × 20 | Ut, plukk, trekk, inn | P2 | Stilforslag | Planlagt |
| `salvageDroneL3` | Salvage Drone | L3 | To kraftige ledd rundt en kurv | Ute | 22 × 20 | Ut, plukk, trekk, inn | P2 | Stilforslag | Planlagt |
| `salvageDroneL4` | Salvage Drone | L4 | Smale armer med egen verktøyluke | Ute | 22 × 20 | Ut, plukk, trekk, inn | P3 | Stilforslag | Planlagt |
| `salvageDroneL5` | Salvage Drone | L5 | Liten åpen bue med tre frie gripeledd | Ute | 22 × 20 | Ut, plukk, trekk, inn | P3 | Stilforslag | Planlagt |

## Forskning · 20

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `researchLabL1` | Research Lab | L1 | Lånt lupe og flasker på kasse | 2 × 2 | 32 × 34 | Prøve, les, funn | P3 | Stilforslag | Planlagt |
| `researchLabL2` | Research Lab | L2 | Loddet prøvestativ og enkel skjerm | 2 × 2 | 32 × 34 | Prøve, les, funn | P3 | Stilforslag | Planlagt |
| `researchLabL3` | Research Lab | L3 | Sentrert prøveholder bak glass | 2 × 2 | 32 × 34 | Prøve, les, funn | P3 | Stilforslag | Planlagt |
| `researchLabL4` | Research Lab | L4 | Bevegelig linsevogn og tre sonder | 2 × 2 | 32 × 34 | Prøve, les, funn | P3 | Stilforslag | Planlagt |
| `researchLabL5` | Research Lab | L5 | Prøve holdt i et delt optisk felt | 2 × 2 | 32 × 34 | Prøve, les, funn | P3 | Stilforslag | Planlagt |
| `analyzerL1` | Alien Analyzer | L1 | Gjenvunnet sensor på bøyd plate | 1 × 1 | 16 × 22 | Ukjent, søk, tydet | P3 | Stilforslag | Planlagt |
| `analyzerL2` | Alien Analyzer | L2 | Prøveholder og kabel til lampe | 1 × 1 | 16 × 22 | Ukjent, søk, tydet | P3 | Stilforslag | Planlagt |
| `analyzerL3` | Alien Analyzer | L3 | Kapsel med skanner i taket | 1 × 1 | 16 × 22 | Ukjent, søk, tydet | P3 | Stilforslag | Planlagt |
| `analyzerL4` | Alien Analyzer | L4 | Fokusprisme med skiftbare filtre | 1 × 1 | 16 × 22 | Ukjent, søk, tydet | P3 | Stilforslag | Planlagt |
| `analyzerL5` | Alien Analyzer | L5 | Fremmed tegn projisert i åpent prisme | 1 × 1 | 16 × 22 | Ukjent, søk, tydet | P3 | Stilforslag | Planlagt |
| `archiveL1` | Data Archive | L1 | Bunt gamle disker med etiketter | Vegg | 24 × 24 | Tom, skriv, les, lås | P3 | Stilforslag | Planlagt |
| `archiveL2` | Data Archive | L2 | Omkoblet leser i trehylle | Vegg | 24 × 24 | Tom, skriv, les, lås | P3 | Stilforslag | Planlagt |
| `archiveL3` | Data Archive | L3 | Loddrette databanker i skap | Vegg | 24 × 24 | Tom, skriv, les, lås | P3 | Stilforslag | Planlagt |
| `archiveL4` | Data Archive | L4 | Optisk kassett med lysleder | Vegg | 24 × 24 | Tom, skriv, les, lås | P3 | Stilforslag | Planlagt |
| `archiveL5` | Data Archive | L5 | Liten arkivkrystall i lukket linse | Vegg | 24 × 24 | Tom, skriv, les, lås | P3 | Stilforslag | Planlagt |
| `relicExtractorL1` | Relic Extractor | L1 | Vrakspole bundet over en skål | 2 × 2 | 32 × 34 | Fest, les, skill, stopp | P3 | Stilforslag | Planlagt |
| `relicExtractorL2` | Relic Extractor | L2 | Boltet arm med gammelt filter | 2 × 2 | 32 × 34 | Fest, les, skill, stopp | P3 | Stilforslag | Planlagt |
| `relicExtractorL3` | Relic Extractor | L3 | To støpte kjever rundt relikvien | 2 × 2 | 32 × 34 | Fest, les, skill, stopp | P3 | Stilforslag | Planlagt |
| `relicExtractorL4` | Relic Extractor | L4 | Skjermede segmenter med prøveglass | 2 × 2 | 32 × 34 | Fest, les, skill, stopp | P3 | Stilforslag | Planlagt |
| `relicExtractorL5` | Relic Extractor | L5 | Relikvie og kraft delt i to flytende baner | 2 × 2 | 32 × 34 | Fest, les, skill, stopp | P3 | Stilforslag | Planlagt |

## Drakt og verktøy · 45

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `suitL1` | EVA Suit | L1 | Lappet trykkdrakt og ulike støvler | Bæres | 24 × 32 | 4 retninger, gå, hvil, bruk | P1 | Plan + stilforslag | Planlagt |
| `suitL2` | EVA Suit | L2 | Sydde forsterkninger og ny brystlås | Bæres | 24 × 32 | 4 retninger, gå, hvil, bruk | P1 | Plan + stilforslag | Planlagt |
| `suitL3` | EVA Suit | L3 | Tydelige skulderplater og hanskemansjett | Bæres | 24 × 32 | 4 retninger, gå, hvil, bruk | P2 | Plan + stilforslag | Planlagt |
| `suitL4` | EVA Suit | L4 | Lave tetninger og leddede tekstilfelt | Bæres | 24 × 32 | 4 retninger, gå, hvil, bruk | P3 | Plan + stilforslag | Planlagt |
| `suitL5` | EVA Suit | L5 | Formsydd skall og mørke fleksible ledd | Bæres | 24 × 32 | 4 retninger, gå, hvil, bruk | P3 | Plan + stilforslag | Planlagt |
| `helmetL1` | EVA Helmet | L1 | Ripete glass og skrudd krage | Bæres | 24 × 32 | 4 retninger, åpen, lukket | P1 | Stilforslag | Planlagt |
| `helmetL2` | EVA Helmet | L2 | Gummilist og løs sidelykt | Bæres | 24 × 32 | 4 retninger, åpen, lukket | P1 | Stilforslag | Planlagt |
| `helmetL3` | EVA Helmet | L3 | Rundt visir med to låser | Bæres | 24 × 32 | 4 retninger, åpen, lukket | P2 | Stilforslag | Planlagt |
| `helmetL4` | EVA Helmet | L4 | Bredt visir med smalt grensesnitt | Bæres | 24 × 32 | 4 retninger, åpen, lukket | P3 | Stilforslag | Planlagt |
| `helmetL5` | EVA Helmet | L5 | Hel buet glasskuppel med innfelt visning | Bæres | 24 × 32 | 4 retninger, åpen, lukket | P3 | Stilforslag | Planlagt |
| `suitPackL1` | EVA Pack | L1 | To ulike flasker med stropper | Bæres | 24 × 32 | 4 retninger, reserve, lav | P1 | Stilforslag | Planlagt |
| `suitPackL2` | EVA Pack | L2 | Dobbeltank og klokkemåler | Bæres | 24 × 32 | 4 retninger, reserve, lav | P1 | Stilforslag | Planlagt |
| `suitPackL3` | EVA Pack | L3 | Rektangulær ryggkapsel og slange | Bæres | 24 × 32 | 4 retninger, reserve, lav | P2 | Stilforslag | Planlagt |
| `suitPackL4` | EVA Pack | L4 | Kort modul med delte sidekamre | Bæres | 24 × 32 | 4 retninger, reserve, lav | P3 | Stilforslag | Planlagt |
| `suitPackL5` | EVA Pack | L5 | Tynn selvlysende ryggsøyle | Bæres | 24 × 32 | 4 retninger, reserve, lav | P3 | Stilforslag | Planlagt |
| `workLightL1` | Portable Light | L1 | Skjev lyspære i gitter | Bæres | 12 × 10 | Av, på, drei | P0 | Stilforslag | Planlagt |
| `workLightL2` | Portable Light | L2 | Hjemmelaget håndtak og reflektor | Bæres | 12 × 10 | Av, på, drei | P1 | Stilforslag | Planlagt |
| `workLightL3` | Portable Light | L3 | Arbeidslykt med gummiring | Bæres | 12 × 10 | Av, på, drei | P2 | Stilforslag | Planlagt |
| `workLightL4` | Portable Light | L4 | Kort vinkellykt med dobbeltglass | Bæres | 12 × 10 | Av, på, drei | P3 | Stilforslag | Planlagt |
| `workLightL5` | Portable Light | L5 | Liten kontaktfri lysbrikke i bøyle | Bæres | 12 × 10 | Av, på, drei | P3 | Stilforslag | Planlagt |
| `buildToolL1` | Assembly Tool | L1 | Skrutrekker med teipet skaft | Bæres | 16 × 12 | Ro, grip, fest | P1 | Plan + stilforslag | Planlagt |
| `buildToolL2` | Assembly Tool | L2 | Skrallenøkkel med skiftbart hode | Bæres | 16 × 12 | Ro, grip, fest | P1 | Plan + stilforslag | Planlagt |
| `buildToolL3` | Assembly Tool | L3 | Kraftig batteridrevet montørhåndtak | Bæres | 16 × 12 | Ro, grip, fest | P2 | Plan + stilforslag | Planlagt |
| `buildToolL4` | Assembly Tool | L4 | Dreibart grep med liten mater | Bæres | 16 × 12 | Ro, grip, fest | P3 | Plan + stilforslag | Planlagt |
| `buildToolL5` | Assembly Tool | L5 | Delt induksjonsgaffel med berøringsfelt | Bæres | 16 × 12 | Ro, grip, fest | P3 | Plan + stilforslag | Planlagt |
| `repairToolL1` | Repair Tool | L1 | Rustnøkkel med lappet grep | Bæres | 16 × 12 | Ro, mål, rett | P1 | Plan + stilforslag | Planlagt |
| `repairToolL2` | Repair Tool | L2 | Justerbar kjeft og låsering | Bæres | 16 × 12 | Ro, mål, rett | P1 | Plan + stilforslag | Planlagt |
| `repairToolL3` | Repair Tool | L3 | Kort momentnøkkel med måleur | Bæres | 16 × 12 | Ro, mål, rett | P2 | Plan + stilforslag | Planlagt |
| `repairToolL4` | Repair Tool | L4 | Kalibrert hode med prøveledning | Bæres | 16 × 12 | Ro, mål, rett | P3 | Plan + stilforslag | Planlagt |
| `repairToolL5` | Repair Tool | L5 | Todelt diagnosepinsett med lysgap | Bæres | 16 × 12 | Ro, mål, rett | P3 | Plan + stilforslag | Planlagt |
| `miningToolL1` | Sampling Tool | L1 | Skjevt prøvespyd av avkapp | Bæres | 16 × 12 | Ro, bor, prøve | P2 | Plan + stilforslag | Planlagt |
| `miningToolL2` | Sampling Tool | L2 | Tannspiss og prøvekopp | Bæres | 16 × 12 | Ro, bor, prøve | P2 | Plan + stilforslag | Planlagt |
| `miningToolL3` | Sampling Tool | L3 | Batteridrevet prøvebor | Bæres | 16 × 12 | Ro, bor, prøve | P2 | Plan + stilforslag | Planlagt |
| `miningToolL4` | Sampling Tool | L4 | Isolert kjernehenter | Bæres | 16 × 12 | Ro, bor, prøve | P3 | Plan + stilforslag | Planlagt |
| `miningToolL5` | Sampling Tool | L5 | Minifelt rundt flytende prøve | Bæres | 16 × 12 | Ro, bor, prøve | P3 | Plan + stilforslag | Planlagt |
| `handScannerL1` | Hand Scanner | L1 | Analog viser på gjenbrukt brett | Bæres | 12 × 12 | Ro, søk, funn | P3 | Plan + stilforslag | Planlagt |
| `handScannerL2` | Hand Scanner | L2 | Liten mottaker med bøyd antenne | Bæres | 12 × 12 | Ro, søk, funn | P3 | Plan + stilforslag | Planlagt |
| `handScannerL3` | Hand Scanner | L3 | Robust håndskjerm med fire knapper | Bæres | 12 × 12 | Ro, søk, funn | P3 | Plan + stilforslag | Planlagt |
| `handScannerL4` | Hand Scanner | L4 | Tynn avleser med optisk stripe | Bæres | 12 × 12 | Ro, søk, funn | P3 | Plan + stilforslag | Planlagt |
| `handScannerL5` | Hand Scanner | L5 | Gjennomsiktig spektralplate | Bæres | 12 × 12 | Ro, søk, funn | P3 | Plan + stilforslag | Planlagt |
| `cargoPackL1` | Cargo Harness | L1 | Knyttet lerretssekk over skuldra | Bæres | 24 × 32 | 4 retninger, tom, full | P1 | Stilforslag | Planlagt |
| `cargoPackL2` | Cargo Harness | L2 | Skinnremmer og kort bærestang | Bæres | 24 × 32 | 4 retninger, tom, full | P1 | Stilforslag | Planlagt |
| `cargoPackL3` | Cargo Harness | L3 | Stiv bæreramme og klips | Bæres | 24 × 32 | 4 retninger, tom, full | P2 | Stilforslag | Planlagt |
| `cargoPackL4` | Cargo Harness | L4 | Leddet avlasting langs ryggen | Bæres | 24 × 32 | 4 retninger, tom, full | P3 | Stilforslag | Planlagt |
| `cargoPackL5` | Cargo Harness | L5 | Lav profil med svevende lastkrybbe | Bæres | 24 × 32 | 4 retninger, tom, full | P3 | Stilforslag | Planlagt |

## Lugar og kjøkken · 50

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `bedL1` | Bunk | L1 | Hengekøye på rør med lappet teppe | 1 × 2 | 16 × 36 | Tom, i bruk, redd opp | P0 | Stilforslag | Planlagt |
| `bedL2` | Bunk | L2 | Sveiset feltseng og ullpute | 1 × 2 | 16 × 36 | Tom, i bruk, redd opp | P1 | Stilforslag | Planlagt |
| `bedL3` | Bunk | L3 | Smal køye med fotkasse | 1 × 2 | 16 × 36 | Tom, i bruk, redd opp | P2 | Stilforslag | Planlagt |
| `bedL4` | Bunk | L4 | Veggkøye med skjermet leselys | 1 × 2 | 16 × 36 | Tom, i bruk, redd opp | P3 | Stilforslag | Planlagt |
| `bedL5` | Bunk | L5 | Stille sovekapsel med samme lappeteppe | 1 × 2 | 16 × 36 | Tom, i bruk, redd opp | P3 | Stilforslag | Planlagt |
| `coffeeMachineL1` | Coffee Maker | L1 | Bulkete kjele på keramisk varmeplate | Benk | 16 × 18 | Av, brygg, damp, klar | P1 | Stilforslag | Planlagt |
| `coffeeMachineL2` | Coffee Maker | L2 | Trakt på sveivet arm med lekk pakning | Benk | 16 × 18 | Av, brygg, damp, klar | P1 | Stilforslag | Planlagt |
| `coffeeMachineL3` | Coffee Maker | L3 | Kvern og tykk bryggetut | Benk | 16 × 18 | Av, brygg, damp, klar | P2 | Stilforslag | Planlagt |
| `coffeeMachineL4` | Coffee Maker | L4 | Presisjonspumpe og lite målevindu | Benk | 16 × 18 | Av, brygg, damp, klar | P3 | Stilforslag | Planlagt |
| `coffeeMachineL5` | Coffee Maker | L5 | Stille keramisk bryggebue over den gamle koppen | Benk | 16 × 18 | Av, brygg, damp, klar | P3 | Stilforslag | Planlagt |
| `stoveL1` | Galley Stove | L1 | Løs plate på metallkasse | 1 × 1 | 16 × 18 | Kald, varm, kok | P2 | Stilforslag | Planlagt |
| `stoveL2` | Galley Stove | L2 | To ringer i skrudd ramme | 1 × 1 | 16 × 18 | Kald, varm, kok | P2 | Stilforslag | Planlagt |
| `stoveL3` | Galley Stove | L3 | Kompakt komfyr med ovnsdør | 1 × 1 | 16 × 18 | Kald, varm, kok | P2 | Stilforslag | Planlagt |
| `stoveL4` | Galley Stove | L4 | Ripefast induksjonstopp med kant | 1 × 1 | 16 × 18 | Kald, varm, kok | P3 | Stilforslag | Planlagt |
| `stoveL5` | Galley Stove | L5 | Innfelt feltkoker med løftet gryte | 1 × 1 | 16 × 18 | Kald, varm, kok | P3 | Stilforslag | Planlagt |
| `coolerL1` | Food Cooler | L1 | Kjølekasse med hjemmelaget pakning | 1 × 1 | 16 × 24 | Åpen, lukket, kjøl | P2 | Stilforslag | Planlagt |
| `coolerL2` | Food Cooler | L2 | Kabelbundet miniskap | 1 × 1 | 16 × 24 | Åpen, lukket, kjøl | P2 | Stilforslag | Planlagt |
| `coolerL3` | Food Cooler | L3 | Ribbet skap med magnetsmekk | 1 × 1 | 16 × 24 | Åpen, lukket, kjøl | P2 | Stilforslag | Planlagt |
| `coolerL4` | Food Cooler | L4 | To isolerte uttrekksskuffer | 1 × 1 | 16 × 24 | Åpen, lukket, kjøl | P3 | Stilforslag | Planlagt |
| `coolerL5` | Food Cooler | L5 | Temperaturcelle med gjennomsiktig front | 1 × 1 | 16 × 24 | Åpen, lukket, kjøl | P3 | Stilforslag | Planlagt |
| `sinkL1` | Galley Sink | L1 | Knekt spannkant og drikkeslange | 1 × 1 | 16 × 20 | Tørr, renn, skyll | P2 | Stilforslag | Planlagt |
| `sinkL2` | Galley Sink | L2 | Vaskekum med skrukran | 1 × 1 | 16 × 20 | Tørr, renn, skyll | P2 | Stilforslag | Planlagt |
| `sinkL3` | Galley Sink | L3 | Nedfelt stålkum i arbeidsplate | 1 × 1 | 16 × 20 | Tørr, renn, skyll | P2 | Stilforslag | Planlagt |
| `sinkL4` | Galley Sink | L4 | Inntrukket blandebatteri og filter | 1 × 1 | 16 × 20 | Tørr, renn, skyll | P3 | Stilforslag | Planlagt |
| `sinkL5` | Galley Sink | L5 | Formstøpt steinkum med berøringsfri tut | 1 × 1 | 16 × 20 | Tørr, renn, skyll | P3 | Stilforslag | Planlagt |
| `gardenL1` | Grow Bed | L1 | Hermetikkbokser i gammel vannrenne | 2 × 1 | 32 × 22 | Frø, spire, blad, høst | P2 | Stilforslag | Planlagt |
| `gardenL2` | Grow Bed | L2 | Trekasse med improvisert veke | 2 × 1 | 32 × 22 | Frø, spire, blad, høst | P2 | Stilforslag | Planlagt |
| `gardenL3` | Grow Bed | L3 | To vannkar og bøyler for vekstlys | 2 × 1 | 32 × 22 | Frø, spire, blad, høst | P2 | Stilforslag | Planlagt |
| `gardenL4` | Grow Bed | L4 | Lukket dryppsystem og klar hette | 2 × 1 | 32 × 22 | Frø, spire, blad, høst | P3 | Stilforslag | Planlagt |
| `gardenL5` | Grow Bed | L5 | Aeroponisk vekstmodul med synlige røtter | 2 × 1 | 32 × 22 | Frø, spire, blad, høst | P3 | Stilforslag | Planlagt |
| `toiletL1` | Toilet | L1 | Gjenbrukt skål med enkel fotpumpe | 1 × 1 | 16 × 22 | Lokk, i bruk, skyll | P2 | Stilforslag | Planlagt |
| `toiletL2` | Toilet | L2 | Bøyler og synlig slangeskjøt | 1 × 1 | 16 × 22 | Lokk, i bruk, skyll | P2 | Stilforslag | Planlagt |
| `toiletL3` | Toilet | L3 | Hel sokkel med tank | 1 × 1 | 16 × 22 | Lokk, i bruk, skyll | P2 | Stilforslag | Planlagt |
| `toiletL4` | Toilet | L4 | Kompakt vegghengt sete | 1 × 1 | 16 × 22 | Lokk, i bruk, skyll | P3 | Stilforslag | Planlagt |
| `toiletL5` | Toilet | L5 | Sømløs kapsel med innfellbart lokk | 1 × 1 | 16 × 22 | Lokk, i bruk, skyll | P3 | Stilforslag | Planlagt |
| `showerL1` | Shower | L1 | Dusjpose og lappet forheng | 1 × 1 | 16 × 32 | Åpen, lukket, damp | P2 | Stilforslag | Planlagt |
| `showerL2` | Shower | L2 | Rørstativ med gummimatte | 1 × 1 | 16 × 32 | Åpen, lukket, damp | P2 | Stilforslag | Planlagt |
| `showerL3` | Shower | L3 | Metallkabinett med skyvedør | 1 × 1 | 16 × 32 | Åpen, lukket, damp | P2 | Stilforslag | Planlagt |
| `showerL4` | Shower | L4 | Lukket resirkulerende dusj | 1 × 1 | 16 × 32 | Åpen, lukket, damp | P3 | Stilforslag | Planlagt |
| `showerL5` | Shower | L5 | Tynn slett duggkabin med lysspalte | 1 × 1 | 16 × 32 | Åpen, lukket, damp | P3 | Stilforslag | Planlagt |
| `televisionL1` | Television | L1 | Kassert bilderør på vinkeljern | Vegg | 32 × 20 | Av, snø, kanal, pause | P2 | Stilforslag | Planlagt |
| `televisionL2` | Television | L2 | Platehus med skiftet antenne | Vegg | 32 × 20 | Av, snø, kanal, pause | P2 | Stilforslag | Planlagt |
| `televisionL3` | Television | L3 | Vegghengt bredskjerm i metall | Vegg | 32 × 20 | Av, snø, kanal, pause | P2 | Stilforslag | Planlagt |
| `televisionL4` | Television | L4 | Tynn film med skjult mottaker | Vegg | 32 × 20 | Av, snø, kanal, pause | P3 | Stilforslag | Planlagt |
| `televisionL5` | Television | L5 | Rammeløst lysfelt i veggnisjen | Vegg | 32 × 20 | Av, snø, kanal, pause | P3 | Stilforslag | Planlagt |
| `stereoL1` | Music Player | L1 | Løs høyttaler i boks | Hylle | 16 × 12 | Av, spill, pause | P2 | Stilforslag | Planlagt |
| `stereoL2` | Music Player | L2 | Kassettspiller med ulike knapper | Hylle | 16 × 12 | Av, spill, pause | P2 | Stilforslag | Planlagt |
| `stereoL3` | Music Player | L3 | To små membraner og diskspiller | Hylle | 16 × 12 | Av, spill, pause | P2 | Stilforslag | Planlagt |
| `stereoL4` | Music Player | L4 | Delt lydplanke med lyspunkt | Hylle | 16 × 12 | Av, spill, pause | P3 | Stilforslag | Planlagt |
| `stereoL5` | Music Player | L5 | Retningsstyrt sirkulær membran | Hylle | 16 × 12 | Av, spill, pause | P3 | Stilforslag | Planlagt |

## Skrog og interiør · 35

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `wallL1` | Hull Wall | L1 | Ulike påsveisede plater rundt ubrutt bjelke | Kant | 16 × 16 | 4 retninger, lang, kort | P0 | Stilforslag | Planlagt |
| `wallL2` | Hull Wall | L2 | Naglet belte med synlige skjøtestykker | Kant | 16 × 16 | 4 retninger, lang, kort | P1 | Stilforslag | Planlagt |
| `wallL3` | Hull Wall | L3 | Hele bjelker, spor og kabelkanal | Kant | 16 × 16 | 4 retninger, lang, kort | P2 | Stilforslag | Planlagt |
| `wallL4` | Hull Wall | L4 | Tett kompositt med smal servicefuge | Kant | 16 × 16 | 4 retninger, lang, kort | P3 | Stilforslag | Planlagt |
| `wallL5` | Hull Wall | L5 | Sammenhengende keramisk hud med bevart kobberlinje | Kant | 16 × 16 | 4 retninger, lang, kort | P3 | Stilforslag | Planlagt |
| `cornerL1` | Hull Corner | L1 | Banket skråplate med skjev, naglet lapp | Kant | 32 × 32 | 4 ytre, 4 indre | P0 | Stilforslag | Planlagt |
| `cornerL2` | Hull Corner | L2 | Dobbel plate med separat hjørnesko | Kant | 32 × 32 | 4 ytre, 4 indre | P1 | Stilforslag | Planlagt |
| `cornerL3` | Hull Corner | L3 | Fasettert støpestykke i tre lag | Kant | 32 × 32 | 4 ytre, 4 indre | P2 | Stilforslag | Planlagt |
| `cornerL4` | Hull Corner | L4 | Skjulte bolter og avrundet innerspor | Kant | 32 × 32 | 4 ytre, 4 indre | P3 | Stilforslag | Planlagt |
| `cornerL5` | Hull Corner | L5 | Sømløs fasett med tynn innfelt bue | Kant | 32 × 32 | 4 ytre, 4 indre | P3 | Stilforslag | Planlagt |
| `deckL1` | Deck Plate | L1 | Ulike brukte plater med slitte skruehoder | 1 × 1 | 16 × 16 | Kant, midt, skift, slitasje | P0 | Stilforslag | Planlagt |
| `deckL2` | Deck Plate | L2 | Rettede plater og sveis langs kanten | 1 × 1 | 16 × 16 | Kant, midt, skift, slitasje | P1 | Stilforslag | Planlagt |
| `deckL3` | Deck Plate | L3 | Jevn stålkassett med innfelt fuge | 1 × 1 | 16 × 16 | Kant, midt, skift, slitasje | P2 | Stilforslag | Planlagt |
| `deckL4` | Deck Plate | L4 | Støydempet flate med skjulte fester | 1 × 1 | 16 × 16 | Kant, midt, skift, slitasje | P3 | Stilforslag | Planlagt |
| `deckL5` | Deck Plate | L5 | Mørk kompositt med kort ravfarget ledekant | 1 × 1 | 16 × 16 | Kant, midt, skift, slitasje | P3 | Stilforslag | Planlagt |
| `doorL1` | Sliding Hatch | L1 | Tung skjøtt luke med håndhjul | 1 × 1 | 16 × 16 | 2 akser, åpen, lukket, 4 mellomsteg | P0 | Stilforslag | Planlagt |
| `doorL2` | Sliding Hatch | L2 | Tykk skinne og ettermontert motor | 1 × 1 | 16 × 16 | 2 akser, åpen, lukket, 4 mellomsteg | P1 | Stilforslag | Planlagt |
| `doorL3` | Sliding Hatch | L3 | Todelt skyvedør med stålramme | 1 × 1 | 16 × 16 | 2 akser, åpen, lukket, 4 mellomsteg | P2 | Stilforslag | Planlagt |
| `doorL4` | Sliding Hatch | L4 | Lavprofil karm og jevne lameller | 1 × 1 | 16 × 16 | 2 akser, åpen, lukket, 4 mellomsteg | P3 | Stilforslag | Planlagt |
| `doorL5` | Sliding Hatch | L5 | Delt skott som trekker seg helt inn i veggen | 1 × 1 | 16 × 16 | 2 akser, åpen, lukket, 4 mellomsteg | P3 | Stilforslag | Planlagt |
| `wallLampL1` | Wall Light | L1 | Røykfarget pære bak bøyd tråd | Vegg | 8 × 12 | Av, på, flakk | P0 | Stilforslag | Planlagt |
| `wallLampL2` | Wall Light | L2 | Skrudd messingbur med klart glass | Vegg | 8 × 12 | Av, på, flakk | P1 | Stilforslag | Planlagt |
| `wallLampL3` | Wall Light | L3 | Innfelt lyslist med endehetter | Vegg | 8 × 12 | Av, på, flakk | P2 | Stilforslag | Planlagt |
| `wallLampL4` | Wall Light | L4 | Dreibar armatur i smal nisje | Vegg | 8 × 12 | Av, på, flakk | P3 | Stilforslag | Planlagt |
| `wallLampL5` | Wall Light | L5 | Presis, blendingsfri lysåpning i skjøten | Vegg | 8 × 12 | Av, på, flakk | P3 | Stilforslag | Planlagt |
| `ventL1` | Ventilation | L1 | Bøyd rist og ujevn vifte | Vegg | 16 × 12 | Stopp, sakte, fort | P1 | Stilforslag | Planlagt |
| `ventL2` | Ventilation | L2 | Påskrudd ramme og rettede spiler | Vegg | 16 × 12 | Stopp, sakte, fort | P1 | Stilforslag | Planlagt |
| `ventL3` | Ventilation | L3 | Firkantet vifte med filterkant | Vegg | 16 × 12 | Stopp, sakte, fort | P2 | Stilforslag | Planlagt |
| `ventL4` | Ventilation | L4 | Stille spalter med innsats | Vegg | 16 × 12 | Stopp, sakte, fort | P3 | Stilforslag | Planlagt |
| `ventL5` | Ventilation | L5 | Selvregulerende cellemembran | Vegg | 16 × 12 | Stopp, sakte, fort | P3 | Stilforslag | Planlagt |
| `pipeL1` | Utility Pipe | L1 | Ulike kobberrør og lappet kobling | Kant | 16 × 16 | Linje, bøy, gren, ventil | P1 | Stilforslag | Planlagt |
| `pipeL2` | Utility Pipe | L2 | Tydelige skjøtemuffer med messingbånd | Kant | 16 × 16 | Linje, bøy, gren, ventil | P1 | Stilforslag | Planlagt |
| `pipeL3` | Utility Pipe | L3 | Standardiserte ventiler og klammer | Kant | 16 × 16 | Linje, bøy, gren, ventil | P2 | Stilforslag | Planlagt |
| `pipeL4` | Utility Pipe | L4 | Doble isolerte føringer i skinne | Kant | 16 × 16 | Linje, bøy, gren, ventil | P3 | Stilforslag | Planlagt |
| `pipeL5` | Utility Pipe | L5 | Innfelt kanal med lite inspeksjonsglass | Kant | 16 × 16 | Linje, bøy, gren, ventil | P3 | Stilforslag | Planlagt |

## Cockpitdeler · 14

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `frontPane` | Windshield | – | Bredt frontglass med inntrukket ramme og utsyn til ekte romlag. | – | 64 × 20 | Åpen glassmaske, refleks | P0 | Kompakt | Planlagt |
| `sidePaneLeft` | Port Window | – | Venstre skråvindu med kraftig stolpe og matt gummilist. | – | 20 × 22 | Glass, list, glimt | P0 | Kompakt | Planlagt |
| `sidePaneRight` | Starboard Window | – | Høyre skråvindu med egen slagskygge og synlig innside. | – | 20 × 22 | Glass, list, glimt | P0 | Kompakt | Planlagt |
| `noseBeam` | Nose Beam | – | Saml vinduene bak en kort fasettert nesebjelke. La sidevangene gli over i veggen. | – | 112 × 32 | 4 utsider | P0 | Kompakt | Planlagt |
| `nosePatch` | Crescent Patch | – | Halvmåneformet bulk rett under glasset. Behold samme merke gjennom alle nivåer. | – | 8 × 5 | Bulk eller reparert messing | P0 | Kompakt | Planlagt |
| `yoke` | Flight Yoke | – | Mørkt styregrep med slitte gummihåndtak, plassert foran stolen. | – | 14 × 9 | Midt, venstre, høyre | P0 | Kompakt | Planlagt |
| `crts` | Instrument CRTs | – | Grønne radarkurver på sotet glass med egen av-tilstand. | – | 12 × 8 | Av og 4 lystrinn | P0 | Kompakt | Planlagt |
| `flightSideLocker` | Side Locker | – | Skuffeseksjon mot yttervegg med plante, blikkopp og hengende klut. | – | 16 × 22 | Lukket og på gløtt | P0 | Kompakt | Planlagt |
| `seatBase` | Seat Rail | – | Kort trinn med skinne under pilotsetet. Hold markeringen på dekket. | – | 24 × 12 | Ute, i bruk | P0 | Kompakt | Planlagt |
| `tornMat` | Pilot Mat | – | Frynsete rustrødt teppe med slitt hjørne og spor etter setefoten. | – | 32 × 24 | Under stolen | P0 | Kompakt | Planlagt |
| `pilotFront` | Seat Foreground | – | Skill rygg og armstøtter fra sitteflaten. Dekk kroppen, behold hender på styret. | – | 30 × 34 | L1–L5, eget forgrunnslag | P0 | Kompakt | Planlagt |
| `shutter` | Window Shutter | – | Skjerm som lukker utsynet når fronten flyttes. | – | 64 × 20 | Lukket, halv, åpen | P0 | Kompakt | Planlagt |
| `noseAdapter` | Bow Adapter | – | Den gamle nesekanten blir en gjennomgang ved utvidelse. | – | 48 × 16 | Tett, ny dør, ferdig | P0 | Kompakt | Planlagt |
| `consoleNote` | Taped Note | – | Skjev gul huskelapp ved en av skjermene. | – | 5 × 5 | 2 fasonger | P0 | Kompakt | Planlagt |

## Veggdetaljer · 18

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `hullSplice` | Hull Splice | – | Dobbel lask dekker overgangen mellom to nivåer i metallet. | – | 16 × 16 | 4 sider | P0 | Kompakt | Planlagt |
| `hullLip` | Inner Lip | – | Innvendig mørkt trinn, lys kant opp mot den bærende veggen. | – | 16 × 8 | 4 sider | P0 | Kompakt | Planlagt |
| `hullRib` | Reinforcement Rib | – | Kort bøyle over veggen med to låser. Varier avstand mellom ribbene. | – | 10 × 16 | 2 akser | P0 | Kompakt | Planlagt |
| `hullPlate` | Hull Repair | – | Skjev, litt lysere lapp med fire nagler på en slitt skjøt. | – | 12 × 12 | 3 størrelser | P0 | Kompakt | Planlagt |
| `hullClip` | Cable Clip | – | Messingbånd med to bolter. Fest kobberrør før og etter vinkelen. | – | 6 × 5 | 2 akser | P0 | Kompakt | Planlagt |
| `hullScuff` | Metal Scuffs | – | Brudd i lakken på utstikkende skråkant. | – | 10 × 6 | 3 varianter | P0 | Kompakt | Planlagt |
| `hullSeam` | Old Weld | – | Stump, uregelmessig sveisesøm med mørk varmerand. | – | 16 × 6 | 2 akser | P0 | Kompakt | Planlagt |
| `hatchRecess` | Hatch Recess | – | Trekk kabelen inn bak dørkarmen med kort endestykke. | – | 16 × 16 | 4 ender | P0 | Kompakt | Planlagt |
| `hatchThreshold` | Door Threshold | – | Lav rist og slitt felt rett under passasjen. | – | 16 × 16 | Åpen og stengt, 2 akser | P0 | Kompakt | Planlagt |
| `hatchWide` | Wide Hatch | – | To ruter bred overgang der last og astronaut skal møtes. | – | 32 × 16 | 2 akser, 6 bilder per akse | P0 | Kompakt | Planlagt |
| `wallCap` | Beam End | – | Tett ende på et kort veggstykke ved dør eller nisje. | – | 16 × 16 | 4 retninger | P0 | Kompakt | Planlagt |
| `wallT` | T Junction | – | Ett felles knutepunkt der en skillevegg treffer en annen vegg. | – | 16 × 16 | 4 retninger | P0 | Kompakt | Planlagt |
| `wallCross` | Cross Junction | – | En sentral toppplate, ingen doble hjørner over hverandre. | – | 16 × 16 | 1 kryss | P0 | Kompakt | Planlagt |
| `divider` | Interior Bulkhead | – | Delt innervegg med separate lysflater på hver side. | – | 16 × 16 | 2 akser | P0 | Kompakt | Planlagt |
| `hullMix` | Level Transition | – | Kort nøytral skjøt fra eldre plater til ny legering ved utvidelse. | – | 16 × 16 | 2 akser | P0 | Kompakt | Planlagt |
| `deckHeat` | Scorched Plate | – | Sot med varm metallkant nær tappetuten. | – | 16 × 16 | Lett, kraftig | P0 | Kompakt | Planlagt |
| `deckTrail` | Worn Path | – | To svake, matte gangspor ved terskler og arbeidsside. | – | 16 × 16 | Rett, sving, stopp | P0 | Kompakt | Planlagt |
| `workStripe` | Safety Paint | – | Avbrutt okergul skråmerking foran maskiner. | – | 32 × 6 | Slitt, nymalt | P0 | Kompakt | Planlagt |

## Veggmoduler · 8

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `beamN` | Hull Beam N | – | Hel bjelke med kort avslutning og lang, rolig flate mot nord. | Kant | 16 × 16 | L1–L5, kort og lang | P0 | Kompakt | Planlagt |
| `sillN` | Sill N | – | Senket innerspor der kobberrøret går mot nord. | Kant | 16 × 16 | L1–L5, kort og lang | P0 | Kompakt | Planlagt |
| `beamS` | Hull Beam S | – | Hel bjelke med kort avslutning og lang, rolig flate mot sør. | Kant | 16 × 16 | L1–L5, kort og lang | P0 | Kompakt | Planlagt |
| `sillS` | Sill S | – | Senket innerspor der kobberrøret går mot sør. | Kant | 16 × 16 | L1–L5, kort og lang | P0 | Kompakt | Planlagt |
| `beamE` | Hull Beam E | – | Hel bjelke med kort avslutning og lang, rolig flate mot øst. | Kant | 16 × 16 | L1–L5, kort og lang | P0 | Kompakt | Planlagt |
| `sillE` | Sill E | – | Senket innerspor der kobberrøret går mot øst. | Kant | 16 × 16 | L1–L5, kort og lang | P0 | Kompakt | Planlagt |
| `beamW` | Hull Beam W | – | Hel bjelke med kort avslutning og lang, rolig flate mot vest. | Kant | 16 × 16 | L1–L5, kort og lang | P0 | Kompakt | Planlagt |
| `sillW` | Sill W | – | Senket innerspor der kobberrøret går mot vest. | Kant | 16 × 16 | L1–L5, kort og lang | P0 | Kompakt | Planlagt |

## Hjørnemoduler · 8

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `convexNW` | Outer Brace NW | – | Skrå bærende hjørnesko med egen topp og front mot nordvest. | Kant | 32 × 32 | L1–L5, én retning | P0 | Kompakt | Planlagt |
| `concaveNW` | Inner Elbow NW | – | Trekk kabelen rundt den innvendige knekken i nordvest. | Kant | 32 × 32 | L1–L5, én retning | P0 | Kompakt | Planlagt |
| `convexNE` | Outer Brace NE | – | Skrå bærende hjørnesko med egen topp og front mot nordøst. | Kant | 32 × 32 | L1–L5, én retning | P0 | Kompakt | Planlagt |
| `concaveNE` | Inner Elbow NE | – | Trekk kabelen rundt den innvendige knekken i nordøst. | Kant | 32 × 32 | L1–L5, én retning | P0 | Kompakt | Planlagt |
| `convexSW` | Outer Brace SW | – | Skrå bærende hjørnesko med egen topp og front mot sørvest. | Kant | 32 × 32 | L1–L5, én retning | P0 | Kompakt | Planlagt |
| `concaveSW` | Inner Elbow SW | – | Trekk kabelen rundt den innvendige knekken i sørvest. | Kant | 32 × 32 | L1–L5, én retning | P0 | Kompakt | Planlagt |
| `convexSE` | Outer Brace SE | – | Skrå bærende hjørnesko med egen topp og front mot sørøst. | Kant | 32 × 32 | L1–L5, én retning | P0 | Kompakt | Planlagt |
| `concaveSE` | Inner Elbow SE | – | Trekk kabelen rundt den innvendige knekken i sørøst. | Kant | 32 × 32 | L1–L5, én retning | P0 | Kompakt | Planlagt |

## Verksted og lager · 12

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `overheadShelf` | Salvage Shelf | – | Veggmontert hylle med to barrer, småbokser og brukt klut. | – | 40 × 16 | Tom og fylt | P1 | Kompakt | Planlagt |
| `heatBack` | Heat Shield | – | Varmeskjold bak ovnen, brent rand ved utløpet. | – | 32 × 22 | 3 sotgrader | P1 | Kompakt | Planlagt |
| `dripPan` | Drip Tray | – | Slitt bakke foran ovnen inne på maskinens gulvplass. | – | 16 × 8 | Tom, varm, støpt | P1 | Kompakt | Planlagt |
| `tongs` | Foundry Tongs | – | Tang på veggkrok ved ovnen. Tom krok under bruk. | – | 8 × 15 | Henger, hånd | P1 | Kompakt | Planlagt |
| `toolPail` | Scrap Pail | – | Liten dunk under hylle med bulket lokk. | – | 10 × 11 | Tom, full | P1 | Kompakt | Planlagt |
| `wrapWaste` | Foil Wrapper | – | Krøllet folie med ett høylys ved kanten av hylla. | – | 6 × 4 | 2 varianter | P1 | Kompakt | Planlagt |
| `oilRag` | Hanging Rag | – | Rød eller kremfarget fille over skuffen. | – | 8 × 12 | Henger, tatt vekk | P1 | Kompakt | Planlagt |
| `driveBase` | Engine Mount | – | Utvendig adapter for motor, avslutt ribber ved feste. | – | 32 × 16 | 4 retninger | P1 | Kompakt | Planlagt |
| `panelBase` | Solar Mount | – | Lås for solcellearm ved åpen ytterside. | – | 16 × 16 | 4 retninger | P1 | Kompakt | Planlagt |
| `cargoRack` | Parts Rack | – | To lave rom med sorterte reservedeler. | – | 32 × 22 | Tom, halv, full | P1 | Kompakt | Planlagt |
| `cargoHatch` | Cargo Hatch | – | Senket åpning for dronelevering til lager. | – | 32 × 24 | 2 akser, 4 bilder | P1 | Kompakt | Planlagt |
| `displayStand` | Museum Pedestal | – | Mørk sokkel med liten holder for innsamlede funn. | – | 16 × 18 | Tom, med funn | P1 | Kompakt | Planlagt |

## Lager · 1

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `blackHoleStorageCoffin` | Black Hole Storage Coffin | – | Unikt funn. Vis vareflyt i lokket og den fiolette kjernen. Ubegrenset kapasitet. | 5 × 3 | 72 × 46 | Hvile, åpne, avgi, ta inn, lukk | P1 | Arbeidsplan | Planlagt |

## Eldre referanser · 12

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `refBed` | bed.png | – | Opprinnelig v01-bilde. Bruk designet eller tegn mindre utgave ved nytt kart. | 2 × 2 | 28 × 38 | Grunnbilde | P0 | Grafikk v01 | Referanse |
| `refCoffeeMachine` | coffeeMachine.png | – | Opprinnelig v01-bilde. Bruk designet eller tegn mindre utgave ved nytt kart. | 2 × 2 | 30 × 32 | Grunnbilde | P0 | Grafikk v01 | Referanse |
| `refFurnace` | furnace.png | – | Opprinnelig v01-bilde. Bruk designet eller tegn mindre utgave ved nytt kart. | 3 × 3 | 46 × 48 | Grunnbilde | P0 | Grafikk v01 | Referanse |
| `refShipComputer` | shipComputer.png | – | Opprinnelig v01-bilde. Bruk designet eller tegn mindre utgave ved nytt kart. | 2 × 2 | 28 × 34 | Grunnbilde | P0 | Grafikk v01 | Referanse |
| `refDriveReactor` | driveReactor.png | – | Opprinnelig v01-bilde. Bruk designet eller tegn mindre utgave ved nytt kart. | 3 × 3 | 46 × 48 | Grunnbilde | P0 | Grafikk v01 | Referanse |
| `refBlackHoleStorageCoffin` | blackHoleStorageCoffin.png | – | Opprinnelig v01-bilde. Bruk designet eller tegn mindre utgave ved nytt kart. | 5 × 3 | 72 × 46 | Grunnbilde | P0 | Grafikk v01 | Referanse |
| `refPilotSeat` | pilotSeat.png | – | Opprinnelig v01-bilde. Bruk designet eller tegn mindre utgave ved nytt kart. | 3 × 3 | 30 × 38 | Grunnbilde | P0 | Grafikk v01 | Referanse |
| `refToilet` | toilet.png | – | Opprinnelig v01-bilde. Bruk designet eller tegn mindre utgave ved nytt kart. | 2 × 2 | 20 × 32 | Grunnbilde | P0 | Grafikk v01 | Referanse |
| `refDoorHorizontalClosed` | doorHorizontalClosed.png | – | Opprinnelig v01-bilde. Bruk designet eller tegn mindre utgave ved nytt kart. | 3 × 1 | 48 × 16 | Grunnbilde | P0 | Grafikk v01 | Referanse |
| `refDoorHorizontalOpen` | doorHorizontalOpen.png | – | Opprinnelig v01-bilde. Bruk designet eller tegn mindre utgave ved nytt kart. | 3 × 1 | 48 × 16 | Grunnbilde | P0 | Grafikk v01 | Referanse |
| `refDoorVerticalClosed` | doorVerticalClosed.png | – | Opprinnelig v01-bilde. Bruk designet eller tegn mindre utgave ved nytt kart. | 1 × 3 | 16 × 48 | Grunnbilde | P0 | Grafikk v01 | Referanse |
| `refDoorVerticalOpen` | doorVerticalOpen.png | – | Opprinnelig v01-bilde. Bruk designet eller tegn mindre utgave ved nytt kart. | 1 × 3 | 16 × 48 | Grunnbilde | P0 | Grafikk v01 | Referanse |

## Figurvalg · 14

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `crew01` | 01 · Callum Reid | – | Lyst hår og skjegg, kremfarget strikkegenser, mørkt krus. | – | 24 × 32 | 1 stillbilde | P0 | Grafikk v01 | Referanse |
| `crew02` | 02 · Dante Moretti | – | Kraftig bart, rustoransje snekkerbukse, mørk trøye. | – | 24 × 32 | 1 stillbilde | P0 | Grafikk v01 | Referanse |
| `crew03` | 03 · Juno Vega | – | Lang blond hestehale, lys krage, mørk jakke og okerbukse. | – | 24 × 32 | 1 stillbilde | P0 | Grafikk v01 | Referanse |
| `crew04` | 04 · Walter Finch | – | Rød lue, hvitt skjegg, mørk genser med stripe, lys kopp. | – | 24 × 32 | 1 stillbilde | P0 | Grafikk v01 | Referanse |
| `crew05` | 05 · Ivo Serrano | – | Langt mørkt hår, åpen olivengrønn skjorte, lappet kne. | – | 24 × 32 | 1 stillbilde | P0 | Grafikk v01 | Referanse |
| `crew06` | 06 · Kojo Mensah | – | Grått hår og skjegg, lys skjorte, seler og skiftenøkkel. | – | 24 × 32 | 1 stillbilde | P0 | Grafikk v01 | Referanse |
| `crew07` | 07 · Declan Hayes | – | Rødt skjegg, lav hestehale og rød rutete skjorte. | – | 24 × 32 | 1 stillbilde | P0 | Grafikk v01 | Referanse |
| `crew08` | 08 · Linh Tran | – | Mørkt hår, sennepsgul hettegenser og grå bukse. | – | 24 × 32 | 1 stillbilde | P0 | Grafikk v01 | Referanse |
| `crew09` | 09 · Harvey Doyle | – | Mørk caps, blå kjeledress og lys klut. | – | 24 × 32 | 1 stillbilde | P0 | Grafikk v01 | Referanse |
| `crew10` | 10 · Jun Park | – | Kort svart hår med sideskill, blågrønn jakke og lys krage. | – | 24 × 32 | 1 stillbilde | P0 | Grafikk v01 | Referanse |
| `crew11` | 11 · Cyrus Bell | – | Runde briller, hvitt skjegg, brun jakke og åpen bok. | – | 24 × 32 | 1 stillbilde | P0 | Grafikk v01 | Referanse |
| `crew12` | 12 · Amara Okoro | – | Mørk singlet, oransje dress rundt livet og grønn klokke. | – | 24 × 32 | 1 stillbilde | P0 | Grafikk v01 | Referanse |
| `crew13` | 13 · Samira Diallo | – | Høy krøllete hestehale, oransje hårbånd, olivengrønn drakt. | – | 24 × 32 | 1 stillbilde | P0 | Grafikk v01 | Referanse |
| `crew14` | 14 · Mei Lin | – | Svart bob, briller, rustrød genser og nettbrett. | – | 24 × 32 | 1 stillbilde | P0 | Grafikk v01 | Referanse |

## Gangark · 14

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `crew01Walk` | 01 · Callum Reid · Walk | – | La strikkemønsteret sitte på brystet mens armene svinger. | – | 24 × 32 | 4 retninger × 4 bilder | P1 | Spriteguide | Planlagt |
| `crew02Walk` | 02 · Dante Moretti · Walk | – | Hold den brede buksefronten stabil. La selene følge skuldrene. | – | 24 × 32 | 4 retninger × 4 bilder | P1 | Spriteguide | Planlagt |
| `crew03Walk` | 03 · Juno Vega · Walk | – | La hestehalen følge steget litt forsinket. Behold det gule jakkemerket. | – | 24 × 32 | 4 retninger × 4 bilder | P0 | Spriteguide | Planlagt |
| `crew04Walk` | 04 · Walter Finch · Walk | – | Behold luetopp, skjegg og stripe på samme høyde i hvile. | – | 24 × 32 | 4 retninger × 4 bilder | P1 | Spriteguide | Planlagt |
| `crew05Walk` | 05 · Ivo Serrano · Walk | – | La den åpne skjorta vippe og behold lappen på riktig kne. | – | 24 × 32 | 4 retninger × 4 bilder | P1 | Spriteguide | Planlagt |
| `crew06Walk` | 06 · Kojo Mensah · Walk | – | La skjortefoldene følge bukseselene. Heng nøkkelen ved hofta under gange. | – | 24 × 32 | 4 retninger × 4 bilder | P1 | Spriteguide | Planlagt |
| `crew07Walk` | 07 · Declan Hayes · Walk | – | La rødt skjegg og hestehale bevege seg hver for seg. | – | 24 × 32 | 4 retninger × 4 bilder | P1 | Spriteguide | Planlagt |
| `crew08Walk` | 08 · Linh Tran · Walk | – | La hettekanten løfte seg og synke når føttene møtes. | – | 24 × 32 | 4 retninger × 4 bilder | P1 | Spriteguide | Planlagt |
| `crew09Walk` | 09 · Harvey Doyle · Walk | – | Hold capsens brem synlig i profil. Fest kluten i lomma. | – | 24 × 32 | 4 retninger × 4 bilder | P1 | Spriteguide | Planlagt |
| `crew10Walk` | 10 · Jun Park · Walk | – | Tegn sideskill og brystmerke på riktig side i begge profiler. | – | 24 × 32 | 4 retninger × 4 bilder | P1 | Spriteguide | Planlagt |
| `crew11Walk` | 11 · Cyrus Bell · Walk | – | Hold brillene og skjegget tydelige i profil. Legg boka til side. | – | 24 × 32 | 4 retninger × 4 bilder | P1 | Spriteguide | Planlagt |
| `crew12Walk` | 12 · Amara Okoro · Walk | – | La den oransje knuten svinge i motfase. Behold klokka på samme hånd. | – | 24 × 32 | 4 retninger × 4 bilder | P1 | Spriteguide | Planlagt |
| `crew13Walk` | 13 · Samira Diallo · Walk | – | La hårbåndet følge hodet og veska slå mot hofta. | – | 24 × 32 | 4 retninger × 4 bilder | P1 | Spriteguide | Planlagt |
| `crew14Walk` | 14 · Mei Lin · Walk | – | Behold brilleprofil og rett bob. Fest nettbrettet ved hofta. | – | 24 × 32 | 4 retninger × 4 bilder | P1 | Spriteguide | Planlagt |

## Figurlag · 14

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `crew01Layers` | 01 · Callum Reid · Layers | – | Skill hode, hår, klær, ermer og tomme hender. Tilpass lagene til aktivitetene og hudtonen. | – | 24 × 32 | 4 retninger × 5 lag | P1 | Forslag | Planlagt |
| `crew02Layers` | 02 · Dante Moretti · Layers | – | Skill hode, hår, klær, ermer og tomme hender. Tilpass lagene til aktivitetene og hudtonen. | – | 24 × 32 | 4 retninger × 5 lag | P1 | Forslag | Planlagt |
| `crew03Layers` | 03 · Juno Vega · Layers | – | Skill hode, hår, klær, ermer og tomme hender. Tilpass lagene til aktivitetene og hudtonen. | – | 24 × 32 | 4 retninger × 5 lag | P1 | Forslag | Planlagt |
| `crew04Layers` | 04 · Walter Finch · Layers | – | Skill hode, hår, klær, ermer og tomme hender. Tilpass lagene til aktivitetene og hudtonen. | – | 24 × 32 | 4 retninger × 5 lag | P1 | Forslag | Planlagt |
| `crew05Layers` | 05 · Ivo Serrano · Layers | – | Skill hode, hår, klær, ermer og tomme hender. Tilpass lagene til aktivitetene og hudtonen. | – | 24 × 32 | 4 retninger × 5 lag | P1 | Forslag | Planlagt |
| `crew06Layers` | 06 · Kojo Mensah · Layers | – | Skill hode, hår, klær, ermer og tomme hender. Tilpass lagene til aktivitetene og hudtonen. | – | 24 × 32 | 4 retninger × 5 lag | P1 | Forslag | Planlagt |
| `crew07Layers` | 07 · Declan Hayes · Layers | – | Skill hode, hår, klær, ermer og tomme hender. Tilpass lagene til aktivitetene og hudtonen. | – | 24 × 32 | 4 retninger × 5 lag | P1 | Forslag | Planlagt |
| `crew08Layers` | 08 · Linh Tran · Layers | – | Skill hode, hår, klær, ermer og tomme hender. Tilpass lagene til aktivitetene og hudtonen. | – | 24 × 32 | 4 retninger × 5 lag | P1 | Forslag | Planlagt |
| `crew09Layers` | 09 · Harvey Doyle · Layers | – | Skill hode, hår, klær, ermer og tomme hender. Tilpass lagene til aktivitetene og hudtonen. | – | 24 × 32 | 4 retninger × 5 lag | P1 | Forslag | Planlagt |
| `crew10Layers` | 10 · Jun Park · Layers | – | Skill hode, hår, klær, ermer og tomme hender. Tilpass lagene til aktivitetene og hudtonen. | – | 24 × 32 | 4 retninger × 5 lag | P1 | Forslag | Planlagt |
| `crew11Layers` | 11 · Cyrus Bell · Layers | – | Skill hode, hår, klær, ermer og tomme hender. Tilpass lagene til aktivitetene og hudtonen. | – | 24 × 32 | 4 retninger × 5 lag | P1 | Forslag | Planlagt |
| `crew12Layers` | 12 · Amara Okoro · Layers | – | Skill hode, hår, klær, ermer og tomme hender. Tilpass lagene til aktivitetene og hudtonen. | – | 24 × 32 | 4 retninger × 5 lag | P1 | Forslag | Planlagt |
| `crew13Layers` | 13 · Samira Diallo · Layers | – | Skill hode, hår, klær, ermer og tomme hender. Tilpass lagene til aktivitetene og hudtonen. | – | 24 × 32 | 4 retninger × 5 lag | P1 | Forslag | Planlagt |
| `crew14Layers` | 14 · Mei Lin · Layers | – | Skill hode, hår, klær, ermer og tomme hender. Tilpass lagene til aktivitetene og hudtonen. | – | 24 × 32 | 4 retninger × 5 lag | P1 | Forslag | Planlagt |

## Egne vaner · 14

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `crew01Habit` | 01 · Callum Reid · Habit | – | Strikk en ny stjerne og løft arbeidet mot øynene. | – | 32 × 40 | 2 vinkler × 8 bilder | P3 | Astronauter | Planlagt |
| `crew02Habit` | 02 · Dante Moretti · Habit | – | Mål med tommelen, kikk bakover og trekk fram skyvelæret. | – | 32 × 40 | 2 vinkler × 8 bilder | P3 | Astronauter | Planlagt |
| `crew03Habit` | 03 · Juno Vega · Habit | – | Flytt den minste dronen fram fra buen ved vinduet med en liten håndbevegelse. | – | 32 × 40 | 2 vinkler × 8 bilder | P3 | Astronauter | Planlagt |
| `crew04Habit` | 04 · Walter Finch · Habit | – | Løft den hvite koppen med to hender. Trekk lua ned over øynene. | – | 32 × 40 | 2 vinkler × 8 bilder | P3 | Astronauter | Planlagt |
| `crew05Habit` | 05 · Ivo Serrano · Habit | – | Rydd et felt, sett opp kameraet og legg rotet tilbake før bildet tas. | – | 32 × 40 | 2 vinkler × 8 bilder | P3 | Astronauter | Planlagt |
| `crew06Habit` | 06 · Kojo Mensah · Habit | – | Lytt via skiftenøkkelen og spill samme tone på munnspillet. | – | 32 × 40 | 2 vinkler × 8 bilder | P3 | Astronauter | Planlagt |
| `crew07Habit` | 07 · Declan Hayes · Habit | – | Spill gitar på benken, bøy deg ned og flytt planten mot lyset. | – | 32 × 40 | 2 vinkler × 8 bilder | P3 | Astronauter | Planlagt |
| `crew08Habit` | 08 · Linh Tran · Habit | – | Len deg inn i svingen og legg en bok på pausetasten. | – | 32 × 40 | 2 vinkler × 8 bilder | P3 | Astronauter | Planlagt |
| `crew09Habit` | 09 · Harvey Doyle · Habit | – | Glatt ut brevet, hold det mot lyset og nøl ved limkanten. | – | 32 × 40 | 2 vinkler × 8 bilder | P3 | Astronauter | Planlagt |
| `crew10Habit` | 10 · Jun Park · Habit | – | Smak på suppa, tilsett chili og søk ly i det åpne kjøleskapet. | – | 32 × 40 | 2 vinkler × 8 bilder | P3 | Astronauter | Planlagt |
| `crew11Habit` | 11 · Cyrus Bell · Habit | – | La boka tippe ned, våkn, rett ett ord i margen og dupp av. | – | 32 × 40 | 2 vinkler × 8 bilder | P3 | Astronauter | Planlagt |
| `crew12Habit` | 12 · Amara Okoro · Habit | – | Dans med kosten, fei tre ganger og by roboten opp. | – | 32 × 40 | 2 vinkler × 8 bilder | P3 | Astronauter | Planlagt |
| `crew13Habit` | 13 · Samira Diallo · Habit | – | Legg tre steiner på rekke, tegn omriss og snu deg brått i døra. | – | 32 × 40 | 2 vinkler × 8 bilder | P3 | Astronauter | Planlagt |
| `crew14Habit` | 14 · Mei Lin · Habit | – | Rett inn boka mot stjernene og flytt ytterste prikk med blyant. | – | 32 × 40 | 2 vinkler × 8 bilder | P3 | Astronauter | Planlagt |

## Funnreaksjoner · 14

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `crew01Reaction` | 01 · Callum Reid · V01 | – | Sammenlign bildet med strikketøyet og tell taggene. | – | 32 × 40 | 1 vinkel × 6 bilder | P3 | Astronauter | Planlagt |
| `crew02Reaction` | 02 · Dante Moretti · V04 | – | Sammenlign skjøten på skiltet med den åpne miniatyrmotoren. | – | 32 × 40 | 1 vinkel × 6 bilder | P3 | Astronauter | Planlagt |
| `crew03Reaction` | 03 · Juno Vega · V13 | – | Brems avspillingen med én hånd. Juble og rykk overrasket tilbake. | – | 32 × 40 | 1 vinkel × 6 bilder | P3 | Astronauter | Planlagt |
| `crew04Reaction` | 04 · Walter Finch · V25 | – | Stans hånda ved radioen når datteren svarer. | – | 32 × 40 | 1 vinkel × 6 bilder | P3 | Astronauter | Planlagt |
| `crew05Reaction` | 05 · Ivo Serrano · V03 | – | Løft negativet mot lyset og sammenlign det med objektivet. | – | 32 × 40 | 1 vinkel × 6 bilder | P3 | Astronauter | Planlagt |
| `crew06Reaction` | 06 · Kojo Mensah · V17 | – | Legg filmen i familiemappa og stryk over forsiden. | – | 32 × 40 | 1 vinkel × 6 bilder | P3 | Astronauter | Planlagt |
| `crew07Reaction` | 07 · Declan Hayes · V26 | – | Løsne knuten på bjørkestammen med begge hender. | – | 32 × 40 | 1 vinkel × 6 bilder | P3 | Astronauter | Planlagt |
| `crew08Reaction` | 08 · Linh Tran · V15 | – | Pek på navnet øverst på den ene av de to poenglistene. | – | 32 × 40 | 1 vinkel × 6 bilder | P3 | Astronauter | Planlagt |
| `crew09Reaction` | 09 · Harvey Doyle · Route 6 | – | Sammenlign lua i ruteboka med egen caps. | – | 32 × 40 | 1 vinkel × 6 bilder | P3 | Astronauter | Planlagt |
| `crew10Reaction` | 10 · Jun Park · V06 | – | Stopp midt i røringen og lytt til den gamle stemmen. | – | 32 × 40 | 1 vinkel × 6 bilder | P3 | Astronauter | Planlagt |
| `crew11Reaction` | 11 · Cyrus Bell · V19 | – | Følg linjene med fingeren og les den nye betydningen. | – | 32 × 40 | 1 vinkel × 6 bilder | P3 | Astronauter | Planlagt |
| `crew12Reaction` | 12 · Amara Okoro · V21 | – | Vis det fjerde trinnet og ta imot roboten i armene. | – | 32 × 40 | 1 vinkel × 6 bilder | P3 | Astronauter | Planlagt |
| `crew13Reaction` | 13 · Samira Diallo · V08 | – | Sett egen stein i nabohullet og pek vekselvis på de to steinene. | – | 32 × 40 | 1 vinkel × 6 bilder | P3 | Astronauter | Planlagt |
| `crew14Reaction` | 14 · Mei Lin · V30 | – | Snu skipsmodellen og tell plassene rundt det grønne kjøkkenbordet. | – | 32 × 40 | 1 vinkel × 6 bilder | P3 | Astronauter | Planlagt |

## Grunnbevegelser · 5

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `poseIdle` | Idle | – | La brystet heve seg svakt. Hold føttene på samme grunnlinje og flytt blikket én piksel. | – | 24 × 32 | 4 retninger × 4 bilder | P0 | Arbeidsplan | Planlagt |
| `poseTurn` | Turn | – | La hodet lede de åtte kvartvendingene. Hold den innerste foten i ro. | – | 24 × 32 | 8 vendinger × 2 bilder | P0 | Arbeidsplan | Planlagt |
| `poseSit` | Sit Down | – | Rett inn hoftene etter stolens festepunkt. Spill baklengs når figuren reiser seg. | – | 24 × 32 | 4 retninger × 4 bilder | P0 | Arbeidsplan | Planlagt |
| `posePilot` | Manual Flight | – | Grip styrespakene og len kroppen svakt inn i svingen. Hold stolen i eget lag. | – | 24 × 32 | 4 retninger × 6 bilder | P0 | Arbeidsplan | Planlagt |
| `poseAutopilot` | Hand Over Control | – | Slipp spakene, berør autopiloten og trekk armene tilbake til fanget. | – | 24 × 32 | 4 retninger × 3 bilder | P0 | Arbeidsplan | Planlagt |

## Arbeid · 17

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `poseReach` | Reach | – | Strekk armen mot en knapp, en skuff eller et håndtak. Vis hånd foran og bak objektet. | – | 24 × 32 | 4 retninger × 4 bilder | P1 | Arbeidsplan | Planlagt |
| `posePickUp` | Lift Cargo | – | Bøy knærne og løft fra lageret. Spill baklengs ved levering. Lasten får eget lag. | – | 24 × 32 | 4 retninger × 5 bilder | P1 | Arbeidsplan | Planlagt |
| `poseCarry` | Carry Cargo | – | Tegn løftede underarmer som passer over gangarket. Gi plass til synlig malm, barre eller plate. | – | 24 × 32 | 4 retninger × 4 bilder | P1 | Arbeidsplan | Planlagt |
| `poseLoad` | Feed Furnace | – | Vipp lasten ved innløpet. La innholdet gå fra hånda til ovnen én gang. | – | 24 × 32 | 4 retninger × 5 bilder | P1 | Arbeidsplan | Planlagt |
| `poseCheck` | Check Gauge | – | Flytt blikket fra måleren til utløpet. Avslutt med nikk. | – | 24 × 32 | 4 retninger × 3 bilder | P1 | Arbeidsplan | Planlagt |
| `poseControls` | Use Terminal | – | Tast med begge hender. Bruk samme armbevegelse ved navigasjon og på skipets PC. | – | 24 × 32 | 4 retninger × 4 bilder | P1 | Arbeidsplan | Planlagt |
| `poseBuild` | Build Section | – | Sett platen på plass og jobb langs skjøten med begge hender. Hold verktøy og gnister adskilt. | – | 32 × 40 | 4 retninger × 6 bilder | P1 | Arbeidsplan | Planlagt |
| `poseStop` | Interrupt Task | – | Stans ved et naturlig skille, sikre gjenstanden og vend blikket mot neste jobb. | – | 24 × 32 | 4 retninger × 4 bilder | P1 | Arbeidsplan | Planlagt |
| `poseRepair` | Repair Panel | – | Støtt åpent deksel og vri verktøyet med den andre hånda. Avslutt med kontroll. | – | 32 × 40 | 4 retninger × 6 bilder | P2 | Arbeidsplan | Planlagt |
| `poseServiceRobot` | Service Robot | – | Sitt på huk, løsne modulen, trykk ny modul inn og lukk luken. | – | 32 × 40 | 4 retninger × 6 bilder | P2 | Arbeidsplan | Planlagt |
| `poseTransfer` | Hand Off Cargo | – | Strekk lasten fram og åpne hendene først ved kontakt med mottakeren. | – | 24 × 32 | 4 retninger × 5 bilder | P2 | Arbeidsplan | Planlagt |
| `poseInstall` | Fit Component | – | Før en del mot en sokkel, rett den inn og press den på plass. | – | 32 × 40 | 4 retninger × 6 bilder | P2 | Arbeidsplan | Planlagt |
| `poseResearch` | Analyze Sample | – | Hold prøveglasset loddrett, sett det i holderen og bøy hodet mot instrumentet. | – | 24 × 32 | 4 retninger × 6 bilder | P2 | Arbeidsplan | Planlagt |
| `poseScan` | Read Scanner | – | Hev leseren og følg signalet med hodet. Behold skjermen på riktig side. | – | 24 × 32 | 4 retninger × 4 bilder | P2 | Arbeidsplan | Planlagt |
| `poseEquip` | Change Gear | – | Heng fra deg jakka, ta på utstyret og senk visiret ved slusen. Bruk draktens egne lag. | – | 32 × 40 | 2 vinkler × 6 bilder | P2 | Arbeidsplan | Planlagt |
| `poseCollect` | Pick Up Find | – | Sett deg på huk, løft et funn til øyehøyde og legg det i veska. | – | 24 × 32 | 4 retninger × 5 bilder | P2 | Arbeidsplan | Planlagt |
| `poseExhibit` | Display Find | – | Bruk begge hender til å sette et funn i utstillingen. Trekk hendene til siden. | – | 24 × 32 | 4 retninger × 4 bilder | P2 | Arbeidsplan | Planlagt |

## Døgn og pauser · 22

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `poseWake` | Wake Up | – | Åpne øynene, skyv dyna ned og sett begge beina over den ledige langsiden. | – | 32 × 48 | 2 sider × 5 bilder | P2 | Døgnrytme | Planlagt |
| `poseSlipper` | Find Slipper | – | Finn én tøffel med foten. Vipp tærne til den andre er på. | – | 32 × 40 | 2 sider × 5 bilder | P2 | Døgnrytme | Planlagt |
| `poseYawn` | Yawn | – | Løft én hånd, lukk øynene og senk skuldrene. Kun hode og armer ved gange. | – | 24 × 32 | 4 retninger × 4 bilder | P2 | Døgnrytme | Planlagt |
| `poseSip` | Sip Coffee | – | Se ned i koppen, blås, drikk og senk hånda. La kruset følge samme hånd. | – | 24 × 32 | 4 retninger × 6 bilder | P2 | Døgnrytme | Planlagt |
| `poseCupCarry` | Carry a Mug | – | Hold koppen vannrett i gangsyklusen. Trekk den tett inntil brystet ved passering. | – | 24 × 32 | 4 retninger × 4 bilder | P2 | Døgnrytme | Planlagt |
| `poseStow` | Stow a Mug | – | Flytt koppen fra hånd til ledig flate eller belte ved avbrudd. | – | 24 × 32 | 4 retninger × 4 bilder | P2 | Døgnrytme | Planlagt |
| `poseMeal` | Heat Soup | – | Fyll en skål, sett den til oppvarming og smak med skje. | – | 24 × 32 | 2 vinkler × 6 bilder | P2 | Døgnrytme | Planlagt |
| `poseScreenWipe` | Wipe Screen | – | Løft albuen og tørk en flekk med ermet. Skjermbildet ligger på eget lag. | – | 24 × 32 | 2 vinkler × 4 bilder | P2 | Døgnrytme | Planlagt |
| `poseCarryBook` | Carry a Book | – | Hold boka under én arm med ryggen ut mens beina følger gangarket. | – | 24 × 32 | 4 retninger × 4 bilder | P2 | Døgnrytme | Planlagt |
| `poseSleep` | Sleep | – | Lukk øynene og pust rolig under dyna. Hold hodet ved puta. | – | 32 × 48 | 2 sider × 4 bilder | P2 | Døgnrytme | Planlagt |
| `poseRollOver` | Roll Over | – | Snu hodet og deretter kroppen mot veggen. La teppet følge bevegelsen. | – | 32 × 48 | 2 sider × 6 bilder | P2 | Døgnrytme | Planlagt |
| `poseStartle` | Wake for a Job | – | Åpne øynene raskt og støtt overkroppen på en albue før oppreising. | – | 32 × 48 | 2 sider × 4 bilder | P2 | Døgnrytme | Planlagt |
| `poseLookBack` | Look Back | – | Se over skulderen på vei fra skjermen eller kikk inn gjennom døra. | – | 24 × 32 | 4 retninger × 4 bilder | P2 | Døgnrytme | Planlagt |
| `poseGreeting` | Greet the Player | – | Vink med fri hånd eller løft koppen. Behold pågående aktivitet om mulig. | – | 32 × 40 | 2 varianter × 5 bilder | P2 | Døgnrytme | Planlagt |
| `poseTap` | Tap Along | – | Trom med fingrene på kopp eller benk. Bruk et håndlag ved annet arbeid. | – | 24 × 32 | 2 vinkler × 4 bilder | P2 | Døgnrytme | Planlagt |
| `poseClap` | Clap Along | – | Før håndflatene sammen og åpne dem. La tidspunktet følge musikken. | – | 24 × 32 | 2 vinkler × 4 bilder | P2 | Døgnrytme | Planlagt |
| `posePause` | Take a Break | – | Rull skuldrene og strekk nakken med føttene i ro. | – | 24 × 32 | 4 retninger × 4 bilder | P2 | Døgnrytme | Planlagt |
| `poseScore` | Celebrate a Record | – | Løft begge armene etter seier. Skyv koppen bort fra kanten med pekefingeren. | – | 32 × 40 | 2 vinkler × 6 bilder | P2 | Døgnrytme | Planlagt |
| `poseDefeat` | Lose a Round | – | Synk sammen i stolen etter tap og kikk opp mot skjermen. | – | 24 × 32 | 2 vinkler × 4 bilder | P2 | Døgnrytme | Planlagt |
| `poseStep` | Walk to the Beat | – | Legg rytmisk skulderbevegelse over gangarket uten å flytte fotpunktet. | – | 24 × 32 | 4 retninger × 4 bilder | P2 | Døgnrytme | Planlagt |
| `poseSweep` | Pretend to Sweep | – | Gå fra dans til alvorlig feiing. Se etter roboten før dansen fortsetter. | – | 32 × 40 | 2 vinkler × 4 bilder | P2 | Døgnrytme | Planlagt |
| `poseWindowCoffee` | Coffee at the Window | – | Hvil underarmene ved vinduskarmen og se ut. Hold koppen stille mellom slurkene. | – | 24 × 32 | 4 retninger × 4 bilder | P2 | Døgnrytme | Planlagt |

## Fritidsaktiviteter · 40

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `habitMorningCoffee` | 01 · Morning Coffee | – | Sett koppen litt på skakke. Dytt maskinen på plass med albuen og bruk gjespelaget. | – | 24 × 32 | 2 vinkler × 6 bilder | P2 | Døgnrytme | Planlagt |
| `habitToast` | 02 · Toast | – | Vend den brente siden av skiven ned, løft skiven og ta en bit. | – | 24 × 32 | 2 vinkler × 5 bilder | P2 | Døgnrytme | Planlagt |
| `habitNoodles` | 03 · Noodles | – | Blås på nudelen og trekk den gradvis opp fra skåla. | – | 24 × 32 | 2 vinkler × 6 bilder | P2 | Døgnrytme | Planlagt |
| `habitBasil` | 04 · Fresh Basil | – | Klipp av ett blad og legg det midt i skåla. | – | 24 × 32 | 2 vinkler × 5 bilder | P2 | Døgnrytme | Planlagt |
| `habitWashUp` | 05 · Wash Up | – | Skyll og tørk koppen. Snu den opp ned eller sett den i kafferingen. | – | 24 × 32 | 2 vinkler × 5 bilder | P2 | Døgnrytme | Planlagt |
| `habitKnock` | 06 · Two Knocks | – | Bank lett to ganger, legg øret inntil og nikk. Ved etterligning holder det med én bank. | – | 24 × 32 | 4 retninger × 6 bilder | P2 | Døgnrytme | Planlagt |
| `habitWarmHands` | 07 · Warm Hands | – | Strekk håndflatene mot ovnen og gni dem sammen ved varmen. | – | 24 × 32 | 4 retninger × 4 bilder | P2 | Døgnrytme | Planlagt |
| `habitPegboard` | 08 · Tool Board | – | Rett opp én nøkkel med to fingre. Følg bevegelsen i nabokroken med blikket. | – | 24 × 32 | 2 vinkler × 4 bilder | P2 | Døgnrytme | Planlagt |
| `habitCoffin` | 09 · Brass Key | – | Før kluten rundt messingnøkkelen uten å flytte den. | – | 24 × 32 | 4 retninger × 4 bilder | P2 | Døgnrytme | Planlagt |
| `habitCourtesy` | 10 · After You | – | Tre til side når veien er fri, bukk og vis roboten forbi. | – | 24 × 32 | 4 retninger × 5 bilder | P2 | Døgnrytme | Planlagt |
| `habitMakeBed` | 11 · Make the Bed | – | Rist dyna, glatt ut bretten og sett deg oppå den. | – | 32 × 40 | 2 sider × 6 bilder | P2 | Døgnrytme | Planlagt |
| `habitHygiene` | 12 · Morning Routine | – | Puss tennene og klapp ned en hårtust som spretter tilbake. | – | 24 × 32 | 2 vinkler × 6 bilder | P2 | Døgnrytme | Planlagt |
| `habitRead` | 13 · Bedtime Reading | – | Finn bokmerket, bla tilbake og synk ned under pleddet. | – | 32 × 48 | 2 sider × 6 bilder | P2 | Døgnrytme | Planlagt |
| `habitSew` | 14 · Mend a Sleeve | – | Trekk tråden gjennom lappen og prøv albuen ved å bøye armen. | – | 24 × 32 | 2 vinkler × 6 bilder | P2 | Døgnrytme | Planlagt |
| `habitBedtime` | 15 · Lights Out | – | Slukk leselyset og la hånda komme fram igjen for å trekke dyna opp. | – | 32 × 48 | 2 sider × 6 bilder | P2 | Døgnrytme | Planlagt |
| `habitStretch` | 16 · Stretch | – | Strekk begge armene over hodet, hold stillingen og senk dem. | – | 32 × 40 | 4 retninger × 5 bilder | P2 | Døgnrytme | Planlagt |
| `habitExercise` | 17 · Push-ups | – | La kroppen holde en rett linje. Spill siste repetisjon langsommere. | – | 40 × 32 | 2 sider × 5 bilder | P2 | Døgnrytme | Planlagt |
| `habitFootwork` | 18 · Mirror Footwork | – | Tegn lette sidesteg og små armbevegelser foran speilet. Rett på luggen. | – | 32 × 40 | 2 vinkler × 6 bilder | P2 | Døgnrytme | Planlagt |
| `habitBalance` | 19 · Balance | – | Stå på ett bein, vakle og skift støttefot. | – | 32 × 40 | 2 bein × 5 bilder | P2 | Døgnrytme | Planlagt |
| `habitSocks` | 20 · Sock Slide | – | Ta to raske skritt og skyv den ene foten fram i en glidende positur. | – | 32 × 40 | 4 retninger × 5 bilder | P2 | Døgnrytme | Planlagt |
| `habitOrbit` | 21 · Orbit Game | – | Len overkroppen etter prikken og hold fingrene på kontrollene. | – | 24 × 32 | 2 vinkler × 6 bilder | P2 | Døgnrytme | Planlagt |
| `habitCards` | 22 · Solitaire | – | Flytt hånda mellom to kortposisjoner og vent før siste trekk. | – | 24 × 32 | 2 vinkler × 4 bilder | P2 | Døgnrytme | Planlagt |
| `habitShow` | 23 · Old Series | – | Hent pleddet over skuldrene og krøll beina opp i stolen. | – | 32 × 40 | 2 vinkler × 5 bilder | P2 | Døgnrytme | Planlagt |
| `habitMovie` | 24 · Archive Film | – | Dupp av, skvett ved rulleteksten og trykk på tilbakespoling. | – | 24 × 32 | 2 vinkler × 6 bilder | P2 | Døgnrytme | Planlagt |
| `habitCinema` | 25 · Movie Night | – | Flytt en ledig stol og balanser skåla på kneet. | – | 32 × 40 | 2 vinkler × 6 bilder | P2 | Døgnrytme | Planlagt |
| `habitMusic` | 26 · Find a Song | – | Trykk videre to ganger og begynn å vippe med hælen. | – | 24 × 32 | 2 vinkler × 5 bilder | P2 | Døgnrytme | Planlagt |
| `habitBroom` | 27 · Broom Dance | – | Bytt dansegrep, snurr kosten og ta imot med den andre hånda. | – | 48 × 48 | 2 vinkler × 8 bilder | P2 | Døgnrytme | Planlagt |
| `habitAirGuitar` | 28 · Air Guitar | – | Plasser én fot på krakken og spill en kort solo med tomme hender. | – | 40 × 40 | 2 vinkler × 6 bilder | P2 | Døgnrytme | Planlagt |
| `habitPiano` | 29 · Three Notes | – | Spill tre toner. Bytt finger på den siste tangenten ved gjentakelse. | – | 24 × 32 | 2 vinkler × 6 bilder | P2 | Døgnrytme | Planlagt |
| `habitLadle` | 30 · Kitchen Concert | – | Løft sleiva som mikrofon og bukk mot en tom stol. | – | 32 × 40 | 2 vinkler × 6 bilder | P2 | Døgnrytme | Planlagt |
| `habitModel` | 31 · Model Ship | – | Prøv en seksjon mot modellen. Løft modellen for å sammenligne med skipet. | – | 24 × 32 | 2 vinkler × 6 bilder | P2 | Døgnrytme | Planlagt |
| `habitSketch` | 32 · Sketchbook | – | Skisser et vrak og hold arket opp mot omrisset gjennom frontruta. | – | 32 × 40 | 2 vinkler × 6 bilder | P2 | Døgnrytme | Planlagt |
| `habitPhoto` | 33 · Self Timer | – | Still inn selvutløseren, skynd deg inn i ramma og stans et øyeblikk for sent. | – | 32 × 40 | 2 vinkler × 6 bilder | P2 | Døgnrytme | Planlagt |
| `habitPaperShip` | 34 · Paper Ship | – | Brett arket med begge hender og sett skipet i vinduskarmen. | – | 24 × 32 | 2 vinkler × 6 bilder | P2 | Døgnrytme | Planlagt |
| `habitCuttings` | 35 · Cuttings | – | Flytt en stikling til en gammel boks og trykk jorda forsiktig ned. | – | 24 × 32 | 2 vinkler × 6 bilder | P2 | Døgnrytme | Planlagt |
| `habitChart` | 36 · Star Chart | – | Løft kartet og vri det langsomt mot stjernene i ruta. | – | 32 × 40 | 4 retninger × 6 bilder | P2 | Døgnrytme | Planlagt |
| `habitGlare` | 37 · Starlight | – | Løft underarmen for å skjerme øynene. La stjernelyset komme fra rommet. | – | 24 × 32 | 4 retninger × 4 bilder | P2 | Døgnrytme | Planlagt |
| `habitRecording` | 38 · Recorded Greeting | – | Vink sakte tilbake og la hånda hvile i fanget etter at bildet blir svart. | – | 24 × 32 | 2 vinkler × 5 bilder | P2 | Døgnrytme | Planlagt |
| `habitRobot` | 39 · Polish a Robot | – | Poler en flekk og vri hodet for å finne speilbildet. | – | 24 × 32 | 4 retninger × 5 bilder | P2 | Døgnrytme | Planlagt |
| `habitWatch` | 40 · Last Look | – | Slukk lyset ved stolen og bli stående med hendene i ro mot vinduet. | – | 24 × 32 | 4 retninger × 4 bilder | P2 | Døgnrytme | Planlagt |

## Lugar · 5

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `cabinNightstand` | Nightstand | – | Smalt nattbord på motsatt side av innsteget. Fest leselampa til kanten. | 1 × 1 | 16 × 19 | 2 sider × lukket og åpen | P0 | Kompakt | Planlagt |
| `cabinDesk` | Desk | – | La PC-en oppta én av to plasser på bordplaten. Skyv stolen helt inn under bordet. | 2 × 1 | 32 × 21 | 4 retninger | P0 | Kompakt | Planlagt |
| `cabinPoster` | Faded Poster | – | Falmet trykk med teip, revet hjørne og mørknet kant. Fest på innsiden av veggen. | – | 12 × 15 | 2 motiv | P0 | Kompakt | Planlagt |
| `cabinRug` | Worn Rug | – | Slitt matte med åpne frynser i begge ender. La gulvet være gangbart. | 2 × 1 | 32 × 16 | 2 mønstre | P0 | Kompakt | Planlagt |
| `cabinPhoto` | Old Photograph | – | Tegn et lite falmet bilde ved senga. Bruk egen ramme som kan få et nytt motiv. | – | 12 × 10 | 1 bilde | P0 | Kompakt | Planlagt |

## Hjem og møbler · 14

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `homeChair` | Movable Chair | – | Tegn sete og rygg i egne lag så personen kan sitte i stolen ved et vindu eller en skjerm. | 1 × 1 | 16 × 22 | 4 retninger × 2 lag | P2 | Døgnrytme | Planlagt |
| `homeStool` | Low Stool | – | Lav krakk med slitt sete og én kort metallstøtte. Marker hvor foten hviler. | 1 × 1 | 16 × 13 | 2 vinkler | P2 | Døgnrytme | Planlagt |
| `homeTable` | Dining Table | – | Tegn bordplate med slitemerker og en kant som kan skjule fanget. | 2 × 1 | 32 × 24 | 2 vinkler | P2 | Døgnrytme | Planlagt |
| `homeMirror` | Mirror | – | Tegn glassmasken separat. Vis speilvendt bevegelse i masken. | – | 16 × 28 | 2 rammer | P2 | Døgnrytme | Planlagt |
| `homeShelf` | Keepsake Shelf | – | Smal vegghylle med ledige festepunkter for bilder, bøker og funn. | – | 32 × 10 | tom og fylt kant | P2 | Døgnrytme | Planlagt |
| `homeDrawer` | Hobby Drawer | – | Lag et skuffelag til arbeidsbenken med plass til modellen og papiret. | – | 16 × 12 | 4 åpningsbilder | P2 | Døgnrytme | Planlagt |
| `homePegboard` | Tool Pegboard | – | Oppheng med to kroker. Bytt hvilken nøkkel som henger på skakke. Bruk løse verktøy. | – | 32 × 22 | 3 stillinger | P2 | Døgnrytme | Planlagt |
| `homeQuilt` | Patched Quilt | – | Del for- og bakside ved armene. Vis pust, snuing, risting og brett ved sengekanten. | – | 32 × 48 | 6 bilder × 2 sider | P2 | Døgnrytme | Planlagt |
| `homeBlanket` | Throw Blanket | – | Tegn teppet brettet, under armen, over knærne og rundt skuldrene. | – | 24 × 24 | 4 stillinger | P2 | Døgnrytme | Planlagt |
| `homePillow` | Pillow | – | Hel og sammentrykt pute med lys kant mot håret. | – | 24 × 12 | 2 sider × 2 bilder | P2 | Døgnrytme | Planlagt |
| `homeBathroomShelf` | Wash Kit | – | La tannbørste og kam forsvinne fra hylla når de er i hånda. | – | 16 × 9 | full og i bruk | P2 | Døgnrytme | Planlagt |
| `homeCupboard` | Kitchen Cupboard | – | Åpne venstre eller høyre dør for å vise serviset i skapet. | – | 32 × 24 | 2 dører × 3 bilder | P2 | Døgnrytme | Planlagt |
| `homeBench` | Park Bench | – | Slitt trebenk med metalldeler. Gi plass til Declan og gitaren. | 2 × 1 | 32 × 21 | 4 retninger × 2 lag | P2 | Døgnrytme | Planlagt |
| `homePlant` | Potted Plant | – | Liten potte på benken med ny bladknopp og bøyd stilk som vender mot lyset. | – | 10 × 15 | 3 vekstformer | P2 | Døgnrytme | Planlagt |

## Hverdagsobjekter · 38

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `propMug` | Coffee Mug | – | Vis håndtak og åpning. Lag eget grep som dekker hanken. Én kopp per person. | – | 8 × 8 | mørk og lys × 4 vinkler | P2 | Døgnrytme | Planlagt |
| `propMugRest` | Mug at Rest | – | Tegn koppen rett vei, på skrå og opp ned med samme farger som koppen i hånda. | – | 8 × 8 | 2 farger × 3 stillinger | P2 | Døgnrytme | Planlagt |
| `propCupHook` | Mug Clip | – | Fest den samme koppen til beltet når begge hendene trengs til arbeid. | – | 6 × 6 | løs og festet | P2 | Døgnrytme | Planlagt |
| `propRing` | Coffee Ring | – | En svak brun sirkel på benken angir den vante plassen. | – | 9 × 5 | tørr og ny | P2 | Døgnrytme | Planlagt |
| `propLooseScrew` | Loose Screw | – | En lys kant viser skruen som faller ned i koppen første morgen. | – | 5 × 5 | i kopp og på benk | P2 | Døgnrytme | Planlagt |
| `propBowl` | Small Bowl | – | La skålkanten ligge foran maten. Bruk samme form til filmkvelden. | – | 10 × 8 | tom, suppe og nudler | P2 | Døgnrytme | Planlagt |
| `propPot` | Soup Pot | – | Tegn lokk og mørke håndtak. La innholdet være synlig ved smaking. | – | 14 × 12 | åpen og lukket | P2 | Døgnrytme | Planlagt |
| `propSoupSpoon` | Soup Spoon | – | Liten skje med synlig væske mellom gryte og munn. | – | 9 × 5 | 3 vinkler | P2 | Døgnrytme | Planlagt |
| `propLadle` | Ladle | – | Langt skaft og tydelig skjehode ved både gryte og konsert. | – | 12 × 16 | 4 vinkler | P2 | Døgnrytme | Planlagt |
| `propToast` | Toast | – | Gjør den mørke siden tydelig med ett samlet felt. | – | 8 × 8 | lys, svidd og bitt i | P2 | Døgnrytme | Planlagt |
| `propNoodle` | Long Noodle | – | Forkort en lys sammenhengende tråd mellom skål og munn. | – | 8 × 14 | 5 bilder | P2 | Døgnrytme | Planlagt |
| `propFork` | Fork | – | Vis et lite grep over skåla. La nudelen være et eget lag. | – | 7 × 9 | 3 vinkler | P2 | Døgnrytme | Planlagt |
| `propBasil` | Basil Leaf | – | La bladet forlate planten før det dukker opp på maten. | – | 5 × 5 | stilk og løst blad | P2 | Døgnrytme | Planlagt |
| `propTowel` | Dish Towel | – | Hold stoffet lesbart rundt koppen og ved tørking av benken. | – | 10 × 12 | 3 folder | P2 | Døgnrytme | Planlagt |
| `propCloth` | Cleaning Cloth | – | Lys fille som følger hånda ved kista og roboten. Passer også i Harveys lomme. | – | 8 × 8 | 3 folder | P2 | Døgnrytme | Planlagt |
| `propBroom` | Broom | – | Gi skaftet en mørk håndsone. La busten skifte side under dansen. | – | 32 × 32 | 8 vinkler | P2 | Døgnrytme | Planlagt |
| `propToothbrush` | Toothbrush | – | Lys bust og kort farget skaft ved kinnet. | – | 8 × 4 | 2 profiler | P2 | Døgnrytme | Planlagt |
| `propComb` | Comb | – | Bred kam med kort håndtak mot håret. | – | 7 × 5 | 2 vinkler | P2 | Døgnrytme | Planlagt |
| `propSlippers` | Slippers | – | Vis hver tøffel løs, på foten og halvt under senga. | – | 12 × 8 | venstre og høyre × 3 | P2 | Døgnrytme | Planlagt |
| `propSocks` | Sock Feet | – | Bytt ut støvler i gangarket med sokker før glideturen. | – | 24 × 32 | 4 retninger × 4 bilder | P2 | Døgnrytme | Planlagt |
| `propBook` | Reading Book | – | Varm bokrygg og lyse sider. La sidene vende rett vei mot leseren. | – | 14 × 10 | lukket, åpen, 3 sidebytter | P2 | Døgnrytme | Planlagt |
| `propBookmark` | Bookmark | – | Stikk en tynn stofftunge ut fra boka og behold sidevalget når den lukkes. | – | 4 × 9 | 2 plasseringer | P2 | Døgnrytme | Planlagt |
| `propThread` | Sewing Kit | – | Tegn trådsnella, en lys nål og tråden som strammes i korte tak. | – | 12 × 8 | 4 bilder | P2 | Døgnrytme | Planlagt |
| `propPatch` | Sleeve Patch | – | Vis lappen løst og sydd fast. La den følge den bøyde albuen. | – | 7 × 6 | 2 armer × 2 trinn | P2 | Døgnrytme | Planlagt |
| `propSpeakerDisc` | Music Cartridge | – | Et slitt medium går fra hånda til spilleren ved låtvalg. | – | 8 × 6 | ute og innsatt | P2 | Døgnrytme | Planlagt |
| `propKeyboard` | Mini Keyboard | – | Bytt bare tangenten som trykkes ned. Hold resten av instrumentet i ro. | – | 21 × 9 | hvile og 4 tangenter | P2 | Døgnrytme | Planlagt |
| `propRemote` | Remote | – | Liten fjernkontroll med én lys knapp til pause og tilbakespoling. | – | 5 × 9 | 2 vinkler | P2 | Døgnrytme | Planlagt |
| `propModel` | Model Ship | – | Start med kjernen. Legg til små biter etter skipets form når et rom er bygget. | – | 16 × 12 | skrog og løse seksjoner | P2 | Døgnrytme | Planlagt |
| `propSketchbook` | Sketchbook | – | Bygg opp vraket på en lys side. Vis siden både på benken og mot vinduet. | – | 15 × 13 | blank, omriss og ferdig | P2 | Døgnrytme | Planlagt |
| `propPencil` | Pencil | – | Én kontrastfarget spiss tegner på blokk, kart eller i margen. | – | 9 × 6 | 3 vinkler | P2 | Døgnrytme | Planlagt |
| `propCamera` | Camera | – | Vis timeren med tre tydelige steg. La objektivet peke samme vei hele tiden. | – | 12 × 10 | klar, teller og tatt | P2 | Døgnrytme | Planlagt |
| `propPaperShip` | Paper Ship | – | Start med flatt papir og slutt med en båt som står i karmen. | – | 12 × 9 | 4 brett og ferdig | P2 | Døgnrytme | Planlagt |
| `propCutting` | Plant Cutting | – | Gi stiklingen to blader og korte synlige røtter før den pottes. | – | 8 × 12 | rot, løs og plantet | P2 | Døgnrytme | Planlagt |
| `propPlanter` | Tin Can | – | Vis et kantete metallbånd rundt boksen og litt jord i toppen. | – | 9 × 8 | tom og fylt | P2 | Døgnrytme | Planlagt |
| `propChart` | Star Chart | – | Stjerner og streker på transparent grunn. Hold utsikten åpen gjennom kartet. | – | 22 × 18 | 4 vinkler | P2 | Døgnrytme | Planlagt |
| `propPhotoGroup` | Group Photo | – | Først bare støvler bak roboten, senere person og robot side om side. Bruk bilderamma. | – | 12 × 10 | 2 motiv | P2 | Døgnrytme | Planlagt |
| `propScoreNote` | Orbit Note | – | Vis tre ringer og en tydelig hake på lappen som blir hengende ved senga. | – | 9 × 10 | uferdig og avkrysset | P2 | Døgnrytme | Planlagt |
| `propBrassKey` | Brass Key | – | Messingnøkkel med rundt hull festet på utsiden av lagerkista. | – | 6 × 10 | ren og anløpt | P2 | Døgnrytme | Planlagt |

## Skjerminnhold · 6

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `screenOrbit` | Orbit Game Screen | – | Tegn banen, en egen prikk og et merke for rekord. Vis også pause, treff og bom. | – | 14 × 9 | 3 ringer, prikk og merke | P2 | Døgnrytme | Planlagt |
| `screenCards` | Solitaire Screen | – | Bytt kortplass uten å endre resten av skjermen. | – | 14 × 9 | bakgrunn og 4 kort | P2 | Døgnrytme | Planlagt |
| `screenSeries` | Series Screen | – | Vis en tydelig åpningssekvens og to silhuetter i samtale. | – | 14 × 9 | 4 bilder | P2 | Døgnrytme | Planlagt |
| `screenMovie` | Archive Film Screen | – | Vis skiftende utsnitt, rulletekst og en dobbel pil ved tilbakespoling. | – | 14 × 9 | 6 bilder | P2 | Døgnrytme | Planlagt |
| `screenGreeting` | Greeting Screen | – | La hånda i opptaket vinke og avslutt med tom skjerm. | – | 14 × 9 | 4 bilder | P2 | Døgnrytme | Planlagt |
| `screenSong` | Music Screen | – | Vis hvilket spor som spiller med tre ulike rytmer. Tilpass feltet til PC og radio. | – | 14 × 9 | 3 spor × 3 bilder | P2 | Døgnrytme | Planlagt |

## Personlige spor · 17

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `personalKnit` | Star Pattern | – | Callums garn, pinner og stjernemønster. Varier antall tagger og vis en løs maske. | – | 16 × 12 | 3 stadier | P3 | Astronauter | Planlagt |
| `personalMotor` | Keepsake Motor | – | Tanks lille motor med skjøt fra lærlingen. Bruk en egen bordmodell. | – | 16 × 14 | lukket og åpen | P3 | Astronauter | Planlagt |
| `personalTug` | Tow Replay | – | Junos opptak av den store og den lille sleperen. Tegn begge fartøy som små silhuetter. | – | 14 × 9 | 4 bilder | P3 | Astronauter | Planlagt |
| `personalVoice` | Lighthouse Recording | – | Walters tidssignal med et svar som kommer til syne ved siden av første lydspor. | – | 14 × 9 | 3 bilder | P3 | Astronauter | Planlagt |
| `personalNegative` | Photo Negative | – | Ivos film med fire grønne finner og en ripe i objektivet. | – | 13 × 6 | 2 vinkler | P3 | Astronauter | Planlagt |
| `personalHarmonica` | Harmonica | – | Kojos lille munnspill med lys overkant og mørke hull. | – | 9 × 5 | 2 vinkler | P3 | Astronauter | Planlagt |
| `personalFolder` | Family Folder | – | Kojos mappe for familiefilmen med håndtegnet symbol på klaffen. | – | 12 × 10 | åpen og lukket | P3 | Astronauter | Planlagt |
| `personalGuitar` | Guitar | – | Declans gitar med mørkt lydhull, avrundet kropp og tydelig hals. | – | 30 × 21 | 2 grep × 3 bilder | P3 | Astronauter | Planlagt |
| `personalBirch` | Birch Knot | – | Tegn knuten som et eget lag over stammen så Declan kan løsne den. | – | 12 × 12 | stram og løs | P3 | Astronauter | Planlagt |
| `personalArcade` | Twin Scoreboards | – | Vis to poenglister i Linhs gamle spill. Marker den nye førsteplassen. | – | 14 × 9 | 2 lister og blå prikk | P3 | Astronauter | Planlagt |
| `personalLetter` | Unopened Letter | – | Harveys konvolutt med et lite bilde av en caps på forsiden. | – | 10 × 8 | brettet, glatt og løftet | P3 | Astronauter | Planlagt |
| `personalChili` | Chili Spice | – | Juns lille krydderglass med røde flak. Fjern korken ved bruk. | – | 6 × 9 | rett og vippet | P3 | Astronauter | Planlagt |
| `personalMargin` | Margin Notes | – | Legg en rettelse i kanten på den åpne boka til Cyrus. | – | 14 × 10 | før og etter | P3 | Astronauter | Planlagt |
| `personalDance` | Dance Steps | – | Tegn de tre nølende trinnene og Amaras siste trinn som et flatt gulvlag. | – | 32 × 32 | 4 avtrykk | P3 | Astronauter | Planlagt |
| `personalRocks` | Three Stones | – | Samiras steiner har forskjellige konturer. Hold krittstrekene i ro når steinene flytter seg. | – | 16 × 9 | 3 steiner og omriss | P3 | Astronauter | Planlagt |
| `personalTablet` | Star Tablet | – | Meis nettbrett med stjernemerke, fri hånd og plass i beltet. | – | 10 × 13 | 2 sider × av og på | P3 | Astronauter | Planlagt |
| `personalStarBook` | Kitchen Constellation | – | Meis svarte bok med seks faste stjerner og den sjuende prikken på eget lag. | – | 14 × 12 | 2 stjernekart | P3 | Astronauter | Planlagt |

## Småting · 12

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `clutterCanPlant` | Tin Can Sprout | – | Kombiner den gamle boksen og stiklingen. Sett planten på benken eller i vinduskarmen. | – | 8 × 13 | 3 størrelser | P1 | Kompakt | Planlagt |
| `clutterEmptyCan` | Empty Can | – | Vis den brukte boksen med åpent lokk før den blir potte. La veltet boks ha flat bunn. | – | 7 × 6 | stående og veltet | P1 | Kompakt | Planlagt |
| `clutterPaperBall` | Crumpled Paper | – | Krøll en skisse til en liten papirkule. Bryt den lyse kanten med to skyggeflekker. | – | 5 × 5 | 3 former | P1 | Kompakt | Planlagt |
| `clutterTrash` | Trash | – | Sett sammen en bit emballasje, en skrukork og en papirbit. Hold gangen synlig. | – | 10 × 6 | 3 små hauger | P1 | Kompakt | Planlagt |
| `clutterCrumbs` | Crumbs | – | Tegn små smuler ved brødskiva og en løs skorpe ved tallerkenen. | – | 9 × 4 | 2 mønstre | P1 | Kompakt | Planlagt |
| `clutterOil` | Oil Smudge | – | Legg avlange fettflekker under kanten på en maskin, med én smal refleks. | – | 11 × 6 | 2 former | P1 | Kompakt | Planlagt |
| `clutterStain` | Dried Spill | – | Tegn tørket søl med mørk rand og en lysere utgave etter avtørking. | – | 12 × 7 | 2 former × 2 stadier | P1 | Kompakt | Planlagt |
| `clutterGreasyPrint` | Greasy Fingerprint | – | Tegn en smal fettstripe på skjermglasset. La den forsvinne under ermet. | – | 5 × 6 | 3 retninger | P1 | Kompakt | Planlagt |
| `clutterGarbageBin` | Waste Bin | – | Fest en liten beholder under benken. La en papirkule stikke opp når den er full. | – | 10 × 12 | tom, halvfull og full | P1 | Kompakt | Planlagt |
| `clutterLoneSock` | Odd Sock | – | La en liten sokk stikke fram under møbelet og gi den en avvikende tåfarge. | – | 6 × 5 | 2 folder | P1 | Kompakt | Planlagt |
| `clutterTape` | Patch Tape | – | Legg en enkelt tapebit på et sprukket håndtak, et bildehjørne eller et bokomslag. | – | 9 × 4 | 3 vinkler | P1 | Kompakt | Planlagt |
| `clutterReceipt` | Old Receipt | – | Liten brun papirlapp med brett og blekte streker ved kaffemaskinen. | – | 6 × 9 | flat og brettet | P1 | Kompakt | Planlagt |

## Stjerner og rom · 12

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `spaceStarField` | Distant stars | – | Nesten svart bunn, spredte svake piksler og lange mørke strekk mellom gruppene. | – | 128 × 128 | 3 sømløse lag | P0 | Arbeidsplan | Planlagt |
| `spaceStarGlint` | Star glint | – | Korte lysarmer på et fåtall stjerner. Hold cockpitens instrumenter tydeligere. | – | 7 × 7 | 4 bilder, også stille | P0 | Forslag | Planlagt |
| `spaceSun` | Main star | – | Varm skive, kornet rand. La skipets solceller lese samme lyskilde. | – | 96 × 96 | Kjerne og korona hver for seg | P1 | Arbeidsplan | Planlagt |
| `spaceWhiteDwarf` | White dwarf | – | Kompakt elfenbenshvit skive over varmelederne i Glødveven. | – | 32 × 32 | Matt og aktiv rand | P3 | Arbeidsplan | Planlagt |
| `spaceNeutron` | Neutron star | – | Svært liten lys kjerne med to skarpe buer i magnetfeltet. | – | 24 × 24 | Fast kjerne og bevegelig bue | P3 | Arbeidsplan | Planlagt |
| `spacePulsar` | Pulsar beam | – | Smal stripe fra nøytronstjerna mot én reflektorrekke om gangen. Ingen skjermblink. | – | 128 × 16 | Sju faser og rolig variant | P3 | Atlas | Planlagt |
| `spaceBlackHole` | Black hole | – | Mørk skive mot buet lysring. Bruk stjernefeltet til å vise hvor lyset bøyes. | – | 128 × 128 | Kjerne, linse og støvbånd | P3 | Arbeidsplan | Planlagt |
| `spaceGravity` | Gravity well | – | Bøy lokale stjernespor rundt en tom kjerne uten å endre resten av bildet. | – | 64 × 64 | 3 soner for avstand | P3 | Arbeidsplan | Planlagt |
| `spaceSolarStorm` | Solar storm | – | Stjernefront med bølgete ytterkant og en løs hale av glødende korn. | – | 128 × 48 | Varsel, front, etterspill | P3 | Arbeidsplan | Planlagt |
| `spaceRadiation` | Radiation belt | – | Svake striper av energipartikler i en bue langs planetens poler. | – | 96 × 32 | Tynn og tett | P3 | Arbeidsplan | Planlagt |
| `spaceWarpTrail` | Warp passage | – | Langstrakte stjernespor med mørkt sentrum. Legg retningsbevegelsen i eget lag. | – | 128 × 64 | Inn, stabil, ut, rolig | P3 | Forslag | Planlagt |
| `spaceDust` | Dust filament | – | Enkelte støvansamlinger ved rester av skrog. Variér bredde, behold svart rom rundt. | – | 64 × 32 | 3 silhuetter | P3 | Forslag | Planlagt |

## Planet og måne · 10

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `planetRock` | Rocky planet | – | Klippekanter og avbrutte mineralbånd. Vis uttak fra bane og behold planeten etter tømming. | – | 96 × 96 | 3 terrenglapper og fast skive | P3 | Arbeidsplan | Planlagt |
| `planetIce` | Ice world | – | Sprekker under en blå rand, innslag av mørk stein i isen. | – | 96 × 96 | 2 isskorper | P3 | Forslag | Planlagt |
| `planetGas` | Gas giant | – | Mørke skybånd på adskilte lag som driver i ulik fart. Ingen landingsflate. | – | 128 × 128 | 3 lag og stormflekk | P3 | Arbeidsplan | Planlagt |
| `planetRing` | Planet rings | – | Tynne brune steinbelter med brudd. Tegn én halvdel bak og én foran planeten. | – | 192 × 64 | Bakre og fremre bue | P3 | Figurvalg | Planlagt |
| `moonRock` | Rocky moon | – | Krater mot mørk galakse. La resten av månen skjule stjernene bak. | – | 48 × 48 | 3 faseformer | P3 | Arbeidsplan | Planlagt |
| `moonIce` | Ice moon | – | Tre distinkte måner rundt samme gassplanet. Én har en smal, skarp blå iskant. | – | 48 × 48 | 3 silhuetter | P3 | Atlas | Planlagt |
| `worldNightSide` | Night side | – | Skyggemaske følger retningen til den lokale stjerna og holder ytterkonturen synlig. | – | 128 × 128 | 4 skivestørrelser | P3 | Forslag | Planlagt |
| `worldCoreSurvey` | Subsurface scan | – | Vis skannede mineralfelt i tverrsnitt fra bane. Marker uttømt sone ved brudd i åra. | – | 64 × 64 | Ukjent, øvre lag, dyp, tømt | P3 | Arbeidsplan | Planlagt |
| `worldGasSurvey` | Gas sampling | – | Vis tegn til uttak i øverste skylag og en liten sky i retning fra planeten. | – | 32 × 32 | Start, drift, slutt | P3 | Arbeidsplan | Planlagt |
| `worldStellarSurvey` | Stellar extraction | – | Liten løkke av lysende stoff ut fra koronaen. Hold den adskilt fra solstorm. | – | 32 × 32 | 3 faser | P3 | Forslag | Planlagt |

## Asteroider · 8

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `rockIron` | Iron asteroid | – | Kantete mørk stein med rødbrun stripe. Reduser massen og fjern siste bit ved tomt felt. | – | 48 × 48 | Hel, ca. halv, siste bit | P1 | Arbeidsplan | Planlagt |
| `rockCopper` | Mixed asteroid | – | Tydelig hovedåre av jern og en smal kobberåre. Begge kan tømmes uavhengig. | – | 48 × 48 | Full, bare jern, bare kobber | P1 | Ferdigheter | Planlagt |
| `rockIce` | Ice fragment | – | Bleke isflak med blå bruddlinjer mellom de to mørke riggene. | – | 32 × 32 | 3 former med 2 bruddstadier | P3 | Atlas | Planlagt |
| `rockSilicate` | Silicate rock | – | Lyse, flate sjikt med sprø kant som skiller dem fra jernmalmen. | – | 32 × 32 | 3 former | P3 | Atlas | Planlagt |
| `rockDeep` | Hidden deposit | – | Et ujevnt indre lag trer fram etter skanning. La oppdaget felt beholde ytre omriss. | – | 32 × 32 | Ukjent, avslørt, tappet | P3 | Arbeidsplan | Planlagt |
| `rockRare` | Rare vein | – | Kort iriserende åre i et brudd. Bruk samme brudd i den sjeldne prøven. | – | 16 × 16 | 2 åremønstre | P3 | Forslag | Planlagt |
| `rockDebris` | Belt debris | – | Bruddstykker til tette belter og kollisjon. Gi de farbare mellomrommene ren bunn. | – | 12 × 12 | 6 størrelser og former | P3 | Arbeidsplan | Planlagt |
| `rockBreak` | Extraction chips | – | Tre korte flak løsner fra kanten av uttaket og glir bort før steinen forsvinner. | – | 16 × 16 | 4 bilder | P1 | Forslag | Planlagt |

## Råstoff · 11

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `stockIronOre` | Iron ore | – | Rustfarget klump med en lys sprekk. Behold hakket på den lille håndlasten. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P1 | Arbeidsplan | Planlagt |
| `stockCopperOre` | Copper ore | – | Brun skive med irrgrønt snitt, tynn kobberåre og en løs splint. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P1 | Ferdigheter | Planlagt |
| `stockScrap` | Metal scrap | – | Bøyd blikk, rusten mutter og kort kabel. Hold omrisset ulikt hele reservedeler. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P1 | Arbeidsplan | Planlagt |
| `stockIce` | Ice | – | Klar kile med hvitt hakk og blå skygge. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P3 | Atlas | Planlagt |
| `stockSilicate` | Silicates | – | Flak i tre lyse lag med forskjøvet forkant. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P3 | Atlas | Planlagt |
| `stockGas` | Raw gas | – | Kort rund patron med frost rundt ventilen og en lys innvendig virvel. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P3 | Atlas | Planlagt |
| `stockStellar` | Stellar sample | – | Robust ampulle med en avrundet gul glød bak en mørk bøyle. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P3 | Forslag | Planlagt |
| `stockTrace` | Trace mineral | – | Liten åre i en asymmetrisk steinprøve. Samme form som skanningen på asteroiden. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P3 | Ferdigheter | Planlagt |
| `stockUnknown` | Unknown sample | – | Matt og umerket prøveglass med et svakt avtrykk som kan byttes ut etter analyse. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P3 | Arbeidsplan | Planlagt |
| `stockRuin` | Ruin fragment | – | Tunge skår med spor av fremmed skrift langs den ene bruddkanten. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P3 | Arbeidsplan | Planlagt |
| `stockExotic` | Exotic matter | – | Dobbelt kammer rundt en skygge som faller mot lyset. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P3 | Forslag | Planlagt |

## Materialer · 11

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `stockIronIngot` | Iron ingot | – | Kort grå barre med bred lys topp og stempel i fronten. Lett å skille fra malm. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P1 | Arbeidsplan | Planlagt |
| `stockCopper` | Copper | – | Oransje metallstykke med avrundet ende og en liten grønn flekk. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P1 | Atlas | Planlagt |
| `stockGlass` | Glass | – | To forskjøvne klare plater med lys diagonal kant og nesten mørk midte. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P1 | Lyset i 15 | Planlagt |
| `stockBrass` | Brass | – | Gyllent metallstykke fra dørbeslag, med matt bakside. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P3 | Lyset i 15 | Planlagt |
| `stockCeramic` | Ceramic | – | Tre tynne elfenbensskiver med grønn patina rundt kanten. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P3 | Atlas | Planlagt |
| `stockRareAlloy` | Rare alloy | – | Vridde metallbånd danner et fast emne med prikket endeflate. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P3 | Atlas | Planlagt |
| `stockFuel` | Refined fuel | – | Lukket beholder med håndtak, smalt nivåvindu og vinklet tut. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P2 | Arbeidsplan | Planlagt |
| `stockWater` | Meltwater | – | Et mørkt vannspeil i en gjennomsiktig kanne med blå kork. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P2 | Forslag | Planlagt |
| `stockCoolant` | Coolant | – | Kort flaske med skårede finner og to kalde striper i bunnen. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P2 | Forslag | Planlagt |
| `stockInsulator` | Insulator | – | Rull med et lyst ytre lag og en avkuttet mørk kjerne. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P2 | Forslag | Planlagt |
| `stockFilm` | Collector foil | – | Halvt utrullet folie med den gylne rutestrukturen fra et samlerfelt. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P3 | Forslag | Planlagt |

## Komponenter · 17

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `stockPlate` | Metal plate | – | Tynn plate med to festehull. La kanten være synlig foran bærerens klær. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P1 | Ferdigheter | Planlagt |
| `stockBeam` | Frame beam | – | Smal profil med tydelig tverrsnitt og påsveiset brakett. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P1 | Forslag | Planlagt |
| `stockFasteners` | Fastener set | – | To ulike bolter, mutter og en stor skive i en liten pose. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P1 | Forslag | Planlagt |
| `stockParts` | Spare parts | – | Hel tannkrans og plugg i skumform. Også lesbar som funn i et vrak. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P1 | Arbeidsplan | Planlagt |
| `stockCable` | Wire coil | – | Kobbertråd rundt et grått nav med én løs ende. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P1 | Forslag | Planlagt |
| `stockPipe` | Pipe section | – | Hult rør med to flenser, klart til montering. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P2 | Forslag | Planlagt |
| `stockValve` | Valve | – | Kompakt ventilhus med ett sidestilt håndhjul. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P2 | Forslag | Planlagt |
| `stockSeal` | Seal | – | To overlappende svarte pakninger med en lys innerkant. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P2 | Forslag | Planlagt |
| `stockCircuit` | Circuit board | – | Kretskort med tre spor og kobberkant mot kontakten. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P2 | Forslag | Planlagt |
| `stockChip` | Logic chip | – | Flat sort brikke med to rader korte bein. Komponent før montering. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P2 | Forslag | Planlagt |
| `stockOptics` | Optical lens | – | Smal ramme med ett buet høylys i grønt glass. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P2 | Forslag | Planlagt |
| `stockHeatLink` | Heat conductor | – | Ravgul tråd i en grafittskinne med delte ender. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P3 | Atlas | Planlagt |
| `stockRobotParts` | Robot parts | – | To hele ledd og en liten aksel. Gjenbruk leddprofilen fra robotene. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P2 | Atlas | Planlagt |
| `stockServo` | Servo | – | Girkasse med kort arm, skive på enden og stripet ledning. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P2 | Forslag | Planlagt |
| `stockCell` | Power cell | – | Sylindrisk celle med flat fot og to poler under lokket. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P2 | Forslag | Planlagt |
| `stockSolarCell` | Solar cell | – | Separat flis med fire mørke felt og en tynn gullsøm. Kan berges. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P3 | Atlas | Planlagt |
| `stockSensor` | Sensor head | – | Kort sylinder med optisk øye og todelt hals bak. | – | 16 × 16 | Ikon og håndlast 8 × 8 | P3 | Forslag | Planlagt |

## Last · 6

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `loadTray` | Parts tray | – | Lav åpen bakke med utskiftbart vareikon midt i og håndtak i begge ender. | – | 16 × 12 | Tom og lastet | P1 | Forslag | Planlagt |
| `loadCrate` | Freight crate | – | Stropper rundt transportkasse med plass til varemerke på fronten. | – | 16 × 16 | Åpen, lukket, spent fast | P2 | Forslag | Planlagt |
| `loadPack` | Cargo sling | – | Kort slynge til robot og drone. Legg 8 × 8-varianten av varen bak bøylen. | – | 16 × 16 | 4 retninger og løsnet | P2 | Forslag | Planlagt |
| `loadPallet` | Construction pallet | – | Synlige plater på en palle ved byggeplassen. Antallet i spillet styrer fyllingsgrad. | – | 32 × 16 | Tom, litt, halv, full | P1 | Forslag | Planlagt |
| `loadSample` | Sealed sample case | – | To låseklemmer og rundt vindu for ukjent eller identifisert prøve. | – | 16 × 16 | Åpen og lukket | P3 | Forslag | Planlagt |
| `loadTransfer` | Item handoff | – | Flytt last mellom hånd, kiste, maskin og robot. Behold én visning av varen gjennom skiftet. | – | 16 × 16 | Gi og ta, 4 retninger | P1 | Arbeidsplan | Planlagt |

## Oppskrift · 9

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `recipeIron` | Smelt iron | – | Vis malm til venstre og barre til høyre. I første test gir én malm én barre. | – | 32 × 16 | Oppskriftsikon | P1 | Arbeidsplan | Planlagt |
| `recipeSection` | Build hull section | – | Vis jernbarre foran en romramme. Gjenbruk den valgte modulens omriss. | – | 32 × 16 | Oppskriftsikon | P1 | Arbeidsplan | Planlagt |
| `recipeLamp` | Make Home Light | – | Kobber og glass ved en lav lysstripe. Nøkkelen forblir på kisten. | – | 32 × 16 | Oppskriftsikon | P1 | Lyset i 15 | Planlagt |
| `recipeCopper` | Smelt copper | – | Vis den irrgrønne kobbermalmen og det avrundede oransje emnet. | – | 32 × 16 | Oppskriftsikon | P1 | Forslag | Planlagt |
| `recipeGlass` | Make glass | – | Flak av silikat ved en klar plate med skarp kant. | – | 32 × 16 | Oppskriftsikon | P3 | Forslag | Planlagt |
| `recipeFuel` | Refine gas | – | Vis rågasspatron og beholder med nivåvindu som ulike utgaver. | – | 32 × 16 | Oppskriftsikon | P3 | Forslag | Planlagt |
| `recipeComponent` | Assemble component | – | Bytt materialene i venstre felt og legg faktisk komponent i høyre felt. | – | 32 × 16 | Mal med 2–5 innganger | P2 | Arbeidsplan | Planlagt |
| `recipeRecycle` | Recycle parts | – | Ødelagt del og sortert skrap i to grupper med synlig mellomrom. | – | 32 × 16 | Oppskriftsikon | P2 | Arbeidsplan | Planlagt |
| `recipeSalvage` | Salvaged recipe | – | Revet industriskisse med plass til en alternativ del oppå originaldiagrammet. | – | 32 × 16 | Skjult og avlest | P3 | Arbeidsplan | Planlagt |

## Sivilisasjon · 9

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `civSpanPort` | Span Builders · harbor | – | Elfenbensfargede ringer med én smal åpning, keramikk og kobbergrønne skjøter. | – | 96 × 96 | Hel, forlatt, delvis demontert | P3 | Folk og maskiner | Planlagt |
| `civSpanJoint` | Span Builders · adapters | – | Lys krage med mange lag eldre overganger. Tegn også liten dekor til reparert dør. | – | 32 × 32 | Krage, åpnet skjøt, dekor | P3 | Folk og maskiner | Planlagt |
| `civWeaver` | Weavers · archive | – | Mørk grafitt, tre smale ravbånd og en blå spiral. La bare én tråd gløde om gangen. | – | 64 × 64 | Kald og tre trinn | P3 | Folk og maskiner | Planlagt |
| `civHuman` | Human shipyards | – | Blå emalje, gule teipbiter og påskrift lagt over eldre merkelapper. | – | 64 × 64 | 3 fasader med flyttestriper | P3 | Folk og maskiner | Planlagt |
| `civYard` | Machine yards | – | Nytt lyst skrog skjøtet på et mye eldre skrog. Del løfteøye og armfester mellom familiene. | – | 96 × 96 | 3 generasjoner overbygg | P3 | Folk og maskiner | Planlagt |
| `civCarrier` | Haulers | – | Ytre slepemaskin med brede sidearmer. Flytt last langsomt sidelengs. | – | 48 × 32 | Fri, griper, sleper | P3 | Folk og maskiner | Planlagt |
| `civCaster` | Casters | – | Korte presser beveger seg i takt. Gi neste generasjon plater ett ekstra hjørne. | – | 48 × 48 | Åpen, presser, slipper | P3 | Folk og maskiner | Planlagt |
| `civGardener` | Gardeners | – | Smal justerbar arm som trekker et solfelt ut av skyggen eller gir plass til et dyr. | – | 48 × 48 | Fester, trekker, hviler | P3 | Folk og maskiner | Planlagt |
| `civUnknown` | Unknown ruins | – | Utbyttbare mønstre for nye ruiner. Kombiner én uvanlig skjøt og én stabil signatur per kultur. | – | 32 × 32 | 3 mønstre og 3 skjøter | P3 | Forslag | Planlagt |

## Sektor · 12

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `sectorNear` | Near Lane | – | Arbeidslys i små vindusgrupper, en heis med en flagrende gardin. La resten ligge mørkt. | – | 96 × 48 | Skift av og på | P3 | Atlas | Planlagt |
| `siteNear` | Evening Side | – | Boligring med nesten hele siden demontert og en rest av korridoren ved den mørke dokka. | – | 128 × 128 | Før og etter demontering | P3 | Atlas | Planlagt |
| `sectorMoon` | Moon Sea | – | Tre ulike månesilhuetter og et tynt isfelt på hver sin side av en mørk gassplanet. | – | 96 × 96 | 3 okkultasjoner | P3 | Atlas | Planlagt |
| `siteMoon` | Two Low Tides | – | Speilvendte gruverigger i hver sin ende av feltet. Begge slukker arbeidslyset samtidig. | – | 96 × 48 | Lys på begge og av på begge | P3 | Atlas | Planlagt |
| `sectorShips` | Ship Field | – | Slepelys i rødt, vrak langs samme akse. Bruk små delte silhuetter på avstand. | – | 32 × 32 | 8 fjerne vrakformer | P3 | Atlas | Planlagt |
| `siteShips` | The Open Street | – | Én tom korridor med en sving, to fartsbøyer og en flyttbar skole utenfor rekka. | – | 96 × 48 | Bøyer, skole og åpen korridor | P3 | Atlas | Planlagt |
| `sectorGlow` | Ember Web | – | Ravfargede varmeledere og et nett av gamle radiatorer. Flytt pulsen utover fra sentrum. | – | 64 × 64 | Start, skjøt, slutt og puls | P3 | Atlas | Planlagt |
| `siteGlow` | The Cloakroom | – | Tydelig blå spiral på vegg, små skall i en rekke og slitasje på lange benker. | – | 96 × 48 | Kaldt, varmer, kjøler | P3 | Atlas | Planlagt |
| `sectorBeat` | Percussion | – | Mørkt måleanlegg rundt en pulsar. Tenn bare én av sju rader med reflektorer per sveip. | – | 64 × 64 | 7 enkeltlag | P3 | Atlas | Planlagt |
| `siteBeat` | The Eighth Beat | – | Løsrevet sensor mot mørket. Det åttende slaget finnes bare på opptaket. | – | 32 × 32 | Sensor og frakoblet kabel | P3 | Atlas | Planlagt |
| `sectorShade` | Shadow Garden | – | Dyson-skall foran stjernene med tynne gullsømmer og frost på skyggesiden. | – | 64 × 64 | Samlere, ytterkant og frost | P3 | Atlas | Planlagt |
| `siteShade` | The Imprint | – | Én stor og tre små utsparinger i solfeltet. Behold kartformen før det minste dyret vokser. | – | 128 × 128 | Opprinnelig og utvidet felt | P3 | Atlas | Planlagt |

## Vrak og berging · 10

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `salvageWreck` | Adrift hull | – | Umerkede vrak med tydelige åpninger for droner. Gjenbruk samme skjøter ved ulike lengder. | – | 64 × 32 | 3 skrog med hele og tømte rom | P2 | Arbeidsplan | Planlagt |
| `salvageFragments` | Floating wreckage | – | Løse paneler, spant og avrevet kabel på egen bane rundt et vrak. | – | 16 × 16 | 6 fragmenter | P2 | Arbeidsplan | Planlagt |
| `salvageBay` | Salvage opening | – | Åpnet plate med synlig krok og last. Tegn også tomt rom for gjenbesøk. | – | 32 × 32 | Stengt, tilgjengelig, tømt | P3 | Arbeidsplan | Planlagt |
| `salvageBeacon` | Distress beacon | – | Skadet bøye med liten ujevn lyspuls. Koble første test til V11. | – | 16 × 16 | Mørk, signal og avlest | P3 | Arbeidsplan | Planlagt |
| `salvageBlackBox` | Data core | – | Mørk kjernemodul med minnekontakter og skadet deksel. | – | 16 × 16 | Stengt og avlest | P3 | Ferdigheter | Planlagt |
| `salvagePlans` | Blueprint | – | Delvis utrullet arbeidstegning med én tydelig maskinkontur. | – | 16 × 16 | Uleselig og tolket | P3 | Arbeidsplan | Planlagt |
| `salvageLog` | Ship log | – | Loggbok med rem og brettet hjørne. Lag også digital databrikke. | – | 16 × 16 | Bok og brikke | P3 | Arbeidsplan | Planlagt |
| `salvageMachine` | Lost machinery | – | Gjenbruk maskinens profil. Legg over fremmede beslag og transportlås fra opphavskulturen. | – | 48 × 48 | Fastsittende og frigjort | P3 | Arbeidsplan | Planlagt |
| `salvageBot` | Derelict robot mount | – | Tomt servicefeste med knekt strømplugg. Sett den skadde roboten i et eget lag. | – | 32 × 32 | Tom og opptatt | P3 | Arbeidsplan | Planlagt |
| `salvageRadio` | Signal recording | – | Bånd med korte radielle signalmerker som gjentas ved avspilling i arkivet. | – | 32 × 16 | Lagret og avspilling | P3 | Arbeidsplan | Planlagt |

## Historie og funn · 21

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `storySvale` | Svale | – | Bergingsskip med avskallet blå maling. Siste E i navnet sitter på den løse luka. | – | 96 × 48 | Lukket, åpen, berget | P1 | Lyset i 15 | Planlagt |
| `storyCoffinReveal` | Coffin recovery | – | Utsparingen i Svale avslører lagerkisten. Gjenbruk kistebildet og fjern det etter berging. | – | 96 × 64 | Skjult, synlig, fjernet | P1 | Lyset i 15 | Planlagt |
| `storyCoffinTape` | Silver tape | – | To sølvstrimler utenpå kisten. Ett hjørne løsner ved første levering. | – | 32 × 16 | Hel, løs, bøyd | P1 | Lyset i 15 | Planlagt |
| `storyKey14` | Key 14 · recovery | – | Nærbilde med to tenner, blå tråd og brikke 14. Bytt til propBrassKey på kistekanten. | – | 16 × 16 | Arkivikon og fall, 4 bilder | P1 | Lyset i 15 | Planlagt |
| `storyManifest` | Svale manifest | – | Liste over last. Egen håndskrift nederst med rød sykkel, lite glass og nøkkelen. | – | 96 × 64 | Liste og nærbilde | P1 | Lyset i 15 | Planlagt |
| `storyHall` | Cabins 14 and 15 | – | To dører uten nøkkelhull, løftede gulvplater og tynn ledning festet i blå masse. | – | 96 × 64 | Tegning og serviceopptak | P1 | Lyset i 15 | Planlagt |
| `storyKeyway` | Switch imprint | – | Nærbilde av limavtrykket ved den hjemmelagde bryteren. Match hakket i den ene tanna. | – | 32 × 32 | Avtrykk og nøkkel lagt over | P1 | Lyset i 15 | Planlagt |
| `storyBrassSwitch` | Home Light switch | – | Liten messingbryter på dørkarmen, koblet til en annen vegg. | – | 16 × 16 | Av og på i fire retninger | P1 | Lyset i 15 | Planlagt |
| `storyHomeLight` | Home Light strip | – | Varm stripe nær gulvet, tent bare når astronauten er i valgt rom. Egen lysmaske. | – | 16 × 16 | Ender, midt og lys av/på | P1 | Lyset i 15 | Planlagt |
| `storyPostPort` | Main Pier | – | Posthavn med en aktiv utgående luke og små stabelhyller i mørke vinduer. | – | 96 × 64 | Sending venter og levert | P3 | Post til tomme hus | Planlagt |
| `storyPostPhoto` | Delivery photos | – | Serie av eget skip med samme halvmåneformede bulk under cockpitvinduet på alle fotografiene. | – | 96 × 64 | Tidlig og dagens skip | P3 | Post til tomme hus | Planlagt |
| `storyPostOrder` | Coffee machine note | – | Konvolutt med deleordre og to ulike skruer ved en kopp. Marker den korte med en sirkel. | – | 32 × 32 | Forseglet og åpnet | P3 | Post til tomme hus | Planlagt |
| `storyBrackish` | Brackwater | – | Opplyst stasjon med små brettroboter foran tomme lugarer og et nedfalt dørskilt. | – | 96 × 64 | Drift og nærbilde | P3 | Post til tomme hus | Planlagt |
| `storyPostBag` | Overdue mail | – | Postsekk der samtlige brev har samme datostempel. | – | 24 × 24 | Hel og brettet ut | P3 | Post til tomme hus | Planlagt |
| `storyPostMaps` | Two delivery maps | – | To kart i samme utsnitt. Maskinaktivitet på ett, en enslig personlig kvittering på det andre. | – | 96 × 64 | Drift, post, ny prikk | P3 | Post til tomme hus | Planlagt |
| `storyRouteSix` | Route 6 | – | Livs lille postskip klemt mellom to større vrak. Marker små bulker på den ene siden. | – | 64 × 32 | Dreier og avdekket side | P3 | Post til tomme hus | Planlagt |
| `storyPostStamps` | Harbor stamps | – | Skuff full av håndstempler som ruller ved vending. Ett merke går igjen på alle fire funn. | – | 32 × 32 | Venstre og høyre | P3 | Post til tomme hus | Planlagt |
| `storyPostBook` | Liv’s route book | – | Slitt rutebok og en ujevn spiral av blyantflis i en konvolutt. | – | 32 × 32 | Bok og forstørret spiral | P3 | Post til tomme hus | Planlagt |
| `storyPostHatch` | Drifting mail slot | – | En fritt drivende postluke med kort stukket inn i glipen. | – | 32 × 32 | Med kort og uten kort | P3 | Post til tomme hus | Planlagt |
| `storyPostcard` | Liv’s postcard | – | Runde og firkantede poststempler og et kryss. Papirkopi til å feste ved pilotsetet. | – | 32 × 24 | Forside, bakside og 16 × 12 | P3 | Post til tomme hus | Planlagt |
| `storyBench` | Waiting room view | – | To måner i en veggrift danner et smil med bulken. Vis benken med firkanten på armlenet. | – | 96 × 64 | Før, sammenfall, etter | P3 | Post til tomme hus | Planlagt |

## Museumsfunn · 11

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `relicStarMap` | Carved star chart | – | Metallplate med fordypninger og små kranser av hull rundt enkelte stjerner. | – | 32 × 32 | Tidlig og sent kart | P3 | Etter stillheten | Planlagt |
| `relicThermal` | Thermal nameplate | – | Seks ulike skallavtrykk gir samme blå spiral. La én tråd bli varm om gangen. | – | 32 × 32 | Kald og seks avtrykk | P3 | Folk og maskiner | Planlagt |
| `relicHandprint` | Moving day plates | – | To plater med fem striper og et lite håndavtrykk som fortsetter over skjøten. | – | 32 × 32 | Delt og sammenføyd | P3 | Folk og maskiner | Planlagt |
| `relicBowl` | Rival’s bowl | – | Bakebolle med firmamerket til den andre riggen og skiftlagenes gruppebilde. | – | 32 × 32 | Bolle, foto og bakside | P3 | Atlas | Planlagt |
| `relicSchool` | School route | – | Håndtegnet skolekart med bakeri og snarveier gjennom vegger uten dører. | – | 32 × 32 | Offisielt og håndtegnet | P3 | Atlas | Planlagt |
| `relicNames` | Two names | – | Veggplate ved ovnen. To glødende navn bytter rekkefølge når platen kjøles ned. | – | 32 × 16 | Kald, stigende, synkende | P3 | Atlas | Planlagt |
| `relicPulse` | Reflector score | – | Sju noter, et øre ved den åttende og et smalt opptak for cockpitens skjerm. | – | 32 × 16 | Noteark og avspilling | P3 | Atlas | Planlagt |
| `relicFrost` | Imprint survey | – | Kart av solfeltet og avtrykket før og etter endringen. La frostkanten forklare omrisset. | – | 32 × 32 | To tidspunkter | P3 | Atlas | Planlagt |
| `relicDatabase` | Alien database | – | Delbar minnetavle med ett preg fra kulturen den kommer fra. | – | 24 × 24 | Taus, analysert, oversatt | P3 | Arbeidsplan | Planlagt |
| `relicOrigin` | Provenance marks | – | Små opprinnelsesmerker fra de fire samfunnene. Behold samme slitasje i lager og museum. | – | 8 × 8 | 4 merker og tre grader slitasje | P3 | Forslag | Planlagt |
| `relicCore` | Relic core | – | Sjeldent innvendig mønster, synlig gjennom et tynt deksel ved undersøkelse. | – | 16 × 16 | Hel og undersøkt | P3 | Forslag | Planlagt |

## Forlatte skip · 30

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `wreckV01` | The Shortcut | – | Kort ferje med lange vindusbånd og et mykt opplyst passasjerdekk. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V01 · Snarveien | Planlagt |
| `wreckV02` | Wood Anemone | – | Flytende vaskeri med gul trakt i baugen og reklamebøye. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V02 · Hvitveis | Planlagt |
| `wreckV03` | Hold Your Breath | – | Fotostudio med bred glassvegg, tørkesnor og jakke over en stol. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V03 · Hold pusten | Planlagt |
| `wreckV04` | The Adapter | – | Keramiske trekkspillbelger mellom to deler av en gammel havn. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V04 · Mellomstykket | Planlagt |
| `wreckV05` | Encore | – | Mørkt teaterskrog der to røde gardiner går fra hverandre når en drone nærmer seg. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V05 · Ekstranummer | Planlagt |
| `wreckV06` | Sunbreak | – | Ombygd tankskip med malt sol og snor ned fra bulkete tordenplate. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V06 · Syden | Planlagt |
| `wreckV07` | Borrowed Sky | – | Uthult iskule med nåletynne lyspunkter over lys keramikk. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V07 · Lånt himmel | Planlagt |
| `wreckV08` | Capricorn | – | Slepebåt med gjennomsiktig prøveklokke og skuff der røde steiner ligger i rekker. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V08 · Steinbukken | Planlagt |
| `wreckV09` | Winter Skin | – | Svart arkivskrog under flere lag rim. En plate er igjen i pressa. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V09 · Vinterhuden | Planlagt |
| `wreckV10` | Good Friday | – | Utebord med hull i plata, blå og oransje stolrekker på hver sin side. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V10 · Langfredag | Planlagt |
| `wreckV11` | Night Watch | – | Bergingsfartøy med signalbøye, mottakere og et mørkt miksebord. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V11 · Bikkjevakt | Planlagt |
| `wreckV12` | The Guest Bed | – | Lyst skip med rader av hevbare staver og mørkt omriss av en hale på gulvet. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V12 · Gjestesenga | Planlagt |
| `wreckV13` | Last Spot | – | Liten sleper med begge gripeklør i eget løfteøye og en bit metall under den ene. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V13 · Restplass | Planlagt |
| `wreckV14` | Deep Draft | – | Dykkerskip med gul draktrad og en garderobedør som speiler en kamerahånd. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V14 · Dypgang | Planlagt |
| `wreckV15` | The Plummet | – | Måleskip med fotokapsel. Sett samme silhuett to steder i vrakrekka. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V15 · Loddet | Planlagt |
| `wreckV16` | Against the Sun | – | Ringformet scene, blanke halvmåner og ravtråd som går gjennom små porter. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V16 · Motsols | Planlagt |
| `wreckV17` | Darning Needle | – | Liten maskin sitter i endeknuten på en lang radiatorsøm med to grønne lys. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V17 · Stoppenåla | Planlagt |
| `wreckV18` | Far Sight | – | Observatorium med et stort utfoldet speil mot et gammelt solseil. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V18 · Langsynt | Planlagt |
| `wreckV19` | Proofreader | – | Skriverlekter med mørke arbeidsbord og tynne rimlag over varm skrift. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V19 · Korrektur | Planlagt |
| `wreckV20` | Dormancy | – | Svarte frøkuler og hule røtter rundt styrehuset med en sprukken glassvegg. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V20 · Dvalen | Planlagt |
| `wreckV21` | Saturday Night | – | Motorløs dansesal med speilkule og en dansende kontur ute på skroget. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V21 · Lørdag kveld | Planlagt |
| `wreckV22` | Stowaway | – | Solseil med sju runde hull, sju kameraer og en stol utenpå observatoriet. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V22 · Blindpassasjer | Planlagt |
| `wreckV23` | Halfway | – | To skipshalvdeler med egen motor, åpent mellomrom og slitte keramikkhåndtak. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V23 · Halvveis | Planlagt |
| `wreckV24` | Looking In | – | Arkivskip med et belte av steinansikter. Ett øye åpnes på skyggesiden. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V24 · Innsyn | Planlagt |
| `wreckV25` | Good Night, Iben | – | Sendeskip med ringantenner og et lite ur på armlenet i senderrommet. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V25 · God natt, Iben | Planlagt |
| `wreckV26` | Foliage | – | Skogskip med én bjørk i liten potte ute i en sprekk, rette stubberekker innenfor. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V26 · Lauvet | Planlagt |
| `wreckV27` | The Weight of Summer | – | Fire lange armer spenner ut et svart nett. Venstre kant bøyer seg svakt. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V27 · Vekten av en sommer | Planlagt |
| `wreckV28` | For Rent | – | Ferge med hule skall i stativer. Skill mellom hjul, føtter og svømmeblærer. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V28 · Utleie | Planlagt |
| `wreckV29` | Southern Seam | – | Langt skrog med små hjul langs ryggen. Der hjulene mangler, slipper en stripe sollys ut. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V29 · Sydsømmen | Planlagt |
| `wreckV30` | From Here | – | Modellskip med en kjent liten lugar og en stripe tørket kaffe langs veggen. | – | 64 × 40 | Fjern 16 × 10, nær og berget | P3 | V30 · Herfra | Planlagt |

## Vrakfunn · 30

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `findV01` | Teddy ticket roll | – | Billettrull med voksenfigur og bamse på siste billett. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V01 · Snarveien | Planlagt |
| `findV02` | Floral sleeve | – | Den første lappede dressen har blomstrete venstre erme. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V02 · Hvitveis | Planlagt |
| `findV03` | Double negative | – | To negativer, de fire grønne finnene fra A01 vises bare i glasset. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V03 · Hold pusten | Planlagt |
| `findV04` | Open hands | – | Plakett med to åpne hender som griper inn i hverandre. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V04 · Mellomstykket | Planlagt |
| `findV05` | Season pass | – | Slitt kort med seks små ord på baksiden og et lesbart setemerke. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V05 · Ekstranummer | Planlagt |
| `findV06` | Tin roof tape | – | Opptak av regn på blikktak med et kort brudd ved latteren. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V06 · Syden | Planlagt |
| `findV07` | Copper kneepad | – | Én polert side og ett skarpt farget speilpunkt. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V07 · Lånt himmel | Planlagt |
| `findV08` | Threaded stone | – | Rød stein med skrueavtrykk og senere gjenger etter A03. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V08 · Steinbukken | Planlagt |
| `findV09` | Floor disc | – | Rundt gulvstykke der et navn kommer fram ved opptining. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V09 · Vinterhuden | Planlagt |
| `findV10` | Folding tabletop | – | Sammenleggbar bordplate med et mindre hull for de yngste. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V10 · Langfredag | Planlagt |
| `findV11` | Breathing record | – | Logg og opptak med to pusterytmer som skilles i E03. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V11 · Bikkjevakt | Planlagt |
| `findV12` | Tail mold | – | Avstøpning med plass til en hale kveilet tre ganger. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V12 · Gjestesenga | Planlagt |
| `findV13` | Serial fragment | – | Metallbit med sleperens serienummer og et tydelig ekstra nitall. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V13 · Restplass | Planlagt |
| `findV14` | Contact sheet | – | Bilder av dykkeren og tre gule fingre i speilet fra A06. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V14 · Dypgang | Planlagt |
| `findV15` | Approach permits | – | To tillatelser med samme klokkeslett og hver sin kursrettelse. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V15 · Loddet | Planlagt |
| `findV16` | Stage shard | – | Et scenestykke der siste akt vises ved nedkjøling. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V16 · Motsols | Planlagt |
| `findV17` | Lit spool | – | Trådsnelle med et grønt lyspunkt i hver ende. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V17 · Stoppenåla | Planlagt |
| `findV18` | Glass photograph | – | En mann i gult rekker opp hånda ved trappa på en lys glassplate. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V18 · Langsynt | Planlagt |
| `findV19` | Heated glyph | – | Ett ravgult tegn mellom to kalde pinsettspisser. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V19 · Korrektur | Planlagt |
| `findV20` | Window twig | – | Kvist med ett gjennomsiktig kulevindu som lukkes i mørket. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V20 · Dvalen | Planlagt |
| `findV21` | Dance floor tile | – | Tre lysende fottrinn med plass til robotens fjerde. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V21 · Lørdag kveld | Planlagt |
| `findV22` | Giant cuffs | – | Mansjetter i to størrelser, én med en tråd som peker mot A09. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V22 · Blindpassasjer | Planlagt |
| `findV23` | Split coupling | – | To støvete koblingshalvdeler som passer når de legges sammen. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V23 · Halvveis | Planlagt |
| `findV24` | Stone lens | – | Steinlinse med eget skip sett fra innsiden av motoren. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V24 · Innsyn | Planlagt |
| `findV25` | Evening dial | – | Urskive som viser kveldstiden på forrige sted og halv to i E05. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V25 · God natt, Iben | Planlagt |
| `findV26` | Collector leaf | – | Grønt blad med små gullfargede ruter som på solsamlerne. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V26 · Lauvet | Planlagt |
| `findV27` | Frost readings | – | Fire vektkurver. Den nederste bøyer opp like ved slutten. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V27 · Vekten av en sommer | Planlagt |
| `findV28` | Forty hands | – | Messingmynt med en tett krans av små håndavtrykk. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V28 · Utleie | Planlagt |
| `findV29` | Sunlit drawings | – | Brettede tegninger av vekster i solstripa. To ansikter deler hals på det siste. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V29 · Sydsømmen | Planlagt |
| `findV30` | Tiny cup | – | En miniatyrkopp med skår og en skrue inni. Behold hakket i E06. | – | 32 × 32 | Museumsbilde og 16 × 16 ikon | P3 | V30 · Herfra | Planlagt |

## Fremmed liv · 12

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `encounterA01` | Glassfin | – | Fire grønne finner og en rift i den ene. Tegn kun i refleksjoner fra cockpit og skje. | – | 32 × 16 | Følger lys, hviler · V03 | P3 | A01 · Glassfinnen | Planlagt |
| `encounterA02` | The Prompter | – | Høy, blek skikkelse med fire hender mot glass og hals, tre øyne på skrå. | – | 48 × 80 | Mimer, blunker, stanser · V05 | P3 | A02 · Suffløren | Planlagt |
| `encounterA03` | Red Bell | – | Gjennomsiktig klokke med mørkerød rand og småstein som triller opp langs innsiden. | – | 128 × 128 | Vender, slipper, stein · V08 | P3 | A03 · Rødklokka | Planlagt |
| `encounterA04` | Sky Oyster | – | Søm i blå is med tre perler i månens stilling. En fjerde perle følger skipet. | – | 128 × 64 | Lukket, åpen, følger · V07 | P3 | A04 · Himmeløstersen | Planlagt |
| `encounterA05` | The Bedmakers | – | Små kalkhvite dyr med åtte bein bærer hvert sitt skår og bygger to avtrykk på skroget. | – | 16 × 16 | Bærer, legger, to reir · V12 | P3 | A05 · De som rer opp | Planlagt |
| `encounterA06` | The Yellow Pilot | – | Gul drakt, tre fingre og lysstreker bak glasset. Vis en kopi av eget skip i åpningen. | – | 24 × 32 | Vinker og leder · V14/V15 | P3 | A06 · Losen i gult | Planlagt |
| `encounterA07` | The Readers | – | Oval celle i verkstedvinduet, varm krøll i midten. Del sidelengs og samle tilbake. | – | 16 × 16 | 1, 2, 4, 2, 1 · V19 | P3 | A07 · Leserne | Planlagt |
| `encounterA08` | The First Seated | – | Skikkelse med iriserende øyevifte i en frøkule. En stol vokser fram overfor piloten. | – | 64 × 64 | Folder ut, sitter, reiser · V16/V20 | P3 | A08 · Den som sitter først | Planlagt |
| `encounterA09` | Seven Eyes | – | Stor møll i le av seilet. Tegn sju lyse flekker og to leddete armer som kan strekkes ut. | – | 128 × 80 | Sju flekker lukkes i tur · V22 | P3 | A09 · Syvøye | Planlagt |
| `encounterA10` | The Other Side | – | To bleke armer rundt et svart øye med skipets vindu og en fremmed stue i pupillen. | – | 96 × 96 | Åpner, følger, lukker · V24/V25 | P3 | A10 · Den andre siden | Planlagt |
| `encounterA11` | The Youngest | – | Svart rokke med gullrand, frost under finnen og tre overgrodde paneler. Matcher avtrykket. | – | 160 × 96 | Bretter seg ut, frostfall · V27 | P3 | A11 · Den yngste | Planlagt |
| `encounterA12` | Those Who See Us Off | – | To sølvhvite ansikter ser hver sin vei. Løs hånd setter et hvitt skår på cockpitkarmen. | – | 32 × 32 | Følger, banker, gir · V29/V30 | P3 | A12 · De som ser oss dra | Planlagt |

## Arkivscener · 6

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `archiveE01` | Front Row | – | Samme sete i en fotoserie, så bare en frakk på stolryggen og en lapp bak skuespilleren. | – | 128 × 72 | Før og etter · V03/V05 | P3 | E01 · En plass på første rad | Planlagt |
| `archiveE02` | Sunday Weather | – | Tolv merkede lydkassetter i en skuff og regndråper over en kuppel. | – | 128 × 72 | Tørt, yr, styrtregn · V06/V10 | P3 | E02 · Søndagsvær | Planlagt |
| `archiveE03` | Under the Chair | – | Klipp fra setebelgen til slepepumpa. Når pumpa stopper, står ett fjernt lydspor igjen. | – | 128 × 72 | To spor, stopp, svar · V11/V13 | P3 | E03 · Under stolen | Planlagt |
| `archiveE04` | An Aisle Seat | – | En seterad vokser frem i frøkula. Én stol vender seg mot spilleren og får armlene. | – | 128 × 72 | Vekst, vending, hvile · V16/V20 | P3 | E04 · Et sete ved gangen | Planlagt |
| `archiveE05` | Thursdays | – | Tre siste dansetrinn, en halv billett og en klokke som stiller seg på halv to. | – | 128 × 72 | Trinn og klokke · V21/V25 | P3 | E05 · Torsdager | Planlagt |
| `archiveE06` | One Missing Thing | – | Brett ut arket, sett koppen i sirkelen og la et sølvhvitt ansikt løfte sin kopp. | – | 128 × 72 | Papir, kopp, hilsen · V29/V30 | P3 | E06 · En ting som manglet | Planlagt |

## Meny · 13

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `uiMark` | Game emblem | – | Silhuett av det lille skipet mot en smal lysbue, uten bokstaver. | – | 32 × 32 | Hel og liten 16 × 16 | P0 | Forslag | Planlagt |
| `uiStart` | Title backdrop | – | Komponer planet med ringer mot svarte flater. Bruk stjerneflisene og planetRing. | – | 192 × 108 | Bakgrunn og separat planet | P0 | Figurvalg | Planlagt |
| `uiCrewCard` | Crew card | – | Varm kant og hjørnemerke rundt én av de 14 figurene. Lag én delt ramme. | – | 32 × 48 | Vanlig, fokus, valgt | P0 | Figurvalg | Planlagt |
| `uiCrewPod` | Portrait booth | – | Mørk visningsnisje med turkis sokkel. Bruk valgt figur oppå sokkelen. | – | 64 × 80 | Bakplate, felt og sokkel | P0 | Figurvalg | Planlagt |
| `uiBoard` | Board button | – | Bred ravfarget knapp med dobbel pil, tilpassbar midtdel og mørk underside. | – | 48 × 16 | Normal, fokus, trykket | P0 | Figurvalg | Planlagt |
| `uiCrewSwap` | Switch astronaut | – | To motstilte profilkonturer med kort pil imellom. | – | 16 × 16 | Normal og aktiv | P0 | Figurvalg | Planlagt |
| `uiNew` | New journey | – | Liten tom loggbok og en stjerne over hjørnet. | – | 16 × 16 | Normal og aktiv | P1 | Forslag | Planlagt |
| `uiContinue` | Continue journey | – | Lagret rute med liten skipssilhuett på siste punkt. | – | 16 × 16 | Normal og aktiv | P1 | Forslag | Planlagt |
| `uiSave` | Save slot | – | Ramme til et utsnitt av skipet med felt for siste lagring. | – | 64 × 36 | Ledig, lagret, låst, feil | P2 | Forslag | Planlagt |
| `uiBackup` | Save transfer | – | En enkel lagringsbrikke med pil inn eller ut. | – | 16 × 16 | Importer og eksporter | P2 | Arbeidsplan | Planlagt |
| `uiOptions` | Options | – | Tre forskjøvne skyvebrytere i samme stil som skipets paneler. | – | 16 × 16 | Normal og aktiv | P1 | Forslag | Planlagt |
| `uiAudio` | Sound control | – | Høyttaler med tre små lydfronter som forsvinner ved demping. | – | 16 × 16 | Av, lav, høy | P2 | Forslag | Planlagt |
| `uiMotion` | Reduced motion | – | Tre bevegelsesstreker bak en stjerne. Egen rolig variant med fast stjerne. | – | 16 × 16 | Normal og aktiv | P2 | Forslag | Planlagt |

## Betjening · 23

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `uiFrame` | Window frame | – | Delt metallramme med uavhengige hjørner og rette stykker som kan strekkes. | – | 24 × 24 | 9 felt | P1 | Forslag | Planlagt |
| `uiTab` | Tab strip | – | Overlappende metallflik med lys underkant på åpen fane. | – | 24 × 12 | Normal, valgt, deaktivert | P1 | Forslag | Planlagt |
| `uiButton` | Action button | – | Korte skrå kanter og én piksel bunnskygge. Hold senteret tomt. | – | 24 × 16 | Normal, fokus, trykt, av | P1 | Forslag | Planlagt |
| `uiFocus` | Keyboard focus | – | Lys, brutt dobbeltkontur uten fyll for tastaturnavigasjon. | – | 16 × 16 | 4 hjørner og 4 kanter | P0 | Forslag | Planlagt |
| `uiArrow` | Navigation arrows | – | Tretrinns pilspiss med separat kort skaft. | – | 8 × 8 | 4 retninger | P0 | Forslag | Planlagt |
| `uiClose` | Dismiss | – | Kryss med to like diagonaler og tydelig midtpunkt. | – | 10 × 10 | Hvile, fokus, trykt | P1 | Forslag | Planlagt |
| `uiBack` | Back | – | Pil med knekk og bred hale. | – | 12 × 12 | Normal og aktiv | P1 | Forslag | Planlagt |
| `uiCount` | Quantity controls | – | Pluss og minus med samme strekbredde og midtstilling. | – | 12 × 12 | Øk, reduser, deaktivert | P1 | Forslag | Planlagt |
| `uiTick` | Checkbox | – | Liten plate med fast avkrysning eller strek ved delvalg. | – | 12 × 12 | Tom, valgt, delt | P1 | Forslag | Planlagt |
| `uiSwitch` | Toggle | – | Kort glidespor med en tapp i hver ende. | – | 20 × 10 | Av, på, låst | P1 | Forslag | Planlagt |
| `uiSlider` | Slider | – | Smal skinne med høye endestopp og separat grep. | – | 24 × 8 | Spor, grep, fyll | P1 | Forslag | Planlagt |
| `uiScroll` | Scroll bar | – | Delbart loddrett og vannrett spor med riflet grep. | – | 8 × 24 | Begge akser | P1 | Forslag | Planlagt |
| `uiHint` | Tooltip | – | Mørk plate med trekantet peker som kan sitte på alle sider. | – | 16 × 16 | 4 pekere og ramme | P1 | Forslag | Planlagt |
| `uiKeys` | Key cap | – | Tast med senket front og tom trykkflate. Legg eventuelle tegn over i spillet. | – | 12 × 12 | Hvile og trykket | P0 | Forslag | Planlagt |
| `uiMouse` | Mouse input | – | Pekeenhet med separat venstre felt, høyre felt og hjul. | – | 12 × 16 | Klikk, dra, rull | P0 | Forslag | Planlagt |
| `uiCursor` | Action cursor | – | Lys markør med mørk kant og presis spiss. | – | 12 × 12 | Pek, hånd, grep, slipp | P1 | Forslag | Planlagt |
| `uiDrag` | Move handle | – | To rader gripenupper på ordrekort med skyggekant ved løft. | – | 8 × 12 | Fri, løftet, låst | P1 | Forslag | Planlagt |
| `uiZoom` | Zoom control | – | Lupe med utskiftbart pluss, minus og ramme for tilpasning. | – | 12 × 12 | Inn, ut, pass inn | P0 | Forslag | Planlagt |
| `uiView` | Observation mode | – | Åpent øye og tynn lukket bue for å skjule grensesnittet. | – | 12 × 12 | Vis og skjul | P0 | Forslag | Planlagt |
| `uiExpand` | Full screen | – | Fire utadvendte hjørner og fire innovervendte hjørner. | – | 12 × 12 | Fullskjerm og vindu | P1 | Forslag | Planlagt |
| `uiGrid` | Grid control | – | Tre rader og kolonner med ett uthevet kryss i midten. | – | 12 × 12 | Av og på | P0 | Forslag | Planlagt |
| `uiFilter` | Filter and sort | – | Trakt, stigende stolper og pil for omvendt rekkefølge. | – | 12 × 12 | 3 ikoner | P2 | Forslag | Planlagt |
| `uiPin` | Pin panel | – | Kort tegnestift lagt på skrå eller stukket loddrett ned. | – | 12 × 12 | Løs og festet | P2 | Forslag | Planlagt |

## Spillpanel · 23

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `uiTopBar` | Ship status strip | – | Tynn ramme med delbare seksjoner for ressurser, strøm og motordata. | – | 64 × 16 | Endestykker og skillelinjer | P1 | Arbeidsplan | Planlagt |
| `uiRoom` | Room details | – | Miniatyr av valgt rom sett ovenfra med egne lag for dør og brukspunkt. | – | 32 × 32 | Tomt og møblert | P1 | Arbeidsplan | Planlagt |
| `uiMachine` | Machine panel | – | Tydelig skille mellom oppskrift, inngående varer, resultat og kø. | – | 72 × 48 | Bakplate og skillefelt | P1 | Arbeidsplan | Planlagt |
| `uiStorage` | Storage panel | – | Materialrader med hvert sitt tallfelt for disponibel og reservert mengde. | – | 72 × 32 | Fane, rad og låst felt | P1 | Arbeidsplan | Planlagt |
| `uiSlot` | Inventory slot | – | Innfelt firkant rundt 16 px vare med ledig hjørne til antall. | – | 20 × 20 | Tom, fylt, valgt, reservert | P1 | Arbeidsplan | Planlagt |
| `uiAstronaut` | Astronaut panel | – | Portrettsokkel, felt for last og valgt oppgave. Del grafikken med figurvalget. | – | 64 × 48 | Bakplate og utstyrsplasser | P1 | Arbeidsplan | Planlagt |
| `uiOrder` | Order card | – | Kort med innrykk for vare, status og framdrift. Hold dragrepet utenfor motivet. | – | 48 × 32 | Venter, aktivt, ferdig | P1 | Arbeidsplan | Planlagt |
| `uiBelt` | Build queue | – | Samlebånd nederst på skjermen med ruller og ledd som kan gjentas. | – | 32 × 12 | Ender og 4 bilder | P1 | Arbeidsplan | Planlagt |
| `uiDrop` | Queue insertion | – | Dobbel loddrett markering mellom kortene ved endret prioritet. | – | 8 × 32 | Gyldig og sperret | P1 | Arbeidsplan | Planlagt |
| `uiActivity` | Current task | – | Smal aktivitetsramme med ikonplass og progresspor. Skjul i observasjonsmodus. | – | 48 × 12 | Start, går, avbrutt | P1 | Arbeidsplan | Planlagt |
| `uiGauge` | Progress gauge | – | Todelt skinne med egen fyllkant og hakk ved delmål. | – | 32 × 8 | Tom, fyll, full | P1 | Arbeidsplan | Planlagt |
| `uiPower` | Power distribution | – | Fordelingsskinne med plasser for kilder, lagring og aktive forbrukere. | – | 64 × 32 | Normal og underskudd | P2 | Arbeidsplan | Planlagt |
| `uiFleet` | Robot assignments | – | Kort med robotprofil, batterispor, rollemerke og felt til bærerens last. | – | 48 × 24 | Aktiv, ledig, venter | P2 | Arbeidsplan | Planlagt |
| `uiDrone` | Drone roster | – | Smal flystripe med startpunkt, mål og egen bås for returnert drone. | – | 48 × 16 | Ute, retur, dokket | P2 | Arbeidsplan | Planlagt |
| `uiChart` | Statistics panel | – | Diagnoseramme og tre markørformer til produksjon, forbruk og framdrift. | – | 64 × 32 | Ramme, sirkel, strek, rute | P2 | Arbeidsplan | Planlagt |
| `uiResearch` | Research tree | – | Tomme noder med tilkoblinger for flere forutsetninger og skjult gren. | – | 24 × 24 | Ukjent, klar, aktiv, ferdig | P3 | Arbeidsplan | Planlagt |
| `uiResearchLink` | Research links | – | Smale forbindelser, hjørner, grein og retningspil mellom nodene. | – | 8 × 8 | Rett, sving, delt og låst | P3 | Arbeidsplan | Planlagt |
| `uiResearchGoal` | Research target | – | Ring med liten vimpel over valgt mål og svakere merke på delmål. | – | 16 × 16 | Normal og aktiv | P3 | Arbeidsplan | Planlagt |
| `uiDiscovery` | Discovery book | – | Åpent register med mørk silhuett for ukjent funn og plass til opphav. | – | 64 × 48 | Ukjent, funnet, analysert | P3 | Arbeidsplan | Planlagt |
| `uiLogs` | Ship log panel | – | Datakassett med tre felt til funn, livet om bord og neste spor. | – | 64 × 48 | Lest og ulest | P3 | Ferdigheter | Planlagt |
| `uiPlayback` | Recording controls | – | Små symboler for å lytte til en arkivmelding på eget initiativ. | – | 12 × 12 | Spill, pause, stopp, omstart | P3 | Forslag | Planlagt |
| `uiMuseum` | Museum record | – | Ramme der den faktiske gjenstanden står over en egen stripe til opphavsmerke. | – | 48 × 56 | Tom plass og utstilt | P3 | Arbeidsplan | Planlagt |
| `uiCompare` | Equipment comparison | – | To parallelle utstyrsfelt og tredelt merke for fordel, likhet og ulempe. | – | 48 × 24 | Bedre, likt, svakere | P3 | Forslag | Planlagt |

## Navigasjon · 14

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `uiRadar` | Radar scope | – | Dempet rund skjerm med knekkmerker i ytterkant og sentrumsmotiv. | – | 64 × 64 | Ramme, ring og sveip | P1 | Arbeidsplan | Planlagt |
| `uiShipDot` | Player ship marker | – | Åpen trekant med lys nese som viser eget skip og kurs. | – | 8 × 8 | 8 retninger | P1 | Arbeidsplan | Planlagt |
| `uiRadarBody` | Celestial markers | – | Stjerne, stor skive, liten halvmåne og steinklynge på radaren. | – | 8 × 8 | 4 symboler | P1 | Arbeidsplan | Planlagt |
| `uiRadarSite` | Site markers | – | Smal stasjonsring, brukket vrak og ufullstendig ruin på kartet. | – | 8 × 8 | 3 symboler | P3 | Arbeidsplan | Planlagt |
| `uiRadarEvent` | Signal markers | – | Konsentriske buer for signal og åpen diamant for uidentifisert funn. | – | 8 × 8 | 2 symboler | P3 | Arbeidsplan | Planlagt |
| `uiRoute` | Waypoint marker | – | Liten vimpel og en tydelig retningspil for mål utenfor skjermen. | – | 12 × 12 | På kart og ved kanten | P1 | Arbeidsplan | Planlagt |
| `uiTrack` | Course trail | – | Avbrutt spor med kursknekk. Lag også tangent som viser trygg stopp. | – | 8 × 8 | Rett, sving og stopp | P1 | Arbeidsplan | Planlagt |
| `uiPilot` | Flight mode | – | Styrekrans for manuell flyging og parallell kurslinje for autopilot. | – | 16 × 16 | Manuell, automatisk, venter | P1 | Arbeidsplan | Planlagt |
| `uiThrust` | Thrust display | – | Tre avsmalnende søyler og én omvendt pil til bremsing. | – | 16 × 16 | Hvile, skyv, brems | P1 | Arbeidsplan | Planlagt |
| `uiFuel` | Fuel gauge | – | Liten dråpe, tankkant og egen bunnstripe når nivået er kritisk. | – | 16 × 16 | Full, halv, lav, tom | P2 | Arbeidsplan | Planlagt |
| `uiBattery` | Battery gauge | – | Batteriramme med fyllsegmenter og eget lyn ved lading. | – | 16 × 8 | 4 fyllgrader og lading | P1 | Arbeidsplan | Planlagt |
| `uiSpeed` | Speed dial | – | Halvsirkelformet måler med separat nål og hakk for cruise. | – | 24 × 16 | Ramme og nål | P2 | Arbeidsplan | Planlagt |
| `uiScan` | Survey reticle | – | Fire korte hjørner rundt et undersøkt legeme, med et smalt skannefelt. | – | 16 × 16 | Søker, låst, ferdig | P3 | Arbeidsplan | Planlagt |
| `uiZoomMap` | System overview | – | Tre forskjøvne avstandsmerker for dekk, skip og solsystem. | – | 16 × 16 | 3 symboler | P3 | Forslag | Planlagt |

## Varsler · 15

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `uiToast` | Notification strip | – | Lav ramme med plass til ett statussymbol. Skal gli inn uten å dekke astronauten. | – | 64 × 16 | Normal og kritisk | P1 | Arbeidsplan | Planlagt |
| `uiMissing` | Missing goods | – | Tom kasse med ett åpent hjørne og stiplet varekontur. | – | 12 × 12 | Kompakt og fokus | P1 | Arbeidsplan | Planlagt |
| `uiReserved` | Reserved goods | – | Hengelås over fylt varefelt. | – | 12 × 12 | Kompakt og fokus | P1 | Arbeidsplan | Planlagt |
| `uiShortage` | Power shortage | – | Lyn brutt av en mørk spalte. | – | 12 × 12 | Kompakt og fokus | P1 | Arbeidsplan | Planlagt |
| `uiCapacity` | Capacity reached | – | Tre fylte sokler og én ventende brikke. | – | 12 × 12 | Kompakt og fokus | P2 | Arbeidsplan | Planlagt |
| `uiBlocked` | Blocked path | – | Avbrutt fotspor ved en kort tverrbjelke. | – | 12 × 12 | Kompakt og fokus | P0 | Arbeidsplan | Planlagt |
| `uiPause` | Paused job | – | To korte stolper inne i en åpen sirkel. | – | 12 × 12 | Kompakt og fokus | P1 | Arbeidsplan | Planlagt |
| `uiDone` | Completed job | – | Kryss av i nedre kant av kortet. | – | 12 × 12 | Kompakt og fokus | P1 | Arbeidsplan | Planlagt |
| `uiFault` | Service needed | – | Kontur av nøkkel over et tannhjul med knekt tann. | – | 12 × 12 | Kompakt og fokus | P2 | Arbeidsplan | Planlagt |
| `uiCrash` | Collision warning | – | To motstående neser med glippe og et kort glimt imellom. | – | 12 × 12 | Kompakt og fokus | P2 | Arbeidsplan | Planlagt |
| `uiDanger` | Hazard nearby | – | Skravert trekant med utbyttbar kjerne for stråling, storm og gravitasjon. | – | 12 × 12 | 3 faresymboler | P3 | Arbeidsplan | Planlagt |
| `uiDiscoveryAlert` | New discovery | – | Åpen arkivmappe med en liten stjerne i hjørnet. | – | 12 × 12 | Kompakt og fokus | P3 | Arbeidsplan | Planlagt |
| `uiHelp` | Distress call | – | Bøye med parvise signalbuer. | – | 12 × 12 | Kompakt og fokus | P3 | Arbeidsplan | Planlagt |
| `uiStorageError` | Save error | – | Brikke med knekt hjørne og en egen pil til eksport. | – | 12 × 12 | Kompakt og fokus | P2 | Arbeidsplan | Planlagt |
| `uiSession` | Read-only session | – | To forskjøvne vinduer, det ene med lås. | – | 12 × 12 | Kompakt og fokus | P2 | Arbeidsplan | Planlagt |

## Fag · 9

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `skillEngineering` | Engineering | – | Spant og en vinkel. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |
| `skillMechanics` | Mechanics | – | Nøkkel over tannkrans. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |
| `skillCrafting` | Crafting | – | Form med varm barre. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |
| `skillPiloting` | Piloting | – | Styrekrans med tre eiker. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |
| `skillMining` | Mining | – | Delt mineral. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |
| `skillExploration` | Exploration | – | Stjernekart med åpen kant. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |
| `skillRobotics` | Robotics | – | Firkantet robothode. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |
| `skillLogistics` | Logistics | – | Kasse i bøyle. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |
| `skillResearch` | Research | – | Prøveglass med lys kant. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |

## Faggrener · 18

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `skillShipbuilder` | Shipbuilder | – | To plater skjøtes ved et hjørne. Gren av Engineering. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |
| `skillFitter` | Fitter | – | Fire bolter rundt et fundament. Gren av Engineering. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |
| `skillFieldMechanic` | Field Mechanic | – | Brudd med ny skjøt. Gren av Mechanics. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |
| `skillMaintainer` | Maintainer | – | Kontrollhake på en slitering. Gren av Mechanics. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |
| `skillPrecisionCrafter` | Precision Crafter | – | Skyvelære over emne. Gren av Crafting. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |
| `skillRecycler` | Recycler | – | To piler rundt en reservedel. Gren av Crafting. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |
| `skillPrecisionPilot` | Precision Pilot | – | Sentrert fartøy i dokk. Gren av Piloting. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |
| `skillLongHaulPilot` | Long-Haul Pilot | – | Kursbue mellom to stjerner. Gren av Piloting. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |
| `skillBulkMiner` | Bulk Miner | – | Tre store malmbiter. Gren av Mining. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |
| `skillProspector` | Prospector | – | Lupe over en smal åre. Gren av Mining. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |
| `skillSignalHunter` | Signal Hunter | – | To signalbuer møtes. Gren av Exploration. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |
| `skillWreckReader` | Wreck Reader | – | Brutt skrog og datakjerne. Gren av Exploration. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |
| `skillEnergyTechnician` | Energy Technician | – | Lyn mellom ladekontakter. Gren av Robotics. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |
| `skillCoordinator` | Coordinator | – | Tre noder med samme mål. Gren av Robotics. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |
| `skillCarrier` | Carrier | – | Stropp rundt dobbel last. Gren av Logistics. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |
| `skillRoutePlanner` | Route Planner | – | To ruter forbi et hinder. Gren av Logistics. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |
| `skillAnalyst` | Analyst | – | To målekurver. Gren av Research. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |
| `skillXenologist` | Xenologist | – | To ulike fremmede tegn. Gren av Research. | – | 16 × 16 | Basis og valgt kant | P3 | Ferdigheter | Planlagt |

## Fagvisning · 4

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `uiSkillNode` | Branch milestone | – | Små spor ved åpning av gren og de to senere milepælene. Tall tegnes separat. | – | 8 × 8 | Nivå 3, 8 og 15 | P3 | Ferdigheter | Planlagt |
| `uiSkillSwitch` | Switch branch | – | To parallelle spor med en buet skiftepil mellom. | – | 12 × 12 | Nåværende og neste valg | P3 | Ferdigheter | Planlagt |
| `uiSkillAvailable` | Choice available | – | Liten todelt spiss ved utstyret som kan få ny arbeidsmåte. | – | 8 × 8 | Uvalgt og valgt | P3 | Ferdigheter | Planlagt |
| `uiSkillXp` | Experience track | – | Erfaringslinje med kort overlegg for bidrag fra siste jobb. | – | 48 × 8 | Tom, fyll og tilvekst | P3 | Ferdigheter | Planlagt |

## Sjeldenhet · 8

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `uiCommon` | Common | – | Grå, enkel ramme med ett hakk ved foten. | – | 24 × 24 | Ramme og 8 × 8 merke | P3 | Arbeidsplan | Planlagt |
| `uiUncommon` | Uncommon | – | Grønn ramme med to utvendige hjørneknaster. | – | 24 × 24 | Ramme og 8 × 8 merke | P3 | Forslag | Planlagt |
| `uiRare` | Rare | – | Blå ramme med tre korte striper i øvre kant. | – | 24 × 24 | Ramme og 8 × 8 merke | P3 | Forslag | Planlagt |
| `uiEpic` | Epic | – | Fiolett dobbel kant med fire små utsparinger. | – | 24 × 24 | Ramme og 8 × 8 merke | P3 | Forslag | Planlagt |
| `uiLegendary` | Legendary | – | Ravgul kant med femdelt krone på toppen. | – | 24 × 24 | Ramme og 8 × 8 merke | P3 | Arbeidsplan | Planlagt |
| `uiCosmic` | Cosmic | – | Åpen stjernekrans med en liten planet og egen rolig variant. | – | 24 × 24 | Ramme og 8 × 8 merke | P3 | Arbeidsplan | Planlagt |
| `uiTrait` | Item traits | – | Plusstegn og minus i ulike silhuetter, delt merke for sammensatt egenskap. | – | 12 × 12 | Positiv, negativ, blandet | P3 | Arbeidsplan | Planlagt |
| `uiPowerExtract` | Extracted trait | – | Kjerne løsnet fra en utstyrsramme. Vis kun overføringen, behold originalutfallet åpent. | – | 16 × 16 | Klar og overføring | P3 | Arbeidsplan | Planlagt |

## Byggevisning · 8

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `buildGhost` | Placement preview | – | Stiplet omriss, åpent dørfelt og hjørnegrep. La selve modulen skinne gjennom. | – | 16 × 16 | Gyldig og avvist | P1 | Arbeidsplan | Planlagt |
| `buildTurn` | Rotate module | – | Kort buet pil med kvadrat i sentrum. | – | 16 × 16 | Begge veier | P1 | Arbeidsplan | Planlagt |
| `buildMirror` | Mirror module | – | To asymmetriske halvdeler rundt en stiplet akse. | – | 16 × 16 | Vannrett og loddrett | P1 | Arbeidsplan | Planlagt |
| `buildMove` | Relocate section | – | Fire piler ut fra løs plate med åpen ytterkant. | – | 16 × 16 | Normal og aktiv | P2 | Arbeidsplan | Planlagt |
| `buildQueue` | Construction priority | – | Små doble piler og løftegrep for endring av rekkefølge. | – | 16 × 16 | Normal og aktiv | P1 | Arbeidsplan | Planlagt |
| `buildRoute` | Walkable path | – | Små retningstrekanter i rekke, med tydelig slutt ved brukspunktet. | – | 16 × 16 | Rett, knekk og ende | P0 | Arbeidsplan | Planlagt |
| `buildAccess` | Access tile | – | Hjørnefester rundt den ledige ruten og markering av hvilken vei figuren ser. | – | 16 × 16 | 4 retninger | P0 | Arbeidsplan | Planlagt |
| `buildBlock` | Invalid placement | – | Skråstriper og kryss kun der passasje, utgang eller utvendig felt blokkeres. | – | 16 × 16 | 3 hindertyper | P1 | Arbeidsplan | Planlagt |

## Byggetrinn · 8

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `siteAnchor` | Construction anchors | – | Festebolter ved første hjørne og en markert retning på underlaget. | – | 16 × 16 | 4 hjørner | P1 | Arbeidsplan | Planlagt |
| `siteFrame` | Bare supports | – | Mørke enkeltspant med synlige åpninger ut mot stjernene. | – | 16 × 16 | Rett, knekk og ender | P1 | Arbeidsplan | Planlagt |
| `siteBrace` | Scaffold beam | – | Sammenhengende stillas med diagonal støtte og smale refleksfelt. | – | 16 × 16 | Vannrett, loddrett og kryss | P1 | Arbeidsplan | Planlagt |
| `siteClamp` | Scaffold clamp | – | Klemme med rød låsetapp på enden av hvert stag. | – | 16 × 16 | 4 retninger | P1 | Arbeidsplan | Planlagt |
| `siteWalk` | Temporary platform | – | Hulrist og midlertidig håndlist foran åpne partier. | – | 16 × 16 | Midt og to ender | P1 | Arbeidsplan | Planlagt |
| `siteClad` | Partial plating | – | Halvferdig metallplate med åpen søm som avdekker ramma. | – | 16 × 16 | Kvart, halv og nesten hel | P1 | Arbeidsplan | Planlagt |
| `siteJoin` | Weld seam | – | Kort lys sveis som kjøles ned til en mørkere skjøt. | – | 16 × 8 | Varm, avkjølt og ferdig | P1 | Arbeidsplan | Planlagt |
| `siteTest` | Commissioning strip | – | Midlertidig prøveledning med tre lyspunkter som tas bort ved godkjenning. | – | 16 × 8 | Koblet, test, ferdig | P1 | Arbeidsplan | Planlagt |

## Rørnett · 10

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `networkRun` | Straight run | – | Rett rør med samme åpningsbredde i begge ender. | – | 16 × 16 | Vannrett og loddrett | P2 | Forslag | Planlagt |
| `networkElbow` | Pipe elbow | – | Avrundet kne med ubrutt mørk innerkant. | – | 16 × 16 | 4 hjørner | P2 | Forslag | Planlagt |
| `networkTee` | Pipe tee | – | Tredelt muffe med bredere midtstykke. | – | 16 × 16 | 4 retninger | P2 | Forslag | Planlagt |
| `networkCross` | Connected junction | – | Fire grener mot en felles sentral skjøt. | – | 16 × 16 | Åpen og stengt | P2 | Forslag | Planlagt |
| `networkBridge` | Pipe overpass | – | Bøyle som krysser et annet rør med synlig høydeforskjell. | – | 16 × 16 | 2 akser uten kobling | P2 | Forslag | Planlagt |
| `networkEnd` | Pipe cap | – | Blindplugg på enden av en uferdig gren. | – | 16 × 16 | 4 retninger | P2 | Forslag | Planlagt |
| `networkSocket` | Machine inlet | – | Flens ved tank og maskin med egen markering av flytretning. | – | 16 × 16 | Inn og ut på 4 sider | P2 | Forslag | Planlagt |
| `networkValve` | Valve position | – | Tverrstilt eller langsgående håndtak på samme underdel. | – | 16 × 16 | Åpen og lukket | P2 | Forslag | Planlagt |
| `networkFlow` | Flow strip | – | Tynne segmenter i et kort inspeksjonsvindu. | – | 16 × 16 | Tom, jevn, tett, retur | P2 | Forslag | Planlagt |
| `networkLeak` | Leaking joint | – | Fuktig ring på koblingen med ett drypp i underkant. | – | 16 × 16 | Tørr, lekk og reparert | P2 | Forslag | Planlagt |

## Maskinlag · 14

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `stateIndicator` | Status lamp | – | Forankre en liten indikator til maskinens front. Behold formen ved skifte av nivå. | – | 6 × 4 | Av, klar, aktiv, feil | P1 | Arbeidsplan | Planlagt |
| `stateIdle` | Standby strip | – | Én dempet strek i et ellers mørkt felt. | – | 8 × 4 | Sover og klar | P1 | Arbeidsplan | Planlagt |
| `stateRun` | Work cycle | – | Tre felt som fylles etter tur uten å endre maskinkroppen. | – | 12 × 4 | 4 faser | P1 | Arbeidsplan | Planlagt |
| `stateInput` | Input hopper | – | Legg lastens miniatyr bak innmatingskanten. | – | 16 × 16 | Tom, lastet, trekker inn | P1 | Arbeidsplan | Planlagt |
| `stateOutput` | Output tray | – | La ferdigvare komme frem over nederste kant før henting. | – | 16 × 16 | Tom, klar, hentes | P1 | Arbeidsplan | Planlagt |
| `statePower` | No power | – | Brutt strømindikator. Hold aktive glødefelt mørke. | – | 8 × 8 | Strøm av og tilbake | P1 | Arbeidsplan | Planlagt |
| `stateWait` | Waiting on input | – | Tom silhuett av vare i innmatingsfeltet. | – | 8 × 8 | Varemangel og reservert | P1 | Arbeidsplan | Planlagt |
| `stateBusy` | Blocked output | – | Kort sperrebøyle over full utmatingsbakke. | – | 8 × 8 | Full og frigitt | P1 | Arbeidsplan | Planlagt |
| `stateUpgrade` | Upgrade in progress | – | Midlertidig løsnet panel med to løfteører. Dekk monteringsstedet. | – | 16 × 16 | Åpning, bytte, lukking | P2 | Arbeidsplan | Planlagt |
| `stateWear` | Wear patches | – | Lokale blanke tråkkfelt og riper som består etter reparasjon. | – | 16 × 16 | 3 former | P2 | Arbeidsplan | Planlagt |
| `stateDamage` | Damage overlay | – | Skilt panelskjøt og sotskade, løsrevet fra permanent slitasje. | – | 16 × 16 | Liten, tydelig og stans | P2 | Arbeidsplan | Planlagt |
| `stateRepair` | Repair patch | – | Åpnet inspeksjonsluke, ny del og skrudd plate før normal drift. | – | 16 × 16 | 3 trinn | P2 | Arbeidsplan | Planlagt |
| `stateFan` | Fan rotor | – | Roterende blader bak fast gitter. Del akselpunkt mellom bildene. | – | 12 × 12 | 4 bilder og stopp | P2 | Arbeidsplan | Planlagt |
| `stateGear` | Gear motion | – | Tannhjul med en særskilt slitt tann og et fast nav. | – | 12 × 12 | 4 bilder og stopp | P2 | Arbeidsplan | Planlagt |

## Lysmasker · 9

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `lightFxShadow` | Contact shadow | – | Kort mørk skygge ved føtter og sokler. Bruk separat delbar midtdel. | – | 16 × 8 | Figur, liten og stor base | P0 | Grafikk v01 | Planlagt |
| `lightFxBeam` | Hand light | – | Smal åpning ved hånda, kort lysrefleks og myk avgrensing mot sidene. | – | 16 × 16 | 4 retninger | P0 | Grafikk v01 | Planlagt |
| `lightFxBulb` | Reading bulb | – | Kort lysende filament med varm midte og kobberkant. | – | 8 × 8 | Av og på | P0 | Grafikk v01 | Planlagt |
| `lightFxCeiling` | Overhead lamp mask | – | Opplyst stripe med korte mørke brudd ved festene. | – | 16 × 4 | Varm og kald | P0 | Grafikk v01 | Planlagt |
| `lightFxScreen` | Display emission | – | Kort skjermkurve og statusfelt. Tilpass masken til hvert faktisk display. | – | 16 × 8 | Av, hvile, aktivitet | P0 | Grafikk v01 | Planlagt |
| `lightFxMelt` | Molten core | – | Flytende overflate og smal renne med egen lys kjerne. Tilpass åpningen for alle ovnstrinn. | – | 32 × 32 | Tom, varm, tapper, kjøler | P0 | Grafikk v01 | Planlagt |
| `lightFxCore` | Reactor glow | – | Ring delt i segmenter og et rolig senter. Masker mot reaktorens faktiske front. | – | 24 × 24 | Hvile, lading, trekk | P0 | Grafikk v01 | Planlagt |
| `lightFxCoffin` | Storage vortex | – | Mørk midte med brutt fiolett ring og tynn refleks langs kistelokket. | – | 32 × 16 | Hvile, åpning, inntak | P1 | Grafikk v01 | Planlagt |
| `lightFxWarning` | Service beacon | – | Lokal ravfarget lysspalte som aldri blinker over hele skjermen. | – | 8 × 8 | Fast og rolig puls | P2 | Grafikk v01 | Planlagt |

## Partikler · 13

| ID | Navn | Nivå | Tegn | Plass | Piksler | Tilstander | Fase | Grunnlag | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `particleDust` | Floating dust | – | Små korn som bare synes gjennom et lokalt lysfelt. | – | 8 × 8 | 3 former | P0 | Forslag | Planlagt |
| `particleSteam` | Steam curl | – | Tynn dampstripe som brytes opp over kopp eller kaffemaskin. | – | 8 × 16 | 6 bilder | P0 | Grafikk v01 | Planlagt |
| `particleEmber` | Hot embers | – | Korte gule gnister fra varm ovn. La de siste bli rustfarget før de forsvinner. | – | 8 × 8 | 4 bilder | P0 | Arbeidsplan | Planlagt |
| `particlePour` | Molten stream | – | Ujevn strøm ned i en støpeform med to små sprut langs kanten. | – | 12 × 24 | Start, strøm, slutt | P1 | Arbeidsplan | Planlagt |
| `particleWeld` | Welding sparks | – | Én kort hvit kjerne og små bueformede gnister over skjøten. | – | 16 × 16 | 4 bilder i to retninger | P1 | Arbeidsplan | Planlagt |
| `particleSmoke` | Machine smoke | – | Bruk mørke, korte skydotter lokalt over skadet maskin. | – | 16 × 16 | 6 bilder | P2 | Arbeidsplan | Planlagt |
| `particleArc` | Electrical arc | – | Knekt kort lyslinje mellom to kontaktpunkter. | – | 16 × 16 | 3 bilder og rolig variant | P2 | Arbeidsplan | Planlagt |
| `particleDrops` | Coolant drops | – | Fritt drypp med liten refleks og lav sprut ved treff. | – | 8 × 8 | 4 bilder | P2 | Forslag | Planlagt |
| `particleCharge` | Charging pulse | – | Små lyspunkter følger ladekontakten fram til robotens batteri. | – | 12 × 12 | 4 bilder | P2 | Forslag | Planlagt |
| `particleExhaust` | Engine exhaust | – | En kort hvit kjerne med lagdelt hale. Skill mellom glød og partikler. | – | 32 × 16 | Tomgang, strøm, drivstoff | P2 | Arbeidsplan | Planlagt |
| `particleThrust` | Exhaust flecks | – | Små flak med avtagende lysstyrke bak skipet. | – | 8 × 8 | 4 størrelser | P2 | Arbeidsplan | Planlagt |
| `particleScan` | Scanning band | – | Smal lysstripe på valgt flate, avgrenset av objektets silhuett. | – | 16 × 4 | Start, sveip, slutt | P3 | Forslag | Planlagt |
| `particleAnalyze` | Research sample glow | – | Små lyspunkter som samler seg på prøvens omriss ved ferdig analyse. | – | 16 × 16 | 4 bilder | P3 | Forslag | Planlagt |
