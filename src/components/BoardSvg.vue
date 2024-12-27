<script setup>
import { ref, onMounted, reactive } from 'vue'
import { Coordinate, drawChessBoard, getCrossIndexs, getCrossLineCoords } from '../ts/board.ts'
import chess from './svg/Chess.vue';
import { Position } from '../ts/chess.ts';

defineProps({
    msg: String,
})

const gridSize = ref(80);
const gap = ref(gridSize.value / 16);
const length = ref(gap.value * 2);

const lineArray = ref([]);
// 横线
for (let i = 0; i < 10; i++) {
    lineArray.value.push({ start: new Coordinate(0, i), end: new Coordinate(8, i) });
}
// 竖线
for (let i = 0; i < 9; i++) {
    if (i == 0 || i == 8) {
        lineArray.value.push({ start: new Coordinate(i, 0), end: new Coordinate(i, 9) });
    } else {
        lineArray.value.push({ start: new Coordinate(i, 0), end: new Coordinate(i, 4) });
        lineArray.value.push({ start: new Coordinate(i, 5), end: new Coordinate(i, 9) });
    }
}
// 九宫
lineArray.value.push({ start: new Coordinate(3, 0), end: new Coordinate(5, 2) });
lineArray.value.push({ start: new Coordinate(3, 2), end: new Coordinate(5, 0) });
lineArray.value.push({ start: new Coordinate(3, 7), end: new Coordinate(5, 9) });
lineArray.value.push({ start: new Coordinate(3, 9), end: new Coordinate(5, 7) });

let pos = reactive(new Position());
</script>

<template>
    <svg :width="gridSize * 9" :height="gridSize * 10" xmlns="http://www.w3.org/2000/svg">
        <rect :width="gridSize * 9" :height="gridSize * 10" fill="tan" />
        <text :x="gridSize * 2.5" :y="gridSize * 5.25" fill="#906b47" :style="`font-size: ${gridSize * 0.8}px;`">楚
            河</text>
        <text :x="gridSize * 6.5" :y="gridSize * 5.25" fill="#906b47" :style="`font-size: ${gridSize * 0.8}px;`">漢
            界</text>
        <!-- 线条 -->
        <line v-for="line in lineArray" :x1="line.start.getX(gridSize)" :y1="line.start.getY(gridSize)"
            :x2="line.end.getX(gridSize)" :y2="line.end.getY(gridSize)" stroke="black" />

        <!-- 交叉点 -->
        <g v-for="crossCoord in getCrossIndexs()">
            <line v-for="lineCoords in getCrossLineCoords(crossCoord.i, crossCoord.j, gridSize, gap, length)"
                :x1="lineCoords.x1" :y1="lineCoords.y1" :x2="lineCoords.x2" :y2="lineCoords.y2" stroke="black" />
        </g>
        <!-- 外围框线 -->
        <line :x1="gridSize / 2 - gap" :y1="gridSize / 2 - gap" :x2="gridSize / 2 * 17 + gap" :y2="gridSize / 2 - gap"
            stroke="black" stroke-width="3" />
        <line :x1="gridSize / 2 - gap" :y1="gridSize / 2 - gap" :x2="gridSize / 2 - gap" :y2="gridSize / 2 * 19 + gap"
            stroke="black" stroke-width="3" />
        <line :x1="gridSize / 2 * 17 + gap" :y1="gridSize / 2 - gap" :x2="gridSize / 2 * 17 + gap"
            :y2="gridSize / 2 * 19 + gap" stroke="black" stroke-width="3" />
        <line :x1="gridSize / 2 - gap" :y1="gridSize / 2 * 19 + gap" :x2="gridSize / 2 * 17 + gap"
            :y2="gridSize / 2 * 19 + gap" stroke="black" stroke-width="3" />

        <!-- 棋子 -->
        <chess v-for="piece in pos.getPieceArray()" :piece="piece" :size="gridSize" />
    </svg>
</template>

<style scoped>
svg>text {
    font-family: "LiSu";
    text-anchor: middle;
    user-select: none;
}
</style>
