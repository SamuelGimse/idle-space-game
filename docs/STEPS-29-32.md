# Steg 28b–32 — verifikasjon

Utgangspunkt: 28 med eksisterende rombygging, produksjon, Pip, familie-AI, lyd og lagergrid. Ingen nye avhengigheter.

## Implementert
- Pilotsete: separat sitteanker og dybdesortering etter stolens plassering; armstøtte/kontroller i forgrunn. Midlertidig sittende kropp basert på godkjent idle-grafikk, ikke ferdig animasjonsatlas.
- Mennesker og roboter har separate kollisjonslag. Roboten foretrekker å rute rundt mennesker, men kan passere hvis nødvendig. Endret prioriteringsrekkefølge ved viking for å fjerne en påvist rundgang i lageret.
- Off/Low/Normal/High på smelteovnen. Én automatisk ordre om gangen, separat fra PC-kapasiteten, med eksisterende reservasjoner og transport. Ingen materialtap ved avslag eller strømbrudd.
- Fast prototypeverden med Svale-vrak og én jernasteroide; autopilot til sikre stoppunkter via synlighetsgraf. Rute og posisjon lagres. Manuell flyging klippes før hindringer.
- Ny ekspedisjon uten kiste og testmalm. Kisten kan hentes én gang ved stopp nær vraket. Før gjenfinning er lagerinventar og produksjon sperret, kisten skjult. Lagerplassen er reservert i romgeometrien.
- Asteroiden har åtte enheter. Utvinning bruker 40 W og åtte sekunder per enhet; direkte levering til lager i prototypen. Pause uten strøm, lagret delvis fremdrift og ny reservasjon ved levering. Ovn 60 W, begge kan drives av 100 W testsolpanel.
- Fast 30 Hz tidssteg uavhengig av grafikken; forsinket tid dreneres i avgrensede batcher. Taster slippes ved skjult fane. Ingen offline-opptjening ved innlasting.

## Kjørt
- Åtte nye node:test-grupper i `scripts/smoke-32.mjs`: begge menneskers passering av bot; automatisk produksjon med full PC-kø og Off midt i transport; priority-reservasjoner; trygg navigasjon og lagring; engangsfunn av kiste; full utvinnings-/byggekjede med strømpause og lagring; uttømming av asteroide; identisk tilstand etter 30 minutter med ulike timerfrekvenser.
- 54 000 simulasjonssteg per sammenligningskjøring, identisk full snapshot etter innhenting. Tidligere smoke 09b, 10, 10b, 10c, 13, 19, 23, 23c, 23d, 23e og 28 består. De gamle robotkollisjonsassertene er oppdatert til å kontrollere separate lag, ikke fjerne kollisjonskontroll av mennesker/vegger.
- TypeScript strict: `tsc -p tsconfig.corecheck.json`.
- Selvstendig HTML: `npm run build:offline` med tilgjengelig global TypeScript.
- Offline Chromium, `tests/browser-32.py`: manuell styring og visuelt sittebilde; bekreftet ny ekspedisjon, kurs til vrak, engangsfunn, kurs til asteroide, utvinning, lager, automatisk smelting med High, faktisk nytt rom, lagringsfil og korrekt materialregnskap. Deretter virtuelt klokkehopp på 30 minutter med RAF deaktivert. Ingen pageerror.

## Avgrensninger
- Standardoppstart er fortsatt testskip med 20 jernmalm. Navigation → New expedition (reset) er et eksplisitt valg. Dette nullstiller aktiv økt, ikke lagringsfilen på disk. Ingen full introduksjon/lore-sekvens ennå.
- Vrak og asteroide bruker foreløpige pikselillustrasjoner i navigasjonsvisningen; fast verden, ikke uendelig univers. Hindringsradius er en konservativ fast prototypeverdi, ikke dynamisk skrogfysikk. Utvinning og berging bruker abstrakt ekstern overføring, ikke ferdig gruveutstyr eller EVA. Avanserte strømprioriteter og flere maskiner gjenstår.
- Bakgrunnstest er akselerert/simulert; faktisk langtidsfrys/throttling på alle nettlesere er ikke verifisert. En nettleser kan stanse kjøring mens fanen er frosset; tiden tas igjen når den gjenopptas. Lagring ved lukking, reservekopi og flerfanebeskyttelse er steg 33–35.
- Full Vue/Vite/Prettier/ESLint/Vitest/IndexedDB er ikke godkjent. Tilgjengelig Node 22.16.0 og TypeScript 5.8.3; prosjektet krever Node 24 og låste avhengigheter. De separat navngitte prosjektreglene mangler. Ingen påstand om full lintetterlevelse.
