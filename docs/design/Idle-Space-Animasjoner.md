# Idle Space Game · Animasjoner og spriteark

Produksjonsliste v0.1 · 10. desember 2026 · Astronautens liv om bord

**Start med `crew03Walk.png`.** Bruk figur 03, Juno Vega i historieutkastet. Tegn 16 bilder på et ark på 96 × 128 piksler. Prøv det i rommet før du lager varianter til de 13 andre figurene.

**Omfang**  
158 klipp fordelt på 20 animasjonsark. I tillegg kommer åtte ark med løse deler, 22 effekter som styres av kode og 26 eksisterende PNG-filer fra grafikkprøven. Ingen nye PNG-er er tegnet i denne leveransen.

**Les først**  
[Arkoversikt](#arkoversikt) · [Animasjoner](#animasjoner) · [Aktiviteter](#aktiviteter) · [Historier](#historier) · [Samspill](#samspill) · [Figurer](#figurer) · [Rekvisitter](#rekvisitter) · [Effekter](#effekter) · [Eksisterende grafikk](#eksisterende-grafikk) · [Tegneregler](#tegneregler)

## Første gangtest

| Rad | Retning | Kolonne 0 | Kolonne 1 | Kolonne 2 | Kolonne 3 |
| --- | --- | --- | --- | --- | --- |
| 0 | Sør | Hvile | Venstre fot fram | Samle | Høyre fot fram |
| 1 | Vest | Hvile | Venstre fot fram | Samle | Høyre fot fram |
| 2 | Øst | Hvile | Venstre fot fram | Samle | Høyre fot fram |
| 3 | Nord | Hvile | Venstre fot fram | Samle | Høyre fot fram |

Figurrammen er 24 × 32 px. Fotankeret er (12, 32). Spill av kolonnene **1 → 2 → 3 → 0** ved 8 bilder/s. Stopp i kolonne 0. Test at øst med høyre fot fram starter ved (72, 64).

**Neste prøve**  
La astronauten gå bort til kaffemaskinen. Bruk `press`, `brewStream`, `take`, `carryWalk`, `sip` og `putDown`. La koppen følge hånda. Prøv å avbryte med `tuckAway`. Gjenta med figur 01 etter at det faste kruset er skilt fra figuren.

## Produksjonsrekkefølge

| Fase | Leveranse | Klipp | Bilder | Test |
| --- | --- | --- | --- | --- |
| P0 | Gange og cockpit | 7 | 98 | Begynn med crew03Walk.png. Test hvile, begge dører, sengekant og pilotsete. |
| P1 | Første døgn | 59 | 931 | Kaffe, leggetid, arbeid, PC, musikk og avbrudd. Prøv å fullføre en runde på PC-en etter en ordre. |
| P2 | Flere vaner | 74 | 882 | Utvid med de øvrige hobbyene, transportroboten og de sju historiene. |
| P3 | Personlige scener | 18 | 117 | Velg én figur om gangen. Bruk den eksisterende rekkefølgen fra figurvalget. |

**2 028 bilder** i animasjonsarkene omfatter hver oppførte retning én gang. De 143 løse delene opptar 185 celler, inkludert fire vinkler per hode. Tallene er forslag til produksjon. De omfatter én utgave av hver mal. Eventuell omtegning for de andre kroppene kommer i tillegg.

## Arkoversikt

| ID | Planlagt PNG | Fra | Celle i px | Anker | Kol. × rader | Ark i px | Innhold |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A00 | `crew03Walk.png` | P0 | 24 × 32 | 12, 32 | 4 × 4 | 96 × 128 | Gangsyklus med hvile i første kolonne |
| A01 | `crewMotion.png` | P0 | 24 × 32 | 12, 32 | 6 × 24 | 144 × 768 | Ganglag, retninger og sitteplasser |
| A02 | `crewHands.png` | P1 | 40 × 40 | 20, 36 | 6 × 52 | 240 × 2080 | Kopp, knapper, verktøy og last |
| A03 | `crewReactions.png` | P1 | 40 × 48 | 20, 44 | 7 × 30 | 280 × 1440 | Synlige reaksjoner, pauser og hilsener |
| A04 | `crewBed.png` | P1 | 64 × 56 | 32, 44 | 7 × 33 | 448 × 1848 | Seng, oppvåkning og liggende lesing |
| A05 | `crewGalley.png` | P1 | 48 × 48 | 24, 42 | 6 × 28 | 288 × 1344 | Kjøkken, vask og stell |
| A06 | `crewDuty.png` | P0 | 48 × 48 | 24, 42 | 6 × 40 | 288 × 1920 | Cockpit, maskinrunde og faktisk arbeid |
| A07 | `crewScreen.png` | P1 | 48 × 48 | 24, 42 | 7 × 52 | 336 × 2496 | Spill, film og reaksjoner fra stolen |
| A08 | `crewMusic.png` | P1 | 64 × 56 | 32, 48 | 10 × 18 | 640 × 1008 | Dans, feiing, takt og instrumenter |
| A09 | `crewActive.png` | P2 | 64 × 48 | 32, 42 | 8 × 9 | 512 × 432 | Trening og bevegelse på gulvet |
| A10 | `crewHobbies.png` | P1 | 48 × 48 | 24, 42 | 6 × 36 | 288 × 1728 | Lesing, håndarbeid, foto og modellbygging |
| A11 | `crewSignature.png` | P3 | 64 × 56 | 32, 48 | 10 × 14 | 640 × 784 | Ett personlig tillegg per valgt figur |
| B01 | `botMotion.png` | P2 | 32 × 32 | 16, 28 | 6 × 25 | 192 × 800 | Transportrobot med arm og separat last |
| B02 | `scoutDrone.png` | P3 | 24 × 24 | 12, 18 | 4 × 2 | 96 × 48 | Liten drone ved frontruta |
| D01 | `doorHorizontal.png` | P0 | 48 × 16 | 24, 16 | 3 × 1 | 144 × 16 | Mellombilder i vannrett vegg |
| D02 | `doorVertical.png` | P0 | 16 × 48 | 8, 48 | 3 × 1 | 48 × 48 | Mellombilder i loddrett vegg |
| E01 | `bedLayers.png` | P1 | 48 × 48 | 24, 44 | 6 × 16 | 288 × 768 | Dyne og seng foran og bak kroppen |
| E02 | `galleyMotion.png` | P1 | 32 × 40 | 16, 36 | 6 × 5 | 192 × 200 | Bevegelige deler på kjøkkenet |
| E03 | `monitorContent.png` | P1 | 14 × 9 | 0, 0 | 8 × 8 | 112 × 72 | Små motiv for PC og TV |
| E04 | `workshopMotion.png` | P1 | 32 × 32 | 16, 28 | 6 × 7 | 192 × 224 | Arbeidsbenk og hobbyprosjekter |
| U01 | `crewDetails.png` | P0 | 24 × 32 | 12, 32 | 4 × 14 | 96 × 448 | Figurhoder, hår, briller og hodeplagg |
| U02 | `crewFaces.png` | P2 | 16 × 12 | 8, 6 | 6 × 2 | 96 × 24 | Uttrykk på figurens ansiktslag |
| U03 | `handItems.png` | P1 | 16 × 16 | 8, 12 | 6 × 6 | 96 × 96 | Håndholdte småting med grep som anker |
| U04 | `largeItems.png` | P1 | 48 × 48 | 24, 32 | 6 × 4 | 288 × 192 | Større ting foran og bak fingrene |
| U05 | `roomLayers.png` | P0 | 64 × 64 | 32, 56 | 6 × 5 | 384 × 320 | Møbler og utskilte forgrunnsdeler |
| U06 | `storyItems.png` | P1 | 24 × 24 | 12, 20 | 6 × 3 | 144 × 72 | Minne, småutstyr og stadier som varer |
| U07 | `personalItems.png` | P3 | 32 × 32 | 16, 24 | 6 × 3 | 192 × 96 | Ekstra rekvisitter til kapittel 08 |
| U08 | `powerDetails.png` | P1 | 32 × 32 | 16, 16 | 6 × 2 | 192 × 64 | Små lysende felter i grunnmotivet |

## Animasjoner

Rad og kolonne starter på 0. S W E N er sør, vest, øst, nord. Fast betyr én avtalt vinkel. «Bilder» gjelder per retning. Reverser et reversibelt klipp for motsatt handling. `^sitDown` betyr å reise seg. Sløyfer kan avbrytes ved skifte av oppgave.

### A00 · crew03Walk.png

| Fra | Klipp | Hva du tegner | Rad | Retning | Bilder | Bilder/s | Avspilling |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P0 | `walk` | Går to ruter med to fotisett | 0 | S W E N | 4 | 8 | Sløyfe |

### A01 · crewMotion.png

| Fra | Klipp | Hva du tegner | Rad | Retning | Bilder | Bilder/s | Avspilling |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P0 | `idle` | Står og puster rolig | 0 | S W E N | 4 | 4 | Sløyfe |
| P0 | `sitDown` | Setter seg på seng eller stol | 4 | S W E N | 5 | 10 | Reversibel |
| P0 | `seatedIdle` | Sitter med hendene i fanget | 8 | S W E N | 4 | 4 | Sløyfe |
| P1 | `lookBack` | Ser over skulderen mot døra | 12 | S W E N | 4 | 8 | Reversibel |
| P1 | `stepAside` | Viker til siden i en passasje | 16 | S W E N | 4 | 10 | Reversibel |
| P2 | `hurry` | Småløper til selvutløseren | 20 | S W E N | 6 | 15 | Sløyfe |

### A02 · crewHands.png

| Fra | Klipp | Hva du tegner | Rad | Retning | Bilder | Bilder/s | Avspilling |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | `press` | Trykker ned knapp eller lysbryter | 0 | S W E N | 4 | 8 | Reversibel |
| P1 | `take` | Griper en ting i benkehøyde | 4 | S W E N | 5 | 10 | Én gang |
| P1 | `putDown` | Setter gjenstanden trygt fra seg | 8 | S W E N | 5 | 10 | Én gang |
| P1 | `carryWalk` | Går med én hånd stødig foran kroppen | 12 | S W E N | 4 | 8 | Sløyfe |
| P1 | `carryIdle` | Holder koppen i ro | 16 | S W E N | 3 | 4 | Sløyfe |
| P1 | `sip` | Løfter koppen, drikker og senker armen | 20 | S W E N | 6 | 6 | Én gang |
| P1 | `tuckAway` | Fester en liten ting i beltet | 24 | S W E N | 4 | 10 | Reversibel |
| P1 | `twoHandLift` | Løfter eller leverer last med begge hender | 28 | S W E N | 5 | 10 | Reversibel |
| P1 | `haul` | Bærer last med korte armsving | 32 | S W E N | 4 | 8 | Sløyfe |
| P1 | `slideItem` | Skyver eller flytter noe med fingertuppene | 36 | S W E N | 4 | 8 | Én gang |
| P2 | `wipe` | Tørker av en flate eller polerer | 40 | S W E N | 5 | 8 | Sløyfe |
| P2 | `showItem` | Holder en ting opp mot lyset | 44 | S W E N | 5 | 7 | Reversibel |
| P2 | `bendDown` | Bøyer seg til en lav hylle eller potte | 48 | S W E N | 5 | 8 | Reversibel |

### A03 · crewReactions.png

| Fra | Klipp | Hva du tegner | Rad | Retning | Bilder | Bilder/s | Avspilling |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | `yawn` | Gjesper og dekker munnen | 0 | Fast | 6 | 6 | Én gang |
| P1 | `nod` | Nikker etter å ha lyttet | 1 | S W E N | 4 | 7 | Én gang |
| P1 | `wave` | Vinker med en ledig hånd | 5 | S W E N | 6 | 8 | Én gang |
| P1 | `startle` | Skvetter og retter ryggen | 9 | S W E N | 4 | 12 | Én gang |
| P1 | `stretch` | Strekker begge armene over hodet | 13 | Fast | 7 | 7 | Én gang |
| P1 | `peek` | Titter rundt dørkarmen | 14 | S W E N | 4 | 8 | Reversibel |
| P2 | `raiseCup` | Hilser med koppen | 18 | Fast | 5 | 7 | Reversibel |
| P2 | `pauseLook` | Ser opp fra en jobb | 19 | S W E N | 4 | 5 | Reversibel |
| P2 | `inspectFace` | Myser mot en blank flate | 23 | Fast | 4 | 5 | Reversibel |
| P2 | `usher` | Viser roboten høflig forbi | 24 | Fast | 6 | 8 | Én gang |
| P2 | `shieldEyes` | Skjermer øynene mot stjernelys | 25 | S W E N | 4 | 8 | Reversibel |
| P2 | `hairPat` | Glatter ned en hårtust | 29 | Fast | 5 | 7 | Én gang |

### A04 · crewBed.png

| Fra | Klipp | Hva du tegner | Rad | Retning | Bilder | Bilder/s | Avspilling |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | `lieDown` | Fra sengekant til pute og tilbake | 0 | S W E N | 7 | 9 | Reversibel |
| P1 | `sleep` | Puster sakte under dyna | 4 | S W E N | 4 | 2 | Sløyfe |
| P1 | `sleepTurn` | Snur hodet og bytter sovestilling | 8 | S W E N | 6 | 6 | Én gang |
| P1 | `pullCover` | Stikker ut hånda og trekker opp dyna | 12 | S W E N | 5 | 6 | Én gang |
| P1 | `wake` | Åpner øynene og løfter hodet | 16 | S W E N | 5 | 6 | Én gang |
| P1 | `quickRise` | Setter seg raskt opp ved avbrudd | 20 | S W E N | 6 | 12 | Én gang |
| P1 | `readInBed` | Holder en bok oppe mot leselyset | 24 | S W E N | 4 | 3 | Sløyfe |
| P2 | `slipperSearch` | Leter etter tøffelen med foten | 28 | Fast | 6 | 6 | Sløyfe |
| P2 | `shakeQuilt` | Rister dyna fra langsiden | 29 | W E | 6 | 8 | Én gang |
| P2 | `smoothQuilt` | Glatter ut bretten med håndflaten | 31 | W E | 5 | 7 | Én gang |

### A05 · crewGalley.png

| Fra | Klipp | Hva du tegner | Rad | Retning | Bilder | Bilder/s | Avspilling |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | `nudgeBrewer` | Skyver maskinen på plass med albuen | 0 | S W E N | 4 | 8 | Én gang |
| P1 | `rinse` | Skyller en kopp under krana | 4 | S W E N | 5 | 8 | Sløyfe |
| P2 | `cupCheck` | Ser ned i bunnen av koppen | 8 | Fast | 4 | 5 | Reversibel |
| P2 | `flipToast` | Snur brødskiven | 9 | Fast | 5 | 8 | Én gang |
| P2 | `bite` | Tar en bit og tygger | 10 | Fast | 5 | 6 | Sløyfe |
| P2 | `blow` | Blåser på varm mat | 11 | Fast | 4 | 5 | Én gang |
| P2 | `slurp` | Trekker inn en lang nudel | 12 | Fast | 6 | 7 | Én gang |
| P2 | `stir` | Rører i suppe eller gryte | 13 | S W E N | 6 | 7 | Sløyfe |
| P2 | `taste` | Smaker med en skje | 17 | Fast | 5 | 6 | Én gang |
| P2 | `pinch` | Drysser krydder eller legger på et blad | 18 | S W E N | 4 | 7 | Én gang |
| P2 | `snip` | Klipper av en stilk | 22 | S W E N | 4 | 8 | Én gang |
| P2 | `brushTeeth` | Pusser tennene fra side til side | 26 | Fast | 5 | 8 | Sløyfe |
| P2 | `dryCup` | Vrir koppen i håndkleet | 27 | Fast | 6 | 7 | Sløyfe |

### A06 · crewDuty.png

| Fra | Klipp | Hva du tegner | Rad | Retning | Bilder | Bilder/s | Avspilling |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P0 | `pilot` | Sitter ved spakene og følger instrumentene | 0 | S W E N | 6 | 6 | Sløyfe |
| P1 | `knock` | Gir ett lett dunk med knoken | 4 | S W E N | 4 | 10 | Én gang |
| P1 | `listen` | Lener øret mot dekselet | 8 | S W E N | 4 | 6 | Reversibel |
| P1 | `operate` | Betjener en konsoll med begge hender | 12 | S W E N | 6 | 8 | Sløyfe |
| P1 | `repair` | Strammer en del med skiftenøkkelen | 16 | S W E N | 6 | 10 | Sløyfe |
| P1 | `build` | Fester en plate ved byggeplassen | 20 | S W E N | 6 | 9 | Sløyfe |
| P2 | `warmHands` | Gnir hendene foran ovnen | 24 | S W E N | 5 | 6 | Sløyfe |
| P2 | `alignTool` | Retter opp verktøy på veggen | 28 | S W E N | 4 | 7 | Én gang |
| P2 | `holdChart` | Vrir kartet for å treffe et punkt | 32 | S W E N | 6 | 6 | Reversibel |
| P2 | `watchStars` | Står stille og følger utsikten | 36 | S W E N | 4 | 3 | Sløyfe |

### A07 · crewScreen.png

| Fra | Klipp | Hva du tegner | Rad | Retning | Bilder | Bilder/s | Avspilling |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | `play` | Trykker på tastene og følger skjermen | 0 | S W E N | 6 | 9 | Sløyfe |
| P1 | `bankLeft` | Lener seg mot venstre i stolen | 4 | S W E N | 4 | 9 | Reversibel |
| P1 | `bankRight` | Lener seg mot høyre i stolen | 8 | S W E N | 4 | 9 | Reversibel |
| P1 | `slump` | Synker sammen etter et tap | 12 | S W E N | 5 | 7 | Reversibel |
| P1 | `cheer` | Kaster armene opp etter en rekord | 16 | S W E N | 7 | 10 | Én gang |
| P1 | `watch` | Ser på skjermen med små hodebevegelser | 20 | S W E N | 4 | 4 | Sløyfe |
| P1 | `doze` | Dupper av i sittende stilling | 24 | S W E N | 5 | 4 | Reversibel |
| P1 | `wakeSeated` | Bråvåkner i stolen | 28 | S W E N | 4 | 11 | Én gang |
| P1 | `remote` | Løfter fjernkontrollen og spoler | 32 | S W E N | 4 | 7 | Én gang |
| P2 | `dragCard` | Flytter et kort med musa | 36 | S W E N | 5 | 8 | Reversibel |
| P2 | `pushChair` | Skyver stolen over gulvet | 40 | S W E N | 6 | 9 | Sløyfe |
| P2 | `blanketLap` | Trekker pleddet over knærne | 44 | S W E N | 5 | 6 | Én gang |
| P2 | `bowlLap` | Spiser fra skåla på fanget | 48 | S W E N | 5 | 5 | Sløyfe |

### A08 · crewMusic.png

| Fra | Klipp | Hva du tegner | Rad | Retning | Bilder | Bilder/s | Avspilling |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | `heelTap` | Vipper foten i takt | 0 | Fast | 4 | 8 | Sløyfe |
| P1 | `dance` | Tar to sidesteg og vugger med skuldrene | 1 | Fast | 8 | 10 | Sløyfe |
| P1 | `broomSpin` | Snurrer kosten og skifter hånd | 2 | Fast | 10 | 12 | Én gang |
| P1 | `sweep` | Feier ett rolig tak | 3 | Fast | 6 | 8 | Sløyfe |
| P1 | `backGlide` | Glir bakover og trekker kosten med seg | 4 | Fast | 6 | 10 | Sløyfe |
| P2 | `skipSong` | Hopper til neste lydspor | 5 | S W E N | 4 | 8 | Én gang |
| P2 | `airGuitar` | Spiller luftgitar med foten på krakken | 9 | Fast | 8 | 10 | Sløyfe |
| P2 | `keyboard` | Spiller toner med begge hender | 10 | S W E N | 6 | 8 | Sløyfe |
| P2 | `sing` | Synger i sleiva | 14 | Fast | 6 | 8 | Sløyfe |
| P2 | `bow` | Bukker for publikum | 15 | Fast | 6 | 7 | Én gang |
| P2 | `clap` | Klapper én gang per syklus | 16 | Fast | 4 | 8 | Sløyfe |
| P2 | `drumFingers` | Trommer på koppen eller en bordkant | 17 | Fast | 5 | 9 | Sløyfe |

### A09 · crewActive.png

| Fra | Klipp | Hva du tegner | Rad | Retning | Bilder | Bilder/s | Avspilling |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P2 | `floorDown` | Fra stående til strake armer på gulvet | 0 | W E | 6 | 9 | Reversibel |
| P2 | `pushUp` | Senker og hever kroppen én gang | 2 | W E | 8 | 8 | Sløyfe |
| P2 | `footwork` | Flytter vekten mellom føttene foran speilet | 4 | Fast | 8 | 10 | Sløyfe |
| P2 | `balanceLeft` | Vipper over på venstre fot | 5 | Fast | 5 | 6 | Reversibel |
| P2 | `balanceRight` | Vipper over på høyre fot | 6 | Fast | 5 | 6 | Reversibel |
| P2 | `skid` | Glir på sokkene og stanser | 7 | W E | 5 | 10 | Én gang |

### A10 · crewHobbies.png

| Fra | Klipp | Hva du tegner | Rad | Retning | Bilder | Bilder/s | Avspilling |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | `pageTurn` | Snur en bokside med tommelen | 0 | S W E N | 5 | 6 | Én gang |
| P1 | `bookDrop` | Mister grepet på boka og fanger den | 4 | S W E N | 5 | 5 | Én gang |
| P2 | `sew` | Trekker nål og tråd gjennom ermet | 8 | Fast | 6 | 7 | Sløyfe |
| P2 | `testSleeve` | Bøyer og retter den lappede armen | 9 | Fast | 5 | 7 | Én gang |
| P2 | `fitPart` | Prøver en del mot modellen | 10 | S W E N | 6 | 7 | Én gang |
| P2 | `sketch` | Tegner eller skriver noen streker | 14 | S W E N | 6 | 8 | Sløyfe |
| P2 | `setTimer` | Stiller inn selvutløseren | 18 | S W E N | 4 | 8 | Én gang |
| P2 | `pose` | Stiller seg opp og holder posituren | 22 | Fast | 4 | 5 | Hold siste |
| P2 | `fold` | Bretter arket og presser langs kanten | 23 | Fast | 6 | 6 | Sløyfe |
| P2 | `potPlant` | Flytter en stikling ned i boksen | 24 | S W E N | 6 | 6 | Én gang |
| P2 | `waterPlant` | Vipper vannkanna | 28 | S W E N | 5 | 6 | Reversibel |
| P2 | `hangPhoto` | Fester bildet og retter det opp | 32 | S W E N | 5 | 7 | Én gang |

### A11 · crewSignature.png

| Fra | Klipp | Hva du tegner | Rad | Retning | Bilder | Bilder/s | Avspilling |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P3 | `signatureKnitStar` | Strikker en stjerne | 0 | Fast | 8 | 8 | Én gang |
| P3 | `signatureGaugePart` | Sikter langs tommelen med ett øye lukket | 1 | Fast | 6 | 8 | Én gang |
| P3 | `signatureGuideDrone` | Vinker den minste dronen fram | 2 | Fast | 6 | 8 | Én gang |
| P3 | `signaturePullCap` | Trekker lua ned over øynene | 3 | Fast | 6 | 8 | Én gang |
| P3 | `signatureStagePhoto` | Legger smårot tilbake foran kameraet | 4 | Fast | 8 | 8 | Én gang |
| P3 | `signaturePlayHarmonica` | Fører munnspillet fra side til side | 5 | Fast | 8 | 8 | Én gang |
| P3 | `signatureStrumGuitar` | Slår an en akkord på gitaren | 6 | Fast | 8 | 8 | Én gang |
| P3 | `signaturePinPause` | Legger boka på pausetasten | 7 | Fast | 6 | 8 | Én gang |
| P3 | `signatureTraceSeal` | Fører fingeren langs limkanten | 8 | Fast | 6 | 8 | Én gang |
| P3 | `signatureCoolOff` | Stikker hodet inn i kjøleskapet | 9 | Fast | 8 | 8 | Én gang |
| P3 | `signatureCorrectWord` | Retter ett ord i margen i halvsøvne | 10 | Fast | 6 | 8 | Én gang |
| P3 | `signatureInviteDance` | Byr roboten opp med en utstrakt hånd | 11 | Fast | 8 | 8 | Én gang |
| P3 | `signatureTraceStones` | Tegner med kritt rundt tre steiner | 12 | Fast | 10 | 8 | Én gang |
| P3 | `signatureMoveStar` | Flytter en stjerne på kartet med fingertuppen | 13 | Fast | 6 | 8 | Én gang |

### B01 · botMotion.png

| Fra | Klipp | Hva du tegner | Rad | Retning | Bilder | Bilder/s | Avspilling |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P2 | `botIdle` | Venter med armen nede | 0 | S W E N | 3 | 3 | Sløyfe |
| P2 | `botRoll` | Ruller gjennom gangen | 4 | S W E N | 6 | 12 | Sløyfe |
| P2 | `botLift` | Løfter eller leverer en plate | 8 | S W E N | 5 | 8 | Reversibel |
| P2 | `botTurn` | Vender sensoren til siden | 12 | S W E N | 4 | 8 | Én gang |
| P2 | `botKnock` | Etterligner ett dunk | 16 | S W E N | 4 | 10 | Én gang |
| P2 | `botBob` | Vugger i takt med astronauten | 20 | Fast | 6 | 8 | Sløyfe |
| P2 | `botPark` | Senker armen ved ladeplassen | 21 | S W E N | 4 | 6 | Reversibel |

### B02 · scoutDrone.png

| Fra | Klipp | Hva du tegner | Rad | Retning | Bilder | Bilder/s | Avspilling |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P3 | `droneHover` | Holder posisjon ved ruta | 0 | Fast | 4 | 6 | Sløyfe |
| P3 | `droneMove` | Flytter seg fram i formasjonen | 1 | Fast | 4 | 8 | Sløyfe |

### D01 · doorHorizontal.png

| Fra | Klipp | Hva du tegner | Rad | Retning | Bilder | Bilder/s | Avspilling |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P0 | `doorH` | Skyvedør mellom lukket og helt åpen | 0 | Fast | 3 | 12 | Reversibel |

### D02 · doorVertical.png

| Fra | Klipp | Hva du tegner | Rad | Retning | Bilder | Bilder/s | Avspilling |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P0 | `doorV` | Skyvedør mellom lukket og helt åpen | 0 | Fast | 3 | 12 | Reversibel |

### E01 · bedLayers.png

| Fra | Klipp | Hva du tegner | Rad | Retning | Bilder | Bilder/s | Avspilling |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | `coverLift` | Løfter dynas forkant i takt med hånda | 0 | S W E N | 5 | 6 | Reversibel |
| P1 | `coverBreathe` | Dynas kontur følger pusten | 4 | S W E N | 4 | 2 | Sløyfe |
| P1 | `coverRoll` | Dyna følger vendingen i senga | 8 | S W E N | 6 | 6 | Én gang |
| P2 | `coverShake` | Stoffet bølger over senga | 12 | W E | 6 | 8 | Én gang |
| P2 | `coverFlat` | Bretten går ut igjen | 14 | W E | 5 | 7 | Én gang |

### E02 · galleyMotion.png

| Fra | Klipp | Hva du tegner | Rad | Retning | Bilder | Bilder/s | Avspilling |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | `brewStream` | Kaffe renner ned i koppen | 0 | Fast | 4 | 8 | Sløyfe |
| P1 | `tapWater` | Vann treffer vasken | 1 | Fast | 4 | 8 | Sløyfe |
| P2 | `noodleLift` | Nudelen blir kortere i takt med bevegelsen | 2 | Fast | 6 | 7 | Én gang |
| P2 | `hairSpring` | En løs hårlokk spretter tilbake | 3 | Fast | 4 | 10 | Én gang |
| P3 | `fridgeOpen` | Kjøleskapsdøra svinger opp | 4 | Fast | 5 | 8 | Reversibel |

### E03 · monitorContent.png

| Fra | Klipp | Hva du tegner | Rad | Retning | Bilder | Bilder/s | Avspilling |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | `ringGame` | Prikk beveger seg mellom tre ringer | 0 | Fast | 8 | 8 | Sløyfe |
| P1 | `gameFail` | Prikken treffer kanten | 1 | Fast | 4 | 8 | Én gang |
| P1 | `gameWin` | Ringene lyser etter tur og viser rekord | 2 | Fast | 5 | 8 | Hold siste |
| P1 | `movie` | Scenen skifter foran en fast horisont | 3 | Fast | 8 | 5 | Reversibel |
| P1 | `credits` | Rulletekst stiger | 4 | Fast | 6 | 4 | Sløyfe |
| P2 | `cards` | Et kort dras over bordet | 5 | Fast | 4 | 8 | Reversibel |
| P2 | `episode` | Kjenningsmotiv og to personer | 6 | Fast | 8 | 6 | Sløyfe |
| P2 | `oldWave` | Silhuett vinker i et opptak | 7 | Fast | 6 | 6 | Sløyfe |

### E04 · workshopMotion.png

| Fra | Klipp | Hva du tegner | Rad | Retning | Bilder | Bilder/s | Avspilling |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P2 | `toolSlip` | Skiftenøkkelen ved siden av siger ned | 0 | Fast | 4 | 6 | Hold siste |
| P2 | `modelFit` | En liten modul glir inn på plass | 1 | Fast | 6 | 7 | Én gang |
| P2 | `paperFold` | Arket får form som et skip | 2 | Fast | 6 | 6 | Hold siste |
| P2 | `sproutDrop` | Planten glir ned i boksen | 3 | Fast | 6 | 6 | Én gang |
| P1 | `pageFlip` | Ark følger fingeren rundt bokryggen | 4 | Fast | 5 | 6 | Én gang |
| P3 | `stringPluck` | Strengene på gitaren vibrerer | 5 | Fast | 4 | 8 | Sløyfe |
| P2 | `keyPress` | Klaviaturet viser hvilke toner som spilles | 6 | Fast | 6 | 8 | Sløyfe |

## Aktiviteter

Les fra venstre mot høyre. Pluss betyr samtidig. Et innledende `^` betyr baklengs. Dette er høydepunktene i hver scene. Vanlige skritt, vendinger og venting kan legges inn ved behov. Brukstiden er lengre enn selve klippet.

### 01 · Morgenkaffe · Kjøkken

20–40 s · Skyver maskinen tilbake på plass med albuen mens han gjesper.

`yawn` → `nudgeBrewer` → `press` → `brewStream` → `take` → `carryWalk` → `sip` → `putDown`

- **P1** · A03, A05, A02, E02, U03, U06  
- **Ting** · coffeeMachine, emptyMug, fullMug, mugStain  
- **Effekter** · machineJitter, brewSteam, carrySocket

### 02 · Frokost · Kjøkken

30–50 s · Snur en brødskive med den brente siden ned og spiser den.

`take` → `flipToast` → `bite` → `putDown`

- **P2** · A02, A05, U03, U05  
- **Ting** · toast, burntToast, kitchenCounter

### 03 · Nudler · Kjøkken

40–70 s · Blåser på en lang nudel og prøver å få hele i munnen.

`stir` → `take` → `blow` → `slurp` + `noodleLift` → `putDown`

- **P2** · A05, A02, E02, U05, U03  
- **Ting** · stove, bowl, chopsticks  
- **Effekter** · brewSteam

### 04 · Kjøkkenhage · Kjøkken

15–30 s · Klipper et blad fra basilikumen og pynter en altfor liten skål.

`snip` → `pinch`

- **P2** · A05, U06, U03  
- **Ting** · leafPot, basilLeaf, scissors, bowl

### 05 · Oppvask · Kjøkken

10–20 s · Tørker koppen og setter den nøyaktig i den gamle kafferingen.

`rinse` + `tapWater` → `dryCup` → `putDown`

- **P2** · A05, E02, A02, U05, U03, U06  
- **Ting** · sink, emptyMug, towel, coffeeRing

### 06 · To dunk · Motorrom

6–12 s · Banker lett på motordekselet, legger øret inntil og nikker.

`knock` → `knock` → `listen` → `nod`

- **P1** · A06, A03  
- **Ting** · driveReactor  
- **Effekter** · reactorPulse

### 07 · Varm ovn · Smelterom

5–10 s · Holder hendene mot varmen og gnir dem sammen.

`warmHands`

- **P2** · A06  
- **Ting** · furnace  
- **Effekter** · furnaceGlow

### 08 · Verktøytavla · Verksted

10–18 s · Retter opp én skjev nøkkel. Nøkkelen ved siden av siger ned.

`alignTool` → `toolSlip` → `lookBack`

- **P2** · A06, E04, A01, U05, U03  
- **Ting** · toolWall, wrench

### 09 · Den svarte kista · Lager

15–25 s · Pusser rundt en messingnøkkel som henger utenpå kista.

`wipe` → `inspectFace`

- **P2** · A02, A03, U06, U03  
- **Ting** · blackHoleStorageCoffin, brassKey, cloth  
- **Effekter** · storageSwirl

### 10 · I døråpningen · Gang

2–4 s · Viker for en robot med last og gjør en høytidelig håndbevegelse.

`stepAside` → `usher` + `botRoll` → `idle`

- **P2** · A01, A03, B01, U04  
- **Ting** · workPlate  
- **Effekter** · occlusion

### 11 · Senga · Lugar

10–20 s · Rister dyna, glatter over en brett og setter seg rett på den.

`shakeQuilt` + `coverShake` → `smoothQuilt` + `coverFlat` → `sitDown` → `seatedIdle`

- **P2** · A04, E01, A01, U05  
- **Ting** · bed, bedBack, bedFront

### 12 · Morgenstell · Vask

15–25 s · Pusser tennene og prøver å få ned en gjenstridig hårtust.

`take` → `brushTeeth` → `hairPat` → `hairSpring`

- **P2** · A02, A05, A03, E02, U05, U03  
- **Ting** · mirror, toothbrush, sink

### 13 · Lesestund · Lugar

45–120 s · Finner bokmerket, blar én side tilbake og kryper under pleddet.

`sitDown` → `lieDown` → `readInBed` → `pageTurn` + `pageFlip` → `pullCover` + `coverLift`

- **P1** · A01, A04, A10, E04, E01, U05, U03, U04  
- **Ting** · bed, bedBack, bedFront, bookmark, bookOpen, blanket, bookshelf  
- **Effekter** · readLight

### 14 · Reparere klær · Lugar

40–80 s · Syr en lapp på albuen og bøyer armen for å prøve den.

`sitDown` → `sew` → `testSleeve`

- **P2** · A01, A10, U03, U06  
- **Ting** · needle, patch, looseThread

### 15 · Legge seg · Lugar

8–15 s · Slukker leselyset. En hånd kommer ut og trekker dyna høyere.

`sitDown` → `press` → `lieDown` → `pullCover` + `coverLift` → `sleep` + `coverBreathe`

- **P1** · A01, A02, A04, E01, U05, U08  
- **Ting** · readingLamp, bed, bedFront, bedBack, nightstand, warmLamp  
- **Effekter** · readLight, roomDim

### 16 · Strekk · Verksted

3–6 s · Strekker armene over hodet etter en lang økt ved PC-en.

`^sitDown` → `stretch`

- **P1** · A01, A03, U05  
- **Ting** · shipComputer, chairBack, chairFront

### 17 · Trening · Lugar

20–35 s · Tar armhevinger på teppet. Den siste går merkbart saktere.

`floorDown` → `pushUp` → `^floorDown`

- **P2** · A09, U05  
- **Ting** · rug

### 18 · Skyggeboksing · Lugar

15–30 s · Prøver lett fotarbeid foran speilet og retter på luggen etterpå.

`footwork` → `hairPat`

- **P2** · A09, A03, U05  
- **Ting** · mirror

### 19 · Balanse · Kjøkken

6–12 s · Står på ett bein mens kaffen brygges. Bytter når han vakler.

`balanceLeft` → `^balanceLeft` → `balanceRight` → `^balanceRight`

- **P2** · A09  
- **Ting** · coffeeMachine  
- **Effekter** · brewSteam

### 20 · På sokkelesten · Lugar

3–5 s · Tar to raske skritt og sklir det siste stykket bort til senga.

`hurry` → `skid` → `idle`

- **P2** · A01, A09, U04  
- **Ting** · slippers, bed

### 21 · Banespill · Verksted

45–100 s · Lener hele kroppen etter prikken som skal gjennom ringene.

`sitDown` → `play` + `ringGame` → `bankLeft` → `bankRight` → `gameFail` + `slump` → `^slump` → `play` + `ringGame` → `gameWin` + `cheer`

- **P1** · A01, A07, E03, U05, U06, U08  
- **Ting** · shipComputer, chairFront, chairBack, gameRecord, screenFrame  
- **Effekter** · screenLight

### 22 · Kabalen · Verksted

30–80 s · Flytter et kort fram og tilbake før han endelig finner plassen.

`sitDown` → `dragCard` + `cards` → `^dragCard` + `^cards` → `seatedIdle`

- **P2** · A01, A07, E03, U05  
- **Ting** · shipComputer, chairFront, chairBack  
- **Effekter** · screenLight

### 23 · Gammel serie · Lugar

60–150 s · Henter pleddet før kjenningsmelodien er ferdig.

`take` → `carryWalk` → `sitDown` → `blanketLap` → `watch` + `episode`

- **P2** · A02, A01, A07, E03, U04, U05  
- **Ting** · blanket, television, sofaBack, sofaFront  
- **Effekter** · screenLight

### 24 · Film fra arkivet · Lugar

90–180 s · Dupper av, skvetter til ved rulleteksten og spoler tilbake.

`sitDown` → `watch` + `movie` → `doze` → `wakeSeated` + `credits` → `remote` → `^movie`

- **P1** · A01, A07, E03, U05, U03  
- **Ting** · television, sofaBack, sofaFront, remoteControl  
- **Effekter** · screenLight

### 25 · Hjemmekino · Lugar

35–90 s · Flytter stolen nærmere skjermen og balanserer en skål på kneet.

`pushChair` → `sitDown` → `bowlLap` + `movie`

- **P2** · A07, A01, E03, U05, U03, U04  
- **Ting** · chairBack, chairFront, television, bowl, tray  
- **Effekter** · chairSlide, screenLight

### 26 · Lete etter en låt · Kjøkken

8–15 s · Hopper over to spor. På det tredje begynner hælen å gå i takt.

`skipSong` → `skipSong` → `heelTap`

- **P2** · A08, U05, U08  
- **Ting** · speaker, speakerMeter  
- **Effekter** · beat

### 27 · Kostedansen · Kjøkken

20–45 s · Snurrer kosten rundt seg og tar imot den med den andre hånda.

`take` → `dance` → `broomSpin` → `sweep` → `backGlide` → `putDown`

- **P1** · A02, A08, U04, U05  
- **Ting** · broom, broomBack, speaker  
- **Effekter** · beat, carrySocket

### 28 · Luftgitar · Lugar

10–20 s · Spiller solo med den ene foten på en lav krakk.

`airGuitar` → `bow`

- **P2** · A08, U05  
- **Ting** · smallStool, speaker  
- **Effekter** · beat

### 29 · Egen melodi · Verksted

35–70 s · Spiller tre toner på et lite klaviatur. Prøver en annen slutt.

`sitDown` → `keyboard` + `keyPress` → `seatedIdle` → `keyboard` + `keyPress`

- **P2** · A01, A08, E04, U05  
- **Ting** · musicKeys, chairBack, chairFront  
- **Effekter** · beat

### 30 · Kjøkkenkonsert · Kjøkken

12–25 s · Bruker en sleiv som mikrofon og bukker mot den tomme stolen.

`take` → `sing` → `bow` → `putDown`

- **P2** · A02, A08, U03, U05  
- **Ting** · ladle, speaker, chairBack  
- **Effekter** · beat

### 31 · Modellskip · Verksted

60–150 s · Prøver en ny liten seksjon mot modellen av sitt eget skip.

`take` → `fitPart` + `modelFit` → `nod`

- **P2** · A02, A10, E04, A03, U05, U06, U04  
- **Ting** · workbench, modelBase, modelShip, modelExtension

### 32 · Tegnebok · Cockpit

35–90 s · Skisserer et vrak og holder arket opp mot frontruta.

`sketch` → `showItem` → `^showItem`

- **P2** · A10, A02, U04, U03, U05  
- **Ting** · sketchPad, sketchPage, pencil, frontWindow

### 33 · Fotografi · Lugar

15–35 s · Setter på selvutløser og løper inn i bildet et øyeblikk for sent.

`putDown` → `setTimer` → `hurry` → `pose`

- **P2** · A02, A10, A01, U03, U05, U08, U06  
- **Ting** · camera, tripod, timerLamp, timerIcon, cameraLed  
- **Effekter** · flash

### 34 · Papirbretting · Verksted

25–60 s · Bretter et lite skip og setter det i vinduskarmen.

`fold` + `paperFold` → `take` → `putDown`

- **P2** · A10, E04, A02, U04, U05  
- **Ting** · paper, foldedShip, frontWindow

### 35 · Stiklinger · Kjøkken

30–70 s · Flytter en liten plante over i en gammel hermetikkboks.

`bendDown` → `potPlant` + `sproutDrop` → `^bendDown` → `waterPlant`

- **P2** · A02, A10, E04, U03, U04, U05  
- **Ting** · seedling, canPlant, plantShelf, wateringCan

### 36 · Stjernekart · Cockpit

20–50 s · Legger et gjennomsiktig kart mot ruta og vrir det til det passer.

`showItem` → `holdChart` → `^holdChart`

- **P2** · A02, A06, U05, U04  
- **Ting** · frontWindow, clearChart, chart

### 37 · Lys utenfra · Cockpit

3–6 s · Skjermer øynene med hånda når skipet kommer nær en stjerne.

`shieldEyes` → `^shieldEyes`

- **P2** · A03, U05, U08  
- **Ting** · frontWindow, windowShine  
- **Effekter** · sunPass

### 38 · En gammel hilsen · Lugar

15–35 s · Vinker tilbake til noen i et opptak. Blir sittende etter at det slutter.

`wave` + `oldWave` → `sitDown` → `seatedIdle`

- **P2** · A03, E03, A01, U05  
- **Ting** · television, chairFront, chairBack  
- **Effekter** · screenLight

### 39 · Robotvenn · Gang

12–25 s · Polerer en flekk på en parkert robot. Sjekker speilbildet sitt.

`botPark` → `wipe` → `inspectFace` → `^botPark`

- **P2** · B01, A02, A03, U03  
- **Ting** · cloth

### 40 · Siste utkikk · Cockpit

25–70 s · Slukker lyset ved stolen for å se bedre ut i mørket.

`press` → `watchStars`

- **P2** · A02, A06, U05  
- **Ting** · frontWindow, lightSwitch, pilotSeat  
- **Effekter** · roomDim

## Historier

### S01 · Skruen i koppen · Kjøkken

*Etter den første morgenen*

Først ser han ned i koppen før han drikker. Når skruen fra kaffemaskinen er på plass, slutter benken å riste. Han ser fremdeles ned i koppen.

`nudgeBrewer` → `cupCheck` → `^cupCheck` → `sip` → `take` → `repair`

- **P2** · A05, A02, A06, U03, U06  
- **Ting** · coffeeMachine, fullMug, screw, driver  
- **Effekter** · machineJitter

### S02 · Lærlingen · Motorrom

*En robot har sett ham på runde*

Neste gang roboten passerer det samme dekselet uten last, banker den to ganger. Astronauten snur seg i døra. På neste runde banker han én gang og venter.

`knock` → `knock` → `botTurn` → `botKnock` → `botKnock` → `lookBack` → `knock` → `idle`

- **P2** · A06, B01, A01  
- **Ting** · driveReactor  
- **Effekter** · reactorPulse

### S03 · Den tredje ringen · Verksted

*Han har tapt på samme sted to ganger*

Han tegner de tre ringene på en lapp ved senga. Når han endelig klarer det, setter han en stor hake på lappen. Den får sitte der.

`play` + `ringGame` → `gameFail` + `slump` → `sketch` → `play` + `ringGame` → `gameWin` + `cheer` → `sketch`

- **P2** · A07, E03, A10, U06, U03  
- **Ting** · shipComputer, gameNote, gameCheck, pencil, gameRecord  
- **Effekter** · screenLight

### S04 · Favorittlåta · Kjøkken

*Du har satt på et gammelt opptak*

Første kveld klapper han takten feil. Senere treffer han med hælen før refrenget begynner. En morgen trommer han samme rytme på koppen uten at musikken står på.

`clap` → `heelTap` → `drumFingers`

- **P2** · A08, U05, U06, U03  
- **Ting** · speaker, radioCassette, fullMug  
- **Effekter** · beat

### S05 · Et rom til · Verksted

*Du har utvidet skipet*

Han tar modellen med til den nye døra og sammenligner. Neste ledige kveld får modellen en ny del. Bygger du flere rom, tar han utgangspunkt i skipet slik det ser ut nå.

`twoHandLift` → `haul` → `showItem` → `fitPart` + `modelFit`

- **P2** · A02, A10, E04, U04, U06, U05  
- **Ting** · modelShip, modelBase, modelExtension, workbench  
- **Effekter** · carrySocket

### S06 · Gruppebildet · Lugar

*Han prøver selvutløseren*

En transportrobot kjører foran kameraet. Bare støvlene hans synes bak den. Neste dag har han hengt bildet over senga. Senere stiller han seg ved siden av roboten.

`setTimer` → `hurry` → `pose` + `botRoll` → `hangPhoto` → `pose` + `botIdle`

- **P2** · A10, A01, B01, U03, U05, U06, U08  
- **Ting** · camera, tripod, framedBotPhoto, framedPairPhoto, timerLamp, photo  
- **Effekter** · flash

### S07 · Hjemmelyset · Cockpit

*Du har koblet lyset ved senga til cockpiten*

Lyset slukner når han forlater cockpiten med autopiloten på. En robot passerer der inne. Lyset forblir av. Så tennes det igjen. Han har gått tilbake etter koppen.

`pilot` → `^sitDown` → `walk` → `botRoll` → `lookBack` → `walk` → `take` → `carryWalk`

- **P2** · A06, A01, A00, B01, A02, U05, U03, U08  
- **Ting** · pilotSeat, pilotFront, pilotBack, fullMug, homeStrip  
- **Effekter** · homeLight

## Samspill

### T01 · Dører og sengekant · To rom

Gå gjennom begge dørtyper, stopp ved senga og sett deg fra den frie langsiden.

`idle` → `walk` → `doorV` → `walk` → `doorH` → `walk` → `sitDown` → `seatedIdle`

- **P0** · A01, A00, D02, D01, U05  
- **Ting** · bed, bedBack, bedFront, doorVerticalOpen, doorVerticalClosed, doorHorizontalOpen, doorHorizontalClosed  
- **Effekter** · occlusion, footShadow

### T02 · Til pilotsetet · Cockpit

Sett deg før styring. Frigjør setet når autopiloten tar over.

`walk` → `sitDown` → `pilot` → `seatedIdle` → `^sitDown` → `walk`

- **P0** · A00, A01, A06, U05  
- **Ting** · pilotSeat, pilotFront, pilotBack, seatBelt  
- **Effekter** · pilotGlow

### T03 · Vanlig oppvåkning · Lugar

Pust og dyne følger hverandre. Reis deg via sengekanten.

`sleep` + `coverBreathe` → `sleepTurn` + `coverRoll` → `wake` → `^lieDown` → `seatedIdle` → `^sitDown` → `stretch`

- **P1** · A04, E01, A01, A03, U05  
- **Ting** · bed, bedBack, bedFront  
- **Effekter** · roomDim, readLight

### T04 · Alarm fra søvn · Lugar

Avbryt søvn straks. Stå opp uten den lange oppvåkningen.

`sleep` + `coverBreathe` → `quickRise` → `^sitDown` → `walk` → `take` → `repair` → `operate`

- **P1** · A04, E01, A01, A00, A02, A06, U05, U03  
- **Ting** · bed, bedFront, bedBack, wrench, driveReactor  
- **Effekter** · roomDim, reactorPulse

### T05 · Fra kiste til ovn · Smelterom

Hent malm og lever én gang. Bruk samme serie for å frakte barren tilbake.

`twoHandLift` → `haul` → `^twoHandLift` → `press` → `operate`

- **P1** · A02, A06, U03  
- **Ting** · ore, ingot, furnace, blackHoleStorageCoffin  
- **Effekter** · storageSwirl, furnaceGlow, carrySocket

### T06 · Bygge en seksjon · Verksted

Bær og monter en plate. La modellen styre når den er ferdig.

`twoHandLift` → `haul` → `^twoHandLift` → `build`

- **P1** · A02, A06, U03, U04  
- **Ting** · panel, driver, workPlate  
- **Effekter** · carrySocket

### T07 · Pause og retur · Verksted

Frys spillrunden mens ovnen får hjelp. Gå tilbake til lagret runde.

`play` + `ringGame` → `press` → `^sitDown` → `walk` → `operate` → `walk` → `sitDown` → `play` + `ringGame`

- **P1** · A07, E03, A02, A01, A00, A06, U06, U05  
- **Ting** · shipComputer, furnace, gamePause, chairBack, chairFront  
- **Effekter** · pauseFrame, screenLight

### T08 · Kaffe og alarm · Kjøkken

Fest koppen, frigjør hendene og hent koppen igjen etter jobben.

`sip` → `tuckAway` → `walk` → `repair` → `^tuckAway` → `carryIdle`

- **P1** · A02, A00, A06, U03  
- **Ting** · fullMug, wrench  
- **Effekter** · carrySocket

### T09 · Robot med last · Gang

Astronauten viker mens roboten passerer. Behold platen til levering.

`botLift` → `botRoll` + `stepAside` → `^botLift` → `botPark`

- **P2** · B01, A01, U03  
- **Ting** · panel  
- **Effekter** · occlusion

### T10 · Tatt på fersken · Kjøkken

Fei tre tak når roboten kommer. Se etter den og fortsett dansen.

`broomSpin` → `botRoll` → `sweep` → `sweep` → `sweep` → `peek` → `^peek` → `backGlide` → `dance`

- **P2** · A08, B01, A03, U04, U05  
- **Ting** · broom, broomBack, speaker  
- **Effekter** · beat

### T11 · Bare én runde til · Verksted

Snu etter tre steg. Ved rekord skyves koppen inn fra kanten av bordet.

`slump` → `^slump` → `^sitDown` → `walk` → `lookBack` → `walk` → `sitDown` → `play` + `ringGame` → `cheer` + `gameWin` → `slideItem`

- **P1** · A07, A01, A00, E03, A02, U03, U06  
- **Ting** · shipComputer, fullMug, gameRecord  
- **Effekter** · screenLight

### T12 · Leggetid med bok · Lugar

Boka tipper. Legg den fra deg og slukk siste lampe før søvn.

`readInBed` → `pageTurn` → `bookDrop` → `putDown` → `press` → `pullCover` + `coverLift` → `sleep` + `coverBreathe`

- **P1** · A04, A10, A02, E01, U04, U05  
- **Ting** · bed, bookOpen, bookClosed, readingLamp, bedFront, bedBack  
- **Effekter** · readLight

### T13 · Hils med koppen · Kjøkken

Løft koppen og senk den igjen. Bruk vanlig vink ved tom hånd.

`carryIdle` → `raiseCup` → `^raiseCup`

- **P2** · A02, A03, U03  
- **Ting** · fullMug  
- **Effekter** · carrySocket

### T14 · Vink tilbake · Gang

Svar med fri hånd. Ingen reaksjon under søvn. Ikke legg flere vink i kø.

`idle` → `wave` → `idle`

- **P1** · A01, A03

### T15 · Langt arbeidsskift · Verksted

Kikk opp ved konsollen og fortsett uten ekstra arbeidstid.

`operate` → `pauseLook` → `^pauseLook` → `operate`

- **P2** · A06, A03, U05  
- **Ting** · shipComputer, deskBack, deskFront  
- **Effekter** · pcIdle, blink

### T16 · Tøffelen · Lugar

Let med foten før morgenstellet. Hopp over scenen ved jobb.

`wake` → `^lieDown` → `slipperSearch` → `^sitDown` → `yawn`

- **P2** · A04, A01, A03, U05, U04, U06  
- **Ting** · bed, bedBack, bedFront, slippers, spareSlipper  
- **Effekter** · readLight

### T17 · Mat og opptak · Kjøkken

Varm suppe og tørk av skjermen før et gammelt opptak starter.

`stir` → `taste` → `wipe` → `watch` + `oldWave`

- **P2** · A05, A02, A07, E03, U03, U05  
- **Ting** · bowl, spoon, television, cloth, stove  
- **Effekter** · brewSteam, screenLight

### T18 · Rydd etter kaffe · Kjøkken

Ved vasken går koppen fra hånd til benk med bunnen opp.

`carryWalk` → `putDown` → `rinse` + `tapWater` → `putDown`

- **P1** · A02, A05, E02, U03, U05  
- **Ting** · emptyMug, mugUpsideDown, sink  
- **Effekter** · carrySocket

### T19 · Med kopp i gangen · Verksted

Hold koppen inntil kroppen og gi plass til roboten i døra.

`take` → `carryWalk` → `stepAside` + `botRoll` → `carryIdle` → `putDown`

- **P2** · A02, A01, B01, U03, U04  
- **Ting** · fullMug, shipComputer, workPlate  
- **Effekter** · carrySocket

### T20 · Film og alarm · Verksted

La filmen stå på pause mens astronauten går til reparasjon.

`sitDown` → `press` → `watch` + `movie` → `doze` → `wakeSeated` + `credits` → `^sitDown` → `walk` → `repair`

- **P1** · A01, A02, A07, E03, A00, A06, U03  
- **Ting** · shipComputer, wrench  
- **Effekter** · screenLight, pauseFrame

## Figurer

### F01 · Callum Reid · Lugar

`crew01` · Lyst hår og skjegg, kremfarget strikkegenser, mørkt krus.

Han strikker med koppen på kneet, mister en maske og løfter genseren opp til nesa.

`sitDown` → `signatureKnitStar` → `putDown` → `showItem`

- **P3** · A01, A11, A02, U03, U07  
- **Ting** · blackMug, needles, knitting, yarn

### F02 · Dante «Tank» Moretti · Verksted

`crew02` · Kraftig bart, rustoransje snekkerbukse, mørk trøye.

Han måler på øyemål og nikker, men sjekker med skyvelæret når roboten snur seg.

`signatureGaugePart` → `nod` → `botTurn` → `take`

- **P3** · A11, A03, B01, A02, U07  
- **Ting** · tuningPart, caliper

### F03 · Juno Vega · Cockpit

`crew03` · Lang blond hestehale, lys krage, mørk jakke og okerbukse.

Hun samler dronene i en bue ved ruta og vinker den minste fram så den også får se.

`droneHover` → `signatureGuideDrone` + `droneMove` → `droneHover`

- **P3** · B02, A11, U05  
- **Ting** · frontWindow  
- **Effekter** · droneArc

### F04 · Walter Finch · Lugar

`crew04` · Rød lue, hvitt skjegg, mørk genser med stripe, lys kopp.

Han øver på stemmer med koppen i hendene og trekker lua ned når skurken får ordet.

`carryIdle` → `signaturePullCap`

- **P3** · A02, A11, U03, U07  
- **Ting** · whiteMug, looseCap

### F05 · Ivo Serrano · Verksted

`crew05` · Langt mørkt hår, åpen olivengrønn skjorte, lappet kne.

Han rydder plass til kameraet, legger rotet tilbake og tar bildet.

`wipe` → `putDown` → `signatureStagePhoto` → `press`

- **P3** · A02, A11, U03, U05, U07  
- **Ting** · camera, workbench, screwPile, cloth  
- **Effekter** · flash

### F06 · Kojo Mensah · Motorrom

`crew06` · Grått hår og skjegg, lys skjorte, seler og skiftenøkkel.

Han lytter til motoren gjennom skiftenøkkelen og finner samme tone på munnspillet.

`take` → `listen` → `signaturePlayHarmonica`

- **P3** · A02, A06, A11, U03, U07  
- **Ting** · wrench, driveReactor, harmonica  
- **Effekter** · reactorPulse

### F07 · Declan Hayes · Lugar

`crew07` · Rødt skjegg, lav hestehale og rød rutete skjorte.

Han spiller noen takter, bøyer seg over gitaren og flytter planten inn i lyset.

`sitDown` → `signatureStrumGuitar` + `stringPluck` → `bendDown` → `slideItem`

- **P3** · A01, A11, E04, A02, U04, U05  
- **Ting** · guitar, pot, readingLamp  
- **Effekter** · readLight

### F08 · Linh Tran · Verksted

`crew08` · Mørkt hår, sennepsgul hettegenser og grå bukse.

Hun lener seg med i svingene og legger en bok på pausetasten før hun henter kaffe.

`play` + `ringGame` → `bankLeft` → `signaturePinPause` → `^sitDown` → `walk` → `take`

- **P3** · A07, E03, A11, A01, A00, A02, U04, U06, U03  
- **Ting** · bookClosed, shipComputer, gamePause, fullMug  
- **Effekter** · pauseFrame

### F09 · Harvey Doyle · Lugar

`crew09` · Mørk caps, blå kjeledress og lys klut.

Han tar brevet fra brystlomma, glatter ut bretten i lyset og nøler ved limkanten.

`take` → `showItem` → `wipe` → `signatureTraceSeal`

- **P3** · A02, A11, U03, U07, U05  
- **Ting** · foldedLetter, letterSeal, readingLamp  
- **Effekter** · readLight

### F10 · Jun Park · Kjøkken

`crew10` · Kort svart hår med sideskill, blågrønn jakke og lys krage.

Han tilsetter mer chili, smaker og blir stående med hodet inne i kjøleskapet.

`taste` → `lookBack` → `pinch` → `taste` → `fridgeOpen` → `signatureCoolOff` → `^fridgeOpen`

- **P3** · A05, A01, E02, A11, U03, U07, U05  
- **Ting** · spoon, hotPepper, soup, fridge  
- **Effekter** · fridgeLight

### F11 · Cyrus Bell · Lugar

`crew11` · Runde briller, hvitt skjegg, brun jakke og åpen bok.

Han dupper av, våkner før boka treffer nesa, retter ett ord og sovner igjen.

`readInBed` → `bookDrop` → `startle` → `signatureCorrectWord` → `sleep` + `coverBreathe`

- **P3** · A04, A10, A03, A11, E01, U04, U03, U05  
- **Ting** · bed, bookOpen, pencil, readingLamp, bedFront, bedBack  
- **Effekter** · readLight

### F12 · Amara Okoro · Kjøkken

`crew12` · Mørk singlet, oransje dress rundt livet og grønn klokke.

Hun danser med kosten, feier tre tak når roboten kommer og byr den opp.

`broomSpin` → `botRoll` → `sweep` → `sweep` → `sweep` → `signatureInviteDance` → `botBob`

- **P3** · A08, B01, A11, U04, U05  
- **Ting** · broom, broomBack, speaker  
- **Effekter** · beat

### F13 · Samira Diallo · Lugar

`crew13` · Høy krøllete hestehale, oransje hårbånd, olivengrønn drakt.

Hun legger steinene på rekke, tegner rundt dem, slukker lyset og bråsnur i døra.

`putDown` → `signatureTraceStones` → `press` → `walk` → `lookBack`

- **P3** · A02, A11, A00, A01, U07, U05  
- **Ting** · threeStones, chalk, stoneMarks, lightSwitch  
- **Effekter** · roomDim

### F14 · Mei Lin · Cockpit

`crew14` · Svart bob, briller, rustrød genser og nettbrett.

Hun vrir boka mot ruta til kartet stemmer og skyver den ytterste stjerna litt nærmere.

`showItem` → `holdChart` → `signatureMoveStar`

- **P3** · A02, A06, A11, U07, U05, U03  
- **Ting** · starBook, starToken, frontWindow, tablet

## Rekvisitter

Hver rad under viser kolonnene fra venstre. I U01 tegnes samme hode fra sør, vest, øst og nord.

### U01 · crewDetails.png

| Rad | Elementer i kolonnerekkefølge |
| --- | --- |
| 0 | `crew01Head` |
| 1 | `crew02Head` |
| 2 | `crew03Head` |
| 3 | `crew04Head` |
| 4 | `crew05Head` |
| 5 | `crew06Head` |
| 6 | `crew07Head` |
| 7 | `crew08Head` |
| 8 | `crew09Head` |
| 9 | `crew10Head` |
| 10 | `crew11Head` |
| 11 | `crew12Head` |
| 12 | `crew13Head` |
| 13 | `crew14Head` |

### U02 · crewFaces.png

| Rad | Elementer i kolonnerekkefølge |
| --- | --- |
| 0 | `eyesOpen`, `eyesBlink`, `eyesClosed`, `squint`, `sleepy`, `surprised` |
| 1 | `smile`, `frown`, `singing` |

### U03 · handItems.png

| Rad | Elementer i kolonnerekkefølge |
| --- | --- |
| 0 | `emptyMug`, `fullMug`, `mugUpsideDown`, `blackMug`, `whiteMug`, `wrench` |
| 1 | `driver`, `panel`, `ore`, `ingot`, `remoteControl`, `toothbrush` |
| 2 | `cloth`, `towel`, `spoon`, `ladle`, `toast`, `burntToast` |
| 3 | `bowl`, `chopsticks`, `basilLeaf`, `scissors`, `bookmark`, `pencil` |
| 4 | `camera`, `seedling`, `wateringCan`, `needle`, `patch`, `foldedLetter` |
| 5 | `photo`, `tablet` |

### U04 · largeItems.png

| Rad | Elementer i kolonnerekkefølge |
| --- | --- |
| 0 | `broom`, `broomBack`, `bookOpen`, `bookClosed`, `blanket`, `modelShip` |
| 1 | `modelExtension`, `sketchPad`, `sketchPage`, `paper`, `foldedShip`, `canPlant` |
| 2 | `pot`, `chart`, `clearChart`, `guitar`, `tray`, `slippers` |
| 3 | `workPlate` |

### U05 · roomLayers.png

| Rad | Elementer i kolonnerekkefølge |
| --- | --- |
| 0 | `bedBack`, `bedFront`, `pilotBack`, `pilotFront`, `deskBack`, `deskFront` |
| 1 | `chairBack`, `chairFront`, `sofaBack`, `sofaFront`, `kitchenCounter`, `sink` |
| 2 | `mirror`, `stove`, `fridge`, `workbench`, `bookshelf`, `toolWall` |
| 3 | `frontWindow`, `readingLamp`, `lightSwitch`, `television`, `speaker`, `musicKeys` |
| 4 | `smallStool`, `rug`, `nightstand`, `plantShelf`, `tripod`, `seatBelt` |

### U06 · storyItems.png

| Rad | Elementer i kolonnerekkefølge |
| --- | --- |
| 0 | `screw`, `coffeeRing`, `brassKey`, `gameNote`, `gameCheck`, `framedBotPhoto` |
| 1 | `framedPairPhoto`, `radioCassette`, `spareSlipper`, `looseThread`, `leafPot`, `mugStain` |
| 2 | `modelBase`, `timerIcon`, `gamePause`, `gameRecord` |

### U07 · personalItems.png

| Rad | Elementer i kolonnerekkefølge |
| --- | --- |
| 0 | `knitting`, `needles`, `yarn`, `caliper`, `looseCap`, `harmonica` |
| 1 | `hotPepper`, `soup`, `chalk`, `threeStones`, `stoneMarks`, `starToken` |
| 2 | `starBook`, `tuningPart`, `screwPile`, `letterSeal` |

### U08 · powerDetails.png

| Rad | Elementer i kolonnerekkefølge |
| --- | --- |
| 0 | `homeStrip`, `cameraLed`, `speakerMeter`, `windowShine`, `screenFrame`, `timerLamp` |
| 1 | `warmLamp` |

## Effekter

Disse styres i kode. Prøve viser det som finnes i lystesten. Utvid betyr at en eksisterende effekt kan bygges videre på. Nytt er forslag.

| Fra | ID | Hvor | Hva skjer | Grunnlag |
| --- | --- | --- | --- | --- |
| P0 | occlusion | Lys og skygge | Oppdater hindringer når døras åpning endres. | Prøve |
| P0 | footShadow | Kontakt | Forankre skyggen i gulvet under føttene. | Nytt |
| P0 | pilotGlow | Cockpit | Lys på instrumentene når piloten setter seg. | Prøve |
| P1 | brewSteam | Kjøkken | Flytt dampkilden fra tut til kopp ved henting. | Utvid |
| P1 | machineJitter | Kjøkken | Rist maskinen én piksel fram til skruen er på plass. | Nytt |
| P1 | readLight | Lugar | Slå av lyskilden idet hånda treffer bryteren. | Prøve |
| P1 | furnaceGlow | Ovn | Varme, glød og gnister følger driftsstatus. | Prøve |
| P1 | reactorPulse | Motorrom | La reaktorringen pulsere etter last. | Prøve |
| P1 | storageSwirl | Lager | Animer lys i kista mens den er aktiv. | Prøve |
| P1 | pcIdle | Verksted | Bruk eksisterende skjermbølge i hvile. | Prøve |
| P1 | screenLight | PC og TV | Hent lysstyrke fra motivet. Ved pause fryses bildet. | Utvid |
| P1 | roomDim | Døgn | Demp romlys om natta. Behold lys ved aktive maskiner. | Nytt |
| P1 | beat | Musikk | Synkroniser fot, skulder og nivåviser, også uten lyd. | Nytt |
| P1 | carrySocket | Grep | Bytt eier for gjenstanden ved kontakt. Tegn den én gang. | Nytt |
| P1 | pauseFrame | Skjerm | Hold bildet ved avbrudd. Fortsett på riktig spillrunde. | Nytt |
| P2 | flash | Kamera | La timerlampen telle ned før en kort, svak lyspuls. | Nytt |
| P2 | sunPass | Utsikt | Flytt lyset over rommet i takt med skipets posisjon. | Nytt |
| P2 | homeLight | Historie | Følg astronautens nærvær i koblet rom. Ignorer roboter. | Nytt |
| P2 | blink | Ansikt | Bytt uttrykk ved blink. Bruk åpne øyne igjen straks etterpå. | Nytt |
| P2 | chairSlide | Møbel | Flytt stolen mot skjermen langs en ledig rute. | Nytt |
| P3 | droneArc | Utsikt | Tre droner får ulike posisjoner og ulik dybde ved ruta. | Nytt |
| P3 | fridgeLight | Kjøkken | Tenn innvendig lys når døra åpnes og slukk ved lukking. | Nytt |

## Eksisterende grafikk

| PNG i lysprøven | Bilde i px | Anker | Gulvplass |
| --- | --- | --- | --- |
| assets/crew01.png | 24 × 32 | 12, 32 | Figur |
| assets/crew02.png | 24 × 32 | 12, 32 | Figur |
| assets/crew03.png | 24 × 32 | 12, 32 | Figur |
| assets/crew04.png | 24 × 32 | 12, 32 | Figur |
| assets/crew05.png | 24 × 32 | 12, 32 | Figur |
| assets/crew06.png | 24 × 32 | 12, 32 | Figur |
| assets/crew07.png | 24 × 32 | 12, 32 | Figur |
| assets/crew08.png | 24 × 32 | 12, 32 | Figur |
| assets/crew09.png | 24 × 32 | 12, 32 | Figur |
| assets/crew10.png | 24 × 32 | 12, 32 | Figur |
| assets/crew11.png | 24 × 32 | 12, 32 | Figur |
| assets/crew12.png | 24 × 32 | 12, 32 | Figur |
| assets/crew13.png | 24 × 32 | 12, 32 | Figur |
| assets/crew14.png | 24 × 32 | 12, 32 | Figur |
| assets/bed.png | 28 × 38 | 14, 38 | 2 × 2 |
| assets/coffeeMachine.png | 30 × 32 | 15, 32 | 2 × 2 |
| assets/furnace.png | 46 × 48 | 23, 48 | 3 × 3 |
| assets/shipComputer.png | 28 × 34 | 14, 34 | 2 × 2 |
| assets/driveReactor.png | 46 × 48 | 23, 48 | 3 × 3 |
| assets/blackHoleStorageCoffin.png | 72 × 46 | 36, 46 | 5 × 3 |
| assets/pilotSeat.png | 30 × 38 | 15, 38 | 3 × 3 |
| assets/toilet.png | 20 × 32 | 10, 32 | 2 × 2 |
| assets/doorHorizontalClosed.png | 48 × 16 | 24, 16 | 3 × 1 |
| assets/doorHorizontalOpen.png | 48 × 16 | 24, 16 | 3 × 1 |
| assets/doorVerticalClosed.png | 16 × 48 | 8, 48 | 1 × 3 |
| assets/doorVerticalOpen.png | 16 × 48 | 8, 48 | 1 × 3 |

## Tegneregler

**Første ark**  
crew03Walk.png har fire rader i rekkefølgen sør, vest, øst og nord. Hver rad har hvile, venstre fot fram, samle og høyre fot fram. Spill 1, 2, 3, 0 ved 125 ms per bilde. Stopp i kolonne 0.

**Tilpasning**  
Bruk 16 × 16 kildepiksler per gulvrute. Normal figur er 24 × 32 med anker (12, 32). Større celler gir plass til armer, kost og dyne. Behold samme figurstørrelse og fotpunkt i verden.

**Retninger**  
S, W, E og N betyr sør, vest, øst og nord. To retninger bruker vest og øst. Fast betyr én avtalt vinkel ved brukspunktet. En aktivitet i fast vinkel krever en egnet plass. Tegn flere vinkler ved behov.

**Ark med klipp**  
Rader og kolonner telles fra null. Ett klipp bruker én rad per retning. Les kolonnene fra venstre. La resten av raden stå gjennomsiktig. Ingen marg eller mellomrom.

**Ark med enkeltdeler**  
U01 har én rad per person og fire kolonner i rekkefølgen S, W, E, N. Andre U-ark har seks kolonner. Grepet følger hånda. Ved stolen og senga bruker du et eget kontaktpunkt.

**Symboler**  
Les klippene fra venstre mot høyre. Pluss betyr samtidig. Et innledende ^ spiller klippet baklengs. Ved ^movie spoles filmen tilbake. Sløyfer går til neste handling. Hold siste betyr at sluttbildet blir stående.

**Tilstand**  
Sekvensene viser høydepunktene i scenen. Gå til riktig brukspunkt, vend deg og velg passende overgang ved behov. Tap og seier kan skje i ulike runder. Historier kan gå over flere døgn.

**Fast vinkel**  
Figuren ser mot sør i frie gester og dans. Personlige klipp kan plasseres ved en bestemt bruksside. Skjerminnhold tegnes rett på skjermflaten. Flytt motivet, behold leseretningen.

**Lag for figuren**  
U01 og U02 er felles for alle scener. Bytt ansiktsuttrykk og hode etter klipp, retning og valgt figur. De er utelatt fra enkeltsekvensene. Ved figur 03 skal hestehalen følge steget med litt etterslep.

**Budsjett**  
Antall bilder er brukte celler i én utgave av hvert ark. Tomme felt, eksisterende PNG-er, lys og gjentatt avspilling er utelatt. Det er et tegneanslag. En celle kan gjenbruke deler fra en annen.

**14 figurer**  
Prøv figur 03 først. Del bevegelsesmaler, håndpunkter og løse ting. Tilpass kropp, plagg, hår og hender til hver figur. A00 er prøvearket. A01–A10 er felles maler. A11 inneholder ett personlig klipp per figur.

**Tomme hender**  
Tegn nøytrale hender på 01, 04, 06, 09, 11 og 14. Skill krus, verktøy, klut, bok og nettbrett fra kroppen. Bruk kolonne 0 i gangarket som nøytral stilling. Behold asymmetriske detaljer på riktig side.

**Kopp**  
På benken står koppen ved tuten. Ved gripelukking går den til hånda. Ved avbrudd går den i beltet. På siste kontaktbilde går den tilbake til benken. Bare én kopi skal være synlig.

**Dør**  
Bruk eksisterende lukket bilde, tre nye mellombilder og eksisterende åpent bilde. Snu serien ved lukking. Dørtilstanden styrer passasje og direkte lys. Test begge veggretninger.

**Seng**  
I steg 05 er senga 2 × 3 ruter med ledig venstre langside og separat nattbord. Lystesten har 2 × 2 med nattbord og fri høyre side. Tilpass lagene til riktig seng før du tegner dyna.

**Lys**  
Tegn avslåtte flater i skarp RGBA med alfa 0 eller 255. Tegn lysfelt og glød separat. Legg kropp mellom bak- og forgrunn på stol og seng. Skjul lysende detaljer bak figuren.

**Kontroll**  
Prøv 1×, 2× og 4× med heltall og nærmeste nabo. Kontroller fotfeste, hestehale og samspill med dører, ovn og stol. Fjern tidligere kunstig heving når gangen har egne opp- og nedbevegelser.

**Spilltid**  
En aktiv ordre kan avbryte fritid. Lagring og skjult fane bruker simuleringen. Ingen vare, rekord eller jobb skal avhenge av om et bilde faktisk ble vist.

**Avgrensning**  
Planen gjelder hverdagslivet inne i skipet. Nye ark, mål utenom gangprøven, faser og bildeantall er forslag. Figurvalget i steg 05 påvirker utseendet. Personlige scener kan innføres senere.

**Prosjektgrunnlag**  
Astronautens døgnrytme v0.1, Arbeidsplan steg 05, kapittel 08 Den siste om bord, Designguide og Spriteguide v1.0, samt sprites.json og lysprøven i Idle-Space-Grafikk-v01.zip.
