# Til kodechatten — Reid spriteintegrasjon (prioritert, ikke godkjent ennå)

**Ny kilde:** `image(5).webp` er karakterfasiten. Ikke bruk Reid-Character-Atlas-v4 eller tidligere redesign.

Ny `Reid-Walk-v2.zip` inneholder gangtest, originalkilde, korrigert atlas og maskinlesbart register. **Visuell godkjenning fra brukeren gjenstår. Ikke erstatt produksjonsfigurene før den er gitt.**

Når brukeren godkjenner: importer atlas med fixed foot anchor, retning fra faktisk bevegelsesvektor (S/W/E/N) og avstandsbasert fase. Fire retninger, åtte walk-bilder per retning og original idle. Ikke vend kroppen eller reverser klipp for å korrigere feil føtter. Ikke reskaler til en annen kildetetthet uten sammenligning ved faktisk spillvisning. Behold Ellie som autonom figur og kjøkkenhagen i startskipet.

Neste tegne-/integrasjonsoppgave: `character-state-register.json` har 185 Callum-klipp, 150 Ellie-klipp og 50 familiehendelser. Walk er test, idle er ett originalbilde per retning; øvrig artStatus er notDrawn. Implementer ikke tomme/statiske kopier som om de var ferdige animasjoner. Bruk kropp + separate håndholdte props + uavhengige møbler/maskinnivåer + lys/effekter. Callum bruker fast PC, ikke bærbar.

Les prosjektets regler før kodeendringer. Behold eksisterende navigasjon, kollisjon, rommål og simulasjonsregler. Test begge føtter i fire retninger, stopp, vending, reell spillhastighet og kontaktankere før resten av grafikken tas inn. Full lint/typecheck/build/test må kjøres i det faktiske prosjektet.

Denne meldingen er lagt i biblioteket som overlevering, ikke sendt direkte til den aktive kodechatten.
