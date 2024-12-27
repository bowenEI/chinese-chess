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
     * 获取中文名称
     * @param lang 语言（简体/繁体）默认繁体
     * @returns
     */
    getChineseName(lang: string = "TC") {
        if (lang === "TC") {
            // 繁体中文
            const mappingTC = {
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
                return mappingTC[this.code.toLocaleUpperCase()];
            } else if (this.side === "b") {
                // 黑棋
                return mappingTC[this.code.toLocaleLowerCase()];
            } else {
                console.error(`Invalid side: ${this.side}`);
                return this.code;
            }
        } else if (lang === "SC") {
            // 简体中文
            const mappingSC = {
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
                return mappingSC[this.code.toLocaleUpperCase()];
            } else if (this.side === "b") {
                // 黑棋
                return mappingSC[this.code.toLocaleLowerCase()];
            } else {
                console.error(`Invalid side: ${this.side}`);
                return this.code;
            }
        } else {
            throw new Error("Unsupported language");
        }
    }
}

/**
 * 局面
 */
export class Position {
    fen: string;

    constructor(fen?: string) {
        if (fen) {
            this.fen = fen;
        } else {
            this.fen =
                "rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR";
        }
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
}
