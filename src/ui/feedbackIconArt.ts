import type {
  FeedbackKind,
} from '../sim/gameFeedback.ts';

type Shade =
  | 'ink'
  | 'deep'
  | 'metal'
  | 'steel'
  | 'light'
  | 'dark'
  | 'mid'
  | 'accent'
  | 'glow'
  | 'shine'
  | 'signal';
type Palette = 'gold' | 'cyan' | 'green' | 'violet' | 'copper' | 'blue';
type IconArt = { palette: Palette; layers: readonly (readonly [Shade, string])[] };

/** Original, grid-drawn UI artwork. Each result has its own silhouette and material highlights. */
export const feedbackIconArt = {
  level: {
    palette: 'gold',
    layers: [
      ['ink', 'M30 10h4l6 12 12 1 2 6-11 9 3 12-6 4-8-7-10 7-6-4 4-13-10-9 2-6 13-1z'],
      ['mid', 'M32 13l6 12 13 1-11 9 3 13-11-8-11 8 3-13-11-9 14-1z'],
      ['accent', 'M32 13v19l-8 3-11-9 14-1zM32 32l11 16-11-8-11 8 3-13z'],
      ['glow', 'M32 13l6 12 13 1-19 6z'],
      ['shine', 'M29 23l3-7 3 7-3 5z'],
      ['steel', 'M10 34h7v3h-7zM12 40h5v3h-5zM47 34h7v3h-7zM47 40h5v3h-5z'],
      ['glow', 'M24 48l8 5 8-5v4l-8 5-8-5z'],
      ['shine', 'M16 13h3v3h-3zM46 13h3v3h-3z'],
    ],
  },
  salvage: {
    palette: 'copper',
    layers: [
      ['ink', 'M15 13h29l9 10v24l-9 7H16l-6-7V25z'],
      ['metal', 'M16 15h27l7 8-6 6H15l-3-5z'],
      ['steel', 'M19 17h23l4 5H17z'],
      ['deep', 'M14 28l7-7h25l5 5-8 10H14z'],
      ['signal', 'M22 23l4-7 6 7-4 7h-6z'],
      ['glow', 'M34 24l4-7 7 7-4 6h-7z'],
      ['accent', 'M13 33h30v17H17l-4-4z'],
      ['mid', 'M43 33l8-7v20l-8 4zM15 43h26v5H17z'],
      ['steel', 'M19 34h3v14h-3zM37 34h3v14h-3zM16 31h27v3H13z'],
      ['ink', 'M27 36h10v9H27z'],
      ['glow', 'M29 37h6v5h-6z'],
      ['shine', 'M29 37h6v2h-6zM48 12h2v4h-2zM46 14h6v2h-6z'],
    ],
  },
  upgrade: {
    palette: 'gold',
    layers: [
      ['ink', 'M21 17h5v-5h12v5h5l7 7v5h5v12h-5l-7 7h-5v5H26v-5h-5l-7-7H9V29h5v-5z'],
      ['metal', 'M25 20h4v-5h6v5h6l6 7v5h5v6h-5v5l-6 5h-6v3h-6v-3h-6l-6-7v-5h-5v-6h5v-5z'],
      ['steel', 'M25 20h4v-5h6v5h6l6 7h-7l-5-4h-7l-7 6-4-2z'],
      ['deep', 'M23 28h18v17H23z'],
      ['ink', 'M28 23h8l10 12-5 5h-4v9H27v-9h-4l-5-5z'],
      ['accent', 'M32 25l11 11h-9v13h-4V36h-9z'],
      ['glow', 'M32 25v11H21zM30 39h2v10h-2z'],
      ['shine', 'M45 12h3v7h-3zM43 14h7v3h-7z'],
    ],
  },
  evolution: {
    palette: 'violet',
    layers: [
      ['metal', 'M15 23l7-10h20l7 10v22l-8 9H23l-8-9z'],
      ['steel', 'M17 23l7-8h16l7 8-7 4H24z'],
      ['dark', 'M18 27h28v17l-7 7H25l-7-7z'],
      ['mid', 'M20 29h11v19h-5l-6-6z'],
      ['accent', 'M32 15l5 12 12 1-9 8 3 12-11-7-11 7 3-12-9-8 12-1z'],
      ['glow', 'M32 15l5 12 12 1-17 7z'],
      ['shine', 'M32 19l3 9-3 4-3-4z'],
      ['light', 'M11 17h3v7h-3zM9 19h7v3H9zM49 17h3v7h-3zM47 19h7v3h-7z'],
      ['glow', 'M25 49l7 4 7-4v4l-7 4-7-4z'],
    ],
  },
  room: {
    palette: 'green',
    layers: [
      ['ink', 'M13 15h38v36H13z'],
      ['metal', 'M15 17h34v31H15z'],
      ['steel', 'M15 17h34v5H20v26h-5z'],
      ['dark', 'M22 25h21v23H22z'],
      ['mid', 'M25 27h15v21H25z'],
      ['accent', 'M28 29h9v18h-9z'],
      ['glow', 'M30 30h5v10h-5zM19 20h5v2h-5zM40 20h5v2h-5z'],
      ['deep', 'M10 48h44v5H10z'],
      ['shine', 'M37 40l4 4 10-11 3 3-13 14-7-7z'],
    ],
  },
  computer: {
    palette: 'cyan',
    layers: [
      ['ink', 'M12 14h40v29H39v4h8v6H17v-6h8v-4H12z'],
      ['metal', 'M14 16h36v25H14z'],
      ['steel', 'M14 16h36v4H18v21h-4z'],
      ['dark', 'M19 21h26v15H19z'],
      ['mid', 'M21 23h22v11H21z'],
      ['glow', 'M23 25h7v2h-7zM23 30h17v2H23zM34 25h6v2h-6z'],
      ['metal', 'M28 41h8v7h-8zM20 49h24v3H20z'],
      ['signal', 'M44 37h3v2h-3z'],
      ['shine', 'M22 24h5v1h-5zM32 23h2v9h-2z'],
    ],
  },
  research: {
    palette: 'violet',
    layers: [
      ['ink', 'M26 16l6-5 7 5v5h8l6 11-6 12h-8v6l-7 5-6-5v-6h-8l-7-12 7-11h8z'],
      ['mid', 'M18 24h28l5 8-5 9H18l-5-9z'],
      ['dark', 'M21 27h22l3 5-3 6H21l-3-6z'],
      ['accent', 'M28 17l4-3 4 3v32l-4 3-4-3z'],
      ['steel', 'M16 19h4l28 26v4h-4L16 23zM44 19h4v4L20 49h-4v-4z'],
      ['dark', 'M26 26h12v12H26z'],
      ['glow', 'M29 26h6l4 6-4 6h-6l-4-6z'],
      ['shine', 'M30 28h4v5h-4zM45 15h3v3h-3z'],
    ],
  },
  robot: {
    palette: 'cyan',
    layers: [
      ['ink', 'M29 10h6v7h12l7 7v22l-6 6H16l-6-6V24l7-7h12z'],
      ['metal', 'M18 19h28l6 6v19l-6 6H18l-6-6V25z'],
      ['steel', 'M18 19h28l5 6H18v19l-6-1V25z'],
      ['dark', 'M18 27h28v14H18z'],
      ['mid', 'M20 29h24v10H20z'],
      ['glow', 'M22 30h6v6h-6zM36 30h6v6h-6z'],
      ['accent', 'M22 45h20v3H22zM9 29h3v12H9zM52 29h3v12h-3z'],
      ['shine', 'M29 10h6v5h-6zM22 30h6v2h-6zM36 30h6v2h-6z'],
    ],
  },
  material: {
    palette: 'copper',
    layers: [
      ['ink', 'M19 17l14-5 15 8 7 20-13 13H20L9 40z'],
      ['mid', 'M21 20l12-5 12 7 7 17-12 11H22L12 39z'],
      ['accent', 'M21 20l12-5 12 7-13 12-15-2z'],
      ['dark', 'M32 34l20 5-12 11-8-7zM12 39l10 11h10v-7l-15-11z'],
      ['glow', 'M33 16l10 6-12 9-8-10z'],
      ['metal', 'M30 32l5 3-3 8-9-5z'],
      ['shine', 'M25 19l8-3-2 4-6 2zM16 36h3v3h-3zM40 29h3v3h-3z'],
    ],
  },
  craft: {
    palette: 'copper',
    layers: [
      ['ink', 'M21 15h22l12 17-12 18H21L9 32z'],
      ['metal', 'M23 18h18l10 14-10 15H23L13 32z'],
      ['steel', 'M23 18h18l5 7H25l-7 11-5-4z'],
      ['dark', 'M26 25h12l6 7-6 9H26l-6-9z'],
      ['mid', 'M28 28h8l4 4-4 6h-8l-4-6z'],
      ['accent', 'M45 10h4v8h-4zM41 14h12v4H41z'],
      ['glow', 'M45 11h3v4h-3zM42 15h4v2h-4z'],
      ['shine', 'M20 44h5v3h-5zM26 46h9v2h-9z'],
    ],
  },
  installation: {
    palette: 'blue',
    layers: [
      ['ink', 'M15 13h25l10 9v30H13V26l-4-5z'],
      ['metal', 'M17 16h21l9 8v25H16V27l-4-5z'],
      ['steel', 'M17 16h21l6 5H19v25h-3V27l-4-5z'],
      ['dark', 'M23 24h18v20H23z'],
      ['mid', 'M25 27h14v8H25z'],
      ['glow', 'M27 29h10v3H27zM26 39h3v3h-3zM33 39h6v3h-6z'],
      ['accent', 'M40 35h9v5h6v7h-6v6h-7v-6h-6v-7h6v-5z'],
      ['shine', 'M43 38h3v6h6v2h-8v5h-2v-7h-5v-2h6z'],
    ],
  },
  expedition: {
    palette: 'blue',
    layers: [
      ['dark', 'M10 41l9-7h26l9 7v11H10z'],
      ['mid', 'M14 42l8-5h20l8 5v5H14z'],
      ['steel', 'M21 18l11-8 11 8v19l-6 9H27l-6-9z'],
      ['light', 'M23 20l9-7v27h-5l-4-5z'],
      ['dark', 'M26 22h12v12H26z'],
      ['accent', 'M28 24h8v8h-8z'],
      ['glow', 'M29 25h6v3h-6zM22 48h20v3H22z'],
      ['shine', 'M47 13h3v7h-3zM45 15h7v3h-7z'],
      ['signal', 'M14 43h6v3h-6zM44 43h6v3h-6z'],
    ],
  },
  discovery: {
    palette: 'violet',
    layers: [
      ['ink', 'M21 13h22l9 9v20l-9 10H21L11 42V23z'],
      ['metal', 'M23 16h18l8 8v16l-8 9H23l-9-9V25z'],
      ['dark', 'M25 20h14l6 7v11l-7 7H26l-8-8V28z'],
      ['mid', 'M30 13h4v8h-4zM30 43h4v9h-4zM11 30h10v4H11zM43 30h9v4h-9z'],
      ['accent', 'M32 21l4 8 8 3-8 4-4 9-4-9-8-4 8-3z'],
      ['glow', 'M32 21v11h12l-8-3zM32 32v13l-4-9-8-4z'],
      ['shine', 'M30 30h4v4h-4zM44 15h3v3h-3z'],
    ],
  },
  history: {
    palette: 'gold',
    layers: [
      ['ink', 'M18 11h24l9 9v33H15V15z'],
      ['metal', 'M20 14h20l8 8v28H18V17z'],
      ['steel', 'M20 14h20v7h8v3H37v-7H21v31h-3V17z'],
      ['dark', 'M23 23h19v21H23z'],
      ['accent', 'M25 25h5v15h-5zM33 25h7v3h-7zM33 31h7v3h-7zM33 37h7v3h-7z'],
      ['glow', 'M25 25h5v3h-5zM22 46h20v2H22z'],
      ['shine', 'M26 14h8v2h-8zM44 43h3v3h-3z'],
    ],
  },
  sample: {
    palette: 'green',
    layers: [
      ['ink', 'M24 10h16v10l5 6v23l-5 5H24l-5-5V26l5-6z'],
      ['metal', 'M26 12h12v8H26z'],
      ['steel', 'M26 12h12v3H26z'],
      ['dark', 'M26 21h12l5 6v21l-4 4H25l-4-4V27z'],
      ['mid', 'M24 32h16v15l-3 3H27l-3-3z'],
      ['accent', 'M27 36h10v10H27zM30 29h5v5h-5z'],
      ['glow', 'M29 36h4v7h-4zM35 43h3v3h-3zM24 25h3v22h-3z'],
      ['shine', 'M25 25h2v13h-2zM36 28h3v3h-3z'],
      ['signal', 'M15 19h3v3h-3zM46 35h3v3h-3z'],
    ],
  },
  analysis: {
    palette: 'cyan',
    layers: [
      ['ink', 'M19 11h22l8 8v18l-9 8H21l-9-9V19z'],
      ['metal', 'M21 14h18l7 7v13l-8 8H23l-8-8V21z'],
      ['dark', 'M23 19h14l5 5v8l-6 6H25l-6-6v-7z'],
      ['accent', 'M28 21h7l4 6-7 9-9-8z'],
      ['glow', 'M29 22h5l3 4-6 1-6-1z'],
      ['steel', 'M39 37l5-5 12 13v6l-5 5h-5L34 44z'],
      ['mid', 'M43 37l10 11v3l-3 2-11-12z'],
      ['shine', 'M20 21h3v10h-3zM44 38l9 10-2 2-9-10z'],
    ],
  },
  branch: {
    palette: 'violet',
    layers: [
      ['metal', 'M29 27h6v17h-6zM15 19h5v13h24V19h5v18H15z'],
      ['steel', 'M17 21h2v13h26v2H17z'],
      ['ink', 'M10 11h15v15H10zM39 11h15v15H39zM24 42h16v15H24z'],
      ['mid', 'M12 13h11v11H12zM41 13h11v11H41zM26 44h12v11H26z'],
      ['accent', 'M14 15h7v7h-7zM43 15h7v7h-7zM28 46h8v7h-8z'],
      ['glow', 'M14 15h7v3h-7zM43 15h7v3h-7zM28 46h8v3h-8z'],
      ['shine', 'M30 28h3v8h-3z'],
    ],
  },
  automation: {
    palette: 'blue',
    layers: [
      ['ink', 'M13 43h40v10H11V41h8V24l9-12h10l8 10v8H35l-5-5-5 4v14z'],
      ['metal', 'M13 45h38v6H13zM20 25l9-11h7l8 9v5h-7l-7-6-7 7v14h-5V27z'],
      ['steel', 'M22 25l8-9h5l7 7h-5l-7-4zM14 45h36v2H14z'],
      ['accent', 'M21 43h8v-5h-8zM34 29h12v8h-4v-5h-4v5h-4z'],
      ['dark', 'M17 47h4v3h-4zM27 47h4v3h-4zM37 47h4v3h-4z'],
      ['glow', 'M27 17h7v5h-7zM36 40h12v4H36z'],
      ['shine', 'M28 17h5v2h-5z'],
    ],
  },
  launch: {
    palette: 'copper',
    layers: [
      ['ink', 'M29 9h6l9 12v15l9 8v9H39l-7-5-7 5H11v-9l9-8V21z'],
      ['metal', 'M31 12h2l9 11v17l-7 7h-6l-7-7V23z'],
      ['light', 'M31 12h2v30h-7l-4-4V23z'],
      ['dark', 'M27 23h10v11H27z'],
      ['glow', 'M29 25h6v6h-6z'],
      ['mid', 'M20 37v12h-6v-4zM44 37l6 8v4h-6z'],
      ['accent', 'M27 45h10v6l-5 7-5-7z'],
      ['shine', 'M30 46h4v7l-2 3-2-3zM24 21h3v3h-3z'],
    ],
  },
  harvest: {
    palette: 'green',
    layers: [
      ['dark', 'M19 26h26l9 9v10l-9 9H19l-9-9V35z'],
      ['mid', 'M21 28h22l8 8v8l-8 7H21l-8-7v-8z'],
      ['accent', 'M17 33h13v15H20l-5-6v-5z'],
      ['glow', 'M28 11h5v14l-4 6h-5V19h-7v-7h7l4 5zM34 19l7-7h8v7l-7 7h-8z'],
      ['signal', 'M29 24h7l8-4v6l-8 5h-8l-9-5v-5z'],
      ['shine', 'M17 35h4v8h-4zM37 16h5v3h-5z'],
    ],
  },
  family: {
    palette: 'copper',
    layers: [
      ['metal', 'M13 22l19-12 19 12v29H13z'],
      ['steel', 'M13 22l19-12 19 12h-9L32 16l-10 6z'],
      ['dark', 'M18 25h28v23H18z'],
      ['mid', 'M20 38h10v10H20zM35 40h9v8h-9z'],
      ['accent', 'M21 28h8v9h-8zM36 32h7v7h-7z'],
      ['glow', 'M22 29h6v3h-6zM37 33h5v2h-5z'],
      ['signal', 'M28 22h4l2 3 2-3h4v5l-6 6-6-6z'],
      ['shine', 'M19 44h3v4h-3zM42 44h3v4h-3z'],
    ],
  },
  connection: {
    palette: 'green',
    layers: [
      ['ink', 'M10 19h12v8h20v-8h12v28H42v-8H22v8H10z'],
      ['metal', 'M12 21h8v8h24v-8h8v24h-8v-8H20v8h-8z'],
      ['steel', 'M12 21h8v3h-5v18h-3zM22 29h22v3H22zM46 21h6v3h-6z'],
      ['dark', 'M26 24h13v19H26z'],
      ['accent', 'M32 17h8l-6 13h8L28 49h-5l6-13h-7z'],
      ['glow', 'M32 19h5l-6 13h-5z'],
      ['shine', 'M14 26h3v4h-3zM47 37h3v4h-3z'],
    ],
  },
  navigation: {
    palette: 'cyan',
    layers: [
      ['metal', 'M21 14h22l9 9v18l-9 10H21L11 41V24z'],
      ['dark', 'M24 19h16l7 7v12l-7 8H24l-8-8V27z'],
      ['steel', 'M21 14h22l7 7h-8l-3-3H25l-6 6v16l-5-1V25z'],
      ['ink', 'M30 19h4l12 27-14-5-14 5z'],
      ['accent', 'M32 22l11 21-11-6-11 6z'],
      ['glow', 'M32 22v15l-11 6z'],
      ['shine', 'M31 26h2v8h-2zM45 11h3v3h-3z'],
    ],
  },
  order: {
    palette: 'green',
    layers: [
      ['ink', 'M16 14h10v-4h12v4h10v40H16z'],
      ['metal', 'M18 16h28v35H18z'],
      ['steel', 'M18 16h28v4H22v31h-4z'],
      ['dark', 'M23 23h18v24H23z'],
      ['accent', 'M28 12h8v8h-8zM26 29l4 4 8-9 3 3-11 13-7-8z'],
      ['glow', 'M28 13h8v3h-8zM25 42h14v3H25z'],
      ['shine', 'M24 26h3v3h-3z'],
    ],
  },
  delivery: {
    palette: 'blue',
    layers: [
      ['ink', 'M12 27l20-9 20 9v20l-20 9-20-9z'],
      ['mid', 'M15 29l17-8 17 8-17 8z'],
      ['metal', 'M15 31l15 7v14l-15-7z'],
      ['dark', 'M34 38l15-7v14l-15 7z'],
      ['steel', 'M19 31l13 6v4l-13-6zM30 39h4v15h-4z'],
      ['accent', 'M29 10h6v14h7L32 35 22 24h7z'],
      ['glow', 'M29 11h3v19l-6-6h3z'],
      ['shine', 'M18 37h3v7h-3zM41 40l5-3v3l-5 3z'],
    ],
  },
  capture: {
    palette: 'cyan',
    layers: [
      ['ink', 'M13 13h13v24h12V13h13v25L40 51H24L13 38z'],
      ['metal', 'M16 16h7v22l4 5h10l4-5V16h7v21L38 48H26L16 37z'],
      ['steel', 'M16 16h7v4h-4v16l9 9h9l-2 3h-9L16 37z'],
      ['accent', 'M16 16h7v11h-7zM41 16h7v11h-7z'],
      ['glow', 'M16 17h7v3h-7zM41 17h7v3h-7zM29 28l4-3 5 4-3 6h-6z'],
      ['signal', 'M29 15h3v3h-3zM34 21h3v3h-3z'],
      ['shine', 'M29 28h4v3h-4z'],
    ],
  },
  hit: {
    palette: 'gold',
    layers: [
      ['ink', 'M19 20l16-6 12 8 6 17-12 12H22L10 39z'],
      ['metal', 'M21 23l13-6 11 7 5 14-10 10H24L13 38z'],
      ['steel', 'M21 23l13-6 10 7-13 8-13-1z'],
      ['deep', 'M25 31h9v7h-9zM37 39h7v5h-7zM18 36h4v5h-4z'],
      ['accent', 'M44 10v9l10-3-5 9 8 3-11 3-4 9-3-10-9-3 10-5z'],
      ['glow', 'M44 16v10l7-1-8 5-5-5z'],
      ['shine', 'M42 22h4v5h-4zM13 16h3v3h-3z'],
    ],
  },
  shatter: {
    palette: 'copper',
    layers: [
      ['ink', 'M18 14l14 3 2 13-11 9-13-6zM38 15l13 10-2 11-13-4zM27 39l14-3 11 11-9 9H29l-8-8z'],
      ['metal', 'M20 17l9 3 2 9-9 7-9-5zM40 19l8 7-1 7-8-3zM29 42l11-3 9 9-7 5H30l-6-6z'],
      ['steel', 'M20 17l9 3-5 8-11 3zM40 19l8 7-8 1zM29 42l11-3 2 7-11 4-7-3z'],
      ['mid', 'M24 28l7 1-9 7-4-2zM42 46l7 2-7 5H31v-3z'],
      ['accent', 'M33 10h3v8h-3zM9 40h8v3H9zM50 15h3v6h-3zM19 50h3v6h-3z'],
      ['glow', 'M33 32h4v4h-4zM45 39h3v3h-3zM14 12h3v3h-3z'],
    ],
  },
} as const satisfies Record<FeedbackKind | 'evolution', IconArt>;

export const feedbackIconFills: Record<Shade, string> = {
  ink: '#0b141b',
  deep: '#22323e',
  metal: '#536e7c',
  steel: '#91aab4',
  light: '#c5d8db',
  dark: 'var(--icon-dark)',
  mid: 'var(--icon-mid)',
  accent: 'var(--icon-accent)',
  glow: 'var(--icon-glow)',
  shine: '#f0f8ec',
  signal: '#9ad8b2',
};
