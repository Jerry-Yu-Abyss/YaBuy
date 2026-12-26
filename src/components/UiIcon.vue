<template>
  <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
    <path :d="iconPaths[name] || iconPaths.box" />
  </svg>
</template>
<script setup>
import { iconPaths } from './uiIcons.js';
defineProps({ name: { type: String, required: true } });
</script>
<style>
.ui-icon { display: inline-block; width: 1.12em; height: 1.12em; flex: 0 0 auto; vertical-align: -0.19em; color: inherit; }
</style>
