# Idle Space Game · Spriteguide

**Versjon 2.0 · 10. desember 2026**  
[Designguide](DESIGNGUIDE.md) · [Tegneliste](Tegneliste.md) · [Nivåkatalog](Nivakatalog.md) · [Oppstart](START-HER.md)

## 1. Mål for nye sprites

| Egenskap | Ny grafikk |
| --- | --- |
| Perspektiv | Fast trekvart ovenfra. Kvadratiske ruter, synlig topp og front. |
| Rute | 16 × 16 kildepiksler. X mot høyre, Y nedover. |
| Figur | 24 × 32 px per bilde. Anker (12, 32) ved føttene. |
| Utstyr | Egen bildestørrelse per objekt. Anker midt på nedre bildekant. |
| Bildeformat | PNG i RGBA med helt gjennomsiktig bakgrunn. Grunnbildene bruker alfa 0 eller 255. |
| Oppskalering | Nærmeste nabo ved 1×, 2× og 4×. Ved 4× blir ruten 64 × 64 og figurrammen 96 × 128. |

Bruk [tegnelista](Tegneliste.json) som oppslagsverk. `key` er oppgavens ID, `en` er engelsk visningsnavn, `tiles` beskriver gulvplass eller feste og `size` er foreslått størrelse på ett bilde. `states` kan kreve flere bilder, vinkler eller lag. Legg synlige spilltekster på engelsk i et eget tekstlag.

**Status.** «Referanse» er en eldre PNG. «Prøvetegnet» viser fem nivåer av den store ovnen, hver med grunnbilde og eget lyslag. «Planlagt» betyr at oppgaven gjenstår. Et rombilde viser hvordan flere deler kan se ut sammen. Det erstatter ikke eksport av delene.

**Filer i pakken.** [Manifestet](pixels/manifest.json) har rutenett, dører, feste og lysposisjoner. Stier i manifestet regnes fra mappen `pixels/`. Bruk grunnbilde og lyslag til ovnen. De ferdig belyste bildene i [pikselprøven](Idle-Space-Pixeltest.html) er til sammenligning. Stolen i [pilotSeatStudy.png](pixels/pilotSeatStudy.png) er en studie av form og størrelse.

## 2. Fra skisse til brukbart bilde

1. **Finn en nabo.** Åpne én eksisterende PNG med tilsvarende størrelse og funksjon. Sammenlign med [cockpiten](referanser/cockpitPixel.png) eller [smelterommet](referanser/smelterPixel.png) ved 1×. Et stort konseptbilde viser form og stemning. PNG-en avgjør hvor mye detalj det er plass til.
2. **Velg gulvplass.** Marker blokkerte ruter, bruksside, fri ståplass og figurens blikkretning. En stol kan ha et større bruksområde enn selve bildet. Hold disse målene adskilt.
3. **Bygg silhuetten.** Tegn store sammenhengende fargeflater med hard blyant på pikselrutenettet. Start med omtrent én piksel mørk ytterkant. Del deretter inn i topp, front og sokkel. Gjør ett kjennetegn tydelig ved 1×.
4. **Gi materialet karakter.** Bruk korte lyse kanter på slitt stål, varmere lapper på stoff og smale mørke skjøter. Unngå jevn støy, glattede konturer, hvite glorier og halvtransparente ytterkanter.
5. **Del opp bevegelse og lys.** Behold grunnformen i ett lag. Legg hånd, skuff, lokk eller vifte i et bevegelig lag. Hold skjermlys og glødende felt for seg. Tegn damp, støv og gnister som egne effekter.
6. **Eksporter og test.** Hold samme bilderektangel og anker gjennom alle tilstander. Slå av automatisk beskjæring av hver bilderute. Prøv bildet ved 1×, 2× og 4× med heltallsposisjoner. I Canvas 2D brukes `imageSmoothingEnabled = false` og i CSS `image-rendering: pixelated`.

## 3. Alle 14 figurene

Behold nummer, hårform, antrekk, hudtone og silhuett. Alle har hverdagsklær inne. Valget i steg 05 er kosmetisk. Den som velges, er den som vises om bord. [Figurvalg.png](referanser/Figurvalg.png) viser utseendet i menyen.

| Nr. | PNG uten endelse | Foreslått kobling til fortelling | Kjennetegn i stillbildet |
| --- | --- | --- | --- |
| 01 | `crew01` | P01 · Callum Reid | Lyst hår og skjegg, kremfarget strikkegenser, mørkt krus |
| 02 | `crew02` | P02 · Dante «Tank» Moretti | Kraftig bart, rustoransje snekkerbukse, mørk trøye |
| 03 | `crew03` | P03 · Juno Vega | Lang blond hestehale, lys krage, mørk jakke og okerbukse |
| 04 | `crew04` | P04 · Walter Finch | Rød lue, hvitt skjegg, mørk genser med stripe, lys kopp |
| 05 | `crew05` | P05 · Ivo Serrano | Langt mørkt hår, åpen olivengrønn skjorte, lappet kne |
| 06 | `crew06` | P06 · Kojo Mensah | Grått hår og skjegg, lys skjorte, seler og skiftenøkkel |
| 07 | `crew07` | P07 · Declan Hayes | Rødt skjegg, lav hestehale og rød rutete skjorte |
| 08 | `crew08` | P08 · Linh Tran | Mørkt hår, sennepsgul hettegenser og grå bukse |
| 09 | `crew09` | P09 · Harvey Doyle | Mørk caps, blå kjeledress og lys klut |
| 10 | `crew10` | P10 · Jun Park | Kort svart hår med sideskill, blågrønn jakke og lys krage |
| 11 | `crew11` | P11 · Cyrus Bell | Runde briller, hvitt skjegg, brun jakke og åpen bok |
| 12 | `crew12` | P12 · Amara Okoro | Mørk singlet, oransje dress rundt livet og grønn klokke |
| 13 | `crew13` | P13 · Samira Diallo | Høy krøllete hestehale, oransje hårbånd, olivengrønn drakt |
| 14 | `crew14` | P14 · Mei Lin | Svart bob, briller, rustrød genser og nettbrett |

**ID-er.** I steg 05 er `appearanceId` 1–14. I menyen brukes indeks 0–13. Nettleseren lagrer indeksen som tekst under `idle-space.astronaut` når lokal lagring er tilgjengelig. Behold innledende null i filnavn. Eksempel for figur 03 er listeindeks 2, `appearanceId` 3 og `crew03.png`. [figurregister.json](figurregister.json) knytter samme nummer til P03 i `Astronauter.nb.json` for samarbeid mellom chatter. Denne navnekoblingen er foreslått for dokumentasjonen. Spillet leser den ikke automatisk.

**Ved nye varianter.** Figur 03 er en blond kvinne med lang hestehale. Figur 10 er en kinesisk mann med kort, sideskilt hår. Figur 13 er en svart kvinne med høy, krøllete hestehale og hårbånd. Figur 14 er en asiatisk kvinne med bob og briller. Bruk personens faktiske referanse for ansikt og positur.

**Ved aktivitet.** Krus, verktøy, klut, bok og nettbrett sitter allerede i flere stillbilder. Tegn en versjon med tomme hender før en løs rekvisitt legges over. Behold riktig hånd og leseretning på asymmetriske detaljer. En kontroll av figur 01 med kaffekopp skal vise nøyaktig én kopp.

**To bildekilder.** I steg 05 bruker `src/render/crew.ts` egne utsnitt fra `src/assets/crew.webp`. Radene har ulik høyde. Lystesten bruker 14 separate PNG-er i 24 × 32. Det store figurarket egner seg som visuell referanse, og de separate PNG-ene gir riktig pikselmål for nye prøver.

## 4. Anker og koordinater

Ankeret er et punkt på **kanten**. Et 24 × 32-bilde har pikselrader 0–31. Y = 32 er grensen rett under siste rad. Et anker ved (12, 32) mellom støvlene holder fotfestet stabilt når håret endres.

For en gjenstand på rute (kolonne, rad) med gulvplass (bredde, høyde) regner du fra øverste venstre gulvrute i rommet. Bredde og høyde i de to første linjene måles i ruter.

```text
fotX = (kolonne + bredde / 2) × 16
fotY = (rad + høyde) × 16
venstre = gulv(fotX − ankerX)
topp = fotY − ankerY
lysX = venstre + lokaltLysX
lysY = topp + lokaltLysY
```

`gulv` betyr avrunding nedover. Legg rommets forskyvning til posisjonen én gang når du tegner på den samlede flaten. Et egnet fotpunkt for en stående figur er (kolonne × 16 + 8, rad × 16 + 13).

**Fire forskjellige felt.** Gulvplassen styrer hvilke ruter som er opptatt. Brukspunktet er der astronauten stopper. Klikkfeltet avgjør hva spilleren kan velge. Skyggefeltet beskriver hva som stanser lys. En flamme får gå utenfor alle fire. Lys og flammer skal ikke fange klikk.

### Cockpit · 7 × 5 gulvruter

[Original ved 1×](pixels/cockpit.png) · [Forstørret visning](referanser/cockpitPixel.png)

I den 176 × 160 px store prøven begynner gulvet ved (32, 60). Pulten og setet har hvert sitt anker. Den som skal sitte, går via sørdøra (3, 5) til (3, 3) og vender nordover.

| Felt | Ruter fra øvre venstre | Bilde | Lokalt anker | Anker på gulvet i px | Planlagt PNG-start i bildet |
| --- | --- | --- | --- | --- | --- |
| `flightConsoleL1`–`L5` | (2, 0), 3 × 1 | 48 × 22 | (24, 22) | (56, 16) | (64, 54) |
| `pilotSeatL1`–`L5` | (3, 1), 2 × 2 | 30 × 34 | (15, 34) | (64, 48) | (81, 74) |
| `flightSideLocker` med plante | (6, 1), 1 × 1 | 16 × 22 | (8, 22) | (104, 32) | (128, 70) |
| Stående astronaut | (3, 3), én ståplass | 24 × 32 | (12, 32) | (56, 61) | (76, 89) |

Tabellen viser mål for produksjon av separate bilder. I romstudien er astronauten ute på gulvet, og enkelte detaljer er tegnet direkte på plass. Den lille kista bruker (0, 1), én rute og feste ved (8, 32) på gulvet. Gjenbruk gjerne `loadCrate` med to mørke stropper. Ikke flytt den store lagerkisten inn her.

- **Vinduer.** Tegn `noseBeam` 112 × 32, `frontPane` 64 × 20 og begge sidevinduene på 20 × 22. Skill utsyn, refleks, list og stolpe. La `nosePatch` på 8 × 5 følge frontruta gjennom alle nivåer.
- **Kontrollpult.** Tegn skjermene avslått. Hold styregrep, skjermkurver og den gule huskelappen for seg. Lag visninger for manuell styring, autopilot og alarm.
- **Sittebevegelse.** Legg sitteflate bak kroppen, `pilotFront` foran overkroppen og hendene ved styregrepet. Vis tom stol, innstigning, styring og oppreisning. Hold matta i gulvlaget.
- **Flytting.** Vis åpent, halvveis og lukket vindusdeksel. Den gamle fronten får en tett overgang før den åpnes til neste seksjon.

### Smelterom · 5 × 5 gulvruter

[Original ved 1×](pixels/smelter.png) · [Forstørret visning](referanser/smelterPixel.png)

I bildet på 144 × 144 begynner gulvet ved (32, 44). Ovnen bruker 3 × 3 fra (1, 1). Alle fem modeller har samme anker (23, 48) på en flate på 46 × 48. Målt fra gulvet er festet (40, 64) og øvre venstre hjørne (17, 16). Hele bildet får derfor PNG-start (49, 60). La vestdøra ved (−1, 2) og ringen rundt ovnen være fri. Brukspunktet er (2, 4).

| Nivå | Grunnbilde | Lysende detaljer | Lys i PNG | Lys i rombildet (px) |
| --- | --- | --- | --- | --- |
| L1 | [furnaceL1.png](pixels/furnaceL1.png) | [furnaceL1Emit.png](pixels/furnaceL1Emit.png) | (18, 19) | (67, 79) |
| L2 | [furnaceL2.png](pixels/furnaceL2.png) | [furnaceL2Emit.png](pixels/furnaceL2Emit.png) | (21, 20) | (70, 80) |
| L3 | [furnaceL3.png](pixels/furnaceL3.png) | [furnaceL3Emit.png](pixels/furnaceL3Emit.png) | (23, 20) | (72, 80) |
| L4 | [furnaceL4.png](pixels/furnaceL4.png) | [furnaceL4Emit.png](pixels/furnaceL4Emit.png) | (23, 20) | (72, 80) |
| L5 | [furnaceL5.png](pixels/furnaceL5.png) | [furnaceL5Emit.png](pixels/furnaceL5Emit.png) | (23, 21) | (72, 81) |

![Fem prøvetegnede ovner med og uten lys](referanser/furnaces.png)

Tegn `Emit` på nøyaktig samme sted som grunnbildet. Bruk eget lysfelt for skinnet som faller på rommet. Kontroller særlig den skjeve åpningen på L1 når ovnen tennes. Prøvene viser av og på. Mating, tapping, nedkjøling og feil trenger fortsatt egne bevegelser eller tilstandslag.

Den mindre serien `microFurnaceL1`–`L5` har 30 × 32 px, foreslått anker (15, 32) og gulvplass 2 × 2 i et 4 × 5-rom. Tegn en egen silhuett og mål lysåpningen på nytt for hvert nivå.

## 5. Vegger, hjørner og dører

| Oppgave | Bilder som trengs |
| --- | --- |
| `wallL1`–`L5` | Rette segmenter på 16 × 16. Tegn bjelke og innerspor i nord, sør, øst og vest. Lag korte og lange løp. |
| `cornerL1`–`L5` | 32 × 32 per hjørnesko. Fire utvendige og fire innvendige retninger per nivå gir 40 kombinasjoner. |
| Overganger | Avslutning, T-kryss, helt kryss, delt innervegg, dobbel lask og skjøt mellom nivåer. |
| Detaljer | Ribbe, kabelfeste, slitasje, sveis og skjev naglet plate. Plasser dem som egne lag på utvalgte skjøter. |
| `doorL1`–`L5` | Én rute på 16 × 16. To akser med lukket, fire mellomsteg og åpen gir 60 bilder fordelt på fem nivåer. |
| `hatchWide` | 32 × 16 i vannrett vegg. Tegn også loddrett variant. Seks bilder per akse. |

Retningsradene som `convexNW` og `concaveSE` spesifiserer hva hver hjørnefamilie trenger. Bruk samme tegning der oversiktsrad og delrad beskriver samme del.

1. Fortsett mørk ytterhud, sammenhengende bjelke og innvendig spor gjennom hjørneskoen. Legg kobberlinja mellom klips på begge sider av knekken.
2. Sett samme hjørne mellom to rette felt. Kontroller at overgangen ikke får lyse hull, ekstra stolper eller en avkuttet ledning ved 1×.
3. Prøv innerhjørne ved en dør. Avslutt ledningen i festet bak karmen. Ikke la 32 × 32-bildet beslaglegge fire gangruter.
4. Se på samme skjøt med varmt romlys på én side og et mørkt rom på den andre. Bruk én sammenhengende lysblokkering i lukket stilling.

## 6. Animasjon som kan bygges videre på

**Finnes nå.** Én PNG per figur. Lystesten speiler figuren ved horisontal bevegelse og flytter bildet opptil én piksel opp eller ned. Steg 05 viser figurvalg og plassering. Ingen av dem har en komplett tegnet gangsyklus.

**Forslag til første prøve.** Tegn figur 03 i fire retninger i `crew03Walk.png`. Bruk en transparent bildeflate på 96 × 128, fire kolonner og fire rader uten mellomrom eller ytre marg. Hver celle er 24 × 32 med lokalt anker (12, 32). Behold samme grunnlinje. La hestehalen følge steget med litt etterslep.

| Rad fra 0 | Retning | Kolonne 0 | Kolonne 1 | Kolonne 2 | Kolonne 3 |
| --- | --- | --- | --- | --- | --- |
| 0 | Sør, mot oss | Hvile | Venstre fot fram | Samle | Høyre fot fram |
| 1 | Vest, venstre | Hvile | Venstre fot fram | Samle | Høyre fot fram |
| 2 | Øst, høyre | Hvile | Venstre fot fram | Samle | Høyre fot fram |
| 3 | Nord, fra oss | Hvile | Venstre fot fram | Samle | Høyre fot fram |

- Prøv rekkefølgen 1 → 2 → 3 → 0 med 125 ms per bilde. Juster mot tilbakelagt avstand så føttene ikke sklir. Stopp i kolonne 0. Ta bort kunstig heving dersom gangbildene allerede løfter kroppen.
- Hent cellen fra (kolonne × 24, rad × 32). For øst og høyre fot fram er utsnittet (72, 64) med størrelse 24 × 32. Kontroller særlig hår, såler og verktøy ved cellegrensene.
- Prøv deretter én aktivitet, for eksempel «løft kopp, drikk, sett ned». Del den i start, venting og slutt. La koppen tilhøre hånda eller benken på hvert tidspunkt. Test én figur i rommet før du lager de 13 andre.

## 7. Leveranse fra en annen chat

Legg ved en gjennomsiktig PNG eller et spriteark og en forhåndsvisning ved 1× og 4×. Vis objektet ved siden av en eksisterende figur. Oppgi hva som er tegnet, hva som er prøvd i spillet og hva som fortsatt er forslag.

**Eksempel på en leveranse.** `workbenchL1.png` kan være en gjenbrukt dørplate på to kasser med en fillete klut. Tegn 32 × 24 px på 2 × 1 ruter med anker (16, 24). Hold (0, 1) fri sør for benken, relativt til den øverste venstre ruten. Vis arbeidslyset separat. Test også neste nivå med stålbein og en tvinge på samme gulvplass.

### Sjekk før godkjenning

- [ ] Filnavnene stemmer med manifestet, også for store og små bokstaver. Mål og anker er kontrollert i selve PNG-en.
- [ ] Gjennomsiktig bakgrunn helt ut til konturen. Ingen malt sjakkbakgrunn, tekst, nummer, ramme eller gulv i figurbildet.
- [ ] Riktig størrelse ved 1× og skarpe kanter ved 4×. Figuren leses mot både mørkt gulv og varm ovn.
- [ ] Ved bevegelse står fotpunktet stabilt. Hår, rekvisitter og støvler går ikke inn i nabocellen.
- [ ] Brukssiden har en tilgjengelig rute. Figuren vises på riktig side av objektet ved gange foran og bak.
- [ ] Ovn, skjerm eller lampe kan slukkes uten at lysfeltet blir igjen. Stengt dør stopper direkte lys.
- [ ] Endringer er prøvd i riktig versjon. Oppgi konkret hvilke tester som gjenstår.

## Arkiv · Steg 05 og grafikkprøve v01

De neste målene, romkoordinatene og lyskildene beskriver **den tidligere lystesten**. I v2.0 får for eksempel setet 2 × 2 gulvruter, senga 1 × 2 og vanlig dør 1 × 1. [De 26 tidligere filene](lighttest/assets/) ligger separat.

**Viktig ved integrasjon.** Steg 05 tegner 32 logiske piksler per rute og dobler deretter til tegneflaten. Kartet har en annen størrelse enn prøven. Behold simuleringen i ruter. Et nytt bilde på 24 × 32 tegnet med faktor 2 i logiske koordinater blir 48 × 64, mens det eksisterende figurbildet tegnes som 42 × 56. Sammenlign i rommet før du endrer tegnemål. Hvis nøyaktig 42 × 56 må bevares, kan en egen variant tegnes i 21 × 28 og vises ved 2×. Avklar ankeret for den oddetallsbrede varianten.

### Arkiverte møbler og dører

Mål, ankere, lyskilder og radius i tabellen er oppgitt i **kildepiksler**. Gulvplass er i ruter. Lysposisjonen måles fra øvre venstre hjørne av PNG-en. Tallene er hentet fra [sprites.json](lighttest/sprites.json).

| Fil uten .png | Innhold | Bilde | Anker | Gulvplass | Lys (x, y) | Radius |
| --- | --- | --- | --- | --- | --- | --- |
| `bed` | Seng med nattbord | 28 × 38 | (14, 38) | 2 × 2 | (8, 8) | 79 |
| `coffeeMachine` | Kaffemaskin | 30 × 32 | (15, 32) | 2 × 2 | (24, 7) | 35 |
| `furnace` | Smelteovn | 46 × 48 | (23, 48) | 3 × 3 | (23, 21) | 122 |
| `shipComputer` | Datamaskin | 28 × 34 | (14, 34) | 2 × 2 | (13, 9) | 68 |
| `driveReactor` | Reaktor | 46 × 48 | (23, 48) | 3 × 3 | (23, 20) | 118 |
| `blackHoleStorageCoffin` | Lagerkiste | 72 × 46 | (36, 46) | 5 × 3 | (36, 15) | 82 |
| `pilotSeat` | Pilotsete | 30 × 38 | (15, 38) | 3 × 3 | (5, 20) | 42 |
| `toilet` | Toalett | 20 × 32 | (10, 32) | 2 × 2 | (16, 6) | 36 |

**Overføring til steg 05.** Senga i prøven inkluderer nattbord, er 2 × 2 og har fri høyre side. Hovedspillet bruker separat nattbord og 2 × 3 seng med fri venstre side. `shipComputer` fyller en del av `desk`. `toilet` fyller en del av `bath`. Bruk gulvplassen fra riktig modell før du tegner en erstatning.

| Filer uten .png | Bilde | Anker | Vegg | Gjennomgang når åpen |
| --- | --- | --- | --- | --- |
| `doorVerticalClosed` og `doorVerticalOpen` | 16 × 48 | (8, 48) | 1 × 3 | Øst–vest |
| `doorHorizontalClosed` og `doorHorizontalOpen` | 48 × 16 | (24, 16) | 3 × 1 | Nord–sør |

Lystesten viser det loddrette paret. Begge retninger har to statiske bilder. Åpen tilstand viser fri passasje og grønn indikator. Lukket tilstand viser dørblad og rød indikator. Bruk samme dørtilstand til bilde, gange og direkte lys. Karmen kan gjøre lysåpningen smalere enn det gangbare feltet.

### Arkiverte koordinater og lys

Lystesten begrenser tegnet fotpunkt til minst y = 33 ved øvre vegg. Prøvens dekk er 336 × 176 og starter ved (24, 16) inne i tegneflaten på 384 × 208. Legg til denne forskyvningen én gang ved konvertering fra dekk til bilde.

| Regneeksempel | Smelteovn i lystesten | Seng i lystesten |
| --- | --- | --- |
| Første rute og gulvplass | (14, 4), 3 × 3 | (1, 1), 2 × 2 |
| Anker på dekk | (248, 112) | (32, 48) |
| PNG starter på dekk | (225, 64) | (18, 10) |
| Lys på dekk | (248, 85) | (26, 18) |
| Lys i ferdig bilde | (272, 101) | (50, 34) |
| Hva dette viser | Én piksel klaring på hver side. | Toppen stikker seks piksler over gulvplassen. |

**Ved bruk av eksisterende motor.** `lighttest/equipment.js` inneholder faktiske plasseringer, lyskilder og lysende detaljer. `relativeRgb` angir relative styrker per kanal, som kan være større enn 1. I `occlusion.js` følger lysstyrken `max(0, 1 − avstand / radius)²` ved fri sikt. `lighting.js` gjenbruker faste lysfelt. Oppdater dem når en dør, blokkering eller lyskilde endres. `render.js` kombinerer lys og dybde. `sprites.json` er oppslagsdata. Endringer der alene endrer ikke demonstrasjonen.

**Kilder.** `Idle-Space-Grafikk-v01.zip` for bilder, metadata og lyskode. `Idle-Space-Game-Steg-05.zip` for figurvalg, rendering og kart. `Astronauter.nb.json` for navn og yrker. Se [START-HER.md](START-HER.md) for teksten til neste chat.
