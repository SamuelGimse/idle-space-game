# Steg 11–13 · Implementasjon og verifikasjon

Utgangspunkt: den leverte steg 10c-pakken. Ingen endringer i grafikkressursene, romkartet, familieplanen eller bevegelsesmotoren. Full 10c-godkjenning er ikke oppnådd. Steg 11–13 er utført etter ny, eksplisitt bestilling.

## Beslutninger

- Én enhet jernmalm og null barrer ved ny testøkt, i henhold til arbeidsplanen.
- Én definert oppskrift, `smeltIron`, én enhet per bestilling.
- Ordre-ID-er er stabile i økten. Samme ID er idempotent, også etter avbestilling. Et nytt, bevisst klikk genererer en ny ID.
- Lagerbeholdning, reservasjon og tilgjengelig mengde er separate. Reservasjon trekker ikke malm ut av lageret.
- Første ventende ordre får frigjorte materialer. Avbestilling frigjør én reservasjon og én køplass.
- Produksjonsordrene og eksisterende arbeidsordrer deler PC-kapasiteten. Det er separate visuelle delkøer. Prioritering og materialtransport i produksjonskjeden kommer senere.
- `Queue Check furnace` er fortsatt en separat, gammel inspeksjonsjobb. `Smelt iron` oppretter en produksjonsordre, ikke en inspeksjon eller automatisk smelting.
- Ordrene lever i den felles CrewSession, ikke i panelkomponenter. Vue- og HTML-adapteren bruker samme lager, ordre- og kapasitetslogikk.

## Kontroller som faktisk er kjørt

| Kontroll | Resultat |
| --- | --- |
| `npm run smoke:13` | 9/9 testgrupper bestått, inkludert 500 gjentatte submit/cancel-sykluser |
| `tsc -p tsconfig.corecheck.json` | Bestått |
| `npm run smoke:09b` | Bestått |
| `npm run smoke:10` | Bestått |
| `npm run smoke:10b` | Bestått |
| `npm run smoke:10c` | Bestått |
| `npm run build:offline` | Bestått med tilgjengelig global TypeScript |
| `python tests/browser-production.py` | Offline Chromium: faktisk klikk på ovn og kiste, ordrepersistens ved lukk/åpne, kansellering fra PC og ovn, FIFO, køkapasitet og mobilvisning bestått |
| `python tests/browser-camera.py` | Kamera, zoom, inspeksjonsordre og ankomst, PC-nivåer, mobil og simulasjon uten RAF bestått |

Browserprøvene av den selvstendige HTML-filen lastet de faktiske filbytene som sideinnhold uten nettforespørsler. En direkte `file://`-prøve ble avvist av nettleserpolicyen (`ERR_BLOCKED_BY_ADMINISTRATOR`).

## Utestående / blokkere

- Miljøet har Node.js 22.16.0 i stedet for påkrevd 24.x. `npm ci --offline --ignore-scripts` stoppet med `ENOTCACHED` på `yocto-queue`. Ingen avhengigheter er endret. Full Vue-typekontroll, Prettier, ESLint, Vitest og Vite er **ikke** bekreftet. Nye Vitest-tester er lagt inn, men bare den avhengighetsfrie testkjøreren er kjørt.
- `.eslintrc.cjs`, `.prettierrc.cjs`, `jsRules.md`, `vueRules.md`, `sqlRules.md`, `O365DataObject.md` og `LLM-ENTRY.md` er ikke i den leverte pakken. Eksisterende `eslint.config.mjs` og `.prettierrc.json` er lest og beholdt. Ingen lintregler er deaktivert. Endringene er skrevet etter de tilgjengelige stilreglene, men komplett lintetterlevelse kan ikke påstås.
- Vue-grensesnittet er implementert i kildekoden; den uavhengige HTML-adapteren er den som faktisk er nettlesertestet.
- Ordre og beholdning lagres ikke ved omlasting før steg 20. Ingen faktisk transport, smelting, energiøkonomi eller endringer i romkartet er lagt inn. Reservasjonslogikken kan ikke fullføre en produksjonsordre ennå, som avtalt i stegene 11–13.

Neste nummererte steg: 14 – gå til Storage Coffin for en reservert produksjonsordre. Full prosjektverifikasjon er fortsatt en separat godkjenningsport.
