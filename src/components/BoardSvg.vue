<script setup>
import { ref, onMounted, reactive, computed } from 'vue'
import { Coordinate, drawChessBoard, getCrossIndexs, getCrossLineCoords } from '../ts/board.ts'
import chess from './Chess.vue';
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

let position = reactive(new Position());
const selectedPiece = ref(null);
const gameMessage = ref('');

// 可达位置数组
const reachableCoords = ref([]);

// 计算当前玩家的中文显示
const currentPlayerText = computed(() => {
    return position.currentPlayer === 'w' ? '红方' : '黑方';
});

// 计算游戏状态消息
const gameStatusText = computed(() => {
    switch (position.gameStatus) {
        case 'checkmate':
            return `${position.currentPlayer === 'w' ? '黑方' : '红方'}胜!`;
        case 'stalemate':
            return '困毙，平局!';
        default:
            return `轮到${currentPlayerText.value}下棋`;
    }
});

function handleSelectPiece(piece) {
    if (position.gameStatus !== 'playing') return;
    
    if (selectedPiece.value) {
        // 取消之前选中的棋子
        selectedPiece.value.SELECTED = false;
    }
    
    selectedPiece.value = piece;
    piece.SELECTED = true;
    gameMessage.value = `已选择${piece.getChineseName()}`;

    // 计算可达位置
    const coords = [];
    for (let col = 0; col < 9; col++) {
        for (let row = 0; row < 10; row++) {
            const targetCoord = new Coordinate(col, row);
            // 目标格不是己方棋子且可走
            const targetPiece = position.getPieceAt(targetCoord);
            if ((
                !targetPiece || targetPiece.side !== position.currentPlayer
            ) && piece.canMoveTo(targetCoord, position)) {
                coords.push(targetCoord);
            }
        }
    }
    reachableCoords.value = coords;
}

function handleDragMove(event) {
    if (!selectedPiece.value) return;

    // 获取SVG元素位置
    const svgElement = document.querySelector('.chess-board');
    const rect = svgElement.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    // 计算棋盘坐标
    const col = Math.round((x - gridSize.value / 2) / gridSize.value);
    const row = Math.round((y - gridSize.value / 2) / gridSize.value);
    
    // 边界检查
    if (col < 0 || col > 8 || row < 0 || row > 9) return;
    
    const targetCoord = new Coordinate(col, row);
    
    // 尝试移动棋子
    const success = position.makeMove(selectedPiece.value.coord, targetCoord);
    if (success) {
        selectedPiece.value.SELECTED = false;
        selectedPiece.value = null;
        reachableCoords.value = [];
        gameMessage.value = `${position.currentPlayer === 'w' ? '黑方' : '红方'}移动成功`;
        
        // 强制重新渲染
        position = reactive(new Position(position.fen));
    } else {
        gameMessage.value = '非法移动';
    }
}

function resetGame() {
    position = reactive(new Position());
    selectedPiece.value = null;
    reachableCoords.value = [];
    gameMessage.value = '游戏已重新开始';
}

function handleBoardClick(event) {
    if (position.gameStatus !== 'playing') return;

    const svgElement = event.currentTarget;
    const rect = svgElement.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    // 计算棋盘坐标
    const col = Math.round((x - gridSize.value / 2) / gridSize.value);
    const row = Math.round((y - gridSize.value / 2) / gridSize.value);
    
    // 边界检查
    if (col < 0 || col > 8 || row < 0 || row > 9) return;
    
    const clickedCoord = new Coordinate(col, row);
    
    if (selectedPiece.value) {
        // 已选中棋子，尝试移动到点击位置
        const success = position.makeMove(selectedPiece.value.coord, clickedCoord);
        if (success) {
            selectedPiece.value.SELECTED = false;
            selectedPiece.value = null;
            reachableCoords.value = [];
            gameMessage.value = `${position.currentPlayer === 'w' ? '黑方' : '红方'}移动成功`;
            
            // 强制重新渲染
            position = reactive(new Position(position.fen));
        } else {
            gameMessage.value = '非法移动';
        }
    }
}
</script>

<template>
    <div class="chess-container">
        <div class="game-info">
            <h2>{{ gameStatusText }}</h2>
            <p v-if="gameMessage">{{ gameMessage }}</p>
            <div class="game-controls">
                <button @click="resetGame" class="reset-button">重新开始</button>
            </div>
        </div>
        
        <svg 
            :width="gridSize * 9" 
            :height="gridSize * 10" 
            xmlns="http://www.w3.org/2000/svg"
            @click="handleBoardClick"
            class="chess-board"
        >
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

            <!-- 可达位置圆点 -->
            <circle
                v-for="coord in reachableCoords"
                :key="`reachable-${coord.column}-${coord.row}`"
                :cx="coord.getX(gridSize)"
                :cy="coord.getY(gridSize)"
                :r="gridSize * 0.15"
                fill="rgba(0, 128, 255, 0.4)"
                stroke="blue"
                stroke-width="2"
            />

            <!-- 选中位置高亮 -->
            <circle 
                v-if="selectedPiece" 
                :cx="selectedPiece.coord.getX(gridSize)" 
                :cy="selectedPiece.coord.getY(gridSize)" 
                :r="gridSize * 0.4" 
                fill="rgba(255, 255, 0, 0.3)" 
                stroke="yellow" 
                stroke-width="2"
            />

            <!-- 棋子 -->
            <chess 
                v-for="piece in position.getPieceArray()" 
                :key="`${piece.code}-${piece.side}-${piece.coord.column}-${piece.coord.row}`"
                :piece="piece" 
                :size="gridSize" 
                :current-player="position.currentPlayer"
                @drag-move="handleDragMove"
                @select-piece="handleSelectPiece"
            />
        </svg>
    </div>
</template>

<style scoped>
.chess-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 20px;
}

.game-info {
    text-align: center;
}

.game-info h2 {
    margin: 0 0 10px 0;
    color: #8B4513;
    font-size: 1.5em;
}

.game-info p {
    margin: 0 0 10px 0;
    color: #666;
    font-size: 1.1em;
}

.game-controls {
    margin-top: 10px;
}

.reset-button {
    background-color: #8B4513;
    color: white;
    border: none;
    padding: 10px 20px;
    border-radius: 5px;
    font-size: 1em;
    cursor: pointer;
    transition: background-color 0.2s;
}

.reset-button:hover {
    background-color: #654321;
}

.chess-board {
    cursor: pointer;
    border: 3px solid #8B4513;
    border-radius: 8px;
    box-shadow: 0 4px 8px rgba(0,0,0,0.2);
}

svg>text {
    font-family: "LiSu", serif;
    text-anchor: middle;
    user-select: none;
    pointer-events: none;
}
</style>
