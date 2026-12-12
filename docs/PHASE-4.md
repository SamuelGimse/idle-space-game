# Fase 4 — skiparkitektur, restaurering og operasjonsgrensesnitt

Beslutninger fra den reviderte arbeidslisten. Denne spesifikasjonen erstatter motstridende layout- og startregler i eldre dokumentasjon. Eksisterende rom, mekanikker, saves og grafikk skal migreres, ikke forkastes.

Status: Kildekoden på main er 42c. Publisert 42d HTML har alle ni restaureringsoppskrifter og første matproduksjon ifølge `STEPS-42D.md`; separat publisert 42e HTML er eksperimentell og mangler nettlesergodkjenning. De kjørbare 42d/42e-modulene er [sikret på GitHub](https://github.com/SamuelGimse/idle-space-game/tree/b4b6d39b8fcf6405b69130b47c94646b3599dcac/recovery); portering til TypeScript/Vue, full skrogkunst, layoutmigrering og fase 4-akseptanse gjenstår. Se `../Arbeidsplan.md` for gjeldende arbeidsstatus og `RELEASES.md` for bygg. Originale 01–66 beholdes. Full prosjektgodkjenning er fortsatt åpen.

## 42b — Operasjonsgrensesnitt

| Status | Oppgave |
| --- | --- |
| HTML + kjerne verifisert | Avgrenset køhøyde, scrolling, kompakte køelementer og faktisk arbeidsfremdrift. |
| HTML + kjerne verifisert | Work PC med Work, Production, Construction og Upgrade-faner. |
| HTML + kjerne verifisert | Separat Construction PC, eget klikkfelt og byggeordreopprettelse. |
| HTML + kjerne verifisert | Objektmenyer for smelteovn, lager, møbler, cockpit, radar, Pip og verdensobjekter. |
| HTML + kjerne verifisert | Målere for reell prosessfremdrift, inn-/utlager, strøm, reparasjon og flytelemetri. |
| HTML + kjerne verifisert | Automatiske produksjonsprioriteter, reservasjoner og transporttildeling. |
| HTML + kjerne verifisert | Grid-inventory, reservasjoner og status. |
| HTML + kjerne verifisert | Settings: lagring, visning, lyd og adskilte testkontroller. |
| HTML + kjerne verifisert | Fly-HUD: fart, bevegelsesretning, akselerasjon, mål, avstand og motorstatus. |
| Utestående | Full Vue-, Vite-, ESLint- og Vitest-verifikasjon, og tilsvarende nettlesertester av Vue. |
| Utestående | Pause og fri tildeling av samtlige arbeidstyper; eksisterende rolletildeling gjelder kun støttede oppgaver. |
| Utestående | Temperatur, batteri, utstyrskostnader, radar-/navigasjonskart og komplette oppgraderingsmenyer når de tilhørende systemene finnes. |

**Ansvar:** Et objekt oppretter egne oppgaver; Work PC administrerer, prioriterer og viser dem. Construction PC oppretter nye utbygginger og installasjoner, ikke restaurering av eksisterende rom. **Beslutning 12. desember 2026:** Work PC og Construction PC (Build PC) flyttes til motsatte sider av Explorer Bridge. Begge er fysisk installert, men låst og ute av drift ved ny spillstart. Ingen fungerende PC kreves for å bestille eller gjennomføre tidlig restaurering. Work PC aktiveres foreløpig ved ferdig restaurering av Cargo Hold, uten nye materialkrav eller sirkulære avhengigheter. Construction PC beholder eksisterende Workshop-avhengighet inntil annet er bestemt. HUD, snarveier, direkte kommandoer og automatisk bruk må respektere låsene. Workshop er et fysisk crafting-rom for komponenter og utstyr. Fjern dupliserte PC-er fra tidligere plassering, men behold de tolv romplassene; Workstation (`workshop`) og Workshop (`makerLab`) er separate eksisterende ID-er, og eventuell videre omdisponering av Workstation krever avklaring. Legacy-layout er uendret.

Asteroide, vrak og planet viser bare egne data, kurs og relevant utvinning. Klikk på skap eller kiste i cockpit må ikke åpne pilotmenyen. Ordinære innstillinger flyttes til Settings. Måleverdier skal være sanne modellverdier, aldri simulerte temperatur-/batteritall kun for pynt. Prototype-oppgraderinger uten kostnad merkes.

## 42c — Ny modulær skiparkitektur

- Erstatt korsformen med et sammenhengende, modulært skrog. Bruk godkjent pikselgrafikk og original stil, ikke det forkastede romsettet v4.
- 12 ordinære romplasser, seks på hver side. Kontinuerlig hovedgang på to gulvruter i bredden. Én inngang til hvert vanlig rom, direkte fra gangen. Ingen obligatoriske passasjer gjennom naborom.
- Tre tverrganger per langside, ved romparene, til sammen seks forseglede utbyggingshatcher. Ingen av disse er en EVA-luftsluse. Hatcher skal kunne få påmontert korridorer, hjørner, T-kryss, fireveiskryss og nye moduler. Endelig plassering og mål bestemmes fra brukspunkter og kollisjonsgeometri.
- Integrert permanent Engine Bay bakerst, med synlig Drive Reactor, vedlikeholdsadkomst, rør og kjølesystem. Permanent Explorer Bridge foran over hele hovedskrogets bredde, med avrundede baugkanter, sammenhengende panoramaglass og separate seter for Callum og Ellie, begge orientert mot baugen. Work PC og Build PC står på hver sin side, med fri adkomst fra den to ruter brede hovedgangen. Godkjent plassering gjennom #85: Work PC øverst, Build PC nederst, begge med fri adkomst. Implementert mål 7 × 18 ytre gulvruter med avrundet baugmaske. Engine Bay og Explorer Bridge teller ikke blant de tolv romplassene.
- Start med ett originalt solcellepanel på nivå 1, med festebraketter. Elektrisk energi, batterilagring og fremdrift må være separate modeller.
- Sammenhengende skrog og riktig perspektiv. 16 px grunnrute, gjenbruk av originalt skrog-/rørmateriale, individuell romstil, riktig skygge, kollisjon og spritesortering.
- Utviklingsunntak for #85: eier tillater å starte modulær progresjon på nytt. Bridge v2 får separat slot/journal/lås; tidligere saves beholdes, men trenger ikke migreres nå. For senere stabil utgivelse: migrer eldre lagringer uten å slette maskin-ID-er, lager, ressurser, transport, oppdrag, bygg eller funn. Valider før importen tas i bruk. En utdatert blueprint må ikke bygge på en opptatt rute.

### Akseptanse 42c

Alle aktive rom nås fra hovedgangen; alle seks utbyggingshatcher nås uten å krysse andre rom. Hver inngang, arbeidspunkt, seteposisjon og transportvei testes. Mennesker blokkeres ikke av roboter; harde vegger og lukkede luker blokkerer alle. Ingen dobbel vegg, sprekker eller overlapp i skroget. Full oversiktszoom og hitbox følger ny geometri, også etter utbygging. Lagring før og etter geometriendringen sammenlignes.

## 42d — Restaurering og startprogresjon

| Rom | Tilstand ved ny start | Krav |
| --- | --- | --- |
| Cabin | Operativt | Ingen |
| Galley | Operativt | Ingen |
| Workstation | Operativt | PC-ene flyttes til cockpit; videre funksjon av denne separate romplassen avklares |
| Cargo Hold | Låst | Kun fysisk arbeidstid, ingen materialer |
| Smelter | Låst | Scrap og arbeid |
| Collection Room | Låst | Materialer og arbeid, balanse gjenstår |
| Workshop | Låst | Materialer og arbeid; fysisk crafting-rom, oppskrifter og foreløpig balanse |
| Airlock | Låst | Materialer og arbeid, balanse gjenstår |
| Robot Bay | Låst | Materialer og arbeid, balanse gjenstår |
| Greenhouse | Låst | Materialer og arbeid, balanse gjenstår |
| Research Lab | Låst | Materialer og arbeid, balanse gjenstår |
| Mining Probe Bay | Låst | Materialer, arbeid og relevant teknologi |

Cockpitens pilotkontroller, Engine Bay, hovedgangen og ett solcellepanel er operative. Work PC og Build PC er separat låst og har mørke skjermer ved ny start. Ingen aktive produksjonsroboter ved ny spillstart. Gamle saves skal ikke miste allerede låste opp maskiner, terminaler og roboter.

Låste rom er fysisk til stede, mørke og nedbrutte. Klikk åpner rommets egen restaureringsmeny med tilstand, krav, prioritet og fremdrift. Reservasjon, fysisk henting, arbeid og ferdigstillelse skal være del av eksisterende ordremodell. Oppdrag opprettes og gjennomføres også mens Work PC er låst; når den er opplåst, viser den eksisterende oppdrag uten at spilleren må besøke PC for å bestille dem. Låste maskiner er ute av drift, og vanlig fritids-AI velger ikke låste rom. Arbeidsfremdrift overlever pause, søvn og lagring. Rommet får lys og funksjoner først når restaureringen tillater det.

**Første progresjon:** Cargo Hold kan restaureres uten materialer. Scrap må være tilgjengelig gjennom en tidlig gjenvinningshandling uten at Smelter, Collection Room, Airlock eller Construction PC må fungere først. Eksakte mengder, krav til øvrige rom, rekkefølge og arbeidstider er åpne balanseringsvalg. Ikke oppfinn en sirkulær opplåsingskjede. Cargo Hold og Storage Coffin er ikke samme ting: det historiebaserte kistefunnet beholdes, og en tidlig begrenset lagerløsning må kunne fungere før kisten er funnet.

### Akseptanse 42d

Ny start har akkurat tre aktive ordinære romplasser. Cargo Hold kan restaureres med tomt inventory. Smelter kan ikke restaureres uten scrap, og reservasjon hindrer dobbeltforbruk. Spilleren får tilgang til scrap uten hjelp fra låste rom. Ingen robot starter aktiv før opplåsing. Restaurering bestilles direkte fra rommet, også med begge PC-er låst. Work PC viser faktisk oppdrag etter opplåsing; Construction PC brukes ikke til restaurering. Første opplåsing må være mulig uten PC eller ressurser fra et sirkulært låst system. En save/load midt i restaurering gir samme ressurser og fremdrift. Visuelt skifte fra mørkt til operativt skal følge faktisk tilstand.

## 42e — Familieliv og interiør

- Behold døgnrytme, Callum/Ellie, godkjent crew-grafikk og egne senger. Full familielugar med TV, gaming, lesing, leker, stereo og individuelle aktivitets- og lysanimasjoner.
- Kjøkken med permanent hage, vask, kaffemaskin, komfyr, matkultivator, kjøleskap og to spiseplasser. Kjøleskap har eget inventory. Høstet mat blir tilgjengelig først etter fysisk levering. Høstet hagemat prioriteres, kultivert mat er fallback. Spiseoppgaver er automatiske; matbonus utløses bare når maten faktisk spises.
- Ingen sult-, tørste- eller hygienemålere som må følges opp manuelt. Ingen nye straffesystemer. Eksisterende søvn, legging og familiehendelser bevares. Sitte- og soveankere, separate forgrunnslag, skjermer og aktivitetslyd ferdigstilles.
- Foreløpige verdier for mat og bonuser må merkes som balanseringsforslag. Verifiser faktisk forbruk, ingen duplisering, riktig kjøleskap, familieplan, og save/load.

## Senere utvinning — fase 5

### 43a Asteroider

Mining Cannon skyter fysiske prosjektiler. Treffer reduserer asteroidehelse; ødeleggelse gir materialfragmenter med momentum i universet. En oppgraderbar Magnetic Collector trekker fragmenter inn i et eget Collection Room med endelig kapasitet. Callum eller kompatibel robot transporterer innsamlet last videre til lageret. Ingen direkte innsetting i Storage Coffin fra en mine-knapp. Fullt mellomlager stopper innsamling. Kanon og magnet har egne menyer, prioritet, strømforbruk og oppgraderinger.

### 43b Vrak

Salvage er en fysisk EVA-oppgave: drakt, luftsluse med separate trykkluker, sikkerhetskabel, bevegelse til vrak, fysisk demontering, retur og levering av last. Lås fremdrift under EVA. Bevar loggbøker, kistefunnet og unike gjenstander; ingen dobbeltfunn ved lagring eller avbrudd. Utvendige reparasjoner kan gjenbruke EVA-systemet.

### 43c Planeter

Mining Probe Bay har sentral sonde med fri gangvei rundt, som i smelterommet. Gulvet under sonden åpnes: etter ombordstigning av Callum eller kompatibel mining-droid, forsegling og trykkutjevning senkes/slippes sonden ned, før den starter motor og flyr til planeten. Stabil bane er et krav. Langvarig oppdrag begrenses av mining-nivå, mineraler og lagringskapasitet; reisetid og drift kan oppgraderes. Besetningen er utilgjengelig for andre oppgaver. Retur gjennom samme luke, lossing og fysisk transport til lager. Lagre aktivt oppdrag, last og besetning. Rommet er låst ved ny start. 7 × 7 er en tidligere prinsippskisse, ikke et låst mål.

Ingen av disse fysiske utvinningssystemene er implementert i 42b. 42b beholder 42s eksplisitt merkede prototypehandlinger.

### Foreløpig Workshop-strøm

Arbeidsbenken er manuell (0 W). Fabricator trenger 40 W tilgjengelig solstrøm under aktiv komponentproduksjon. Eksisterende mining, dyrking og smelting beholder strømreglene sine; Workshop bruker restkapasitet. Materialer og fremdrift beholdes ved strømtap. Verdiene er foreløpige og skal balanseres etter spilltest.
