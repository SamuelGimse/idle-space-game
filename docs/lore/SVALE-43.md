# Svale — første vrak og Home Light (43)

Status: **Forslag til innholdsleveranse for #6; ikke godkjent implementasjon.**
Grunnlag: main ved `68d35b6a4099b053979e0daebe39252253000849`.
[Arbeidsplanen](../../Arbeidsplan.md) styrer prioritering. Fase 43-kode venter på fase 4-godkjenning.
Dette er en innholds- og persistenskontrakt for review, ikke en ny arbeidsplan eller et runtime-format.

## Gjeldende kanon og kildepresedens

| Emne | Behold | Kilde/status |
| --- | --- | --- |
| Familien | Callum Reid (32, P01, `crew01`) er eneste spillbare menneske; Ellie Reid (3) bor om bord fra start. Ingen annen menneskelig kontakt bekreftet. Ellie utfører ikke industriarbeid eller EVA. | [LLM-ENTRY](../../LLM-ENTRY.md), [familiedesign](../characters/Ellie-and-Callum.md), aktiv arbeidsplan. |
| Verden | Mennesker og andre samfunn forsvant til ulike tider. Årsaken til Stillheten, kistenes opphav, hvorfor Callum og Ellie er igjen, og Unas og Livs endelige skjebner er åpne. Maskinsvar og gamle stemmer er ikke livstegn. | [01](01_Etter_stillheten.md), [02](02_Folk_og_maskiner.md), [05](05_Post_til_tomme_hus.md); bevar mysteriet. |
| Første vrak | Svale er introduksjonsvraket i Nærleia med unik Black Hole Storage Coffin med ubegrenset materialkapasitet. Kisten er fysisk om bord, adskilt fra Cargo Hold. Last må fysisk leveres til riktig lager. | [04](04_Lyset_i_15.md), [fase 4](../PHASE-4.md), lore-README; behold etablert funn. |
| Restaurering | Cargo Hold kan restaureres uten materialer. Tidlig scrap og begrenset lagring skal fungere før kistefunnet; ikke gjør Airlock, Construction PC eller Smelter til en sirkulær forutsetning. | [Fase 4](../PHASE-4.md); eksakt økonomi og utstyr avklares med #7. |
| Historien | Svale tok med arkivet fra Kveldssida. Una Velde vokste opp ved lugar 14/15, ble bergingsleder og tok med den gjenskapte messingnøkkelen. Bergingslisten, arbeidsordre 611, dørtelefonen, privatnotatet og Home Light-tegningen beholdes. | [03](03_Atlas.md), [04](04_Lyset_i_15.md); eksisterende lore-utkast, ikke ny godkjenning av alle detaljer. |
| Senere reise | Svale og Livs postskip kommer i tillegg til V01–V30. A01–A12 og E01–E06 fra feltboka beholdes; Bikkjevakt V11 og Restplass V13 utløser Under stolen i begge rekkefølger. | [05](05_Post_til_tomme_hus.md), [06](06_Forlatte_skip.md), [07](07_Moeter_i_moerket.md), [README](README.md); eksisterende forslag. |
| Eldre premiss | «Ett kjent menneske» i 01/README og 14 valgbare astronauter i 08 er historisk referanse, ikke gjeldende spillpremiss. Callums bakgrunn som nattevakt i dokk fire, strikkingen og V01-reaksjonen beholdes. | [08](08_Den_siste_om_bord.md), [LLM-ENTRY](../../LLM-ENTRY.md); nyere familiedesign har forrang. |

Den eksisterende kistebeskrivelsen (1,28 m³ utvendig, 42,7 kg, anslått 2 400 000 år) beholdes som
**lore-utkast**, ikke bekreftet fysisk masse, oppskrift eller balanseringsverdi. Ikke trekk en konklusjon
om hvilken sivilisasjon som bygde den. Alle engelske formuleringer, ID-er og hendelseskoblinger nedenfor
er forslag til godkjenning; originale kapitler og familie-ID-er endres ikke.

## Spillerens første oppdagelse

1. På den første morgenen mottar Callum 43 svar. Ett er en kvinnestemme. Ellie er allerede om bord.
   Radaren lagrer et svakt repetert signal fra Svale, uten å love en overlevende. Kursvalg er frivillig.
2. Nær vraket ser spilleren avflasset blå maling og den løse luka som fullfører navnet SVALE.
   Inspeksjonen klassifiserer stemmen som automatisk bergingsmelding. Spilleren kan fly videre og
   senere returnere til samme koordinater. Ingen tidsfrist.
3. Ved berging frigjøres kisten. Callum, aldri Ellie, utfører eventuell EVA og fysisk levering.
   Spilleren kan undersøke vraket og lese signalet før utstyret er klart. Fase 43b avgjør sikker
   bergingsmekanikk, ikke denne teksten. Ingen nytt instant-salvage-system.
4. Når kisten faktisk er sikret om bord, lagres Svales bergingsarkiv. Materiallageret virker etter
   fysisk plassering; første leverte last får to strimler sølvteip til å løsne og avslører nøkkel 14.
   I tilfelle nøkkelen allerede er eksponert ved håndtering, registreres samme funn, aldri en kopi.
5. Spilleren leser historien i eget tempo. Bergingslisten, serviceopptaket, dørtelefonkopien og
   privatnotatet følger samme arkiv; ingen ekstratur eller forskningsflaskehals. Privatnotatet
   kobles til arbeidsordre 611 og bergingslederens notat. Home Light blir et valgfritt minne, ikke
   krav for hovedprogresjon.

## Engelsk innholdstabell

Alle rader har foreslått stabil ID, presis trigger og tekst. ID-er er ikke visningsnavn.
«Once» betyr én varig registrering per reise, ikke at teksten bare kan leses én gang. Varsel er
stille tekst/arkivindikator; avspilling og inspeksjon er på spillerens initiativ. Ingen automatisk
dialogruta over arbeid, navigasjon, søvn eller siste linje i Unas notat.

| ID | Trigger | Presentasjon / engelsk spilltekst |
| --- | --- | --- |
| `svale.signal` | Once: første registrerte Svale-signal etter oppstart, også under AUTO; mål-ID `wreck`. | **Weak distress signal** — “Repeated transmission. Source: Svale. Age unknown.” |
| `svale.broadcast` | Once: signal dekodet eller første gyldige nærinspeksjon; råsignalet forblir tilgjengelig. | **Svale · automated message** — “We accept copper, glass and whole doors. Please remove the nameplates yourselves. Last time we took an entire school class.” |
| `svale.inspect` | Once: spiller åpner inspeksjon innenfor gyldig rekkevidde. | **Hull inspection** — “Flaking blue paint. The last letter is on a loose hatch. No human contact confirmed.” |
| `svale.coffinLocated` | Once: fysisk funn identifisert under inspeksjon/berging; ikke en tildeling. | **Unidentified storage unit** — “Two strips of silver tape. No dust on the black casing.” |
| `svale.coffinRecovered` | Once: autoritativ fysisk overføring/innfesting fullført; kisten blir tilgjengelig. | **Black Hole Storage Coffin** — “Internal volume exceeds measuring range. Storage available.” |
| `svale.coffinScan` | Once: kisten undersøkt etter sikring; ingen krav om forskningsnivå. | **Scan record** — “External volume: 1.28 m³. Mass: 42.7 kg. Estimated age: 2,400,000 years. Internal volume: beyond measuring range.” |
| `svale.archiveRecovered` | Once: samme autoritative arkivleveranse som kistefunnet (eller allerede gyldig berget Svale ved migrering). | **Recovered archive** — “Salvage records from Kveldssida. Four documents available.” |
| `svale.key14` | Once: første faktisk leverte last i kisten eller fysisk inspeksjon som løsner teipen; krever sikret kiste. | **Brass key · 14** — “A blue thread, a plastic tag and two teeth. One tooth was filed by hand. On the back: ‘Don't melt this one again.’” |
| `svale.log.manifest` | Once: bergingsarkiv tilgjengelig; markér separat som lest ved spillerens åpning. | **Salvage manifest** — “Kveldssida. Red bicycle, front wheel missing — in tow, for the workshop. Jar of milk teeth — with me, for the parents in 31. Key from 14 — outside, for Una.” |
| `svale.log.unaRule` | Once: samme bergingsarkiv; eget leseflagg. | **U. Velde · salvage lead** — “Use what's inside. What is attached outside belongs to someone. Even if you know exactly how many grams of brass it contains.” |
| `svale.log.floor611` | Once: samme bergingsarkiv; eget leseflagg. | **Work order 611 · S. Ali** — “Room 16 reports light in the corridor during night shift. Found a homemade switch inside 14. Wire runs beneath both thresholds to a bulb near the floor in 15. Moved it three centimetres inward. Everyone satisfied. Listed as an emergency light so it can stay.” |
| `svale.log.intercom` | Once: intakt kopi i bergingsarkivet. Valgfri senere restaurering av servicekopi gir samme ID. | **Intercom 14/15 · light test** — “Can you see it now, Una?” / “Yes.” / “And now?” / “Now you're at work.” / “And now?” / “Now you're home.” / “Shall I make it switch on when the shift ends?” / “Dad, you're never done when the shift ends.” [Keys rattle. A door opens. Bare footsteps; the last two are heard on both microphones.] |
| `svale.log.lastDay` | Once: arkivet er tilgjengelig; privatnotatet kan leses når arbeidsordre 611 og Una-notatet er åpnet, uansett rekkefølge. | **Una Velde · private note · 31 years after work order 611** — “I was given the job of taking our block apart. Strange to lift the whole corridor with one arm of the crane. I remembered it being much longer. We melted the first key with seventy-four kilos of door fittings. I was so angry the others went to lunch. We found its imprint in the glue under the switch. We cast another from some of the brass and filed one tooth down. Tried it before we cut the power. I crossed the corridor one last time.” |
| `svale.homeLightBlueprint` | Once: privatnotatet tilgjengelig og spilleren åpner den vedlagte tegningen; ikke automatisk bygging. | **Home Light · drawing** — “A switch at one door. A little light somewhere else. So someone knows you're home.” |
| `svale.reaction` | Once: Callum leser privatnotatet; tekst i frivillig skipslogg, ikke avbrytende replikk. | **Callum · ship log** — “She took the key with her.” |

Arkivets fire dokumenter er bergingslisten (inkludert Una-notatet), arbeidsordre 611, dørtelefonen og
privatnotatet (inkludert tegning). Vedlegg har egne ID-er, ikke nye fysisk dupliserte gjenstander.
Den originale tegningen med to dører mot hverandre, 14 og 15 uten nøkkelhull, følger manifestet.
Servicebildet viser blå limmasse, spor og hakk som passer nøkkelen. Behold disse visuelle ledetrådene
selv om kun tekst kan vises først. Mysteriet handler om en håndlaget lysbryter, ikke en nøkkel til et
låst rom eller et krav om å finne Una. Nøkkelen blir liggende ved kisten, adskilt fra råvarelageret;
den smeltes ikke om, og er ikke en forbruksvare.

## Home Light og familieliv

Behold den opprinnelige funksjonen i [kapittel 04](04_Lyset_i_15.md): kobber og glass, veggmontert
bryter i ett valgt rom, varm lav stripe på ledig vegg i et annet. Lyset følger Callum, ikke roboter
eller Ellie. Ingen gangvei, dør eller brukspunkt blokkeres. Koblingen følger rommets stabile ID når
rom flyttes. Kostnad, verktøy, oppskrift og strømregel (originalt ingen løpende kostnad) er eksisterende
lore-forslag til #7/Planner, ikke godkjente modellverdier. Spilleren velger om og hvor lyset monteres.

Foreslått merket tekst ved første vellykkede montering: **Home Light** — “Linked to this room.”
Bruk den eksisterende familiedesignens [E10 og T19](../characters/FamilyEvents.en.json), uten nye
familie-ID-er: når lyset er koblet til cockpit, Callum faktisk forlater den og lyset slukker ved
leggetid, løfter Ellie dyna i E10 (10 s), eller tar imot hånda hans i T19 (14 s) hvis begge er
tilgjengelige. T19 faller tilbake til E10; de er alternative hendelser, maksimum én per dag iht.
familiedesignet. Første visning kan registreres i arkivet med foreslått `svale.homeLightMoment` når
en av scenene faktisk fullføres. Ingen belønning, ingen dialogplikt, ingen ny aktivitet under EVA.
Disse scenene er valgfrie; hvis de ikke passer, får spilleren beholde lyset og reise videre.

## Persistenskontrakt (forslag, ikke ny implementasjon)

- Bruk eksisterende vedvarende mål-ID `wreck` for Svale, ikke et nytt prosedyregenerert vrak eller
  en ID basert på navn/koordinat. Dagens [universe.ts](../../src/sim/universe.ts) definerer allerede
  `wreck` som Svale, stock 1; `UniverseSave` har oppdagelser og utvunnet mengde.
- [ExplorationSave](../../src/sim/exploration.ts) har `expedition`, `coffinFound` og valgfri
  `wreckSalvaged`. Samme flagg finnes i [42d recovery](https://github.com/SamuelGimse/idle-space-game/blob/b4b6d39b8fcf6405b69130b47c94646b3599dcac/recovery/42d/sim/exploration.mjs).
  De er autoritative for eksisterende lager/uttak, men de forteller ikke hvilke loggtekster som er lest.
  42d har direkte salvage-prototype; 43b skal erstatte den med fysisk overføring, ikke kopiere
  prototypeknappen som ny mekanikk.
- Registrer innholds-ID-er per save/reise; separat mengde for tilgjengelig, lest og eventuelt
  vist varsel. Oppdagelse er ikke det samme som lest eller berget. Et leste-notat kan åpnes igjen.
  Lagring av oppdaget koordinat skal overleve sektorbytte og save/load.
- Tilgjengeliggjøring av kiste, nøkkel og arkiv er idempotent. Avbrutt jobb beholder eventuell fysisk
  last og fremdrift i eksisterende ordremodell. Før autoritativ levering: ingen ny kiste eller
  arkivbelønning. Ved commit av leveransen: oppdater autoritativ lager-/oppdragstilstand og
  innholdstilstand i samme lagringsrevisjon. Ikke gi belønninger fra en UI-visning eller en
  load-handler. Ingen tilfeldige event-ID-er, realtid eller ekstra RNG-trekk for å dekode teksten.
- Migrering: `expedition && coffinFound && wreckSalvaged` (eller den eksisterende validerte
  fallbacken for manglende `wreckSalvaged`) dokumenterer allerede berget Svale. Gjør tekstarkivet
  lesbart retrospektivt uten å gi en ekstra kiste, materialer, ny nøkkel som ressurs eller
  automatiske varsler. Ukjent lesestatus blir ulest, ikke konstruert dialoghistorikk.
  `coffinFound` alene i en eldre ikke-ekspedisjons-/test-save er ikke bevis på Svale-berging.
  Behold lageret; Planner/Developer må avklare om Svale kan inspiseres for arkiv alene i slike saves.
  Manglende lore-data i øvrige eldre saves gir tom ny lore-tilstand, aldri nullstilling av inventar.
- Vis kun faktisk registrerte fakta. Ingen fiktiv live-sensorverdi, alarm, ny ressurs eller
  menneskelig overlevende. Kistens måledata er arkivtekst fra lore-utkastet.
- Avspilling av eldre stemmeopptak er frivillig; teksttranskripsjon er tilstrekkelig. Gjenbruk
  eksisterende radar-/lydpolicy der relevant, uten nye lydkrav eller tvungen musikk.
- Familiehendelser bruker eksisterende separate tilfeldighetsstrøm og faktiske reservasjons-/
  tilgjengelighetskrav. Lagring midt i E10/T19 følger eksisterende familiepersistens; registrer
  `svale.homeLightMoment` kun ved fullføring. Ikke gjenbruk feltbokas E01–E06 som familie-ID-er.

## Review og avklaringer

| Beslutning | Anbefalt forslag | Eier |
| --- | --- | --- |
| 43 vs 43b | Lever signal, arkiv og tekster etter fase 4. Fysisk bergingscommit eies av 43b. Ingen ny direkte ressursbelønning. | Planner / Developer |
| Tidlig lagring og scrap | Cargo Hold først, arbeid uten materialkostnad; begrenset lager og scrap før Svale. Kisten erstatter ikke Cargo Hold eller fysisk transport. Avklar konkret rute til reparert Airlock og kiste uten sirkulære krav. | Game Design #7 / Planner |
| Kisten | Behold unik ubegrenset lagring som designkrav. Godkjenn arkivets mål, masse og alder som flavor; ikke innfør nytt massetall i simuleringen. | Game Design / Planner |
| Nøkkel og Home Light | Én vedvarende minnegjenstand; optional vegglys, oppskrift og strømverdi må godkjennes. | Game Design / Planner |
| Legacy | Godkjenn retrospektiv arkivtilgjengelighet og håndtering av saves med kiste fra teststart uten Svale-funn. | Planner / QA / Developer |
| Tekst og familie | Godkjenn engelske formuleringer og nye svale-ID-er; gjenbruk E10/T19. | Planner / Animation |

## Akseptansescenarioer for senere implementasjon

| Scenario | Forventet resultat |
| --- | --- |
| Signal under AUTO, save/load før inspeksjon | Samme mål og signal-ID; ingen duplisert arkivrad eller avbrytelse. |
| Avbryt ved inspeksjon, dra videre, kom tilbake | Samme Svale; samme innhold; ingen tidsfrist. |
| Berging/levering avbrutt før commit, reload | Last og jobbfremdrift beholdes; ingen ekstra lager, nøkkel, arkiv eller materialer. |
| Fullfør levering, reload gjentatte ganger | Kiste og Svale-uttak én gang; arkiv én gang; eksisterende lager og køer intakte. |
| Første last / nøkkelinspeksjon i begge rekkefølger | Samme `svale.key14`, ikke to nøkler eller ekstra messing. |
| Les intercom før manifest og arbeidsordre | Ingen blokkering av intercom; privatnotatet blir lesbart etter begge relevante leseflagg; tegning låses opp én gang. |
| Hopp over hele historien | Hovedprogresjon mulig uten privatnotat, lyset eller familiehendelse. |
| Svale allerede berget i 42c/42d/42e-save | Tekstarkiv kan migreres; ingen ekstra kiste/ressurser, originalt lager bevares; leseflagg ikke oppdiktet. |
| Test-save med kiste uten ekspedisjon | Ikke retroaktivt hevde at Svale ble berget; lageret beholdes. |
| Home Light koblet til cockpit; Ellie sover eller Callum i arbeid | Ingen tvangsscene; lys følger Callums faktiske rom. E10/T19 kun når krav er oppfylt. |
| Reload midt i E10/T19 eller etter fullført scene | Varig første minne kun ved fullføring; eksisterende dagsgrenser og reservasjoner bevares. |
| V11 før V13 og omvendt | Under stolen tilgjengelig én gang; ingen kollisjon med Svale eller familie-ID-er. |

## Leveransegrense

Bare denne innholdsspesifikasjonen er ny. Kapittel 01–08, eksisterende familieinnhold,
runtime, publiserte bygg, roadmap og balansering er uendret. Kildene og de engelske tekstene er
gjennomgått som innhold, ikke spilltestet. Akseptansescenarioene er testkrav for en senere
implementasjon, ikke rapport om beståtte tester. Ingen fase 43-kode før fase 4 er godkjent.
