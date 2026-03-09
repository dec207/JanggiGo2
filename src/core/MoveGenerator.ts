import {
  BOARD_ROWS,
  BOARD_COLS,
  Side,
  PieceType,
  Piece,
  Position,
  IBoard,
  PALACE_CHO,
  PALACE_HAN,
  PALACE_DIAGONALS
} from './types';

function isPalace(pos: Position, side: Side): boolean {
  const palace = side === Side.CHO ? PALACE_CHO : PALACE_HAN;
  return palace.some(p => p.row === pos.row && p.col === pos.col);
}

function isPalaceAny(pos: Position): boolean {
  return PALACE_CHO.concat(PALACE_HAN).some(p => p.row === pos.row && p.col === pos.col);
}

function isPalaceDiagonal(from: Position, to: Position): boolean {
  return PALACE_DIAGONALS.some(([a, b]) =>
    (a.row === from.row && a.col === from.col && b.row === to.row && b.col === to.col) ||
    (b.row === from.row && b.col === from.col && a.row === to.row && a.col === to.col)
  );
}

function inBounds(pos: Position): boolean {
  return pos.row >= 0 && pos.row < BOARD_ROWS && pos.col >= 0 && pos.col < BOARD_COLS;
}

function canCapture(piece: Piece, target: Piece | null): boolean {
  return !!target && target.side !== piece.side;
}

export function generateMoves(piece: Piece, board: IBoard): Position[] {
  const moves: Position[] = [];
  const { row, col } = piece.position;
  switch (piece.type) {
    case PieceType.KUNG:
    case PieceType.SA: {
      // 궁/사: 1 step any direction, palace only, following marked lines
      const palace = piece.side === Side.CHO ? PALACE_CHO : PALACE_HAN;
      for (const p of palace) {
        // Orthogonal 1-step
        const isOrthogonal = (Math.abs(p.row - row) === 1 && p.col === col) ||
                             (Math.abs(p.col - col) === 1 && p.row === row);
        
        // Diagonal 1-step (only if connected by PALACE_DIAGONALS)
        let isLegalDiagonal = false;
        if (Math.abs(p.row - row) === 1 && Math.abs(p.col - col) === 1) {
          isLegalDiagonal = isPalaceDiagonal({ row, col }, p);
        }

        if (isOrthogonal || isLegalDiagonal) {
          const target = board.getPieceAt(p);
          if (!target || canCapture(piece, target)) moves.push(p);
        }
      }
      break;
    }
    case PieceType.CHA: {
      // 차: slides orthogonal, palace diagonals
      // Orthogonal
      const dirs = [
        { dr: -1, dc: 0 }, { dr: 1, dc: 0 }, { dr: 0, dc: -1 }, { dr: 0, dc: 1 }
      ];
      for (const { dr, dc } of dirs) {
        let r = row + dr, c = col + dc;
        while (inBounds({ row: r, col: c })) {
          const target = board.getPieceAt({ row: r, col: c });
          if (!target) {
            moves.push({ row: r, col: c });
          } else {
            if (canCapture(piece, target)) moves.push({ row: r, col: c });
            break;
          }
          r += dr;
          c += dc;
        }
      }
      // Palace diagonals
      for (const [a, b] of PALACE_DIAGONALS) {
        const dist = Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
        if (dist >= 4) {
          // 2-step corner-to-corner diagonal: CHA slides through center
          const mid = { row: (a.row + b.row) / 2, col: (a.col + b.col) / 2 };
          // CHA can only slide from corner to corner if center is empty, and only to the opposite corner
          if (a.row === row && a.col === col) {
            if (!board.getPieceAt(mid)) {
              const target = board.getPieceAt(b);
              // Only allow move if target is empty or capturable (not own piece)
              if (!target || canCapture(piece, target)) moves.push(b);
            }
          } else if (b.row === row && b.col === col) {
            if (!board.getPieceAt(mid)) {
              const target = board.getPieceAt(a);
              if (!target || canCapture(piece, target)) moves.push(a);
            }
          }
        } else {
          // 1-step diagonal: only allow 1-step, not sliding
          if (a.row === row && a.col === col) {
            const target = board.getPieceAt(b);
            if (!target || canCapture(piece, target)) moves.push(b);
          } else if (b.row === row && b.col === col) {
            const target = board.getPieceAt(a);
            if (!target || canCapture(piece, target)) moves.push(a);
          }
        }
      }
      break;
    }
    case PieceType.PO: {
      // 포: jumps over exactly one piece (screen), orthogonal/palace diagonal
      const dirs = [
        { dr: -1, dc: 0 }, { dr: 1, dc: 0 }, { dr: 0, dc: -1 }, { dr: 0, dc: 1 }
      ];
      for (const { dr, dc } of dirs) {
        let r = row + dr, c = col + dc;
        let screen = false;
        while (inBounds({ row: r, col: c })) {
          const target = board.getPieceAt({ row: r, col: c });
          if (!screen) {
            if (target) {
              // 포는 다른 포를 넘을 수 없음 (포로 포를 screen으로 사용 불가)
              if (target.type === PieceType.PO) break;
              screen = true;
            }
          } else {
            if (target) {
              // Cannot jump/capture 포
              if (target.type === PieceType.PO) break;
              if (canCapture(piece, target)) moves.push({ row: r, col: c });
              break;
            } else {
              moves.push({ row: r, col: c });
            }
          }
          r += dr;
          c += dc;
        }
      }
      // Palace diagonals — only 2-step corner-to-corner diagonals (through center)
      for (const [a, b] of PALACE_DIAGONALS) {
        // Skip 1-step diagonals; PO needs a screen to jump over (center piece)
        const dist = Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
        if (dist < 4) continue; // 1-step diagonals have Manhattan distance 2, skip them
        if ((a.row === row && a.col === col) || (b.row === row && b.col === col)) {
          const mid = { row: (a.row + b.row) / 2, col: (a.col + b.col) / 2 };
          const screen = board.getPieceAt(mid);
          if (screen && screen.type !== PieceType.PO) {
            const other = (a.row === row && a.col === col) ? b : a;
            const target = board.getPieceAt(other);
            if (!target) moves.push(other);
            else if (target.type !== PieceType.PO && canCapture(piece, target)) moves.push(other);
          }
        }
      }
      break;
    }
    case PieceType.MA: {
      // 마: L-shape, block orthogonal
      const maMoves = [
        { block: { r: row-1, c: col }, dest: { r: row-2, c: col-1 } }, // up, up-left
        { block: { r: row-1, c: col }, dest: { r: row-2, c: col+1 } }, // up, up-right
        { block: { r: row+1, c: col }, dest: { r: row+2, c: col-1 } }, // down, down-left
        { block: { r: row+1, c: col }, dest: { r: row+2, c: col+1 } }, // down, down-right
        { block: { r: row, c: col-1 }, dest: { r: row-1, c: col-2 } }, // left, up-left
        { block: { r: row, c: col-1 }, dest: { r: row+1, c: col-2 } }, // left, down-left
        { block: { r: row, c: col+1 }, dest: { r: row-1, c: col+2 } }, // right, up-right
        { block: { r: row, c: col+1 }, dest: { r: row+1, c: col+2 } }, // right, down-right
      ];
      for (const { block, dest } of maMoves) {
        if (!inBounds({ row: block.r, col: block.c }) || board.getPieceAt({ row: block.r, col: block.c })) continue;
        if (!inBounds({ row: dest.r, col: dest.c })) continue;
        const target = board.getPieceAt({ row: dest.r, col: dest.c });
        if (!target || canCapture(piece, target)) moves.push({ row: dest.r, col: dest.c });
      }
      break;
    }
    case PieceType.SANG: {
      // 상: extended L, block two
      const sangMoves = [
        { block1: { r: row-1, c: col }, block2: { r: row-2, c: col-1 }, dest: { r: row-3, c: col-2 } }, // up-left
        { block1: { r: row-1, c: col }, block2: { r: row-2, c: col+1 }, dest: { r: row-3, c: col+2 } }, // up-right
        { block1: { r: row+1, c: col }, block2: { r: row+2, c: col-1 }, dest: { r: row+3, c: col-2 } }, // down-left
        { block1: { r: row+1, c: col }, block2: { r: row+2, c: col+1 }, dest: { r: row+3, c: col+2 } }, // down-right
        { block1: { r: row, c: col-1 }, block2: { r: row-1, c: col-2 }, dest: { r: row-2, c: col-3 } }, // left-up
        { block1: { r: row, c: col-1 }, block2: { r: row+1, c: col-2 }, dest: { r: row+2, c: col-3 } }, // left-down
        { block1: { r: row, c: col+1 }, block2: { r: row-1, c: col+2 }, dest: { r: row-2, c: col+3 } }, // right-up
        { block1: { r: row, c: col+1 }, block2: { r: row+1, c: col+2 }, dest: { r: row+2, c: col+3 } }, // right-down
      ];
      for (const { block1, block2, dest } of sangMoves) {
        if (!inBounds({ row: block1.r, col: block1.c }) || board.getPieceAt({ row: block1.r, col: block1.c })) continue;
        if (!inBounds({ row: block2.r, col: block2.c }) || board.getPieceAt({ row: block2.r, col: block2.c })) continue;
        if (!inBounds({ row: dest.r, col: dest.c })) continue;
        const target = board.getPieceAt({ row: dest.r, col: dest.c });
        if (!target || canCapture(piece, target)) moves.push({ row: dest.r, col: dest.c });
      }
      break;
    }
    case PieceType.JOL: {
      // 졸/병: 1 step forward or sideways, palace diagonal
      const dirs = [];
      if (piece.side === Side.CHO) {
        dirs.push({ dr: -1, dc: 0 }); // forward
      } else {
        dirs.push({ dr: 1, dc: 0 }); // forward
      }
      dirs.push({ dr: 0, dc: -1 }); // left
      dirs.push({ dr: 0, dc: 1 }); // right
      for (const { dr, dc } of dirs) {
        const dest = { row: row + dr, col: col + dc };
        if (!inBounds(dest)) continue;
        const target = board.getPieceAt(dest);
        if (!target || canCapture(piece, target)) moves.push(dest);
      }
      // Palace diagonal
      for (const [a, b] of PALACE_DIAGONALS) {
        if ((a.row === row && a.col === col) &&
            ((piece.side === Side.CHO && b.row < row) || (piece.side === Side.HAN && b.row > row))) {
          const target = board.getPieceAt(b);
          if (!target || canCapture(piece, target)) moves.push(b);
        } else if ((b.row === row && b.col === col) &&
            ((piece.side === Side.CHO && a.row < row) || (piece.side === Side.HAN && a.row > row))) {
          const target = board.getPieceAt(a);
          if (!target || canCapture(piece, target)) moves.push(a);
        }
      }
      break;
    }
  }
  return moves;
}
