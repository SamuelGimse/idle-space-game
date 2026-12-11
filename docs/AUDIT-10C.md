# Technical Cleanup — steg 10c

Utgangspunkt: siste komplette 10b-prosjekt. Ingen nye produksjonsfunksjoner eller endringer i grafikkressursene. Samme sju rom, seks dører, 14 brukspunkter og 16 px gulvruter.

## Prioritert auditoppfølging

| Prioritet | Funn | Endring / avgrensning |
|---|---|---|
| Høy | Ellie kan bli fanget i dør | ActorGroup sjekker alle registrerte aktører, inkludert nåværende og neste gulvrute og påbegynt steg. |
| Høy | Ellie hopper ved omplanlegging | Samme Journey som Callum; påbegynt steg videreføres eller trekkes tilbake uten teleportering. |
| Høy | Blokkerte ordre låser køen | Ordre som ikke kan nås legges tilbake i køen med identitet og fremdrift; tilgjengelige ordre velges etter prioritet. |
| Høy | Fremdrift nullstilles ved avbrudd | Individuell progressSeconds per ordre; gjenopptas etter avbrudd. |
| Høy | RAF stopper simuleringen | 30 Hz fast tidssteg, egen timer og akkumulert forsinkelse som dreneres i puljer. Ingen garanti om aktiv kjøring mens nettleseren fryser en fane; tiden tas igjen når den gjenopptas. |
| Middels | PC-nivå og køkapasitet spriker | Felles nivådefinisjon, nivå 1–5, kapasitet 3/5/7/9/11. Oppgraderingsknapp deaktiveres ved maks. Kostnad kommer med produksjonsøkonomien. |
| Middels | Ellie er også et statisk møbel | Fjernet statisk blokkering; Ellie registreres som bevegelig aktør. |
| Middels | Fiktiv familieaktivitet | Begge har separate brukspunkter ved lek, stell og legging. Legging fullføres først etter at begge er kommet frem og har tilbrakt tid sammen. Spesialanimasjoner kommer senere. |
| Middels | Feil tegnerekkefølge | Individuell dybdesortering av utstyr og begge figurer basert på gulvanker. |
| Middels | Klokkehopp påvirker vekst | Monoton akkumulert simulasjonstid for vekst og vedlikehold, separat døgnklokke. |

## Struktur og ytelse

- Felles Actor, Journey, ActorGroup, CrewSession. Bevegelsesreservasjoner hindrer at de to aktørene i dagens testskip bruker samme rute samtidig. Ved møtende trafikk kan den ene vike inn i en siderute; alle fremtidige topologier og robotflåter er ikke verifisert.
- Indeksert gulv, møbler og dører; A* med prioritetskø, begrenset cache per skip og cacheinvalidering ved dørendringer. Layouten er uforanderlig per Ship-instans. Ny byggelayout må opprette en ny instans.
- Rommaler og jobbdefinisjoner er skilt fra plasseringen og brukergrensesnittet. Familiebrukspunktene gjelder fremdeles testskipet. Dynamisk bygging, flere instanser av samme romtype og generelle utstyrsnivåer utover PC er ikke implementert.
- DeckView delt i visning, composable, separat køkomponent og CSS. CrewSession deles med offlinevisningen. De to presentasjonsadapterne og noe interaksjonskode er fortsatt separate.
- Tegning av dybdelag avgrenses til synlige objekter. Lyspåføring avgrenses til synlig region, med statiske lysfelt og gjenbruk av statiske møbelbilder. Lysfeltene allokeres fremdeles for hele testskipet; full chunking og målt ytelse på store skip er utestående.
- Simulasjon er ikke avhengig av FPS. UI-tekst og køpanelet oppdateres når verdiene endres.

## Faktisk kjørt

| Kontroll | Resultat |
|---|---|
| TypeScript strict, tsconfig.corecheck.json (content/sim/render/preview) | Bestått |
| smoke:09b | Bestått |
| smoke:10 | 288 projeksjons-/treffpunktkontroller og 3 ruter bestått |
| smoke:10b | 129 veggceller, 196 ruter, 6 dører, 8 gangretninger og 79 PNG-mål bestått |
| smoke:10c | Alle 11 testgrupper bestått |
| A* mot uavhengig BFS | 12 544 rutepar, alle 64 kombinasjoner av dørtilstander |
| Døgnsimulasjon | 43 200 steg, fem faser, ingen overlappende reserverte aktørruter |
| Forsinket simulasjonsklokke | 30 sekunder etterslep, alle 900 steg beholdt |
| Lys | Synlig utsnitt identisk med tilsvarende område i full lysberegning |
| Chromium offline (eksakt HTML lastet som sideinnhold) | Zoom 2x/3x, pan, klikk, arbeidsordre, ankomst, mobil, PC nivå 5, klokke med RAF deaktivert; ingen sidefeil |
| Offline-bygger | Bestått |

## Ikke verifisert / blokkere

- Tilgjengelig Node.js 22.16.0 og TypeScript 5.8.3; prosjektet krever Node.js 24 og deklarerte, låste pakker. npm-installasjon feilet på manglende cache / nett. Full Prettier/ESLint, vue-tsc, Vitest og Vite er derfor **ikke kjørt til bestått**. Vue-visningen er ikke nettlesertestet.
- Chromium-policy i arbeidsmiljøet blokkerte direkte file://-navigering. HTML-testen brukte de nøyaktige genererte filbytene som sideinnhold uten eksterne nettverksforespørsler. Direkte filåpning på brukerens PC er ikke verifisert her.
- De opprinnelige navngitte regel- og konfigurasjonsfilene er ikke med i prosjektpakken. Eksisterende eslint.config.mjs og .prettierrc.json er beholdt; full stilverifikasjon er utestående.
- Familietid 12:30–13:00 og stell 17:30–18:00 er tidsvinduer. Legging er en fullføringshendelse som kan fortsette etter 18:15 hvis en dør eller trafikk forsinker den. Produksjons- og vedlikeholdsoppgavene er fortsatt prototyper, ikke faktisk ressursøkonomi. Kritiske maskinfeil er ikke utviklet ennå.
- Ingen garanti for skalerbarhet til store robotflåter. Store skip må profileres når rombygging og roboter utvikles.

## Lokal godkjenning i WebStorm

1. Velg Node.js 24 og kjør `npm ci`.
2. Kjør `npm run format` for å bruke prosjektets eksisterende formatregler. Gjennomgå diff.
3. Kjør `npm run verify`, `npm run smoke:10c` og `npm run dev`.
4. Kontroller også Vue-visningen, dører, pause/gjenopptakelse, PC-kapasitet, familieaktiviteter og bakgrunnsdrift.
5. Ikke merk 10c endelig godkjent før denne porten er bestått.
