# Idle Space Game

## Published builds

- [Flight V2 · Survival](https://samuelgimse.github.io/idle-space-game/docs/flight-v2-survival.html#survival) · [Friendly](https://samuelgimse.github.io/idle-space-game/docs/flight-v2-survival.html#friendly) · Choose a mode and play in your browser. Saves stay on that device.

- [Flight V2 · 3D / Pixel](https://samuelgimse.github.io/idle-space-game/docs/flight-v2.html) · press **G** to switch graphics while flying. See the [V2 guide](docs/design/FLIGHT-V2.md).

- [Deep Space Exploration · Compact starter v4](https://samuelgimse.github.io/idle-space-game/docs/starter-deck.html)
- [Compact starter v3](https://samuelgimse.github.io/idle-space-game/docs/starter-deck-v3.html)
- [42d stable](https://samuelgimse.github.io/idle-space-game/docs/index.html)
- [42d legacy](https://samuelgimse.github.io/idle-space-game/docs/legacy.html)
- [42e meal experiment](https://samuelgimse.github.io/idle-space-game/docs/42e-meals.html)

See the [build notes](docs/RELEASES.md) and the [compact starter guide](docs/ship-design/COMPACT-STARTER.md).
The remainder describes historic milestones.

## Aktiv delversjon

Åpne `Idle-Space-Game-Steg-42c.html` for den nye startlayouten. Tolv romplasser, seks forseglede utbyggingshatcher, to ruter bred hovedgang, eksisterende maskin- og familiegrafikk, fast cockpit og motorseksjon, ett solcellepanel. Bare Cabin, Galley og Workstation er operative blant romplassene ved ny start. Construction PC er utilgjengelig, og ingen robot er installert.

**Første restaureringskjede:** Klikk det mørke Cargo Hold og velg **Restore Room**. Callum går til rommet og arbeider. Etter ferdigstillelse kan du velge **Recover scrap from cargo** i rommenyen (5 scrap, én gang). Klikk Smelter og velg **Restore Room** (3 scrap, 15 sekunder aktiv arbeidstid). Work PC viser restaureringsoppdragene. Mengder og tider er foreløpige testverdier. Cargo Hold har midlertidig lager før kistefunnet; beholdning av scrap benytter eksisterende inventory og reservasjoner. Smelteproduksjon krever fremdeles det eksisterende prototypekistefunnet.

**Tidligere lagringer:** Bruk `Idle-Space-Game-Steg-42c-Legacy.html` med eldre layout, eller `#legacy` i Vite-visningen. Lagringsfilformatet bevares; de to layoutene bruker separate lokale lagringsplasser. Automatisk konvertering av gamle skrog, bygg og aktørposisjoner til den nye layouten er ikke implementert. Import på feil layout avvises før spilltilstanden endres.

**Avgrensning:** 42c er en spillbar geometriimplementasjon. 42d har de to første restaureringsoppdragene; øvrige syv rom er låst og fremtidige. De har ikke ferdige maskiner eller restaureringsoppskrifter. Fullførte korridor-/hatch-konstruksjoner, videre opplåsinger, ferdig Explorer Bridge-grafikk og matmekanikk gjenstår. Se `docs/STEPS-42C.md` og `docs/PHASE-4.md`.

Kjør `npm run build:offline`, `npm run smoke:42c` og `python tests/browser-42c.py`. HTML-byggene er selvstendige og krever ikke installasjon. Full prosjektverifikasjon krever Node.js 24 og avhengigheter fra låsefilen. De følgende README-avsnittene beskriver eldre milepæler og må leses som historikk.

## Nytt i 42b

Første del av fase 4. To PC-er i samme eksisterende verksted: Work PC administrerer oppgaver, Construction PC bestiller og plasserer nye bygg. Klikk på smelteovn, solpanel, lager, Pip, cockpit eller et oppdaget verdensobjekt for å åpne det relevante panelet. Settings samler lagring, visning og testkontroller. Køene har begrenset høyde. Navigation viser flytelemetri med faktisk fart, akselerasjon og motorstatus. Temperaturen og batteriverdier vises ikke før de er modellert.

Bygg `npm run build:offline`, test med `npm run smoke:42b` og `python tests/browser-42b.py`. Den selvstendige HTML-visningen og 79 kjernetester er bestått. Full Vue-verifikasjon gjenstår. Den nye startlayouten, restaureringsøkonomien og matmekanikken er ikke integrert ennå. Se `docs/PHASE-4.md` og `docs/STEPS-42B.md`. Eldre avsnitt i README og gamle tester beskriver historiske builds og menyer.

## Prøv skipet

Nyeste selvstendige spillfil: `Idle-Space-Game-Steg-42b.html`. Tidligere HTML-bygg er utelatt fra denne ZIP-pakken; kildekode, grafikk og historiske tester er beholdt. Hovedrekken og boligrommene er justert i 23e. Lagringer fra 23c/23d migreres til home-v3. Se `docs/STEPS-23E.md` og `npm run smoke:23e`.

- Klikk på PC-en for å åpne køen umiddelbart. Klikk på kaffemaskinen, ovnen eller plantene og velg en jobb som legges i køen. Callum utfører arbeidet på egen hånd.
- Klikk på plantekassen og velg **Harvest herbs** eller **Auto Harvest**. Callum høster når arbeidet tillater det. Ellie kan stelle plantene uten ordre.
- Lukk lugardøra med **D**. Se at Callums vei stopper og at han fortsetter når døra åpnes. Han går automatisk til senga ved midnatt.
- Åpne Settings → Test controls og bruk demonstrasjonsklokken til å hoppe til 12:30, 17:30, 18:00 og 00:00 for å teste familieplanen. Esc avslutter manuell styring eller lukker menyen.

| Tast | Handling |
| --- | --- |
| Musehjul / + / - | Zoom fra 1/32 av Fit til 8× kildepiksler. Når skipet er mindre enn visningen, holdes det sentrert. |
| Høyre eller midtre musedrag | Panorer. |
| 0 | Sentrer hele skipet. |
| A | Velg blant 14 oppgaver. |
| S / J | Velg senga eller Ellie. Trykk Enter for å bekrefte. |
| R | Vis eller skjul ruten. Uten oppgave vises veien til senga. |
| G | Vis gulv, utstyr, dører og brukspunkter. Ved oversiktszoom vises også kollisjonsområdene. |
| O | Åpne panelet for alle seks dørene. |
| D / E | Åpne eller lukk døra til lugaren eller cockpiten. |
| L | Juster grunnlys og åtte lyskretser. |
| T / B / F / C | Taklys, leselampe, ovn, arbeidslys. |
| V / P / Q / K | Cockpit, personlig lykt, reaktor, lager. |
| H | Skjul eller vis grensesnittet. |
| Esc | Lukk meny eller vis skjult grensesnitt. |

Prototypen viser selvstyrt arbeidskø, PC-nivåer (1–5, 3–11 plasser), enkel urtehøsting, Ellie som går mellom byssa, PC-en og køya, og fast døgnrytme:

- **12:30–13:00** – Callum tar lekepause med Ellie.
- **17:30–18:00** – Callum hjelper Ellie med kveldsstellet.
- **18:00–18:15** – Callum legger Ellie i køya.
- **18:15–00:00** – Callum arbeider videre etter at leggingen er ferdig.
- **00:00–07:00** – Callum sover automatisk. Ellie sover etter at begge har kommet frem og leggingen er fullført.

Tidsskalaen er ett spillminutt per faktisk sekund, og PC-panelet har utviklerknapper for å prøve klokkeslettene. Full produksjonsøkonomi, automatisk lagring, alvorlige feil og grafikkoppdateringen gjenstår. Steg 11–19 er implementert. Steg 20–23 er implementert med en ekstra Pip-prototype. Steg 24–28 er implementert. Steg 28b og 29–32 er implementert. Neste nummererte steg er 33; full prosjektverifikasjon gjenstår.

## Steg 24–28

1. PC → **Queue workshop module** eller **Queue storage module** → **Place build-1**. Flytt romomrisset med pilene eller ved å klikke på rutenettet. Bruk **Rotate 90°**, **Mirror** og **Confirm blueprint**.
2. Bestill **Smelt iron** hvis lageret mangler jernbarre. Callum leverer materialet til byggeplassen og bygger automatisk når han er ledig.
3. Bruk **Solar: On/Off** i PC- eller ovnspanelet for å teste strømbrudd.
4. Tasks → **Take watch** → **Start manual flight**. Vent til Callum er ved pilotsetet, og bruk WASD. Escape avslutter flyging. Vanlige tastatursnarveier for A/S/D er da tilgjengelige igjen.

Nye rom er foreløpig tomme moduler. Byggepris, byggetid, effekt og flyhastighet er testverdier. Verden er ikke prosedyregenerert ennå. Se `docs/STEPS-24-28.md` for verifikasjon og begrensninger.

## Steg 28b–32

- **Navigation** → **New expedition (reset)** (bekreft) starter ny ekspedisjon uten kiste eller malm. Eksisterende lagringsfiler overskrives ikke av dette valget. Standard oppstart beholder testlageret.
- **Course to Svale wreck** → vent → **Recover Storage Coffin** → **Course to iron asteroid** → vent → **Mine iron ore**. Zoom ut for å se objektene.
- Åpne ovnen og velg **Priority: normal** eller **Priority: high**. Automatisk produksjon reserverer tilgjengelig malm og bruker eksisterende transport; den trenger ikke en manuell køplass.
- Plasser en byggeordre på PC-en. Callum bygger når jernbarren er levert.
- Mennesker kan passere Pip, men vegger, stengte dører, møbler og menneske–menneske-kollisjoner gjelder fortsatt.
- `npm run smoke:32` tester åtte nye scenarier. `python tests/browser-32.py` tester faktisk HTML i Chromium. Se `docs/SPEC-28B.md` og `docs/STEPS-29-32.md`.

## Steg 32a – Salvage og skrogkollisjon

- I vanlig spill: Navigation → Course to Svale wreck → vent på «Wreck in range · ready to salvage» → Salvage wreck. Ingen ny ekspedisjon eller reset nødvendig. Vraket gir én testmalm når kisten allerede finnes, eller den manglende kisten i en ny ekspedisjon. Funnstatus lagres og hindrer gjentatt berging.
- Zoom ut og klikk på vraket for å åpne Navigation. Du kan også stoppe manuell flyging ved å slippe WASD, og bruke Salvage wreck innenfor rekkevidden.
- G viser det nye skrogkollisjonsområdet i oversiktszoom. Skroget, solpaneler, motorhus og glass er solide; tomme områder mellom rom og eksos er ikke det. Nye rom oppdaterer kollisjonen. Navigasjon og utvinning måler avstand fra skrogets ytterkant.
- Gamle lagringer med gammel flyrute kan få omberegnet kurs. En allerede parkert lagring kan trenge et nytt Course to Svale wreck for å komme innenfor den nye rekkevidden.
- Se `docs/STEPS-32A.md` for avgrensning, testresultater og maskemetadata.

## Kjør lokalt

Åpne `Idle-Space-Game-Steg-42b.html` som selvstendig nettlesertest. Denne bruker den samme simulasjonen og rendereren som Vue, men har en egen lett DOM-visning. Den trenger ingen nettforbindelse. `npm run build:offline` regenererer denne filen etter installasjon av TypeScript. I WebStorm åpner du den utpakkede mappen `idle-space-game`. Velg Node.js 24 og kjør fra mappen med `package.json`.

```sh
npm ci
npm run dev
```

Åpne adressen Vite skriver i terminalen. Kjør `npm run verify` for format, ESLint, typekontroll, tester og produksjonsbygg. Produksjonsfilen ligger i `dist/index.html` etter en vellykket bygging. `npm run preview` starter den lokalt etter bygging. `npm run format` formaterer kildekoden.

## Koden

- `src/content/home.ts` beskriver de sju rommene, møblene, brukspunktene og handlingene. `roomPair.ts` er beholdt for tidligere tester.
- `src/sim/ship.ts` avgjør hvor man kan gå. `path.ts` finner en korteste vei. `journey.ts` styrer bevegelse, retningsskifte og ankomst.
- `src/render/people.ts` tegner Callum og Ellie i ruter på 24 × 32 piksler. `src/assets/sprites.json` har mål, feste og lyskilder for utstyr. De midlertidige figurarkene i `src/assets/temporaryCrew` bruker samme pikselskala og et stabilt fotanker. Nivå 1 av ovnen, glødelaget og pilotstolen kommer fra designpakken v2.0.
- `src/render/scene.ts` kombinerer rom, dører, personer, maskiner og lys. Hele skipet tegnes med Canvas 2D; tegneområdet vokser når nye rom bygges.
- `src/ui/DeckView.vue` håndterer tastatur, klikk og oppgavemeny. `Arbeidsplan.md` viser videre arbeid.

## Foreløpig verifikasjon av steg 09b

`npm run smoke:09b` har bestått med Node.js 22 i den isolerte utviklingstesten. TypeScript strict har bestått for innholdet i `src/content`, `src/sim` og `src/render`. Full `npm run verify` og bygging av selvstendig HTML er ikke bekreftet, ettersom pakkeinstallasjonen ikke fullførte i dette miljøet. Bruk Node.js 24 i WebStorm.

## Verifikasjon av steg 10

- `npm run smoke:09b` – bestått.
- `npm run smoke:10` – 288 kontroller av projeksjon og treffpunkt, og tre ruter, bestått.
- `tsc -p tsconfig.corecheck.json` – bestått for simulasjon, renderer og HTML-testvisning.
- Chromium via Playwright (offline, HTML lastet som sideinnhold): samme ovn ved tre zoomvisninger, panorering, ankomst, PC-oppgradering, demonstrasjonsklokke og mobilvisning bestått uten sidefeil.
- Full Vue/Vite-, ESLint- og Vitest-verifikasjon gjenstår. Filnavigering via `file://` var sperret i testmiljøet.
- Steg 10b erstatter denne grafikken med det innsendte midlertidige figurarket, sammenhengende skrog, fem PC-varianter og østvendt cockpit. Se docs/GRAPHICS-10B.md.

## Steg 10b

Kjør `npm run smoke:10b` for skrogkomposisjon, alle 196 ruter, dører, gangretninger og bildemål. Full Vue/ESLint/Vitest/Vite-verifikasjon er fortsatt utestående i miljøet.

Verifisert i steg 10b: TypeScript strict (kjernen), smoke:09b, smoke:10, smoke:10b, alle 79 PNG-mål og den selvstendige HTML-testen i Chromium (offline sideinnhold). Filnavigering via file:// er sperret i testmiljøet.

## Steg 10c – Technical Cleanup

Prioriterte rettelser av auditfunn, før steg 11. Se `docs/AUDIT-10C.md` for alle endringene, testresultatene og gjenværende begrensninger.

- `src/sim/actor.ts`, `actorGroup.ts` og `journey.ts`: felles bevegelse, dørbeskyttelse og gulvreservasjon.
- `src/sim/crewDirector.ts`, `family.ts` og `ellieRoutine.ts`: prioriterte ordre, bevart fremdrift og koordinert familieaktivitet.
- `src/sim/clock.ts`: fast 30 Hz simulasjon, adskilt fra rendering; forsinket tid tas igjen i begrensede puljer.
- `src/sim/session.ts`: felles modell for begge grensesnittene.
- `src/content/roomTemplates.ts` og `workCatalog.ts`: gjenbrukbare rommaler og jobbdefinisjoner.
- `src/ui/useDeckView.ts`, `WorkQueuePanel.vue`, `deckView.css`: oppdelt grensesnitt.
- `npm run smoke:10c`: regresjoner for alle konkrete auditfunn, 12 544 rutepar under forskjellige dørtilstander og en simulert døgnsyklus.

Verifisert med TypeScript 5.8.3 og Node.js 22.16 i kjernemodellen; prosjektets avtalte Node.js 24 og fulle `npm run verify` er fortsatt en utestående godkjenningsport. Ingen prosjektregler er lempet. Utstyr, økonomi og større skip må fortsatt utvikles og testes i senere steg.


## Steg 11–13 – Lager, produksjonsordrer og avbestilling (tidligere test)

1. Klikk på smelteovnen og velg **Smelt iron** to ganger.
2. Første ordre får `Reserved · awaiting collection`, den andre `Waiting for iron ore`.
3. Lukk og åpne panelet; begge ordre består i samme spilløkt.
4. Avbestill den første ordren. Nummer to får reservasjonen. Avbestill også den, og malmen blir tilgjengelig igjen.
5. Klikk på Storage Coffin eller PC for å se samme lagerbeholdning. Bestillingene teller mot PC-ens kapasitet.

Startbeholdningen er én jernmalm og null barrer. Den tidligere testen omfattet reservasjon. Henting, transport og smelting er nå implementert i steg 14–19. Permanent lagring kommer i steg 20. Den gamle `Queue Check furnace` er fortsatt bare en inspeksjon.

Kjør `npm run smoke:13` og `python tests/browser-production.py` (krever Python Playwright og Chromium). `npm run build:offline` bygger den selvstendige HTML-visningen. Se `docs/STEPS-11-13.md` for faktisk verifikasjon og blokkere.


## Steg 14–19 – Første komplette produksjonskjede

Klikk **Smelt iron** på ovnen. Callum henter malm fra kisten, bærer den til ovnen og går videre med andre oppgaver mens malmen smeltes. Etter 12 simulerte sekunder er barren klar for henting. Den telles som tilgjengelig på lager først når Callum har levert den.

Se lagerstatus ved å klikke på kisten, ovnen eller PC-en. En andre ordre venter på mer malm. Avbestilling er mulig før henting; etterpå er den sperret. Midlertidig startbeholdning er én jernmalm. Ovn og strøm er prototyper; strømsystemet kommer i steg 27. Lagring kommer i steg 20.

Kjør `npm run smoke:19` og `python tests/browser-iron-chain.py`. Dokumenterte resultater og begrensninger ligger i `docs/STEPS-14-19.md`.


## Steg 20–23 og 23b – Lagring, byggekø og Pip

- **Save / Load** lagrer og gjenoppretter et versjonert lokalt kontrollpunkt i IndexedDB. Velg eksplisitt Load etter omstart. Ingen tid legges til mens nettleseren er lukket.
- Hvis nettleseren blokkerer lokal lagring, åpne PC-panelet og bruk **Save file / Load file**. Filen inneholder spillmodell, aktørbevegelse, dører, døgnklokke, produksjon, ressurser og byggeordrer. Kamera og visuelle lysinnstillinger lagres ikke. Dette er manuell lagring, ikke full automatisk lagring eller synkronisering.
- I Build PC, bestill Workshop module eller Storage module. Hver testordre reserverer én jernbarre. Dra en rad foran en annen eller bruk pilknappene. Rekkefølgen bestemmer hvem som får materialet. Selve blueprint-plasseringen kommer i steg 24.
- Pip (DK-01) er en transportrobot som starter i standby. Klikk Pip og velg **Assign transport to Pip**. Den bruker samme transportkjede, dører og kollisjonsmodell som Callum, også mens han sover. Bytte av transportansvar er sperret under fysisk last. Pip har teststrøm; batteri, lading og robotbygging kommer senere.
- `npm run smoke:23` tester lagring i transport, prioritering, avbestilling og robottransport. `python tests/browser-build-and-save.py` tester den selvstendige HTML-filen, faktisk drag-and-drop og lagringsfil fra én nettleserøkt til en ny.

Se `docs/STEPS-20-23.md` for kontrollresultater og begrensninger. Full Vue/Vite/ESLint/Vitest-verifikasjon og IndexedDB på en normal nettleserorigin er utestående.

### Space overview

Zoom ut forbi Fit for å se skipet som et lite objekt i rommet. De seks nye oversiktsnivåene går ned til 3,125 % av Fit. Trykk 0 eller Fit for å gå tilbake. Skipet og arbeidskøen fortsetter å kjøre. Test med `python tests/browser-space-zoom.py`. Verdensrommet er foreløpig den eksisterende dekorative bakgrunnen; verdensnavigasjon kommer senere.


## Steg 23c – Pip, lyd og første designoppdatering

Nye spill starter med 20 jernmalm og ingen jernbarrer for å kunne teste flere ordre. Gamle lagringer beholder beholdningen; reservasjoner og kapasitetsregler er uendret. Klikk Pip og velg **Assign transport to Pip** for å overføre jerntransporten. Pip utforsker skipet og stopper ved interessepunkter også uten oppdrag. Arbeid har forrang. Byggeordrer venter fortsatt på blueprint-systemet (steg 24).

Pip bruker den nyere DK-01-prototypen med 24 × 24 rammer, ca. 12 × 14 synlige piksler, fotanker og separate lysbilder. Klikk **Sound: Off** for å aktivere lyd. Lydpakke v0.2 er integrert med et begrenset antall rom-, maskin-, robot- og hendelseslyder, avstandsdemping og stillhet ved utzooming. Historie-, EVA-, batteri- og ladespor er beholdt i kildekoden, men ikke aktivert. **Light effects** styrer uavhengige lysvariasjoner. Cockpiten har fått større front- og sidevinduer.

Den nye skipsbriefen med fem referanser ligger under `docs/ship-design/`. Utvidet lugar og bysse, møbler, matproduksjon, måltider, matbonuser og nye rom er ikke implementert i 23c. Romkoordinatene er beholdt for å unngå å ødelegge eksisterende lagringer.

Kjør `npm run smoke:23c`, `npm run build:offline` og `python tests/browser-audio.py`. Se `docs/STEPS-23C.md` for faktiske resultater. Full prosjektverifikasjon og IndexedDB på vanlig origin er fortsatt utestående.

## Current build: step 23d

Open `Idle-Space-Game-Steg-23d.html` for the offline standalone edition. For development, open the project folder in WebStorm, use the declared Node.js 24 runtime, run `npm ci`, `npm run dev` and `npm run verify`. The full npm verification is still pending; the strict standalone core check and all smoke tests were run in the available environment.

- Inventory: open the coffin or click Inventory. Select slots to inspect quantities and reservations. It is a paginated unlimited stack view (24 slots per page, 99 per stack).
- Pip: use Auto, Pip or Callum as the default; individual production orders may override this default. The same order controls appear at the furnace and PC. A carried unit cannot switch carrier. Explicit assignments wait when blocked. Auto can use Callum if Pip has no valid route.
- Expanded cabin/galley: new TV and leisure points, refrigerator/cultivator prototypes and dining furniture. Food simulation is not active yet. Old save files are accepted.
- Current test: `npm run smoke:23d`, `tsc -p tsconfig.corecheck.json`, `python tests/browser-23d.py` (with Playwright and Chromium installed). The new HTML can be regenerated with `npm run build:offline`. Existing older HTML/browser tests are a retained 23c reference, not validation of 23d. See `docs/STEPS-23D.md` for results and limitations.


## Steg 42

- Åpne Navigation og velg Start manual flight. Vent på Callum ved pilotsetet. WASD akselererer; slipp for drift, Space for brems. Eksos er knyttet til skyvekraft, ikke til om skipet bare er i bevegelse.
- Navigation viser oppdagede mål, radar-/collector-oppgraderinger og bergings-/utvinningshandlinger. Uoppdagede mål mangler radar-navn og er ikke valgbare. Zoom ut for sektoroversikt. Oppgraderingene og ressurstiden er prototypetestverdier.
- Save og Load bruker lokale checkpoints når lagring og Web Locks er tilgjengelig. PC → Save file / Load file fungerer også som portabelt alternativ. Ingen fremgang når nettleseren er lukket. For ekte lokal lagring anbefales en vanlig HTTP/HTTPS-opprinnelse, f.eks. Vite lokalt.
- `npm run smoke:42` tester nye spillregler, checkpointvalidering og simulert tofanelås. `python tests/browser-42.py` kjører offline HTML-test. `python tests/browser-persistence-42.py` er ekte HTTP-lagringstest og må kjøres i et miljø som tillater lokal navigering.
- Full Node.js 24/Vue/Vite/Vitest/ESLint/Prettier-verifikasjon er ikke bestått i arbeidsmiljøet. Testutgaven er bygget med Node 22.16 og TypeScript 5.8.3; bruk deklarert Node 24 og låste pakker for produksjonsbygg. Se `docs/STEPS-33-42.md`.
- Fysisk EVA med luftsluse, drakt, tether, salvage, mining og utvendig arbeid er planlagt i Arbeidsplan.md. Prototypen utvinner foreløpig fra menyen.
