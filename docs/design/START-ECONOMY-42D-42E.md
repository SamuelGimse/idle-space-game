# Startøkonomi og progresjon — 42d / 42e

Game Design · Issue #7 · 11. desember 2026 · Til review, ikke godkjent balanse.

Dette er en avgrenset økonomiaudit, ikke en ny arbeidsplan, implementasjon eller release.
Ingen runtimeverdier er endret. Arbeidsplan.md styrer prioritering og Planner godkjenner
endringer før Developer implementerer dem.

## Kildegrunnlag og status

- Main ved audit: [68d35b6](https://github.com/SamuelGimse/idle-space-game/commit/68d35b6a4099b053979e0daebe39252253000849).
  Typed source er 42c, ikke grunnlag for nyere runtimeverdier.
- Faktisk atferdsgrunnlag: [immutable recovery b4b6d39](https://github.com/SamuelGimse/idle-space-game/tree/b4b6d39b8fcf6405b69130b47c94646b3599dcac/recovery).
  42d er stabil HTML; 42e er separat måltidseksperiment. Restaureringskatalogen har identisk
  blob-SHA i begge: b2c521bdd57797fac52544be9b32cba848bc6cbf.
- Godkjente regler: [PHASE-4.md](../PHASE-4.md), [LLM-ENTRY.md](../../LLM-ENTRY.md)
  og aktiv del av [Arbeidsplan.md](../../Arbeidsplan.md).
- Historisk verifikasjon: [STEPS-42D.md](../STEPS-42D.md), [RELEASES.md](../RELEASES.md),
  [RECOVERY-STATUS.md](../RECOVERY-STATUS.md), [42e README](../../experiments/42e-meals/README.md).
  RELEASES/RECOVERY-STATUS dokumenterer senere patching og save-isolering; README beskriver
  den tidligere patchpakken. Ikke bruk den eldre README-en som bevis på at HTML mangler.
- Designreferanser: [START-HER](START-HER.md), [PC-UPGRADES](PC-UPGRADES.md),
  [DESIGNGUIDE](DESIGNGUIDE.md), [systemkatalog v0.2](Idle_Space_Ship_Systems_v0.2.json),
  [skill trees v0.2](Idle_Space_Skill_Trees_v0.2.md) og [progresjonsaudit](Idle_Space_Audit_Progresjon.md).
  Disse er referanse/forslag, ikke bevis på implementerte oppskrifter, teknologier, XP eller
  batterikapasitet. Fase 4 har forrang ved konflikt.

Statusmerking: **REGEL** = vedtatt spillregel i fase 4; **RUNTIME** = observert i den
gjenopprettede koden (kan være testbalanse); **FORSLAG** = krever godkjenning.
Kildeanalyse og regnestykker er ikke en ny nettlesertest.

## 1. Ny start

| Område | RUNTIME 42d / 42e |
| --- | --- |
| Layout | home-v4; 12 ordinære rom, 3 operative: Cabin, Galley (kitchen), Workstation (workshop) |
| Faste deler | Cockpit, Engine Bay, hovedgang, seks utbyggingshatcher |
| Industrilager | 0 scrap, 0 ironOre, 0 ironBar |
| Matlager | 0 tomater i kjøleskap; 2 kultiverte porsjoner i maskinen |
| Energi | Ett solpanel, på, 100 W eller 0 W ved av; ingen batterimodell |
| Crew | Callum ved pilotsete, Ellie på eget startpunkt; Pip ikke montert |
| Tid | 07:00; ett simulert sekund = ett spillminutt, 30 simuleringssteg/s |
| Arbeid | Callum 3 ruter/s, Ellie 1,5 ruter/s |
| PC | Work PC L1, 3 manuelle køplasser; Construction PC låst via makerLab |
| Hage | Klar for høsting; autoHarvest av ved start |
| Utforskning | Ekspedisjon startet, kiste ikke funnet; Svale og første asteroide kjent |

Kilder: recovery/42d/content/home.mjs, sim/session.mjs, sim/inventory.mjs,
sim/world.mjs, sim/equipment.mjs, sim/clock.mjs, sim/crewDirector.mjs,
sim/exploration.mjs, sim/universe.mjs, sim/flight.mjs og sim/domesticFood.mjs.

Legacy og ulåst testverden har andre startbetingelser (starterOre har default 1).
Ikke bruk dem som bevis på at ny modulær start fungerer fra tomt lager.

**REGEL:** bare tre operative ordinære rom ved start; ett solpanel; ingen aktiv robot.
Rommeny oppretter restaurering direkte, Work PC viser/administrerer den; Construction PC
er for nybygg. Ingen krav om å besøke en PC for å starte Cargo Hold. Låste rom er
utilgjengelige for vanlig AI. Ingen nye sult-, tørste- eller hygienestraffer.

## 2. Restaureringskatalog (RUNTIME, ikke godkjente kostnader)

Eksakte verdier fra recovery/42d/content/restorationCatalog.mjs, samme katalog i 42e.
Navnet Workshop betyr makerLab; workshop betyr den operative Workstation ved start.

| ID | Rom / leveranse | Materiale | Mengde | Arbeid (s) | Direkte romkrav | Funksjon i 42d |
| --- | --- | --- | ---: | ---: | --- | --- |
| storage | Cargo Hold | Scrap | 0 | 10 | Ingen | Lager og egen scrap-handling |
| smelter | Smelter | Scrap | 3 | 15 | storage | Smelting |
| collection | Collection Room | Scrap | 2 | 20 | storage | Prototype-asteroideutvinning |
| makerLab | Workshop | Iron bar | 2 | 24 | smelter | Construction PC |
| airlock | Airlock | Iron bar | 1 | 22 | smelter | Infrastruktur; ikke EVA |
| robotBay | Robot Bay | Iron bar | 2 | 28 | makerLab | Én dock; ikke automatisk Pip |
| greenhouse | Greenhouse | Iron bar | 2 | 25 | smelter | Infrastruktur; ikke ny avling |
| researchLab | Research Lab | Iron bar | 3 | 30 | makerLab | Infrastruktur; ikke forskning |
| probeBay | Mining Probe Bay | Iron bar | 4 | 40 | researchLab | Prototype-planetutvinning |
| pip | Pip, eget monteringsoppdrag | Iron bar | 1 | 18 | robotBay | Eksisterende transportrobot |

| Sum | Scrap | Iron bar | Arbeid (s) |
| --- | ---: | ---: | ---: |
| Første tre rom | 5 | 0 | 45 |
| Alle ni rom | 5 | 14 | 214 |
| Ni rom + Pip | 5 | 15 | 232 |

Arbeidstid er faktisk fremdrift ved arbeidssted, ikke tid fra spillerens klikk.
Ingen av oppskriftene har strømkrav i RoomRestoration. Reise, kø, søvn, familie,
manuell flyging og produksjon kan forlenge forløpet. Arbeid fortsetter bare i
arbeidsfase; ferdig rom fjernes fra lockedRooms og inngang åpnes. Ingen skjult
teknologikostnad i katalogen: probeBay krever researchLab, men ikke et faktisk
forskningsresultat, selv om PHASE-4 krever relevant teknologi senere.

Materialreservasjon skjer ved bestilling; fysisk uttak ved lagerets brukspunkt;
arbeid ved rommets korridorinngang (Pip ved dock). Betalt ordre kan avbestilles
før uttak, ikke etter. Ingen-material-ordren kan avbestilles. Fremdrift,
reservasjoner, gjenvunnet scrap og Pip-status lagres i snapshot.
Kilder: sim/roomRestoration.mjs, sim/inventory.mjs, sim/session.mjs, sim/ship.mjs.

## 3. Ressurskilder, strøm og materialflyt (RUNTIME)

| Kilde / prosess | Mengde / kapasitet | Tid / krav |
| --- | --- | --- |
| Recover scrap from cargo | +5 scrap, én gang | Separat knapp etter Cargo Hold; direkte deposit, ingen ekstra arbeidssekunder |
| Første Svale-vrak | 1 unikt kistefunn, 0 malm | Cargo Hold operativt, in range, stoppet; bruker vrakets ene stock |
| Første asteroide | 8 ironOre totalt | Cargo Hold + kiste + Collection Room; stoppet/in range; 8 s/ore, 40 W |
| Senere vrak, sektor 0:0 | 2 ironOre totalt | Kiste funnet, Cargo Hold, stoppet/in range; +1 ore per salvage |
| Genererte asteroider utenfor hjemmeområdet | 6–16 ironOre per asteroide | Samme prototypekrav; deterministisk sektor, uttak reduserer stock |
| Andre genererte vrak | 2 ironOre per generert vrak | Samme salvagekrav; ikke alle sektorer har vrak |
| Prototypeplanet | 20 overflate + 40 deepStock ved collector L2+ | Kiste, Cargo Hold, probeBay, stoppet/in range; 8 s/ore, 40 W |
| Smelting | 1 ironOre → 1 ironBar | 12 s maskintid; 60 W, uskadet ovn, Cargo Hold + Smelter + kiste |
| Ekstra Workshop-/Storage-modul | 1 ironBar brukt | 10 s byggearbeid; kiste, Construction PC, gyldig blueprint |
| Matkultivator | 1 porsjon / 20 s; 4 i tray | 5 W tilgjengelig etter industrilast; ingen industrimaterialer |

Kilder: sim/roomRestoration.mjs, sim/exploration.mjs, sim/universe.mjs,
sim/session.mjs, sim/production.mjs, content/recipes.mjs, sim/buildQueue.mjs,
sim/flight.mjs, sim/domesticFood.mjs i recovery/42d.

Scrap har ingen annen dokumentert produksjonskilde eller oppskrift i denne runtime.
Svale gir ikke både kiste og malm: recover() bruker den eneste stock-en, og
salvage() returnerer 'coffin' før deposit. WreckOre = 1 gjelder senere salvage.

Lageret før kisten vises som «Cargo hold · salvage crates» i preview/main.mjs.
Fysisk uttak av scrap bruker stationFor('coffin', ship) i restaurert Cargo Hold,
uten krav om coffinFound i RoomRestoration. Dette er en gjenbrukt lagerstation,
ikke en forutsetning om funnet kiste. Den skal ikke byttes til en interaksjon som
filtreres bort før kistefunnet. Inventory er én ledger; grid har 99 per virtuell
stack og 24 slots per side, men ingen håndhevet midlertidig lagerkapasitet.
Begrenset lager før kisten er et godkjent designkrav, ikke ferdig modell.

Ore og bar flyttes fysisk gjennom smelterens transportsteg: reserver → hent malm
→ lever ved ovn → 12 s smelting → hent bar → lever lager. Bare ferdig levert bar
er tilgjengelig. Derimot er salvage/mining fortsatt direkte deposit, ikke fysisk
EVA, fragmentinnsamling eller transport fra Collection Room. Ikke kall dette
ferdig 43a–c. Auto-smelting er av som utgangspunkt og krever tilgjengelig malm,
strøm, lager og funnet kiste; prioritet kan endres senere. Ingen scrap til bar
konvertering. Radar/collector-/PC-oppgraderinger er prototyper, ikke godkjente
teknologi- eller materialkostnader.

| Samtidig etterspørsel | Industri (W) | Rest fra 100 W | Kultivering |
| --- | ---: | ---: | --- |
| Ingen industri | 0 | 100 | På ved behov |
| Smelting | 60 | 40 | På ved behov |
| Mining | 40 | 60 | På ved behov |
| Smelting + mining | 100 | 0 | Venter; fremdrift beholdes |
| Panel av | 0–100 | Ingen tilgjengelig | Venter |

FoodPowered trekker fra industriens aktive etterspørsel, ikke målt forbruk;
en skadet ovn eller midlertidig ventende mining kan fortsatt holde tilbake
matstrøm i prototypen. Reaktoren er ikke en alternativ strøm-/batterimodell.
Furnace kan repareres med arbeid (8 s) etter skade; ingen ny materialkostnad.

## 4. Opplåsingskjede fra tomt lager

Logg over en mulig 42d/42e-sekvens, uten testmaterialer og uten Construction PC:

1. Ny start: scrap/ore/bar = 0/0/0. Bestill Cargo Hold i egen rommeny.
2. Callum går til korridorinngang og arbeider 10 s; Cargo Hold åpnes.
3. Trykk Recover scrap from cargo. 5/0/0. Gjenta knapp, reload eller nytt besøk:
   skal ikke gi mer scrap. Ingen kiste, Airlock, Smelter eller Collection Room nødvendig.
4. Bestill Smelter og Collection Room i valgfri rekkefølge. Begge krever bare storage.
   Ved to bestillinger er 5 scrap reservert, 0 tilgjengelig. Hent ved lagerstation,
   lever ved respektive inngang, arbeid 15 + 20 s. Sluttlager 0/0/0.
5. Autopilot/manuell kurs til Svale, stopp i rekkevidde og Recover/Salvage.
   Kisteflagget settes, Svale tømmes, lager 0/0/0. Dette er prototype uten EVA.
   Steg 5 kan også gjøres rett etter Cargo Hold; det krever ikke Smelter/Collection.
6. Fly til første asteroide, stopp, mine opptil åtte ganger. Hver fullføring gir
   én ore og avslutter den aktive mining-ordren. Nye klikk nødvendig.
7. Smelt og transporter to barer til lager. Bruk dem på Workshop (24 s).
   Construction PC blir tilgjengelig først nå; kreves ikke av noen restaureringsoppskrift.
8. Videre barer kan gå til Airlock, Greenhouse, Robot Bay, Research Lab, Pip eller
   byggeordre etter de respektive romkravene. Probe Bay trenger Research Lab.
9. Reis til andre malmkilder ved behov. Ingen planetutvinning nødvendig for å
   restaurere Probe Bay. Ingen robot nødvendig for den første produksjonskjeden.

Avhengigheter (pil betyr krever forrige ledd):

    tomt lager → Cargo Hold → scrap x5
                              ├─ 3 → Smelter
                              └─ 2 → Collection Room
    Cargo Hold → Svale → Storage Coffin
    Cargo Hold + Coffin + Collection Room → asteroide → ironOre
    Cargo Hold + Coffin + Smelter + ironOre → ironBar
    ironBar + Smelter → Workshop → Construction PC (kun nybygg)
                               ├─ Robot Bay → Pip
                               └─ Research Lab → Probe Bay → prototypeplanet
    ironBar + Smelter → Airlock / Greenhouse

Hvert senere rom krever også sitt eget antall barer, jf. tabell.
Topologisk analyse av katalogen finner ingen syklus. Ledger/flagganalyse gir
en gjennomførbar rute fra null. Dette er ikke bevis for at enhver faktisk
gangrute, køtilstand eller save fungerer; se scenarier i §7.

### Budsjett og tidsregnskap

| Milepæl / valg | Kumulativt scrap | Kumulative barer | Kumulativt restaureringsarbeid | Minimum maskintid ved 1:1 |
| --- | ---: | ---: | ---: | ---: |
| Cargo Hold | 0 | 0 | 10 s | 0 |
| Begge scrap-rom | 5 | 0 | 45 s | 0 |
| + Workshop | 5 | 2 | 69 s | 24 s |
| + Airlock | 5 | 3 | 91 s | 36 s |
| + Robot Bay | 5 | 5 | 119 s | 60 s |
| + Pip | 5 | 6 | 137 s | 72 s |
| + Greenhouse | 5 | 8 | 162 s | 96 s |
| + Research Lab | 5 | 11 | 192 s | 132 s |
| + Probe Bay | 5 | 15 | 232 s | 180 s |

Med bare første asteroide: 8 ore = 8 barer; denne eksempelveien bruker alle 8
på Workshop, Airlock, Robot Bay, Pip og Greenhouse. Spilleren kan velge annerledes.
Alternativ tidlig forskningsvei: Workshop 2 + Research Lab 3 = 5 barer; Probe Bay
krever ytterligere 4 (minst 9 i alt), altså mer enn den første asteroiden gir.
Med første asteroide og neste vrak: maksimalt 10 barer; underskudd 4 for ni rom
eller 5 inkludert Pip. Hver nybygd modul bruker ytterligere én bar.

Mineres alle 15 ore: 120 s mining + 180 s smelting + 232 s restaureringsarbeid
= 532 s (8 min 52 s) serielt komponentregnskap. Med to ore fra senere vrak:
104 + 180 + 232 = 516 s (8 min 36 s), pluss salvage, flyging og transport.
Dette er ikke estimert veggklokketid eller en nedre grense for total tid;
noe kan gå parallelt og øvrige aktiviteter kan avbryte arbeidet.
Første to scrap-rom koster ingen ore og har 45 s samlet arbeid.

## 5. Mat og familieliv

**REGEL:** fast kjøkkenhage ved start, separat drivhus senere. Fysisk levering
til kjøleskap før mat er tilgjengelig. Hagemat prioritert, kultivator fallback,
automatiske måltider, bonus først etter spising. Ingen sult/tørste/hygiene-
måling, skade eller død ved manglende mat. Ellie tar aldri industrijobber.

| Parameter | 42d (RUNTIME) | 42e (RUNTIME, foreløpig balanse) |
| --- | --- | --- |
| Tomater | 0 ved start; kjøleskap 12 | Samme, reserverer kapasitet for holdte porsjoner |
| Høsting | Én tomat, 7 s arbeid, 120 s gjenvekst | Samme; Callums bonus kan øke høstefart |
| AutoHarvest | Av, valgfri aktivering | Samme |
| Kultivator | 2 ved start, kapasitet 4, 20 s/porsjon, 5 W | Samme; holdt mat teller mot kapasitet |
| Måltider | Ingen | 07–09, 11–12:30, 16–17:30; slutt eksklusiv |
| Spising | Ingen | 5 s etter faktisk ankomst til spiseplasser |
| Hagematbonus | Ingen | Faktor 1,10 (+10 %) |
| Kulturbonus | Ingen | Faktor 1,05 (+5 %) |
| Bonusvarighet | Ingen | 60 spillminutter = 60 simulerte sekunder |
| Forbruk | Ingen | Maks én porsjon/person/vindu; opptil 6/dag |

Recovery/42d: sim/domesticFood.mjs, sim/crewDirector.mjs, content/workCatalog.mjs.
Recovery/42e: sim/domesticMeals.mjs, sim/domesticFood.mjs, sim/crewDirector.mjs,
sim/ellieRoutine.mjs, sim/session.mjs. Alle tall er prototypebalanse, ikke vedtak.

Fysisk matflyt: Callum høster → én tomat bæres → faktisk ankomst kjøleskap →
tomato +1. Fullt kjøleskap stopper høsting, også når plass er reservert for
tilbakelevering. Kultivert mat blir i egen tray. Ved måltid: velg først nåbart
kjøleskap med mat, deretter nåbar kultivator; Callum henter porsjoner og går
til diningChair, Ellie går til childStool. Med én porsjon får Ellie den først;
Callum kan få en senere i samme vindu. Begge må ankomme for felles måltid.
Forbruk/bonus skjer ved avsluttet spiseintervall, ikke ved henting.
Avbrutt måltid tilbakefører holdte porsjoner uten fysisk retur-animasjon
(prototypeabstraksjon). Måltidsdag beregnes av elapsed fra 07:00, ikke av
manuelle klokkehopp; served-masker og bonusutløp lagres.

Måltider kan suspendere ordinært arbeid; ikke aktiv transport, båret last,
tomatlevering, manuell flyging, søvn eller planlagt familieaktivitet.
Callums faktor gjelder manual/maintenance/harvest, ikke family-jobber,
industrimaskiner eller separat RoomRestoration/BuildQueue-arbeid.
Ellies faktor forlenger aktivitetsintervall fra 18 s til 19,8/18,9 s.
Bonus erstattes av neste spiste porsjon, ikke multiplisert eller stablet.
Ingen bonus for å bare ha mat. Ingen straff ved manglende måltid.

### Kapasitetsanalyse

Ved jevn strøm fylles starttray fra 2 til 4 på 40 s hvis ingen tar ut mat.
Fra tom til full: 80 s. Maks 3 kultiverte porsjoner per simulert minutt ved
ledig tray; maks 6 måltidsporsjoner per spilldag (= 24 simulerte minutter).
Produksjonen er derfor langt raskere enn normal etterspørsel, men kapasitet
stopper overproduksjon. Med 120 s cooldown og 7 s arbeid er øvre
hageproduksjon ca. 11–12 porsjoner/spilldag dersom arbeidet kunne gå nesten
hele dagen, uten gangtid. Callums arbeidsfase er bare 945 spillminutter
(07–24 minus 75 familie-/leggeminutter), så faktisk høsting er lavere og
avhenger av jobbprioritering, gangvei, strøm og kjøleskap. Hage skal kunne
dekke en stor andel, ikke være nødvendig for overlevelse.

Måltider kan avbryte restaurering før uttak eller etter at materiale er
avsatt ved arbeidssted (cargo i RoomRestoration betyr collected && progress==0).
Når hage, transport eller restaurering konkurrerer om Callum, er praktisk
mattilgang og gjenopptak ikke garantert av kapasitetsregnestykket alene.
Ingen nye matavhengigheter skal knyttes til industriprogresjonen.

## 6. Designforslag — IKKE GODKJENT / IKKE IMPLEMENTERT

Behold 42d/42e-verdier uendret ved portering som kontrollbaseline.
Ikke kombiner balansering med rekonstruksjon av typed source. Endringer vurderes
med fersk testdata etter #1, #8 og QA. Følgende er avgrensede kandidater:

| Forslag | Rasjonale / forventet effekt | Gate |
| --- | --- | --- |
| F1: Behold 5 scrap og 3+2-kostnad i fase 4 | Null materialkrav til Cargo Hold; forståelig start; eksakt budsjett | Ingen annen scrap-sink før begge rom; test alle rekkefølger |
| F2: Synliggjør engangsscrap med rommeny, 5/5 reserverte enheter og neste mulighet | Unngå at spilleren overser en separat knapp; ikke endre beholdning | Brukertest uten instruksjon; UI godkjenning |
| F3: Håndhev senere et lite midlertidig Cargo-lager, eksempel 8 material-enheter | Oppfyll begrenset lager før kiste; 5 scrap får plass, ingen transport må kreve kiste | Kapasitet og migrering godkjennes; aldri kaste eksisterende last; hold mat separat |
| F4: Behold 8 ore første asteroide og 1:1 / 12 s smelting inntil test | Gir tidlig men begrenset valg mellom Pip, forskning og hage; motvirker at alt åpnes på én tur | Fortsettelse må være synlig og nåbar uten research/robot/probe; test ekstrabygg |
| F5: Test kultivator 20 s mot 60 s per porsjon, fortsatt 2 start/4 cap/5 W | Ved 60 s er produksjon fortsatt raskere enn seks porsjoner per dag; hagemat får mer betydning uten straff | A/B-test i separat eksperiment; matmangel aldri blokkerer arbeid |
| F6: Behold foreløpig +10/+5 %, 60 min; ikke gi bonus til restaurering, flyging eller industrimaskiner ennå | Mild belønning, unngå skjult tidsendring på portens baseline | Mål faktisk produktiv tidsandel; vurder eventuelt 90 min separat etter måling |

F1/F4/F6 er forslag om å beholde testbalansen, ikke godkjenning av tallene.
F3 er et kapasitetsforslag, ikke ferdig design; ingen ny lagerressurs eller
ny inventarmodell innføres her. Dersom kapasitet blir full, må leveranser
vente på reell plass, ikke forsvinne. Ved import av overfylt eldre lager:
behold innhold, blokker nye uttak inn i lager til kapasitet er ledig,
ikke slett eller avvis gyldig eldre save uten migreringsplan.

**FORSLAG til observasjonsvinduer**, målt fra kontrollert ny start 07:00,
åpen fane, normal hastighet, aktiv spiller, ingen debug:

| Milepæl | Mål for første playtest | Hva måles |
| --- | --- | --- |
| Cargo Hold + scrap | 30–60 s | Tid til første synlige gevinst |
| Begge scrap-rom | 1–3 min | Gangtid, reservasjoner, forstår rommeny |
| Kiste + Workshop | 3–6 min | Reise, første smelting, første nybyggsmulighet |
| Pip, ved prioritert rute | 5–10 min | Faktisk transportgevinst og ekstra ore |
| Neste malmkilde | Før siste tidlige ore brukes | Om radarsynlighet/feedback forhindrer myk stopp |

Dette er hypoteser for testing, ikke målte tider eller tidsfrister for spiller.
Skill aktiv beslutningstid, faktisk arbeidsfremdrift, maskintid, reise,
planlagte pauser og tom venting. Registrer første forsøk og gjenopptak.
Ikke tving spilleren til å velge tidlig, og ikke innfør sultstraff.
Eldre 20-minutters XP-start i skill trees v0.2 er konseptmål; ikke legg XP-
oppskrifter eller nivåkrav inn i 42d/42e-baseline.

## 7. Deadlock-sjekk og testbare scenarier

| ID | Scenario / reproduksjon | Forventet resultat / observasjon |
| --- | --- | --- |
| E01 | Ny home-v4, tomt industrilager, ingen kiste eller PC-oppgradering | Cargo Hold bestilles i rommeny; 10 s faktisk arbeid; startmaskiner forblir låst |
| E02 | Hent scrap etter åpning, gjenta handling, save/load | Nøyaktig 5 scrap én gang; recoveredScrap lagres; ingen ore/bar |
| E03 | Kø Smelter/Collection i begge rekkefølger før kiste | 3+2 reservert; 0 tilgjengelig; begge når lager og arbeidssted uten coffinFound |
| E04 | Avbestill før/etter fysisk uttak; last midt i gang og arbeid | Før uttak frigjøres reservasjon, etter uttak avvises cancel; ingen dobbel withdrawal/deposit |
| E05 | Work PC L1 med tre køplasser; legg inn vedlikehold og romordre, forsøk fjerde | Avvisning tydelig; mulig å frigjøre kø før henting; ingen PC-oppgradering nødvendig |
| E06 | Berg Svale før og etter de to scrap-rommene; dobbel salvage og reload | Én unik kiste, null ore fra Svale; ingen Airlock eller nybyggkrav i prototype |
| E07 | Mine før/etter Collection og kiste; stopp kurs, panel av/på | Riktig gate; ingen ore før 8 s fullføring; stock minker én gang per deposit; avbrutt mining kan startes igjen |
| E08 | Smelt første ore, avbryt transport, steng/gjenåpne dør, save/load | Bar ikke tilgjengelig før fysisk levering; reservasjon og transport gjenopptas |
| E09 | Bruk første åtte ore på Pip-rute eller forskning, bruk også på nybygg | Budsjett som §4; flere ikke-planetkilder mulig; ingen låst Probe Bay nødvendig |
| E10 | Kollider med ovnsskade, panel av, lukk dører, senere reparer/åpne | Ingen materialtap; 8 s ovnreparasjon mulig uten jern; reell rute gjenopptas |
| E11 | Måltider med 2/1/0 porsjoner, både typer, blokkert kjøleskap | Nåbar hagemat først; kultivert fallback; Ellie først; Callum senere mulig; ingen straff ved null |
| E12 | Høst og steng kjøleskap; fullt lager / holdte porsjoner | Ikke høst mer enn kapasitet; mat først tilgjengelig etter fysisk ankomst; avbrudd mister/dupliserer ikke mat |
| E13 | Avbryt måltid under matuttak/spising, ved klokkeslutt eller manuell flyging | Holdt mat tilbake, ingen bonus før ferdig spising; reserveplass beholdes; arbeid gjenopptas |
| E14 | Smelting og mining samtidig, kulturtray ikke full; pause mining | 60+40 W → kultur pause; når rest ≥5 W fortsetter timer; ingen dobbel produksjon |
| E15 | Save/load under måltid, etter bonus, nær midnatt og ved debug-klokkehopp | Forbruk akkurat én gang per spiller/vindu/dag; bonusutløp bevares; ingen reset ved klokkehopp |
| E16 | Samme save i separate stabile/eksperimentelle slots | Ingen forurensing av 42d; eksport før testing; faktisk IndexedDB/tofanelås separat QA |
| E17 | Låste rom og alle starterstations; tre romrestaureringer parallelt med mat/søvn | Ingen passering gjennom låst rom; gangvei til korridor og lager; korrekt arbeid og visuelt state etter fullføring |
| E18 | Første 43a/43b-rute uten prototype direkte deposit | Test §8 bootstrap; første malm, første Airlock og kiste må nås uten sirkulært krav |

Alle E01–E18 er **foreslåtte testscenarier, ikke utførte tester**.
E01–E04 og E06 overlapper historisk 42d-rapport, men må kjøres på porten.
E11–E16 krever ekte actor/scene/save-test, ikke bare mock-journeys.

Statiske risikoer:

- Exact-fit scrap: ingen annen scrap-kilde observert. Ny kostnad eller tapt
  reservasjon kan stoppe begge kritiske rom; aldri bruk ekstra scrap i fase 4.
- Midlertidig lager: teknisk samme coffin-station før/etter funn. Endrer man
  station-ID/gate uten migrering, får man en kunstig sperre på scrap-henting.
- Kø og ruter: tre delte manuelle plasser, blokkerte jobber og byggeordrer kan
  skape myk stopp. Spilleren må kunne frigjøre ordre før uttak, åpne dør,
  gjenoppta eller fullføre aktiv last. Test særlig alle plasser fylt av
  ventende arbeid og en blokkert destinasjon; ikke anta at scheduler garanterer liveness.
- Nøyaktig 8 ore i startfeltet er ikke nok til alle rom. Senere kilder finnes
  i runtime, men synlighet og fysisk reise må QA-verifiseres fra ny start.
- Mat kan vente på strøm og høyere prioritert arbeid uten å hindre øvrig
  progresjon. Holdte porsjoner, faktisk oppmøte og tidsvinduer må testes.
- Teknologi og fysisk utvinning er ikke implementert; ikke innfør krav fra
  eldre designkataloger før de har uavhengige inngangsressurser.

Konklusjon for 42d/42e: ingen påvist økonomisk syklus i den statiske normale
bootstrap-ruten; reell rute- og scheduler-liveness, save/load og UX er åpne.

## 8. Avhengigheter før 43a–c (kun analyse)

Behold stegnummer i Arbeidsplan/PHASE-4. Ingen kode eller ny prioritering her.

| Steg | Avhengigheter / risiko | Akseptanse før senere implementasjon |
| --- | --- | --- |
| 43a Asteroider | Collection Room, fungerende utstyr, strøm, finite fragment-/mellomlager, fysisk transport | Ingen direkte ore til coffin fra mine-knapp; full buffer stopper innsamling; første kanon/magnet må kunne aktiveres før den krever egen malm |
| 43b Vrak | Drakt, Airlock, sikkerhetskabel, fysisk EVA, unik kiste og loggfunn, retur/levering | Ingen fremdrift under EVA, mulig retur uten ny ressurs, behold unik Svale-kiste og #6 lore; ikke krev kiste før første EVA |
| 43c Planeter | Probe Bay, relevant teknologi, stabil bane, gulvluke/trykkutjevning, personell eller kompatibel mining-droid, kapasitet | Teknologi må kunne opptjenes uten planetmalm; retur/lossing/save av oppdrag; ingen direkte deposit, ingen tidlig planetplikt |

**Kritisk overgangsproblem:** Dersom første Svale-recovery endres til fysisk
EVA, krever den Airlock. Dagens Airlock koster 1 bar og krever Smelter. Dagens
smelting og mining krever coffinFound. Da får vi:

    Airlock → første EVA → Coffin → mining/smelting → ironBar → Airlock

I tillegg kan en kanon/magnet som koster ironBar før første malm skape samme
problem selv med Airlock. Disse syklusene er betingede, ikke til stede i dagens
direkte prototype. Må løses før prototypehandlingene tas bort.

**FORSLAG, anbefalt for review:** Behold fase 4 uendret. Når 43b-bootstrapping
spesifiseres, vurder én ekstra garantert onboard scrap (6 totalt) og Airlock
til 1 scrap i stedet for 1 bar, med Cargo Hold som direkte krav. Da er
5 fortsatt øremerket Smelter/Collection; fysisk første EVA blir uavhengig av
coffin/ore og kan hente den unike kisten. Sørg samtidig for en uavhengig tidlig
jernkilde: eksempel fysisk salvage av et etterfølgende tilgjengelig vrak
etter kistefunnet, eller forhåndsmontert scrap-reparerbar første kanon/magnet.
Hvis første utstyr trenger mer enn senere vraks 2 ore, må budsjett eller
garantert alternativ tilpasses før oppskriften godkjennes.
Eksakte komponentkostnader, utstyr, ekstra scrap og rekkefølge krever
bruker/Planner-godkjenning; ikke endre 42d/42e nå.

Alternativ: Behold dagens barpris på Airlock, men godkjenn uavhengig
pre-coffin ironOre fra onboard berging og tillat fysisk smelting fra
begrenset Cargo Hold før kiste. Dette krever endring av save-gate
(Storage not recovered), smeltegate og lagerflyt. Ikke skjul problemet
med gratis debug-malm eller ved å hoppe over fysisk EVA.

Ved godkjent ny bootstrap må eksisterende saves med recoveredScrap=true,
allerede åpnet Airlock eller reserverte/innhentede restaureringsmaterialer
migreres eksplisitt; eventuell ekstra scrap bare én gang og uten å
dobbelbelaste eksisterende ordre. Kontroller alle save-/lastetilstander
og at neste ubrukte ressurskilde kan nås uten selv å kreve produsert materiale.

## 9. Verifikasjon og handoff

Utført i denne oppgaven (faktisk, 11. desember 2026):

- Verifisert main-head og immutable recovery-commit via GitHub, lest de
  relevante runtime-modulene og dokumentene ovenfor.
- 11/11 statiske kilde-/regnskapskontroller: ti katalogposter inkl. Pip,
  acyklisk romgraf, nullstart og Cargo-root, scrapbudsjett 5, 14/15 barer,
  214/232 s arbeid, Svale uten ore, 8+2 ore utilstrekkelig, 8/12 s
  mining/smelting 1:1, strømrest 0 ved 60+40 W, og hage 7/120 s med auto av.
- 6/6 statiske 42e-kontroller: identisk katalogblob, måltidsvinduer/
  rekkefølge/faktorer, bonus ved ferdig spising og 5/60 s, holdt kapasitet
  og tilbakeføring, cargo-/schedule-guards, avgrensede bonusmottakere.
- 17/17 statiske kontroller bestått. De er kildeanker- og aritmetikkontroller
  i denne sesjonen, ikke kjørte spillsimuleringer eller en ny repo-testpakke.

Ikke kjørt: Node 24/npm ci, npm run verify, nye smoke-/browser-tester,
IndexedDB, tofanelås eller faktisk playtest. Isolert container kunne ikke
klone repoet (GitHub DNS utilgjengelig); innhold ble lest via GitHub-tilkobling.
Ingen programkode er endret. Historiske 91 kjernetester og 13 mock/patchtester
er ikke ferske testresultater. Actual eslint.config.mjs (inkl. eslint-plugin-vue),
.prettierrc.json, package.json, tsconfig.json og .editorconfig ble lest.
.eslintrc.cjs, .prettierrc.cjs, jsRules.md, vueRules.md, sqlRules.md og
O365DataObject.md finnes ikke på verifisert main; full regel-/lintgodkjenning
kan ikke hevdes. Ingen Vue, JS, SQL eller O365-kode lagt til.

Planner-review: godkjenn eller avvis F1–F6 og måleplan; avklar 43a/43b
bootstrap før fysisk utvinning. Developer #1/#8 porter observerte verdier
før endringer; QA #2 bruker scenariene som referanse for fase 4.
Behold #7 åpen til Planner har verifisert handoff. Ingen merge eller release.
