<template><template v-for="(part, i) in parts" :key="i"><UiIcon v-if="part.icon" :name="part.icon" /><template v-else>{{ part.text }}</template></template></template>
<script setup>
import { computed } from 'vue';
import UiIcon from './UiIcon.vue';
import { splitIconText } from './uiIcons.js';
const props = defineProps({ text: { type: [String, Number], default: '' } });
const parts = computed(() => splitIconText(props.text));
</script>
