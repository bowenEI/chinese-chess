<script setup>
import { ref, onMounted } from 'vue'
import { drawChessBoard } from '../ts/board.ts'

defineProps({
    msg: String,
})

const size = ref(80);
const chessCanvas = ref(null);

onMounted(() => {
    const canvas = chessCanvas.value;
    if (canvas) {
        const ctx = canvas.getContext('2d');
        drawChessBoard(ctx, size.value);
    }
});
</script>

<template>
    <canvas id="chessBoard" ref="chessCanvas" :width="size * 9" :height="size * 10"></canvas>
</template>

<style scoped>
#chessBoard {
    background-color: tan;
}
</style>
