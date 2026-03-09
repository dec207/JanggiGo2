import { Board } from '../core/Board';
import { Side, PieceType, Piece, Move, PIECE_VALUES } from '../core/types';

export class JanggiAI {
  private difficulty: number; // 1-5

  constructor(difficulty: number) {
    this.difficulty = Math.max(1, Math.min(5, difficulty));
  }

  setDifficulty(level: number): void {
    this.difficulty = Math.max(1, Math.min(5, level));
  }

  /**
   * Main method: find the best move for the given side
   */
  getBestMove(board: Board, side: Side): Move | null {
    const depthMap = [1, 2, 3, 4, 5];
    const noiseMap = [0.3, 0.15, 0, 0, 0];
    const searchDepth = depthMap[this.difficulty - 1];
    const noise = noiseMap[this.difficulty - 1];
    const legalMoves = board.getAllLegalMoves(side);
    if (legalMoves.length === 0) return null;

    let bestMove: Move | null = null;
    let bestScore = -Infinity;
    const moves = this.orderMoves(board, legalMoves, side);

    // Iterative deepening for depth > 3
    let actualDepth = searchDepth;
    if (searchDepth > 3) {
      for (let d = 2; d <= searchDepth; d++) {
        let tempBestMove: Move | null = null;
        let tempBestScore = -Infinity;
        for (const move of moves) {
          const b = board.clone();
          b.movePiece(move);
          const score = this.minimax(b, d - 1, -Infinity, Infinity, false, side);
          if (score > tempBestScore) {
            tempBestScore = score;
            tempBestMove = move;
          }
        }
        bestMove = tempBestMove;
        bestScore = tempBestScore;
      }
      actualDepth = searchDepth;
    } else {
      for (const move of moves) {
        const b = board.clone();
        b.movePiece(move);
        const score = this.minimax(b, searchDepth - 1, -Infinity, Infinity, false, side);
        if (score > bestScore) {
          bestScore = score;
          bestMove = move;
        }
      }
    }

    // Add controlled randomness for difficulty 1-2
    if (noise > 0 && bestMove) {
      const candidates: { move: Move; score: number }[] = [];
      for (const move of moves) {
        const b = board.clone();
        b.movePiece(move);
        let score = this.minimax(b, searchDepth - 1, -Infinity, Infinity, false, side);
        score += (Math.random() * 2 - 1) * noise * Math.abs(score);
        candidates.push({ move, score });
      }
      candidates.sort((a, b) => b.score - a.score);
      // Pick randomly among top 3
      const topN = Math.min(3, candidates.length);
      const pick = candidates[Math.floor(Math.random() * topN)];
      return pick.move;
    }

    return bestMove;
  }

  /**
   * Minimax with Alpha-Beta pruning
   */
  private minimax(board: Board, depth: number, alpha: number, beta: number, maximizing: boolean, side: Side): number {
    const currentSide = maximizing ? side : (side === Side.CHO ? Side.HAN : Side.CHO);
    if (board.isCheckmate(currentSide)) {
      return maximizing ? 10000 : -10000;
    }
    if (depth === 0) {
      return this.evaluate(board, side);
    }
    const legalMoves = board.getAllLegalMoves(currentSide);
    if (legalMoves.length === 0) {
      // Stalemate or no moves
      return this.evaluate(board, side);
    }
    const moves = this.orderMoves(board, legalMoves, currentSide);
    if (maximizing) {
      let maxEval = -Infinity;
      for (const move of moves) {
        const b = board.clone();
        b.movePiece(move);
        const evalScore = this.minimax(b, depth - 1, alpha, beta, false, side);
        maxEval = Math.max(maxEval, evalScore);
        alpha = Math.max(alpha, evalScore);
        if (beta <= alpha) break;
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const move of moves) {
        const b = board.clone();
        b.movePiece(move);
        const evalScore = this.minimax(b, depth - 1, alpha, beta, true, side);
        minEval = Math.min(minEval, evalScore);
        beta = Math.min(beta, evalScore);
        if (beta <= alpha) break;
      }
      return minEval;
    }
  }

  /**
   * Board evaluation function
   */
  private evaluate(board: Board, side: Side): number {
    let material = 0;
    let positional = 0;
    let kingSafety = 0;
    let mobility = 0;

    // Material
    for (const piece of board.pieces) {
      if (piece.type === PieceType.KUNG) continue; // King handled separately
      const value = PIECE_VALUES[piece.type];
      material += (piece.side === side ? value : -value);
    }

    // Positional
    for (const piece of board.pieces) {
      if (piece.side !== side) continue;
      switch (piece.type) {
        case PieceType.CHA:
          // Bonus for open files/ranks
          positional += this.chaOpenBonus(board, piece);
          break;
        case PieceType.JOL:
          // Bonus for advancement
          positional += this.jolAdvanceBonus(piece, side);
          break;
        case PieceType.KUNG:
          // Penalty for exposed king
          positional += this.kungSafetyPenalty(board, piece, side);
          break;
        case PieceType.MA:
        case PieceType.SANG:
          // Bonus for central positions
          positional += this.centralBonus(piece);
          break;
        default:
          break;
      }
    }

    // King Safety
    const king = board.pieces.find(p => p.type === PieceType.KUNG && p.side === side);
    if (king) {
      if (board.isInCheck(side)) kingSafety -= 50;
      kingSafety += this.kingDefenderBonus(board, king);
    }

    // Mobility
    mobility += board.getAllLegalMoves(side).length * 2;

    let score = material * 10 + positional + kingSafety + mobility;
    return score;
  }

  /**
   * Move ordering: captures first, then checks, then others
   */
  private orderMoves(board: Board, moves: Move[], side: Side): Move[] {
    return moves.slice().sort((a, b) => {
      // Captures first
      if (a.captured && !b.captured) return -1;
      if (!a.captured && b.captured) return 1;
      // Checks next
      if (a.isCheck && !b.isCheck) return -1;
      if (!a.isCheck && b.isCheck) return 1;
      return 0;
    });
  }

  // --- Positional bonus helpers ---
  private chaOpenBonus(board: Board, piece: Piece): number {
    // Bonus for CHA controlling open files/ranks
    let bonus = 0;
    // Check row and column for empty squares
    for (let r = 0; r < 10; r++) {
      if (!board.getPieceAt({ row: r, col: piece.position.col })) bonus += 0.5;
    }
    for (let c = 0; c < 9; c++) {
      if (!board.getPieceAt({ row: piece.position.row, col: c })) bonus += 0.5;
    }
    return Math.min(bonus, 5);
  }

  private jolAdvanceBonus(piece: Piece, side: Side): number {
    // Bonus for JOL/병 advancement
    return side === Side.CHO ? (9 - piece.position.row) : piece.position.row;
  }

  private kungSafetyPenalty(board: Board, piece: Piece, side: Side): number {
    // Penalty for exposed king: fewer escape routes
    let penalty = 0;
    const palace = side === Side.CHO ? [7,8,9] : [0,1,2];
    if (!palace.includes(piece.position.row)) penalty -= 10;
    // Count adjacent defenders
    let defenders = 0;
    const deltas = [
      { row: -1, col: 0 }, { row: 1, col: 0 },
      { row: 0, col: -1 }, { row: 0, col: 1 },
      { row: -1, col: -1 }, { row: -1, col: 1 },
      { row: 1, col: -1 }, { row: 1, col: 1 }
    ];
    for (const d of deltas) {
      const pos = { row: piece.position.row + d.row, col: piece.position.col + d.col };
      const defender = board.getPieceAt(pos);
      if (defender && defender.side === side && defender.type !== PieceType.KUNG) defenders++;
    }
    penalty += defenders * 2;
    return penalty;
  }

  private centralBonus(piece: Piece): number {
    // Bonus for central positions (MA/SANG)
    const centerRows = [3,4,5,6];
    const centerCols = [3,4,5];
    return (centerRows.includes(piece.position.row) && centerCols.includes(piece.position.col)) ? 3 : 0;
  }

  private kingDefenderBonus(board: Board, king: Piece): number {
    // Bonus for defenders near king
    let bonus = 0;
    const deltas = [
      { row: -1, col: 0 }, { row: 1, col: 0 },
      { row: 0, col: -1 }, { row: 0, col: 1 },
      { row: -1, col: -1 }, { row: -1, col: 1 },
      { row: 1, col: -1 }, { row: 1, col: 1 }
    ];
    for (const d of deltas) {
      const pos = { row: king.position.row + d.row, col: king.position.col + d.col };
      const defender = board.getPieceAt(pos);
      if (defender && defender.side === king.side && defender.type !== PieceType.KUNG) bonus += 2;
    }
    return bonus;
  }
}
