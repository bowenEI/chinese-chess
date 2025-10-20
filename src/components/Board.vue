<script setup>
import { ref, onMounted, reactive, computed, nextTick } from 'vue'
import { Coordinate, drawChessBoard, getCrossIndexs, getCrossLineCoords } from '../ts/board.ts'
import chess from './Chess.vue';
import { Position, Piece } from '../ts/chess.ts';

defineProps({
    msg: String,
})

import GIF from 'gif.js';
const gridSize = ref(80);
const gap = ref(gridSize.value / 16);
const length = ref(gap.value * 2);
const renderKey = ref(0);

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

// 着法记录相关
const isRecording = ref(false);
const moveHistory = ref([]);
const recordingStartFen = ref('');

// 标注模式相关
const isAnnotationMode = ref(false);
const annotations = ref([]);
const annotationArrows = ref([]);
const annotationOrderCounter = ref(0); // 标注序号计数器

// 标注颜色调色板（稍微暗一些的配色）
const annotationColorPalette = [
    '#D63447', // 深珊瑚红
    '#3BB09C', // 深青绿色
    '#2E86AB', // 深天蓝色
    '#73A580', // 深薄荷绿
    '#F0C05A', // 深柠檬黄
    '#C17BA7', // 深梅花紫
    '#75B79E', // 深薄荷蓝
    '#E8C547', // 深香槟金
    '#9B72AA', // 深薰衣草紫
    '#5DADE2', // 深天空蓝
    '#F4A261', // 深桃色橙
    '#58D68D', // 深翡翠绿
    '#E74C3C', // 深玫瑰粉
    '#5DCEA3', // 深海绿色
    '#85C1E9', // 深粉蓝色
    '#F7C46C'  // 深杏黄色
];

// 获取标注颜色（基于索引的循环调色板）
function getAnnotationColor(index) {
    return annotationColorPalette[index % annotationColorPalette.length];
}

// 获取棋子颜色（与Chess.vue保持一致）
function getPieceColor(side) {
    if (side === "w") {
        return "#cc3333"; // 红方
    } else if (side === "b") {
        return "#333333"; // 黑方
    } else {
        return "#e6e6e6"; // 默认
    }
}

// 统一直角方框线宽（正常选择与标注起点使用同一逻辑）
function getCornerStrokeWidth() {
    return Math.max(2, gridSize.value * 0.06);
}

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
    // 摆棋模式下不处理选子与走子
    if (isSetupMode.value) return;

    // 标注模式下的处理
    if (isAnnotationMode.value) {
        // 在标注模式下，选择棋子用于显示可能的着法（标注用）
        if (selectedPiece.value && 
            selectedPiece.value.coord.column === piece.coord.column && 
            selectedPiece.value.coord.row === piece.coord.row) {
            piece.toggleSelect(); // 取消选择
            selectedPiece.value = null;
            reachableCoords.value = [];
            gameMessage.value = '';
            return;
        }

        if (selectedPiece.value) {
            // 取消之前选中的棋子
            selectedPiece.value.toggleSelect();
        }

        selectedPiece.value = piece;
        piece.toggleSelect(); // 选择新的棋子
        gameMessage.value = `标注模式：已选择${piece.getChineseName()}，点击目标位置添加箭头标注`;

        // 计算可达位置（用于标注）
        const coords = [];
        for (let col = 0; col < 9; col++) {
            for (let row = 0; row < 10; row++) {
                const targetCoord = new Coordinate(col, row);
                // 目标格不是己方棋子且可走
                const targetPiece = position.getPieceAt(targetCoord);
                if ((
                    !targetPiece || targetPiece.side !== piece.side
                ) && piece.canMoveTo(targetCoord, position)) {
                    coords.push(targetCoord);
                }
            }
        }
        reachableCoords.value = coords;
        return;
    }

    // 正常游戏模式下的处理
    // 只能选择当前玩家的棋子
    if (piece.side !== position.currentPlayer) {
        return;
    }

    // 再次点击已选中的棋子则取消选中
    if (selectedPiece.value && 
        selectedPiece.value.coord.column === piece.coord.column && 
        selectedPiece.value.coord.row === piece.coord.row) {
        piece.toggleSelect(); // 取消选择
        selectedPiece.value = null;
        reachableCoords.value = [];
        gameMessage.value = '';
        return;
    }

    if (selectedPiece.value) {
        // 取消之前选中的棋子
        selectedPiece.value.toggleSelect();
    }

    selectedPiece.value = piece;
    piece.toggleSelect(); // 选择新的棋子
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
    // 标注模式下不处理拖拽移动
    if (isAnnotationMode.value) return;
    // 摆棋模式下不处理拖拽移动
    if (isSetupMode.value) return;
    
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
    const fromCoord = new Coordinate(selectedPiece.value.coord.column, selectedPiece.value.coord.row);
    const success = position.makeMove(selectedPiece.value.coord, targetCoord);
    if (success) {
        if (isRecording.value) {
            moveHistory.value.push({
                from: fromCoord,
                to: targetCoord,
                fen: position.fen,
                piece: selectedPiece.value.code,
                side: selectedPiece.value.side
            });
        }
        selectedPiece.value.toggleSelect(); // 取消选择
        selectedPiece.value = null;
        reachableCoords.value = [];
        gameMessage.value = `${position.currentPlayer === 'w' ? '黑方' : '红方'}移动成功`;
        // 仅触发视图刷新
        renderKey.value++;
    } else {
        gameMessage.value = '非法移动';
    }
}

function resetGame() {
    position = reactive(new Position());
    selectedPiece.value = null;
    reachableCoords.value = [];
    isRecording.value = false;
    moveHistory.value = [];
    recordingStartFen.value = '';
    gameMessage.value = '游戏已重新开始';
}

// 开始记录着法
function startRecording() {
    isRecording.value = true;
    moveHistory.value = [];
    recordingStartFen.value = position.fen;
    gameMessage.value = '开始记录着法';
}

// 停止记录着法
function stopRecording() {
    isRecording.value = false;
    gameMessage.value = `停止记录着法，共记录 ${moveHistory.value.length} 步`;
}

// 捕获当前棋盘状态为图片
// highlight: { from: Coordinate, to: Coordinate, side: 'w'|'b' } | null
async function captureBoardAsImage(targetPosition = null, highlight = null) {
    return new Promise((resolve, reject) => {
        try {
            // 如果传入了目标位置，临时切换到该位置
            let originalPosition = null;
            if (targetPosition) {
                originalPosition = position;
                position = reactive(new Position(targetPosition));
            }
            
            // 使用 nextTick 等待 Vue 更新 DOM
            const executeCapture = () => {
                const svgElement = document.querySelector('.chess-board');
                if (!svgElement) {
                    reject(new Error('找不到棋盘元素'));
                    return;
                }
                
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

                    // 针对"楚河汉界"特殊处理，导出时将 y 坐标向上微调
                    const content = text.textContent.replace(/\s/g, '');
                    if (content === '楚河' || content === '漢界') {
                        const y = parseFloat(text.getAttribute('y'));
                        text.setAttribute('y', String(y - fontSize / 4 * 1.5));
                    }
                });
                
                // 若需要，添加一步着法的高亮标注（起点空心圆 + 终点直角框）
                if (highlight && highlight.from && highlight.to) {
                    const ns = 'http://www.w3.org/2000/svg';
                    const overlay = document.createElementNS(ns, 'g');
                    overlay.setAttribute('data-export-overlay', 'true');

                    const color = highlight.side === 'w' ? '#cc3333' : '#333333';
                    const r = gridSize.value * 0.22;
                    const strokeWidth = Math.max(3, gridSize.value * 0.06);

                    const cx1 = highlight.from.getX(gridSize.value);
                    const cy1 = highlight.from.getY(gridSize.value);
                    const cx2 = highlight.to.getX(gridSize.value);
                    const cy2 = highlight.to.getY(gridSize.value);

                    // 起点圆（空心）
                    const c1 = document.createElementNS(ns, 'circle');
                    c1.setAttribute('cx', String(cx1));
                    c1.setAttribute('cy', String(cy1));
                    c1.setAttribute('r', String(r));
                    c1.setAttribute('fill', 'none');
                    c1.setAttribute('stroke', color);
                    c1.setAttribute('stroke-width', String(strokeWidth));
                    overlay.appendChild(c1);

                    // 终点四个直角框（框住棋子）
                    const cornerSize = gridSize.value * 0.15; // 直角长度
                    const outerRadius = gridSize.value * 0.45; // 棋子外半径

                    // 左上角
                    const topLeft1 = document.createElementNS(ns, 'line');
                    topLeft1.setAttribute('x1', String(cx2 - outerRadius));
                    topLeft1.setAttribute('y1', String(cy2 - outerRadius));
                    topLeft1.setAttribute('x2', String(cx2 - outerRadius + cornerSize));
                    topLeft1.setAttribute('y2', String(cy2 - outerRadius));
                    topLeft1.setAttribute('stroke', color);
                    topLeft1.setAttribute('stroke-width', String(strokeWidth));
                    topLeft1.setAttribute('stroke-linecap', 'round');
                    overlay.appendChild(topLeft1);

                    const topLeft2 = document.createElementNS(ns, 'line');
                    topLeft2.setAttribute('x1', String(cx2 - outerRadius));
                    topLeft2.setAttribute('y1', String(cy2 - outerRadius));
                    topLeft2.setAttribute('x2', String(cx2 - outerRadius));
                    topLeft2.setAttribute('y2', String(cy2 - outerRadius + cornerSize));
                    topLeft2.setAttribute('stroke', color);
                    topLeft2.setAttribute('stroke-width', String(strokeWidth));
                    topLeft2.setAttribute('stroke-linecap', 'round');
                    overlay.appendChild(topLeft2);

                    // 右上角
                    const topRight1 = document.createElementNS(ns, 'line');
                    topRight1.setAttribute('x1', String(cx2 + outerRadius));
                    topRight1.setAttribute('y1', String(cy2 - outerRadius));
                    topRight1.setAttribute('x2', String(cx2 + outerRadius - cornerSize));
                    topRight1.setAttribute('y2', String(cy2 - outerRadius));
                    topRight1.setAttribute('stroke', color);
                    topRight1.setAttribute('stroke-width', String(strokeWidth));
                    topRight1.setAttribute('stroke-linecap', 'round');
                    overlay.appendChild(topRight1);

                    const topRight2 = document.createElementNS(ns, 'line');
                    topRight2.setAttribute('x1', String(cx2 + outerRadius));
                    topRight2.setAttribute('y1', String(cy2 - outerRadius));
                    topRight2.setAttribute('x2', String(cx2 + outerRadius));
                    topRight2.setAttribute('y2', String(cy2 - outerRadius + cornerSize));
                    topRight2.setAttribute('stroke', color);
                    topRight2.setAttribute('stroke-width', String(strokeWidth));
                    topRight2.setAttribute('stroke-linecap', 'round');
                    overlay.appendChild(topRight2);

                    // 左下角
                    const bottomLeft1 = document.createElementNS(ns, 'line');
                    bottomLeft1.setAttribute('x1', String(cx2 - outerRadius));
                    bottomLeft1.setAttribute('y1', String(cy2 + outerRadius));
                    bottomLeft1.setAttribute('x2', String(cx2 - outerRadius + cornerSize));
                    bottomLeft1.setAttribute('y2', String(cy2 + outerRadius));
                    bottomLeft1.setAttribute('stroke', color);
                    bottomLeft1.setAttribute('stroke-width', String(strokeWidth));
                    bottomLeft1.setAttribute('stroke-linecap', 'round');
                    overlay.appendChild(bottomLeft1);

                    const bottomLeft2 = document.createElementNS(ns, 'line');
                    bottomLeft2.setAttribute('x1', String(cx2 - outerRadius));
                    bottomLeft2.setAttribute('y1', String(cy2 + outerRadius));
                    bottomLeft2.setAttribute('x2', String(cx2 - outerRadius));
                    bottomLeft2.setAttribute('y2', String(cy2 + outerRadius - cornerSize));
                    bottomLeft2.setAttribute('stroke', color);
                    bottomLeft2.setAttribute('stroke-width', String(strokeWidth));
                    bottomLeft2.setAttribute('stroke-linecap', 'round');
                    overlay.appendChild(bottomLeft2);

                    // 右下角
                    const bottomRight1 = document.createElementNS(ns, 'line');
                    bottomRight1.setAttribute('x1', String(cx2 + outerRadius));
                    bottomRight1.setAttribute('y1', String(cy2 + outerRadius));
                    bottomRight1.setAttribute('x2', String(cx2 + outerRadius - cornerSize));
                    bottomRight1.setAttribute('y2', String(cy2 + outerRadius));
                    bottomRight1.setAttribute('stroke', color);
                    bottomRight1.setAttribute('stroke-width', String(strokeWidth));
                    bottomRight1.setAttribute('stroke-linecap', 'round');
                    overlay.appendChild(bottomRight1);

                    const bottomRight2 = document.createElementNS(ns, 'line');
                    bottomRight2.setAttribute('x1', String(cx2 + outerRadius));
                    bottomRight2.setAttribute('y1', String(cy2 + outerRadius));
                    bottomRight2.setAttribute('x2', String(cx2 + outerRadius));
                    bottomRight2.setAttribute('y2', String(cy2 + outerRadius - cornerSize));
                    bottomRight2.setAttribute('stroke', color);
                    bottomRight2.setAttribute('stroke-width', String(strokeWidth));
                    bottomRight2.setAttribute('stroke-linecap', 'round');
                    overlay.appendChild(bottomRight2);

                    svgClone.appendChild(overlay);
                }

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
                    
                    // 清理URL对象
                    URL.revokeObjectURL(svgUrl);
                    
                    // 恢复原始位置
                    if (originalPosition) {
                        position = originalPosition;
                    }
                    
                    resolve(canvas);
                };
                
                img.onerror = function(error) {
                    console.error('图片加载失败:', error);
                    URL.revokeObjectURL(svgUrl);
                    if (originalPosition) {
                        position = originalPosition;
                    }
                    reject(error);
                };
                
                img.src = svgUrl;
            };
            
            if (targetPosition) {
                // 等待 Vue 更新 DOM 后执行：强制刷新 key 并在 nextTick + rAF 后截图
                renderKey.value++;
                nextTick(() => {
                    requestAnimationFrame(() => {
                        executeCapture();
                    });
                });
            } else {
                executeCapture();
            }
            
        } catch (error) {
            console.error('捕获图片过程出错:', error);
            reject(error);
        }
    });
}

// 导出着法动画 GIF
async function exportMoveAnimationGif() {
    if (moveHistory.value.length === 0) {
        gameMessage.value = '没有记录的着法，无法导出动画';
        return;
    }
    
    gameMessage.value = '正在生成着法动画 GIF，请稍候...';
    
    try {
        // 创建 GIF 对象
        const gif = new GIF({
            workers: 2,
            quality: 10,
            width: 720,
            height: 800,
              workerScript: '/gif.worker.js'
        });
        
    // 添加初始局面（无标注）
    const initialCanvas = await captureBoardAsImage(recordingStartFen.value, null);
    gif.addFrame(initialCanvas, { delay: 1000, copy: true }); // 1秒
        
        // 依次添加每一步的局面
        for (let i = 0; i < moveHistory.value.length; i++) {
            const move = moveHistory.value[i];
            const canvas = await captureBoardAsImage(
                move.fen,
                { from: move.from, to: move.to, side: move.side }
            );
            gif.addFrame(canvas, { delay: 1000, copy: true }); // 每步1秒
        }
        
        // 在最后一步多停留一会
                const finalCanvas = await captureBoardAsImage(
                        moveHistory.value[moveHistory.value.length - 1].fen,
                        { from: moveHistory.value[moveHistory.value.length - 1].from,
                            to: moveHistory.value[moveHistory.value.length - 1].to,
                            side: moveHistory.value[moveHistory.value.length - 1].side }
                );
                gif.addFrame(finalCanvas, { delay: 2000, copy: true }); // 2秒
        
        // 渲染 GIF
        gif.on('finished', function(blob) {
            const link = document.createElement('a');
            link.download = `chess-moves-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.gif`;
            link.href = URL.createObjectURL(blob);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(link.href);
            
            gameMessage.value = `着法动画导出成功！共 ${moveHistory.value.length} 步着法`;
        });
        
        gif.on('progress', function(p) {
            gameMessage.value = `正在生成 GIF... ${Math.round(p * 100)}%`;
        });
        
        gif.render();
        
    } catch (error) {
        console.error('导出着法动画失败:', error);
        gameMessage.value = `导出失败: ${error.message || '未知错误'}`;
    }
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
    
    // 标注模式下的处理
    if (isAnnotationMode.value) {
        if (selectedPiece.value) {
            // 已选中棋子，添加箭头标注到点击位置
            const fromCoord = new Coordinate(selectedPiece.value.coord.column, selectedPiece.value.coord.row);
            
            // 检查是否在可达位置内
            const isReachable = reachableCoords.value.some(coord => 
                coord.column === clickedCoord.column && coord.row === clickedCoord.row
            );
            
            if (isReachable) {
                addArrowAnnotation(fromCoord, clickedCoord, selectedPiece.value);
            } else {
                gameMessage.value = '该位置不是有效的着法位置';
            }
            
            // 取消选择
            selectedPiece.value.toggleSelect();
            selectedPiece.value = null;
            reachableCoords.value = [];
        }
        return;
    }
    
    // 摆棋模式：点击任意格进行摆放/清空
    if (isSetupMode.value) {
        handleSetupClick(clickedCoord);
        return;
    }

    // 正常游戏模式下的处理
    if (selectedPiece.value) {
        // 已选中棋子，尝试移动到点击位置
        const fromCoord = new Coordinate(selectedPiece.value.coord.column, selectedPiece.value.coord.row);
        const success = position.makeMove(selectedPiece.value.coord, clickedCoord);
        if (success) {
            // 记录着法
            if (isRecording.value) {
                moveHistory.value.push({
                    from: fromCoord,
                    to: clickedCoord,
                    fen: position.fen,
                    piece: selectedPiece.value.code,
                    side: selectedPiece.value.side
                });
            }
            
            selectedPiece.value.toggleSelect(); // 取消选择
            selectedPiece.value = null;
            reachableCoords.value = [];
            gameMessage.value = `${position.currentPlayer === 'w' ? '黑方' : '红方'}移动成功`;
            // 仅触发视图刷新
            renderKey.value++;
        } else {
            gameMessage.value = '非法移动';
        }
    }
}

// -------------------- 摆棋模式相关 --------------------
const isSetupMode = ref(false);
const setupSelectedCode = ref('R'); // 默认选中红车（大写=红，小写=黑）；使用 'EMPTY' 表示橡皮擦

// 简易棋子选项（红黑双方）。使用 FEN 字符表示
const piecePalette = [
    { label: '红车', code: 'R' },
    { label: '红马', code: 'N' },
    { label: '红相', code: 'B' },
    { label: '红仕', code: 'A' },
    { label: '红帅', code: 'K' },
    { label: '红炮', code: 'C' },
    { label: '红兵', code: 'P' },
    { label: '黑车', code: 'r' },
    { label: '黑马', code: 'n' },
    { label: '黑象', code: 'b' },
    { label: '黑士', code: 'a' },
    { label: '黑将', code: 'k' },
    { label: '黑炮', code: 'c' },
    { label: '黑卒', code: 'p' },
    { label: '空', code: 'EMPTY' },
];

function makeIconPiece(code) {
    if (code === 'EMPTY') return null;
    const isRed = code === code.toUpperCase();
    const side = isRed ? 'w' : 'b';
    // 预览图以 (0,0) 位置 + size=40 渲染，中心点在 20,20
    return new Piece(code, side, 0, 0);
}

function toggleSetupMode() {
    isSetupMode.value = !isSetupMode.value;
    // 进入/退出时清理选择与提示
    if (selectedPiece.value) {
        selectedPiece.value.toggleSelect();
        selectedPiece.value = null;
    }
    reachableCoords.value = [];
    if (isSetupMode.value) {
        gameMessage.value = '已进入摆棋模式：选择棋子后点击棋盘摆放，选择“空”可清空格子';
    } else {
        gameMessage.value = '已退出摆棋模式，当前摆盘保留';
    }
}

function clearBoardInSetup() {
    if (!isSetupMode.value) return;
    position.clearBoard();
    renderKey.value++;
}

// 合法性辅助函数
function inPalace(side, col, row) {
    if (side === 'w') return col >= 3 && col <= 5 && row >= 7 && row <= 9;
    return col >= 3 && col <= 5 && row >= 0 && row <= 2;
}

function elephantOwnSide(side, row) {
    // 象/相不能过河
    if (side === 'w') return row >= 5;
    return row <= 4;
}

function isLegalPlacement(code, col, row) {
    const isRed = code === code.toUpperCase();
    const side = isRed ? 'w' : 'b';
    const lower = code.toLowerCase();

    switch (lower) {
        case 'k':
            return inPalace(side, col, row);
        case 'a':
            return inPalace(side, col, row);
        case 'b':
            return elephantOwnSide(side, row);
        case 'p':
            // 兵/卒：无限制地摆放在本盘任意处通常也是允许的；这里仅限制在棋盘内
            return row >= 0 && row <= 9 && col >= 0 && col <= 8;
        default:
            // 车马炮不限；这里只做边界
            return row >= 0 && row <= 9 && col >= 0 && col <= 8;
    }
}

function handleSetupClick(coord) {
    // 橡皮擦
    if (setupSelectedCode.value === null || setupSelectedCode.value === 'EMPTY') {
        position.setPieceAt(coord, null);
        renderKey.value++;
        return;
    }

    const code = setupSelectedCode.value;
    // 简单合法性校验
    if (!isLegalPlacement(code, coord.column, coord.row)) {
        gameMessage.value = '此处不允许摆放该棋子（简易规则检查失败）';
        return;
    }

    // 允许叠放覆盖：直接放置，若有同色或异色子直接替换
    position.setPieceAt(coord, code);
    renderKey.value++;
}

// 处理双击事件（用于位置标注）
function handleBoardDoubleClick(event) {
    if (!isAnnotationMode.value) return;
    
    event.preventDefault();
    event.stopPropagation();
    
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
    addPositionAnnotation(clickedCoord);
}

// 悔棋：调用 position.undo 并刷新界面
function undoMove() {
    const ok = position.undo();
    if (ok) {
        selectedPiece.value = null;
        reachableCoords.value = [];
        gameMessage.value = '已悔棋，轮到' + (position.currentPlayer === 'w' ? '红方' : '黑方');
        renderKey.value++;
        // 如果在记录模式下，同时丢弃最后一步的记录（与局面同步）
        if (isRecording.value && moveHistory.value.length > 0) {
            moveHistory.value.pop();
        }
    } else {
        gameMessage.value = '没有可以悔棋的步数';
    }
}

// 标注模式控制函数
function toggleAnnotationMode() {
    isAnnotationMode.value = !isAnnotationMode.value;
    
    if (isAnnotationMode.value) {
        gameMessage.value = '已进入标注模式 - 单击棋子再单击目标位置添加箭头标注，双击位置添加位置标注';
        // 清除当前选择状态
        if (selectedPiece.value) {
            selectedPiece.value.toggleSelect();
            selectedPiece.value = null;
        }
        reachableCoords.value = [];
    } else {
        gameMessage.value = '已退出标注模式，所有标注已清除';
        // 清除所有标注
        annotations.value = [];
        annotationArrows.value = [];
        annotationOrderCounter.value = 0; // 重置计数器
        // 清除选择状态
        if (selectedPiece.value) {
            selectedPiece.value.toggleSelect();
            selectedPiece.value = null;
        }
        reachableCoords.value = [];
    }
}

// 添加位置标注
function addPositionAnnotation(coord) {
    const existingIndex = annotations.value.findIndex(
        ann => ann.coord.column === coord.column && ann.coord.row === coord.row
    );
    
    if (existingIndex !== -1) {
        // 如果已存在，则删除
        annotations.value.splice(existingIndex, 1);
        gameMessage.value = '位置标注已删除';
    } else {
        // 否则添加新标注，分配颜色索引和序号
        const colorIndex = (annotations.value.length + annotationArrows.value.length) % annotationColorPalette.length;
        annotationOrderCounter.value++;
        annotations.value.push({
            coord: new Coordinate(coord.column, coord.row),
            type: 'position',
            colorIndex: colorIndex,
            order: annotationOrderCounter.value // 添加序号
        });
        gameMessage.value = '位置标注已添加';
    }
}

// 添加箭头标注
function addArrowAnnotation(from, to, piece) {
    const existingIndex = annotationArrows.value.findIndex(
        arr => arr.from.column === from.column && arr.from.row === from.row &&
               arr.to.column === to.column && arr.to.row === to.row
    );
    
    if (existingIndex !== -1) {
        // 如果已存在，则删除
        annotationArrows.value.splice(existingIndex, 1);
        gameMessage.value = '箭头标注已删除';
    } else {
        // 否则添加新箭头标注，分配颜色索引和序号
        const colorIndex = (annotations.value.length + annotationArrows.value.length) % annotationColorPalette.length;
        annotationOrderCounter.value++;
        annotationArrows.value.push({
            from: new Coordinate(from.column, from.row),
            to: new Coordinate(to.column, to.row),
            piece: piece,
            colorIndex: colorIndex,
            order: annotationOrderCounter.value // 添加序号
        });
        gameMessage.value = '箭头标注已添加';
    }
}
</script>

<template>
    <div class="chess-container">
        <svg 
            :key="renderKey"
            :width="gridSize * 9" 
            :height="gridSize * 10" 
            xmlns="http://www.w3.org/2000/svg"
            @click="handleBoardClick"
            @dblclick="handleBoardDoubleClick"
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
                :selected="selectedPiece && selectedPiece.coord.column === piece.coord.column && selectedPiece.coord.row === piece.coord.row"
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

            <!-- 位置标注 -->
            <g v-for="(annotation, index) in annotations" :key="`annotation-${index}`">
                <!-- 圆圈 -->
                <circle
                    :cx="annotation.coord.getX(gridSize)"
                    :cy="annotation.coord.getY(gridSize)"
                    :r="gridSize * 0.25"
                    :fill="getAnnotationColor(annotation.colorIndex)"
                    :stroke="getAnnotationColor(annotation.colorIndex)"
                    stroke-width="2"
                />
                <!-- 数字文本 -->
                <text
                    :x="annotation.coord.getX(gridSize)"
                    :y="annotation.coord.getY(gridSize)"
                    text-anchor="middle"
                    dominant-baseline="central"
                    :style="`font-size: ${gridSize * 0.3}px; font-weight: bold; fill: white; user-select: none;`"
                >
                    {{ annotation.order }}
                </text>
            </g>

            <!-- 标注走法的起点直角框 -->
            <g v-for="(arrow, index) in annotationArrows" :key="`arrow-from-${index}`">
                <!-- 四个直角框 -->
                <!-- 左上角 -->
                <line
                    :x1="arrow.from.getX(gridSize) - gridSize * 0.45"
                    :y1="arrow.from.getY(gridSize) - gridSize * 0.45"
                    :x2="arrow.from.getX(gridSize) - gridSize * 0.45 + gridSize * 0.15"
                    :y2="arrow.from.getY(gridSize) - gridSize * 0.45"
                    :stroke="getAnnotationColor(arrow.colorIndex)"
                    :stroke-width="getCornerStrokeWidth()"
                    stroke-linecap="round"
                />
                <line
                    :x1="arrow.from.getX(gridSize) - gridSize * 0.45"
                    :y1="arrow.from.getY(gridSize) - gridSize * 0.45"
                    :x2="arrow.from.getX(gridSize) - gridSize * 0.45"
                    :y2="arrow.from.getY(gridSize) - gridSize * 0.45 + gridSize * 0.15"
                    :stroke="getAnnotationColor(arrow.colorIndex)"
                    :stroke-width="getCornerStrokeWidth()"
                    stroke-linecap="round"
                />
                <!-- 右上角 -->
                <line
                    :x1="arrow.from.getX(gridSize) + gridSize * 0.45"
                    :y1="arrow.from.getY(gridSize) - gridSize * 0.45"
                    :x2="arrow.from.getX(gridSize) + gridSize * 0.45 - gridSize * 0.15"
                    :y2="arrow.from.getY(gridSize) - gridSize * 0.45"
                    :stroke="getAnnotationColor(arrow.colorIndex)"
                    :stroke-width="getCornerStrokeWidth()"
                    stroke-linecap="round"
                />
                <line
                    :x1="arrow.from.getX(gridSize) + gridSize * 0.45"
                    :y1="arrow.from.getY(gridSize) - gridSize * 0.45"
                    :x2="arrow.from.getX(gridSize) + gridSize * 0.45"
                    :y2="arrow.from.getY(gridSize) - gridSize * 0.45 + gridSize * 0.15"
                    :stroke="getAnnotationColor(arrow.colorIndex)"
                    :stroke-width="getCornerStrokeWidth()"
                    stroke-linecap="round"
                />
                <!-- 左下角 -->
                <line
                    :x1="arrow.from.getX(gridSize) - gridSize * 0.45"
                    :y1="arrow.from.getY(gridSize) + gridSize * 0.45"
                    :x2="arrow.from.getX(gridSize) - gridSize * 0.45 + gridSize * 0.15"
                    :y2="arrow.from.getY(gridSize) + gridSize * 0.45"
                    :stroke="getAnnotationColor(arrow.colorIndex)"
                    :stroke-width="getCornerStrokeWidth()"
                    stroke-linecap="round"
                />
                <line
                    :x1="arrow.from.getX(gridSize) - gridSize * 0.45"
                    :y1="arrow.from.getY(gridSize) + gridSize * 0.45"
                    :x2="arrow.from.getX(gridSize) - gridSize * 0.45"
                    :y2="arrow.from.getY(gridSize) + gridSize * 0.45 - gridSize * 0.15"
                    :stroke="getAnnotationColor(arrow.colorIndex)"
                    :stroke-width="getCornerStrokeWidth()"
                    stroke-linecap="round"
                />
                <!-- 右下角 -->
                <line
                    :x1="arrow.from.getX(gridSize) + gridSize * 0.45"
                    :y1="arrow.from.getY(gridSize) + gridSize * 0.45"
                    :x2="arrow.from.getX(gridSize) + gridSize * 0.45 - gridSize * 0.15"
                    :y2="arrow.from.getY(gridSize) + gridSize * 0.45"
                    :stroke="getAnnotationColor(arrow.colorIndex)"
                    :stroke-width="getCornerStrokeWidth()"
                    stroke-linecap="round"
                />
                <line
                    :x1="arrow.from.getX(gridSize) + gridSize * 0.45"
                    :y1="arrow.from.getY(gridSize) + gridSize * 0.45"
                    :x2="arrow.from.getX(gridSize) + gridSize * 0.45"
                    :y2="arrow.from.getY(gridSize) + gridSize * 0.45 - gridSize * 0.15"
                    :stroke="getAnnotationColor(arrow.colorIndex)"
                    :stroke-width="getCornerStrokeWidth()"
                    stroke-linecap="round"
                />
            </g>
            <!-- 标注走法的箭头 -->
            <defs v-if="annotationArrows.length > 0">
                <marker
                    v-for="(color, index) in annotationColorPalette"
                    :key="`arrowhead-${index}`"
                    :id="`arrowhead-${index}`"
                    markerWidth="6"
                    markerHeight="6"
                    refX="5"
                    refY="3"
                    orient="auto"
                >
                    <polygon points="0 0, 6 3, 0 6" :fill="color" />
                </marker>
            </defs>
            <line
                v-for="(arrow, index) in annotationArrows"
                :key="`arrow-${index}`"
                :x1="arrow.from.getX(gridSize) + Math.cos(Math.atan2(arrow.to.getY(gridSize) - arrow.from.getY(gridSize), arrow.to.getX(gridSize) - arrow.from.getX(gridSize))) * gridSize * 0.5"
                :y1="arrow.from.getY(gridSize) + Math.sin(Math.atan2(arrow.to.getY(gridSize) - arrow.from.getY(gridSize), arrow.to.getX(gridSize) - arrow.from.getX(gridSize))) * gridSize * 0.5"
                :x2="arrow.to.getX(gridSize) - Math.cos(Math.atan2(arrow.to.getY(gridSize) - arrow.from.getY(gridSize), arrow.to.getX(gridSize) - arrow.from.getX(gridSize))) * gridSize * 0.3"
                :y2="arrow.to.getY(gridSize) - Math.sin(Math.atan2(arrow.to.getY(gridSize) - arrow.from.getY(gridSize), arrow.to.getX(gridSize) - arrow.from.getX(gridSize))) * gridSize * 0.3"
                :stroke="getAnnotationColor(arrow.colorIndex)"
                stroke-width="4"
                stroke-linecap="round"
                :marker-end="`url(#arrowhead-${arrow.colorIndex})`"
            />
            <!-- 标注走法的终点圆圈和数字 -->
            <g v-for="(arrow, index) in annotationArrows" :key="`arrow-to-${index}`">
                <circle
                    :cx="arrow.to.getX(gridSize)"
                    :cy="arrow.to.getY(gridSize)"
                    :r="gridSize * 0.25"
                    :fill="getAnnotationColor(arrow.colorIndex)"
                    :stroke="getAnnotationColor(arrow.colorIndex)"
                    stroke-width="2"
                />
                <text
                    :x="arrow.to.getX(gridSize)"
                    :y="arrow.to.getY(gridSize)"
                    text-anchor="middle"
                    dominant-baseline="central"
                    :style="`font-size: ${gridSize * 0.3}px; font-weight: bold; fill: white; user-select: none;`"
                >
                    {{ arrow.order }}
                </text>
            </g>
        </svg>
        
        <div class="game-info">
            <h2>{{ gameStatusText }}</h2>
            <p v-if="gameMessage">{{ gameMessage }}</p>
            <div class="setup-status" v-if="isSetupMode">
                <span class="setup-indicator">🧩 摆棋模式</span>
            </div>
            <div class="annotation-status" v-if="isAnnotationMode">
                <span class="annotation-indicator">📝 标注模式</span>
                <span class="annotation-count">位置标注: {{ annotations.length }} | 箭头标注: {{ annotationArrows.length }}</span>
            </div>
            <div class="recording-status" v-if="isRecording">
                <span class="recording-indicator">● 正在记录着法</span>
                <span class="move-count">已记录 {{ moveHistory.length }} 步</span>
            </div>
            <div class="game-controls">
                <button @click="resetGame" class="reset-button">重新开始</button>
                <button 
                    @click="toggleAnnotationMode" 
                    :class="['annotation-button', { active: isAnnotationMode }]"
                >
                    {{ isAnnotationMode ? '退出标注模式' : '进入标注模式' }}
                </button>
                <button 
                    @click="toggleSetupMode" 
                    :class="['setup-button', { active: isSetupMode }]"
                >
                    {{ isSetupMode ? '退出摆棋模式' : '进入摆棋模式' }}
                </button>
                <button @click="exportBoardImage" class="export-button">导出棋局图片</button>
                <button 
                    @click="undoMove" 
                    class="reset-button"
                    :disabled="!(position.history && position.history.length) || isAnnotationMode || isSetupMode"
                >悔棋</button>
                    <button 
                        v-if="!isRecording" 
                        @click="startRecording" 
                        class="record-button"
                    >
                        开始记录着法
                    </button>
                    <button 
                        v-if="isRecording" 
                        @click="stopRecording" 
                        class="record-button stop"
                    >
                        停止记录
                    </button>
                    <button 
                        v-if="moveHistory.length > 0" 
                        @click="exportMoveAnimationGif" 
                        class="gif-button"
                        :disabled="moveHistory.length === 0 || isSetupMode"
                    >
                        导出着法动画
                    </button>
                <!-- 摆棋模式工具条 -->
                <div class="setup-toolbar" v-if="isSetupMode">
                    <div class="palette">
                        <div class="palette-row">
                            <div v-for="opt in piecePalette.slice(0,7)" :key="opt.code" class="palette-item" :class="{ selected: setupSelectedCode === opt.code }" @click="setupSelectedCode = opt.code">
                                <svg class="icon-svg" width="40" height="40" viewBox="0 0 40 40">
                                    <chess v-if="opt.code !== 'EMPTY'" :piece="makeIconPiece(opt.code)" :size="40" :current-player="'w'" :selected="false" :is-annotation-mode="false" />
                                </svg>
                                <input type="radio" name="setupPiece" :value="opt.code" v-model="setupSelectedCode" />
                            </div>
                        </div>
                        <div class="palette-row">
                            <div v-for="opt in piecePalette.slice(7,14)" :key="opt.code" class="palette-item" :class="{ selected: setupSelectedCode === opt.code }" @click="setupSelectedCode = opt.code">
                                <svg class="icon-svg" width="40" height="40" viewBox="0 0 40 40">
                                    <chess v-if="opt.code !== 'EMPTY'" :piece="makeIconPiece(opt.code)" :size="40" :current-player="'b'" :selected="false" :is-annotation-mode="false" />
                                </svg>
                                <input type="radio" name="setupPiece" :value="opt.code" v-model="setupSelectedCode" />
                            </div>
                        </div>
                        <div class="palette-row">
                            <div v-for="opt in piecePalette.slice(14)" :key="opt.code" class="palette-item" :class="{ selected: setupSelectedCode === opt.code }" @click="setupSelectedCode = opt.code">
                                <svg class="icon-svg" width="40" height="40" viewBox="0 0 40 40">
                                    <template v-if="opt.code === 'EMPTY'">
                                        <circle cx="20" cy="20" r="14" fill="none" stroke="#c0c0c0" stroke-width="2" />
                                        <circle cx="20" cy="20" r="10" fill="none" stroke="#e0e0e0" stroke-width="2" stroke-dasharray="4 3" />
                                    </template>
                                </svg>
                                <input type="radio" name="setupPiece" :value="opt.code" v-model="setupSelectedCode" />
                            </div>
                        </div>
                    </div>
                    <button class="clear-board" @click="clearBoardInSetup">一键清空</button>
                </div>
            </div>
        </div>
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

.recording-status {
    margin: 10px 0;
    padding: 8px 12px;
    background-color: #f0f8ff;
    border: 1px solid #add8e6;
    border-radius: 5px;
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.annotation-status {
    margin: 10px 0;
    padding: 8px 12px;
    background-color: #fff8dc;
    border: 1px solid #daa520;
    border-radius: 5px;
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.annotation-indicator {
    color: #ff8c00;
    font-weight: bold;
}

.annotation-count {
    color: #666;
    font-size: 0.9em;
}

.recording-indicator {
    color: #dc143c;
    font-weight: bold;
    animation: pulse 1.5s infinite;
}

.move-count {
    color: #666;
    font-size: 0.9em;
}

@keyframes pulse {
    0% { opacity: 1; }
    50% { opacity: 0.5; }
    100% { opacity: 1; }
}

.reset-button, .export-button, .record-button, .gif-button, .annotation-button, .setup-button {
    background-color: #8B4513;
    color: white;
    border: none;
    padding: 10px 20px;
    border-radius: 5px;
    font-size: 1em;
    cursor: pointer;
    transition: background-color 0.2s;
    margin-right: 10px;
    margin-bottom: 5px;
}

.reset-button:hover, .export-button:hover, .record-button:hover, .gif-button:hover, .annotation-button:hover {
    background-color: #654321;
}

.reset-button:disabled, .record-button:disabled, .gif-button:disabled {
    background-color: #cccccc;
    cursor: not-allowed;
}

.reset-button:disabled:hover, .record-button:disabled:hover, .gif-button:disabled:hover {
    background-color: #cccccc;
}

.export-button {
    background-color: #2E8B57;
}

.export-button:hover {
    background-color: #228B22;
}

.record-button {
    background-color: #FF6347;
}

.record-button:hover {
    background-color: #FF4500;
}

.record-button.stop {
    background-color: #DC143C;
}

.record-button.stop:hover {
    background-color: #B22222;
}

.gif-button {
    background-color: #9370DB;
}

.gif-button:hover {
    background-color: #8A2BE2;
}

.gif-button:disabled {
    background-color: #cccccc;
    cursor: not-allowed;
}

.gif-button:disabled:hover {
    background-color: #cccccc;
}

.annotation-button {
    background-color: #FFA500;
}

.annotation-button:hover {
    background-color: #FF8C00;
}

.annotation-button.active {
    background-color: #FF6347;
}

.annotation-button.active:hover {
    background-color: #FF4500;
}

.setup-button {
    background-color: #1e88e5;
}
.setup-button:hover { background-color: #1565c0; }
.setup-button.active { background-color: #1976d2; }
.setup-button.active:hover { background-color: #115293; }

.setup-status {
    margin: 10px 0;
    padding: 8px 12px;
    background-color: #e3f2fd;
    border: 1px solid #90caf9;
    border-radius: 5px;
}
.setup-indicator {
    color: #197cdf;
    font-weight: bold;
}
.setup-toolbar {
    margin-top: 10px;
    padding: 10px;
    border: 1px dashed #90caf9;
    border-radius: 6px;
    background: #f7fbff;
}
.palette {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-bottom: 8px;
}
.palette-row {
    display: flex;
    flex-direction: row;
    gap: 10px;
    margin-bottom: 2px;
}
.palette-item {
    display: flex;
    align-items: center;
    gap: 6px;
    width: 56px;
    padding: 2px 2px;
    cursor: pointer;
    border: none;
    background: none;
    border-radius: 4px;
    transition: outline .2s;
}
.palette-item.selected {
    outline: 2px solid #1976d2;
    outline-offset: 1px;
}
.palette-item input[type="radio"] {
    margin-left: auto;
    width: 16px;
    height: 16px;
}
.icon-svg {
    flex: 0 0 40px;
    display: block;
}
.clear-board {
    background: #e53935;
    color: white;
    border: none;
    padding: 8px 12px;
    border-radius: 4px;
    cursor: pointer;
}
.clear-board:hover { background: #c62828; }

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
