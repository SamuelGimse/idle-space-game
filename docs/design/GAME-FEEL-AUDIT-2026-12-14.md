# Audit: belønningsfølelse, animasjon og lyd

**Dato:** 14. desember 2026. **Leveranse:** kildeaudit og designforslag.
**Undersøkt GitHub main:** `a18f2df5dd108d51179cf05ded3caadf7f5d2f6f`.
**Arbeidsgren ved opprinnelig audit:** `codex/ice-comets`, `7fb76b3061f045df8f96b2e72286d81a5a720a16`.

GitHub ble hentet før gjennomgangen. Fordi arbeidsgrenen ligger bak main, er funnene kontrollert
mot main med `git show` og `git grep`. Den siste rendererendringen i PR #111 er inkludert.
Dette er ikke en gjennomspilling, lyttetest eller attestasjon av det publiserte bygget.
Ingen runtime, saves, balanse, assets eller utgivelsesfiler er endret.
Prioritetene nedenfor er anbefalinger til eieren av [Arbeidsplan.md](../../Arbeidsplan.md),
som fortsatt er eneste aktive arbeidsliste.

**Eieravklaring, samme dag:** Spilleren skal få tydelige vinduer som viser hva handlinger har gitt,
blant annet en resultat-popup etter salvage og en egen modal ved level-up. Dette erstatter den
tidligere anbefalingen om bare en liten level-up-melding i skjermkanten. Mikroeffekter og
konfetti beholdes som del av samme presentasjon.

## Hovedfunn

Det største potensialet er å gjøre resultatet av arbeid tydelig i øyeblikket det skjer:
**treff → knusing → magnetinntak → lossing**, og
**arbeid → nivåøkning → ny kapasitet eller funksjon**.
Spillet har allerede mange slike resultater, men mangler et samlet presentasjonslag som feirer dem.

Anbefalt første avgrensning er treff/knusing, magnetinntak, salvage-resultat, level-up-modal
og maskinoppgradering.
Gi små handlinger et kort, taktilt svar og store milepæler en tydeligere feiring.
La automatisert drift utenfor det spilleren følger med på være rolig.

### Hva kildekoden allerede gjør

| Område                      | Observert i main                                                                                                                                              | Gap / konsekvens                                                                                                                                |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Asteroidetreff              | `MiningImpact` har ID, posisjon, alder, `shattered` og isvariant. `paintMiningImpact` tegner lys og henholdsvis 9 eller 18 partikler i en levetid på 0,55 s.  | Treff er ikke visuelt tomme. Bygg videre på denne effekten; egen trefflyd og tydelig forskjell i anslag kan legges til.                         |
| Magnet                      | Fragmenter beveger seg mot fysiske inntak. Magnetfeltet er synlig under innsamling. Mottak flytter ID-er til buffer; grønt/rødt signal viser last/blokkering. | Eget kort mottaksanslag og lyd mangler i den gjennomgåtte lydkoblingen. Fangst må skilles fra lagerkreditering.                                 |
| Nivåer                      | `crewProgress` gir samlet nivå, fagnivå, XP og flere faktiske bonuser. `CrewSkills` viser dette med tall og målere.                                           | Ingen egen level-up-feiring funnet. Ikke bruk det eldre ni-fagsutkastet som liste over dagens implementerte fag.                                |
| Utstyrsoppgradering         | `EquipmentLevel` viser L-tall og segmenter. Utstyr, fysisk kanon/magnet og Industry-maskiner har forskjellige ferdigstillingspunkter.                         | Ingen konfettifeiring funnet. Én watcher på én komponent vil ikke dekke alle oppgraderinger.                                                    |
| Fysisk arbeid               | Sveiseglød, gnister, arbeidsmåler, restaureringsgrafikk og mange maskinanimasjoner finnes.                                                                    | Behold dem. Det nye laget bør særlig markere ferdigstillelsen.                                                                                  |
| Lyd                         | `ShipAudio` kobler 14 OGG-filer: romtoner, furnace/robot-loop, dører, tenning, kaffe og fire steg. To korte stemmer tillates samtidig.                        | De 43 eksisterende lydfilene er ikke 43 integrerte hendelser. Det er ingen treff-, magnet-, level-up- eller oppgraderingscue i denne koblingen. |
| Nyere lydatferd             | Compact har en Web Audio-mikser med gain 2,8 og limiter. `DeepSpaceAudio` lager sparsomme mottakersignaler gjennom samme mikser. Lyd starter avslått.         | Manifestets eldre nær-stille regler beskriver ikke hele dagens runtime. Nye cue-er må lyttes til gjennom faktisk mikser.                        |
| Tilgjengelighet / rendering | `reducedEffects` initialiseres fra `prefers-reduced-motion`. Felles `Surface` støtter Canvas og den nye WebGL-scenen.                                         | Nye effekter må respektere eksisterende effektvalg og begge renderere.                                                                          |

## De åtte viktigste øyeblikkene

Tider og partikkeltall er forslag til første prøve, ikke vedtatte balanserings- eller ytelseskrav.
Alle eksempler på tekst som vises i spillet er på engelsk.

| ID  | Øyeblikk                        | Forslag til animasjon og lyd                                                                                                                                                                                          | Riktig utløser                                                                                                                                                        | Prioritet / innsats  |
| --- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| F01 | Skudd treffer asteroide         | Kort lokal lyskant og et lite visuelt anslag ved treffpunktet. Myk, rund **«blop/thok»** med litt mineralsk knas. 3–5 varianter og svært liten tonevariasjon. Treffet skal kjennes kompakt.                           | Ny bekreftet kollisjon med skade, knyttet til impact-ID; aldri avfyring eller en tegnet frame.                                                                        | P1 / liten–middels   |
| F02 | Asteroiden knuses               | Tydelig større oppsprekking, kort ekspanderende støvring og et dypere «bloop-crack». Bruk eksisterende `shattered` og fragmentbevegelse. Is får lysere, sprø karakter.                                                | Treffer som faktisk gjør målet tomt/ødelagt. Velg knuselyd i stedet for å legge den oppå vanlig trefflyd.                                                             | P1 / liten–middels   |
| F03 | Fragment treffer magnetinntaket | Fragmentet trekker seg visuelt sammen de siste pikslene, en ring pulserer ved porten og en **«plup/tink»** sitter nøyaktig på mottaket. Materialfamilier kan ha små klangforskjeller.                                 | Godkjent mottak inn i buffer, også for ambient debris og ekstra collectorer. Ingen cue bare fordi noe kommer innenfor magnetfeltet.                                   | P1 / middels         |
| F04 | Last losses til lager           | Kort ikonbevegelse fra inntak/arbeider til lagermarkør og samlet tekst, f.eks. `+6 Iron ore`. Svak avrundet klikklyd når spilleren følger denne handlingen.                                                           | Faktisk inventory-deposit. Compact sin lossing og legacy sin bærelevering må begge dekkes.                                                                            | P2 / middels         |
| F05 | Et fag går opp i nivå           | XP-måleren fylles, nytt nivå får én skalapuls og en liten ring ved Callum. Egen `Level up!`-modal viser gammelt → nytt fagnivå, faktiske bonusendringer og nye funksjoner. Én kort stigende tone, omtrent 200–350 ms. | Gammelt fagnivå < nytt fagnivå etter kreditert arbeid. XP-ticks gir bare målerbevegelse. Flere nivåer og samlet Callum-nivå grupperes i én modal.                     | P1 / middels         |
| F06 | Callums samlede nivå øker       | Varm ring og nivåmerke, omtrent 700–1000 ms. `Level up!`-modal viser samlet nivå og fagene som steg; den blir stående til spilleren lukker den. Samtidig F05 inngår i samme modal.                                    | Samlet nivå beregnet fra faktisk XP. F05 og F06 i samme arbeidstrinn deler lyd og resultat. Ingen oppdiktet bonus for samlet nivå.                                    | P2 / liten etter F05 |
| F07 | En maskin blir oppgradert       | **Liten konfettiburst ved selve maskinen**, 12–20 grove piksler, rundt 550–800 ms, med et mekanisk «ka-chunk». `Upgrade complete`-resultatvindu viser maskin, gammelt → nytt nivå og faktisk forbedring.              | Installasjonsarbeidet er ferdig og nytt nivå er tatt i bruk. Ikke ved bestilling, betaling, materialhenting eller en lastet save.                                     | P1 / middels         |
| F08 | Utstyr når neste evolusjon      | Større lokal konfetti og tydelig før/etter-bilde i oppgraderingens resultatvindu. Fremhev konkret ny funksjon: `Copper unlocked`, større batch eller nytt skudd når modellen faktisk gir dette.                       | Kryssing av faktisk utstyrsterskel. L10-intervall gjelder relevant L100-utstyr; ikke anta samme skala for alle Industry-maskiner. Samme oppgradering åpner ett vindu. | P2 / middels         |

P1 betyr høyest anbefalt verdi innen denne auditen, P2 neste verdi og P3 ekstra polering.
Innsats er relativt anslag: liten = gjenbruk av en tydelig lokal kobling;
middels = flere hendelseskilder, nye lyder eller samordning mellom UI og scene.
Dette fastsetter ingen nye utviklingsmilepæler.

### Slik bør de fire ønskene oppleves

- **Treff:** lyden og lysanslaget starter sammen, uten merkbar kø. Start med 60–120 ms lyd.
  Kraften ligger i anslaget og avklangen, ikke i høyere volum. En animert deformasjon gjelder
  bare bildet; treffboks, simulering og hastighet fortsetter uendret.
- **Magnet:** hver synlig ankomst har et visuelt mottak. Mange ankomster innen 100–150 ms
  grupperes til ett lydanslag. Begrens først til omtrent fire anslag per sekund mens dette
  er i fokus. Store magnetfelt skal ikke gi en sammenhengende trommevirvel.
- **Leveling:** vis fullført måler før den fortsetter på neste nivå. Åpne en egen `Level up!`-modal
  med gammelt og nytt nivå, faktiske endringer i bonus og eventuelle nye funksjoner. Modalen
  blir stående til spilleren lukker den. Oppnådd nivå og bonus forblir leselige i ferdighetspanelet.
- **Oppgradering:** gi liten konfetti på vanlige nivåer og større uttrykk ved faktisk evolusjon.
  Vis et resultatvindu med maskin, gammelt/nytt nivå og faktisk forbedring. Maskinen kan være
  utenfor bildet; vinduet skal fortsatt vise hva som ble bedre, uten å flytte kameraet.
  Ved åpning av utstyrspanelet senere vises gjeldende nivå uten en ny feiring.

## Belønningsvinduer og modaler

Belønningspresentasjonen skal svare tydelig på **hva fikk jeg, hva ble bedre, og hva kan jeg gjøre nå?**
En fullført salvage-handling skal få et samlet resultatvindu også når funnet bare er vanlige
materialer. Sjeldne gjenstander får et mer markert uttrykk inne i samme resultat.

| Hendelse                                                | Presentasjon                                  | Innhold                                                                                                                                                                             |
| ------------------------------------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fullført salvage                                        | Automatisk `Salvage complete`-resultatvindu   | Navn/bilde på kilden, materialikoner med antall, gjenstandskort med navn og sjeldenhet, nye arkivfunn og faktisk opptjent XP dersom handlingen ga XP. Vis hvor lasten befinner seg. |
| Fagnivå eller samlet nivå øker                          | Egen `Level up!`-modal                        | Callum/fagikon, gammelt → nytt nivå, før/etter for faktiske bonuser og nye grenvalg eller effekter som nettopp er tilgjengelige. Flere samtidige nivåøkninger deler én modal.       |
| Maskinoppgradering / evolusjon                          | `Upgrade complete`-resultatvindu med konfetti | Maskinbilde, gammelt → nytt nivå, konkret endring i fart, rekkevidde, kapasitet eller batch og eventuelt nytt materiale/oppskrift. Skill vanlig nivåøkning fra evolusjon.           |
| Forskning fullført                                      | `Research complete`-modal                     | Teknologi, nye maskiner/oppskrifter/evner og en relevant snarvei, f.eks. `View recipes`. Vis bare det forskningen faktisk låste opp.                                                |
| Rom restaurert / viktig robot aktivert                  | Milepælvindu                                  | Rommet eller roboten, hvilke funksjoner som er blitt operative og relevant neste handling. PC-opplåsing fra samme restaurering inngår i samme vindu.                                |
| Sonde/ekspedisjon kommer hjem                           | Samlet ekspedisjonsrapport                    | Returnerte materialer, prøver og nye funn, med tydelig skille mellom last om bord og last levert til lageret.                                                                       |
| Første nytt materiale / ny art / viktig historiefunn    | Oppdagelseskort eller resultatvindu           | Bilde, navn, forklaring av funnets faktiske bruk og eventuell reell opplåsing. Kan inngå i salvage- eller ekspedisjonsvinduet når samme hendelse ga funnet.                         |
| Vanlig miningtreff, magnetkontakt og løpende produksjon | Lokal effekt, flytende tall eller kort varsel | Kort bekreftelse på treff/mottak/levering. Gjentatte småhendelser grupperes; disse åpner ikke hver sin modal.                                                                       |

### Salvage: vis hele utbyttet

Resultatvinduet har tittelen `Salvage complete`, identifiserer vraket og viser alle resultatene
fra akkurat den fullførte handlingen samlet. Materialer vises med eget ikon og antall; en unik
gjenstand får et større kort med navn, sjeldenhet, relevante egenskaper og tilstand. Kortet kan
få en kort avsløringsanimasjon, men hele innholdet skal bli leselig straks spilleren ønsker det.

Bruk `Continue` som hovedknapp og f.eks. `View cargo` eller `Inspect item` som relevante valg.
Lukkeknappen bekrefter at spilleren har sett resultatet. Belønningen er allerede registrert;
det å lukke eller åpne vinduet skal aldri gi materialer eller XP på nytt.

Skillet mellom `Recovered`, `Aboard` og `Stored` følger den faktiske tilstanden. Ikke vis en
lovnad om ledig lagerplass som om den var innvilget last. På den undersøkte revisjonen krediterer
`Industry.salvage(source)` blant annet materialer og en unik gjenstand, mens andre
transport-/EVA-faser har sine egne ferdigstillingspunkter. Resultatet skal komme fra den
utførte handlingen; en ny loot-beregning når vinduet åpnes kan gi feil funn og mengder.
Også normalt salvage uten sjelden gjenstand skal ha en tydelig oppsummering dersom slike
handlingsvarianter brukes.

### Level-up: vis hva nivået betyr

Modalen åpner med `Level up!`, viser både nytt nivå og hvilket fag som steg, og følger opp med
faktisk gevinst. Bruk før/etter-verdier, for eksempel endring i byggefart eller kapasitet, når
modellen har slike effekter. Vis en ny opplåsing bare ved en faktisk terskel. Et samlet
Callum-nivå uten egen mekanisk bonus skal fortsatt feires, med fagfremgangen som forklaring.

`Continue` lukker modalen; `View skills` åpner riktig fag etter at modalen er lukket. Hvis samme
arbeid løfter flere fag eller både fag og samlet nivå, skal én modal vise hele resultatet.
Et hopp over flere nivåer presenteres som gammel → ny verdi, med alle nye effekter samlet.
Ingen ny tildeling av XP eller automatisk valg av ferdighetsgren skjer i vinduet.

### Oppførsel for alle vinduene

- Vis ett vindu om gangen. Salvage, XP og level-up fra samme handling samles i samme
  belønningsforløp, med alle resultater synlige uten en rekke `Continue`-klikk.
- Resultatet står til spilleren lukker det. En kort avsløringsanimasjon kan hoppes over;
  informasjonen har ingen kort tidsfrist og krever ingen avspilt lyd for å forstås.
- Modalen får tydelig overskrift, lesbar resultatliste, tastaturfokus inne i dialogen og
  fungerende `Escape`/lukkeknapp. Fokus returnerer etter lukking. På mobil skal innholdet
  kunne rulles, og hovedknappen skal være lett å nå. Klikk på bakgrunnen lukker ikke ved uhell.
- Modalens tastetrykk og trykk sendes ikke videre til skipet, plassering eller arbeidsordrer.
  Ved aktiv manuell flyging eller EVA-kontroll venter automatisk åpning til kontrollfasen er
  over; et klikkbart resultatmerke varsler med en gang. Spilleren kan åpne resultatet selv.
  Kamera, ordre og simulering endres ikke av selve belønningsvinduet.
- Samtidige resultater grupperes og visningskøen avgrenses. Små, gjentatte produksjonsresultater
  bruker korte varsler. Level-up og fullført salvage skal beholde sin tydelige resultatvisning.
- Reduserte effekter slår av innflyging, skalapuls og konfetti; modalens tekst, bilder og
  resultater er fortsatt like tydelige.
- Unike handlings-/resultat-ID-er hindrer dobbeltvisning. Allerede kvitterte resultater skal
  ikke åpnes på nytt ved save/load. Et synlig resultat må kunne lukkes også etter at tilstanden
  rundt det endres. Eventuell varig lagring av uåpnede resultater krever avgrenset, versjonert
  metadata; belønningen skal fortsatt eies av eksisterende spilltilstand.

## Audit av flere steder i spillet

Disse er konkrete kandidater i eksisterende systemer. Foreslått feedback er ikke implementert
eller spilltestet som del av denne leveransen.

| ID  | Øyeblikk / kildeområde                                                         | Forslag og avgrensning                                                                                                                                                                                                                                                                              | Prioritet / innsats |
| --- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| F09 | Rom ferdig restaurert — `roomRestoration`                                      | Arbeidslyset slukker, romlys kommer på i en kort sekvens og støv faller. Et `Room restored`-milepælvindu viser rommet og hvilke funksjoner som er blitt operative. Ett fysisk reléanslag.                                                                                                           | P1 / middels        |
| F10 | Work PC / Build PC tas i bruk                                                  | Mørk skjerm → kort boot → tilgjengelige handlinger. `pc_boot` er mulig eksisterende kandidat. Romrestaurering og PC-opplåsing som skjer sammen får én samordnet feiring.                                                                                                                            | P2 / liten–middels  |
| F11 | Første jernbarre eller ny materialtype — `production`                          | En varm lysstripe ved ovnens ferdige output. Ved faktisk første levering: materialikon og `First Iron bar`. Senere batcher får liten lokal bevegelse, uten global fanfare.                                                                                                                          | P1 / middels        |
| F12 | Crafting-output og presisjonsresultat — `production`, Workshop                 | Ferdig del får et kort lysstreif; en faktisk presisjonsdel får egen liten markør. Vis mengde og kvalitet som finnes i modellen. Ikke feir en rullet effekt som ikke er innvilget eller levert.                                                                                                      | P2 / middels        |
| F13 | Ny maskin fysisk installert — `Industry.complete`                              | Siste bolt/relé setter seg, maskinen får én oppstartspuls og `Installed`. Beslektet med F07, men skill ny maskin fra nivåøkning. Samme ferdigstilling skal ikke fyre begge feiringene.                                                                                                              | P2 / middels        |
| F14 | Korridor eller nytt rom ferdig — byggesystemet                                 | Blueprint-linjer går over i solid gulv/skrog, én lyslinje følger den nye seksjonen og siste skjøt gir et klikk. Bruk faktisk ferdig topologi; ikke tegn et traverserbart rom før det finnes.                                                                                                        | P2 / middels        |
| F15 | Teknologi ferdig forsket — `Industry.complete`, T-oppskrifter                  | Teknologikort lyser opp og en `Research complete`-modal viser nye maskiner, oppskrifter eller evner. Relevant snarvei som `View recipes`. Ett kort cue og full oversikt over faktiske opplåsinger.                                                                                                  | P1 / middels        |
| F16 | Ferdighetsgren valgt eller fordypning aktiv — `CrewSkills`, `skillTrees`       | Den valgte grenen får én lysbevegelse mot de aktive effektene. Ved reell ny terskel vises effekten én gang. Gratis bytte av gren gir bare nøktern valgkvittering.                                                                                                                                   | P2 / liten–middels  |
| F17 | Pip eller en ny robot blir operativ — restaurering, robotinstallasjon          | Reparasjon avsluttes med øyne som tennes og ett lite kroppsanslag. Milepælvinduet `Pip is online` viser roboten og de nye arbeidsmulighetene. Første oppvåkning feires; normal oppstart etter lading er rolig. Behold godkjent robotkunst.                                                          | P1 / middels        |
| F18 | Første vellykkede automatiserte jobb — `industryRobots`, `industryDrones`      | Ved første reelle levering fra en ny installert automatisering: lite robot- og vareikon, `First delivery`. Deretter bare lokal overlevering, slik at en stor flåte ikke lager varslingskor.                                                                                                         | P3 / middels        |
| F19 | Drone/sonde skytes ut — oppdrag og probe-renderer                              | Lås/sete/luke får tydelig mekanisk avslutning før motoranslaget. Ett innvendig kontaktcue og kort strek ved launch. Respekter eksisterende trykk-, bemannings- og oppdragsfaser.                                                                                                                    | P3 / middels        |
| F20 | Drone/sonde kommer hjem med last                                               | Dockinganslag og et samlet ekspedisjonsvindu med materialer, prøver og funn. Skill `Returned` fra `Delivered`: lageret øker først ved godkjent lossing. Gjentatte vanlige automatiserte turer kan bruke en kompakt rapport.                                                                         | P2 / middels        |
| F21 | Nytt meningsfullt skannefunn — `deepSpaceExpedition`, arkivet                  | Ett kort skanneomriss og et ikon som setter seg i arkivet. `radar_interesting_signal` er kandidat for sjeldne funn. Samme kontakt på neste sweep skal ikke feires igjen.                                                                                                                            | P2 / liten–middels  |
| F22 | Fullført salvage / vrakfunn — `Industry.items`, salvage                        | Automatisk `Salvage complete`-resultatvindu viser kilden, alle materialer med antall, gjenstander med sjeldenhet/egenskaper, nye funn og faktisk XP. Vanlige materialfunn får også resultat. Sjeldne gjenstander får et større avsløringskort. `Continue` kvitterer et allerede registrert utbytte. | P1 / middels        |
| F23 | Overføring dekodet / logg sikret — utforskning, Svale-logg                     | Tekstlinjer samles til ett leselig arkivmerke, med ett svakt mottakerklikk. Gjør en ny historiebit merkbar uten krav om å lese nå. Gjenåpning av teksten er stille.                                                                                                                                 | P3 / liten–middels  |
| F24 | Ny biologisk prøve trygt levert etter EVA                                      | Prøveikon går inn i beholder/arkiv med et lite forseglingstrykk. `New specimen aboard`. Utløs ved faktisk hjemført prøve, ikke bare berøring ute i rommet.                                                                                                                                          | P2 / middels        |
| F25 | Alien Research-analyse fullført / prøve aktivert                               | Kammeret avslutter med et lokalt lysløp og viser faktisk specimen-bonus. Fullført ny analyse feires; på/av av samme bonus får bare et klikk og tydelig tilstand.                                                                                                                                    | P2 / liten–middels  |
| F26 | Avling høstes og leveres til kjøleskap — `domesticFood`, hage                  | Grønnsaker løsner med små «pop», deretter egen dempet kjøleskap-/kurvkontakt. `+Tomatoes` ved faktisk levering. Vanning kan bruke `garden_water`; ikke et pling per veksttick.                                                                                                                      | P2 / middels        |
| F27 | Måltid og små familieøyeblikk — måltider, `elliePlay`, `family`                | En ferdig matbit, varm liten markør eller Ellies korte fornøyde reaksjon. `cup_set_down` kan prøves for koppkontakt. Bruk faktiske spise-/familiefaser og godkjente animasjoner; ingen arbeidspoeng eller industrifeiring for Ellie.                                                                | P3 / middels        |
| F28 | Første fungerende kraft-/rør-/produksjonsforbindelse — `industry`, `fluidFeed` | Koblingen låser med ett «clack», og en kort puls følger faktisk forbindelse. Deretter synlig flyt/drift. Feir levert strøm eller stoff, ikke bare at spilleren tegnet en planlagt linje.                                                                                                            | P2 / middels        |
| F29 | Ankomst, stabil bane eller nytt navigasjonsmål — flyging, `navigationMethods`  | Målmarkøren klikker på plass, kursringen samler seg og `Arrived` / `Orbit established` vises først når tilstanden stemmer. Én svak kvittering, ingen fanfare ved hvert navigasjonscellebytte.                                                                                                       | P3 / liten–middels  |
| F30 | Bestilling eller blueprint godkjent — `ResourceAction`, arbeidskø, plassering  | Behold eksisterende knappetrykk på 1 px; legg til kort kvittering i køelementet eller grønt plasseringsomriss når kommandoen lykkes. Avvist handling viser konkret årsak. Bestilling skal ikke bruke ferdigstillelseslyden.                                                                         | P2 / liten          |

## Lydretning og gjenbruk

Ønsket om blob-lyd, magnetlyd og oppgraderingsfeiring innebærer en bevisst utvidelse av de eldre
[lydreglene](../sound-runtime-policy.json). De sier blant annet ingen asteroideeksplosjoner
i utvendig kamera og dempet rutineproduksjon. Ved implementasjon må policy og manifest beskrive
de nye aktive feedback-cue-ene; eksisterende audit fra 11. desember er historisk grunnlag.

Anbefalt løsning er korte, stiliserte tilbakemeldinger til spilleren, også når mining vises
utvendig. Blob-lyden er slik spillfeedback; den trenger ikke fremstilles som luftbåren eksplosjon.
Behold rolig tomgang, egen EVA-lydperspektiv og ingen automatisk musikk for hver oppgradering.

| Behov                                    | Assetstatus / forslag                                                                                                                                                |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Treff, is/stein-knusing, magnetkontakt   | Nye korte cue-familier trengs; ingen passende navngitte treff-/magnetassets i dagens manifest.                                                                       |
| Level-up, normal oppgradering, evolusjon | Nye korte cue-er, med felles klang og forskjellig vekt. Bruk samme familie på tvers av maskiner.                                                                     |
| Enkel valgkvittering                     | `ui_confirm` / `ui_cancel` finnes, men er ikke med i dagens `ShipAudio`-glob. Prøv i kontekst før eventuell kobling.                                                 |
| PC, oppdagelse, hage og kopp             | `pc_boot`, `radar_interesting_signal`, `garden_water`, `cup_set_down` finnes som kandidater. Eksistens er ikke godkjenning av klang eller ferdig runtimeintegrasjon. |
| Batch ferdig / robotjobb                 | Filene finnes, men eldre policy demper rutinehendelser. Unngå å slå på alle slike varsler for å få mer belønning.                                                    |

Nye lydmastere og eksportfiler bør leveres sammen med metadata for varighet, nivå, variasjoner,
trigger og cooldown. De godkjente eksisterende filene trenger ingen overskriving.
Full mix må sjekkes gjennom compact-mikserens gain og limiter; en filmåling alene er ikke nok.

## Felles regler som gjør effektene gode over tid

1. **Resultatet eier feiringen.** Bruk modellens godkjente overgang med kilde-ID, gammel/ny verdi
   og posisjon. Ulike oppgraderingssystemer må sende til samme presentasjon. Vue-remount,
   panellukking, zoom og vanlige UI-oppdateringer er ikke nye spillhendelser.
2. **Skill fangst, output og lager.** Magnetbuffer, maskinoutput, båret last og tilgjengelig lager
   er forskjellige ting. Belønn hvert fysisk steg med riktig uttrykk; vis bare `+material` til
   lager når deposit har lykkes. Bufferantall alene er utilstrekkelig hvis mottak og lossing
   skjer mellom to tegnede frames.
3. **Ingen effektgjeld.** Skjult fane, innlasting, import og sceneoppstart etablerer ny baseline.
   Ikke spill en kø av gamle lyder eller konfetti når spilleren kommer tilbake. En eventuell
   oppsummering av offline-fremgang er en egen senere funksjon.
4. **Samordne lyd.** Bruk eksisterende mikser og et samlet budsjett for korte cue-er. Behold to
   samtidige korte stemmer som første utgangspunkt. Kritisk feil har forrang, deretter milepæl,
   mottak/levering og vanlig treff. Gamle treff droppes i stedet for å bli forsinket. Mute og
   skjult-fane-reset må også stoppe nye cue-er.
5. **Grupper samtidig fremgang.** Fag + samlet level-up blir én feiring. Én installasjon får enten
   installasjons- eller oppgraderingscue. Flere fragmenter/varer grupperes per mottak/materiale
   over et kort tidsvindu. Samtidige milepæler kan vises i én liten oppsummering.
6. **Fokus uten kamerahopp.** Lokale effekter gjelder synlige eller valgte mål. Salvage og viktige
   milepæler får resultatvindu/modal som beskrevet over, også når kilden er utenfor bildet.
   Vanlige jobber utenfor bildet er stille. Ingen automatisk zoom, skjermristing eller pause
   i simuleringen. Dialogfokus skal ikke bli spillkommandoer.
7. **Samme informasjon med færre effekter.** Eksisterende `reducedEffects` gir statisk nivåmerke,
   tekst og stabil kontur i stedet for konfetti, pulser og flyvende ikoner. Mute bevarer alle
   visuelle resultatkvitteringer. Bruk tekst/form i tillegg til farge.
8. **Avgrens kostnaden.** Kort levetid og fast tak på aktive effekter. Start prøvevis med 64 ekstra
   dekorpartikler totalt; dette er utenom eksisterende miningpartikler. Gjenbruk piksler/atlas,
   og tegn gjennom `Surface` / `SceneRenderer`. Ingen DOM-element per fragment, ny canvas per
   treff eller GPU-pikselavlesning for å lage konfetti.
9. **Behold det som gjør funnet verdifullt.** Vis faktisk bonus, ny oppskrift eller større kapasitet.
   Ikke bare større tekst. Bruk varige modellverdier som sannhet; nye feiringstilstander skal
   ikke endre økonomi, XP eller kostnad. Eventuell resultatmetadata skal følge eksisterende
   versjonering og bevare eldre saves.

## Akseptanse ved senere implementasjon

Dette er kontrollpunkter for den avgrensede feedback-leveransen, ikke ny overordnet arbeidsplan.

| Scenario                                            | Forventet resultat                                                                                                                                                             |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Vanlig treff, siste treff og bom                    | Treff får kort cue, knusing får eget uttrykk én gang, bom får ingen treffbekreftelse. Stein og is skiller seg fra hverandre.                                                   |
| Ett og mange magnetfragmenter                       | Visuell kontakt ved faktisk port, ingen tidlig lagerøkning. Samtidige treff grupperes og gjeldende lydtak holdes. Ambient debris og ekstra mounts dekkes.                      |
| Lager fullt / ingen strøm / avbrutt levering        | Ingen falsk `+material` eller ferdigmelding. En reell senere mottaks-/leveringshendelse kan få sin normale cue.                                                                |
| Én og flere nivåøkninger i samme jobb               | Én level-up-modal viser riktig fag, samlet nivå, før/etter-bonuser og faktiske opplåsinger. Større nivåsprang oppsummeres. Modalen lukkes av spilleren; ingen lydstabling.     |
| Bestill, pause, kanseller og fullfør oppgradering   | Konfetti bare ved faktisk nytt nivå. Test smelter, greenhouse, Workshop, probe, fysisk kanon/magnet og Industry-maskin separat.                                                |
| L9 → L10 og utstyr med annen nivåskala              | Evolusjon bare ved modellens reelle terskel. Vis korrekt konkret gevinst.                                                                                                      |
| Save/load, import, skjult fane, mute og panelåpning | Ingen replay, lydkø eller dobbel feiring. Spilltilstand er lik med og uten effekter.                                                                                           |
| Oppgave fullføres utenfor bildet                    | Salvage og viktige nivå-/maskinmilepæler får resultatvindu selv om kilden er utenfor bildet. Kameraet forblir hos spilleren; tastaturfokus går til dialogen når den åpnes.     |
| Reduserte effekter, lyd av og touch                 | Samme informasjon uten partikler eller lyd. Ingen blokkering av menyer, navigasjon eller små skjermer.                                                                         |
| Canvas og WebGL, oversikt og nærzoom                | Samme hendelser og korrekt forankring. Ingen endret picking, sortering eller treffboks. Test også renderer-fallback.                                                           |
| Travel mining / stor fabrikk / lang tomgang         | Ingen voksende effektkø eller vedvarende konfettiregn. Mål før/etter med samme scene; lytt etter mas og clipping. Tomgang uten nye milepæler er rolig.                         |
| Salvage med vanlige materialer og med sjeldent funn | Begge viser samlet faktisk utbytte, kilde, antall og laststatus. Sjeldne gjenstander har riktig lagret sjeldenhet og egenskaper. Ingen ny loot-beregning når resultatet åpnes. |
| Salvage gir også XP og level-up                     | Materialer, gjenstand og nivåøkning vises i ett samlet belønningsforløp. Ingen overlappende vinduer eller dobbel tildeling.                                                    |
| Forskning, oppgradering og hjemvendt ekspedisjon    | Riktig resultatvindu viser faktiske forbedringer/opplåsinger eller last. Flere resultater fra samme handling samordnes.                                                        |
| Continue, Escape, dobbeltklikk, tastatur og touch   | Resultatet kan leses uten tidsfrist og lukkes. Dialogen håndterer fokus og rulling; input går ikke videre til spillverdenen. Kvittering gir aldri nye ressurser eller XP.      |
| Nytt resultat under manuell flyging eller EVA       | Resultatmerke vises med en gang; automatisk modalåpning venter til kontrollfasen er over. Spilleren kan åpne resultatet selv.                                                  |
| Uåpnet resultat, skjult fane og save/load           | Ingen gamle lyd-/partikkelutbrudd eller gjenåpning av kvitterte resultater. Eventuelt bevart uåpnet resultat viser samme registrerte utbytte.                                  |

Ved runtimearbeid: kjør repoets `npm run verify`, relevante mining-/progression-/audio-tester
og nettleserscenarioene for endrede systemer. Lytt i aktiv mining, på et travelt skip og under
rolig drift. Test hodetelefoner, høyttalere og mobil; kildeanalyse kan ikke avgjøre hva som føles bra.

## Kildekart og handoff

Kodelenkene nedenfor peker på den låste GitHub-revisjonen. Flere av disse filene finnes ikke
på den eldre lokale arbeidsgrenen. De viktigste eierpunktene er:

- Treff: [miningCannon.ts](https://github.com/SamuelGimse/idle-space-game/blob/a18f2df5dd108d51179cf05ded3caadf7f5d2f6f/src/sim/miningCannon.ts),
  [spaceObjects.ts](https://github.com/SamuelGimse/idle-space-game/blob/a18f2df5dd108d51179cf05ded3caadf7f5d2f6f/src/render/spaceObjects.ts).
- Mottak og faktisk levering: [physicalMining.ts](https://github.com/SamuelGimse/idle-space-game/blob/a18f2df5dd108d51179cf05ded3caadf7f5d2f6f/src/sim/physicalMining.ts),
  [production.ts](https://github.com/SamuelGimse/idle-space-game/blob/a18f2df5dd108d51179cf05ded3caadf7f5d2f6f/src/sim/production.ts),
  [domesticFood.ts](https://github.com/SamuelGimse/idle-space-game/blob/a18f2df5dd108d51179cf05ded3caadf7f5d2f6f/src/sim/domesticFood.ts).
- XP og nivå: [crewProgression.ts](https://github.com/SamuelGimse/idle-space-game/blob/a18f2df5dd108d51179cf05ded3caadf7f5d2f6f/src/sim/crewProgression.ts),
  [session.ts](https://github.com/SamuelGimse/idle-space-game/blob/a18f2df5dd108d51179cf05ded3caadf7f5d2f6f/src/sim/session.ts),
  [CrewSkills.vue](https://github.com/SamuelGimse/idle-space-game/blob/a18f2df5dd108d51179cf05ded3caadf7f5d2f6f/src/ui/CrewSkills.vue).
- Utstyr og teknologi: [equipmentProgression.ts](https://github.com/SamuelGimse/idle-space-game/blob/a18f2df5dd108d51179cf05ded3caadf7f5d2f6f/src/content/equipmentProgression.ts),
  [EquipmentLevel.vue](https://github.com/SamuelGimse/idle-space-game/blob/a18f2df5dd108d51179cf05ded3caadf7f5d2f6f/src/ui/EquipmentLevel.vue),
  [industry.ts](https://github.com/SamuelGimse/idle-space-game/blob/a18f2df5dd108d51179cf05ded3caadf7f5d2f6f/src/sim/industry.ts),
  [roomRestoration.ts](https://github.com/SamuelGimse/idle-space-game/blob/a18f2df5dd108d51179cf05ded3caadf7f5d2f6f/src/sim/roomRestoration.ts).
- Utforskning og prøver: [deepSpaceExpedition.ts](https://github.com/SamuelGimse/idle-space-game/blob/a18f2df5dd108d51179cf05ded3caadf7f5d2f6f/src/sim/deepSpaceExpedition.ts),
  [alienResearch.ts](https://github.com/SamuelGimse/idle-space-game/blob/a18f2df5dd108d51179cf05ded3caadf7f5d2f6f/src/sim/alienResearch.ts).
- Presentasjon: [scene.ts](https://github.com/SamuelGimse/idle-space-game/blob/a18f2df5dd108d51179cf05ded3caadf7f5d2f6f/src/render/scene.ts),
  [workEffects.ts](https://github.com/SamuelGimse/idle-space-game/blob/a18f2df5dd108d51179cf05ded3caadf7f5d2f6f/src/render/workEffects.ts),
  [useDeckView.ts](https://github.com/SamuelGimse/idle-space-game/blob/a18f2df5dd108d51179cf05ded3caadf7f5d2f6f/src/ui/useDeckView.ts),
  [sceneRenderer.ts](https://github.com/SamuelGimse/idle-space-game/blob/a18f2df5dd108d51179cf05ded3caadf7f5d2f6f/src/render/sceneRenderer.ts).
- Lyd: [shipAudio.ts](https://github.com/SamuelGimse/idle-space-game/blob/a18f2df5dd108d51179cf05ded3caadf7f5d2f6f/src/platform/shipAudio.ts),
  [deepSpaceAudio.ts](https://github.com/SamuelGimse/idle-space-game/blob/a18f2df5dd108d51179cf05ded3caadf7f5d2f6f/src/platform/deepSpaceAudio.ts),
  [manifest](../sound-manifest.json), [policy](../sound-runtime-policy.json),
  [historisk lydaudit](../sound-AUDIT.md).
- Gjeldende kompaktvariant: [COMPACT-STARTER.md](https://github.com/SamuelGimse/idle-space-game/blob/a18f2df5dd108d51179cf05ded3caadf7f5d2f6f/docs/ship-design/COMPACT-STARTER.md).

**Endret fil:** `docs/design/GAME-FEEL-AUDIT-2026-12-14.md`.
**Akseptansestatus:** 30 muligheter dokumentert med prioritet, konkret uttrykk, utløsere og
begrensninger. Eierens krav om salvage-resultatvindu og egen level-up-modal er innarbeidet,
med forslag for øvrige milepæler. Runtimeakseptanse og lytting gjenstår.
**Utførte kontroller:** Prettier bestått; F01–F30 finnes én gang hver i audit-tabellene;
alle 26 lenker er kontrollert mot den låste Git-revisjonen, og de fem relative lenkene finnes
også lokalt. Ingen runtime- eller nettlesertester er kjørt for denne dokumentleveransen.
**Publisering:** leveransecommit og verifisert remote-status rapporteres i handoff/PR.
Kilde-SHA for de faglige funnene er oppgitt over.
**Neste steg for planeier:** innarbeid en avgrenset første feedback-oppgave for F01–F03, F05, F07
og F22 i den eksisterende arbeidslisten, inkludert salvage-resultat, level-up-modal,
samordning av audio-policy og de forskjellige ferdigstillingspunktene.
