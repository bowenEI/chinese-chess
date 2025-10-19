import { Position, Piece } from '../src/ts/chess.ts';
import { Coordinate } from '../src/ts/board.ts';

// 测试基本的棋子移动
function testBasicMoves() {
    console.log('开始测试基本移动...');
    
    const position = new Position();
    console.log('初始局面:', position.fen);
    
    // 测试红方兵的移动
    const redPawnCoord = new Coordinate(0, 6); // a4
    const redPawn = position.getPieceAt(redPawnCoord);
    console.log('红方兵:', redPawn?.getChineseName(), '在', redPawnCoord.algebra);
    
    // 测试移动兵
    const targetCoord = new Coordinate(0, 5); // a5
    const canMove = redPawn?.canMoveTo(targetCoord, position);
    console.log('红方兵能否向前移动:', canMove);
    
    // 执行移动
    const moveSuccess = position.makeMove(redPawnCoord, targetCoord);
    console.log('移动执行结果:', moveSuccess);
    console.log('移动后的局面:', position.fen);
    console.log('当前轮到:', position.currentPlayer === 'w' ? '红方' : '黑方');
}

// 测试悔棋
function testUndo() {
    console.log('\n开始测试悔棋...');
    const position = new Position();
    const startFen = position.fen;

    const from = new Coordinate(0, 6); // a4 红兵
    const to = new Coordinate(0, 5);   // a5
    const ok = position.makeMove(from, to);
    console.log('走子结果:', ok, '新FEN:', position.fen);

    const undone = position.undo();
    console.log('悔棋结果:', undone, '回到FEN:', position.fen);
    console.assert(undone, '应当可以悔棋');
    console.assert(position.fen === startFen, '悔棋后 FEN 应回到起始局面');
}

// 测试将军检测
function testCheckDetection() {
    console.log('\n开始测试将军检测...');
    
    // 创建一个特殊的局面来测试将军
    const position = new Position('4k4/9/9/9/9/9/9/9/9/4K4 w - - 0 1');
    console.log('测试局面:', position.fen);
    
    // 添加更多测试...
}

// 运行测试
export function runTests() {
    testBasicMoves();
    testUndo();
    testCheckDetection();
    // 简单的摆棋 API 测试
    console.log('\n开始测试摆棋 setPieceAt/clearBoard...');
    const p = new Position('9/9/9/9/9/9/9/9/9/9 w - - 0 1');
    // 摆放红帅到宫外（这里只测试 API，不检查合法性逻辑，因为合法性在 UI 中判断）
    p.setPieceAt(new Coordinate(0, 0), 'K');
    console.log('摆放后FEN:', p.fen);
    p.clearBoard();
    console.log('清空后FEN:', p.fen);
    console.log('\n测试完成!');
}