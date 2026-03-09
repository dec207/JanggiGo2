import Phaser from 'phaser';
import { Board } from '../core/Board';
import { JanggiAI } from '../ai/JanggiAI';
import { Storage } from '../utils/Storage';
import { SoundManager } from '../utils/SoundManager';
import {
  Side,
  PieceType,
  Piece,
  Position,
  Move,
  Arrangement,
  GameState,
  KifuData,
  COLORS,
  COLOR_STRINGS,
  PIECE_HANJA,
  BOARD_ROWS,
  BOARD_COLS,
} from '../core/types';

/** Board rendering constants — must match BootScene's cached 'board' texture */
const BOARD_TEX_W = 320;
const BOARD_TEX_H = 400;
const BOARD_PADDING = 20;   // padding inside the board texture
const CELL_SIZE_X = 35;     // horizontal spacing
const CELL_SIZE_Y = 40;     // vertical spacing

/** Piece circle radius (half of 36px texture minus border) */
const PIECE_RADIUS = 16;

interface BoardArea {
  x: number; // pixel x of col-0 intersection on screen
  y: number; // pixel y of row-0 intersection on screen
}

interface SceneData {
  choArrangement: Arrangement;
  hanArrangement: Arrangement;
}

export default class GameScene extends Phaser.Scene {
  // ── Core game state ──────────────────────────────────────
  private board!: Board;
  private ai!: JanggiAI;
  private choArrangement: Arrangement = Arrangement.INNER;
  private hanArrangement: Arrangement = Arrangement.INNER;
  private difficulty: number = 3;

  // ── Selection state ──────────────────────────────────────
  private selectedPiece: Piece | null = null;
  private validMoves: Move[] = [];

  // ── Rendering containers ─────────────────────────────────
  private boardArea!: BoardArea;
  private pieceContainer!: Phaser.GameObjects.Container;
  private dotContainer!: Phaser.GameObjects.Container;
  private highlightGfx!: Phaser.GameObjects.Graphics;

  // ── UI text objects ──────────────────────────────────────
  private turnText!: Phaser.GameObjects.Text;
  private checkText!: Phaser.GameObjects.Text;

  // ── Flow control ─────────────────────────────────────────
  private isAIThinking: boolean = false;
  private isGameOver: boolean = false;
  private moveRecords: Move[] = [];
  private gameResult: KifuData['result'] = 'ongoing';

  // ── Overlay (game-over) ──────────────────────────────────
  private overlayContainer: Phaser.GameObjects.Container | null = null;

  constructor() {
    super({ key: 'GameScene' });
  }

  // ================================================================
  //  LIFECYCLE
  // ================================================================

  init(data: SceneData) {
    this.choArrangement = data.choArrangement ?? Arrangement.INNER;
    this.hanArrangement = data.hanArrangement ?? Arrangement.INNER;

    // Load difficulty from saved settings
    const settings = Storage.loadSettings();
    this.difficulty = settings.difficulty;

    // Reset runtime state
    this.selectedPiece = null;
    this.validMoves = [];
    this.isAIThinking = false;
    this.isGameOver = false;
    this.moveRecords = [];
    this.gameResult = 'ongoing';
    this.overlayContainer = null;
  }

  create() {
    // ── 1. Initialise board & AI ─────────────────────────────
    this.board = new Board();
    this.board.initBoard(this.choArrangement, this.hanArrangement);
    this.ai = new JanggiAI(this.difficulty);

    // ── 2. Place board texture centred ───────────────────────
    const cx = this.cameras.main.centerX;             // 180
    this.cameras.main.setBackgroundColor(COLOR_STRINGS.DARKEST);
    const boardImg = this.add.image(cx, 250, 'board'); // centred vertically in play area
    boardImg.setOrigin(0.5);

    // Compute boardArea — absolute pixel coords of the (row=0,col=0) intersection
    this.boardArea = {
      x: boardImg.x - BOARD_TEX_W / 2 + BOARD_PADDING,
      y: boardImg.y - BOARD_TEX_H / 2 + BOARD_PADDING,
    };

    // ── 3. Graphics layers ───────────────────────────────────
    this.highlightGfx = this.add.graphics();
    this.dotContainer = this.add.container(0, 0);
    this.pieceContainer = this.add.container(0, 0);

    // ── 4. UI texts ──────────────────────────────────────────
    this.turnText = this.add.text(cx, 30, '', {
      fontFamily: 'NeoDunggeunmo, monospace',
      fontSize: '24px',
      color: COLOR_STRINGS.LIGHTEST,
      align: 'center',
    }).setOrigin(0.5);

    this.checkText = this.add.text(cx, 56, '', {
      fontFamily: 'NeoDunggeunmo, monospace',
      fontSize: '20px',
      color: COLOR_STRINGS.LIGHT,
      align: 'center',
    }).setOrigin(0.5);

    // ── 5. Buttons ───────────────────────────────────────────
    this.createButton(100, 490, '무르기', () => this.onUndo());
    this.createButton(260, 490, '메뉴', () => this.onMenu());

    // ── 6. Input handler ─────────────────────────────────────
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.handlePointer(pointer.x, pointer.y);
    });

    // ── 7. Initial render ────────────────────────────────────
    this.renderPieces();
    this.updateUI();
  }

  // ================================================================
  //  COORDINATE HELPERS
  // ================================================================

  /** Convert board (row, col) → screen pixel (px, py) */
  private boardToPixel(pos: Position): { px: number; py: number } {
    return {
      px: this.boardArea.x + pos.col * CELL_SIZE_X,
      py: this.boardArea.y + pos.row * CELL_SIZE_Y,
    };
  }

  /** Convert screen pixel → board position, or null if off-grid */
  private pixelToBoard(sx: number, sy: number): Position | null {
    const col = Math.round((sx - this.boardArea.x) / CELL_SIZE_X);
    const row = Math.round((sy - this.boardArea.y) / CELL_SIZE_Y);
    if (col < 0 || col >= BOARD_COLS || row < 0 || row >= BOARD_ROWS) return null;
    // Only accept clicks reasonably close to an intersection
    const { px, py } = this.boardToPixel({ row, col });
    const dist = Math.sqrt((sx - px) ** 2 + (sy - py) ** 2);
    if (dist > CELL_SIZE_X * 0.6) return null;
    return { row, col };
  }

  // ================================================================
  //  RENDERING
  // ================================================================

  /** Redraw all pieces from current board state */
  private renderPieces(): void {
    this.pieceContainer.removeAll(true);

    for (const piece of this.board.pieces) {
      const { px, py } = this.boardToPixel(piece.position);
      const texKey = piece.side === Side.CHO ? 'piece_cho' : 'piece_han';
      const sprite = this.add.image(px, py, texKey).setOrigin(0.5);

      // Hanja label
      const hanja = PIECE_HANJA[piece.side][piece.type];
      const color = piece.side === Side.CHO ? COLOR_STRINGS.CHO : COLOR_STRINGS.HAN;
      const label = this.add.text(px, py, hanja, {
        fontFamily: 'NeoDunggeunmo, monospace',
        fontSize: '18px',
        color,
        align: 'center',
      }).setOrigin(0.5);

      this.pieceContainer.add(sprite);
      this.pieceContainer.add(label);
    }
  }

  /** Draw selection highlight ring around selected piece */
  private renderHighlight(): void {
    this.highlightGfx.clear();
    if (!this.selectedPiece) return;
    const { px, py } = this.boardToPixel(this.selectedPiece.position);
    this.highlightGfx.lineStyle(3, COLORS.LIGHTEST, 1);
    this.highlightGfx.strokeCircle(px, py, PIECE_RADIUS + 2);
  }

  /** Draw valid-move indicator dots */
  private renderMoveDots(): void {
    this.dotContainer.removeAll(true);
    for (const move of this.validMoves) {
      const { px, py } = this.boardToPixel(move.to);
      const gfx = this.add.graphics();
      gfx.fillStyle(COLORS.LIGHT, 0.55);
      gfx.fillCircle(px, py, 7);
      this.dotContainer.add(gfx);
    }
  }

  /** Update turn / check / checkmate UI texts */
  private updateUI(): void {
    if (this.isGameOver) return;

    const turn = this.board.currentTurn;
    const turnLabel = turn === Side.CHO ? '초(楚)' : '한(漢)';
    this.turnText.setText(`${turnLabel}의 차례`);

    // Check / checkmate
    if (this.board.isCheckmate(turn)) {
      const winner = turn === Side.CHO ? '한(漢)' : '초(楚)';
      this.checkText.setText('외통수!');
      this.endGame(turn === Side.CHO ? 'han_win' : 'cho_win', `${winner} 승리!`);
      return;
    }
    if (this.board.isInCheck(turn)) {
      this.checkText.setText('장군!');
      SoundManager.getInstance().playCheck();
    } else {
      this.checkText.setText('');
    }

    // If no legal moves but not in check → stalemate (draw)
    const legalMoves = this.board.getAllLegalMoves(turn);
    if (legalMoves.length === 0 && !this.board.isInCheck(turn)) {
      this.endGame('draw', '무승부');
    }
  }

  /** Refresh all visual layers */
  private refreshDisplay(): void {
    this.renderPieces();
    this.renderHighlight();
    this.renderMoveDots();
    this.updateUI();
  }

  // ================================================================
  //  INPUT HANDLING
  // ================================================================

  private handlePointer(x: number, y: number): void {
    if (this.isAIThinking || this.isGameOver) return;
    if (this.board.currentTurn !== Side.CHO) return;

    const pos = this.pixelToBoard(x, y);
    if (!pos) {
      this.clearSelection();
      return;
    }

    const piece = this.board.getPieceAt(pos);

    // ── A. Clicking a valid move destination ──────────────
    if (this.selectedPiece) {
      const targetMove = this.validMoves.find(
        m => m.to.row === pos.row && m.to.col === pos.col
      );
      if (targetMove) {
        this.executePlayerMove(targetMove);
        return;
      }
    }

    // ── B. Clicking own piece → select it ────────────────
    if (piece && piece.side === Side.CHO) {
      SoundManager.getInstance().playClick();
      this.selectedPiece = piece;
      this.validMoves = this.board
        .getAllLegalMoves(Side.CHO)
        .filter(m => m.pieceId === piece.id);
      this.renderHighlight();
      this.renderMoveDots();
      return;
    }

    // ── C. Clicking empty / enemy outside valid moves → deselect
    this.clearSelection();
  }

  private clearSelection(): void {
    this.selectedPiece = null;
    this.validMoves = [];
    this.renderHighlight();
    this.renderMoveDots();
  }

  // ================================================================
  //  MOVE EXECUTION
  // ================================================================

  private executePlayerMove(move: Move): void {
    // Check if the move results in check on opponent
    const clone = this.board.clone();
    clone.movePiece({ ...move, isCheck: false });
    const checksOpponent = clone.isInCheck(Side.HAN);
    const actualMove: Move = { ...move, isCheck: checksOpponent };

    this.board.movePiece(actualMove);
    if (actualMove.captured) {
      SoundManager.getInstance().playCapture();
    } else {
      SoundManager.getInstance().playMove();
    }
    this.moveRecords.push(actualMove);
    this.clearSelection();
    this.refreshDisplay();

    // If game ended after player move, stop
    if (this.isGameOver) return;

    // Trigger AI after short delay
    this.isAIThinking = true;
    this.time.delayedCall(350, () => {
      this.executeAIMove();
    });
  }

  private executeAIMove(): void {
    if (this.isGameOver) {
      this.isAIThinking = false;
      return;
    }

    const aiMove = this.ai.getBestMove(this.board, Side.HAN);
    if (!aiMove) {
      // No legal moves — check for checkmate / stalemate
      this.isAIThinking = false;
      this.updateUI();
      return;
    }

    // Determine if move results in check on CHO
    const clone = this.board.clone();
    clone.movePiece({ ...aiMove, isCheck: false });
    const checksPlayer = clone.isInCheck(Side.CHO);
    const actualMove: Move = { ...aiMove, isCheck: checksPlayer };

    this.board.movePiece(actualMove);
    if (actualMove.captured) {
      SoundManager.getInstance().playCapture();
    } else {
      SoundManager.getInstance().playMove();
    }
    this.moveRecords.push(actualMove);
    this.isAIThinking = false;
    this.refreshDisplay();
  }

  // ================================================================
  //  UNDO
  // ================================================================

  private onUndo(): void {
    if (this.isAIThinking || this.isGameOver) return;
    if (this.board.currentTurn !== Side.CHO) return;
    // Need at least 2 moves to undo (AI + player)
    if (this.moveRecords.length < 2) return;

    // Undo AI move
    this.board.undoMove();
    this.moveRecords.pop();
    // Undo player move
    this.board.undoMove();
    this.moveRecords.pop();

    this.clearSelection();
    this.refreshDisplay();
  }

  // ================================================================
  //  MENU
  // ================================================================

  private onMenu(): void {
    this.scene.start('TitleScene');
  }

  // ================================================================
  //  GAME END
  // ================================================================

  private endGame(result: KifuData['result'], message: string): void {
    if (this.isGameOver) return;
    SoundManager.getInstance().playGameOver();
    this.isGameOver = true;
    this.gameResult = result;
    this.board.gameState = GameState.CHECKMATE;

    // Save kifu
    const kifu: KifuData = {
      id: Date.now().toString(),
      date: new Date().toLocaleDateString('ko-KR'),
      choArrangement: this.choArrangement,
      hanArrangement: this.hanArrangement,
      difficulty: this.difficulty,
      moves: [...this.moveRecords],
      result,
    };
    Storage.saveKifu(kifu);

    // Show overlay
    this.showGameOverOverlay(message);
  }

  private showGameOverOverlay(message: string): void {
    const cx = this.cameras.main.centerX;
    const cy = this.cameras.main.centerY;

    this.overlayContainer = this.add.container(0, 0);

    // Semi-transparent background
    const bg = this.add.graphics();
    bg.fillStyle(COLORS.DARKEST, 0.85);
    bg.fillRect(0, 0, 360, 640);
    this.overlayContainer.add(bg);

    // Result text
    const resultText = this.add.text(cx, cy - 60, message, {
      fontFamily: 'NeoDunggeunmo, monospace',
      fontSize: '36px',
      color: COLOR_STRINGS.LIGHTEST,
      align: 'center',
    }).setOrigin(0.5);
    this.overlayContainer.add(resultText);

    // Move count
    const movesText = this.add.text(cx, cy - 10, `총 ${this.moveRecords.length}수`, {
      fontFamily: 'NeoDunggeunmo, monospace',
      fontSize: '22px',
      color: COLOR_STRINGS.LIGHT,
      align: 'center',
    }).setOrigin(0.5);
    this.overlayContainer.add(movesText);

    // "다시 하기" button
    const retryBtn = this.createOverlayButton(cx, cy + 50, '다시 하기', () => {
      this.scene.start('ArrangementScene');
    });
    this.overlayContainer.add(retryBtn);

    // "메뉴" button
    const menuBtn = this.createOverlayButton(cx, cy + 110, '메뉴', () => {
      this.scene.start('TitleScene');
    });
    this.overlayContainer.add(menuBtn);
  }

  // ================================================================
  //  UI HELPERS
  // ================================================================

  /** Create a standard button at (x, y) with label and callback */
  private createButton(
    x: number,
    y: number,
    label: string,
    onClick: () => void,
  ): Phaser.GameObjects.Sprite {
    const btn = this.add.sprite(x, y, 'button')
      .setInteractive({ useHandCursor: true })
      .setOrigin(0.5);
    btn.displayWidth = 140; // Increased width
    btn.displayHeight = 44;

    this.add.text(x, y, label, {
      fontFamily: 'NeoDunggeunmo, monospace',
      fontSize: '20px',
      color: COLOR_STRINGS.LIGHT,
      align: 'center',
    }).setOrigin(0.5);

    btn.on('pointerdown', () => {
      SoundManager.getInstance().playClick();
      btn.setTint(COLORS.LIGHT);
      this.time.delayedCall(100, () => {
        btn.clearTint();
        onClick();
      });
    });
    btn.on('pointerover', () => btn.setTint(COLORS.LIGHTEST));
    btn.on('pointerout', () => btn.clearTint());
    return btn;
  }

  /** Create an overlay button and return its container */
  private createOverlayButton(
    x: number,
    y: number,
    label: string,
    onClick: () => void,
  ): Phaser.GameObjects.Container {
    const container = this.add.container(0, 0);

    const btn = this.add.sprite(x, y, 'button')
      .setInteractive({ useHandCursor: true })
      .setOrigin(0.5);
    btn.displayWidth = 160;
    btn.displayHeight = 44;
    container.add(btn);

    const text = this.add.text(x, y, label, {
      fontFamily: 'NeoDunggeunmo, monospace',
      fontSize: '22px',
      color: COLOR_STRINGS.LIGHTEST,
      align: 'center',
    }).setOrigin(0.5);
    container.add(text);

    btn.on('pointerdown', () => {
      btn.setTint(COLORS.LIGHT);
      this.time.delayedCall(100, () => {
        btn.clearTint();
        onClick();
      });
    });
    btn.on('pointerover', () => btn.setTint(COLORS.LIGHTEST));
    btn.on('pointerout', () => btn.clearTint());

    return container;
  }
}
