import {
  BOARD_ROWS,
  BOARD_COLS,
  Side,
  PieceType,
  Arrangement,
  GameState,
  Piece,
  Position,
  Move,
  PALACE_CHO,
  PALACE_HAN,
  PALACE_DIAGONALS
} from './types';
import { generateMoves } from './MoveGenerator';

export class Board {
  grid: (Piece | null)[][];
  pieces: Piece[];
  currentTurn: Side;
  moveHistory: Move[];
  gameState: GameState;

  constructor() {
    this.grid = Array.from({ length: BOARD_ROWS }, () => Array(BOARD_COLS).fill(null));
    this.pieces = [];
    this.currentTurn = Side.CHO;
    this.moveHistory = [];
    this.gameState = GameState.WAITING;
  }

  /**
   * Initialize board with HAN and CHO arrangements
   */
  initBoard(choArr: Arrangement, hanArr: Arrangement) {
    this.grid = Array.from({ length: BOARD_ROWS }, () => Array(BOARD_COLS).fill(null));
    this.pieces = [];
    let id = 1;
    // HAN (top)
    // Row 0: 차, 마/상, 마/상, 사, -, 사, 마/상, 마/상, 차
    const hanBackRow = this._getBackRow(hanArr, Side.HAN, id);
    hanBackRow.forEach(piece => {
      if (piece) {
        this.grid[piece.position.row][piece.position.col] = piece;
        this.pieces.push(piece);
        id++;
      }
    });
    // Row 1: 궁 at (1,4)
    this._placeHanMiddleRows(id);
    id += 1;
    // Row 2: 포 at (2,1) and (2,7)
    this._placeHanPoRow(id);
    id += 2;
    // Row 3: 병 at (3,0),(3,2),(3,4),(3,6),(3,8)
    this._placeHanJolRow(id);
    id += 5;
    // CHO (bottom)
    // Row 9: 차, 마/상, 마/상, 사, -, 사, 마/상, 마/상, 차
    const choBackRow = this._getBackRow(choArr, Side.CHO, id);
    choBackRow.forEach(piece => {
      if (piece) {
        this.grid[piece.position.row][piece.position.col] = piece;
        this.pieces.push(piece);
        id++;
      }
    });
    // Row 8: 궁 at (8,4)
    this._placeChoMiddleRows(id);
    id += 1;
    // Row 7: 포 at (7,1) and (7,7)
    this._placeChoPoRow(id);
    id += 2;
    // Row 6: 졸 at (6,0),(6,2),(6,4),(6,6),(6,8)
    this._placeChoJolRow(id);
    // Set turn and state
    this.currentTurn = Side.CHO;
    this.gameState = GameState.PLAYING;
    this.moveHistory = [];
  }

  /**
   * Get piece at position
   */
  getPieceAt(pos: Position): Piece | null {
    if (pos.row < 0 || pos.row >= BOARD_ROWS || pos.col < 0 || pos.col >= BOARD_COLS) return null;
    return this.grid[pos.row][pos.col];
  }

  /**
   * Move piece and update board
   */
  movePiece(move: Move): void {
    const piece = this.pieces.find(p => p.id === move.pieceId);
    if (!piece) return;
    // Remove captured
    if (move.captured) {
      this.pieces = this.pieces.filter(p => p.id !== move.captured!.id);
      this.grid[move.to.row][move.to.col] = null;
    }
    // Move piece
    this.grid[move.from.row][move.from.col] = null;
    piece.position = { ...move.to };
    this.grid[move.to.row][move.to.col] = piece;
    this.moveHistory.push(move);
    this.switchTurn();
  }

  /**
   * Undo last move
   */
  undoMove(): Move | null {
    const last = this.moveHistory.pop();
    if (!last) return null;
    const piece = this.pieces.find(p => p.id === last.pieceId);
    if (!piece) return null;
    // Move back
    this.grid[last.to.row][last.to.col] = null;
    piece.position = { ...last.from };
    this.grid[last.from.row][last.from.col] = piece;
    // Restore captured
    if (last.captured) {
      this.pieces.push(last.captured);
      this.grid[last.to.row][last.to.col] = last.captured;
    }
    this.switchTurn();
    return last;
  }

  /**
   * Check if side's king is in check
   */
  isInCheck(side: Side): boolean {
    const king = this.pieces.find(p => p.side === side && p.type === PieceType.KUNG);
    if (!king) return false;
    const opponent = side === Side.CHO ? Side.HAN : Side.CHO;
    for (const piece of this.pieces) {
      if (piece.side !== opponent) continue;
      const moves = generateMoves(piece, this);
      if (moves.some(pos => pos.row === king.position.row && pos.col === king.position.col)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Check if side is in checkmate
   */
  isCheckmate(side: Side): boolean {
    if (!this.isInCheck(side)) return false;
    const legalMoves = this.getAllLegalMoves(side);
    return legalMoves.length === 0;
  }

  /**
   * Get all legal moves for side (filter out moves leaving king in check)
   */
  getAllLegalMoves(side: Side): Move[] {
    const moves: Move[] = [];
    for (const piece of this.pieces) {
      if (piece.side !== side) continue;
      const positions = generateMoves(piece, this);
      for (const to of positions) {
        const from = { ...piece.position };
        const captured = this.getPieceAt(to);
        // Simulate move
        const clone = this.clone();
        const move: Move = {
          pieceId: piece.id,
          from,
          to,
          captured,
          isCheck: false
        };
        clone.movePiece(move);
        if (!clone.isInCheck(side)) {
          moves.push(move);
        }
      }
    }
    return moves;
  }

  /**
   * Deep clone board
   */
  clone(): Board {
    const newBoard = new Board();
    newBoard.grid = Array.from({ length: BOARD_ROWS }, () => Array(BOARD_COLS).fill(null));
    newBoard.pieces = this.pieces.map(p => ({ ...p, position: { ...p.position } }));
    for (const piece of newBoard.pieces) {
      newBoard.grid[piece.position.row][piece.position.col] = piece;
    }
    newBoard.currentTurn = this.currentTurn;
    newBoard.moveHistory = this.moveHistory.map(m => ({ ...m, from: { ...m.from }, to: { ...m.to }, captured: m.captured ? { ...m.captured, position: { ...m.captured.position } } : null }));
    newBoard.gameState = this.gameState;
    return newBoard;
  }

  /**
   * Switch turn
   */
  switchTurn(): void {
    this.currentTurn = this.currentTurn === Side.CHO ? Side.HAN : Side.CHO;
  }

  // --- Internal helpers for board setup ---

  _getBackRow(arr: Arrangement, side: Side, idStart: number): (Piece | null)[] {
    const row = side === Side.HAN ? 0 : 9;
    const pieces: (Piece | null)[] = Array(BOARD_COLS).fill(null);
    // 차
    pieces[0] = { type: PieceType.CHA, side, position: { row, col: 0 }, id: idStart };
    pieces[8] = { type: PieceType.CHA, side, position: { row, col: 8 }, id: idStart + 7 };
    // 사
    pieces[3] = { type: PieceType.SA, side, position: { row, col: 3 }, id: idStart + 3 };
    pieces[5] = { type: PieceType.SA, side, position: { row, col: 5 }, id: idStart + 5 };
    // 마/상 배치 — arrangement에 따라 다름
    const layout = this._getMaSangLayout(arr);
    // layout은 [col1Type, col2Type, col6Type, col7Type]
    const cols = [1, 2, 6, 7];
    const idOffsets = [1, 2, 4, 6];
    for (let i = 0; i < 4; i++) {
      pieces[cols[i]] = { type: layout[i], side, position: { row, col: cols[i] }, id: idStart + idOffsets[i] };
    }
    return pieces;
  }

  /**
   * 배치별 마/상 타입 배열 반환 [col1, col2, col6, col7]
   * INNER(내상): 마-상-...-상-마 (상이 안쪽)
   * OUTER(외상): 상-마-...-마-상 (상이 바깥)
   * LEFT(좌상):  상-마-...-상-마 (왼쪽에 상)
   * RIGHT(우상): 마-상-...-마-상 (오른쪽에 상)
   */
  _getMaSangLayout(arr: Arrangement): PieceType[] {
    switch (arr) {
      case Arrangement.INNER:
        return [PieceType.MA, PieceType.SANG, PieceType.SANG, PieceType.MA];
      case Arrangement.OUTER:
        return [PieceType.SANG, PieceType.MA, PieceType.MA, PieceType.SANG];
      case Arrangement.LEFT:
        return [PieceType.SANG, PieceType.MA, PieceType.SANG, PieceType.MA];
      case Arrangement.RIGHT:
        return [PieceType.MA, PieceType.SANG, PieceType.MA, PieceType.SANG];
      default:
        return [PieceType.MA, PieceType.SANG, PieceType.SANG, PieceType.MA];
    }
  }

  _placeHanMiddleRows(id: number) {
    // Row 1: 궁 at (1,4)
    this.grid[1][4] = { type: PieceType.KUNG, side: Side.HAN, position: { row: 1, col: 4 }, id };
    this.pieces.push(this.grid[1][4]!);
  }

  _placeHanPoRow(id: number) {
    // Row 2: 포 at (2,1),(2,7)
    this.grid[2][1] = { type: PieceType.PO, side: Side.HAN, position: { row: 2, col: 1 }, id };
    this.pieces.push(this.grid[2][1]!);
    this.grid[2][7] = { type: PieceType.PO, side: Side.HAN, position: { row: 2, col: 7 }, id: id+1 };
    this.pieces.push(this.grid[2][7]!);
  }

  _placeHanJolRow(id: number) {
    // Row 3: 병 at (3,0),(3,2),(3,4),(3,6),(3,8)
    for (let i = 0; i < 5; i++) {
      const col = i * 2;
      this.grid[3][col] = { type: PieceType.JOL, side: Side.HAN, position: { row: 3, col }, id: id+i };
      this.pieces.push(this.grid[3][col]!);
    }
  }

  _placeChoMiddleRows(id: number) {
    // Row 8: 궁 at (8,4)
    this.grid[8][4] = { type: PieceType.KUNG, side: Side.CHO, position: { row: 8, col: 4 }, id };
    this.pieces.push(this.grid[8][4]!);
  }

  _placeChoPoRow(id: number) {
    // Row 7: 포 at (7,1),(7,7)
    this.grid[7][1] = { type: PieceType.PO, side: Side.CHO, position: { row: 7, col: 1 }, id };
    this.pieces.push(this.grid[7][1]!);
    this.grid[7][7] = { type: PieceType.PO, side: Side.CHO, position: { row: 7, col: 7 }, id: id+1 };
    this.pieces.push(this.grid[7][7]!);
  }

  _placeChoJolRow(id: number) {
    // Row 6: 졸 at (6,0),(6,2),(6,4),(6,6),(6,8)
    for (let i = 0; i < 5; i++) {
      const col = i * 2;
      this.grid[6][col] = { type: PieceType.JOL, side: Side.CHO, position: { row: 6, col }, id: id+i };
      this.pieces.push(this.grid[6][col]!);
    }
  }
}
