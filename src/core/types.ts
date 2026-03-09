// ========================================
// 장기 게임 타입 정의
// ========================================

/** 진영: 초(楚) = 선공, 한(漢) = 후공 */
export enum Side {
  CHO = 'cho',
  HAN = 'han'
}

/** 기물 종류 */
export enum PieceType {
  KUNG = 'kung',   // 궁 (將/帥)
  CHA = 'cha',     // 차 (車)
  PO = 'po',       // 포 (包)
  MA = 'ma',       // 마 (馬)
  SANG = 'sang',   // 상 (象)
  SA = 'sa',       // 사 (士)
  JOL = 'jol'      // 졸/병 (卒/兵)
}

/** 좌표: row(0~9), col(0~8) */
export interface Position {
  row: number;
  col: number;
}

/** 기물 */
export interface Piece {
  type: PieceType;
  side: Side;
  position: Position;
  id: number; // 고유 ID
}

/** 한 수 기록 */
export interface Move {
  pieceId: number;
  from: Position;
  to: Position;
  captured: Piece | null;
  isCheck: boolean;
}

/** 마/상 배치 옵션 */
export enum Arrangement {
  INNER = 'inner',   // 내상: 마-상-...-상-마 → 상이 안쪽
  OUTER = 'outer',   // 외상: 상-마-...-마-상 → 상이 바깥
  LEFT = 'left',     // 좌상: 상-마-...-상-마 → 왼쪽에 상
  RIGHT = 'right'    // 우상: 마-상-...-마-상 → 오른쪽에 상
}

/** 게임 상태 */
export enum GameState {
  WAITING = 'waiting',
  ARRANGEMENT = 'arrangement',
  PLAYING = 'playing',
  CHECK = 'check',
  CHECKMATE = 'checkmate',
  DRAW = 'draw'
}

/** 기보 데이터 */
export interface KifuData {
  id: string;
  date: string;
  choArrangement: Arrangement;
  hanArrangement: Arrangement;
  difficulty: number;
  moves: Move[];
  result: 'cho_win' | 'han_win' | 'draw' | 'ongoing';
}

/** 게임 설정 */
export interface GameSettings {
  difficulty: number;       // 1~5
  soundEnabled: boolean;
  choArrangement: Arrangement;
  hanArrangement: Arrangement;
}

// ========================================
// 상수
// ========================================

export const BOARD_ROWS = 10;
export const BOARD_COLS = 9;

/** 고전적인 IBM PC/CGA 스타일 색상 팔레트 */
export const COLORS = {
  DARKEST:  0x000000,  // 배경 (Black)
  DARK:     0x222222,  // 어두운 회색 (버튼/기물 배경)
  LIGHT:    0x00aa00,  // 초나라 기본색 (Green)
  LIGHTEST: 0xff5555,  // 한나라 기본색 (Bright Red)
  BOARD_LINE: 0x555555, // 보드 선 (Dark Gray)
  CHO:      0x00ff00,  // 초나라 강조색 (Bright Green)
  HAN:      0xff0000,  // 한나라 강조색 (Red)
};

export const COLOR_STRINGS = {
  DARKEST:  '#000000',
  DARK:     '#222222',
  LIGHT:    '#00aa00',
  LIGHTEST: '#ff5555',
  BOARD_LINE: '#555555',
  CHO:      '#00ff00',
  HAN:      '#ff0000',
};

/** 궁성 좌표 (초: 하단, 한: 상단) */
export const PALACE_CHO: Position[] = [
  { row: 7, col: 3 }, { row: 7, col: 4 }, { row: 7, col: 5 },
  { row: 8, col: 3 }, { row: 8, col: 4 }, { row: 8, col: 5 },
  { row: 9, col: 3 }, { row: 9, col: 4 }, { row: 9, col: 5 },
];

export const PALACE_HAN: Position[] = [
  { row: 0, col: 3 }, { row: 0, col: 4 }, { row: 0, col: 5 },
  { row: 1, col: 3 }, { row: 1, col: 4 }, { row: 1, col: 5 },
  { row: 2, col: 3 }, { row: 2, col: 4 }, { row: 2, col: 5 },
];

/** 궁성 대각선 연결 (궁성 내에서 대각선 이동 가능한 좌표 쌍) */
export const PALACE_DIAGONALS: [Position, Position][] = [
  // 한 궁성 (상단)
  [{ row: 0, col: 3 }, { row: 1, col: 4 }],
  [{ row: 0, col: 5 }, { row: 1, col: 4 }],
  [{ row: 1, col: 4 }, { row: 2, col: 3 }],
  [{ row: 1, col: 4 }, { row: 2, col: 5 }],
  [{ row: 0, col: 3 }, { row: 2, col: 5 }], // 중앙 관통 대각선은 2칸이므로 제외 - 차/포용
  [{ row: 0, col: 5 }, { row: 2, col: 3 }],
  // 초 궁성 (하단)
  [{ row: 7, col: 3 }, { row: 8, col: 4 }],
  [{ row: 7, col: 5 }, { row: 8, col: 4 }],
  [{ row: 8, col: 4 }, { row: 9, col: 3 }],
  [{ row: 8, col: 4 }, { row: 9, col: 5 }],
  [{ row: 7, col: 3 }, { row: 9, col: 5 }],
  [{ row: 7, col: 5 }, { row: 9, col: 3 }],
];

/** 기물별 한자 표기 */
export const PIECE_HANJA: Record<Side, Record<PieceType, string>> = {
  [Side.CHO]: {
    [PieceType.KUNG]: '楚',
    [PieceType.CHA]: '車',
    [PieceType.PO]: '包',
    [PieceType.MA]: '馬',
    [PieceType.SANG]: '象',
    [PieceType.SA]: '士',
    [PieceType.JOL]: '卒',
  },
  [Side.HAN]: {
    [PieceType.KUNG]: '漢',
    [PieceType.CHA]: '車',
    [PieceType.PO]: '包',
    [PieceType.MA]: '馬',
    [PieceType.SANG]: '象',
    [PieceType.SA]: '仕',
    [PieceType.JOL]: '兵',
  },
};

/** 기물 가치 (AI 평가용) */
export const PIECE_VALUES: Record<PieceType, number> = {
  [PieceType.KUNG]: 0,     // 궁은 별도 처리 (무한 가치)
  [PieceType.CHA]: 13,
  [PieceType.PO]: 7,
  [PieceType.MA]: 5,
  [PieceType.SANG]: 3,
  [PieceType.SA]: 3,
  [PieceType.JOL]: 2,
};

/**
 * Board 인터페이스 (순환 참조 방지용)
 * MoveGenerator가 Board 클래스 대신 이 인터페이스를 사용
 */
export interface IBoard {
  grid: (Piece | null)[][];
  pieces: Piece[];
  currentTurn: Side;
  moveHistory: Move[];
  gameState: GameState;
  getPieceAt(pos: Position): Piece | null;
}
