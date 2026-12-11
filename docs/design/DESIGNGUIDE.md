# Idle Space Game · Designguide

**Versjon 2.0 · 10. desember 2026**  
[Spriteguide](SPRITEGUIDE.md) · [Nivåkatalog](Nivakatalog.md) · [Tegneliste](Tegneliste.md) · [Oppstart for andre chatter](START-HER.md)

## 1. Ett menneske i et eldgammelt skip

En kopp står i en kaffering ved kontrollpulten. En grønn stikling vokser i en bulkete boks. Under frontruta har den samme lille bulken overlevd fem ombygginger. Utenfor er det nesten helt svart.

![Kompakt cockpit med plass til én pilot](referanser/cockpitPixel.png)

**Astronauten og det som er i bruk skal leses først.** Legg lyset på hendene, instrumentene eller den varme ovnen. Hold større flater i skygge. Inne har astronauten arbeidssko og hverdagsklær. Drakten hører hjemme ved slusen. Bruk voksne proporsjoner og tydelig hårform.

Målet er et trangt, bebodd skip med korte avstander. La gangen være **én til to ruter bred**. Sett fra deg en klut, en tom boks eller et krøllet papir ved kanten. Vis rent, slitt metall der føttene faktisk går. La deler av rommet være i fred. Unngå overstore hoder, blanke laboratorieflater i hele skipet og lysstriper langs hver kant.

## 2. Kamera og mål

Fast trekvartperspektiv ovenfra. Gulvet følger rette, kvadratiske ruter. Nord er opp, øst er høyre. Vegger i samme retning holder seg parallelle. Toppen viser hvor stor en gjenstand er. Fronten viser hvordan den brukes. La skapdøra, knappen eller ovnsrennen vende mot brukssiden.

- Tegn en kasse som en overside med synlig front nederst. Behold loddrette sider og vannrett forkant. Unngå diamantformede gulvruter, perspektiv med forsvinningspunkt og rent sidebilde.
- Når et møbel vendes, tegn synlige flater og håndtak på nytt fra samme kameravinkel. Et rotert ferdigbilde kan legge fronten på gulvet.
- Skjul hjelpelinjer under spill. Vis rutenett under kontroll av plassering og kollisjon. Føttene avgjør hvilken rute figuren står på.

| Del | Mål i den nye prøven |
| --- | --- |
| Gulvrute | 16 × 16 kildepiksler. Ved 4× blir det 64 × 64. |
| Astronaut | 24 × 32 px. Bruk samme tetthet på ansikt, møbler og vegger. |
| Cockpit | 7 × 5 gulvruter, 112 × 80 px innenfor veggene. |
| Smelterom | 5 × 5 gulvruter med 3 × 3 ovn. Mindre variant på 4 × 5 med 2 × 2 ovn. |
| Annet interiør | Tilpass etter utstyret, brukssiden og gangveien. Store rom er alternativer for større behov. |

Alle mål er **designforslag for grafikkprøven**. De endrer ikke kartet i et lagret spill. I hvert nytt rom begynner gulvet på (0, 0) øverst til venstre. X øker mot høyre og Y nedover. Oppgitte posisjoner er øverste venstre rute i feltet. Vegger og dørruter ligger utenfor gulvmålene.

### Andre planløsninger å prøve

| Rom | Indre mål | Plassering og gangvei |
| --- | --- | --- |
| Lugar | 6 × 5 | Seng på 2 × 3 langs østre vegg. Sett nattbordet ved hodeenden og la vestsiden av senga være fri. Arbeidsbenken kan stå i motsatt hjørne. |
| Kjøkken | 5 × 4 | Samle vask, kokeplate og kaffemaskin i en L langs nord- og østveggen. Hold en rute fri foran benken og to ved inngangen. |
| Verksted | 6 × 4 | Legg benk og deler i to korte rekker med en midtgang. Flytt småverktøy til kroker oppunder veggen. |
| Lager | 7 × 5 | Sett kisten på 5 × 3 i midten. La det gå en ring på én rute rundt den. Plasser mottak av last nær døra. |

## 3. Vegger som henger sammen

Tegn lange bjelker med få skjøter. La de tre lagene fortsette gjennom både rette felt og hjørner.

| Lag fra utsiden og inn | Slik bygges det |
| --- | --- |
| Ytterhud | Nesten svart kontur og slitt plate med korte lyse brudd. En skjev reparasjonsplate med fire nagler dekker en gammel skade. |
| Bæring | Sammenhengende bjelke med lesbar topp og mørkere front. Legg ribber ved en skjøt eller ved døra. Varier avstanden. |
| Innside | Senket spor med kobberledning og kort skygge mot gulvet. Fest ledningen med et messingbånd før og etter en sving. |

**Hjørnene.** Tegn en skrå hjørnesko i et 32 × 32-felt. La ytterplata skifte retning først, la den brede bjelken følge knekken og trekk kobberet langs den innerste kanten. Behold bredden hele veien. Tegn også innsving der to rom møtes. Sjekk alle fire himmelretninger med både lyse og mørke nabofelt. En svart sprekk, en dobbel stolpe eller et løst kabelstykke betyr at skjøten må justeres.

**Ved en dør** forsvinner kabelen bak karmen og kommer ut igjen på andre siden. La terskelen være lav. Bruk en felles plate i T-kryss og kryss med fire armer. En overgang mellom to byggestiler kan ha en dobbel lask. I den kompakte prøven brukes en dør på én rute, med en egen toruters variant for bred last.

## 4. Cockpit · Flight Deck

[Se konseptet](referanser/cockpitConcept.png) for stemning og [pikselprøven](referanser/cockpitPixel.png) for tetthet. Et bredt frontglass mellom to skrå sideruter gir en kort nese. Lyset nederst i rommet markerer terskelen. Hent stjerner og planeter fra verden bak glasset. En liten halvmåneformet bulk under glasset blir med gjennom hele serien, eventuelt som en reparert messinglapp.

| Element | Plassering | Gulvplass | Retning og detaljer |
| --- | --- | --- | --- |
| Flight Console | (2, 0) | 3 × 1 | Innfelt under frontruta. Skjermlys, skjev gul lapp og slitte styregrep. |
| Pilot Seat | (3, 1) | 2 × 2 | Vender nord. Vis skinne under setet og et frynsete teppe i gulvet. |
| Ståpunkt | (3, 3) | 1 fri rute | Astronauten ser nordover før den setter seg. |
| Utgang | (3, 5) | 1 × 1 i sørveggen | La (3, 4) være fri mellom åpningen og ståpunktet. |
| Liten kiste | (0, 1) | 1 × 1 | Lav kasse for løse deler. Den store lagerkisten har eget rom. |
| Sideskap | (6, 1) | 1 × 1 | Sett en plante på skapet. Heng en klut over en skuff. |

Ved manuell styring skal hender og styregrep synes over armlenene. Når autopiloten overtar, kan piloten gå fra stolen mens instrumentene fortsatt jobber. Hvis fronten flyttes til den nye ytterkanten ved utbygging, trenger den gamle kanten en lukket mellomfase og en gjennomgang. Behold merket under glasset på den flyttede fronten.

## 5. Smelterom · Smelter

![Smelteovn med én fri rute rundt maskinen](referanser/smelterPixel.png)

[Større konsept](referanser/smelterConcept.png) · [Alle ovnsnivåene med lys på og av](referanser/furnaces.png)

- **Vanlig ovn.** I et 5 × 5-rom fyller ovnen rutene x = 1–3 og y = 1–3. Alle de 16 rutene langs kanten skal være farbare. Døra ligger i vest ved (−1, 2). Gå inn ved (0, 2), sørover langs veggen og østover til (2, 4). Se nordover mot tapperenna.
- **Kompakt ovn.** Bruk en egen 2 × 2-modell i et 4 × 5-rom. Én mulig plassering er (1, 1), med fri rute (1, 3) foran. Behold bredden på rør og gripeflater når den lille ovnen tegnes på nytt.
- **Spor etter bruk.** La en tang henge på veggen. Vis et tomt feste når tanga brukes. Legg to barrer på en hylle, en krøllet foliebit i kanten og en sotrand ved varmeplata. Dryppbakken skal ligge innenfor maskinens gulvplass.

**Prøv rommet.** Åpne [pikselprøven](Idle-Space-Pixeltest.html) i en nettleser. Bytt nivå og slå ovnsgløden av og på. Se etter lyset på astronauten og gulvet. Bildene er ferdig belyst. [Lystesten fra v01](Idle-Space-Lystest.html) viser hvordan bevegelige lyskilder og dører kan virke i sanntid.

## 6. Oppgraderinger som synes i mørket

![Fem konstruksjoner innenfor samme gulvplass](referanser/furnaces.png)

| Trinn | Ovnen | Cockpiten | Veggen |
| --- | --- | --- | --- |
| L1 · Improvisert | Rustfat på løs tegl med ståltråd og knekt rør | Reddet glass, bilsete med teip og skjermer i en kasse | Skrapplater over en hel bjelke og skjev naglet lapp |
| L2 · Reparert | Boltede støtter, kobberrør og måleur | Nytt setetrekk, sveiv og rettede stolper | Naglet platebelte og dobbel hjørnesko |
| L3 · Industriell | Dobbel kjøling, tung fot og to rister | Fast kontrollpult og polstret rygg | Støpt hjørne og sammenhengende kabelkanal |
| L4 · Presisjon | Fire klemmer, ribber og liten skjerm | Karbonribber og instrumenter i armlenene | Tett kompositt og smal servicefuge |
| L5 · Avansert | Fritthengende digel i en delt keramisk ring | Panoramaglass, projisert horisont og bevart messinglapp | Sammenhengende keramisk fasett og innfelt kobberlinje |

Bytt silhuett, bæremåte og materiale. Behold et kjennetegn fra den første versjonen. Den gamle koppen får fortsatt plass under den nye kaffemaskinen. En reparert vegg beholder patinaen. Spilleren skal kunne skille nivåene med strømmen av.

[Nivåkatalogen](Nivakatalog.md) beskriver 71 familier. Fem visuelle trinn per familie gir 355 av de 1 088 radene i [tegnelista](Tegneliste.xlsx). Hver rad kan kreve flere bilder. Hold nivå, slitasje, sjeldenhet og aktivitet atskilt. Ferdigheter og forskning kan fortsette utover L5. Unike funn som Black Hole Storage Coffin beholder sitt eget uttrykk. Ingen nye kostnader, oppskrifter eller spillgrenser følger av tegneforslagene.

## 7. Farger og dynamisk lys

Disse verdiene er hentet fra testens dekk, indikatorer og lysende detaljer. Bruk dem som startpunkter. Dynamisk lys endrer fargene i den ferdige scenen.

| Rolle | Grunnfarger | Bruk |
| --- | --- | --- |
| Rom og skjøter | `#070911` · `#211F26` | Tomrom, sprekker og avstand mellom paneler |
| Dekk og gang | `#423839` · `#363236` | Lav kontrast, svak forskjell på gang og sidefelt |
| Slitt skrog | `#47424A` · `#918779` · `#BDAF98` | Mørk front, lysere topp og korte slitekanter |
| Rust og kobber | `#B86032` · `#925038` | Ommalte felt, rør, håndtak og reparasjoner |
| Leselys, taklys og smelte | `#FFAC30` · `#FFB548` · `#FF700B` | Rav ved senga og i taket, oransje ved varm ovn |
| Skjerm og reaktor | `#71FEDE` · `#43E2AE` | Små myntegrønne detaljer på kalde flater |
| Spesialteknologi | `#AB45EC` | Fiolett kjerne på lagerkista |
| Åpen og lukket dør | `#84FFB3` · `#FF6442` | Vis også fysisk åpning eller lukket dørblad |

**Tre lesbare nivåer per materiale er et godt utgangspunkt.** Begynn med skygge, grunnfarge og lys kant. Legg til en kort refleks på slitt metall. Hold stoff mattere og rundere. Tegn sammenhengende pikselflater. Plasser én tydelig ripe ved et håndtak fremfor tilfeldige hvite prikker over hele døra. Bruk samme mønster ved ny innlasting av samme rom.

1. **Grunnbilde.** Tegn gulv, skrog, maskinkropp og avslåtte skjermer. Hold glød, lyskegler og lange slagskygger utenfor PNG-en.
2. **Dybde.** Legg en kort kontaktskygge ved gulvet. Sammenlign føttene med møbelets grunnlinje. Vis figuren bak høy front på nordsiden og foran når den står sør for møbelet.
3. **Belysning.** La svakt kjølig grunnlys ligge over rommet. Legg punktlyset ved selve lampa eller åpningen. Direkte lys svekkes med avstand og stopper ved skillevegg, stengt dør og tette maskindeler.
4. **Lysende detaljer.** Tegn filament, skjermkurve og smelte der de sitter. Skjul lyspunkter bak astronauten når figuren står foran. Lyset kan fortsatt treffe klærne. Slukk synlig kilde og lysfelt sammen.
5. **Grensesnitt.** Tegn markører og tekst sist. Informasjon om et valgt objekt må være lesbar selv med slukket taklys.

## 8. Figurvalg og hverdag

**Alle synlige spilltekster og skilt skrives på engelsk.** Bruk eksempelvis «Choose your astronaut», «Board ship» og «Change astronaut». Hold skrift på eget lag.

- **Oppstart.** Vis alle 14 i fast nummerrekkefølge. Spilleren velger én astronaut. Behold samme utseende i menyen, i rommet og ved senere aktiviteter. Valget i steg 05 påvirker bare utseendet.
- **Meny.** Bruk mørke paneler, lys tekst og varm markering på aktiv figur. Gi valgt figur tydelig ramme og nummer. Bruk synlig tastaturfokus. La «Board ship» være hovedhandlingen. Hold knapper utenfor gangarealet.
- **Ved vanlig spill.** La astronauten være lett å følge uten en permanent etikett over hodet. En liten bevegelse i hendene kan forklare en aktivitet. Hold pauser mellom bevegelsene.
- **Planlagte scener.** Ved kaffemaskinen kan figuren vente, løfte koppen og blåse. Ved den mørke skjermen kan ansiktet få et grønt lys når et spill starter. Ved leggetid slukkes leselampa sist. Dette er eksempler for senere arbeid med døgnrytmen.

## 9. Godkjenning ved 1× og 4×

- [ ] Figuren og brukssiden leses både mot mørk bakgrunn og i varmt ovnslys.
- [ ] Hjørneskoen fortsetter bjelken uten hull. Kobberet følger svingen.
- [ ] Astronauten kommer fra døra til setet og rundt ovnen uten å trå over møbler.
- [ ] Ved L1 og L5 har objektet fortsatt samme ståpunkt. Lys avdekker ingen dobbel glød.
- [ ] PNG-filer, konseptbilder og funksjoner som faktisk er prøvd i spillet er tydelig skilt.

## Arkiv · Steg 05 og lystest v01

Disse eldre rommene dokumenterer hvordan spillet og lystesten var satt opp. De brede gangene, gamle hjørnene og tidligere møbelmål gjelder bare de nevnte versjonene. Bruk den kompakte retningen ovenfor til ny grafikk.

![Tidligere testlugar med eldre vegger](referanser/lugar.png)

| Referanse | Steg 05 · hovedspill | Grafikkprøve v01 |
| --- | --- | --- |
| Styrer | Rom, regler og figurvalg | Pikselstørrelse, materialer og dynamisk lys |
| Én gulvrute | 32 × 32 logiske piksler, tegnet med faktor 2 | 16 × 16 kildepiksler, faktor 4 gir 64 × 64 |
| Innvendig gulv | Lugar 13 × 9 og smelterom 9 × 9 | To rom på 9 × 9 |
| Tegneflate før nettleserens tilpasning | 1600 × 704 med yttervegger | 384 × 208 med stjernehimmel |
| Figur | Tegnes i 42 × 56 logiske piksler | PNG på 24 × 32, én stilling per figur |
| Dør | D åpner og lukker | E åpner og lukker. D går mot høyre |

### Kart og møbler i steg 05

I steg 05 er (0, 0) øvre venstre **gulvrute** i lugaren. X øker mot høyre, Y nedover. Ytterveggene ligger utenfor gulvet. Alle intervaller inkluderer endepunktene.

| Del | Øvre venstre rute | Bredde × høyde | Plassering og bruk |
| --- | --- | --- | --- |
| Lugar | (0, 0) | 13 × 9 | Hold x = 5–7 eller y = 3–5 fri som et tre ruter bredt kryss. |
| Seng | (1, 0) | 2 × 3 | Fri venstre langside ved x = 0, y = 0–2. |
| Nattbord | (3, 1) | 2 × 2 | Egen flate ved høyre side av senga. |
| Bad | (9, 0) | 4 × 3 | Hold fronten mot gangarealet lesbar. |
| Skrivebord | (0, 6) | 4 × 3 | Skjerm og småting samles på benken. |
| Dyrking | (11, 6) | 2 × 3 | La blad og plantekasser skille seg fra metallet. |
| Felles dør | (13, 3) | 1 × 3 | Loddrett vegg. Gjennomgang øst–vest. |
| Smelterom | (14, 0) | 9 × 9 | Startposisjon for astronauten er (21, 5). |
| Smelteovn | (17, 3) | 3 × 3 | Hold de 16 rutene rundt ovnen fri i feltet fra (16, 2) til (20, 6). |

**Før et nytt objekt tegnes** skal du kunne peke på gulvplassen, brukssiden og minst én fri rute astronauten kan nå. Angi hvor figuren står og hvilken vei den ser. La verktøy ligge på benken. Skygger, blader og damp får stikke ut av gulvplassen uten å sperre en rute.

**Pass på ved gjenbruk.** I lystesten teller veggen som første rad og kolonne. Senga der bruker 2 × 2 med nattbord til venstre og fri høyre side. Splitt dem og tilpass senga til 2 × 3 før bruk i hovedspillet. Datamaskinen er bare en del av skrivebordet. Toalettet er bare en del av badet.

### Lys i v01

![Ovn av, 30 prosent grunnlys, taklys og lykt av](referanser/ovn-av.png)

![Ovn på med samme innstillinger](referanser/ovn-pa.png)

*Samme scene med 30 % grunnlys, åpen dør, taklys og lykt av. Følg gulvet i døråpningen og kanten av maskinen.*

**Prøv selv i [lystesten](Idle-Space-Lystest.html).** Start på 42 % og sammenlign med 30 %. Slå av taklys med T og lykt med L. Ovnen starter på. Trykk F to ganger med åpen dør. Lukk med E mens ovnen lyser. Sammenlign før og etter, og trykk F igjen med lukket dør. Direkte oransje lys skal forsvinne fra lugaren når døra lukkes. Døras egne indikatorer kan fortsatt lyse. Tenn lykta og gå rundt ovnen med piltastene. Sjekk hvilken side som ligger i skygge.

![Alternativt rompar med reaktor og lagerkiste](referanser/reaktor.png)

*Reaktor og lagerkiste har hver sin farge. Det mørke gulvet skiller lyskildene. Dette er det andre romparet i prøven.*

[Figurvalg i steg 05](referanser/Figurvalg.png) har tidligere norsk menytekst. Bruk skjermbildet som visuell referanse.

## Kildegrunnlag

- `Arbeidsplan.md`, særlig «Et gammelt hjem i mørket», «Kryssgang og ringgang» og «Figurvalg i steg 05».
- `Idle-Space-Game-Steg-05.zip` med `src/content/roomPair.ts`, `src/render/deck.ts`, `src/render/scene.ts` og `src/render/crew.ts`.
- `Idle-Space-Grafikk-v01.zip` med `lighttest/hull.js`, `equipment.js`, `lighting.js`, `occlusion.js` og `render.js`.
- `Figurvalg.png` viser oppstarten. `Astronautens_dognrytme_v0.1.md` beskriver forslag til hverdagsliv. Sjekk nyere prosjektvedtak ved avvik.
