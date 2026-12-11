# 28b — Sitteanker, aktørtrafikk og automatisk maskinproduksjon

## Sitteanker
- Hold gangmål og renderanker adskilt. Callum skal komme frem til pilotsetets brukspunkt før han sitter.
- Tegn stolens bakgrunn, aktøren på stolens eget anker med stolens dybde, og stolens fremre armstøtte/kontroller sist. Ikke klipp hodet bak stolgrafikken.
- Bruk godkjente sitteanimasjoner når de finnes. Midlertidig sittende positur er tillatt, men merkes som prototype.
- Test ankomst, manuell styring, avbrudd/reising og visning ved ulike zoomnivåer. Utvid sitteankere til lenestol, TV og spiseplasser i senere animasjonsarbeid.

## Kollisjon
- Mennesker ignorerer roboters gulvreservasjoner; roboter kan også passere mennesker hvis det ikke finnes en ledig alternativ rute.
- Roboter forsøker å vike/rute rundt mennesker når det er mulig, uten å stoppe menneskers bevegelse.
- Menneske–menneske og robot–robot har egne harde reservasjoner. Last og aktivt arbeid får prioritet ved viking. Alle aktører følger vegger, stengte dører og faste møbler. Dører kan ikke lukkes på aktører.
- Tillat menneske og robot på samme rute i lagringer, men avvis overlapp innen samme kollisjonsgruppe.
- Test passering for både Callum og Ellie, robot i dør, leveranse, og lagring med overlapp. Flere roboter testes videre i M7.

## Automatisk maskinprioritet
- Maskinmenyen tilbyr Off / Low / Normal / High. Oppgaven genereres fra oppskrift, tilgjengelige materialer, strøm og ledig produksjonskapasitet.
- Off: ikke start nye automatiske ordre. Uavhentet automatisk reservasjon frigjøres; påbegynt last og produksjon ferdigstilles sikkert.
- Low: venter når manuelt arbeid er prioritert. Normal: manuell produksjon får velge neste ledige plass først. High: automatisk ordre får forrang for andre reserverte ovnsordre når den neste plassen fordeles. Ikke stjel reserverte materialer, avbryt fysisk last eller hopp over familiens faste rutiner.
- En aktiv automatisk ordre per maskin i første versjon. Interne automatordrer bruker ikke manuelle PC-køplasser. Vis faktiske reserverte materialer og automatordre i produksjonspanelet. Arbeidere tildeles gjennom eksisterende transportpolicy.
- Manglende malm eller strøm genererer ikke uendelige ventende ordre. Ny malm kan vekke ventende ordre; ferdig produkt føres tilbake til lager og kan brukes av byggeprosjekter.
- Lagre prioritet, automatordre og fremdrift. Test full PC-kø, råstoffmangel, strømbrudd, skifte av prioritet, avbestilling og gjenopptakelse.
- Første implementasjon gjelder smelteovnen. Fremtidig utstyr skal gjenbruke mønsteret med egne oppskrifter, produksjonskapasitet og prioritet i felles ressurs-/energisystem. Flere parallelle produksjonskjeder kommer senere.
