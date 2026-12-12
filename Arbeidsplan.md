# Aktiv arbeidsplan — fase 4 (42d / 42e)

Oppdatert 11. desember 2026 etter gjennomgang av GitHub og tilgjengelige prosjektdokumenter. Denne filen er eneste autoritative arbeidsliste. Plan-chatten vedlikeholder den; tidligere milepæler nedenfor er referanse, ikke oppdatert teststatus.

**Viktig:** `main` har nå 42d-portert TypeScript/Vue etter merge av PR #13; full verifisering gjenstår. GitHub Pages har stabil 42d HTML og separat 42e-måltidseksperiment. Ingen av de nyere HTML-byggene er bevis på integrert TypeScript/Vue-kildekode. De komplette kjørbare modulene fra 42d og 42e er sikret byte-identisk i [recovery-grenen](https://github.com/SamuelGimse/idle-space-game/tree/b4b6d39b8fcf6405b69130b47c94646b3599dcac/recovery). Den opprinnelige nyere TypeScript/Vue-kilden er ikke gjenfunnet; #1 har rekonstruert 42d fra 42c og faktiske runtime-moduler. #8 porter 42e videre. Godkjent gangatlas, P0–P4-utkast og hovedatlas v2.1 er nå sikret; enkelte øvrige grafikkmastere og WAV-originaler mangler fortsatt i repoet. Se [gjenopprettingsstatus](docs/RECOVERY-STATUS.md).

| Oppgave | Status | Neste krav |
| --- | --- | --- |
| 42b — UI | Kjerne/HTML tidligere testet | Full Vue-godkjenning. |
| 42c — Modulært skip | Kildekode på main | 12 romplasser, hovedgang, seks hatcher, faste endeseksjoner, ett solcellepanel. Full skrogkunst, korridorkatalog, sammenkobling og lagringsmigrering gjenstår. |
| 42d — Restaurering og matproduksjon | Typed port merget i PR #13; stabil HTML uendret; QA utestående | Verifiser 42d-porten fra de gjenopprettede runtime-modulene. Developer rapporterer 88/88 alternative smoke-tester og 0 corecheck-diagnostikk; full Node 24, Vue og nettleser ikke kjørt. Alle ni låste rom har restaureringsoppskrifter i 42d-rapporten. Cargo Hold gir 5 scrap; Smelter/Collection Room bruker scrap. Workshop låser opp Construction PC; Pip monteres ved dock. Kultivator og fysisk tomatlevering til kjøleskap er dokumentert. Full reparasjonsgrafikk, lyssetting, modellprioritering og Vue-verifisering gjenstår. |
| 42e — Familie og mat | Separat eksperimentell HTML; #8 kan starte fra merget 42d med QA-forbehold | Port til typed source. 13 tidligere mock-/patchtester er ikke nettlesergodkjenning. Verifiser ekte ruter, avbrudd, måltider, bonuser og save/load. Integrer godkjente sprites, sitting/spising og familieaktiviteter. |
| 43–43c | Planlagt | Vrak og historie, fysisk kanon/magnet/Collection Room, EVA med tether, planetsonde med gulvluke. |
| 44–49 | Planlagt | Flyttbare rom, modulære tunneler, byggeplasser, maskinoppgraderinger, rør, strøm/batterier og fremdrift. |
| 50–66 | Planlagt | Roboter, forskning, progresjon, stabilitet, optimalisering og utgivelse. |

## Prioritert neste arbeid

1. Verifiser merget 42d-port (#1/PR #13) med #2 og #16. Sammenlign faktisk spilloppførsel; behold stabil HTML. Etabler reproduserbar Node 24- og nettleser-CI (#16).
2. Start #8: Integrere 42e-måltider fra de 66 gjenopprettede runtime-modulene i typed source og Vue-adapter, med separate tester. 42d er godkjent som utviklingsgrunnlag, ikke full QA/release. Behold eksperimentelle saves separat.
3. Importere gjenværende unike grafikkmastere fra den separate, verifiserte asset-handoffpakken hvis den er tilgjengelig. Behold godkjent gangatlas og kildefiler på GitHub. WAV-mastere kan gjenopprettes senere; alle 43 runtime-lyder er sikret. Se `docs/RECOVERY-STATUS.md`.
4. Fullføre akseptansekriteriene i `docs/PHASE-4.md` og `experiments/42e-meals/README.md`. Kjør Node 24, `npm ci`, `npm run verify`, relevante smoke-/browser-tester, IndexedDB og tofanelås. Rapporter faktiske resultater.
5. Integrere godkjente karakterark og modulært skrog. Fullfør utestående fase 4 før fase 43.

Se [42d-rapport](docs/STEPS-42D.md), [publiserte bygg](docs/RELEASES.md), [oppstart for nye chatter](LLM-ENTRY.md). Full revidert fase 4-spesifikasjon: `docs/PHASE-4.md`. Work PC administrerer oppgaver; rom og maskiner oppretter egne oppgaver. Construction PC håndterer nybygg og installasjoner, ikke restaurering. Legacy-layout og saves holdes adskilt; automatisk migrering gjenstår.


## Oppgavefordeling og chat-handoff

Opprettet 11. desember 2026. Oppdatert etter verifisert merge av PR #9–15 og gjennomgang av #1–8-handoffene. Alle åtte opprinnelige saker er fortsatt åpne; merge av en leveranse er ikke full akseptanse. GitHub Issues inneholder avgrensede leveransebeskrivelser og akseptansekriterier; denne arbeidsplanen styrer fortsatt prioriteringer og endelig status.

| Rolle | Aktiv sak | Startbetingelse |
| --- | --- | --- |
| Developer | [#1 — 42d TypeScript/Vue-port](https://github.com/SamuelGimse/idle-space-game/issues/1) | PR #13 merget; alternativ corecheck/smoke rapportert; QA #2/#16 gjenstår. |
| QA | [#2 — Baseline og fase 4-akseptanse](https://github.com/SamuelGimse/idle-space-game/issues/2) | PR #12 merget; faktisk kandidat-, browser- og lagringsakseptanse gjenstår. |
| Graphics | [#3 — Skrog, rom og hatcher](https://github.com/SamuelGimse/idle-space-game/issues/3) | PR #15 draft-art merget; visuell godkjenning og #18-geometri før integrasjon. |
| Animation | [#4 — Callum, Ellie og aktiviteter](https://github.com/SamuelGimse/idle-space-game/issues/4) | PR #14 draft 01 merget; visuell review og #19 gjenstår. |
| Sound | [#5 — Lyd og avspillingsaudit](https://github.com/SamuelGimse/idle-space-game/issues/5) | PR #10 audit merget; seks mockfeil følges opp i #17. |
| Lore | [#6 — Første vrak og funn](https://github.com/SamuelGimse/idle-space-game/issues/6) | PR #9 lore merget; forslag må godkjennes; #22 følger opp steg 43. |
| Game Design | [#7 — Startøkonomi og progresjon](https://github.com/SamuelGimse/idle-space-game/issues/7) | PR #11 audit merget; ingen forslag godkjent som runtimeendring. |
| Developer | [#8 — 42e måltider og familieintegrasjon](https://github.com/SamuelGimse/idle-space-game/issues/8) | Forarbeid rapportert. Start på oppdatert main; #1 godkjent som utviklingsgrunnlag med QA-forbehold. |

### Oppstartsprompt for hver fagchat

Kopier følgende og erstatt ROLLE og SAK med én rad fra tabellen:

> Du er ROLLE for Idle Space Game. Bruk GitHub-repo SamuelGimse/idle-space-game. Les LLM-ENTRY.md, den aktive delen av Arbeidsplan.md og GitHub-sak SAK med alle akseptansekriterier. Kontroller siste main-commit og relevante prosjektregler. Utfør kun din tildelte oppgave; respekter avhengigheter og godkjenningskrav. Bruk en separat oppgavegren, push og lever PR når mulig. Ikke endre arbeidsplanen, svekk lint, overskriv godkjente assets, eller publiser et nytt stabilt bygg. Rapporter commit SHA, endrede filer, faktiske testresultater, blokkere og neste steg i saken. Planner koordinerer review, integrasjon og endelig godkjenning. Hvis et verktøy eller en regel mangler, rapporter det eksplisitt.

Ingen ny fagchat kan opprettes automatisk fra plan-chatten. Rolle velges ved oppstart i en manuelt opprettet prosjektchat. Separate grener hindrer samtidige endringer i de samme filene; ikke merge før review. QA kan opprette avgrensede feilrapporter, men nye utviklingsprioriteringer skal forankres her. Kun Planner lukker oppgaver etter verifisert handoff og oppdaterer hovedplanen. #1 er merget og #8 kan nå starte; #2 avslutter fase 4-godkjenning etter integrasjon av godkjente assets og øvrige akseptansekrav. Ingen fase 43-implementasjon før fase 4 er godkjent.


## Arbeidsrunde 2 — nye avgrensede oppgaver

Opprettet 11. desember 2026. Fase 4 har fortsatt forrang. Ingen av de nye sakene er bekreftet påbegynt. Oppgavegrenene skal avgrenses slik at #8 ikke får konkurrerende endringer i simulasjon, session eller adaptere.

| Sak | Prioritet | Startbetingelse og ansvar |
| --- | --- | --- |
| [#16 — Node 24 / CI og nettleser](https://github.com/SamuelGimse/idle-space-game/issues/16) | P0 | Start nå; DevOps eier reproduserbar runner, #2 eier QA-godkjenning. |
| [#17 — Audio-cooldown og radius](https://github.com/SamuelGimse/idle-space-game/issues/17) | P1 | Start nå; audio-manager og tester, koordiner felles adaptere med #8. |
| [#18 — Hatch-adapter og korridorgeometri](https://github.com/SamuelGimse/idle-space-game/issues/18) | P1 | Start analyse og isolert geometri/tester; integrasjon etter koordinering med #8 og godkjent #3-art. |
| [#19 — Familieatlas draft 02](https://github.com/SamuelGimse/idle-space-game/issues/19) | P2 | Start ny asset-pakke; ikke overskriv draft 01 eller godkjent walk-atlas. |
| [#20 — Layout-/save-migrering](https://github.com/SamuelGimse/idle-space-game/issues/20) | P1 | Start kontrakt og fixtures; delt runtime-endring koordineres etter #8. |
| [#21 — Arbeidskøkontroller](https://github.com/SamuelGimse/idle-space-game/issues/21) | P2 | Start audit/testmatrise, isolerte UI-kontrakter; felles runtime etter koordinering. |
| [#22 — Steg 43: Vrak og historiefunn](https://github.com/SamuelGimse/idle-space-game/issues/22) | P3 | Forarbeid nå, implementasjon avventer fase 4-akseptanse og godkjent lore. |
| [#23 — Steg 43a: Mining Cannon/Collector](https://github.com/SamuelGimse/idle-space-game/issues/23) | P3 | Forarbeid nå, implementasjon avventer fase 4 og godkjent bootstrap. |
| [#24 — Steg 43b: EVA](https://github.com/SamuelGimse/idle-space-game/issues/24) | P3 | Forarbeid nå, implementasjon avventer fase 4, tidligere steg og avklart kiste/Airlock-økonomi. |
| [#25 — Steg 43c: Planetsonde](https://github.com/SamuelGimse/idle-space-game/issues/25) | P3 | Forarbeid nå, implementasjon avventer fase 4 og tidligere fysiske utvinningssystemer. |

### Godkjenningsgrunnlag

- Verifisert på GitHub: PR #9–15 merget; #1-kandidat `e2a51152ce346d03c07e7b1a68084a5e72f263cb` er ancestor av main. 42d-kilden er et tillatt utviklingsgrunnlag for #8, ikke et fullverifisert releasebygg. Eldre statusformuleringer i domenedokumenter beskriver recovery-baseline.
- Rapporter fra #1/#2: 88/88 alternative smoke-funksjoner, 0 corecheck-diagnostikk, 16/16 isolerte saveSlot-tester; ingen full Node 24 CLI, lint/format, Vue/Vite eller reell browser/IndexedDB godkjent. #16 etablerer testmiljø, #2 verifiserer nøyaktig kandidat-SHA. Ingen påstand om at Planner har kjørt testene selv.
- PR #14/#15 inneholder draft-assets; merge er kun bevaring, ikke kunstgodkjenning. Ingen integrasjon før review. PR #9/#11 inneholder forslag; ingen ny balanse/kanon eller Home Light er automatisk godkjent.
- Ny fase 5-kode venter på eksplisitt fase 4-akseptanse. Forarbeid til #22–25 skal ikke lage konkurrerende roadmap. Behold 01–66, 43a–c og eksisterende release-entrypoints.


## Arbeidsrunde 3 — status og neste avgrensede leveranser

Oppdatert 11. desember 2026, etter verifisering av main `ea4c7e2956969933c69709862a1ddbb494d6fe20` og [grønn CI-run 48880818069](https://github.com/SamuelGimse/idle-space-game/actions/runs/48880818069). Denne seksjonen oppdaterer status og startbetingelser fra tidligere runder; eldre avsnitt og domenerapporter er historiske når de avviker. Fase 4-akseptansen er fortsatt åpen, selv om CI er grønn.

### Verifiserte leveranser og restarbeid

| Sak | Levert / status | Gjenstår |
| --- | --- | --- |
| #1/#2/#16 | Typed 42d på main. PR #32 reparerte CI; 9/9 jobber, Node 24, full verify, Vue/HTTP-lagring. | #2 eier full feature-/art-akseptanse. Ikke likestill CI med ferdig fase 4. |
| #8 | Klarsignal og teknisk forarbeid. Ingen `src/sim/domesticMeals.ts` på main ved kontroll. | Prioriter typed 42e-måltidsport og reell kandidatverifikasjon. |
| #17/#37/#44 | Audio-policy, native Chromium og loop recovery merget i PR #28/#41/#47. | Full lytting, skjult fane og godkjent familie-eventintegrasjon. |
| #18/#38 | Isolert korridorgeometri og preview/cache-isolasjon merget i PR #29/#39. | #59 bygger videre på modellkontrakten; live construction/session/render/save etter koordinering og art-akseptanse. |
| #19 | Ingen handoff funnet. | Draft 02 og visuell godkjenning; ikke integrer draft 01 som godkjent. |
| #20/#43 | Migreringskontrakt/fixtures og checkpoint-recovery merget i PR #27/#46. | #51 snapshotvalidering, #57 detached preflight; tapsfri cross-layout implementasjon og review. |
| #21 | Arbeidskøkontrakt/fixtures merget i PR #30. | #58 isolert capability-read-model, senere kontroller i begge adaptere. |
| #22–25 | Tekniske spesifikasjoner og referansefixtures merget i PR #33/#34/#48/#49. | Fase 4-akseptanse, #60 felles bootstrap, godkjente designvalg og faktisk runtime. |
| #36 | Reell Vue-start, Cargo Hold, scrap, Smelter/Collection Room og midtordre-persistens merget i PR #40. | #52 full progresjon videre til Workshop/Pip, #53 matproduksjon. |
| #42 | Énfinger touch-pan merget i PR #45. | #50 pinch-zoom; #62 mobil HUD/menyer. |
| Pages | Isolert spillbar Vue-kandidat fra `e2e977891cfc69e48d2a4c6e2749cf9a6087c800`, ikke siste main automatisk. | #61 reproducerbart kandidatbevis; separat autorisasjon for ny publisering. |

Merget betyr leveranse på main, ikke automatisk lukking av sak eller full akseptanse. #50 og #51 ble opprettet parallelt av en annen arbeidschat og er kanoniske for sine avgrensninger. #54 ble lukket som duplikat av #50; detaljert pinch-akseptanse ble sendt til #50. #62 erstatter duplikatet i denne arbeidsrunden.

### Nye oppgaver og startbetingelser

| Sak | Prioritet | Start / scope |
| --- | --- | --- |
| [#52 — Vue-progresjon til Pip](https://github.com/SamuelGimse/idle-space-game/issues/52) | P0 | Start nå; test videre fra #36 uten injiserte ressurser. |
| [#53 — Fysisk matproduksjon](https://github.com/SamuelGimse/idle-space-game/issues/53) | P1 | Start nå; eksisterende 42d-food, ikke dupliser #8. |
| [#55 — Radar-/navigasjonskart](https://github.com/SamuelGimse/idle-space-game/issues/55) | P2 | Start isolert read-model/komponent. Adapterintegrasjon koordineres med #8/#21. |
| [#56 — Visuell renderer-QA](https://github.com/SamuelGimse/idle-space-game/issues/56) | P2 | Start nå; reelle captures, ikke automatisk kunstgodkjenning. |
| [#57 — Migreringspreflight](https://github.com/SamuelGimse/idle-space-game/issues/57) | P1 | Start ren modul/test under #20; ikke konkurrer med #51 eller #43/saveSlot. |
| [#58 — Typed work-order capabilities](https://github.com/SamuelGimse/idle-space-game/issues/58) | P1 | Start read-only modul/test under #21; ingen ny ordre-/sessionmutasjon. |
| [#59 — Korridorcommit/topologi](https://github.com/SamuelGimse/idle-space-game/issues/59) | P1 | Start isolert modell/test under #18; ikke aktiver live eller endre delt save før handoff. |
| [#60 — Fase 5 bootstrap](https://github.com/SamuelGimse/idle-space-game/issues/60) | P2 | Start felles økonomi-/avhengighetsreview av #7/#22–25. Ingen ny runtimebalanse eller fase 5-kode. |
| [#61 — Kandidatbygg og metadata](https://github.com/SamuelGimse/idle-space-game/issues/61) | P2 | Start CI/artefaktvalidering; ingen automatisk deploy. |
| [#62 — Mobil HUD og popovers](https://github.com/SamuelGimse/idle-space-game/issues/62) | P1 | Start responsive UI-test/fiks; ikke rør kamera/gesture #50. |

**Arbeidsrekkefølge:** #8 (42e-port) og #52 (full startakseptanse) er førsteprioritet; #50/#51/#53/#56 og isolerte #57–59 kan gå parallelt. Koordiner delte workflow-/Vue-/session-filer. #19 og #3/#4 venter på faktisk asset-review/godkjenning før runtime-integrasjon. #60 kan løse beslutningsgrunnlag mens #2-gate er åpen. Alle nye saker krever faktisk teststatus, verifisert remote og avgrenset diff. Ingen ny fase 5-runtime eller promotering av kandidat før den avtalte godkjenningen.


## Designbeslutninger 12. desember — cockpit og crafting (#85)

Disse avklarte kravene overstyrer eldre plassering og startregler. Eier godkjente skissen og tillot nullstilling av utviklingsprogresjon. Implementasjon på oppgavegren #85; se handoff og CI i GitHub-saken.

- [#85 — Explorer Bridge](https://github.com/SamuelGimse/idle-space-game/issues/85): Hele hovedskrogets bredde, avrundede baugkanter, panoramaglass, separate seter for Callum og Ellie mot baugen. To ruter bred hovedgang med fri inngang.
- Work PC og Build PC flyttes til hver sin side av cockpiten. Begge installert, låst og ute av drift ved ny start; flykontroller er operative. Restaurering gjennom rommenes egne menyer må fungere uten PC. Behold eksisterende Build PC-opplåsing via Workshop; Work PC aktiveres foreløpig ved Cargo Hold-restaurering (ingen ny kostnad).
- Workshop er fysisk crafting-rom, ikke administrasjonsterminal. Behold tolv ordinære romplasser og ID-er. Workstation (`workshop`) og Workshop (`makerLab`) er separate i gjeldende modell; eventuell videre omdisponering av Workstation avklares før implementasjon.
- Godkjent plassering: Work PC øverst (nord), Build PC nederst (sør), Callum og Ellie mot panoramaglasset i øst, fri sentral gangvei. Implementert 7 × 18 ruter med avrundet baug, se docs/ship-design/BRIDGE-V2.md. Nytt modulært lagringsspor bridge-v2 starter fra null; tidligere saves beholdes separat. Crafting-oppskrifter gjenstår.
- #85 eier felles cockpitgeometri og PC-flytting; koordiner med #3, #18/#59, #20/#57, #21/#58, #52, #56 og #60. Oppdater tidligere testforventninger for PC-opplåsing til nye regler, behold faktisk ressursflyt og eldre saves. Ingen ny crafting-oppskrift eller balanse uten godkjenning.

---

## Tidligere arbeidsplan (historikk)

# Arbeidsplan for Idle Space Game

## Arbeidsplan for romspillet

Steg 01–09 er ferdige, inkludert 07b. Steg 11–19 er implementert og testet i kjernemodellen og den selvstendige HTML-visningen. Første komplette produksjonskjede er verifisert. Steg 20–23 og ekstraoppgave 23b (Pip) er implementert i kjernen og HTML-testen. Kameraet kan også zoome ut til 1/32 av Fit. Ekstraoppgave 23c er implementert: korrigert Pip, tomgangsrutiner, lyd v0.2 og første designpass. Steg 24–28 er implementert og testet i kjernen og selvstendig HTML. Steg 28b og 29–32 er implementert; kjernen og selvstendig HTML er testet. Steg 33–42 er implementert i kjernen og HTML-visningen, med vedvarende sektorer, flymomentum, radar, planetutvinning og reparasjoner. Neste nummererte oppgave er 43 – vrak og historie; full lagringsgodkjenning gjenstår. Full prosjektverifikasjon fra 10c er fortsatt utestående. Steg 09b og 10 er implementert i kildekoden. En selvstendig nettleserprøve med samme simulasjon og renderer er verifisert med Playwright/Chromium. Full Vue/Vite-, ESLint- og Vitest-verifikasjon gjenstår; M2 er derfor ikke endelig godkjent. Callum er eneste spillbare figur; Ellie bor om bord og har egne rutiner. Grafikkchatten lager nye figurbilder, og dagens figurer er midlertidige. All tekst i spillet er på engelsk.

### Hovedperson og familie · designmål 10. desember 2026

**Callum Reid** (32, P01, `crew01`, `appearanceId` 1) er eneste spillbare hovedperson. Datteren **Ellie Reid** (3) bor om bord fra første morgen i historien. Etter hvert skal hun følge sin egen døgnrytme. Spilleren kan se henne leke, stelle en plante, sovne eller invitere faren med. Hun tar ingen arbeidsordrer. Callum har lysebrunt hår og glattbarbert ansikt. Ellie har blondt hår med en liten hestehale. Begge har en ramme på 24 × 32 piksler med fotpunkt (12, 32). Figuren hans fyller 32 piksler i høyden. Hun er 13 piksler høy inkludert hestehalen. Sett av en egen køye til henne og behold fri tilgang til senga hans.

I skipsarkivet står det «Two humans aboard. No other human contact confirmed.» Tidligere tekster om én kjent overlevende og 14 valgbare hovedpersoner beskriver forrige utkast. Behold figurarkene og de andre bakhistoriene som referanser. I spillet starter vi med Callum, også når en eldre romtest har lagret et annet utseende.

[Les familieplanen](Ellie-and-Callum.md) · [Se den illustrerte utgaven](Ellie-and-Callum.pdf) · [Hendelser på engelsk](FamilyEvents.en.json) · [Figurer og pikselmål](Reid-Sprites.zip)

### Grafikk i kodechatten · v2.1

Hent [Idle-Space-Art-v2.1.zip](Idle-Space-Art-v2.1.zip) i prosjektmappen og les [KODECHAT-PIXELART.md](KODECHAT-PIXELART.md). Pakken har atlas, enkeltbilder, lyslag og TypeScript-kode til Vite. [Bla i grafikken](Idle-Space-Art-Book.html) eller [prøv den smale hagen i en egen kopi av steg 09](Idle-Space-09-Ellies-Garden.html).

**Ellies lille kjøkkenhage er fast inventar i startskipet.** Den er klar på nivå 1 fra første bilde, uten bygging, forskning eller kjøp. Det separate dyrkerommet får glassvegger som et drivhus og bygges senere. Behold den lille hagen når drivhuset bygges.

I steg 09 er `garden` på (13, 14) og (13, 15) i kjøkkenet. Bruk `drawGalleyPlot` der. Ellie står på (14, 14). Behold fri adkomst fra (13, 13). `drawElliePlot` er den brede varianten for plassering på 2 × 1 ruter. Begge har 25 visuelle oppgraderinger, 20 blomster, fem matplanter og fire vekststadier. Vanning og første tomat følger familieplanen. Testkopien starter med én liten solsikkespire. Drivhuset er en grafikkprøve i katalogen. Ordinær stegnummerering og aktiv spillversjon er uendret.

### Steg 01 · Sett opp prosjektet

Kontroller prosjektreglene. Opprett et tomt Vue 3-prosjekt med Node.js 24, Vite og TypeScript i streng modus. Sett opp ESLint og Prettier. Steget er ferdig når en ren installasjon viser en tom side lokalt og produksjonsbygget består. Vent med spillkode til steg 02.

### Slik leser du planen

Planen har 66 nummererte steg og et eget designsteg 07b mellom 07 og 08. Først kommer milepælene og teknologivalgene, deretter arbeidslisten. Ta én oppgave om gangen. Bytt ☐ til ☑ ved nummeret når testen i siste kolonne er bestått. Vedlegget samler spilldesignet.

### Stemningsskisse

Skissen viser lys og stemning i et flere tusen år gammelt hjem for far og datter. Spillet skal ha egen pikselgrafikk i trekvartperspektiv ovenfra med synlige fronter og rette gulvrader.

## Rekkefølge frem til utgivelse

Milepælene er planlagte kontrollpunkter. Den spillbare romtesten er målet for M2. Første komplette tur er målet for M4. Deretter skal spillet tåle lange økter og stadig større skip.

### Fra prototype til første komplette spillrunde

| Steg | Leveranse | Klar når |
| --- | --- | --- |
| M0 | Reproduserbart prosjekt | Steg 01. Installasjon, format, lint, typekontroll og bygg fungerer på en ny maskin. |
| M1 | Rom og dører | Steg 02–06. To rom deler én dør. En stengt dør eller utilgjengelig seng oppdages. |
| M2 | Astronaut og oppgaver | Steg 07–10, inkludert 07b. I sju rom når han riktig brukspunkt ved ulike zoomnivåer. |
| M3 | Lager, ovn og byggekø | Steg 11–23. Én ordre flytter varer én gang. Byggekøen kan omprioriteres. |
| M4 | Første spillrunde | Steg 24–31. Spilleren finner kisten, henter malm, smelter med strøm og bygger et rom. |

### Fra spillrunde til varig univers

| Steg | Leveranse | Klar når |
| --- | --- | --- |
| M5 | Tid og lagring | Steg 32–36. Skjult fane, frys, import, avbrudd og to åpne faner er testet. |
| M6 | Sektorer, radar og farer | Steg 37–43. En tømt asteroide er borte etter retur. Alle skader kan repareres. |
| M7 | Roboter og logistikk | Steg 44–55. Astronaut og robot kan dele jobber uten dobbel henting eller fastlåst trafikk. |
| M8 | Forskning og funn | Steg 56–62. En oppdagelse åpner en gren. Fremgang overlever en innholdsoppdatering. |
| M9 | Utgivelse | Steg 63–66. Et eldre spill kan oppgraderes. En ny spiller kan fullføre introduksjonen uten hjelp. |

### Én aktiv oppgave

Arbeid med det første steget som mangler godkjenning. Godkjenn det når testen består og tidligere funksjoner fortsatt virker. Finner vi en feil fra en tidligere milepæl, skal vi lage en test som viser feilen og rette den før vi fortsetter.

## Teknologistakk og ansvar

Vi planlegger å skrive spillreglene i TypeScript med strict slått på. Vue 3 skal vise knappene og panelene. Canvas 2D skal tegne rom, utstyr og astronaut lokalt i nettleseren.

### Verktøy og bruksområder

| Verktøy | Slik bruker vi det |
| --- | --- |
| Node.js 24 og Vite | Node kjører utviklingsverktøyene. Vite starter en lokal utviklingsserver og bygger statiske filer for nettleseren. |
| TypeScript | Hold ordre, ruter, klokke og lager uavhengig av skjerm og nettleser. Funksjonene tar inn data og gir et kontrollerbart resultat. |
| Vue 3 | Vis valgt utstyr, aktivitet og etter hvert ordrer. Panelene sender kommandoer og eier bare valg i grensesnittet. |
| Canvas 2D | Tegn gulv, figurer, utstyr og lys i egne lag fra samme romdata. Regn klikk tilbake til skipets koordinater før du velger objekt. |
| Vitest | Test spillregler med små datasett og en styrt klokke. Start med døren mellom to rom i steg 04. |
| Playwright | Fra steg 10 skal vi teste spillet i en nettleser. Klikk på utstyr og kontroller valgt mål, ankomst og zoom med gangfeltene synlige. |
| IndexedDB | Legg til lokal lagring i steg 20. Lagre en versjonert kopi av spilltilstanden og test innlasting under transport. |

### Ett klikk gjennom systemet

Når steg 12 er klart, skal et klikk på «Smelt iron» sende oppskrift, ovn og unik ordre-ID til simuleringen. Panelet viser resultatet. Canvas tegner først transport når simuleringen starter en faktisk hentejobb.

### Fra kildekode til spill

Planlegg `npm ci` for ren installasjon fra låsefil og `npm run dev` for lokal visning. Lag `npm run verify` for Prettier, ESLint med Vue-regler, typekontroll og bygg. Legg til testene fra steg 04.

### Når vi vurderer PixiJS

Mål først et stort skip ved fast zoom. Hvis tegning tar mest tid, prøv å gjenbruke ferdigtegnede gulv og skjule usynlige rom. Vurder PixiJS bare hvis målinger fortsatt viser at Canvas 2D hindrer jevn visning. Bruk samme testscene ved sammenligning.

## Steg 01–10 · Spillbar romtest

Lag en lugar med møblene i hjørnene og et smelterom med ovnen i midten. De to rommene tester begge gangmønstrene. Utvid til sju rom først når astronauten når fram.

### Fra tom side til første gåtur

| ID | Én endring | Test som må bestå |
| --- | --- | --- |
| ☑ 01 | Sett opp prosjektet | En ren installasjon starter lokalt og bygger en tom side uten feil. Kontroller M0. |
| ☑ 02 | Lag spillmodellen | Beskriv én gulvrute med x og y. En testverden skal gi samme startposisjon ved hver opprettelse. |
| ☑ 03 | Koble to rom med én dør | Les gulvrutene fra romdata. Naboparet skal dele tre dørruter. En yttervegg skal være tett. |
| ☑ 04 | Legg til Vitest | Kjør dørtesten automatisk. Steng døren i testdataene og kontroller at testen oppdager endringen. |
| ☑ 05 | Tegn det første romparet | Vis seng, ovn og dør i trekvartperspektiv. Kontroller plasseringen mot modellen med synlige gulvruter. |
| ☑ 06 | Finn vei til en seng | Finn langsiden av senga. Test deretter stengt dør og åpen dør med sperret langside. Begge skal avvises. Kontroller M1. |
| ☑ 07 | Velg utstyr ved klikk | Velg «Rest» på senga. Vis aktivitet og beregnet vei til brukspunktet. |
| ☑ 07b | Ta i bruk det nye designet | Sammenlign den spillbare romtesten med designet fra den andre chatten. Kontroller fast oppstart med Callum, Ellie, lys, klikkfelt, dører og gangveien til senga. |
| ☑ 08 | La astronauten gå | Figuren går rundt ovnen og gjennom døra til senga. Sjekk at føttene er på fritt gulv og at han vises bak eller foran ovnen. |
| ☑ 09 | Utvid romparet til sju rom | Kontroller at astronauten kan nå alle brukspunkter. Vis gangfelt som en valgfri kontroll. |
| ◐ 09b | Autonom arbeidskø og familiedøgnrytme | Kjerneprøver bestått. Full Vue/Vite-verifikasjon gjenstår. |
| ◐ 10 | Legg til zoom | Samme ovn valgt ved tre zoomvisninger, inkludert panorering; ankomst bekreftet med Playwright. Full prosjektverifikasjon gjenstår. |

### Steg 05–07 · Tidligere tester

Den første romtesten hadde to rom. Steg 06 la til cockpiten og prøvde seks lyskretser. I steg 07 kunne man bestille «Rest» ved å klikke på senga. Den gamle testen med tre rom og 29 skritt er beholdt i testkoden. Figurvalget fra steg 05 er fjernet.

### Steg 07b · Callum og Ellie

Callum Reid er faren og eneste spillbare figur. Han er glattbarbert og har lysebrunt hår, lys strikkegenser, lappede bukser og arbeidssko. Ellie har en blond hestehale, stjernegenser og en liten blomst hun løfter ved plantene. Figuren hennes er 13 piksler høy inkludert håret. Hun har sin egen køye i lugaren. I testen holder hun seg ved plantene i byssa. Velg «Join Ellie» for å sende Callum til henne.

Designgrunnlaget er «Idle Space Game · Design og sprites» v2.0, 10. desember 2026, side 1–8. Oppdatert figurvalg følger beslutningen om Callum og Ellie. Gulvrutene er 16 × 16 bildepiksler. Begge figurer har en ramme på 24 × 32 piksler, med føttene i (12, 32). Ellie tegnes mindre i rammen. Ovnen bruker nivå 1 med separat lyslag. Den lappede stolen, de tre frontvinduene og de grønne skjermene bygger på cockpitstudien. Inngangen er flyttet til vestveggen mot verkstedet for å beholde skipets form med fem rom på rekke.

### Steg 08 · Fra valg til ankomst

Callum går tre ruter i sekundet i fire retninger. Han går rundt maskiner, ser mot målet ved ankomst og kan skifte oppgave underveis. En ny ordre erstatter den aktive. En sperret vei beholder målet. Når døra blir åpnet, prøver han på nytt. Døra kan ikke lukkes på ham. Prøv «Check reactor» fra cockpiten og deretter «Rest». Den turen går gjennom smelterommet.

### Steg 09 · Sju rom

Romtesten har seks delte dører, 115 frie gulvruter i rommene og 14 brukspunkter. Alle 196 kombinasjoner av start- og målpunkt er testet, inkludert tilfellene der Callum allerede er fremme. Fra start i cockpiten går han 24 skritt til senga. Trykk **G** for å kontrollere gangareal og brukspunkter. **O** åpner dørpanelet, **L** viser åtte lyskretser, og **H** skjuler menyene.

Dette er en romtest. Besøket ved utstyret viser at Callum når brukssiden. Lagerbeholdning, varetransport, smelting og bygging følger senere i planen. Ellies egen døgnrytme og frie bevegelse er ikke aktivert i denne versjonen.

### Steg 09b · Autonom arbeidskø og familien om bord


Dette er et **prototypeutkast i kildekoden**; prosjektet må fortsatt testes med full `npm run verify` på Node.js 24. Spilleren åpner kontrollpaneler umiddelbart ved klikk på utstyr. Klikk på PC-en åpner arbeidskø, ikke en kommando om å gå bort. En valgfri PC-besøkshendelse skjer bare når Callum har kapasitet. Klikk på andre maskiner legger en ordre i køen; Callum finner brukspunkt og utfører den på egen hånd.

- PC nivå 1: 3 plasser, deretter +2 for hvert nivå (opptil 30). I prototypen er nivåknappen gratis; produksjonskostnader kommer med ressurssystemet.
- Manuelle ordre prioriteres foran tilgjengelig selvstyrt vedlikehold; når ingen ordre venter, går Callum til oppgaver som må gjøres og deretter til kaffe eller PC.
- Hagen har **Harvest herbs** og **Auto Harvest**. En høsting øker prototypetelleren og planten får to timer veksttid. Dette er ikke den endelige ressursøkonomien.
- Ellie går selv til planter, PC eller køya, og tar ikke produksjonsordrer. De nye spritearkene leveres fra en separat grafikkchat.
- Tidsskala for testen: ett spillminutt per virkelig sekund. Ingen simulering når nettleseren er lukket.

**Fast familieplan, i spillklokke:**

| Tid | Callum | Ellie |
| --- | --- | --- |
| 07:00–12:30 | Arbeid og automatisk vedlikehold | Lek og planter |
| 12:30–13:00 | Fast pause sammen med Ellie | Leker med Callum |
| 13:00–17:30 | Arbeid og arbeidskø | Egne aktiviteter |
| 17:30–18:00 | Hjelper Ellie ved vasken og gjør henne klar | Sammen med Callum |
| 18:00–18:15 | Følger Ellie til køya og legger henne | Legges og sover |
| 18:15–00:00 | Arbeider videre, eller har fritid hvis ingenting er tilgjengelig | Sover |
| 00:00–07:00 | Sover automatisk i sin egen seng | Sover |

Kritiske reparasjoner skal senere kunne avbryte denne planen, men dette er ikke implementert før reparasjonssystemet finnes. Arbeidskøen lagres heller ikke permanent før lagringssteget. **Ingen ordre om å sove eller passe Ellie er nødvendig.**

### Steg 10 · Kamera og zoom

- Musehjul zoomer om pekeren. Høyre eller midtre museknapp panorerer. Kameraet har avgrenset panorering, Fit og heltallszoom 1×–8× over tilpasset oversiktsnivå. Tastene `+`, `-` og `0` har samme funksjoner.
- Kameraet endrer bare presentasjonen, aldri gulvruter, kollisjoner, arbeidskø eller klokke. Samme projeksjon benyttes til tegning og trefftesting.
- `src/render/camera.ts` har en ren kameramodell. `cameraInput.ts` kobler musehendelser til modellen og rydder opp ved avslutning. Vue-visningen og den selvstendige HTML-prøven benytter samme renderer.
- 306 projeksjons- og klikkontroller og tre gangruter bestått. Playwright/Chromium valgte ovnen ved Fit, 2× og 3× med panorering. Callum ankom smelteovnen etter ordre. PC-kapasitet, klokke, mobilstørrelse og kjøring uten nett ble også kontrollert. HTML-innholdet ble lastet direkte i testnettleseren; lokal `file://`-navigering var sperret av testmiljøet.
- Den separate HTML-prøven benytter en lett DOM-visning i stedet for kompilert Vue, fordi npm-installasjonen tidligere stoppet. Den bruker samme TypeScript-kode for spillregler, renderer og kamerakontroll. Full Node.js 24 / Vue / Vite / ESLint / Vitest-verifikasjon og M2-godkjenning gjenstår.
- Figurarkene fra forrige mislykkede forsøk er ikke i bruk. Steg 10b erstatter dem med det nyeste innsendte midlertidige arket. Endelig aktivitetsgrafikk gjenstår.
- Steg 11–19 er senere implementert på uttrykkelig bestilling fra spilleren. M2-godkjenningen er fortsatt utestående. Neste nummererte oppgave er 20.

### Familieliv · planlagte prøver i eksisterende steg

- **07b–10** · Prøv Callum uten fast krus og Ellie i stjernegenser ved siden av ham. Behold de gamle figurene i referansematerialet. Test først ståsted, skala, fri gang og sikt. La den første gangtesten bruke Callum.
- **Etter 20** · La Ellie gå selv fra køya til en ledig plass ved vinduet. La faren stille seg ved siden av henne når han har fri. Lagre og fortsett midt i en felles scene.
- **Etter 29** · Når autopiloten er stabil, kan Callum løfte Ellie opp i det ledige pilotsetet. Hun sklir ned via et trinn straks spilleren ber om manuell styring. Skipet venter trygt på Callum.
- **Etter 36** · Prøv hele døgnet på 36 minutter. Test legging, TV, såing, vanning, innhøsting og daglige variasjoner. Sammenlign synlig og skjult fane. Etter 41 og 51 testes også avbrudd ved reparasjon og møte med transportrobot.

De senere familieprøvene følger de planlagte stegene. De endrer ikke nummereringen.

### Arbeidsmåte for hvert steg

Beskriv ett forventet resultat før endringen. Start med manuell kontroll. Fra steg 04 skriver vi testen først når regelen kan testes automatisk. Kjør tidligere kontroller på nytt før neste steg. Hvis noe svikter, rett det i samme steg.

## Steg 11–20 · Første jernbarre

Når den planlagte romtesten er godkjent, kan vi lage den første arbeidsordren. Bruk én ovn og én enhet jernmalm i Black Hole Storage Coffin. I vanlig spill skal kisten senere finnes under introduksjonen.

### Neste oppgaver i fast rekkefølge

| ID | Én endring | Test som må bestå |
| --- | --- | --- |
| ☑ 11 | Reserver jernmalm | Med én enhet får A den eneste reservasjonen. B venter. Gjentatt A gir ingen ny ordre. |
| ◐ 12 | Vis ordren på ovnen | Klikk «Smelt iron». Panelet viser riktig ordre også etter at det ble lukket og åpnet igjen. |
| ☑ 13 | Frigi ved avbestilling | Avbryt A før henting. Den ventende ordren B overtar samme enhet én gang. |
| ◐ 14 | Gå til kisten | Bare ordren som har fått malm, sender astronauten til kistens brukspunkt. |
| ◐ 15 | Hent én enhet | Ved ankomst er kisten tom, reservasjonen fjernet og én enhet synlig på astronauten. |
| ◐ 16 | Gå til riktig ovn | Lasten følger figuren gjennom døra. Ved ny rute ligger samme last fortsatt hos ham. |
| ◐ 17 | Lever råstoffet | Ovnen får én enhet ved ankomst. Lasten er tom. Ny behandling av ankomsten gir ingen ekstra malm. |
| ◐ 18 | Smelt på tid | Med teststrøm blir én enhet malm til én jernbarre etter avtalt tid. Flere klokkeslag gir ingen ny barre. |
| ◐ 19 | Lever barren tilbake | Bruk den samme transporten fra ovnen til kisten. Bare kisten inneholder barren ved slutten. |
| ◐ 20 | Lagre og fortsett | Last inn mens astronauten bærer malm. Runden ender med nøyaktig én barre i kisten. |

### Slik avgrenser vi steg 11

Skriv en Vitest-test med en kiste i minnet og to ordre-ID-er. Beregn ledig mengde som beholdning minus reservasjoner. Sjekk samme ordre-ID før mengden tildeles. Hold romtesten uendret i dette steget. Transport, tid og lagring kommer senere.

## Steg 21–31 · Første utvidelse

Etter steg 20 skal vi først bygge med testmaterialer. Deretter kan vi koble på verdensrommet og spille hele reisen fra start.

### Neste oppgaver etter første jernbarre

| ID | Én endring | Test som må bestå |
| --- | --- | --- |
| ◐ 21 | Vis en testordre på PC-en | Lukk og åpne panelet. Samme ordre ligger i køen. |
| ◐ 22 | Flytt én byggeordre | Dra B foran A. Rekkefølgen består etter innlasting. |
| ◐ 23 | Reserver metall | B får den eneste barren. A venter på mer. Kontroller M3. |
| ◐ 23b | Tidlig Pip-prototype | Én transportrobot overtar jerntransport uten dobbel henting. Batteri, ladestasjon og bygging av roboter kommer senere. |
| ◐ 24 | Plasser et omriss | Roter og speilvend omrisset. Vis dører. Avvis en sperret gang uten materialtap. |
| ◐ 25 | Lever til byggeplassen | Astronauten bærer metallet fra kisten til et tilgjengelig arbeidspunkt. |
| ◐ 26 | Fullfør første rom | Byggetid går bare under arbeid. Etterpå kan astronauten gå gjennom den nye døra. |
| ◐ 27 | Koble ovnen til skipets strøm | Ett solpanel driver ovnen. Den venter ved strømbrudd og fullfører én gang når strømmen kommer tilbake. |
| ◐ 28 | Innfør manuell flyging | Astronauten går til setet. WASD flytter skipet først når han sitter der. |
| ◐ 28b | Sitteanker, myk menneske/bot-kollisjon og automatisk maskinprioritet | Se `docs/SPEC-28B.md`. |
| ◐ 29 | Legg inn enkel autopilot | Skipet holder kurs og stanser før en hindring. Astronauten kan arbeide. |
| ◐ 30 | Finn kisten i et vrak | En ny reise gir kisten én gang. Et besøk til samme vrak gir ingen ekstra kiste. |
| ◐ 31 | Hent malm fra rommet | Utvinn én enhet fra en asteroide. Spill hele turen til et nytt rom og kontroller M4. |

### Spillrunden som skal binde alt sammen

Start uten kisten. Finn den i et vrak, hent malm, bestill smelting og bygg ett ekstra rom. Last inn underveis og fullfør jobben. Gå først videre til M5 når hele turen kan gjentas uten tap eller duplisering av materialer.

## Steg 32–43 · Tid og utforskning

Når én hel tur fra vrak til ferdig rom fungerer, sikrer vi at samme skip kan brukes over tid. Deretter utvider vi det lille startområdet sektor for sektor.

### M5 · Lagring og tid

| ID | Én endring | Test som må bestå |
| --- | --- | --- |
| ◐ 32 | Hent inn tid i skjult fane | Kjør samme 30 minutter synlig og skjult i samme økt. Sammenlign last, ordrer, energi og posisjon. |
| ◐ 33 | Avslutt økten ved lukking | Åpne lagringen neste dag. Ressursene og spilltiden skal være uendret siden siste lagring. |
| ◐ 34 | Behold en reservekopi | Avbryt lagringen. Den tidligere gyldige kopien åpnes og viser riktig tidspunkt. |
| ◐ 35 | Unngå samtidig lagring | Åpne spillet i to faner. Bare én får endre den samme lagringen av gangen. |
| ◐ 36 | Eksporter og importer | Flytt skipet til en tom nettleserprofil. Avvis en skadet fil uten å overskrive den gyldige lagringen. |

### M6 · Fra ett område til en varig verden

| ID | Én endring | Test som må bestå |
| --- | --- | --- |
| ◐ 37 | Generer nabosektorer | Fly over en grense og tilbake. Objektene får samme ID og posisjon uavhengig av rekkefølgen på besøkene. |
| ◐ 38 | Husk endringer i verden | Tøm en asteroide og reis bort. Ved retur etter innlasting er den fortsatt borte. |
| ◐ 39 | Vis radar og funn | Én oppgradering gjør et fjernere vrak synlig. Koordinatene lagres også når spilleren lar autopiloten fortsette. |
| ◐ 40 | Utvinn fra bane | En planet i bevegelse avgir riktig mengde. Bedre utstyr når et dypere lag. Skipet forblir ute i rommet. |
| ◐ 41 | Innfør reparasjon | En feil stopper én maskin. Astronauten kan få den i gang igjen selv om lageret er tomt. |
| ◐ 42 | Legg inn første fare | En kollisjon gir reparerbar skade. Den samme kollisjonen oppdages når spillet henter inn tapt tid. |
| ☐ 43 | Gi et vrak en historie | Et nødsignal leder til en loggbok. Den ligger fortsatt der etter en lang avstikker. |

### Før vi øker variasjonen

Bruk samme fremgangsmåte på neste funn eller fare. Legg til én hendelse, test at den kan oppdages, lagres og avsluttes trygt, og gå så videre til neste.

## Steg 44–55 · Automatisering

La astronauten utføre hele arbeidskjeden alene først. En robot får senere overta nøyaktig én kjent jobb. Da kan vi se om en feil skyldes jobbfordelingen eller selve jobben.

### M7 · Utvid det fysiske skipet

| ID | Én endring | Test som må bestå |
| --- | --- | --- |
| ☐ 44 | Flytt en seksjon | Flytting uten materialkostnad bevarer innhold og kø. En løsning som sperrer en seng blir avvist. |
| ☐ 45 | Sett opp flere byggeplasser | To gyldige byggeordrer reserverer hver sine materialer. Arbeid kan stanses og fortsette. |
| ☐ 46 | Oppgrader en ovn | Den samme ovnen får en ny oppskrift. Den eksisterende ordren kan fullføres som før. |
| ☐ 47 | Koble tank til maskin | Maskinen venter når røret mangler. Når røret kobles til, går riktig mengde fra tanken. |
| ☐ 48 | Prioriter strøm | Ved lav produksjon går den prioriterte maskinen først. Batteriet lades igjen ved overskudd. |
| ☐ 49 | Utvid fremdriften | Mål samme skip med og uten ekstra last, så med én ekstra motor. Drivstoff skal gi høyere fart enn strøm alene. |

### M7 · Fordel oppgavene

| ID | Én endring | Test som må bestå |
| --- | --- | --- |
| ☐ 50 | Bygg én transportrobot | Astronaut og robot vil hente samme last. Bare én får jobben, og ovnen mottar riktig mengde. |
| ☐ 51 | Del en dør | To aktører møter hverandre i en trang passasje. Begge kommer frem, uten å overlappe eller vente evig. |
| ☐ 52 | Lad ved behov | En robot med lite strøm velger en ledig lader før den går tom. Ingen last forsvinner. |
| ☐ 53 | Begrens aktive roboter | Når prosessoren er full, venter neste robot. Mer kapasitet gjør den tilgjengelig. |
| ☐ 54 | Gi roboten et nytt verktøy | En byggerobot fullfører en reservert seksjon mens astronauten arbeider et annet sted. |
| ☐ 55 | Send ut en drone | Dronen returnerer med den siste malmen. Skipet kan ikke motta den samme lasten to ganger. |

### Videre utvidelser

Legg til én rolle om gangen. Bruk den samme bestillingen som kontroll når en reparasjonsrobot, en forskningsrobot eller en robot fra et vrak overtar oppgaven.

## Steg 56–66 · Forskning og utgivelse

Utvid spillet uten at spilleren må forlate det gamle skipet. Hver ny teknologi skal endre en handling som allerede er forståelig, eller gjøre et nytt sted mulig å oppdage.

### M8 · Progresjon på samme skip

| ID | Én endring | Test som må bestå |
| --- | --- | --- |
| ☐ 56 | Gi erfaring for utført arbeid | Én byggejobb gir erfaring én gang. Kontroller at bonusen per nivå avtar ved høye nivåer. |
| ☐ 57 | Bygg et laboratorium | Forskning går fremover mens noen arbeider ved laboratoriet. Avbrudd bevarer innsatsen. |
| ☐ 58 | Velg et forskningsmål | Forutsetninger kommer i riktig rekkefølge. Et felles forkunnskapskrav legges bare inn én gang. |
| ☐ 59 | Lås opp en skjult gren | Skann en ruin. Først etter funnet blir den tilhørende teknologien synlig. |
| ☐ 60 | Forbedre autopiloten | Et ventende prosjekt mangler malm. Med rett teknologi finner skipet en passende forekomst og stopper trygt. |
| ☐ 61 | Lag en unik gjenstand | Et funn fra et vrak beholder utseende, opphav og egenskaper etter lagring og flytting til museet. |
| ☐ 62 | Gjenta en oppgradering | Et høyt forskningsnivå gir fortsatt litt bedre effekt. Kostnad og tidsbruk forblir gyldige. |

### M9 · Klargjør en versjon for spillere

| ID | Én endring | Test som må bestå |
| --- | --- | --- |
| ☐ 63 | Oppgrader gamle lagringer | En tidligere testlagring åpnes i ny versjon. Behold originalen hvis konverteringen mislykkes. |
| ☐ 64 | Mål det store skipet | Kjør samme testscene før og etter hver ytelsesendring. Forbedringen skal være målbar uten endret spillresultat. |
| ☐ 65 | Test introduksjonen | En ny spiller finner kisten og bygger et rom uten muntlig hjelp. Noter hvor spilleren stopper opp. |
| ☐ 66 | Test utgivelsen | Test lagring, gjenåpning og tilbakeføring i målplattformene før en offentlig versjon. |

### Etter første utgivelse

Velg én ny oppdagelse ut fra hva spillere faktisk gjør. Første kandidat kan være en maskinsivilisasjon med en unik robot, en loggbok og en ny forskningsgren. Del den i små oppgaver før utvikling.

## Slik organiserer vi prosjektet

Simuleringen er fasiten for skipet. Et panel kan lukkes og et skjermbilde kan tegnes på nytt uten at en ordre forsvinner. Opprett hver mappe når den får sin første oppgave.

### Én eier av hver type data

| Mappe | Ansvar og grense |
| --- | --- |
| `src/content` | Faste beskrivelser av rom, møbler, oppskrifter og teknologier. Kontroller ID-er, mål og nødvendige koblinger før innlasting. |
| `src/sim` | Klokke, romkart, ruter, ordrer og ressursregnskap. Tar imot kommandoer og gir tilbake tilstand og hendelser. Skal kunne testes uten skjerm. |
| `src/render` | Kamera, pikselgrafikk, lys, tegnerekkefølge og omregning fra skjermklikk til objekt. Leser spilltilstand og tegner den. |
| `src/ui` | Vue-komponenter for toppfelt, valg og paneler. Et klikk sender en kommando som simuleringen kan godta eller avvise. |
| `src/platform` | Nettleserklokke, lyd, tastatur, fanestatus og lokal lagring. Fjern hendelseslyttere når spillet lukkes. |
| `tests` | Små, faste eksempler for spillregler, lagrede verdener og noen få komplette turer i nettleseren. |

### Fra skisse til en del som kan brukes igjen

1. Tegn først gulvplassen på papir eller i et rutenett. Velg hva som sperrer veien, hvor astronauten står og hvilken vei han ser.
2. Lag en original grafikkfil i for eksempel Aseprite. Bruk lag for base, bevegelige deler og lys. Tegn vridde objekter fra samme kameravinkel. Eksporter PNG med gjennomsiktig bakgrunn og egne bilderuter for animasjon.
3. Knytt grafikken til gulvplassen med et fast ankerpunkt. Bruk et eget klikkfelt. Skygger og gnister skal aldri blokkere bevegelse eller stjele klikk.
4. Prøv én del i et referanserom. Sammenlign normal zoom og nærbilde. Gå foran og bak delen og kontroller at riktig objekt tegnes fremst.

### Hva vi venter med

Start lokalt i én nettleser. Kontoer, server og synkronisering mellom enheter kan vurderes hvis det oppstår et konkret behov. Få den første turen fra malm til rom til å fungere før vi lager mange varianter av hver maskin.

## Kryssgang og ringgang

En romtype kan ha gangvei gjennom midten eller rundt en maskin. Her er to eksempler på 9 × 9 gulvruter. Vi bruker samme regler for fri passasje i rom med andre mål.

### Fire dører og to måter å møblere på

A. Kryssgangen er tre ruter bred i begge retninger. B. Ringgangen holder minst én rute fri på alle sider av en maskin på 3 × 3. Fire hjørner på 2 × 2 har plass til utstyr.

### Frie ruter med alle utstyrsfeltene fylt

| Gulvmål | Kryssgang | Ringgang |
| --- | --- | --- |
| 7 × 9 | 39 på gulvet, 51 med dører | 38 på gulvet, 50 med dører |
| 9 × 9 | 45 på gulvet, 57 med dører | 56 på gulvet, 68 med dører |
| 13 × 9 | 57 på gulvet, 69 med dører | 92 på gulvet, 104 med dører |

### Resultater fra statisk rutetest

Den statiske kontrollen av romskissene dekker 6 maler med og uten speiling og rotasjoner på 0°, 90°, 180° og 270°. Alle 48 varianter, 192 søk fra inngangene og 288 forbindelser mellom dørpar besto. Hver dør tilføyer tre ruter utenfor gulvet.

Testskipet med 6 ulike rom og 5 delte dører besto kontrollen. Alle 327 frie gulvruter og 15 dørruter var tilgjengelige, totalt 342. Testen gjelder kun sammenheng i plantegningen. Bevegelige figurer og døranimasjoner må testes senere.

## Testskipet med sju rom

Legg motorrom, smelterom, lager, verksted og cockpit på rekke. Plasser lugaren over lageret og kjøkkenet under. Ved utvidelse foran cockpiten må pilotsetet og den fasetterte fronten kunne flyttes.

### Innvendige mål i steg 09

| Rom | Gulvruter | Praktisk kontroll |
| --- | --- | --- |
| Motorrom | 5 × 5 | Reaktoren står i midten. Det er fri vei rundt den. |
| Smelterom | 5 × 5 | Alle 16 ruter rundt ovnen på 3 × 3 er frie. |
| Lager | 7 × 5 | Kisten på 5 × 3 har en gang på én rute rundt seg. |
| Verksted | 6 × 4 | Callum kan gå fra begge dørene til PC-en og verktøyet. |
| Cockpit | 7 × 5 | Stolen bruker 2 × 2 ruter. Callum står på (3, 3) og ser nordover ved ankomst. |
| Lugar | 6 × 5 | Senga har en fri bruksside. Ellie har en egen mindre køye. |
| Kjøkken | 5 × 4 | Det er fri vei til kaffemaskinen, vasken, plantene og Ellie. |

### Slik sjekker vi en ny seksjon

1. Les gulv, vegger og utstyrsflater fra samme romdata. Bruk 16 × 16 bildepiksler per gulvrute og en figur på 24 × 32 piksler. Start øverst til venstre på (0, 0).
2. Speil før rotasjon. Flytt utstyr, brukspunkter, retninger og dører sammen. Bytt bredde og høyde ved en kvart omdreining.
3. Koble dører som møtes på motsatte sider. Dørplassen kan forskyves ved ulike rommål hvis begge åpningene fortsatt sammenfaller. Uten nabo er veggen tett.
4. Søk i fire retninger. Avvis overlapp og blokkerte innganger. Sjekk at alle har vei til riktig bruksside. En motor eller et solpanel trenger fri ytterside.
5. Marker problemet i forhåndsvisningen. Sjekk igjen når byggingen fullføres. Oppdater rom, dører og ruter i samme operasjon.

### Andre testskip

De faste testkartene med kun 9 × 9 rom bruker alle fem feltene i ringplanen. Kartet med 7 rom har 6 delte dører og 410 tilgjengelige ruter. Kartet med 33 rom har 52 delte dører og 2 004 tilgjengelige ruter. Tallene gjelder bare de statiske skissetestene.

## Et gammelt hjem i mørket

Skipet er flere tusen år gammelt. Callum holder det i gang mens Ellie setter sitt preg på rommene. Vi bruker de tre referansebildene som utgangspunkt for fargene og legger oss litt mørkere. Mest lys faller der astronauten faktisk bor og arbeider.

### Begynn med lugaren

La én leselampe lyse opp en lappet dyne, en slitt bok og et falmet bilde. En mørkere stripe i gulvet viser veien fra senga til kjøkkenet. Ved kaffemaskinen står et svart krus på en gammel kaffering og en liten gul kopp rett ved siden av. Resten av rommet får ligge i skygge.

### Gi hvert rom sitt eget preg

- **Skrog.** Hold ytterrommet nesten svart. Gi cockpiten en kort, fasettert front med ett stort vindu og to skrå sidevinduer. Vanlige moduler får avfasede hjørner og rette flater ved dørene.
- **Materialer.** Varier gamle sveisesømmer, ommalte plater og blanke tråkkfelt. La noen flater være tomme. Bruk rommets ID til å gjenskape den samme slitasjen ved hver innlasting.
- **Lys.** Bruk varm ravfarge i oppholdsrom og et svakere, kjøligere lys ved instrumentene. La ovnen lyse når den smelter. En sovende maskin trenger bare en liten indikator.
- **Sikt.** Skjul rutenettet under vanlig spill. Hold løse gjenstander på benker og i hjørner. Astronauten, det han bærer og brukssiden av utstyret skal kunne leses ved vanlig zoom.

### Tegn fra samme vinkel

Bruk original pikselgrafikk i samme trekvartperspektiv ovenfra som i Stardew Valley. Vis toppen og fronten på møbler og maskiner. Vis fronten av hjelmen når astronauten vender mot oss. Gulvrutene følger vannrette og loddrette linjer uten isometrisk skråstilling.

Finn ruten under føttene. Sorter figuren og møblene etter hvor de treffer gulvet. Astronauten skal gå bak ovnen på den ene siden og foran den på den andre. Ved rotasjon av rommet tegnes utstyret på nytt fra samme kameravinkel.

### Test én detalj om gangen

Begynn med én kaffekopp. Kontroller at den ligger på benken ved alle rotasjoner. Når kaffe senere blir en aktivitet, skal astronauten finne maskinen, hente koppen og ta en pause. En kritisk feil kan avbryte pausen. Ingen biologiske behov krever spillerens tilsyn.

## Data som binder spillet sammen

Skill faste beskrivelser fra det som har skjedd i ett lagret spill. To ovner kan dele én oppskriftstabell og likevel ha egne ordrer, skader og energiforbruk.

### Minste datasett

| Type | Viktigste opplysninger |
| --- | --- |
| RoomTemplate | ID, størrelse, tillatte plasseringer, frie ruter, dørpunkter og grafikk per ytterkant. |
| RoomInstance | Unik ID, mal, posisjon i skipet, orientering, speiling, skade og installert utstyr. |
| Machine | Maskintype, nivå, rom, fotavtrykk, bruksruter, strømbehov og egen ordrekø. |
| Actor | Gulvrute under føttene, retning, oppgave, last, fremdrift og ferdigheter eller batteri. |
| Recipe | Nødvendig maskin og nivå, mengder inn og ut, arbeidstid og energibehov. |
| Order og Task | Bestillingens prioritet, underoppgaver, avhengigheter, ansvarlig aktør og avbruddspunkt. |
| Inventory | Varer per sted, reservasjoner per ordre og fysiske overføringer med egen ID. |
| World | Sektor, lokal posisjon, spilltid, genereringsversjon, tilfeldighetsstatus og endrede objekter. |

### Én stabil identitet gjennom hele spillet

Bruk egne ID-er for oppskrift, installert maskin og bestilling. Lagring peker til ID-er, aldri til plass i en liste. Ved en innholdsoppdatering må gamle ID-er enten fungere videre eller oversettes ved innlasting.

### Standard for nye rom

En ny romtype skal kunne beskrives i data uten ny rutefinning. Kjør maltesten før rommet vises i byggemenyen. Ugyldige referanser, manglende grafikk, avhengigheter i sirkel og utstyr uten et brukbart felt skal gi navngitte feil.

## Astronauten og arbeidskøen

Spilleren bestiller et resultat. Astronauten finner veien. En forflytning skal aldri være avhengig av at spilleren ser på, eller av at en animasjon rekker å bli ferdig.

### Fra «Smelt iron» til ferdige barrer

1. Finn ovnens oppskrift og sjekk nivået. Opprett én bestilling. Mangler malm, vis hva som mangler og behold ordren.
2. Reserver råstoff for ordren når det finnes nok. Velg en ledig aktør med vei til både lager og ovn. Hver aktør kan ha én aktiv arbeidsoppgave.
3. Gå til en bruksrute ved kisten. Flytt reservert mengde til aktørens last. Vis malmen på figuren. Gå til et ledig felt ved riktig ovn.
4. Flytt lasten til ovnen. Start når nødvendig strøm og betjening er tilgjengelig. Oppdater jobben fra spillklokken, med egen status for strømmangel.
5. Gjør ferdig smeltingen én gang. Opprett en oppgave for levering til kisten. Vekk ventende bestillinger som nå kan utføres.

### Veivalg og prioriteringer

Bruk breddesøk i fire retninger til nærmeste ledige brukspunkt. Velg likt hver gang ved lik kostnad. For større skip kan rutefinneren først velge rom og dører. Beregn ruten på nytt hvis en dør eller et objekt på veien flyttes.

En kritisk reparasjon går foran vanlige oppgaver på neste trygge avbruddspunkt. Ved manuell flyging går astronauten til stolen. Foreslått oppførsel er å holde skipet trygt til stolen er nådd. Jobbstatus og last bevares frem til neste gyldige oppgave.

### Sikring mot tap og dobbeltarbeid

En vare befinner seg på ett fysisk sted av gangen. Reservasjon reduserer det som kan tildeles. Henting fjerner varen på lager og legger den i lasten samtidig. Ved avbestilling frigis en ubrukt reservasjon. Varer som allerede er hentet, leveres tilbake fysisk.

## Skipet som grensesnitt

Et klikk velger et objekt. Panelet viser bare handlingene og statusen som hører til det. Et lukket panel skal aldri stoppe en maskin eller slette en ordre.

### Planlagte paneler og handlinger

| Brukerhandling | Det som skal skje |
| --- | --- |
| Klikk på ovnen | MachinePanel viser gyldige oppskrifter, antall, behov, mangler og lokal kø. Høyere nivå åpner flere oppskrifter. |
| Klikk på PC-en | BuildQueue viser prosjektene vannrett nederst som et samlebånd. Dra et kort foran et annet for å endre prioritet. |
| Klikk på astronauten | AstronautPanel viser personlig inventar, nivå, erfaring, ferdigheter, last og oppgave. |
| Klikk på kisten | StoragePanel viser materialene etter trinn, med tilgjengelig og reservert mengde hver for seg. |
| Velg ny seksjon | BuildPreview viser omrisset, dører og gangfelt. Ved feil markeres akkurat det som sperrer. |
| Se på skipet | Topplinje, radar og åpne paneler skjules i observasjonsmodus. Grafene åpnes ved behov. |

### Hva skjer når køen endres?

Bruk ordre-ID for å finne kortet. Ved slipp sendes én flyttekommando med ønsket nabo-ID. Hvis et kort ble ferdig underveis, hent ny rekkefølge. Foreslått regel er å omprioritere arbeid som ennå ikke har startet. En aktiv jobb beholdes til en trygg pause.

### Samspill mellom Vue og spillet

Vue leser små utsnitt av tilstanden. Canvas 2D tegner bevegelser for hvert bilde. Et panel kan oppdateres sjeldnere enn scenen. Dra i panelet skal aldri samtidig flytte en seksjon eller gi flykommandoer. Når vinduet mister fokus, nullstilles aktive taster.

Test ved å legge to ordrer i kø, dra den siste først, lukke panelet, zoome og åpne det igjen. Gjenta med en ordre som fullføres mens kortet flyttes.

## Materialer, bygging og energi

Den første spillrunden binder sammen ett vrak, én ressurskilde, ett smelteverk og én ny seksjon. Hold produksjonskjeden kort nok til at spilleren kan se hvorfor noe venter.

### Første komplette tur

1. Fly til et merket vrak med WASD. Autopiloten holder først bare kursen og stopper ved kollisjonsfare. Introduksjonen gir Black Hole Storage Coffin.
2. Utvinn malm fra en asteroide med skipets laser. Vis gjenværende mengde og trekk fra det som hentes. Planeter behandles alltid fra rommet.
3. Bestill smelting i et eget rom. La en ordre vente på strøm eller malm. Spilleren kan bestille et nytt rom før alt er klart.
4. Velg ny modul på PC-en, roter og plasser den. Astronauten henter materialer og bygger på stedet ved stillstand eller under autopilot.
5. Vis stillas, lys og gnister fra faktisk arbeid. Ved ferdigstilling kobles rommet til skipet. Oppdater dører, masse, strøm og ruter.

### Få oppskrifter, flere muligheter

Bruk én enhet malm i den første testen. Planlegg 2 til 5 ingredienser og høyst 2 til 3 produksjonsledd i vanlige oppskrifter. Én ovnstype håndterer alle materialer den er oppgradert for. Flere ovner gir mer kapasitet. Raffinering og komponentproduksjon får egne stasjoner. Resirkulering skal testes mot oppskriftene for å unngå gratis vareøkning.

### Kraft og fremdrift

Solpanelene gir en liten grunnproduksjon og mer nær stjerner. Fordel strøm etter prioritet. Lad batterier med overskuddet. Avgjør eksplisitt hvor mye som reserveres til motorreaktoren. Strømkabler håndteres automatisk. Tanker og maskiner kobles med rør.

Bruk lagret reaktorenergi ved akselerasjon. Forholdet mellom samlet skyvekraft og masse styrer akselerasjon. Motornivået setter toppfart. Drivstoff gir mye høyere hastighet. Test reisen tilbake til en stjerne med tom drivstofftank og bare svak solstrøm.

## En sammenhengende verden

Spilleren kan fly i alle retninger, også tilbake til et tidligere vrak. Universet skal oppleves stort gjennom avstander og stillhet. Det skal være mørkt selv i et område med sjeldne funn.

### Bygg bare nærområdet

- Representer en posisjon som sektorkoordinat og en lokal posisjon i sektoren. Tegn i forhold til kameraet for å unngå at små bevegelser hakker langt fra start.
- Generer sektorer fra et felles verdensfrø, koordinater og generatorversjon. Gi hvert funn en stabil ID og én eiersektor. Bruk egne tilfeldighetsstrømmer til verden, funn og dekor.
- Last kommende sektorer før skipet når dem. Hold en sone med ekstra objekter langs kanten. Fjerne områder trenger bare oppdagelser og endringer.
- Lagre gjenstående malm, tømte vrak og pågående hendelser som avvik fra grunnkartet. Beregn planetbaner fra spilltid når en sektor lastes.

### Utforskning som tåler høy fart

Utvid radarens rekkevidde gjennom forskning. Etter hvert kan autopiloten lete etter ressurser, regulere fart, styre unna fare og stanse ved sjeldne oppdagelser. Test hele strekningen mellom to posisjoner, også ved innhenting av tid. Slik passeres ingen hindring mellom to oppdateringer.

Lagre koordinater automatisk. For et objekt i bevegelse lagres også objekt-ID. Ved warp forberedes målsektoren før posisjonen endres. Ingen planet åpner en landingsvisning.

### Farer og varige spor

En hendelse kan gi skade, nødsignal eller oppdrag. Kritiske systemer skal alltid kunne repareres med en tilgjengelig metode. Viktige oppdrag har ingen tidsfrist. Test med en strømfeil, en skadet reparasjonsrobot og tomt lager samtidig.

La sannsynligheten for sjeldne materialer stige med avstand. Håndlagde steder, artefakter, vrak og maskinsivilisasjoner bindes til områdets historie. En større oppdagelse kan åpne ny forskning uten å avslutte spillet.

## Spilltid og lagring

Så lenge samme spilløkt lever, skal en skjult fane kunne hente inn tapt simuleringstid. En ny økt starter ved den sist lagrede spilltiden. Den får ingen gevinst for tiden spillet var lukket.

### Én tidslinje, to måter å kjøre på

Start med 20 faste simuleringstrinn per sekund for aktive bevegelser. Tegn interpolerte posisjoner mellom trinnene. Bruk heltall for tid og ressursmengder. Legg hendelser med samme tidspunkt i stabil rekkefølge. Grafikk og lyd får aldri avgjøre utfallet.

I bakgrunnen slås tegning av. Ved gjenopptak i samme dokument måles resttid fra siste behandlede tidspunkt. Hopp til neste levering, strømskifte eller ferdige produksjon når ingen regel kan endres før det. Beregn flyging med kollisjonssjekk. Fordel store etterslep over flere oppdateringer. Stans skipet ved funn som krever det, mens tilgjengelig arbeid om bord fortsetter.

### Hva nettleseren kan avbryte

En skjult fane kan bli frosset eller helt forkastet. Ved forkasting overlever ikke minnet. Foreslått grense er at et nytt dokument alltid behandles som en ny økt. Vi unngår dermed å belønne tiden etter lukking. Ved forkasting kan tid siden forrige lagring gå tapt. Vis siste vellykkede lagring.

### Planlagt lagring fra steg 20 til M5

- Lagre i IndexedDB etter viktige handlinger, med jevne mellomrom og når fanen skjules. Start med 15 sekunder som mål. Vent aldri til siste lukkehendelse.
- Behold siste gyldige og forrige kopi. Bytt aktiv peker i samme transaksjon som den nye kopien. Kontroller format, versjon og referanser før bytte.
- Ta med spilltid, generatorversjon, aktive jobber, inventar, last, reservasjoner, skader, strøm, oppdagelser og endrede sektorer. Gjenoppbygg grafikk og ruter ved innlasting.
- Bruk én skribent per lagring. Ved faneovergang må skribentrett og versjon sjekkes på nytt. Ved full lagringsplass skal spilleren få varsel og kunne eksportere. Migrer importerte data i en kopi før de erstatter noe.

## Automatisering og forskning

Gi robotene samme arbeidsregler som astronauten. Da kan den første transportroboten overta en oppgave som allerede fungerer. Astronauten skal fortsatt kunne bidra med høyere ferdighet og spesialisering.

### Utvid med én evne om gangen

| Leveranse | Observerbar effekt |
| --- | --- |
| Transport | En robot reserverer én levering, henter råstoff og bærer det synlig til en ovn. |
| Lading og kapasitet | Velg lader med plass. Hold nok energi i reserve til returen. Prosessoren begrenser aktive roboter. |
| Vedlikehold | En skadet enhet kan settes i stand av en annen enhet eller astronauten. Ingen oppgave eies av to samtidig. |
| Trafikk | Reserver neste rute kortvarig. Ved kø får første ventende høyere prioritet. Ved fastlåsing viker én aktør til ledig gulv og planlegger på nytt. |
| Utvinning | Droner reserverer et mål, henter avgrenset last og returnerer før skipet forlater området. Test hva som skjer hvis målet tømmes. |

### Forskning som innholdsdata

Definer hvert fag som en avhengighetsgraf. Et valgt sluttmål legger inn kjente forutsetninger i riktig rekkefølge uten duplikater. Skjulte noder krever et faktisk funn. Fordel klare oppgaver mellom laboratorier, og krev astronaut eller forskningsrobot ved stasjonen.

Gi erfaring for utført arbeid. Hold grunnverdi og bonuser atskilt. Definer en avtakende effekt per nivå, og test at gjentatt forskning aldri gir negativ tid eller gratis produksjon ved avrunding.

### Funn som skal kunne beholdes

Begrens tilfeldige egenskaper til de valgte utstyrskategoriene i spilldesignet. Lagre resultat, opphav og versjonen av generatoren ved funnet. Lasting gir samme egenskaper. Museet viser de faktiske gjenstandene. Utvinning av Legendary-krefter kommer sent, etter at effekten på originalen er bestemt.

## Kontroller før utgivelse

Mål på en navngitt referanse-PC med fast oppløsning, nettleser og testverden. Tallene under er foreslåtte mål for prototypen. Måleresultater føres ved siden av målene når spillet kjører.

### Fra feil til repeterbar test

| Scenario | Det vi skal observere |
| --- | --- |
| Én enhet jernmalm | To bestillinger kan aldri reservere den samme enheten. |
| Last midt i døra | Last inn et spill under transport. Samme vare finnes én gang, og arbeidet kan fullføres. |
| Kritisk feil | Astronauten prioriterer reparasjon. Etter utbedring gjenopptas gyldig arbeid uten tap eller ny betaling. |
| 30 minutter | Sammenlign aktiv og skjult kjøring med samme kommandoer. Ved lukking og ny økt står spilltiden stille. |
| To faner | Bare én fane kan lagre. En gammel fane som våkner, kan aldri overskrive nyere fremdrift. |
| Lang reise | Returner til en tømt asteroide etter warp, lagring og versjonsbytte. Den skal fortsatt være borte. |

### Ytelse i et stort skip

Bruk 33 rom, 100 aktive roboter og et nærliggende felt med 1 000 vrak som belastningstest. Mål 95-persentilen for bildetid, tid fra klikk til tilbakemelding, antall omplanlegginger og minnebruk etter en time. Første mål er 60 bilder i sekundet ved normal zoom og respons innen 100 ms.

Tegn bare synlige sektorer, samle grafikk i spriteark og oppdater statiske gulv når de endres. Oppdater statistikk som tidsserier med begrenset historikk. Flytt en avgrenset oppgave til en Web Worker bare når en måling viser hvor ventetiden oppstår.

### Lansering og tilbakeføring

Bygg en statisk forhåndsvisning over HTTPS. Prøv en ny verden og minst én tidligere lagring i Chromium, Firefox og WebKit. Kontroller tastatur, zoom, vindusstørrelse og eksport. Behold forrige bygg og en lagringskopi fra før migrering for tilbakeføring.

### Teknisk lesestoff

[Canvas 2D](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API) · [Vue med TypeScript](https://vuejs.org/guide/typescript/overview.html) · [Vitest](https://vitest.dev/guide/) · [Playwright](https://playwright.dev/docs/intro)

[Fanens livsløp](https://developer.chrome.com/docs/web-platform/page-lifecycle-api) · [Synlighet](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API) · [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API) · [Web Locks](https://developer.mozilla.org/en-US/docs/Web/API/Web_Locks_API)

---

# Spilldesign for et endeløst romspill

## Skipet er menyen

Callum og datteren Ellie bor i et flere tusen år gammelt romskip. Ingen andre mennesker har svart dem ennå. I dette 2D-spillet for nettleseren styrer du skipet og velger oppgavene. Astronauten går selv til rett sted og gjør jobben.

### Klikk der jobben skjer

- Klikk på **smelteovnen** og velg «Smelt iron» for å legge jobben i ovnens kø.
- Klikk på **skipets PC** for å vise byggekøen som et vannrett samlebånd nederst på skjermen. Dra prosjekter frem og tilbake for å endre rekkefølgen. Krysset skjuler panelet. Arbeidet fortsetter.
- Klikk på **astronauten** for å se personlig inventar, nivåer og ferdigheter.

### Fri sikt til skipet

All pikselgrafikk er egendesignet. Kameraet ser skrått ned i det åpne skipet. Et konsekvent trekvartperspektiv viser både overflatene og frontene på møbler, maskiner og utstyr. Gulvet følger et rett, rektangulært rutenett.

Skipet er alltid sentrert. Zoom med musehjulet fra interiøret til planetene rundt deg. Minikartet viser objekter innenfor radarens rekkevidde. Du kan oppgradere radaren.

En smal topplinje viser ressurser, strøm og motordata. Klikk på rom og maskiner for å se detaljer. Grafer viser produksjon, forbruk og progresjon. I fullskjerm kan du skjule hele grensesnittet.

### Et hjem i mørket

En liten lugar, et trangt kjøkken og større maskinrom gir skipet en asymmetrisk form. Tegninger i barnehøyde og to par støvler ved senga viser hvor familien bor. Ubrukte rom ligger i mørke. Varmt lys samler seg rundt senga, kaffemaskinen og arbeidsbenken.

Et lappet sengeteppe, en falmet plakat og en tøykanin ved den lille køya gjør lugaren gjenkjennelig. Lakken er slitt langs de mest brukte gangveiene. Gamle sveisesømmer og metallplater i ulike nyanser forteller om tidligere reparasjoner. Verktøy ligger på benken, og gangene holdes frie.

Hver gulvrute tegnes i 16 × 16 piksler. Ved firedobling vises ruten i 64 × 64 skjermpiksler. Figur og omgivelser skaleres sammen uten utjevning. Rutenettet er skjult under spillet. Knapper og ikoner følger den samme retrostilen i pikselgrafikk.

Dører åpnes når noen passerer. Du ser hva astronauten og robotene bærer. Vifter og tannhjul roterer, indikatorer blinker og skjermer skifter bilde. Lamper, maskiner og motorer lyser opp omgivelsene. Damp, røyk, gnister og elektriske utladninger viser aktivitet og feil.

## Rom med fire innganger

Rommene er egne moduler i ulike størrelser. Vanlige moduler har avfasede hjørner. Den korte, fasetterte cockpiten har ett stort frontvindu og to skrå sidevinduer.

### To måter å holde gangveiene frie på

- **A. Kryssgang.** Møbler og utstyr står langs kantene. To frie gangveier krysser hverandre midt i rommet og forbinder alle fire dørene.
- **B. Gangvei rundt midten.** Astronauten kan gå hele veien rundt en maskin eller et møbel i midten. Målene 9 × 9 ruter og 56 frie gulvruter gjelder bare testeksempelet for denne varianten.

Alle romtyper kan ligge midt i skipet. Naborom deler en dør, normalt midt på veggen. Ved ulike romstørrelser kan døren forskyves så lenge gangveiene henger sammen gjennom hele skipet. Uten nabo er siden en tett yttervegg.

### Plass til å bo og arbeide

Kjøkkenet har benk, vask, skap og kaffemaskin. Sett av plass til et lite WC, en seng med fri tilgang fra langsiden og en egen køye til Ellie. Hver maskin, kiste, terminal og stol skal ha en ledig gulvrute på brukssiden som astronauten kan nå fra gangen.

### Forslag til byggesjekk

Før du plasserer, flytter, roterer eller speilvender et rom, kan spillet sjekke at alle dører og brukssteder fortsatt er tilgjengelige. Forhåndsvisningen markerer hindringer. Hvis du bygger foran cockpiten, kan frontglasset flyttes til den nye ytterkanten for å gi plass til en dør.

## Et svart, stille univers

Rommet er svært mørkt, med svart bakgrunn og lange, tomme strekninger. Skipet kan fly fritt i alle retninger. Du kan aldri lande på planeter. All utvinning skjer fra rommet.

### Spor etter dem som forsvant

En ukjent hendelse har fått nesten alt intelligent liv til å forsvinne. Menneskeheten har etterlatt seg store mengder teknologi. Ruiner fra flere tidsaldre forteller om sivilisasjoner som gikk under, blant dem en som strakte seg over flere galakser.

Maskiner kopierer seg selv og arbeider videre tusenvis av år senere. Radiosignaler på ukjente språk, urovekkende beretninger i loggbøker, uforklarlige fenomener og sjeldne møter med romvesener gir spor om fortiden.

### En verden uten lasteskjermer

Stjerner, planeter og måner inngår i systemer med bevegelige omløpsbaner. Områdene får egne fargetoner, ressurser og fenomener. Noen følger gamle sivilisasjoners grenser. Sjeldne, håndlagde steder dukker opp på tilfeldige posisjoner.

Jo lenger du reiser fra start, desto mer eksotiske blir funnene. Du kan møte enorme levende organismer, aktive maskinsivilisasjoner, Dyson-sfærer og gravplasser med tusenvis av vrak. Hvite dverger, nøytronstjerner og pulsarer preger enkelte områder.

### Hendelser uten tap av fremgang

Mens autopiloten styrer, kan du få inn nødsignaler og oppdrag eller oppleve tilfeldige hendelser. Noen oppstår kanskje bare én gang på flere hundre timer. Skipet lagrer koordinater til interessante funn automatisk. Viktige oppdagelser og oppdrag har ingen tidsfrist.

Kollisjoner i asteroidebelter, solstormer, stråling, svarte hull, gravitasjonsfelt og tekniske feil kan sette utstyr ut av drift. Astronauten kan aldri dø. Alt kan repareres. Nye skader forsvinner etter reparasjon, men skipet beholder sin gamle patina.

## Fra råstoff til nye rom

I introduksjonsoppdraget finner du Black Hole Storage Coffin. Denne kisten er et eget objekt med ubegrenset plass til materialer. Astronauten henter og leverer varene selv til roboter kan overta.

### Ressurser og vrak

En laser på skipet, gruverigger på skroget og små droner gir gradvis flere måter å utvinne råstoff på. Asteroider forsvinner når de tømmes. Planeter har store, begrensede forekomster som varierer med planettype og dybde. Bedre utstyr når dypere. Gassplaneter og stjerner krever egne metoder.

Vrak inneholder skrap, reservedeler, sjeldne maskiner med egne funksjoner, tegninger, loggbøker og roboter som kan repareres.

### Fra lagerkisten til byggeplassen

Smelteovnen har eget rom, adskilt fra motorrommet. Når du bestiller jern, går astronauten til kisten, henter malm og bærer den til ovnen. Når en byggeordre trenger det ferdige jernet, frakter astronauten eller en transportrobot det til byggeplassen.

### Få ledd i hver oppskrift

En oppskrift bruker 2 til 5 ingredienser og maksimalt 2 til 3 produksjonsledd. Smelting, raffinering og komponentproduksjon har hver sin maskintype. Oppgrader samme ovn for å smelte mer avanserte materialer. Bygg flere ovner for større kapasitet.

Gamle deler og maskiner kan resirkuleres. Vrak kan gi alternative oppskrifter. Du kan bestille mange prosjekter på forskudd. En ordre som mangler råstoff, venter i køen. En oppgradert autopilot kan lete etter det som mangler.

### Bygg videre på det samme skipet

Velg en ferdig seksjon i ønsket størrelse. Flytt, roter eller speilvend den gjennomsiktige forhåndsvisningen. Flere prosjekter kan pågå samtidig. Størrelse og kompleksitet avgjør byggetiden. Stillas og sveisegnister viser fremdriften.

Plasser utstyr langs kantene eller i midten etter rommets gangveier. Utvendig utstyr følger skroget. Rør kobler tanker til maskiner. Du kan flytte rom og maskiner uten materialtap og utvide skipet uten størrelsesgrense.

## Flyging og arbeid om bord

Ved manuell styring går astronauten til pilotsetet. Du flyr med WASD. Når autopiloten overtar, kan astronauten forlate setet og bygge mens skipet er i bevegelse. Callum kan løfte Ellie opp i det ledige setet så hun får sitte med beina dinglende. Kun Callum kan styre skipet manuelt.

### Fra fast kurs til ressurssøk

Første autopilot holder kursen og stopper før kollisjon. Senere kan den styre utenom farer, tilpasse farten til strømforbruket og oppsøke bestemte planettyper eller ressurser. Ved sjeldne funn kan den vente på deg.

### Strøm og fremdrift

Utvendige solcellepaneler gir alltid litt strøm og mer nær stjerner. Batterier lagrer overskuddet. Hver maskin har eget forbruk. Strømnettet fordeler kraften automatisk etter prioritet ved underskudd. Du ser produksjon, forbruk og gjenværende batteritid. Kjernekraft, fusjon og eksotisk teknologi kommer senere.

Motorreaktoren lades fra strømnettet og bruker lagret energi under akselerasjon. Utvunnet drivstoff gir mye høyere fart. Tyngre skip akselererer saktere. Flere motorer øker akselerasjonen, mens bedre motorer øker toppfarten. Flammer og partikler viser belastning. Senere kan du reise lange avstander med warp.

### Arbeidsfordeling

Astronauten følger en justerbar oppgavekø og prioriterer kritiske feil. I ledige stunder undersøker han maskiner eller går til kjøkkenet og henter en kopp kaffe. Ellie kan invitere ham til å se på TV, høste den første tomaten eller finne en stjerne. Når han er opptatt, finner hun selv noe annet å gjøre. Du trenger aldri å passe på mat, søvn eller andre biologiske behov.

Roboter frakter last, bygger, forsker, reparerer skipet og vedlikeholder hverandre. Droner henter råstoff og demonterer vrak. Universalroboter kan bytte verktøy. Hver robot velger ledig arbeid etter egne prioriteringer og lader batteriet automatisk.

Prosessorkapasiteten begrenser hvor mange roboter som er aktive. De har navn, serienumre og små personlighetstrekk. Form og størrelse varierer med jobben. Gamle sivilisasjoner kan ha etterlatt sjeldne modeller. Selv med full automatisering beholder astronauten en rolle.

## Progresjon uten omstart

Du beholder ett skip gjennom hele reisen. Arbeid, forskning og utforskning fortsetter så lenge spillet er åpent i nettleseren. Fremdriften stopper når du lukker spillet.

### Astronauten

Bruk gir erfaring i bygging, flyging, reparasjon, utvinning, forskning, produksjon, robotikk, logistikk og utforskning. Astronauten har et samlet nivå, egne ferdighetstrær og spesialiseringer. Nivåene har ingen øvre grense, men hver økning gir gradvis mindre effekt. Du kan oppgradere drakt og verktøy.

### Materialer og forskning

Materialene er delt inn i tydelige trinn. Sjeldne funn er mulige fra start og vanligere lenger ute. Avansert skanning avslører skjulte forekomster. Noen stoffer finnes bare i bestemte ruiner eller ved kosmiske fenomener. Andre må du fremstille. Forskning identifiserer ukjente stoffer. Oppdagelsesboken viser hva du har funnet og hva som gjenstår.

Astronauten eller forskningsroboter arbeider i laboratoriet. Skanning, gamle databaser, loggbøker, tegninger og analyse av fremmed teknologi åpner skjulte grener. Tilfeldige gjennombrudd kan forekomme.

Hvert fag har sitt eget forskningstre. Velg et mål, så fylles køen automatisk med forutsetningene. Enkelte teknologier krever spesifikke materialer eller funn. Flere laboratorier kan arbeide parallelt. Spesialisering gir økt effektivitet. Alt kan låses opp i samme spill. Store funn åpner nye fagfelt. Ukjente sivilisasjoner får prosedyregenerert teknologi. Oppgraderinger har ingen nivågrense, men gevinsten avtar.

### Sjeldne funn

Roboter, droner, drakter, verktøy, prosessorer, datamaskiner, artefakter og relikvier kan få tilfeldige egenskaper. Sjeldenhetsgraden går fra Common til Cosmic. Noen egenskaper gir både fordeler og ulemper. Perfekte verdier og helt egne pikselfigurer er svært sjeldne. Funn kan vise alder og opphav og stilles ut i museet. Sent i spillet kan du utvinne krefter fra enkelte Legendary-funn.

### Fortsatt åpent

Antall materialtrinn, konkrete bonuser og hastigheter, håndtering av manglende mellomprodukter og hva som skjer med et funn etter kraftutvinning.


## Steg 10b · Sammenhengende skrog og midlertidige figurer

Grafikkoppdatering før steg 11. Bruk v2.0-designguiden side 4 og 19 og faktiske v2.1-elementer. Retningsbestemte lange veggfelt, skjøter, hjørner og felles plater. Behold kollisjonskart og dører. Cockpit vender øst, motsatt eksosen. Nyeste innsendte figurark: 48 posisjoner, fire retninger, felles fotanker. PC skifter bilde og lyslag ved oppgradering. Første kjøkkenhage bruker ny grafikk. Kjerne- og HTML-verifisering rapporteres separat fra full Vue/Vite-verifisering. Produksjonsøkonomi og full aktivitetsgrafikk kommer senere.

## Steg 10c · Technical Cleanup – før steg 11

**Status:** Kjerneimplementering og separat HTML-regresjon bestått. Full prosjektverifikasjon er blokkert og må gjennomføres før endelig godkjenning av 10c.

- Høy: Felles Actor/Journey-system, dør- og gulvreservasjoner, ordreprioritet, venting ved blokkerte ruter, bevart ordrefremdrift, simulasjonsklokke uavhengig av rendering.
- Middels: PC maks nivå 5 (11 køplasser), Ellie som egen entitet, synkroniserte familiehendelser, individuell dybdesortering, separat døgnklokke og monoton veksttid.
- Struktur: Rommaler med lokale koordinater, jobb- og PC-definisjoner, felles CrewSession, mindre Vue-visning med composable og køkomponent. Offline- og Vue-presentasjonene er fremdeles separate adaptere.
- Ytelse: Gulv- og kollisjonsindeks, A* med begrenset rutecache, synlig bildeområde for rendering og lys. Full storskalaprofilering, rombygging og robotflåter gjenstår.

**Tester:** `smoke:09b`, `smoke:10`, `smoke:10b`, `smoke:10c`, `tsc -p tsconfig.corecheck.json` og offline Chromium bestått. 12 544 rutepar mot BFS (64 dørkombinasjoner) og 43 200 steg gjennom ett døgn uten kolliderende aktørreservasjoner. Se `docs/AUDIT-10C.md`.

**Utestående godkjenning:** Installer låste npm-avhengigheter med Node.js 24. Kjør `npm run format`, deretter `npm run verify` og `npm run smoke:10c`. Kontroller Vue-versjonen i nettleseren. Originale navngitte prosjektregler må tilføres før samsvar kan bekreftes. Spilleren bestilte deretter steg 11–13. Kjernemodellen og separat HTML er verifisert; den fulle godkjenningsporten er fortsatt åpen. Ikke merk M2 eller full prosjektkontroll som godkjent før kontrollen er gjennomført.


## Steg 11–13 · Første materialreservasjon (historisk status før steg 14)

**Status:** Steg 11 og 13 har bestått isolerte kjernetester. Steg 12 er verifisert i den selvstendige HTML-visningen, men står som delvis godkjent fordi Vue/Vite-verifikasjonen ikke kan kjøres her. 10c-godkjenningsporten er fortsatt åpen.

- `Inventory` i `src/sim/inventory.ts` eier lagerbeholdning og reservasjoner. Starttesten har én `ironOre` og null `ironBar`. Tilgjengelig mengde er total minus reservert.
- `ProductionOrders` i `src/sim/production.ts` holder ordre-ID, oppskrift, stasjon og status. Gjentatt ID gir ikke en ekstra ordre. Første tilgjengelige ordre reserverer malmen; senere ordre venter. Avbestilling er idempotent og flytter reservasjonen til første ventende ordre. Avbestilte ID-er beholdes i øktens historikk.
- `src/content/recipes.ts` beskriver `smeltIron`: 1 Iron ore → 1 Iron bar. Ingen faktisk omdanning er implementert.
- `CrewSession` deler produksjonsdata mellom Vue og den separate HTML-visningen. PC-ens køkapasitet deles av manuelle arbeidsordrer og produksjonsordrer. Produksjon er foreløpig en egen del av køen, ikke en aktiv hentejobb.
- Klikk på ovnen for `Smelt iron`. Lagerkisten viser Total, Reserved og Available. PC-en viser produksjonsordrene og kan avbestille dem. Den gamle `Queue Check furnace` er en separat inspeksjonsordre.
- 9 kjernetestgrupper, inkludert 500 submit/cancel-sykluser, `tsc -p tsconfig.corecheck.json`, tidligere smoke-tester og offline Chromium-regresjon har bestått. Nye Vitest-tester er skrevet, men Vitest og full prosjektverifikasjon er utestående.
- Ingen materialer fjernes fra lageret ved reservasjon. Ingen ferdige barrer opprettes. Ingen produksjonsordre sender Callum til lageret ennå. Lagring ved omlasting kommer i steg 20.

**Opprinnelig neste oppgave etter steg 13:** 14 – Gå til kisten. Bare en ordre med reservasjon skal kunne starte en hentejobb. Før den fullstendige godkjenningen må Node.js 24, `npm ci`, `npm run format`, `npm run verify` og `npm run smoke:13` kjøres på en maskin med de låste avhengighetene.


## Steg 14–19 · Komplett jernproduksjon

**Status:** Kjerne og selvstendig HTML bestått. Steg 14–19 er markert ◐ frem til full prosjektverifikasjon. Neste nummererte oppgave er 20.

- Produksjonsordren reserverer én jernmalm. En henteoppgave kan bare starte når lager og ovn kan nås.
- Ved ankomst til lagerets brukspunkt fjernes reservasjonen og malmen fra beholdningen; ordren har én enhet i Callums last.
- Ved ankomst til ovnen leveres lasten én gang. Ovnen smelter i 12 simulerte sekunder med teststrøm. Maskinen kan arbeide mens Callum utfører andre oppgaver, leker med Ellie eller sover.
- Når barren er ferdig, opprettes en henteoppgave. Lageret krediteres først når Callum leverer barren fysisk tilbake. Gjentatte ankomster og ordre-ID-er dupliserer ikke materialer.
- Stengt dør, endret rute og familiepauser bevarer lasten og oppgavens tilstand. Avbestilling er mulig frem til malmen er hentet; etter henting er den deaktivert til en egen returmekanisme finnes.
- En enkelt ovn og en enkelt transportlast serialiserer produksjonen i denne testen. Startlageret inneholder én malm og null barrer. Mer malm kan ikke utvinnes før senere steg.
- Lasten har et midlertidig pikseloverlegg; figurark og skrog er ellers uendret. Ovnens glødelag følger aktiv smelting. Lyskretser er visuelle; strømregnskap kommer i steg 27.

**Verifisering:** 9 nye kjernetestgrupper, 9 eksisterende produksjonstestgrupper og smoke:09b/10/10b/10c bestått. TypeScript strict for kjernen bestått. Offline Chromium bestått for reservasjon, avbestilling, PC-kapasitet, mobilvisning og hele jernkjeden. Det er testet at to bestillinger på én malm gir nøyaktig én ferdig barre, mens den andre bestillingen venter. Se `docs/STEPS-14-19.md`.

**Gjenstår:** Full Node.js 24/npm/Vue/Vite/ESLint/Vitest-verifikasjon. Steg 20 skal lagre og gjenoppta tilstanden, inkludert reservasjon, transport, ovn og ferdig resultat. Ikke bygg videre på antakelse om at lagring allerede fungerer.


## Steg 20–23 og 23b · Manuelle lagringspunkter, byggeordre og Pip

- **20:** Versjonert kontrollpunkt (schema 1 / home-v1). Lager, reserverte og påbegynte produksjonsordrer, kø, arbeidstid, døgnklokke, familiehendelser, dører, robotansvar, aktørenes posisjon og delvis tilbakelagt kant lagres. Rutene beregnes på nytt fra lagret tilstand; midlertidige vikemål bygges opp på nytt. Ingen fremgang mellom øktene. Kontrollpunktet kan gjenopprettes via IndexedDB når nettleseren tillater det, eller via JSON-lagringsfil. Lagring er foreløpig manuell; full import/eksport, flersikring, automatisk lagring, synkronisering og lagring av visningsinnstillinger gjenstår.
- **21–23:** Build PC viser testordre for Workshop module og Storage module. De teller mot samme PC-kapasitet som produksjon og arbeid. Hver krever én jernbarre. Bytte av rekkefølge frigir og omfordeler reservasjoner til første ordre. Avbestilling frigir reservasjonen. Ingen materialer forbrukes før faktisk bygging er innført. Materialkostnaden er foreløpig en testverdi.
- **23b:** Pip DK-01, transportroboten fra robotkatalogens prototypepakke, er satt om bord. Starter i standby. Spilleren kan tildele hele den eksisterende jerntransporten til Pip fra eget panel. Callum fortsetter vanlige arbeidsoppgaver og familieaktiviteter. Ingen overføring av transportansvar mens last bæres. Pip bruker samme Journey og ActorGroup. Batteri, ladestasjon, full robotprioritering, robotproduksjon og større flåter følger fortsatt steg 50–55.
- TypeScript strict for kjernen, tidligere tester, seks nye testgrupper og nettleserprøve av faktisk drag-and-drop og JSON-lagring midt i Pip-transporten er bestått. IndexedDB er implementert, men den virkelige persistensen kan ikke verifiseres på den opake testoriginen. Full Vue/Vite/ESLint/Vitest-godkjenning gjenstår.

**Neste ordinære steg: 24 – plassering av blueprint.** M3 er funksjonelt demonstrert i HTML, men formell fullprosjektgodkjenning gjenstår.

### Utvidet zoom · Steg 23

- Seks oversiktsnivåer under Fit: 75 %, 50 %, 25 %, 12,5 %, 6,25 % og 3,125 %. På en 1920 × 1080-skjerm målte skipets synlige grafikk 58 piksler i bredden på minste nivå.
- Musehjul og minusknapp zoomer ut; Fit eller 0 gjenoppretter oversikten. Maksimal detaljzoom er fortsatt 8×. Ved endring av vindusstørrelse beholdes relativt oversiktsnivå.
- Kjernetest på tre vindusstørrelser og Chromium-test med musehjul, alle seks nivåer, mobilstørrelse og klikk på ovnen etter Fit er bestått. Universet rundt skipet er fremdeles en dekorativ bakgrunn; faktiske navigerbare sektorer kommer senere.
- Se `docs/STEPS-20-23.md` for full testrapport.


## Steg 23c · Pip, lyd og første pass på skipsdesign

- Korrigert DK-01-grafikk fra robotens nyere prototype v2. 24 × 24 animasjonsceller, synlig kropp ca. 12 × 14 piksler. Fire retninger, ni tilstander, fire bilder per tilstand og retning; separate emisjonsbilder. Ingen endring i gulvmodell.
- Pip beveger seg mellom tilgjengelige interessepunkter, inspiserer og stopper i tomgang. Transport prioriteres; bærende robot går ikke over i tomgang. Ingen batteri-/ladelogikk ennå.
- 20 jernmalm ved ny oppstart i begge grensesnitt; gamle lagringer får ikke ekstra ressurser. Reservasjoner, arbeid og familieavbrudd beholdes. Byggeordrer er fortsatt materialreservasjoner uten fysisk byggeplass.
- Integrert v0.2-lyd for dagens systemer med eksplisitt aktivering, avstandsdemping, dempet romlyd, maskin, dører, fottrinn og robot. Ingen kontinuerlig musikk, stillhet ved oversiktszoom og skjult fane. Fremtidige lydfiler beholdes som ressurser, men utløses ikke ennå.
- Første pass fra ny skipsbrief: større front- og sidevinduer, individuelle lysvariasjoner og bryter for disse. Brief med fem referanser er bevart i `docs/ship-design/`.
- Utestående designarbeid: utvidet familielugar og bysse med nye møbler og gangpunkter; tilpasning av lagringer; kjøleskap, kultivert mat, spiselige avlinger og automatiske måltider med midlertidige bonuser; nye rom, minner og historiehendelser. Rommål og bonusverdier må behandles som forslag.
- Verifikasjon: `docs/STEPS-23C.md`. Ingen nummererte steg utover 23 implementert. Full npm/Vue/Vite/ESLint/Vitest-verifikasjon og IndexedDB-testing gjenstår.

## Steg 23d · Lagergrid, robotoppdrag og utvidet familielugar

- **Lagergrid:** 6 × 4 plasser per side med materialikoner, stabelmaksimum 99, reservert/ledig mengde og ubegrenset paginering. Samme eksisterende lagerregnskap. Ingen manuell drag-and-drop av varer ennå.
- **Transportoppdrag:** Auto som standard i nye spill, eksplisitt Pip/Callum/Auto/Default per produksjonsordre fra ovn, PC eller Pip-panelet. Auto foretrekker Pip, men kan velge Callum ved utilgjengelig rute. Behold last hos bæreren; vis faktisk ventestatus. Fysisk last og aktivt transportarbeid har prioritet fremfor tomgang ved trafikkonflikter.
- **Skipsdesign:** Lugar 8 × 7 og bysse 7 × 6. Behold de seks dørene, tidligere gulvkoordinater, etablerte figurer og arbeidssystemer. Ni nye brukspunkter for TV, lenestol, bokhylle, stereo, kjøleskap, matkultivator, bord og to sitteplasser. TV-skjerm og fritidsbesøk implementert; nye matmaskiner er foreløpig kun møbler og inspeksjonspunkter. Nye posisjoner og midlertidige møbeltegninger er en tilpasning til dagens layout, ikke endelig kunstgodkjenning.
- **Lagring:** home-v2 leser home-v1. Faktisk 23c-lagring midt i Pip-transport er testet. Tildeling og fritidsrotasjon lagres.
- **Verifisering:** 33 produksjons-, lagrings- og AI-testgrupper, øvrige smoke-tester, 33 856 rutepar, 450 kamerakontroller, TypeScript strict for kjernen og ny offline Chromium-test bestått. Se `docs/STEPS-23D.md`. Full npm/Vue/Vite/ESLint/Vitest og IndexedDB-testing gjenstår.

**Neste del:** Integrer matlager i kjøleskapet, kultivert mat, automatisk valg og levering av måltider, eksisterende familierutine og avlingshøsting uten ressursduplisering. Sitte- og måltidsanimasjoner og midlertidige matbonuser følger når relevante modeller finnes. Steg 24 (blueprint), 25 (transport til byggeplass) og 26 (fysisk bygging) er fortsatt neste nummererte steg etter boligoppdateringen.

## Steg 23e · Korrigert romjustering

- Hovedrekken har felles y=6 og høyde 5. Verkstedet er utvidet fra 6 × 4 til 6 × 5, uten å flytte eksisterende arbeidsutstyr eller brukspunkter.
- Lager, lugar og bysse flukter på x=12–18. Lugar 7 × 7 (tidligere 8 × 7), bysse 7 × 6. Boligdørene står på x=15; alle fire dører langs hovedrekken står på y=8. Samme seks dør-ID-er.
- Lenestol, kjøleskap, matkultivator og barnestol har nye plasseringer og brukspunkter. Øvrige møbler og stasjoner beholder verdenskoordinatene. Kobbervegger, eksisterende grafikk, inventory, produksjon og bot-tildeling er beholdt.
- Lagringslayout home-v3 migrerer home-v1 og home-v2. Bare berørte aktørposisjoner og bevegelseskanter justeres. Nye posisjoner må være gangbare og ledige; lager, last, ordrer og dørstatus beholdes.
- 6 nye smoke-testgrupper, alle 14 fjernede walkable celler, 529 stasjonsrutepar, 33 856 A*/BFS-kontroller, 43 200 simulasjonssteg og 140 unike veggceller verifisert. Offline Chromium-regresjon bestått. Se `docs/STEPS-23E.md`.
- Full Node 24/Vue/Vite/ESLint/Vitest-verifikasjon og IndexedDB-testing gjenstår. Maten er fortsatt planlagt; ingen nye nummererte steg utover 23.


## Steg 24–28 · Rombygging, solenergi og manuell flyging

- **24:** Plasser romomriss på rutenettet fra PC-ens byggekø. Roter 90 grader, velg speilvendt dørpreferanse og bekreft gyldig plassering. Kontroller overlapp, tilgang, delt dør og solpanelenes plass.
- **25:** Callum henter reservert jernbarre fra lageret, bærer den til byggeplassen og leverer fysisk. Pip kan fortsatt transportere produksjonsmaterialer.
- **26:** Byggetiden teller kun ved arbeid. Familiepauser og lagring bevarer fremdriften. Fullført modul får gulv, vegger, dør og belysning, og rutefinningen oppdateres. Callum inspiserer rommet.
- **27:** Solpaneler gir teststrøm til smelteovnen. Ved strømbrudd stopper smeltingen og fortsetter fra samme fremdrift når strømmen kommer tilbake.
- **28:** Callum går til pilotsetet før WASD styrer skipets posisjon. Posisjonen lagres. Escape stopper manuell styring.

**Prototypevalg:** Verksted 4 × 3 og lager 5 × 3 (tomme moduler), én jernbarre, ti sekunder aktivt arbeid, én plassert byggeplass om gangen. Plasseringsområde er midlertidig avgrenset. Solcelleeffekt 100 W, ovn 60 W. Flyhastighet 48 simulasjonsenheter per sekund; ingen autopilot, treghet, kollisjoner eller prosedyregenerert verden ennå. Sitteposen er foreløpig.

**Status:** Sju nye smoke-tester og alle tidligere smoke-tester bestått. TypeScript-kjernen og den selvstendige HTML-versjonen i Chromium bestått. Full Vue/Vite/ESLint/Vitest gjenstår på Node 24. M4 er ikke komplett. Neste: 29 autopilot, 30 kisten i vrak, 31 asteroidemalm. Se `docs/STEPS-24-28.md`.


### Steg 28b–32 · Automatisering og første ekspedisjon

- Sitteanker og foregrunn på pilotsetet, myk kollisjon mellom mennesker og roboter, og prioritert viking ved menneske–menneske-trafikk. Se `docs/SPEC-28B.md`.
- Smelteovn med Off/Low/Normal/High og én intern automatisk ordre om gangen. Ingen ekstra PC-køplass kreves. Materialreservasjoner og eksisterende last beholdes.
- Navigation → New expedition (reset) starter en egen testreise uten kiste eller malm. Standard oppstart beholder 20 testmalm. Autopilot til Svale-vraket, Recover Storage Coffin, deretter autopilot til asteroiden, Mine iron ore. Aktiver ovnens maskinprioritet og plasser en byggeordre fra PC.
- Endelige spriter, gruveutstyr, EVA, faktisk vrakutforskning og prosedyregenererte sektorer kommer senere. Asteroiden har åtte testmalm og åtte sekunders utvinning per enhet.
- 54 000 steg i hver av to kjøringer (30 minutter) med identiske lagrede tilstander; Chromium med akselerert klokke og RAF avslått. Reell skjult/frosset fane på alle målplattformer er ikke langtidsverifisert.

**Status:** Åtte nye smoke-testgrupper bestått; tidligere smoke-suiter bestått. Hele ekspedisjonen fra kiste til bygget rom er testet i Chromium. Full prosjektgodkjenning (Node 24, Vue/Vite/ESLint/Vitest og IndexedDB) gjenstår. Neste steg 33. Se `docs/STEPS-29-32.md`.


### Steg 32a · Salvage og geometribasert flykollisjon

- Rett feilrapport: standardoppstart hadde allerede kisten og dermed ingen tilgjengelig salvage-handling. Salvage wreck er nå tilgjengelig når et ubrukt vrak er innen rekkevidde, uansett oppstart. Gjenfinn kisten i ekspedisjonen; standardspillet får én testmalm. Vedvarende funnstatus hindrer duplisering ved ny ankomst eller innlasting.
- Erstatt den gamle radiusen 340 med unionen av skipets faktiske rom, vegger, avfasede hjørner, cockpitglass, motorhus og solpaneler. Samme kildepiksler og fast anker for navigasjonsobjekter og rendering. Ingen kollisjon på eksos eller tomrom mellom moduler. Oppdater kollisjon ved rombygging og omberegn aktiv kurs. Avvis utvidelser som kolliderer med objekter i rommet.
- Bruk swept collision ved flyging og kant-til-kant-avstand ved docking, salvage og mining. Klikk på navigasjonsobjekt ved oversiktszoom; G viser kollisjonsområder. Vrak og asteroider har fremdeles sirkulær prototypekollisjon og fast plassering.
- Syv nye smoke-tester, de tidligere smoke-testene, TypeScript-kjerne og to Chromium-prøver bestått. Full Vue/Vite/ESLint/Vitest/IndexedDB-verifikasjon er fremdeles utestående. Se `docs/STEPS-32A.md`.

**Historisk status ved 32a: neste nummererte steg var 33.**


## Steg 33–42 · Vedvarende univers og flyfysikk

- **33–35:** Automatisk checkpoint hvert femte sekund, avslutningsjournal i localStorage og atomisk IndexedDB-kopi med forrige gyldige checkpoint. Én fane kan skrive når Web Locks er tilgjengelig; andre faner kan spille separat i minnet og eksportere. Ingen veggklokketid legges til ved gjenåpning. Faktisk nettleserpersistens og tofanelås må verifiseres på en normal HTTP/HTTPS-opprinnelse. Ved blokkert lagring brukes Save file / Load file.
- **36:** Validerte, versjonerte JSON-lagringsfiler. Ugyldig fil skal ikke endre aktivt spill eller overskrive gyldig checkpoint.
- **37–38:** Deterministiske sektorer på 4096 × 4096, cache for sektorer, stabile ID-er og separat vedvarende uttømming. Tomme asteroider fjernes fra tegning og kollisjon. Ingen skjermavhengig planet eller repetert bakgrunn.
- **39:** Radar L1–L3, testoppgraderinger og lagrede funn. Fysiske, uoppdagede objekter er synlige uten radar-navn, men kan ikke velges som mål før oppdagelse. Navigasjon viser nærmeste oppdagede objekter.
- **40:** Bevegelige planeter og prototypeutvinning fra bane. Collector L2 gir tilgang til dypere ressurslag. Ingen landing på planeter. Overføring til kisten er foreløpig abstrahert; fysisk EVA er planlagt separat nedenfor.
- **41–42:** Kollisjon stopper skipet og skader ovnen; automatisk reparasjon ved ovnen, også uten byggematerialer. Skade, fremdrift og antall kollisjoner lagres. Samme faste tidssteg ved innhenting av tid gir samme kollisjon og tilstand.
- **Flyging:** WASD akselererer, slipp tastene for friksjonsfri drift, Space bremser. Autopilot følger sikre delmål og bremser ved ankomst. Motor- og manøvreringseksos tegnes bare når skyvekraft er aktiv. Skipets retning i verden er fortsatt fast østvendt; masseavhengig fremdrift og full rotasjon gjenstår. Testverdier: 32 px/s² akselerasjon, 48 px/s² bremsing og 96 px/s maksfart.
- **Godkjenning:** 76 Node smoke-tester og TypeScript-kjerne bestått. Offline Chromium-test av fart, drift, bremsing, salvage, radar og planetutvinning bestått. Simulert tofane-/journaltest bestått. Faktisk HTTP/IndexedDB/Web Locks-test blokkert av nettleserpolicy; full Vue/Vite/ESLint/Vitest gjenstår. Se `docs/STEPS-33-42.md`.

### Planlagt EVA · fysisk salvage, mining og utvendige reparasjoner

Dette er en fremtidig integrasjonsspesifikasjon, ikke implementert i steg 42. Erstatt prototypeoverføring fra verdensrommet når luftsluse og EVA er klare. Prioriter dette før endelig ressursøkonomi og robotutvinning; behold eksisterende stegnummerering.

- Legg inn luftsluse som fast rom med indre/ytre luke, drakt, hjelm og ryggpakke, trykksekvens, eget tether-feste og sikker retur. Ellie går aldri på EVA.
- Skipet må stanse relativt til arbeidsmålet før Callum går ut. Hovedmotorer skal være av mens EVA pågår. Avgang og autopilot blokkeres mens en person er ute; hold kontrollert sikker avstand til bevegelige objekter.
- Berging: klikk vrak, reserver konkret funn eller last, gå til slusen, kle på drakt, forlat skipet, fest kabel, nå fysisk brukspunkt, utfør salvage-animasjon, ta med last og returner gjennom slusen. Registrer varen i kisten først ved fysisk levering. Unike kistefunn og artefakter kan kun hentes én gang.
- Asteroideutvinning: velg synlig forekomst og verktøy, reserve mineraler, gå ut, fest eller land på asteroiden, utfør faktisk bore-/mine-animasjon. Returner med synlig last før beholdningen øker. Ikke la en menyknapp teleportere malm.
- Utvendig reparasjon: arbeid på skrogets faktiske skadepunkt, med verktøy, animasjon og kabel. Innvendige maskinfeil kan fortsatt repareres innenbords.
- Fremtidige mining-/salvage-droner bruker samme reservasjons- og leveringsmodell, fysisk flyging og lading. En drone kan lande på asteroiden; Ellie får aldri industrielle oppdrag.
- Lagring må bevare EVA-fase, personens posisjon, kabel, mål, last, reservering og fremdrift. Test avbrudd, gjenopptakelse, lukking av luker, dobbel bestilling, strømbrudd, bevegelig mål og retur. Ingen materialtap, duplisering eller permanent skade/død. Aktiv EVA må ikke kreve kontinuerlig spillerinput.

**Neste nummererte steg: 43 – gi et vrak en historie.** Før milepælen godkjennes endelig, utfør den utestående lagrings- og prosjektverifikasjonen. Matlager, faktiske måltider og full aktivitetsgrafikk er fortsatt planlagt fra boligspesifikasjonen.
