# Steg 42d — romrestaurering og første del av 42e

## Endringer og avgrensning

Utgangspunkt: siste 42c-prosjekt, `home-v4`. Eksisterende geometri, to PC-er, familie-AI, kamera og flysystem beholdes. `restorationCatalog.ts` gir alle ni låste rom krav, tid og avhengigheter. `RoomRestoration` gjenbruker materialreservasjon, fysisk henting, eksisterende arbeid og avbruddslogikk. Work PC viser oppdrag i avgrensede køer. Materialer kan ikke avbestilles etter henting. Cargo Hold gir fem scrap én gang, som dekker Smelter og Collection Room. Workshop låser opp Construction PC. Robot Bay har én dock; Pip krever eget monteringsoppdrag og én ironBar. Ikke en generell robotproduksjonsmodell.

Syv rom har nye fysiske utstyrsfootprints og brukspunkter. Seks bruker eksisterende v2.1-sprites; sondebay har en midlertidig lukket gulvplate. Restaurert infrastruktur betyr ikke at de senere systemene er ferdige. Mining og salvage er fortsatt tidligere prototyper; asteroideutvinning krever nå restaurert Collection Room og funnet kiste, planetutvinning krever også Probe Bay. Faktiske kanoner, magneter, fragmenter, mellomlagertransport, EVA, sondeekspedisjoner, laboratorieforskning, fabricatoroppskrifter, batteri og robotlading gjenstår.

`DomesticFood` er en avgrenset hjemmemodell. Matkultivator: start 2 porsjoner, 4 kapasitet, 20 sekunder per porsjon, 5 W ved behov etter industrilast. Kjøleskap: 12 tomatporsjoner, én per rute. Høsting reserverer en rute og holder en fysisk last hos Callum frem til ankomst og levering. Fullt kjøleskap venter. Mat holdes utenfor jern-/scraplageret. Tilstand lagres; eldre 42c-snapshot uten matfelt får startbeholdning. Legacy beholder urtedemo. Kultivert mat forblir i maskinens beholder; automatiske måltider, prioritering av hagemat ved spising, matforbruk og bonuser er ikke implementert. Matikon og bæreprop er midlertidige.

Verdier for arbeidstid, materiale, strøm og porsjoner er valgt som testbalanse. Ingen ny materialtype eller forskningskostnad er oppfunnet. Restaureringen utføres ved rommets inngang; full reparasjonsanimasjon, prioritering av alle restaureringsoppdrag og gradvis lyssetting gjenstår. Den gamle skipsgeometrien beholdes i Legacy i stedet for å konverteres automatisk.

## Utførte tester

| Kontroll | Resultat |
| --- | --- |
| `tsc --noEmit -p tsconfig.corecheck.json` | Bestått, TypeScript 5.8.3 / Node 22.16.0 |
| `node --experimental-strip-types --test scripts/smoke-*.mjs` | 91 bestått, 0 feilet; 84 eksisterende + 7 nye |
| `node scripts/build-offline.mjs` | Selvstendig modulær og Legacy HTML bygget |
| `python tests/browser-42d.py` | Bestått, Chromium offline med generert HTML som dokumentinnhold; Cargo Hold, scrap, Smelter, Collection Room, låst Construction PC, Work PC, kultivering/pause, tomathøsting og faktisk fylt kjøleskap. Ingen pageerror. |
| `IDLE_SPACE_TEST_HTML=Idle-Space-Game-Steg-42d-Legacy.html python tests/browser-42b.py` | Bestått: PC-er, begrenset arbeidskø, smelteovn, asteroide, inventory, Pip, fileksport, flyging, mobilvisning. Ingen pageerror. |
| `npm run verify` | Blokkert ved format:check: ERR_MODULE_NOT_FOUND (eslint). |

Nye kjernetester dekker alle romoppskrifter, låser, brukspunkter, reservasjoner, startprogresjon uten testmaterialer fra Cargo Hold til Construction PC, avbestilling før henting, lagring midt i transport, alle øvrige restaureringer med eksplisitt testbeholdning, Pip-montering ved dock, strømbrudd/pause/full matkultivator, fysisk tomatlevering etter save/load og full kjøleskapskapasitet. Ingen materialduplisering i testene.

## Gjenstår

- Full Node 24 / Vue / Vite / ESLint / Prettier / Vitest-verifikasjon og faktiske nettlesertester av Vue-adapteren. Eksisterende konfigurasjoner er beholdt. De navngitte originale prosjektregelfilene mangler i kildearkivet; full stilgodkjenning kan ikke hevdes. Ingen nye npm-avhengigheter.
- Faktisk IndexedDB, tofanelås og nettleserens vedvarende lagring er ikke testet i denne runden. Snapshot-testene er ikke en erstatning for dette. Bruk Save file som sikkerhetskopi.
- Legacy-layout er separat; ikke automatisk migrering av eldre skip. Ikke endelig godkjenning av hele fase 4.
- Neste: 42e automatiske måltider med fysisk matuttak, konsum og bonus, korrekt sitting/spising, flere familieaktiviteter og ferdig skrog/romkunst.
