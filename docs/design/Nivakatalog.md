# Idle Space Game · Nivåkatalog v2.0

**71 familier · 355 nivåoppgaver.** Bruk skrapdeler, form og verktøyspor for å vise hvordan utstyret er bygget. Spilleren skal kunne se forskjellen når alt er slått av.

![Fem ovner i to tilstander](referanser/furnaces.png)

Øverst er ovnene tent. Nederst er samme fem grunnbilder uten glød. Hvert grunnbilde og tilhørende lyslag bruker 46 × 48 piksler og anker (23, 48). Prøv alle fem i [romprøven](Idle-Space-Pixeltest.html).

## Slik brukes de fem trinnene

1. **Skrap.** Skjev konstruksjon med synlige improvisasjoner. Én bestemt del gjør maskinen lett å kjenne igjen.
2. **Verksted.** Bytt ut midlertidige fester. Vis sveis, måler eller påskrudd verktøy.
3. **Industri.** Lag en robust kropp med tydelig innmating, utløp eller servicepanel.
4. **Presisjon.** La gjentakende moduler, kontrollerte skjøter og spesialiserte deler vise teknologien.
5. **Spissteknologi.** Forenkle silhuetten. Bruk nye materialer og en synlig funksjon som tidligere nivåer manglet. La gamle spor bli igjen på selve skipet.

Hver serie har fast gulvplass og samme bruksside. Maskinnivå og teknologikrav følger spillmodellen. Disse trinnene beskriver grafikken. For møbler, byggedeler og annet utstyr som mangler vedtatt nivåsystem er de valgfrie stilvarianter. XP, sjeldenhet og slitasje er egne egenskaper.

Filnavnet dannes av ID-en og riktig suffiks, for eksempel `furnaceL1.png` og `furnaceL1Emit.png`. Bruk [tegnelista](Tegneliste.md) til å finne tilstander og [spriteguiden](SPRITEGUIDE.md) for tekniske mål.

## Produksjon

| Familie og feste | L1 · Skrap | L2 · Verksted | L3 · Industri | L4 · Presisjon | L5 · Spissteknologi |
| --- | --- | --- | --- | --- | --- |
| **Smelting Furnace** · `furnace` · 3 × 3 · 46 × 48 px | Skjevt rustfat på løs tegl, ståltråd og knekt rør | Boltesveiset jernramme, kobberrør og stor måler | Doble kjølerør, kraftig sokkel og to rister | Fire klemmer, ribber og lite digitalt display | Svevende digel i delt keramisk ring med mørk kjerne |
| **Compact Smelter** · `microFurnace` · 2 × 2 · 30 × 32 px | Kappet bøtteovn med trang tut og tre steiner | Firkantet holder med én måler | Kort støpekropp med kjøleribber | Innfelt minsteovn med skyvelokk | Delt lys porselenskrage rundt minidigelet |
| **Refinery** · `refinery` · 2 × 2 · 32 × 38 px | Ulike blikkspann koblet med slange | Kobberspiral på stålstativ | To høye filtertårn og bunnventil | Tre utskiftbare kassetter med segl | Gjennomsiktig kammer med spiralformet kjerne |
| **Component Fabricator** · `fabricator` · 2 × 2 · 32 × 34 px | Skrustikke og jigg på kappet pall | Håndsveiv, bordpresse og linjal | Lukket presse med matebrett | Liten styrt arm og roterende emne | To svevende føringsbuer rundt et presist byggesjikt |
| **Recycler** · `recycler` · 2 × 2 · 32 × 32 px | Rusttrakt og håndsveiv fra skrap | To synlige valsehjul i kasse | Taggvalse med tre sorteringsspor | Lukket kvadratisk kvern med filter | Stille ringseparator med tre flytende skuffer |
| **Workbench** · `workbench` · 2 × 1 · 32 × 24 px | Dørplate på to kasser, fillete klut | Stålbein med boltet tvinge og verktøylist | Kraftig benk med skuffer og skinne | Finmekanisk lupe og innfelt mal | Selvjusterende flate med små leddarmer |
| **Repair Station** · `repairBench` · 2 × 1 · 32 × 26 px | Lappet matte og redskaper i kopp | Skruklemme med enkel testlampe | Oppspent ramme og deleskuff | Diagnosebue med bevegelig sonde | Tynn servicekrans med hengende moduler |

## Kraft

| Familie og feste | L1 · Skrap | L2 · Verksted | L3 · Industri | L4 · Presisjon | L5 · Spissteknologi |
| --- | --- | --- | --- | --- | --- |
| **Solar Array** · `solarPanel` · Ute · 48 × 24 px | Mismatchet solglass på bøyd metallist | To skjeve vinger på enkel hengsel | Tre jevne blå felt i fagverk | Fire tynne trekkspillfelt med sølvkant | Halvgjennomsiktig solseil med mørk kjøl |
| **Battery Bank** · `battery` · 2 × 1 · 32 × 22 px | To gamle batterier med krokodilleklemmer | Stropper og håndloddet samleskinne | Fire like celler under gitter | Uttrekkbare kassettpar med måler | En enkelt innkapslet krystall med flytende bånd |
| **Power Distributor** · `powerBus` · Vegg · 24 × 20 px | Skjev sikringstavle og åpen kabel | Keramiske sikringer og kneppbryter | Låst skap med tydelige kurser | Modulære skinner og pulsmåler | Smal fordeler med to isolerte feltbaner |
| **Power Generator** · `powerPlant` · 3 × 3 · 46 × 48 px | Reddet turbin i naglet kokehus | Rehabilitert generator med aksel | Skjermet kjerne og to kjøletårn | Fusjonsring med fire magneter | Svart linse med svevende ytre skall |
| **Drive Reactor** · `driveReactor` · 3 × 3 · 46 × 48 px | Ulikt viklede spoler på gammel aksel | Kobbertråd og skrudd bærebøyle | Kraftig spolekrans og tre ledere | Konsentriske magneter og kjølefinner | Opphengt turkis kjerne og delt mantel |
| **Fuel Tank** · `fuelTank` · 1 × 2 · 16 × 34 px | To rustne kanner i metallbur | Én sylinder med ettermontert glassrør | Sveiset tank med doble bånd | Liggende kapsel bak skjermet målevindu | Segmentert celle med bevegelig innerring |
| **Fuel Processor** · `fuelProcessor` · 2 × 2 · 30 × 34 px | Gammel kanne og sliten spiral | Kjele med boltet kondensator | Trykktårn med avtapping på siden | Tre isolerte kamre og pumpefelt | Liten lysbue over lukket, blank tank |

## Fremdrift

| Familie og feste | L1 · Skrap | L2 · Verksted | L3 · Industri | L4 · Presisjon | L5 · Spissteknologi |
| --- | --- | --- | --- | --- | --- |
| **Main Engine** · `engine` · Ute · 48 × 36 px | Bulkete dyse med støtter fra stillas | Dobbelmuffe og store rørklemmer | Ribbet turbinkropp med svart dyse | Styrbare segmenter og slanke finner | Åpen ionekrans, fri kjerne og keramiske flak |
| **Maneuvering Thruster** · `thruster` · Ute · 20 × 16 px | Kappet rør festet med bånd | Dreieledd og én liten dyse | To dyser i støpt sokkel | Tre styrbare trakter i nisje | Plan strålespalte i mørkt glass |
| **Warp Drive** · `warpDrive` · 3 × 3 · 46 × 48 px | Lånt feltspole holdt med skrapstag | Ujevn dobbelbue med tykke kabler | Tre ringer i låst stålramme | Sammenfoldbare symmetriske spoler | Rammeløs romfold med brutt stjernekant |

## Cockpit

| Familie og feste | L1 · Skrap | L2 · Verksted | L3 · Industri | L4 · Presisjon | L5 · Spissteknologi |
| --- | --- | --- | --- | --- | --- |
| **Flight Deck** · `cockpit` · 7 × 5 · 112 × 80 px | Reddet frontrute, lapper og instrumenter i løs kasse | Rettede stolper, naglet hylle og avtagbar luke | Sammenhengende bærebjelke og innfelt kontrollpult | Slanke karbonribber og høye sidemonitorer | Rammeløst panoramaglass i delt bue med bevart messinglapp |
| **Pilot Seat** · `pilotSeat` · 2 × 2 · 30 × 34 px | Gjenbrukt bilsete med synlig fjær og teip | Omsydd skinn, håndsveiv og sveiset fot | Polstret rygg med to faste armlener | Leddet sokkel med instrumenter i armlenene | Hengende ergonomisk sete med fleksibel rygg |
| **Flight Console** · `flightConsole` · 3 × 1 · 48 × 22 px | Ulike grønnskjermer på slitt plate | Enkle metallhus og skrudde spaker | Hel instrumentbue med to sidepaneler | Tynne skjermer og innfellbar styrebøyle | Glatt delt ramme og projisert horisont |
| **Autopilot** · `autopilot` · Pult · 16 × 14 px | Gammel kursviser med løs bryter | To hjul for fart og kurs | Innkapslet styreenhet med ruteprikker | Lav skjerm med flere samtidige baner | Svevende kurslinje med markert mål |
| **Radar Array** · `radar` · Ute · 32 × 28 px | Bulket skål fra gammelt vrak | Stag, rotasjonsfot og påsatt føler | Kraftig dreiehus og to antenner | Flat fasestyrt plate med flere felt | Segmentkrans med fristilt sensor i midten |
| **Survey Scanner** · `scanner` · Ute · 24 × 24 px | Gjenbrukt siktelinse i plateskrot | To optiske rør og justeringsskrue | Beskyttet linsetrommel med tre filtre | Viftende linseblad rundt prismet | Tynn lysspalte mellom frie optiske ringer |
| **Radio Antenna** · `comms` · Ute · 24 × 28 px | Skjev kobbertråd på stag | Kort mast med keramiske ringer | Parabol og mottakerhus | Uttrekkbar dobbelmast med bånd | Delt antenne med lysende signalnode |
| **Ship Computer** · `shipComputer` · Pult · 16 × 18 px | Gulnet bilderør og to løse taster | Fikset tastatur under skrudd skjerm | Robust monitor med integrert tastatur | Tynn delt skjerm og smal leser | Transparent feltplate og lysende kant |

## Utvinning

| Familie og feste | L1 · Skrap | L2 · Verksted | L3 · Industri | L4 · Presisjon | L5 · Spissteknologi |
| --- | --- | --- | --- | --- | --- |
| **Mining Laser** · `miningLaser` · Ute · 32 × 20 px | Brukt industrilinse i kort rørramme | Kjøleslange og beskyttet optikk | To svære ribber på fast dreiefot | Fokuskrans med tre bevegelige filtre | Smal spalte med svevende prisme |
| **Mining Rig** · `miningRig` · Ute · 32 × 40 px | Kjededrevet vrakbor på skrå stag | Vinsj, støttebein og byttbar spiss | Kraftig boretårn på dobbel sleide | Teleskoparm med prøvekammer | Kontaktløs mineralkjerne i delt griper |
| **Gas Collector** · `gasCollector` · Ute · 32 × 24 px | Lappet sekk i ledningsramme | Trakt med netting og to spiler | Rund turbin med lagdelt filter | Fire justerbare inntaksblader | Tynt seil som leder gassen til en ring |
| **Stellar Harvester** · `stellarHarvester` · Ute · 48 × 32 px | Sotet varmeskjold fra et funn | Loddede speil i sammenføyd krans | Foldbar vifte med doble kjølerør | Delt oval med presise reflekser | Åpen plasmafanger med flytende blader |
| **Salvage Arm** · `salvageArm` · Ute · 32 × 32 px | Håndvinsj og krok på krum bom | Kjede og klype med to tenner | Kraftig arm med synlig stempel | Tre ledd og låsbar presisjonsklo | Magnetfelt i delt ringgriper |

## Automasjon

| Familie og feste | L1 · Skrap | L2 · Verksted | L3 · Industri | L4 · Presisjon | L5 · Spissteknologi |
| --- | --- | --- | --- | --- | --- |
| **Charging Dock** · `robotCharger` · 1 × 1 · 16 × 20 px | Startkabler på skrå fotplate | Styreskinner og ladestolpe | Låsebøyle og to kraftkontakter | Slank kontaktløs ladepute | Svevende ladebånd rundt lav sokkel |
| **Robot Processor** · `processor` · 1 × 1 · 16 × 24 px | Åpent hovedkort med én lånt vifte | Skrujustert kjøleblokk på kretskort | Stabel med like prosessorskuffer | Kjølekanaler rundt tynn brikke | Synlig optisk kjerne i fritt bur |
| **Robotics Workshop** · `robotBay` · 2 × 2 · 32 × 34 px | Kjettingtalje på skjeve bordbein | Løftesøyle og skrudd ramme | To faste armer og delebrett | Prøvering med fire presisjonsledd | Stille levitasjonsvugge med leddfri ramme |
| **Drone Bay** · `droneBay` · 2 × 1 · 32 × 24 px | Gjenbrukt lastedør med slakk wire | Påsveiset skinne og stoppere | Rillet dokk med foldbar klaff | Teleskopsluse og lyspiler | Feltport med fire korte segmenter |
| **Cargo Bot** · `haulBot` · Mobil · 20 × 20 px | Kasse på to hjul med krok | Lastebrett med hjemmelaget bøyle | Lav beltevogn med gaffel | Hjul i fire selvstendige pods | Flytende plattform med synlig lastfelt |
| **Construction Bot** · `buildBot` · Mobil · 20 × 24 px | Skjev vogn med hengslet verktøy | Boltarm og kasse med nagler | To stålarmer og gul frontplate | Lang teleskoparm med verktøymagasin | Kompakt svever med to frie gripeledd |
| **Maintenance Bot** · `repairBot` · Mobil · 18 × 20 px | Boks med løs tang og skjev lykt | Fjærarm og verktøytrommel | Lav kropp med finjustert griper | Kameraøye og tre små armer | Glatt kuppel med løs inspeksjonsring |
| **Lab Bot** · `researchBot` · Mobil · 18 × 22 px | Kamerahus på en skeiv tralle | Glasslinse og prøverør i bøyle | Roterende hode og lukket prøvekurv | To bevegelige optikkarmer | Frittliggende linse over gjennomsiktig kapsel |
| **Utility Bot** · `utilityBot` · Mobil · 20 × 22 px | Ramme med en skrudd kontakt | Stropp for verktøy og dreiefeste | Standardisert verktøykrans | Tvillingfeste med hurtiglås | Formskiftende port rundt mørk kjerne |
| **Mining Drone** · `miningDrone` · Ute · 20 × 20 px | Skrapboks med skjevt bor | Sammenboltet front og klype | To små motorer og sentrert bor | Foldbare borarmer med sortering | Magnetisk nesering og lydløs finneramme |
| **Salvage Drone** · `salvageDrone` · Ute · 22 × 20 px | Skjev klo fra en ødelagt maskin | Kabeltrommel og gripearm | To kraftige ledd rundt en kurv | Smale armer med egen verktøyluke | Liten åpen bue med tre frie gripeledd |

## Forskning

| Familie og feste | L1 · Skrap | L2 · Verksted | L3 · Industri | L4 · Presisjon | L5 · Spissteknologi |
| --- | --- | --- | --- | --- | --- |
| **Research Lab** · `researchLab` · 2 × 2 · 32 × 34 px | Lånt lupe og flasker på kasse | Loddet prøvestativ og enkel skjerm | Sentrert prøveholder bak glass | Bevegelig linsevogn og tre sonder | Prøve holdt i et delt optisk felt |
| **Alien Analyzer** · `analyzer` · 1 × 1 · 16 × 22 px | Gjenvunnet sensor på bøyd plate | Prøveholder og kabel til lampe | Kapsel med skanner i taket | Fokusprisme med skiftbare filtre | Fremmed tegn projisert i åpent prisme |
| **Data Archive** · `archive` · Vegg · 24 × 24 px | Bunt gamle disker med etiketter | Omkoblet leser i trehylle | Loddrette databanker i skap | Optisk kassett med lysleder | Liten arkivkrystall i lukket linse |
| **Relic Extractor** · `relicExtractor` · 2 × 2 · 32 × 34 px | Vrakspole bundet over en skål | Boltet arm med gammelt filter | To støpte kjever rundt relikvien | Skjermede segmenter med prøveglass | Relikvie og kraft delt i to flytende baner |

## Drakt og verktøy

| Familie og feste | L1 · Skrap | L2 · Verksted | L3 · Industri | L4 · Presisjon | L5 · Spissteknologi |
| --- | --- | --- | --- | --- | --- |
| **EVA Suit** · `suit` · Bæres · 24 × 32 px | Lappet trykkdrakt og ulike støvler | Sydde forsterkninger og ny brystlås | Tydelige skulderplater og hanskemansjett | Lave tetninger og leddede tekstilfelt | Formsydd skall og mørke fleksible ledd |
| **EVA Helmet** · `helmet` · Bæres · 24 × 32 px | Ripete glass og skrudd krage | Gummilist og løs sidelykt | Rundt visir med to låser | Bredt visir med smalt grensesnitt | Hel buet glasskuppel med innfelt visning |
| **EVA Pack** · `suitPack` · Bæres · 24 × 32 px | To ulike flasker med stropper | Dobbeltank og klokkemåler | Rektangulær ryggkapsel og slange | Kort modul med delte sidekamre | Tynn selvlysende ryggsøyle |
| **Portable Light** · `workLight` · Bæres · 12 × 10 px | Skjev lyspære i gitter | Hjemmelaget håndtak og reflektor | Arbeidslykt med gummiring | Kort vinkellykt med dobbeltglass | Liten kontaktfri lysbrikke i bøyle |
| **Assembly Tool** · `buildTool` · Bæres · 16 × 12 px | Skrutrekker med teipet skaft | Skrallenøkkel med skiftbart hode | Kraftig batteridrevet montørhåndtak | Dreibart grep med liten mater | Delt induksjonsgaffel med berøringsfelt |
| **Repair Tool** · `repairTool` · Bæres · 16 × 12 px | Rustnøkkel med lappet grep | Justerbar kjeft og låsering | Kort momentnøkkel med måleur | Kalibrert hode med prøveledning | Todelt diagnosepinsett med lysgap |
| **Sampling Tool** · `miningTool` · Bæres · 16 × 12 px | Skjevt prøvespyd av avkapp | Tannspiss og prøvekopp | Batteridrevet prøvebor | Isolert kjernehenter | Minifelt rundt flytende prøve |
| **Hand Scanner** · `handScanner` · Bæres · 12 × 12 px | Analog viser på gjenbrukt brett | Liten mottaker med bøyd antenne | Robust håndskjerm med fire knapper | Tynn avleser med optisk stripe | Gjennomsiktig spektralplate |
| **Cargo Harness** · `cargoPack` · Bæres · 24 × 32 px | Knyttet lerretssekk over skuldra | Skinnremmer og kort bærestang | Stiv bæreramme og klips | Leddet avlasting langs ryggen | Lav profil med svevende lastkrybbe |

## Lugar og kjøkken

| Familie og feste | L1 · Skrap | L2 · Verksted | L3 · Industri | L4 · Presisjon | L5 · Spissteknologi |
| --- | --- | --- | --- | --- | --- |
| **Bunk** · `bed` · 1 × 2 · 16 × 36 px | Hengekøye på rør med lappet teppe | Sveiset feltseng og ullpute | Smal køye med fotkasse | Veggkøye med skjermet leselys | Stille sovekapsel med samme lappeteppe |
| **Coffee Maker** · `coffeeMachine` · Benk · 16 × 18 px | Bulkete kjele på keramisk varmeplate | Trakt på sveivet arm med lekk pakning | Kvern og tykk bryggetut | Presisjonspumpe og lite målevindu | Stille keramisk bryggebue over den gamle koppen |
| **Galley Stove** · `stove` · 1 × 1 · 16 × 18 px | Løs plate på metallkasse | To ringer i skrudd ramme | Kompakt komfyr med ovnsdør | Ripefast induksjonstopp med kant | Innfelt feltkoker med løftet gryte |
| **Food Cooler** · `cooler` · 1 × 1 · 16 × 24 px | Kjølekasse med hjemmelaget pakning | Kabelbundet miniskap | Ribbet skap med magnetsmekk | To isolerte uttrekksskuffer | Temperaturcelle med gjennomsiktig front |
| **Galley Sink** · `sink` · 1 × 1 · 16 × 20 px | Knekt spannkant og drikkeslange | Vaskekum med skrukran | Nedfelt stålkum i arbeidsplate | Inntrukket blandebatteri og filter | Formstøpt steinkum med berøringsfri tut |
| **Grow Bed** · `garden` · 2 × 1 · 32 × 22 px | Hermetikkbokser i gammel vannrenne | Trekasse med improvisert veke | To vannkar og bøyler for vekstlys | Lukket dryppsystem og klar hette | Aeroponisk vekstmodul med synlige røtter |
| **Toilet** · `toilet` · 1 × 1 · 16 × 22 px | Gjenbrukt skål med enkel fotpumpe | Bøyler og synlig slangeskjøt | Hel sokkel med tank | Kompakt vegghengt sete | Sømløs kapsel med innfellbart lokk |
| **Shower** · `shower` · 1 × 1 · 16 × 32 px | Dusjpose og lappet forheng | Rørstativ med gummimatte | Metallkabinett med skyvedør | Lukket resirkulerende dusj | Tynn slett duggkabin med lysspalte |
| **Television** · `television` · Vegg · 32 × 20 px | Kassert bilderør på vinkeljern | Platehus med skiftet antenne | Vegghengt bredskjerm i metall | Tynn film med skjult mottaker | Rammeløst lysfelt i veggnisjen |
| **Music Player** · `stereo` · Hylle · 16 × 12 px | Løs høyttaler i boks | Kassettspiller med ulike knapper | To små membraner og diskspiller | Delt lydplanke med lyspunkt | Retningsstyrt sirkulær membran |

## Skrog og interiør

| Familie og feste | L1 · Skrap | L2 · Verksted | L3 · Industri | L4 · Presisjon | L5 · Spissteknologi |
| --- | --- | --- | --- | --- | --- |
| **Hull Wall** · `wall` · Kant · 16 × 16 px | Ulike påsveisede plater rundt ubrutt bjelke | Naglet belte med synlige skjøtestykker | Hele bjelker, spor og kabelkanal | Tett kompositt med smal servicefuge | Sammenhengende keramisk hud med bevart kobberlinje |
| **Hull Corner** · `corner` · Kant · 32 × 32 px | Banket skråplate med skjev, naglet lapp | Dobbel plate med separat hjørnesko | Fasettert støpestykke i tre lag | Skjulte bolter og avrundet innerspor | Sømløs fasett med tynn innfelt bue |
| **Deck Plate** · `deck` · 1 × 1 · 16 × 16 px | Ulike brukte plater med slitte skruehoder | Rettede plater og sveis langs kanten | Jevn stålkassett med innfelt fuge | Støydempet flate med skjulte fester | Mørk kompositt med kort ravfarget ledekant |
| **Sliding Hatch** · `door` · 1 × 1 · 16 × 16 px | Tung skjøtt luke med håndhjul | Tykk skinne og ettermontert motor | Todelt skyvedør med stålramme | Lavprofil karm og jevne lameller | Delt skott som trekker seg helt inn i veggen |
| **Wall Light** · `wallLamp` · Vegg · 8 × 12 px | Røykfarget pære bak bøyd tråd | Skrudd messingbur med klart glass | Innfelt lyslist med endehetter | Dreibar armatur i smal nisje | Presis, blendingsfri lysåpning i skjøten |
| **Ventilation** · `vent` · Vegg · 16 × 12 px | Bøyd rist og ujevn vifte | Påskrudd ramme og rettede spiler | Firkantet vifte med filterkant | Stille spalter med innsats | Selvregulerende cellemembran |
| **Utility Pipe** · `pipe` · Kant · 16 × 16 px | Ulike kobberrør og lappet kobling | Tydelige skjøtemuffer med messingbånd | Standardiserte ventiler og klammer | Doble isolerte føringer i skinne | Innfelt kanal med lite inspeksjonsglass |
