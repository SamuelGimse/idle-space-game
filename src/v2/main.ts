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
const survival = ref(window.location.hash === '#survival');
window.addEventListener('hashchange', () => {
  survival.value = window.location.hash === '#survival';
});
createApp({
  render: () =>
    h(FlightGame, {
      key: String(survival.value) + '/' + expedition.value,
      survival: survival.value,
      onRelaunch: () => expedition.value++,
    }),
}).mount('#app');
