import { Coordinate } from "./board";

/**
 * 棋子
 */
export class Piece {
    code: string;
    side: string;
    coord: Coordinate;

    // 标志位
    SELECTED: boolean = false;

    /**
     *
     * @param name 棋子名称
     * @param side 棋子颜色
     * @param coord 棋子位置
     */
    constructor(name: string, side: string, coord: string);
    /**
     *
     * @param name 棋子名称
     * @param side 棋子颜色
     * @param column 纵线坐标
     * @param row 横线坐标
     */
    constructor(name: string, side: string, column: number, row: number);

    constructor(
        arg1: string,
        arg2: string,
        arg3: string | number,
        arg4?: number
    ) {
        this.code = this.parseName(arg1);
        this.side = this.parseSide(arg2);

        if (typeof arg3 === "string") {
            this.coord = new Coordinate(arg3);
        } else if (typeof arg3 === "number" && typeof arg4 === "number") {
            this.coord = new Coordinate(arg3, arg4);
        } else {
            throw new Error("Invalid arguments");
        }
    }

    private parseName(name: string) {
        return name;
    }

    private parseSide(side: string) {
        return side;
    }

    /**
     * 检查是否可以移动到指定位置
     * @param targetCoord 目标坐标
     * @param position 当前局面
     * @returns 是否可以移动
     */
    canMoveTo(targetCoord: Coordinate, position: Position): boolean {
        const pieceType = this.code.toLowerCase();
        const currentCoord = this.coord;

        switch (pieceType) {
            case 'k': // 将/帅
                return this.isValidKingMove(currentCoord, targetCoord);
            case 'a': // 士/仕
                return this.isValidAdvisorMove(currentCoord, targetCoord);
            case 'b': // 象/相
                return this.isValidBishopMove(currentCoord, targetCoord, position);
            case 'n': // 马
                return this.isValidKnightMove(currentCoord, targetCoord, position);
            case 'r': // 车
                return this.isValidRookMove(currentCoord, targetCoord, position);
            case 'c': // 炮
                return this.isValidCannonMove(currentCoord, targetCoord, position);
            case 'p': // 兵/卒
                return this.isValidPawnMove(currentCoord, targetCoord);
            default:
                return false;
        }
    }

    private isValidKingMove(from: Coordinate, to: Coordinate): boolean {
        // 将/帅只能在九宫格内移动，且只能走一格
        const deltaX = Math.abs(to.column - from.column);
        const deltaY = Math.abs(to.row - from.row);
        
        if (deltaX + deltaY !== 1) return false;
        
        // 检查是否在九宫格内
        if (this.side === 'w') { // 红方
            return to.column >= 3 && to.column <= 5 && to.row >= 7 && to.row <= 9;
        } else { // 黑方
            return to.column >= 3 && to.column <= 5 && to.row >= 0 && to.row <= 2;
        }
    }

    private isValidAdvisorMove(from: Coordinate, to: Coordinate): boolean {
        // 士/仕只能在九宫格内斜走
        const deltaX = Math.abs(to.column - from.column);
        const deltaY = Math.abs(to.row - from.row);
        
        if (deltaX !== 1 || deltaY !== 1) return false;
        
        // 检查是否在九宫格内
        if (this.side === 'w') { // 红方
            return to.column >= 3 && to.column <= 5 && to.row >= 7 && to.row <= 9;
        } else { // 黑方
            return to.column >= 3 && to.column <= 5 && to.row >= 0 && to.row <= 2;
        }
    }

    private isValidBishopMove(from: Coordinate, to: Coordinate, position: Position): boolean {
        // 象/相只能斜走两格，且不能过河
        const deltaX = to.column - from.column;
        const deltaY = to.row - from.row;
        
        if (Math.abs(deltaX) !== 2 || Math.abs(deltaY) !== 2) return false;
        
        // 检查是否过河
        if (this.side === 'w') { // 红方
            if (to.row < 5) return false;
        } else { // 黑方
            if (to.row > 4) return false;
        }
        
        // 检查象眼是否被堵
        const eyeX = from.column + deltaX / 2;
        const eyeY = from.row + deltaY / 2;
        return !position.hasPieceAt(new Coordinate(eyeX, eyeY));
    }

    private isValidKnightMove(from: Coordinate, to: Coordinate, position: Position): boolean {
        // 马走日字
        const deltaX = Math.abs(to.column - from.column);
        const deltaY = Math.abs(to.row - from.row);
        
        if (!((deltaX === 2 && deltaY === 1) || (deltaX === 1 && deltaY === 2))) return false;
        
        // 检查马腿是否被堵
        let legX: number, legY: number;
        if (deltaX === 2) {
            legX = from.column + (to.column - from.column) / 2;
            legY = from.row;
        } else {
            legX = from.column;
            legY = from.row + (to.row - from.row) / 2;
        }
        
        return !position.hasPieceAt(new Coordinate(legX, legY));
    }

    private isValidRookMove(from: Coordinate, to: Coordinate, position: Position): boolean {
        // 车只能直走
        if (from.column !== to.column && from.row !== to.row) return false;
        
        // 检查路径上是否有棋子
        return position.isPathClear(from, to);
    }

    private isValidCannonMove(from: Coordinate, to: Coordinate, position: Position): boolean {
        // 炮移动时与车相同，但吃子时需要跳过一个棋子
        if (from.column !== to.column && from.row !== to.row) return false;
        
        const targetPiece = position.getPieceAt(to);
        if (targetPiece) {
            // 吃子时需要有一个跳台
            return position.countPiecesInPath(from, to) === 1;
        } else {
            // 移动时路径必须清空
            return position.isPathClear(from, to);
        }
    }

    private isValidPawnMove(from: Coordinate, to: Coordinate): boolean {
        // 兵/卒的移动规则
        const deltaX = to.column - from.column;
        const deltaY = to.row - from.row;
        
        if (this.side === 'w') { // 红方兵
            if (from.row >= 5) { // 未过河
                return deltaX === 0 && deltaY === -1;
            } else { // 已过河
                return (deltaX === 0 && deltaY === -1) || (Math.abs(deltaX) === 1 && deltaY === 0);
            }
        } else { // 黑方卒
            if (from.row <= 4) { // 未过河
                return deltaX === 0 && deltaY === 1;
            } else { // 已过河
                return (deltaX === 0 && deltaY === 1) || (Math.abs(deltaX) === 1 && deltaY === 0);
            }
        }
    }

    /**
     * 获取中文名称
     * @param lang 语言（简体/繁体）默认繁体
     * @returns
     */
    getChineseName(lang: string = "TC") {
        if (lang === "TC") {
            // 繁体中文
            const mappingTC: { [key: string]: string } = {
                // 红棋
                R: "車",
                N: "馬",
                B: "相",
                A: "仕",
                K: "帥",
                C: "炮",
                P: "兵",
                // 黑棋
                r: "車",
                n: "馬",
                b: "象",
                a: "士",
                k: "將",
                c: "炮",
                p: "卒",
            };
            if (this.side === "w") {
                // 红棋
                return mappingTC[this.code.toUpperCase()];
            } else if (this.side === "b") {
                // 黑棋
                return mappingTC[this.code.toLowerCase()];
            } else {
                console.error(`Invalid side: ${this.side}`);
                return this.code;
            }
        } else if (lang === "SC") {
            // 简体中文
            const mappingSC: { [key: string]: string } = {
                // 红棋
                R: "车",
                N: "马",
                B: "相",
                A: "仕",
                K: "帅",
                C: "炮",
                P: "兵",
                // 黑棋
                r: "车",
                n: "马",
                b: "象",
                a: "士",
                k: "将",
                c: "炮",
                p: "卒",
            };
            if (this.side === "w") {
                // 红棋
                return mappingSC[this.code.toUpperCase()];
            } else if (this.side === "b") {
                // 黑棋
                return mappingSC[this.code.toLowerCase()];
            } else {
                console.error(`Invalid side: ${this.side}`);
                return this.code;
            }
        } else {
            throw new Error("Unsupported language");
        }
    }

    toggleSelect() {
        this.SELECTED = !this.SELECTED;
    }
}

/**
 * 局面
 */
export class Position {
    fen: string;
    currentPlayer: string; // 当前轮到谁下棋 'w' 或 'b'
    gameStatus: string; // 游戏状态: 'playing', 'checkmate', 'stalemate'
    // 历史局面堆栈（FEN），每次走子前压入当前 FEN，用于悔棋
    history: string[] = [];

    constructor(fen?: string) {
        if (fen) {
            this.fen = fen;
        } else {
            this.fen =
                "rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1";
        }
        const fenParts = this.fen.split(' ');
        this.currentPlayer = fenParts[1] || 'w';
        this.gameStatus = 'playing';
    }

    getPieceArray(): Piece[] {
        let pieceArray: Piece[] = [];
        const piecePlacementMesh = this.fen.split(" ")[0].split("/");

        for (let i = 0; i < 10; i++) {
            const piecePlacementArray = piecePlacementMesh[i].split("");
            let j = 0;
            piecePlacementArray.forEach((piece, index) => {
                if (
                    piece.charCodeAt(0) >= "0".charCodeAt(0) &&
                    piece.charCodeAt(0) <= "9".charCodeAt(0)
                ) {
                    // 如果是数字字符 则转为数字
                    j += Number(piecePlacementArray[index]);
                } else {
                    // 大写字母是红棋 小写字母是黑棋
                    const side =
                        piece.charCodeAt(0) >= "a".charCodeAt(0) ? "b" : "w";
                    pieceArray.push(new Piece(piece, side, j, i));
                    j += 1;
                }
            });
        }

        return pieceArray;
    }

    /**
     * 直接在指定坐标摆放一个棋子（或移除）并更新 FEN。
     * 注意：不做规则合法性校验，仅负责数据更新；上层应先校验。
     * @param coord 目标坐标
     * @param code 棋子代码（FEN 字符，如 'K','A','B','N','R','C','P' 或其小写）。传 null 表示清空该格
     */
    setPieceAt(coord: Coordinate, code: string | null): void {
        const fenParts = this.fen.split(' ');
        const pieceRows = fenParts[0].split('/');

        // 还原为 10x9 的矩阵
        const board: (string | null)[][] = Array(10)
            .fill(null)
            .map(() => Array(9).fill(null));

        for (let i = 0; i < 10; i++) {
            const rowStr = pieceRows[i];
            let col = 0;
            for (const ch of rowStr) {
                if (ch >= '0' && ch <= '9') {
                    col += Number(ch);
                } else {
                    board[i][col] = ch;
                    col++;
                }
            }
        }

        // 设置/清空目标格
        board[coord.row][coord.column] = code;

        // 重新生成 FEN 行
        const fenRows: string[] = [];
        for (let i = 0; i < 10; i++) {
            let row = '';
            let empty = 0;
            for (let j = 0; j < 9; j++) {
                const cell = board[i][j];
                if (cell) {
                    if (empty > 0) {
                        row += empty.toString();
                        empty = 0;
                    }
                    row += cell;
                } else {
                    empty++;
                }
            }
            if (empty > 0) row += empty.toString();
            fenRows.push(row);
        }

        // 保持当前行棋方不变，其它字段重置为默认。
        const nextPlayerField = fenParts[1] || this.currentPlayer || 'w';
        this.fen = `${fenRows.join('/')}` + ` ${nextPlayerField} - - 0 1`;
        // 摆放/清空后默认恢复为进行中
        this.gameStatus = 'playing';
    }

    /** 清空整盘棋（保留当前行棋方） */
    clearBoard(): void {
        const fenRows: string[] = new Array(10).fill('9');
        const side = this.currentPlayer || (this.fen.split(' ')[1] || 'w');
        this.fen = `${fenRows.join('/')}` + ` ${side} - - 0 1`;
        this.gameStatus = 'playing';
        this.history = [];
    }

    /**
     * 检查指定位置是否有棋子
     */
    hasPieceAt(coord: Coordinate): boolean {
        const pieces = this.getPieceArray();
        return pieces.some(piece => 
            piece.coord.column === coord.column && piece.coord.row === coord.row
        );
    }

    /**
     * 获取指定位置的棋子
     */
    getPieceAt(coord: Coordinate): Piece | null {
        const pieces = this.getPieceArray();
        return pieces.find(piece => 
            piece.coord.column === coord.column && piece.coord.row === coord.row
        ) || null;
    }

    /**
     * 检查两点之间的路径是否清空
     */
    isPathClear(from: Coordinate, to: Coordinate): boolean {
        const deltaX = to.column - from.column;
        const deltaY = to.row - from.row;
        const stepX = deltaX === 0 ? 0 : deltaX / Math.abs(deltaX);
        const stepY = deltaY === 0 ? 0 : deltaY / Math.abs(deltaY);

        let currentX = from.column + stepX;
        let currentY = from.row + stepY;

        while (currentX !== to.column || currentY !== to.row) {
            if (this.hasPieceAt(new Coordinate(currentX, currentY))) {
                return false;
            }
            currentX += stepX;
            currentY += stepY;
        }

        return true;
    }

    /**
     * 计算两点之间路径上的棋子数量（不包括起点和终点）
     */
    countPiecesInPath(from: Coordinate, to: Coordinate): number {
        const deltaX = to.column - from.column;
        const deltaY = to.row - from.row;
        const stepX = deltaX === 0 ? 0 : deltaX / Math.abs(deltaX);
        const stepY = deltaY === 0 ? 0 : deltaY / Math.abs(deltaY);

        let count = 0;
        let currentX = from.column + stepX;
        let currentY = from.row + stepY;

        while (currentX !== to.column || currentY !== to.row) {
            if (this.hasPieceAt(new Coordinate(currentX, currentY))) {
                count++;
            }
            currentX += stepX;
            currentY += stepY;
        }

        return count;
    }

    /**
     * 执行移动
     */
    makeMove(from: Coordinate, to: Coordinate): boolean {
        const piece = this.getPieceAt(from);
        if (!piece) return false;
        if (piece.side !== this.currentPlayer) return false;
        if (!piece.canMoveTo(to, this)) return false;
        const targetPiece = this.getPieceAt(to);
        if (targetPiece && targetPiece.side === piece.side) return false;

        // 记录当前局面，用于悔棋
        this.history.push(this.fen);

        // 先更新FEN，传入下一方
        const nextPlayer = this.currentPlayer === 'w' ? 'b' : 'w';
        this.updateFEN(from, to, nextPlayer);

        // 切换当前玩家
        this.currentPlayer = nextPlayer;

        // 检查游戏状态
        this.checkGameStatus();
        return true;
    }

    /**
     * 悔棋：回退到上一次走棋前的局面
     */
    undo(): boolean {
        if (!this.history.length) return false;
        const prevFen = this.history.pop() as string;
        this.fen = prevFen;
        const fenParts = this.fen.split(' ');
        this.currentPlayer = fenParts[1] || 'w';
        // 回退后默认恢复为进行中，必要时可再做精确状态判定
        this.gameStatus = 'playing';
        return true;
    }

    /**
     * 更新FEN字符串
     */
    private updateFEN(from: Coordinate, to: Coordinate, nextPlayer: string): void {
        const pieces = this.getPieceArray();
        const board: (string | null)[][] = Array(10).fill(null).map(() => Array(9).fill(null));

        // 先清空目标位置（被吃子的位置）
        board[to.row][to.column] = null;

        // 填充棋盘，优先处理主动棋子移动，再跳过被吃棋子
        pieces.forEach(piece => {
            if (piece.coord.column === from.column && piece.coord.row === from.row) {
                board[to.row][to.column] = piece.code; // 主动棋子移动到目标位置
            } else if (piece.coord.column === to.column && piece.coord.row === to.row) {
                // 被吃的棋子不放回棋盘
                return;
            } else {
                board[piece.coord.row][piece.coord.column] = piece.code; // 其他棋子
            }
        });

        // 生成新的FEN
        const fenRows: string[] = [];
        for (let i = 0; i < 10; i++) {
            let row = '';
            let emptyCount = 0;
            for (let j = 0; j < 9; j++) {
                if (board[i][j]) {
                    if (emptyCount > 0) {
                        row += emptyCount.toString();
                        emptyCount = 0;
                    }
                    row += board[i][j];
                } else {
                    emptyCount++;
                }
            }
            if (emptyCount > 0) {
                row += emptyCount.toString();
            }
            fenRows.push(row);
        }

        // FEN中的当前玩家应为下一方
        this.fen = fenRows.join('/') + ` ${nextPlayer} - - 0 1`;
    }

    /**
     * 检查游戏状态
     */
    private checkGameStatus(): void {
        // 检查是否将军或将死
        const currentKing = this.getKing(this.currentPlayer);
        if (!currentKing) {
            this.gameStatus = 'checkmate';
            return;
        }

        const isInCheck = this.isKingInCheck(this.currentPlayer);
        if (isInCheck) {
            // 检查是否有合法移动可以解除将军
            if (!this.hasLegalMoves(this.currentPlayer)) {
                this.gameStatus = 'checkmate';
            }
        } else {
            // 检查是否困毙
            if (!this.hasLegalMoves(this.currentPlayer)) {
                this.gameStatus = 'stalemate';
            }
        }
    }

    /**
     * 获取指定方的将/帅
     */
    private getKing(side: string): Piece | null {
        const pieces = this.getPieceArray();
        return pieces.find(piece => 
            piece.side === side && piece.code.toLowerCase() === 'k'
        ) || null;
    }

    /**
     * 检查指定方的将/帅是否被将军
     */
    private isKingInCheck(side: string): boolean {
        const king = this.getKing(side);
        if (!king) return false;

        const pieces = this.getPieceArray();
        const enemyPieces = pieces.filter(piece => piece.side !== side);

        return enemyPieces.some(piece => piece.canMoveTo(king.coord, this));
    }

    /**
     * 检查指定方是否有合法移动
     */
    private hasLegalMoves(side: string): boolean {
        const pieces = this.getPieceArray();
        const friendlyPieces = pieces.filter(piece => piece.side === side);

        for (const piece of friendlyPieces) {
            for (let row = 0; row < 10; row++) {
                for (let col = 0; col < 9; col++) {
                    const targetCoord = new Coordinate(col, row);
                    if (piece.canMoveTo(targetCoord, this)) {
                        // 模拟移动，检查是否会导致己方将军
                        const targetPiece = this.getPieceAt(targetCoord);
                        if (!targetPiece || targetPiece.side !== side) {
                            // TODO: 这里需要实现临时移动和回退的逻辑
                            return true;
                        }
                    }
                }
            }
        }

        return false;
    }
}
