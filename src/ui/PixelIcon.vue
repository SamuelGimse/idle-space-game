<script setup lang="ts">
const paths = {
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
