<script setup lang="ts">
import { ref, computed } from "vue";
import { Piece } from "../ts/chess";
import { toRefs } from "vue";

let props = defineProps({
    piece: Piece,
    size: Number,
    currentPlayer: String,
    selected: Boolean,
    isAnnotationMode: Boolean,
});
const emit = defineEmits(['drag-move', 'select-piece']);

const piece = props.piece as Piece;
const size = ref(props.size as number);
const outerRadius = ref((props.size as number) * 0.45);
const innerRadius = ref((props.size as number) * 0.4);

function getColor(player: string) {
    if (player == "w") {
        return "#cc3333";
    } else if (player == "b") {
        return "#333333";
    } else {
        return "#e6e6e6";
    }
}

const x = computed(() => piece.coord.getX(size.value));
const y = computed(() => piece.coord.getY(size.value));
const isSelected = computed(() => props.selected);

// 拖拽相关
const dragging = ref(false);
const dragX = ref(0);
const dragY = ref(0);
const startX = ref(0);
const startY = ref(0);

function onPointerDown(e: PointerEvent) {
    e.preventDefault();
    e.stopPropagation();
    
    // 无论是否是当前玩家的棋子，都可以选择（用于显示可达位置或移动）
    emit('select-piece', piece);
    
    // 在标注模式下只允许选择，不允许拖拽
    if (props.isAnnotationMode) {
        return;
    }
    
    // 只有当前玩家的棋子才能进行拖拽
    if (piece.side !== props.currentPlayer) {
        return;
    }
    
    // 如果棋子未选中，选中后就返回
    if (!isSelected.value) {
        return;
    }
    
    // 开始拖拽
    dragging.value = true;
    
    // 获取SVG元素和其边界
    const svgElement = (e.target as Element).closest('svg');
    if (!svgElement) return;
    
    const rect = svgElement.getBoundingClientRect();
    startX.value = e.clientX - rect.left;
    startY.value = e.clientY - rect.top;
    dragX.value = startX.value;
    dragY.value = startY.value;
    
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
}

function onPointerMove(e: PointerEvent) {
    if (!dragging.value) return;
    
    const svgElement = document.querySelector('.chess-board');
    if (!svgElement) return;
    
    const rect = svgElement.getBoundingClientRect();
    dragX.value = e.clientX - rect.left;
    dragY.value = e.clientY - rect.top;
}

function onPointerUp(e: PointerEvent) {
    if (!dragging.value) return;
    
    dragging.value = false;
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    
    emit('drag-move', { clientX: e.clientX, clientY: e.clientY });
}
</script>

<template>
    <g class="chess-piece" @pointerdown="onPointerDown">
        <!-- 选中状态的四个直角框 -->
        <g v-if="isSelected">
            <!-- 左上角 -->
            <line
                :x1="(dragging ? dragX : x) - outerRadius"
                :y1="(dragging ? dragY : y) - outerRadius"
                :x2="(dragging ? dragX : x) - outerRadius + size * 0.15"
                :y2="(dragging ? dragY : y) - outerRadius"
                :stroke="getColor(piece.side)"
                stroke-width="3"
                stroke-linecap="round"
            />
            <line
                :x1="(dragging ? dragX : x) - outerRadius"
                :y1="(dragging ? dragY : y) - outerRadius"
                :x2="(dragging ? dragX : x) - outerRadius"
                :y2="(dragging ? dragY : y) - outerRadius + size * 0.15"
                :stroke="getColor(piece.side)"
                stroke-width="3"
                stroke-linecap="round"
            />
            
            <!-- 右上角 -->
            <line
                :x1="(dragging ? dragX : x) + outerRadius"
                :y1="(dragging ? dragY : y) - outerRadius"
                :x2="(dragging ? dragX : x) + outerRadius - size * 0.15"
                :y2="(dragging ? dragY : y) - outerRadius"
                :stroke="getColor(piece.side)"
                stroke-width="3"
                stroke-linecap="round"
            />
            <line
                :x1="(dragging ? dragX : x) + outerRadius"
                :y1="(dragging ? dragY : y) - outerRadius"
                :x2="(dragging ? dragX : x) + outerRadius"
                :y2="(dragging ? dragY : y) - outerRadius + size * 0.15"
                :stroke="getColor(piece.side)"
                stroke-width="3"
                stroke-linecap="round"
            />
            
            <!-- 左下角 -->
            <line
                :x1="(dragging ? dragX : x) - outerRadius"
                :y1="(dragging ? dragY : y) + outerRadius"
                :x2="(dragging ? dragX : x) - outerRadius + size * 0.15"
                :y2="(dragging ? dragY : y) + outerRadius"
                :stroke="getColor(piece.side)"
                stroke-width="3"
                stroke-linecap="round"
            />
            <line
                :x1="(dragging ? dragX : x) - outerRadius"
                :y1="(dragging ? dragY : y) + outerRadius"
                :x2="(dragging ? dragX : x) - outerRadius"
                :y2="(dragging ? dragY : y) + outerRadius - size * 0.15"
                :stroke="getColor(piece.side)"
                stroke-width="3"
                stroke-linecap="round"
            />
            
            <!-- 右下角 -->
            <line
                :x1="(dragging ? dragX : x) + outerRadius"
                :y1="(dragging ? dragY : y) + outerRadius"
                :x2="(dragging ? dragX : x) + outerRadius - size * 0.15"
                :y2="(dragging ? dragY : y) + outerRadius"
                :stroke="getColor(piece.side)"
                stroke-width="3"
                stroke-linecap="round"
            />
            <line
                :x1="(dragging ? dragX : x) + outerRadius"
                :y1="(dragging ? dragY : y) + outerRadius"
                :x2="(dragging ? dragX : x) + outerRadius"
                :y2="(dragging ? dragY : y) + outerRadius - size * 0.15"
                :stroke="getColor(piece.side)"
                stroke-width="3"
                stroke-linecap="round"
            />
        </g>
        
        <circle
            :cx="dragging ? dragX : x"
            :cy="dragging ? dragY : y"
            :r="outerRadius"
            fill="#e6e6e6"
            :stroke="getColor(piece.side)"
            stroke-width="3"
        />
        <circle
            :cx="dragging ? dragX : x"
            :cy="dragging ? dragY : y"
            :r="innerRadius"
            fill="#e6e6e6"
            :stroke="getColor(piece.side)"
            stroke-width="2"
        />
        <text
            :x="dragging ? dragX : x"
            :y="(dragging ? dragY : y) - size * 0.025"
            :font-size="size * 0.7"
            :fill="getColor(piece.side)"
        >
            {{ piece.getChineseName() }}
        </text>
    </g>
</template>

<style scoped>
.chess-piece {
    pointer-events: auto;
    cursor: pointer;
}

/* 高亮效果已通过SVG filter属性绑定，无需类样式 */

text {
    font-family: "LiSu", serif;
    text-anchor: middle;
    dominant-baseline: central;
    user-select: none;
    pointer-events: none;
}
</style>
