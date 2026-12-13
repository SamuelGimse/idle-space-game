<script setup lang="ts">
const paths = {
  build: 'M1 3h18v14H1zM3 5v10h5v-4h4v4h5V5h-5v4H8V5z',
  cargo: 'M2 5l8-4 8 4v11l-8 3-8-3zM4 7v7l5 2V9zM11 9v7l5-2V7zM6 6l4 2 4-2-4-2z',
  helm: 'M10 1l7 16-7-3-7 3zM10 5l-3 8 3-1 3 1z',
  plant: 'M9 19v-8H5L1 7V2h5l4 4 3-3h6v5l-4 4h-4v7zM3 4v2l3 3h2V7L5 4zM12 7v3h2l3-3V5h-3z',
  radar:
    'M7 1h6v2h4v3h2v8h-2v3h-4v2H7v-2H3v-3H1V6h2V3h4zM7 3v2H5v3H3v4h2v3h2v2h6v-2h2v-3h2V8h-2V5h-2V3zM9 5h2v4h4v2h-4v4H9v-4H5V9h4z',
  settings: 'M2 3h16v2H2zM2 9h16v2H2zM2 15h16v2H2zM5 1h3v6H5zM12 7h3v6h-3zM7 13h3v6H7z',
  robot: 'M9 1h2v3h5v2h2v10h-2v2H4v-2H2V6h2V4h5zM5 8v4h3V8zM12 8v4h3V8zM6 14v1h8v-1z',
  furnace: 'M2 9h3V4h3V2h4v2h3v5h3v9H2zM5 12v3h10v-3zM8 7h4V5H8z',
  power: 'M11 1h4l-4 7h6L8 19H4l4-8H3z',
  cannon: 'M2 6h5V4h6v2h5v5h-5v2h-2v4H6v-4H4v-2H2zM4 8v1h12V8z',
  sound: 'M1 7h4l5-4v14l-5-4H1zM12 7h2v6h-2zM15 4h2v2h2v8h-2v2h-2v-3h2V7h-2z',
  tasks: 'M3 3h4V1h6v2h4v16H3zM5 5v12h10V5h-2v2H7V5zM7 9h6v2H7zM7 13h5v2H7z',
  lamp: 'M6 1h8v2h2v2h2v5h-2v2h-2v3H6v-3H4v-2H2V5h2V3h2zM7 17h6v2H7z',
  route: 'M1 13h6v6H1zM13 1h6v6h-6zM3 7h2v4H3zM3 4h3v2H3zM8 4h3v2H8z',
  grid: 'M1 1h18v18H1zM3 3v6h6V3zM11 3v6h6V3zM3 11v6h6v-6zM11 11v6h6v-6z',
  door: 'M2 2h16v17h-4V6H6v13H2zM8 8h4v6H8z',
  eye: 'M0 8h2V6h3V4h10v2h3v2h2v4h-2v2h-3v2H5v-2H2v-2H0zM3 9v2h2v2h10v-2h2V9h-2V7H5v2zM8 8h4v4H8z',
  close:
    'M3 2H6V5H8V7H12V5H14V2H17V6H15V8H13V12H15V14H17V17H14V15H12V13H8V15H6V17H3V14H5V12H7V8H5V6H3Z',
};
defineProps<{ name: keyof typeof paths }>();
</script>
<template>
  <svg
    viewBox="0 0 20 20"
    aria-hidden="true"
  >
    <path
      fill-rule="evenodd"
      :d="paths[name]"
    />
  </svg>
</template>
<style scoped>
svg {
  width: 18px;
  height: 18px;
  fill: #efad62;
  flex-shrink: 0;
}
</style>
