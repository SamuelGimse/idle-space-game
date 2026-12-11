# Steg 24–28 — implementering og verifikasjon

Utgangspunkt: komplett prosjekt 23e med korrigert skipsgeometri. Eksisterende lagergrid, Pip, lyd og familie-AI er beholdt. Ingen nye npm-avhengigheter.

## Leveranser

| Steg | Implementert |
| --- | --- |
| 24 | Plasseringsredigering, rotasjon, speilvendt dørpreferanse, geometrivalidering og blueprint-visning. |
| 25 | Fysisk byggematerialtransport fra eksisterende lagerreservasjoner, med lagret lasteier og levering. |
| 26 | Byggearbeid ved brukspunkt, avbrudd/gjenopptakelse, dynamisk rom, dør, lys, rute- og kameracacher. |
| 27 | Solstrøm koblet til faktisk smelterfremdrift; strømtilstand lagres. |
| 28 | Manuell WASD-flyging, betinget av at Callum er ved pilotsetet; posisjon lagres. |

## Nye smoke-tester

Kommando: `npm run smoke:28`. Alle sju bestått.

1. Rotasjon, speilvendt dørpreferanse, delt dør, avvisning av overlapp, frakoblet rom og solpanelområde.
2. Dynamisk scenestørrelse og kamera bevarer opprinnelig rutenett.
3. Pip leverer til produksjonen; Callum bærer jernbarre, tar familiepause, bygger én gang og går inn i rommet.
4. Stengt tilgang gir ikke materialtap, og avbestilling før henting frigir reservasjonen.
5. Ny geometri og innlasting med samme rom-ID oppdaterer dører og ruter uten foreldet cache.
6. Solstrøm av/på, lagring av smeltefremdrift og eksakt én ferdig barre.
7. WASD venter på pilot, bevegelse stopper når tast slippes, posisjon lagres og flyging pauses ved søvn.

## Regresjon og nettleser

- Smoke 09b, 10, 10b, 10c, 13, 19, 23, 23c, 23d, 23e og 28 bestått. De sju node:test-suitene fra 13–28 omfatter 46 beståtte tester; tidligere frittstående smoke-skript kommer i tillegg.
- `tsc -p tsconfig.corecheck.json` bestått med tilgjengelig TypeScript 5.8.3.
- Selvstendig HTML bygget med `npm run build:offline`.
- Playwright/Chromium offline: åpnet de faktiske HTML-bytene som sideinnhold, plasserte/roterte/speilet blueprint, avbrøt smelting med solstrøm av, eksporterte og importerte lagring midt i materialtransport, fullførte rom og ny dør, flyttet skipet med WASD, kontrollerte posisjonslagring, inventory-grid og utzooming. Ingen pageerror. Testskript: `tests/browser-28.py` (krever Python Playwright og Chromium).
- Full Vue-visning, Vite-produksjonsbygg, Prettier, ESLint og Vitest er ikke verifisert. `npm ci --offline --ignore-scripts` feilet: Node 22.16.0 mot krav om Node 24, samt manglende cache for `yocto-queue-0.1.0.tgz`. Avhengighetene er ikke endret. Originale særskilte prosjektregelfiler er ikke tilgjengelige i prosjektpakken. IndexedDB er fortsatt ikke nettleserverifisert; lagringsfil er testet.

## Avgrensninger og midlertidige designvalg

- Tomme verkstedmoduler 4 × 3 og lagermoduler 5 × 3. Pris én jernbarre og ti sekunder aktivt arbeid. Én plassert byggeplass om gangen. Plasseringsområdet er midlertidig begrenset; cockpit og motor er beskyttet, solpanelplass holdes fri. Speiling påvirker dørpreferansen, ikke et møblert interiør. Avbestilling er låst etter at byggematerialet er hentet.
- Solcelleproduksjon 100 W, ovn 60 W. Kun smelting koblet til strøm i denne fasen; ikke batteri, fordeling, motorforbruk eller realistisk solinnstråling.
- Manuell flyging 48 simulasjonsenheter/sekund, normalisert diagonalt. Ingen akselerasjon, rotasjon, kollisjonsrisiko, prosedyregenererte objekter eller autopilot. Bakgrunnen beveger seg, og verdensposisjonen er lagret, men verden er fortsatt en prototype. Sittegrafikken er midlertidig.
- Steg 24–28 markert som implementert, ikke endelig godkjent før full verifikasjon. Neste nummererte steg 29–31.
