/**
 * 棋盘坐标
 * 
 */
export class Coordinate {
    row: number;
    column: number;
    algebra: string;

    /**
     * 使用行和列初始化
     * @param column 
     * @param row 
     */
    constructor(column: number, row: number);

    /**
     * 使用代数记法初始化
     * @param algebra 
     */
    constructor(algebra: string);

    constructor(arg1: number | string, arg2?: number) {
        if (typeof arg1 === 'string') {
            this.algebra = arg1;
            this.parseAlgebra();
        }
        else if (typeof arg1 === 'number' && typeof arg2 === 'number') {
            this.column = arg1;
            this.row = arg2;
            this.parseMeshgrid();
        }
        else {
            throw new Error('Invalid arguments');
        }
    }

    /**
     * 解析代数记法 将之转换为行和列
     */
    private parseAlgebra() {
        const algebraArray = this.algebra.split('');
        this.column = algebraArray[0].charCodeAt(0) - 'a'.charCodeAt(0);
        if (algebraArray.length == 2) {
            this.row = 9 - parseInt(algebraArray[1]);
        }
        else if (algebraArray.length == 3) {
            this.row = 0;
        }
        else {
            throw new Error('Invalid algebra');
        }
    }

    /**
     * 解析行和列 将之转换为代数记法
     */
    private parseMeshgrid() {
        const column = String.fromCharCode(this.column + 'a'.charCodeAt(0));
        const row = (10 - this.row).toString();
        this.algebra = column + row;
    }

    getX(gridSize: number) {
        return this.column * gridSize + gridSize / 2;
    }

    getY(gridSize: number) {
        return this.row * gridSize + gridSize / 2;
    }
}

class Board {
    constructor() {

    }

    drawChessBoard(ctx: CanvasRenderingContext2D) {

    }
}

/**
 * 绘制棋盘
 * @param ctx 
 * @param chessSize 
 */
export function drawChessBoard(ctx: CanvasRenderingContext2D, chessSize: number) {
    // 绘制棋盘横线
    for (let i = 0; i < 10; i++) {
        ctx.beginPath();
        ctx.moveTo(chessSize / 2, chessSize / 2 + i * chessSize);
        ctx.lineTo(chessSize * 17 / 2, chessSize / 2 + i * chessSize);
        ctx.stroke();
    }

    // 绘制棋盘纵线
    for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        if (i == 0 || i == 8) {
            ctx.moveTo(chessSize / 2 + i * chessSize, chessSize / 2);
            ctx.lineTo(chessSize / 2 + i * chessSize, chessSize * 19 / 2);
        }
        else {
            ctx.moveTo(chessSize / 2 + i * chessSize, chessSize / 2);
            ctx.lineTo(chessSize / 2 + i * chessSize, chessSize * 9 / 2);
            ctx.moveTo(chessSize / 2 + i * chessSize, chessSize * 11 / 2);
            ctx.lineTo(chessSize / 2 + i * chessSize, chessSize * 19 / 2);
        }
        ctx.stroke();
    }

    // 绘制棋盘外围线
    ctx.save();
    ctx.lineWidth = 3;
    const gap = 5;
    ctx.beginPath();
    ctx.moveTo(chessSize / 2 - gap, chessSize / 2 - gap);
    ctx.lineTo(chessSize * 17 / 2 + gap, chessSize / 2 - gap);
    ctx.lineTo(chessSize * 17 / 2 + gap, chessSize * 19 / 2 + gap);
    ctx.lineTo(chessSize / 2 - gap, chessSize * 19 / 2 + gap);
    ctx.lineTo(chessSize / 2 - gap, chessSize / 2 - gap);
    ctx.stroke();
    ctx.restore();

    // 绘制九宫格
    ctx.beginPath();
    ctx.moveTo(chessSize * 7 / 2, chessSize / 2);
    ctx.lineTo(chessSize * 11 / 2, chessSize * 5 / 2);
    ctx.moveTo(chessSize * 11 / 2, chessSize / 2);
    ctx.lineTo(chessSize * 7 / 2, chessSize * 5 / 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(chessSize * 7 / 2, chessSize * 15 / 2);
    ctx.lineTo(chessSize * 11 / 2, chessSize * 19 / 2);
    ctx.moveTo(chessSize * 11 / 2, chessSize * 15 / 2);
    ctx.lineTo(chessSize * 7 / 2, chessSize * 19 / 2);
    ctx.stroke();

    // 绘制炮兵交叉点
    drawCross(ctx, new Coordinate(chessSize * 3 / 2, chessSize * 5 / 2), chessSize);
    drawCross(ctx, new Coordinate(chessSize * 15 / 2, chessSize * 5 / 2), chessSize);

    drawCross(ctx, new Coordinate(chessSize * 3 / 2, chessSize * 15 / 2), chessSize);
    drawCross(ctx, new Coordinate(chessSize * 15 / 2, chessSize * 15 / 2), chessSize);

    drawCross(ctx, new Coordinate(chessSize * 1 / 2, chessSize * 7 / 2), chessSize);
    drawCross(ctx, new Coordinate(chessSize * 5 / 2, chessSize * 7 / 2), chessSize);
    drawCross(ctx, new Coordinate(chessSize * 9 / 2, chessSize * 7 / 2), chessSize);
    drawCross(ctx, new Coordinate(chessSize * 13 / 2, chessSize * 7 / 2), chessSize);
    drawCross(ctx, new Coordinate(chessSize * 17 / 2, chessSize * 7 / 2), chessSize);

    drawCross(ctx, new Coordinate(chessSize * 1 / 2, chessSize * 13 / 2), chessSize);
    drawCross(ctx, new Coordinate(chessSize * 5 / 2, chessSize * 13 / 2), chessSize);
    drawCross(ctx, new Coordinate(chessSize * 9 / 2, chessSize * 13 / 2), chessSize);
    drawCross(ctx, new Coordinate(chessSize * 13 / 2, chessSize * 13 / 2), chessSize);
    drawCross(ctx, new Coordinate(chessSize * 17 / 2, chessSize * 13 / 2), chessSize);
}

/**
 * 绘制炮兵的交叉点
 * @param ctx 
 * @param coord 
 * @param gap 
 * @param length 
 */
export function drawCross(
    ctx: CanvasRenderingContext2D,
    coord: Coordinate,
    chessSize: number,
    gap: number = 5,
    length: number = 10,
) {
    ctx.beginPath();

    if (coord.row - gap > chessSize / 2) {
        ctx.moveTo(coord.row - gap, coord.column - gap);
        ctx.lineTo(coord.row - gap - length, coord.column - gap);
        ctx.moveTo(coord.row - gap, coord.column - gap);
        ctx.lineTo(coord.row - gap, coord.column - gap - length);
    }

    if (coord.row + gap < chessSize * 17 / 2) {
        ctx.moveTo(coord.row + gap, coord.column + gap);
        ctx.lineTo(coord.row + gap + length, coord.column + gap);
        ctx.moveTo(coord.row + gap, coord.column + gap);
        ctx.lineTo(coord.row + gap, coord.column + gap + length);
    }

    if (coord.row - gap > chessSize / 2) {
        ctx.moveTo(coord.row - gap, coord.column + gap);
        ctx.lineTo(coord.row - gap - length, coord.column + gap);
        ctx.moveTo(coord.row - gap, coord.column + gap);
        ctx.lineTo(coord.row - gap, coord.column + gap + length);
    }

    if (coord.row + gap < chessSize * 17 / 2) {
        ctx.moveTo(coord.row + gap, coord.column - gap);
        ctx.lineTo(coord.row + gap + length, coord.column - gap);
        ctx.moveTo(coord.row + gap, coord.column - gap);
        ctx.lineTo(coord.row + gap, coord.column - gap - length);
    }

    ctx.stroke();
}

/**
 * 根据下标获取绘图的坐标
 * @param i 
 * @param j 
 * @param chessSize 
 * @returns 
 */
function getCoordByIndex(i: number, j: number, chessSize: number) {
    return {
        x: i * chessSize + chessSize / 2,
        y: j * chessSize + chessSize / 2
    }
}

/**
 * 绘制局面
 * @param ctx 
 * @param fen 
 */
export function drawChessPosition(ctx: CanvasRenderingContext2D, fen: string) {

}

export function drawChessPiece(ctx: CanvasRenderingContext2D, chessPiece: string) {

}

export function getCrossIndexs() {
    let arrayPawnX = [0, 2, 4, 6, 8]; // 兵横坐标
    let arrayPawnY = [3, 6]; // 兵纵坐标
    let arrayCanonPawnX = [1, 7]; // 炮横坐标
    let arrayCanonPawnY = [2, 7]; // 炮纵坐标

    type CrossIndex = {
        i: number,
        j: number
    }
    let crossIndexs: CrossIndex[] = [];

    arrayPawnX.forEach(pawnX => {
        arrayPawnY.forEach(pawnY => {
            crossIndexs.push({
                i: pawnX,
                j: pawnY
            });
        });
    });

    arrayCanonPawnX.forEach(pawnX => {
        arrayCanonPawnY.forEach(pawnY => {
            crossIndexs.push({
                i: pawnX,
                j: pawnY
            });
        });
    });

    return crossIndexs;
}

/**
 * 获取交叉点上四周线段的坐标
 * @param x 交叉点横坐标
 * @param y 交叉点纵坐标
 * @param chessSize 棋子大小
 * @param gap 间隔大小
 * @param length 线段长度
 * @returns LineCoord 对象，包含线段的起点坐标 (x1, y1) 和终点坐标 (x2, y2)
 */
export function getCrossLineCoords(x: number, y: number, chessSize: number, gap: number = 5, length: number = 10) {
    x = (2 * x + 1) * chessSize / 2;
    y = (2 * y + 1) * chessSize / 2;

    type LineCoord = {
        x1: number,
        y1: number,
        x2: number,
        y2: number,
    }
    var arrayLineCoord: LineCoord[] = [];

    if (x - gap > chessSize / 2) {
        arrayLineCoord.push({
            x1: x - gap,
            y1: y - gap,
            x2: x - gap - length,
            y2: y - gap,
        });
        arrayLineCoord.push({
            x1: x - gap,
            y1: y - gap,
            x2: x - gap,
            y2: y - gap - length,
        });
        arrayLineCoord.push({
            x1: x - gap,
            y1: y + gap,
            x2: x - gap - length,
            y2: y + gap,
        });
        arrayLineCoord.push({
            x1: x - gap,
            y1: y + gap,
            x2: x - gap,
            y2: y + gap + length,
        })
    }

    if (x + gap < chessSize * 17 / 2) {
        arrayLineCoord.push({
            x1: x + gap,
            y1: y + gap,
            x2: x + gap + length,
            y2: y + gap,
        });
        arrayLineCoord.push({
            x1: x + gap,
            y1: y + gap,
            x2: x + gap,
            y2: y + gap + length,
        });
        arrayLineCoord.push({
            x1: x + gap,
            y1: y - gap,
            x2: x + gap + length,
            y2: y - gap,
        });
        arrayLineCoord.push({
            x1: x + gap,
            y1: y - gap,
            x2: x + gap,
            y2: y - gap - length,
        })
    }

    console.log(arrayLineCoord);
    return arrayLineCoord;
}