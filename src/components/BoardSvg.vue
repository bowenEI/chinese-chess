<script setup>
import { ref, onMounted, reactive, computed } from 'vue'
import { Coordinate, drawChessBoard, getCrossIndexs, getCrossLineCoords } from '../ts/board.ts'
import chess from './Chess.vue';
import { Position } from '../ts/chess.ts';
import domtoimage from 'dom-to-image';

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

    // 再次点击已选中的棋子则取消选中
    if (selectedPiece.value === piece) {
            // piece.SELECTED = false; // Removed as we are no longer using SELECTED
        selectedPiece.value = null;
        reachableCoords.value = [];
        gameMessage.value = '';
        return;
    }

    if (selectedPiece.value) {
        // 取消之前选中的棋子
            // selectedPiece.value.SELECTED = false; // Removed as we are no longer using SELECTED
    }

    selectedPiece.value = piece;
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

// 导出棋局图片
function exportBoardImage() {
    const svgElement = document.querySelector('.chess-board');
    if (!svgElement) {
        gameMessage.value = '找不到棋盘元素';
        return;
    }
    
    gameMessage.value = '正在导出图片...';
    
    try {
        // 创建SVG的副本并确保所有样式都内联
        const svgClone = svgElement.cloneNode(true);
        
        // 确保SVG有正确的尺寸和命名空间
        svgClone.setAttribute('width', '720');
        svgClone.setAttribute('height', '800');
        svgClone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        
        // 内联所有样式
        const textElements = svgClone.querySelectorAll('text');
        textElements.forEach(text => {
            text.setAttribute('font-family', 'LiSu, serif');
            text.setAttribute('text-anchor', 'middle');
            text.setAttribute('dominant-baseline', 'central');
            const fontSize = parseFloat(text.style.fontSize || text.getAttribute('font-size') || '56');
            text.setAttribute('font-size', fontSize);
            text.style.dominantBaseline = 'central';
            text.style.textAnchor = 'middle';
            text.style.fontFamily = 'LiSu, serif';

            // 针对“楚河汉界”特殊处理，导出时将 y 坐标向上微调
            const content = text.textContent.replace(/\s/g, '');
            if (content === '楚河' || content === '漢界') {
                const y = parseFloat(text.getAttribute('y'));
                text.setAttribute('y', String(y - fontSize / 4 * 1.5)); // 可微调为 fontSize/5 或 fontSize/4
            }
        });
        
        // 序列化SVG
        const svgData = new XMLSerializer().serializeToString(svgClone);
        const svgBlob = new Blob([svgData], { type: 'image/svg+xml' });
        const svgUrl = URL.createObjectURL(svgBlob);
        
        // 创建图片元素
        const img = new Image();
        img.onload = function() {
            // 创建Canvas
            const canvas = document.createElement('canvas');
            canvas.width = 720;
            canvas.height = 800;
            const ctx = canvas.getContext('2d');
            
            // 设置白色背景
            ctx.fillStyle = 'white';
            ctx.fillRect(0, 0, 720, 800);
            
            // 绘制SVG到Canvas
            ctx.drawImage(img, 0, 0, 720, 800);
            
            // 导出为PNG
            canvas.toBlob(function(blob) {
                const link = document.createElement('a');
                link.download = `chess-board-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.png`;
                link.href = URL.createObjectURL(blob);
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                
                // 清理URL对象
                URL.revokeObjectURL(svgUrl);
                URL.revokeObjectURL(link.href);
                
                gameMessage.value = '棋局图片导出成功';
            }, 'image/png', 1.0);
        };
        
        img.onerror = function(error) {
            console.error('图片加载失败:', error);
            URL.revokeObjectURL(svgUrl);
            gameMessage.value = '图片生成失败';
        };
        
        img.src = svgUrl;
        
    } catch (error) {
        console.error('导出过程出错:', error);
        gameMessage.value = `导出失败: ${error.message || '未知错误'}`;
    }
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
                <button @click="exportBoardImage" class="export-button">导出棋局图片</button>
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

            <!-- 可达位置圆点（放在棋子之上） -->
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

            <!-- 选中位置高亮（放在棋子之上） -->
            <circle 
                v-if="selectedPiece" 
                :cx="selectedPiece.coord.getX(gridSize)" 
                :cy="selectedPiece.coord.getY(gridSize)" 
                :r="gridSize * 0.4" 
                fill="rgba(92, 115, 85, 0.3)" 
                stroke-width="2"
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

.reset-button, .export-button {
    background-color: #8B4513;
    color: white;
    border: none;
    padding: 10px 20px;
    border-radius: 5px;
    font-size: 1em;
    cursor: pointer;
    transition: background-color 0.2s;
    margin-right: 10px;
}

.reset-button:hover, .export-button:hover {
    background-color: #654321;
}

.export-button {
    background-color: #2E8B57;
}

.export-button:hover {
    background-color: #228B22;
}

.chess-board {
    cursor: pointer;
    border: none;
    border-radius: 0;
    box-shadow: none;
}

svg>text {
    font-family: "LiSu", serif;
    text-anchor: middle;
    user-select: none;
    pointer-events: none;
}
</style>
