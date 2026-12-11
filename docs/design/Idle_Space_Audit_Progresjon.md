# Idle Space Game · Audit av ferdighetstrær og nivåer

**10. desember 2026** · Grunnlag v0.1 · Prototypeforslag 0.2

## 1. Hvor mye må spilleren styre?

Behold de ni fagene. La spilleren velge hva skipet skal prioritere, og la robotene huske valget. Bruk nye funn til å utfordre prioriteringen underveis.

Denne gjennomgangen vurderer ferdighetstrær og nivåer i Idle Space Game v0.1. Første audit ble gjort før nettsøk. Deretter undersøkte jeg forskning og utviklernes egne erfaringer. Andre audit bruker de samme seks spørsmålene og tester et alternativ.

### Tre beslutninger før prototypen

**Behold**  
Astronauten lærer av arbeidet sitt. Oppgraderingene blir gradvis mindre. Spilleren kan forlate en åpen fane uten å miste skipet. Ny teknologi kommer fra forskning og funn.

**Forenkle**  
Fjern valget av enkeltbonuser i tre rutineplasser. La passende roboter følge fagvalget automatisk. Vis ett relevant spørsmål når det faktisk er mulig å velge.

**Utsett**  
Legg forslaget om 135–225 ferdigheter til side. Først må vi se om samme ferdighet gir spilleren ulike grunner til å bruke den i forskjellige deler av reisen.

### Når lønner det seg å slå av utstyr?

I v0.1 deler alle aktive automatiserte fag på 18 XP i minuttet. Med identisk gruvedrift tar det ni ganger så lang tid å nå Mining 15 hvis åtte andre fag er aktive samtidig.

| Aktive fag | Mining XP/min | Tid til nivå 15 |
| --- | --- | --- |
| 1 | 18 | 6 t 37 min |
| 3 | 6 | 19 t 50 min |
| 9 | 2 | 59 t 30 min |

Tid fra nivå 1 til 15 med bare tilsyn. Alle fag jobber kontinuerlig. De tre tilfellene er regneeksempler, ikke observerte spilløkter.

> **Viktigste funn**  
> Nivåene varer evig i regnestykket. For at spilleren skal bry seg, må en gammel ferdighet fortsatt kunne endre det som skjer ved neste vrak. Det må prøves med spillere.

## 2. Hvor v0.1 er sårbar

Jeg vurderte først hva reglene belønner, hvor ofte spilleren må ta stilling og hvilken fremgang som faktisk kan merkes etter lang tid.

**1  Første valg**  
Nivå 3 koster 300 XP. Ved jevnt fordelt eget arbeid i tre fag tar det 15 minutter. Med ni fag jevnt fordelt tar det 45. I begge tilfeller kan flere valg bli klare samtidig.

**2  Menyarbeid**  
Tre milepæler per gren gir 54 effekter, men bare ni selvstendige A/B-valg. Etterpå skal spilleren velge opptil tre rutiner blant 27 aktive effekter. Grenbytte kan sette en rutine på pause.

**3  Automatisering**  
Slå av to av tre aktive fag, og Mining går fra 6 til 18 XP/min. Med eget arbeid gir en ordre på 100 sekunder 100 XP. Med 15 % raskere verktøy gir samme ordre bare 86,96 XP. Det rammer særlig endelige oppdrag.

**4  Sjeldne jobber**  
Et fag med 1 % av astronautens produktive tid trenger 198 t 20 min til nivå 15. Dermed kan et velfungerende skip gi få anledninger til å lære reparasjon. Tre fag med 280 XP hver åpner også den første rutineplassen før noen av de tre har en gren å bruke.

**5  Langtid**  
Siste nye greneffekt kommer ved 7 140 fag-XP. Den tredje rutineplassen kommer ved 19 440 samlet XP, etter 4 t 9 min ved maksimal opptjening eller 18 t rent tilsyn. Resten av variasjonen avhenger av verden og forskningen.

**6  Fravær**  
Ubrukte valg kan vente. Det er bra. Samtidig bør spilleren få vite hva som er gjort, hva som ble funnet og hvorfor noe eventuelt står stille etter et langt fravær.

### Hva blir igjen av en byggebonus?

| Eget arbeid | Nivå | Byggebonus | Tid for samme jobb |
| --- | --- | --- | --- |
| 10 t | 34 | 18,68 % | 84,26 s |
| 100 t | 109 | 25,31 % | 79,80 s |
| 1 000 t | 345 | 28,35 % | 77,91 s |
| 10 000 t | 1094 | 29,46 % | 77,24 s |

Kun Engineering, 1 XP/s og ingen andre bonuser. Tiden gjelder en ny jobb som tok 100 s fra start. Ved 1 000 timer går jobben 1,89 s raskere enn ved 100 timer. Gjentatt i stor skala kan gevinsten fortsatt bety mye.

## 3. Hva vet vi om motivasjon?

Antall valg alene gir ingen sikker grense for når et spill blir demotiverende. Det betyr mer for dette designet om spilleren forstår forskjellen og får se resultatet.

**Valgmengde  [1, 2]**  
En metaanalyse av 50 eksperimenter fant i snitt nær null effekt av flere alternativer, med stor variasjon. En senere analyse av 99 observasjoner fant større risiko når alternativene var vanskelige å sammenligne og folk var usikre på egne preferanser.

**Mestring  [3]**  
Fire spillstudier knyttet opplevelsen av valgfrihet og kompetanse til spillglede. Behold muligheten til å bestemme mål. Vis om dronen berget loggboken fordi spilleren valgte akkurat det.

**Innføring  [4]**  
Over 45 000 spillere prøvde varianter av opplæring i tre spill. Hjelp i riktig situasjon var nyttig i det mest kompliserte spillet. De to enklere spillene viste ingen tilsvarende tydelig effekt. Forklar en vanskelig avveining ved første relevante funn.

**Idle-spill  [5]**  
En analyse av 66 idle-spill beskriver hvordan spilleren går fra å utføre oppgaver til å planlegge. Det støtter at spilleren beholder ansvaret for hvor skipet leter, selv når robotene utfører hele oppdraget.

**Rolig utfordring  [6]**  
En masteroppgave med fem deltakere i gruppeintervjuet og 40 som fullførte dagbokstudien, viser blandede reaksjoner på fravær av straff. Noen likte utfordringer uten stort press. Test frivillige omveier som kan vente.

**Nysgjerrighet  [7]**  
I en undersøkelse med 482 deltakere var samspillet mellom usikkerhet og forventet belønning viktig. Et radiosignal kan røpe hvem som sendte det, men la spilleren lure på hvorfor det fortsatt sendes.

> **Begrensninger**  
> Valgstudiene handler i stor grad om forbrukervalg. Spillstudiene undersøker andre spill og ulike former for engasjement. Ingen fastslår at ni fag, én anbefaling eller en bestemt XP-sats virker i 1 000 timer.

## 4. Fire spill med relevante erfaringer

Utviklernes beskrivelser viser hva de har forsøkt og endret. De gir ingen kontrollert måling av hva som får spillere til å bli værende i dette spillet.

**A Dark Room  [8]**  
I et tidlig utkast kunne ilden dø hvis spilleren forlot fanen rett etter start. Utvikleren lot hjelperen holde ilden i gang og samle ved. Spilleren kunne komme tilbake til en ny mulighet og en fortelling i loggen.

**Melvor Idle  [9]**  
Da Township ble revidert, gikk tiden automatisk. Spillerne slapp å bruke oppsparte tidssteg og fordele arbeidere. Årstidene endret betingelsene. Det gir et konkret eksempel på å flytte variasjon fra menyer til omgivelser.

**Kittens Game  [10]**  
Utviklernes prinsipper anbefaler å gjenbruke eksisterende ressurser, la flaskehalser ha flere løsninger og holde aktiv innsats frivillig. Det passer et skip med få produksjonsledd og mange materialer.

**Factorio  [11, 12]**  
Utviklerne beskrev uendelig forskning som en frivillig bruk av overskuddsressurser. Senere påpekte de at én produktivitetsoppgradering ga lite å velge mellom sent i spillet. De knyttet også enkelte teknologier til faktiske oppdagelser.

### Hva endret vurderingen min?

**Før søket**  
Det var nærliggende å kutte antall fag, eller spre flere effekter utover stadig høyere nivåer. Begge deler lar spilleren sitte igjen med samme krav om å velge gren og deretter administrere overføringen til robotene.

**Etter søket**  
Behold de ni fagene. Reduser antall beslutninger som må tas på samme tid. La nye deler av universet endre hvilken arbeidsmåte som lønner seg. Bruk ni ulike fag som verktøy for å løse nye situasjoner.

> **Konsekvens for prosjektet**  
> Legg avansert informasjon i astronautpanelet. Den som liker å planlegge, kan åpne alt. En spiller som lar skipet gå i bakgrunnen, skal kunne nøye seg med én kort rapport.

## 5. Samme jobb bør gi samme XP

Jeg prøvde først 6 XP per aktivt fag i minuttet. Det løser delingen mellom fag. Det feiler likevel når flere roboter gjør den samme, avgrensede jobben raskere.

### Tre måter å belønne én asteroide på

Anta at asteroiden tilsvarer 60 minutter arbeid for én standarddrone. Seks like droner får jobben gjort på 10 minutter. Alle henter ut nøyaktig den samme totale mengden. Tallene viser XP for Mining.

| Droner | Aktive fag | Tid | v0.1 | Fast per min | Arbeidsverdi |
| --- | --- | --- | --- | --- | --- |
| 1 | 1 | 60 min | 1 080 | 360 | 360 |
| 1 | 3 | 60 min | 360 | 360 | 360 |
| 1 | 9 | 60 min | 120 | 360 | 360 |
| 6 | 1 | 10 min | 180 | 60 | 360 |
| 6 | 3 | 10 min | 60 | 60 | 360 |
| 6 | 9 | 10 min | 20 | 60 | 360 |

v0.1 deler 18 XP/min på aktive fag. Midtkolonnen gir 6 XP/min per fag. Siste kolonne gir 10 % av 3 600 poeng for asteroidens faktiske arbeid. Flere droner deler arbeidet.

### Forslag til prototype 0.2

**Fast arbeidsverdi**  
Bruk oppgavens normale arbeidstid ved standardutstyr som verdi. En jobb verdt 100 XP gir astronauten 100 XP også med raskere utstyr. En robot gir 10 XP for samme jobb. 40 % utført av astronauten og 60 % av robot gir 46 XP.

**Tell bare én gang**  
Før godskrevet fremdrift på objekt og arbeidstrinn. Avbrudd, bytte av robot, oppdeling av bestilling og ny skann av identiske data gir ingen ekstra XP. Ved fri flyging telles ny distanse. Ved utvinning telles uttatt råmasse før bonus.

**Hva koster det?**  
Én standardrobot går fra 18 til 6 XP/min når den jobber alene. Første gren tar da 50 minutter i ren automasjon mot 16 min 40 s. Med ni fag i drift går samme robot fra 2 til 6 XP/min. Første valg bør kunne nås gjennom astronautens startarbeid.

> **Den vanskelige avveiningen**  
> 50 droner med 50 ganger mer faktisk arbeid kan nå nivå 15 fra start på 23 min 48 s. Én bruker 19 t 50 min. Samme XP per jobb og fast XP per minutt kan ikke garanteres samtidig ved ulik produksjon. Prøv 10 % før satsen låses.

## 6. Hva består den nye testen?

Vi kan fjerne ekstra menyvalg og belønne utført arbeid mer konsekvent. Tempoet ved stor produksjon og lysten til å fortsette er fortsatt åpne spørsmål.

**1  Første valg  /  Åpent**  
Vis et fag når det er brukt. La fagvalget vente til nivå 3 og en situasjon der begge grenene gir mening. Ved flere klare valg vises bare det som gjelder oppgaven nå. Sikt mot at en ny spiller merker én nyttig forskjell i løpet av de første 20 minuttene.

**2  Meny  /  Forenklet**  
Behold A/B-valget. Nivå 8 og 15 utvider valgt gren automatisk. Kompatible roboter følger arbeidsmåten fra neste jobb. De tre rutineplassene og de separate valgene av enkeltbonuser bortfaller. Samlet nivå kan vises som reisehistorikk.

**3  XP  /  Delvis løst**  
Én og seks droner gir like mye XP for det samme arbeidet. Å starte et annet fag reduserer ikke lenger uttellingen for første fag. Stor produksjon kan likevel gi for rask progresjon. Test store flåter før videre utbygging.

**4  Sjelden bruk  /  Åpent**  
La Mechanics trenes på ekte slitasje og utbedring av gamle vrakdeler. Test Robotics ved reell oppgradering av en ny robotmodell. Hold kritiske reparasjoner, informasjon om batterirekkevidde og tilgang til loggbøker åpne fra start når riktig utstyr finnes.

**5  Langtid  /  Åpent**  
Samme arbeidsmåter skal gi forskjellige resultater når spor, energitilgang og målene om bord endrer seg. Etter nivå 15 utvikles faget fortsatt, men en ny situasjon må kunne gi mer enn enda en liten fartsbonus.

**6  Fravær  /  Forenklet**  
Behold trygg standardatferd og fri tilgang til detaljer. Ingen ferdighetsdialog stopper skipet. Ved retur viser loggen høyeste prioriterte funn, én endring om bord og et mulig neste mål. Lukket fane gir fremdeles ingen fremgang.

> **En ny risiko ved forenklingen**  
> Flere arvede effekter på én gang kan øke produksjonen kraftig. La robotene arve arbeidsmåten i første test. Utsett ekstra prosentbonuser fra overføringen. Målet er at valget merkes i handlingene om bord.

## 7. Hva gjør spilleren etter 1 000 timer?

Spilleren kan fortsatt ombestemme seg om hva som er verdt å lete etter. Skipet bør klare å følge den prioriteringen mellom besøkene.

### Et eksempel med én eksisterende skanner

**Første vrak**  
Et verksted sender samme feilkode hver natt. Vrakleser finner en intakt maskin. Signaljeger oppdager at det finnes en mottaker. Standardvalget berger det som kan lagres og tar vare på signalet.

**Senere i reisen**  
Maskinen er nå installert. Et annet vrak bærer det samme serienummeret. Med Signaljeger kan spilleren følge det manglende svaret. Med Vrakleser kan en drone hente en reservedel som får maskinen til å skrive ut den siste arbeidsordren.

**Når alt er automatisert**  
En gammel vedlikeholdsrobot bruker fremdeles strøm på å varme et tomt rom. Fortsetter du signalet, kan det lede til en søsterstasjon. Henter du regulatoren, kan den holde verkstedet varmt på skipet. Det andre sporet bevares for senere arbeid.

**Hva skipet viser**  
«Regulatoren i verkstedet virker. For første gang på 2 140 år registrerte den noen i rommet.» Den lille lampen tennes når astronauten går inn. Dette er et eksempel på en mulig historie, ikke fastsatt lore.

### Hvor mye endres selve nivået?

| Timer | v0.1 per fag | 0.2 per fag | v0.1 samlet | 0.2 samlet |
| --- | --- | --- | --- | --- |
| 10 | 6 | 10 | 18 | 32 |
| 100 | 19 | 34 | 59 | 103 |
| 1 000 | 62 | 109 | 189 | 328 |
| 10 000 | 199 | 345 | 599 | 1 038 |

Stresstest med ni fag kontinuerlig i drift, én standardrobot per fag og ingen egeninnsats. Arbeidsverdien er 60 poeng per minutt per robot før 10 % uttelling. Faktisk drift vil variere mellom fagene.

> **Krav til nye møter**  
> Et nytt navn, fargevalg eller høyere tall er ikke nok. En ny hendelse bør endre en mulig handling, konsekvensen av den eller forståelsen av en tidligere oppdagelse. Ingen nye obligatoriske menyer.

## 8. Når variasjonen blir forutsigbar

Et nytt vrak kan gi nøyaktig samme beslutning som forrige vrak. Jeg testet hva som skjer om spillet forsøker å unngå dette ved å sperre de to siste valgene.

I modellen kan en hendelse endre kursen, strømbruken, utvinningen, reparasjonsrekkefølgen, bruken av en vrakdel eller hva laboratoriet undersøker. Navn og farger teller ikke. Hvert møte er merket med én slik konsekvens.

### Gjentakelse i 1 000 møter per reise

| Mulige typer | Regel | Blant to siste | Som tre møter før |
| --- | --- | --- | --- |
| 6 | Fritt trekk | 30,5 % | 16,8 % |
| 6 | Sperr to siste | 0,0 % | 25,1 % |
| 3 | Fritt trekk | 55,6 % | 33,5 % |
| 3 | Sperr to siste | 0,0 % | 100,0 % |
| 3 | Tilpass sperre | 50,1 % | 24,8 % |
| 2 | Tilpass sperre | 75,0 % | 49,9 % |

Første prosent viser andel møter av samme type som ett av de to foregående. Siste prosent viser andel av samme type som nøyaktig tre møter tidligere. Målingene kan overlappe.

**Feilen**  
Med bare tre mulige typer tvinger en sperre mot de to siste frem en fast runde. Etter A og B må neste være C, deretter A, B og C igjen. Måling av kort gjentakelse alene ville gitt dette mønsteret toppkarakter.

**Forslag**  
Sjekk først hva skipet faktisk kan gjøre. Hold igjen opptil to nylig brukte typer bare når minst to muligheter blir igjen. Ved to typer kan de trekkes fritt. Med bare én type bør et vanlig funn få passere stille i loggen.

**Viktigere enn tall**  
La noen funn få følger senere. En berget maskin kan gjenkjenne et signal. Et tidligere valg kan gjøre en annen rute interessant. Behold spillerens valgte mål og pågående historier når noe skal trekkes tilfeldig.

> **Hva forsøket kan vise**  
> 100 reiser per rad, 1 000 møter per reise. Python 3.12, Random med frø 0–99, lik sannsynlighet blant tilgjengelige typer. Hver rad har et fast utvalg. Dette måler mønstre i en enkel modell. Det sier ingenting sikkert om når mennesker kjeder seg.

## 9. Hva bør bygges først?

Bygg én sekvens med Engineering, Mining og Exploration. Bruk samme gamle skip, samme romløsning og samme oppgaver i begge testversjonene.

### Kort test med nye spillere

**Oppsett**  
La 12 nye spillere prøve én versjon hver, seks med v0.1 og seks med 0.2. Trekk grupper tilfeldig og fordel erfarne idle-spillere jevnt. Bruk ferdige testlagringer for å gjøre valgene tilgjengelige til samme tid. Hold XP-satsene like i menytesten.

**Første 20 minutter**  
Spillerne bygger én seksjon, starter utvinning og undersøker et vrak. Registrer om de fullfører uten hjelp, antall menybytter før første nyttige valg og om de kan si hva roboten kommer til å gjøre.

**Etter en pause**  
La spillet gå i åpen fane i 30 minutter. Mål tiden fra retur til spilleren kan forklare siste funn og velge en relevant oppgave. Spør hva spilleren ønsket å følge opp, og om noe føltes som plikt.

### Test av et sent stadium

**To serier med vrak**  
Bruk en lagring som tilsvarer 1 000 timer. La 20 spillere prøve to serier på seks vrak hver. Bytt rekkefølge for halvparten. I den ene serien varierer uttrykk og navn. I den andre endrer tidligere funn hvilke handlinger som passer.

**Beslutningsregel**  
Gjør tid og forventet ressursverdi så like som mulig. Tilby et frivillig sjuende vrak. Se etter minst fire flere som velger å fortsette i serien med ulike handlinger, uten høyere medianstress på en skala fra 1 til 7. Spør også hvorfor de fortsatte.

**Test med stor flåte**  
Kjør med én, seks og femti droner. Kontroller identisk XP ved samme arbeid. Med fri tilgang til ressurser sjekker du om nye spillere passerer begge fordypningene før de har merket hva førstevalget gjør.

> **Terskel for neste runde**  
> Sikt mot at minst fem av seks nye spillere i 0.2 kan forklare robotens valg uten hjelp. Små utvalg gir signaler. Følg opp med en frivillig test over flere uker. En fremskutt lagring måler aldri lysten til å spille i 1 000 faktiske timer.

## 10. Kilder og beregninger

Kildene under kan åpnes direkte. Nummeret ved hvert funn peker til studien eller utviklerens egen beskrivelse. Nettkildene ble lest 10. desember 2026.

1. [Scheibehenne, Greifeneder & Todd · 2010. Can There Ever Be Too Many Options? A Meta-Analytic Review of Choice Overload](https://edoc.unibas.ch/entities/publication/1cd7cefa-8ab9-4be8-9a0f-5412feb5350d)
2. [Chernev, Böckenholt & Goodman · 2015. Choice overload. A conceptual review and meta-analysis](https://chernev.com/wp-content/uploads/2017/02/ChoiceOverload_JCP_2015.pdf)
3. [Ryan, Rigby & Przybylski · 2006. The Motivational Pull of Video Games](https://selfdeterminationtheory.org/wp-content/uploads/2020/10/2006_RyanRigbyPrzybylski_MandE.pdf)
4. [Andersen mfl. · CHI 2012. The Impact of Tutorials on Games of Varying Complexity](https://grail.cs.washington.edu/wp-content/uploads/2015/08/andersen2012tio.pdf)
5. [Alharthi mfl. · CHI 2018. Playing to Wait. A Taxonomy of Idle Games](https://doi.org/10.1145/3173574.3174195)
6. [Hwang · UC Santa Cruz, masteroppgave 2025. Player Engagement with Idle Games, kapittel 3–5](https://escholarship.org/content/qt0b07v51w/qt0b07v51w_noSplash_5f2385afebb49ef3e458511f62e2af5f.pdf)
7. [Tang & Kirman · 2024. Exploring Curiosity in Games. A Framework and Questionnaire Study of Player Perspectives](https://eprints.whiterose.ac.uk/id/eprint/210197/)
8. [Townsend & Rajan · utviklerkommentar. A Dark Room, s. 3–4. Hvorfor hjelperen overtar arbeidet](https://s3.us-east-2.amazonaws.com/amirrajan-public/design-process.pdf)
9. [Melvor Idle · 11. april 2023. Township Rework v1.1.2. Endringslogg for tidssteg, arbeidere og årstider](https://store.steampowered.com/news/posts/?enddate=1681275384&feed=steam_community_announcements)
10. [Kittens Game · utviklernes README. General Design Principles. Gjenbruk, alternative løsninger og frivillig aktivitet](https://github.com/nuclear-unicorn/kittensgame/blob/master/README.md#general-design-principles)
11. [Wube Software · 2016. Factorio, Friday Facts 161. Infinite Research and Blueprint Library](https://direct.factorio.com/blog/post/fff-161)
12. [Wube Software · 2023. Factorio, Friday Facts 376. Research and Technology](https://www.factorio.com/blog/post/fff-376)

### Slik kan tallene etterprøves

Utgangspunktet er Idle Space Game, Skill Trees v0.1, del 2–7. Nivå L krever 30 × (L − 1) × (L + 2) XP fra start. Velg det høyeste hele nivået kravet dekker. Samlet nivå bruker summen av fag-XP. Byggebonus i prosent er 30 × (L − 1) / (L + 19).

Arbeidstid i sekunder = grunntid / (1 + bonus i prosent / 100). Tid til nivå 15 = 7 140 / XP per minutt. Alle tider gjelder produktiv drift når ikke annet er angitt. Ved 60 % drift blir 19 t 50 min omtrent 33 t 3 min med åpen fane.

Analysen omfatter regler og regneeksempler. Den måler verken frafall, trivsel eller faktisk brukstid i en spillbar prototype. Forslag, scenarier og testgrenser er egne vurderinger.
