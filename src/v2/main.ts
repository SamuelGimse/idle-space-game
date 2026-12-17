import {
  createApp,
  h,
  ref,
} from 'vue';

import {
  default as FlightGame,
} from './FlightGame.vue';
// Recreate the renderer, audio and controls together when the captain starts over.
const expedition = ref(0);
createApp({
  render: () => h(FlightGame, { key: expedition.value, onRelaunch: () => expedition.value++ }),
}).mount('#app');
