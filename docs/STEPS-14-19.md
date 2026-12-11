# Steg 14–19 – Produksjon og transport

## Implementasjon

- `src/sim/inventory.ts`: atomisk uttak fra reservasjon, kontrollert innlevering.
- `src/content/recipes.ts`: oppskriften krever én malm og gir én barre på 12 simulerte sekunder.
- `src/sim/production.ts`: tilstandsmaskin for venting, reservasjon, transport inn, smelting, ferdig resultat, transport ut og fullføring. Idempotent ordre-ID og ankomst.
- `src/sim/crewDirector.ts`: transportoppgaver benytter eksisterende ruter og aktørreservasjoner; familieplan og manuelle oppgaver beholdes. Ved blokkering beholdes materialets tilstand. Ovnen oppdateres uavhengig av Callums arbeid.
- `src/sim/session.ts`: felles lager-, ordre- og produksjonsvisning for begge presentasjonsadaptere.
- `src/render/people.ts` og `scene.ts`: midlertidig lastoverlegg og glød kun under aktiv smelting, når lyskilden er aktivert.
- `src/ui` og `src/preview`: viser materialregnskap, fremdrift, last og ventende ordre; avbestilling er sperret etter henting.

## Faktisk verifisering

| Kontroll | Resultat |
| --- | --- |
| `npm run smoke:19` | 9 av 9 testgrupper bestått |
| `npm run smoke:13` | 9 av 9 testgrupper bestått, inkl. 500 reservasjons-/avbestillingssykluser |
| `smoke:09b`, `smoke:10`, `smoke:10b`, `smoke:10c` | Bestått |
| `tsc -p tsconfig.corecheck.json` | Bestått |
| `npm run build:offline` med tilgjengelig TypeScript | Bestått |
| `tests/browser-production.py` | Offline Chromium: klikk, reservasjoner, FIFO, kansellering, kapasitet og mobil |
| `tests/browser-iron-chain.py` | Offline Chromium: malm i last, malm i ovn, ferdig barre, barre i last, nøyaktig én levert barre; andre ordre venter. Ingen eksterne HTTP-forespørsler eller sidefeil. |

Kjernetestene inkluderer manglende malm, ugyldige transporthendelser, dobbel ankomst, avbestilling under gange, flere reserverte enheter, stengt dør før og etter henting, familiepause, legging og søvn. Materialregnskapet og gulvreservasjoner kontrolleres gjennom testede simulasjonssteg.

## Avgrensninger og valg

- Startlager: én jernmalm, ingen barrer. Utvinning kommer senere.
- Produksjonstid 12 sekunder er en midlertidig testverdi. Ingen ferdig energimodell ennå. `ProductionOrders.tick` har støtte for teststrøm, men dagens simulering bruker standard aktiv teststrøm. Lysbrytere styrer kun rendering.
- Én produksjonslinje, én last og én fysisk ovn; neste reserverte ordre kan hente malm etter at forrige barre er returnert. Ingen parallelle maskiner eller robottransport i denne fasen.
- Lasten beholdes som ordreeid tilstand, også ved familiepause og søvn. Ingen egen grafikk for oppbevaring av last under søvn eller dedikert bæreanimasjon ennå.
- Det er ikke tillatt å kansellere en ordre etter at malmen er hentet. Dermed går materialet ikke tapt. En eventuell returordning må få egne regler og tester senere.
- Ingen lagring ved omlasting, ingen ny byggekø eller flyging. Neste steg er 20.
- Eksisterende prosjektkonfigurasjon er beholdt. De opprinnelige navngitte regel-/konfigurasjonsfilene er ikke tilgjengelige i prosjektpakken. Full lintetterlevelse kan ikke bekreftes.
- Miljøet har Node.js 22.16.0 og mangler de låste npm-avhengighetene. Full `npm ci`, `npm run verify`, Vue/Vite/ESLint/Vitest kan ikke godkjennes her. Ingen nye pakkeavhengigheter. HTML-testen bruker samme simulasjon/renderer, men egen DOM-adapter og er testet som offline sideinnhold; den er ikke det kompilerte Vue-bygget.
