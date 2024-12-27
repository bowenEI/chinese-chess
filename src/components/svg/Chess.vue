<script setup lang="ts">
import { ref, onMounted, reactive } from "vue";
import { Piece } from "../../ts/chess";

let props = defineProps({
    piece: Piece,
    size: Number,
});

const piece = reactive(props.piece as Piece);
const size = ref(props.size as number);
const outerRadius = ref((props.size as number) * 0.45);
const innerRadius = ref((props.size as number) * 0.4);
const selected = ref(props.piece?.SELECTED);

function getColor(player: string) {
    if (player == "w") {
        return "#cc3333";
    } else if (player == "b") {
        return "#333333";
    } else {
        return "#e6e6e6";
    }
}

function handleMouseUp(event: MouseEvent) {
    // console.log("mouseup");
    piece.SELECTED = false;
    mouseX.value = piece.coord.getX(size.value);
    mouseY.value = piece.coord.getY(size.value);
}

function handleMouseDown(event: MouseEvent) {
    // console.log("mousedown");
    piece.SELECTED = true;
}

function handleMouseMove(event: MouseEvent) {
    // console.log("mousemove");
    if (piece.SELECTED) {
        // console.log("moving");
        // 获取当前鼠标的坐标
        var groupElement = document.getElementById("svgBoard");
        var svgRect = groupElement?.getBoundingClientRect();
        if (svgRect) {
            var x = event.clientX - svgRect.left; // 相对于group元素的X坐标
            var y = event.clientY - svgRect.top; // 相对于group元素的Y坐标
            mouseX.value = x;
            mouseY.value = y;
            // console.log(mouseX, mouseY);
        } else {
            // console.log("groupElement is null");
        }
    }
}

const mouseX = ref(piece.coord.getX(size.value));
const mouseY = ref(piece.coord.getY(size.value));

const getX = ref(() => {
    if (piece.SELECTED) {
        // console.log("SELECTED");
        return mouseX.value;
    } else {
        // console.log("NOT SELECTED");
        return piece.coord.getX(size.value);
    }
});

const getY = ref(() => {
    if (piece.SELECTED) {
        return mouseY.value;
    } else {
        return piece.coord.getY(size.value);
    }
});
</script>

<template>
    <g
        @mouseup="handleMouseUp"
        @mousedown="handleMouseDown"
        @mousemove="handleMouseMove"
    >
        <circle
            :cx="getX()"
            :cy="getY()"
            :r="outerRadius"
            fill="#e6e6e6"
            :stroke="getColor((piece as Piece).side)"
            stroke-width="3"
        />
        <circle
            :cx="getX()"
            :cy="getY()"
            :r="innerRadius"
            fill="#e6e6e6"
            :stroke="getColor((piece as Piece).side)"
            stroke-width="2"
        />
        <text
            :x="getX()"
            :y="getY() - (size as number) * 0.025"
            :font-size="(size as number) * 0.7"
            :fill="getColor((piece as Piece).side)"
        >
            {{ (piece as Piece).getChineseName() }}
        </text>
    </g>
</template>

<style scoped>
g:hover {
    background-color: antiquewhite;
}

text {
    font-family: "LiSu";
    text-anchor: middle;
    dominant-baseline: central;
    user-select: none;
}
</style>
