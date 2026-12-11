# Idle Space Game · Grafikkpakke 2.1

**Hent [Idle-Space-Art-v2.1.zip](Idle-Space-Art-v2.1.zip) fra prosjektmappen Idle Space Game.** Spillet har én spillbar person, Callum. Ellie er datteren hans og har egne aktiviteter. Følg siste arbeidsplan og det gjeldende kartet. Den gamle figurmenyen er historisk referanse.

## Start i kodechatten

> Åpne Idle-Space-Art-v2.1.zip og les KODECHAT-PIXELART.md. Bruk src/assets/idleSpace/sprites.json for ID-er og anker, garden.json for planter og src/render/idleSpaceArt.ts for å tegne. Behold bevegelse, dører, lys og lagrede data fra spillets gjeldende versjon. I steg 09 bruker kjøkkenet drawGalleyPlot på 1 × 2 ruter. drawElliePlot er for en bred variant på 2 × 1. Sjekk referanseendringen i integration/step09-garden.patch mot din versjon. Bruk engelsk i spillet og kjør npm run verify etter sammenslåing.

| Fil i pakken | Bruk |
| --- | --- |
| `src/assets/idleSpace/atlas.png` | Felles atlas med 1 910 forskjellige bilder. Les rektangler fra samme versjon av registeret. |
| `src/assets/idleSpace/sprites.json` | 2 155 ID-er. `file` er PNG-sti fra registeret. `rect` er x, y, bredde og høyde i atlaset. `anchor` regnes fra øvre venstre hjørne. |
| `src/assets/idleSpace/garden.json` | 25 trinn i to planløsninger, tre røtter per bed, 25 arter, tidsuavhengige plantestadier og hendelses-ID-er. |
| `src/render/idleSpaceArt.ts` | Vite-innlasting, oppslag, pikseltegning og egne funksjoner for begge hageformene. |
| `integration/step09-garden.patch` | Valgfri endring mot steg 09 versjon 1. Kobler bare den smale hagen til spillbildet og taklyset. |
| `catalog/coverage.json` | Alle 1 088 rader fra den eldre tegnelisten og status per rad. |
| `catalog/sequences.json` | Rekkefølge for gange, dører, partikler, skjermer og effektlag. |
| `preview/` | Interaktiv katalog, testversjon av steg 09 og forstørrede eksempler. |

### Spilleklar innlasting

1. Kopier `src/assets/idleSpace/` og `src/render/idleSpaceArt.ts` inn i prosjektet. Behold spillets eksisterende `src/assets/sprites.json`. Den nye filen med samme navn ligger én mappe dypere.
2. Last atlaset én gang med `loadIdleSpaceArt()`. Tegn med `drawSprite(ctx, id, anchorX, anchorY)` i hele verdenspiksler. `drawSprite` bruker bare grunnbildet. Bruk `spriteById(id).emit` for å finne lyslag, og tegn laget på samme anker hvis maskinen har strøm. Lys på omgivelsene må fortsatt beregnes av lysmotoren. Lysfeltet `lightPoint` er et forslag i lokale piksler, basert på det lysende området eller et kjent festepunkt.
3. Bruk kodeendringen i `integration/` mot den oppgitte versjonen. På nyere kode sammenlignes de fire berørte filene mot endringene i egen gren. Spillets eksisterende figurkode har ansvar for bevegelse. Unngå å tegne både den gamle urtepotta og det nye bedet.
4. Kontroller at `npm run verify` består og at Callum kommer frem til «Check plants». I testkopien var det 23 steg fra start. `T` styrer taklys og det tilkoblede vekstlyset. Katalogen er en separat forhåndsvisning der alle nivåer og arter kan byttes.

## Startskipet og drivhuset

**Fast ved ny spillstart.** Ellies lille kjøkkenhage følger med startskipet, uten forskning, bygging eller kjøp. Den står i byssa fra første bilde. Bruk `garden.json` → `starter`. Et lavt bed på nivå 1 viser én solsikkespire i den bakerste boksen. De to ledige plassene gir Ellie rom til å så familiens første tomat. Solsikken er et visuelt forslag. Behold familiens tomathendelser E22–E26, T11–T13. Behold kjøkkenhagen også når drivhuset kommer.

**Dyrkerommet er en senere utvidelse.** Spilleren kan bygge et eget drivhus med gjennomsiktige glassvegger. I eksemplet har rommet 6 × 4 gulvruter, tre plantekasser og en dør i sør. Alle 60 glassmodulene ligger i `glass/`. Fem materialnivåer gir to varianter per retning og fire skrå hjørner per nivå. La skroget være mørkt og slitt med kobber langs glassets innfesting. Et vindu mot skipets innside viser naborommet. La stjerner og planeter skinne gjennom der ytterveggen vender ut i verdensrommet.

- Se `garden.json` → `greenhouse` for målene. På utsiden av gulvet bygges nordveggen av felter på 16 × 40, sidene av 24 × 16 og sørveggen av 16 × 20. De to øvre hjørnene er 24 × 40 og de nedre 24 × 20. `Rib` angir et felt med bæring. Tegn utsyn, glass, gulv og så møbler. Bruk separate kollisjonsfelt for bevegelse og lys. Ingen kan gå gjennom glasset. Glasset slipper lys gjennom, mens stolper og karm skjermer.
- Den frittstående drivhusprøven har gulv fra (32, 52) i et 160 × 144-bilde. Midtkassen ligger på rute (2, 1), med fotpunkt (80, 84). Øvrige kasser er på (0, 0) og (4, 0). Et trinn ved døra gir fri vei til midtkassen. `preview/Greenhouse.png` viser eksempelet. Dette rommet er foreløpig en grafikkprøve. Det er ikke med i de sju startrommene.
- `T` styrer taklyset i steg 09. Vekstlyset tennes sammen med dette på trinn med montert lampe. Nivå 1 har ingen egen lampe. De første vekstlysene finnes på nivå 10, deretter fra 13 til 25.

## Ellies lille hage

| Byggetrinn | Utseende | Kjennetegn |
| --- | --- | --- |
| 01–05 | Gjenbruk | Skjeve hermetikkbokser, skraprenne, ståltråd og dryppflaske |
| 06–10 | Trekasse | Veke, vanntank, messingrør og første vekstlys |
| 11–15 | Vannkar | To magasiner, måler og lysbøyle |
| 16–20 | Minidrivhus | Drypphette, dyser, skjerm og oppsamling av kondens |
| 21–25 | Aeroponikk | Synlige røtter, sensorer, lysbue og Ellies gylne stjerne |

Konstruksjonen har 25 visuelle nivåer. Planten vokser uavhengig av konstruksjonen. Behold de tre individuelle planteplassene når nivået endres. Morgenvekst, oppskrifter, kostnader, besøk og lagring gjenstår i simuleringen. I startskipet er nivå 1 montert fra første stund. Katalogen viser også et større drivhus på et senere trinn.

| Variant | Gulvruter | Bilde | Bunnanker | Plantefester i bildet |
| --- | --- | --- | --- | --- |
| Kjøkken i steg 09 | 1 × 2 | 16 × 48 | 8, 48 | (8, 19), (8, 30), (8, 41) bakfra og frem |
| Bred kasse | 2 × 1 | 32 × 38 | 16, 38 | (6, 28), (16, 28), (26, 28) fra venstre |

I steg 09 ligger `garden` på (13, 14) og (13, 15). Ellie har (14, 14). Callum kommer til (13, 13) og ser sørover. Beregn bildefestet med `position(garden)` pluss (8, 32). I dette kartet gir det (304, 272). Figuren står på gulvet selv om deler av utstyret tegnes høyere. Den lille varianten er tegnet separat. Hold passasjen og klikkflaten uendret.

**Vekst.** `plantingAt(species, stageIndex)` velger et stadium fra 0 til 3. En tom plass er `null`. Blomster bruker seed, sprout, bud, bloom. Matplanter bruker seed, sprout, blossom, ripe. Tomaten følger familieplanen. E22 planter, E23 eller T11 vanner. Vannet jord går ett steg frem neste morgen. Tørr jord venter. E24 måler og E25 pensler blomsten. E26 eller T12 plukker én gang. T13 deler tomaten. Familieplanten gir ingen lagervare. Ellie mottar ingen arbeidsordrer.

**Lag.** Tegn lysbøylen bak kassen, deretter selve bedet, våt jord, lysende detaljer og planter. Funksjonene gjør dette og returnerer lysdata når en påslått lampe er montert. Kassen med 32 × 22 piksler beholder nedre feste under den høyere bøylen. `gardenL1` til `gardenL5` er den generelle vekstkassen fra v2.0. Ellies 25 nivåer har egne ID-er med to sifre. Ikke la de to tellerne overskrive hverandre.

## Andre sprites

- **Figurer.** Callum og Ellie følger rutenettet i steg 09. `crew01WalkSheet` er eksportert fra spillets egen figurkode i fire rader på fire bilder. Hver celle er 24 × 32 med anker (12, 32). De to nøytrale stegene er bevisst like. `crew01Coffee` og Ellies ekstra antrekk kommer fra familiens tidligere statiske prøve. Studien med dobbelt antall piksler ligger separat i `reference/`.
- **Roboter.** Sju roller følger grafikk-ID-ene i robotkatalogen. Eksempelvis bruker `haulBotL3` transportrollen. Individnavn og personlige historier fra den andre katalogen er egne data. Hver tegning viser en grunnstilling.
- **Skrog.** Bruk `wallL1NLong` langs rette strekninger, `wallL1N` der det er skjøt. Bytt N med S, E eller W. `cornerL1NW` begynner 16 px utenfor gulvet i begge akser. Bruk `cornerL1InnerNW` ved innsving. Dør H ligger langs vannrett vegg, V langs loddrett. Tilstand 0 er lukket, 5 er åpen. La kollisjon, synlig åpning og lys følge samme dør.
- **Cockpit.** `cockpitL1Window` plasseres over dekket. Utsynet tegnes bak glasset. `cockpitL1` er en samlet interiørstudie. Bruk `cockpitL1Deck` sammen med separate møbler ved interaksjon. Fest `nosePatch` under glasset hvis en ny vindusramme mangler merket.
- **Drakt og rom.** Plasser sekk bak figur, deretter drakt og hjelm. Tegn `planetRingBack` bak `planetGas`, og `planetRingFront` foran. Sentrer planetlag. Stjernefeltet, A og B er tre dybdelag.
- **Ressurser.** Lagerikon er 16 × 16. Filene med `Hand` er egne bilder på 8 × 8 til håndlast. Unngå å krympe lagerikonet i motoren.

## Status og avgrensning

Alle 71 familier har grunnbilder fra L1 til L5. Av 1 088 katalograder er 766 dekket av et grunnbilde eller ark, 242 står igjen, og 80 tilhører tidligere referanser eller figurvalg. Et grunnbilde dekker ikke automatisk alle bevegelser i raden. Katalogen har 453 særskilte lyslag med endelsen `Emit`. Flere nøkler deler samme piksler, blant annet frø, dørvarianter og gjenbrukt lys. Se feltet `samePixelsAs`.

Gjenstående arbeid omfatter særlig aktiviteter, personlige bevegelser, vrak, funn, fremmed liv og scener fra historien. Budsjett, spillbalanse og oppgraderingslogikk er åpne. Katalogens tre rom er egne komposisjoner. I den spillbare HTML-filen ser du den faktiske plasseringen i byssa. Spillprøven beholder de sju rommene fra steg 09. Ingen av dem endrer den aktive spillversjonen automatisk.
