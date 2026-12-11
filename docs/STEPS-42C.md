# Steg 42c / 42d — verifikasjon og avgrensning

## Implementert

- Ny `home-v4`-layout med 12 ordinære romplasser (6 + 6), to ruter bred hovedgang, seks tverrganger med forseglede utbyggingshatcher og én inngang per ordinært rom. Cockpit og motorseksjon er separate faste endeseksjoner. Originale skrog- og maskinsprites er gjenbrukt.
- Ett solcellepanel, med kollisjonsform fra det eksisterende panelets maskinvare. Kamera, hit testing, rutefinning og flykollisjon bruker den nye geometrien. Byggeplanlegging validerer utbyggingsportene.
- Tre operative ordinære rom ved ny start: Cabin, Galley og Workstation. Ni låste rom. Ingen robot, kiste eller startmalm; Construction PC er utilgjengelig.
- Cargo Hold kan restaureres med 10 sekunder aktiv arbeidstid og ingen materialer. En engangshandling gir deretter 5 scrap fra det som allerede finnes om bord. Smelter krever 3 scrap og 15 sekunder aktiv arbeidstid. Callum henter reserverte materialer fra lageret og arbeider ved rommets inngang. Låsen og belysningen endres når arbeidet er ferdig. Work PC viser oppdragene. Lagring inkluderer låser, reservasjoner, innsamlet last, fremdrift og engangsgjenvinning.
- Tidligere layout beholdes i en selvstendig Legacy-utgave; eldre lagringsfiler lastes der. Lagringsplasser holdes adskilt. Uforenlige layout-importer avvises atomisk.

## Kjørte kontroller

| Kontroll | Resultat |
| --- | --- |
| `tsc --noEmit -p tsconfig.corecheck.json` | Bestått (TypeScript 5.8.3, Node 22.16.0) |
| `node --experimental-strip-types --test scripts/smoke-*.mjs` | 84 bestått, 0 feilet (79 eldre og 5 nye) |
| `node scripts/build-offline.mjs` | Begge HTML-bygg produsert |
| `python tests/browser-42c.py` | Bestått i Chromium, offline: ny layout, stengt Construction PC, klikk i rom, Work PC, Cargo Hold, scrap, Smelter, ingen sidefeil |
| `IDLE_SPACE_TEST_HTML=Idle-Space-Game-Steg-42c-Legacy.html python tests/browser-42b.py` | Bestått: separate PC-menyer, avgrenset kø, smelteovn, asteroide, lager, Pip, lagringsfileksport, flykontroll/momentum og mobilvisning, ingen sidefeil |

De nye kjernetestene dekker antall rom/dører/hatcher, startlåser, alle eksisterende brukspunkter i ulåst testgeometri, modulplassering ved hver av de seks hatchene, avvisning av vanlig romvegg, restaurering uten dobbel reservasjon/forbruk og save/load under arbeid og bæring. Legacy-snapshot kan lastes uendret; import til feil layout avvises uten endring av det aktive spillet.

## Ikke ferdig / beslutninger

- 42c er en fungerende geometriutgave, ikke ferdig kunst-/layoutgodkjenning. Full ny Explorer Bridge, individuelle maskinrom, korridorhjørner og grenforbindelser gjenstår. Syv låste fremtidsrom har plass, men ikke ferdige maskiner eller restaureringsoppskrifter. Den nye startversjonen kan derfor ikke låse opp Construction PC eller Pip ennå. Plassering ved alle seks porter er testet i kjernen, ikke gjennom en ferdig restaurerings-/byggeprogresjon i ny start.
- Cargo Hold og Smelter har fungerende restaurering. Scrap-gjenvinningen er foreløpig en engangshandling fra rommenyen, og verdiene 5/3 scrap og 10/15 sekunder er valgt som testbalanse. Arbeidet skjer ved rominngangen, ikke med ferdige restaureringsanimasjoner. Scrap bruker midlertidig inventory-/lastgrafikk. Produksjon benytter fortsatt eksisterende kistefunn og prototypeutvinning. Full økonomi og fysisk asteroid-/EVA-/sondesystem kommer senere.
- Automatisk konvertering av gamle bygde skip til den nye geometrien er ikke implementert. Legacy-utgaven bevarer funksjonene og den tidligere layouten; dette er en midlertidig kompatibilitetsløsning, ikke ferdig migrering.
- 42e (kjøleskapets inventory, mattransport, automatiske måltider, bonuser) er ikke implementert. Eksisterende familieaktiviteter og møbler beholdes.
- Separate HTML-bygg og kjernemodell er verifisert. Full Vue/Vite/ESLint/Prettier/Vitest-verifikasjon er fortsatt ikke kjørt: miljøet har Node 22 og bare TypeScript tilgjengelig, ikke prosjektets komplette Node 24-avhengigheter. Opprinnelige navngitte regel-/konfigurasjonsfiler var ikke i kildearkivet. Eksisterende flat ESLint-konfig og Prettier-konfig er beholdt. Faktisk IndexedDB/locks-testing for ny layout er utestående; testene bekrefter snapshot-import, ikke nettleserens vedvarende lagring. Bruk Save file til sikkerhetskopi.
