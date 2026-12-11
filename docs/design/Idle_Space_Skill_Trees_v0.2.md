# Idle Space Game · Ferdighetstrær og nivåer v0.2

**10. desember 2026** · Designplan 0.2 · Erstatter førsteutkastet til progresjon

## 1. Ferdighetstrær og nivåer

Du velger hva skipet skal gjøre først. Astronauten lærer av arbeidet, og robotene tar med seg prioriteringen videre. Et ubesvart valg kan vente hele reisen.

Ved den første blandede asteroiden trenger verkstedet jern. Skanneren har også funnet en tynn kobberåre. Vil du få veggen på plass først, eller skal dronen sikre kobberet mens riggen står her? Begge deler er mulig.

### Ni fag og ett valg om gangen

| Fag | Gren A | Gren B | PDF-side |
| --- | --- | --- | --- |
| Engineering | Skipsbygger | Montør | 5 |
| Mechanics | Feltmekaniker | Vedlikeholder | 5 |
| Crafting | Finmekaniker | Gjenvinner | 5 |
| Piloting | Presisjonspilot | Langdistansepilot | 6 |
| Mining | Volumdrift | Prospektør | 6 |
| Exploration | Signaljeger | Vrakleser | 6 |
| Robotics | Energitekniker | Koordinator | 7 |
| Logistics | Bærer | Ruteplanlegger | 7 |
| Research | Analytiker | Xenolog | 7 |

Velg en rad i PDF-en for å gå til fagets to grener. Hver gren har tre effekter. Det gir 54 effekter og ni valg som spilleren kan endre underveis.

### Hva er nytt i versjon 0.2?

**Arbeidet gir XP**  
Samme mengde arbeid med samme utfører gir lik erfaring uansett tidsbruk. Andre aktive fag reduserer ikke uttellingen.

**Skipet husker**  
De tre rutineplassene er fjernet. En egnet robot følger automatisk den valgte arbeidsmåten fra neste oppgave.

**Lang reise**  
Nivåene fortsetter uten tak. Nye funn kan forandre hva en gammel maskin betyr eller hvilken arbeidsmåte som passer.

> **Status  /  designforslag**  
> Dette er en ny spillplan. Tall, effekter og testmål er forslag til første spilltest. Se side 2 for starten, 3–4 for XP, 5–7 for trærne og 8–14 for skipet, reisen og testene.

## 2. Fra Svale til første fagvalg

Spilleren ser først et slitt skip, et vrak og en svart kiste. Når astronauten finner nøkkelen med den blå tråden, er lageret allerede klart til bruk.

### En mulig start på 20 minutter

**0–3 min   /   Svale**  
Berg Black Hole Storage Coffin. Kisten sorterer materialer straks. Astronauten legger nøkkelen merket 14 på kanten. Bergingslisten og serviceopptaket lagres i arkivet. Ingen tekst må leses.

**3–8 min   /   bygge**  
Autopiloten holder kursen. Astronauten bærer materialer til en ny seksjon og monterer den. Arbeidet synliggjør Logistics og Engineering. Kameraet blir på skipet.

**8–13 min   /   utvinne**  
Astronauten betjener skipets utvinningsutstyr og henter jern. Første felt er verdt 300 XP ved fullt eget arbeid. Mining når nivå 3. Ved et rent jernfelt er det ingenting å velge mellom ennå.

**13–20 min   /   velge**  
Det neste feltet har jern til byggeordren og en mindre kobberåre. Dermed har begge grenene en nytte. Et lite merke på utstyret viser at spilleren kan velge. Skipet fortsetter om merket blir stående.

| Hva skal vi hente først? | Mining på nivå 3 |
| --- | --- |
| Volumdrift | Jern først. Verkstedet kan fullføre veggen. |
| Prospektør | Kobber først. Rigg og drone tar jernet etterpå. |

Tidene er testmål for en aktiv start. I ren automasjon tar 300 XP 50 produktive minutter med én standardenhet. Det er ingen tidsfrist eller bonus for å velge tidlig.

> **Første synlige konsekvens**  
> Velges Prospektør, kommer kobberet først til kisten. Når åren er tom, fortsetter arbeidet med jernet. Et kort notat kan forklare hvorfor veggen fremdeles mangler en plate. Ingen popup stanser arbeidet.

## 3. Erfaring for utført arbeid

En ordre beholder verdien sin når du finner bedre verktøy. Arbeid utført av astronauten gir full erfaring, også når han følger oppgavekøen mens autopiloten flyr.

### Slik regnes erfaringen ut

Hver jobb har en fast verdi. Én enhet tilsvarer ett sekund med standardutstyr under normale forhold. For en delvis utført jobb teller bare ny fremdrift. Astronauten får 100 % for sin del og 10 % for delen utført av roboter, maskiner eller autopilot.

**XP = eget arbeid + 0,10 × automatisert arbeid**

| Jobb med verdi 100 | Astronaut | Automatikk | Fag-XP |
| --- | --- | --- | --- |
| Eget arbeid | 100 | 0 | 100 |
| 15 % raskere verktøy | 100 | 0 | 100 |
| Delt jobb | 40 | 60 | 46 |
| Full automasjon | 0 | 100 | 10 |

**Tell fremdrift én gang**  
Registrer hvilket objekt, arbeidstrinn og hvilken del av jobben som er fullført. Bytte av robot, kansellering eller oppdeling av en ordre gir ingen ekstra uttelling. Behold desimalene. Bildefrekvens skal ikke påvirke XP.

**Knytt XP til resultatet**  
Mining teller råmasse før utbyttebonus. Logistics teller godkjent mengde ved levering. Piloting teller ny distanse eller ny manøver. En omvei, en ekstra tur eller en lengre ventetid øker aldri verdien.

**Hold fagene atskilt**  
Når én robot leverer en del, gir det Logistics. Når delen monteres, gir selve monteringen Engineering. Robotics krever arbeid på roboten. Hvert fag bidrar med sin XP én gang til samlet nivå.

**Venting og gjentakelse**  
Ingen XP for kø, tomgang, blokkert vei, ren lading, selvpåført skade eller en kjent oppgave som gjenopprettes for å få ny uttelling. Et nytt funn på samme sted kan gi XP for den nye informasjonen.

> **Eksempel  /  en avbrutt reparasjon**  
> Astronauten fullfører 40 av 100 arbeidsenheter. En annen kritisk feil avbryter jobben. En robot overtar de siste 60. Loggen viser 40 + 6 = 46 XP i Mechanics. Ingen trenger å fordele poeng.

## 4. Én kurve for alle fag

Hvert fag starter på nivå 1. Samlet astronautnivå følger samme kurve med summen av fag-XP. Det viser hvor langt astronauten har kommet og krever ingen egne valg.

| Nivå | XP fra start | Eget arbeid | Én robot | Byggefart |
| --- | --- | --- | --- | --- |
| 2 | 120 | 2 min | 20 min | 1,43 % |
| 3 | 300 | 5 min | 50 min | 2,73 % |
| 5 | 840 | 14 min | 2 t 20 min | 5,00 % |
| 8 | 2 100 | 35 min | 5 t 50 min | 7,78 % |
| 15 | 7 140 | 1 t 59 min | 19 t 50 min | 12,35 % |
| 21 | 13 800 | 3 t 50 min | 38 t 20 min | 15,00 % |
| 25 | 19 440 | 5 t 24 min | 54 t | 16,36 % |
| 50 | 76 440 | 21 t 14 min | 212 t 20 min | 21,30 % |
| 100 | 302 940 | 84 t 9 min | 841 t 30 min | 24,96 % |

Referansetider ved 60 arbeidsenheter per minutt i ett fag. Raskere utstyr og flere jobber i parallell kan endre tiden. Byggefart er Engineering-bonusen ved det oppgitte nivået.

### Hva hvert nivå gjør

**1–2  /  Bruk faget**  
Første registrerte arbeid viser faget i astronautpanelet. Grunnbonusen vokser fra nivå 2. Nødvendige handlinger er tilgjengelige med riktig teknologi og utstyr.

**3  /  Velg retning**  
En ny retning blir aktuell når begge arbeidsmåtene er mulige. Spilleren kan velge gratis eller la skipet fortsette med standardregelen. Ingen poeng venter på å bli brukt.

**8 og 15  /  Fordypning**  
Aktiv gren får neste effekt automatisk. Hvis faget allerede er på nivå 15 ved første valg, følger alle tre effektene med. Ved bytte gjelder den nye grenen fra neste jobb.

**16 og videre**  
Grunnbonusen fortsetter mot en øvre grense. Forskning gir nye metoder, og oppdagelser gir de gamle metodene nye bruksområder. Ingen nullstilling av skip eller nivåer.

> **Tallgrunnlag**  
> Totalt XP-krav for nivå L = 30 × (L − 1) × (L + 2). Neste nivå koster 60 × (L + 1). Grunnbonus = fagets grense × (L − 1) / (L + 19). En grense på 30 % gir 15 % høyere fart ved nivå 21. En jobb på 100 s tar da omtrent 87 s og gir fortsatt 100 XP ved eget arbeid.

## 5. Verksted og vedlikehold

Når et rom skal tas i bruk, avgjør prioriteringen om laget åpner veien gjennom seksjonen eller kobler til den første maskinen først.

### Engineering

**Byggefart  +30 %**  
Monter nye rom og maskiner. Flytting av et ferdig rom gir ingen ny XP.

| Gren | Nivå 3 | Nivå 8 | Nivå 15 |
| --- | --- | --- | --- |
| Skipsbygger | Prioriter skroget langs neste gangvei. | Monter like skrogdeler i én arbeidsøkt. | Åpne ferdige gangfelt mens resten bygges. |
| Montør | Prioriter fundamentet til første maskin. | Klargjør neste maskin under funksjonstesten. | Start ferdig utstyr så snart strøm og adkomst er klare. |

Vis ved to byggbare delmål. Standard er å følge byggekøen. En påkrevd gangvei er alltid fri.

### Mechanics

**Reparasjonsfart  +35 %**  
Utbedre skade, faktisk slitasje eller en ny feil i en berget del.

| Gren | Nivå 3 | Nivå 8 | Nivå 15 |
| --- | --- | --- | --- |
| Feltmekaniker | Få stanset utstyr i gang før vanlig service. | Kjør på 50 % fra halvveis i reparasjonen. | Øk til 75 % ved samme punkt hvis maskinen tåler det. |
| Vedlikeholder | Ta den mest slitte delen før den stanser. | Sjekk naborommet under samme runde. | Samle småfeil som bruker samme reservedel. |

Vis ved flere vanlige feil. Standard er høyeste skadegrad først. Kritiske reparasjoner går foran alt.

### Crafting

**Sjanse for presisjonsdel  +20 pp**  
Lag nødvendige komponenter eller gjenvinn materiale fra et vrak.

| Gren | Nivå 3 | Nivå 8 | Nivå 15 |
| --- | --- | --- | --- |
| Finmekaniker | Velg det mest presise emnet som passer. | Bevar kvaliteten ved oppgradering. | Reserver beste emne til delen med størst slitasje. |
| Gjenvinner | Se etter brukte deler før ny produksjon. | Sorter ut intakte komponenter før smelting. | Erstatt et produksjonsledd med en godkjent vrakdel. |

Vis ved flere egnede emner. Standard er første gyldige oppskrift. Unike funn holdes utenfor smelteovnen.

Les én rad fra venstre mot høyre. Tallet ved fagnavnet er grensen for grunnbonusen. pp betyr prosentpoeng.

## 6. Kurs, råstoff og signaler

Skipet holder seg i verdensrommet. Spilleren kan styre selv, eller la autopiloten følge en valgt kurs mens astronauten arbeider om bord.

### Piloting

**Svingfart  +20 %   /   energisparing  15 %**  
Fly en ny strekning eller fullfør en ny innflyging. Det gir ingen XP å fly i ring.

| Gren | Nivå 3 | Nivå 8 | Nivå 15 |
| --- | --- | --- | --- |
| Presisjonspilot | Velg en rolig innflyging på skannesiden. | Tilpass siste bremsing til skipets masse. | Hold fast avstand til et vrak som driver. |
| Langdistansepilot | Velg kursen som sparer mest strøm. | Sammenlign to ruter med ladestopp. | Legg inn gunstig sollys langs valgt kurs. |

Vis ved to trygge ruter. Standard er korteste trygge vei. Rekkevidde vises fra start. Manuell styring går foran.

### Mining

**Materialutbytte  +25 %**  
Hent råstoff fra rommet. Tell uttatt masse før bonus. En tom asteroide forsvinner.

| Gren | Nivå 3 | Nivå 8 | Nivå 15 |
| --- | --- | --- | --- |
| Volumdrift | Ta laget som fyller byggeordren først. | Bruk ledig strøm til den største forekomsten. | Fortsett på neste synlige felt til ordren er dekket. |
| Prospektør | Ta kjente sporstoffer først. | Sorter tilgjengelige lag etter sjeldenhet. | Flytt riggen etter siste sporstoff hvis ingen ordre gjenstår. |

Vis når en ordre og et kjent sporstoff konkurrerer. Standard er nærmeste lag. Utstyret avgjør hvilke lag som nås.

### Exploration

**Relativ funnsjanse  +40 %**  
Kartlegg nye signaler, vrak og fenomener. Bare nye data fra en ny skann gir XP.

| Gren | Nivå 3 | Nivå 8 | Nivå 15 |
| --- | --- | --- | --- |
| Signaljeger | Følg retningen til det svakeste nye signalet. | Skill ekko fra uavhengige kilder. | Krysspeil to signaler og snevre inn søket. |
| Vrakleser | Undersøk datakjernen før resten av vraket. | Marker rom med intakte maskiner. | Koble serienummer til tidligere funn om bord. |

Vis ved et vrak med både signal og utstyr. Standard er nærmeste mål. Sikre tilgjengelige logger i alle grener.

Les én rad fra venstre mot høyre. Tallet ved fagnavnet er grensen for grunnbonusen. pp betyr prosentpoeng.

## 7. Roboter, last og forskning

Transport, kalibrering og analyse er tre ulike jobber. Robotens utstyr avgjør hva den kan utføre. Hvert arbeidstrinn gir erfaring i ett fag.

### Robotics

**Lavere forbruk etter kalibrering  25 %**  
Sett en robot i drift eller test en reell endring av modell, verktøy eller maskinvare.

| Gren | Nivå 3 | Nivå 8 | Nivå 15 |
| --- | --- | --- | --- |
| Energitekniker | Velg lader etter reisetid og ventetid. | Forskyv lading ved en travel stasjon. | La to roboter avløse hverandre før lading. |
| Koordinator | Send en robot med riktig verktøy først. | Samle jobber som bruker samme verktøy. | Gi en påbegynt jobb videre når en robot må lade. |

Vis når to roboter kan dele arbeid. Standard er nærmeste egnede enhet. Navnebytte og omstart gir ingen XP.

### Logistics

**Bæreevne  +50 %   /   gangfart med last  +20 %**  
Lever etterspurt last. Avstand, antall turer og venting endrer ikke verdien av leveransen.

| Gren | Nivå 3 | Nivå 8 | Nivå 15 |
| --- | --- | --- | --- |
| Bærer | Samle last til samme rom. | Ta med ferdige deler på returen. | Bytt last med en møtende robot ved felles stopp. |
| Ruteplanlegger | Velg en ledig vei ved kø. | Kombiner flere stopp langs samme vei. | Fordel samtidige leveranser på ulike dører. |

Vis ved to leveranser med felles rute. Standard er eldste ordre først. Uendelig lagerplass gjelder bare kisten.

### Research

**Forskningsfart  +30 %**  
Gjennomfør nye forsøk eller analyser ny informasjon i et laboratorium.

| Gren | Nivå 3 | Nivå 8 | Nivå 15 |
| --- | --- | --- | --- |
| Analytiker | Velg neste prøve fra et kjent fagfelt. | Gjenbruk målinger i beslektede forsøk. | Del måledata med andre laboratorier. |
| Xenolog | Undersøk et ukjent fragment først. | Koble tegn fra samme sivilisasjon. | Merk vrakdeler som kan avklare et åpent spørsmål. |

Vis ved en kjent prøve og et ukjent funn. Standard er køens rekkefølge. Låste forskningsmål og forutsetninger går foran.

Les én rad fra venstre mot høyre. Tallet ved fagnavnet er grensen for grunnbonusen. pp betyr prosentpoeng.

## 8. Når robotene overtar

Velg gren én gang. Neste gang en kompatibel robot starter en jobb i faget, følger den samme prioritering. En jobb som allerede har startet, kan fullføres uten omplanlegging.

**Rekkefølge**  
Alle vanlige jobber kan automatiseres. Kritiske feil kommer først. Deretter følger skipet direkte ordre og låste prioriteringer. Når flere oppgaver er like viktige, avgjør valgt gren. Ved likhet går den eldste først. Uten valg gjelder standardregelen under hvert tre.

**Ett forslag**  
Vis bare det valget som passer oppgaven spilleren ser på. Hvis ingen oppgave er valgt, bruk den første aktuelle jobben i køen. Resten ligger i astronautpanelet. Ingen påminnelse for hvert nivå.

**Utstyr og teknologi**  
En ferdigforsket og montert rigg med strøm virker på Mining 1. Mining 100 erstatter aldri en rigg. Dersom en greneffekt mangler utstyr, bruker skipet den vanlige metoden og viser hva som mangler ved klikk.

**Hva som overføres**  
Robotene følger grenens regler. De får ingen ekstra kopi av astronautens tallbonuser. Robotics kan redusere batteribruken ved direkte kalibrering av en enhet. Kalibrering erstatter forrige verdi på samme enhet.

### To gangmønstre i samme romsystem

| Gangmønster | Innredning | Frie ruter |
| --- | --- | --- |
| Rundt midten | Kisten i midtsonen på 3 × 3. Fire bruksruter. | 72 av 81 |
| Kryss i rommet | Fire fylte hjørner på 2 × 2 med fri passasje. | 65 av 81 |

Plassering følger Romtester.json v1. Rommet er 9 × 9 ruter à 64 piksler. Bare midtsonen og hjørnene kan møbleres. Dette er plantegninger for ferdighetssystemet.

> **Jobben har et fysisk sted**  
> En arbeidsplass må ha minst én tilgjengelig bruksrute. Alle frie gulvruter skal henge sammen. Hvis en vei blokkeres, venter jobben uten XP og neste mulige jobb kan starte. En ferdighet kan aldri la en figur gå gjennom en maskin.

## 9. Det astronauten tar med seg

Selv på et helautomatisk skip er astronauten den eneste som kan få hjemmelyset til å tennes. Spilleren bestemmer hvilke spor som får bli en del av hjemmet.

### Spor fra «Etter stillheten»

**Lyset i 15**  
Kopien fra Svale ligger i arkivet. Laboratoriet kan gjenopprette opptaket, eller spilleren kan finne den intakte kopien. Begge veier gir tilgang til tegningen når sporet er løst. Ingen gren låser fortellingen.

**Hjemmelyset**  
En vanlig maskin lager lyset av kobber og glass. Nøkkelen blir på kisten. Bryteren følger et valgt rom, og en lysstripe festes på en annen vegg. Når astronauten forlater cockpiten for å hente kaffe, slukner lyset ved senga. En robot tenner det aldri.

**Post til tomme hus**  
Fire funn kan leses i hvilken som helst rekkefølge. En drone kan hente kortet, og autopiloten kan lagre koordinatene. Bare spillerens egen kvittering plasserer en ny prikk på postkartet. Produksjonen fortsetter selv om brevet blir liggende.

**Garderoben**  
Ved Glødveven avdekker en temperaturserie to navn ved siden av en blå spiral. En plate kan plasseres ved smelteovnen. Hver gang ovnen kjøles ned, glir navnene forbi hverandre.

### Når spilleren kommer tilbake

| Skipslogg | Siden sist |
| --- | --- |
| FUNN | Svale   /   Serviceopptaket fra Kveldssida er lagret. |
| OM BORD | Dronen hentet kobber først. Veggen er nå på plass. |
| NESTE SPOR | Åpne bergingslisten når du vil undersøke nøkkelen. |

Eksempel på tre korte linjer i skipets logg etter 30 minutter i åpen fane. Spilleren åpner opptak selv. Ingen obligatorisk avspilling, nedtelling eller tap av sjeldne funn. En lukket spillfane gir ingen fremgang.

> **Astronautens rolle**  
> Romdrakt og verktøy gir egne utstyrsbonuser, og astronauten får full erfaring for arbeidet han gjør. Personlige minner og valg kan endre hjemmet uten å bli flaskehalser for automatisering.

## 10. Nye grunner til å bruke gamle fag

En ny hendelse bør endre hva spilleren kan gjøre, hva handlingen fører til eller hvordan et tidligere funn blir forstått. Det skal også være plass til lange, stille strekk.

### Samme ni fag i seks forskjellige miljøer

**Nærleia**  
Kveldssida. En gammel bergingsliste kan koble et lys i gangen til noe som allerede ligger på kisten. Vrakleser finner delene først. Signaljeger følger det gjentatte signalet.

**Månehavet**  
To lavvann. Flytt strøm mellom droner i isfeltet og en rigg i de øvre gasslagene. Et nært byggebehov kan gjøre is mer interessant enn et sjeldent stoff. Skipet lander aldri.

**Skipsåkeren**  
Den åpne gata. Velg trygg innflyging til en bøye eller fortsett mot skolen i det gamle kartet. Et tidligere kart gjør svingen i rekken av vrak forståelig.

**Glødveven**  
Garderoben. Et nytt temperaturforløp gir laboratoriet noe å sammenligne med en lagret prøve. Den gamle smelteovnen får en synlig funksjon i historien.

**Slagverket**  
Det åttende slaget. Skanneren lagrer hele sveipet ved første passering. Et senere funn i en vedlikeholdslogg gjør at opptaket kan tolkes som musikk. Spilleren kan selv starte det i cockpiten.

**Skyggehagen**  
Avtrykket. Kartet over panelene er et fullverdig funn. Hvis et av de små dyrene vender tilbake, kan kartet sammenlignes med det nye omrisset. Ingen oppskrift eller ferdighet krever dette sjeldne møtet.

**Etter nivå 15**  
Nye funn kan åpne skjulte forskningsfelt. Køen tar kjente forutsetninger først. Fullført teknologi blir tilgjengelig for hele skipet. Frivillig forskning kan bruke overskudd på stadig mindre forbedringer uten sluttnivå.

> **Når neste tilfeldige møte velges**  
> Respekter valgt rute, lagrede historier og utstyr først. Grupper mulige møter etter hva de endrer. Med fire eller flere typer kan de to siste holdes igjen. Med tre kan bare den siste holdes igjen. Med to trekkes begge fritt. Ved én type går vanlige funn stille til loggen. Ved null fortsetter reisen.

## 11. Hva endret seg om bord?

I vanlig visning ser spilleren resultatet. Ett klikk på en maskin viser jobben, hvem som utfører den og hvorfor den eventuelt står stille. Detaljene om erfaring og utstyr ligger hos astronauten.

### Eksempel fra astronautpanelet

| Exploration | Vrakleser er valgt |
| --- | --- |
| Nivå 8 | 2 340 XP totalt. 240 av 540 XP til nivå 9. |
| Siste jobb | Dronen leste en ny datakjerne. 20 XP. |
| Nå | Marker rom med intakte maskiner. |
| Neste effekt ved 15 | Koble serienumre til tidligere funn. |
| Bytt til Signaljeger | Følg svake signaler og skill ut ekko. |

Eksemplet bruker en datakjerne med arbeidsverdi 200. Et bytte koster ingenting og får virkning fra neste jobb. Spilleren kan lukke panelet uten å svare.

### Slik virker bonusene

**Tid og strøm**  
Summer bonuser som gjelder samme egenskap. Del normal tid på én pluss fartsbonusen som desimaltall. Samlet innsparing på strøm eller batteribruk begrenses til 60 %.

**Funn og kvalitet**  
Ved 5 % opprinnelig sjanse gir 20 % relativ bonus 6 % sjanse. Fem prosentpoeng gir 10 %. Øvre grense er 100 %. Trekk sjeldenhet én gang per kilde. Ny skann eller innlasting gir ingen ny trekning.

**Deler og slitasje**  
En presisjonsdel forlenger tiden til neste service med 10 %. Bruk slike deler automatisk der de passer, med mindre en prioritering reserverer dem til en annen jobb.

**Materialer**  
Bedre utbytte reduserer svinn. Resultatet kan aldri overstige tilgjengelig råmasse. Demontering av egne deler gir høyst materialene som gikk med. Samme del gir ingen ny XP i en slik runde.

> **Når skipet sjelden går i stykker**  
> Gi Mechanics arbeid med gamle deler fra vrak. Gi Robotics en reell test når en ny modell tas i bruk. Mål hvor lenge det går mellom slike oppdrag. Ved lange opphold kan en frivillig bergingsjobb gi mer øvelse uten at skipet må få flere feil.

## 12. Hva skjer med femti droner?

Farten begrenses av skipets strøm, ladere, prosesseringskapasitet og tilgjengelige arbeid. Vi prøver én sats på 10 % for automasjon uten et eget XP-tak for store flåter.

### Test A   /   Samme asteroide

Asteroiden har en fast arbeidsverdi på 3 600. Hver standarddrone klarer 60 enheter per minutt. Tallene forutsetter full kapasitet, jevn fordeling og ingen reisetid.

| Droner | Tid til tømt | Total verdi | Mining XP |
| --- | --- | --- | --- |
| 1 | 1 t | 3 600 | 360 |
| 6 | 10 min | 3 600 | 360 |
| 50 | 1 min 12 s | 3 600 | 360 |

### Test B   /   Fri tilgang til råstoff

| Droner | XP/min | Tid til nivå 3 | Tid til nivå 15 |
| --- | --- | --- | --- |
| 1 | 6 | 50 min | 19 t 50 min |
| 6 | 36 | 8 min 20 s | 3 t 18 min 20 s |
| 50 | 300 | 1 min | 23 min 48 s |

En stor flåte kan passere fordypningene raskt. Mål fagnivået når skipet for første gang kan drive 50 droner. Hvis nivå 15 allerede er passert, er det grunnbonusen som påvirkes. Et ubrukt valg beholder alle opptjente effekter.

### Lang drift med ni fag

| Åpen spilletid | Nivå per fag | Samlet nivå | Byggefart ved eget arbeid |
| --- | --- | --- | --- |
| 10 t | 10 | 32 | 9,31 % |
| 100 t | 34 | 103 | 18,68 % |
| 1 000 t | 109 | 328 | 25,31 % |
| 10 000 t | 345 | 1 038 | 28,35 % |

Én standardenhet per fag i kontinuerlig drift. Hvert fag får 360 XP/t. Dette er en stresstest. Sjeldne jobber som kalibrering vil forekomme langt sjeldnere i en virkelig spilløkt.

> **Hvis tempoet blir feil**  
> Sjekk først at ny produksjon faktisk er nytt arbeid. Dersom de fleste hopper forbi førstevalget, test en lavere fast automatikkandel på identiske lagringer. Mål også om én drone da bruker for lang tid. Unngå en delt pott som belønner å stenge andre fag.

## 13. Dette må holde i første prototype

Test først Engineering, Mining og Exploration med ett lite skip og ett vrak. Bruk de samme oppgavene i begge versjoner. Resten av trærne kan vente til valgene er forståelige.

### Kontroller reglene

**Arbeid og avbrudd**  
En 100-poengs jobb med 40 % egeninnsats gir 46 XP også etter omfordeling, ny lasting og bytte av robot. Samme asteroide gir 360 XP med én, seks og femti droner. Andre aktive fag skal ikke endre dette.

**Tidlig og sent valg**  
Tre fag på 280 XP gir samlet nivå 5 og ingen valg. La så ett fag nå nivå 15 før det første valget. Ett valg skal gi alle tre effektene. Bytt gren uten tap eller ny beregning av tidligere jobber.

**Åtte timer borte**  
Ved nok nytt arbeid gir én standarddrone 2 880 XP på åtte timer, altså Mining 9 fra start. Lukket fane gir 0 XP. Et ulest arkivfunn stopper aldri produksjonen, og en kritisk reparasjon kan avbryte en jobb.

**Fysiske begrensninger**  
Test dør og bruksrute etter rotasjon og speiling i begge romtypene. Hjemmelyset tar ingen gulvplass. Skannerdata, loggbøker og batterirekkevidde skal være tilgjengelige med riktig utstyr, uansett fagvalg.

### Kontroller opplevelsen

**Tolv nye spillere**  
Fordel tilfeldig med seks per versjon. Gi lik XP og tell menybytter. Etter 20 minutter skal minst fem av seks i 0.2 kunne forklare hva dronen prioriterer. Etter 30 minutters fravær måles tiden til de kan forklare siste funn og velge neste mål.

**Tjue erfarne spillere**  
Bruk en lagring fra time 1 000. Alle prøver to serier à seks vrak. Bytt rekkefølge for halvparten. Den ene varierer utseende. Den andre varierer konsekvenser. Hold tid og forventet belønning lik. Tilby et sjuende vrak frivillig etter hver serie.

> **Beslutningsregel for videre arbeid**  
> Se etter minst fire flere som velger et sjuende vrak i serien med ulike konsekvenser, uten høyere medianstress på en skala fra 1 til 7. Følg opp med frivillig spill over flere uker. Små utvalg gir bare foreløpige svar.

## 14. Hva versjonen bygger på

Ferdighetsplan 0.1, den vedlagte progresjonsauditen, Romtester v1 og loreutkastene «Lyset i 15», «Atlas over den mørke ruta» og «Post til tomme hus» ligger til grunn.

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

### Fra kunnskap til spillregel

Kildene 1–4 ligger bak valgene om gradvis innføring og tydelige konsekvenser. Kildene 5–8 støtter at planlegging, nysgjerrighet og fravær kan få plass i samme spill. Eksemplene 9–12 ligger bak gjenbruk av systemer og frivillig langsiktig vekst.

Lenkene er videreført fra auditen 10. desember 2026. Eksemplene knytter eksisterende loreutkast til mulige arbeidsmåter. Satser, nye effekter og mål for spilltest er designforslag. Ingen måling av motivasjon eller frafall foreligger ennå.
