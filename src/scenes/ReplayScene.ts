import Phaser from 'phaser';
import { Storage } from '../utils/Storage';
import { SoundManager } from '../utils/SoundManager';
import { Board } from '../core/Board';
import {
  Arrangement,
  COLORS,
  COLOR_STRINGS,
  PIECE_HANJA,
  Side,
  Move,
  KifuData,
} from '../core/types';

export default class ReplayScene extends Phaser.Scene {
  private kifu!: KifuData;
  private board!: Board;
  private moveIdx: number = 0;
  private autoPlay: boolean = false;
  private moveText!: Phaser.GameObjects.Text;
  private pieceContainer!: Phaser.GameObjects.Container;

  constructor() {
    super({ key: 'ReplayScene' });
  }

  init(data: { kifuId: string }) {
    const loaded = Storage.loadKifu(data.kifuId);
    if (!loaded) {
      this.kifu = {
        id: '',
        date: '',
        choArrangement: Arrangement.INNER,
        hanArrangement: Arrangement.INNER,
        difficulty: 1,
        moves: [],
        result: 'ongoing',
      };
    } else {
      this.kifu = loaded;
    }
  }

  create() {
    const centerX = this.cameras.main.centerX;

    // Title
    this.add.text(centerX, 40, '기보 다시보기', {
      fontFamily: 'NeoDunggeunmo, monospace',
      fontSize: '28px',
      color: COLOR_STRINGS.LIGHTEST,
      align: 'center',
    }).setOrigin(0.5);

    // Board image
    this.add.image(centerX, 250, 'board').setOrigin(0.5);

    // Piece container
    this.pieceContainer = this.add.container(0, 0);

    // Board setup
    this.board = new Board();
    this.board.initBoard(this.kifu.choArrangement, this.kifu.hanArrangement);
    this.moveIdx = 0;
    this.renderBoard();

    // Move number display
    this.moveText = this.add.text(centerX, 500, '', {
      fontFamily: 'NeoDunggeunmo, monospace',
      fontSize: '20px',
      color: COLOR_STRINGS.LIGHT,
      align: 'center',
    }).setOrigin(0.5);
    this.updateMoveText();

    // Controls
    const ctrlY = 560;
    const btns = [
      { label: '◀', action: () => this.prevMove() },
      { label: '▶', action: () => this.nextMove() },
      { label: '▶▶', action: () => this.startAutoPlay() },
      { label: '■', action: () => this.stopAutoPlay() },
    ];
    btns.forEach((btn, idx) => {
      const x = centerX - 90 + idx * 60;
      const sprite = this.add.sprite(x, ctrlY, 'button')
        .setInteractive({ useHandCursor: true })
        .setOrigin(0.5);
      sprite.displayWidth = 48;
      sprite.displayHeight = 44;
      this.add.text(x, ctrlY, btn.label, {
        fontFamily: 'NeoDunggeunmo, monospace',
        fontSize: '22px',
        color: COLOR_STRINGS.LIGHTEST,
        align: 'center',
      }).setOrigin(0.5);
      sprite.on('pointerdown', () => {
        SoundManager.getInstance().playClick();
        btn.action();
      });
      sprite.on('pointerover', () => sprite.setTint(COLORS.LIGHTEST));
      sprite.on('pointerout', () => sprite.clearTint());
    });

    // Back button
    const backBtn = this.add.sprite(centerX, 620, 'button')
      .setInteractive({ useHandCursor: true })
      .setOrigin(0.5);
    backBtn.displayWidth = 120;
    backBtn.displayHeight = 44;
    this.add.text(centerX, 620, '뒤로', {
      fontFamily: 'NeoDunggeunmo, monospace',
      fontSize: '22px',
      color: COLOR_STRINGS.LIGHT,
      align: 'center',
    }).setOrigin(0.5);
    backBtn.on('pointerdown', () => {
      SoundManager.getInstance().playClick();
      this.scene.start('KifuListScene');
    });
    backBtn.on('pointerover', () => backBtn.setTint(COLORS.LIGHTEST));
    backBtn.on('pointerout', () => backBtn.clearTint());
  }

  private renderBoard() {
    this.pieceContainer.removeAll(true);

    const boardX = this.cameras.main.centerX - 160 + 20; // board texture offset
    const boardY = 250 - 200 + 20;
    const cellSize = 35;

    for (const piece of this.board.pieces) {
      const px = boardX + piece.position.col * cellSize;
      const py = boardY + piece.position.row * cellSize;
      const texKey = piece.side === Side.CHO ? 'piece_cho' : 'piece_han';
      const sprite = this.add.image(px, py, texKey).setOrigin(0.5);
      this.pieceContainer.add(sprite);

      const hanja = PIECE_HANJA[piece.side][piece.type];
      const color = piece.side === Side.CHO ? COLOR_STRINGS.LIGHTEST : COLOR_STRINGS.LIGHT;
      const text = this.add.text(px, py, hanja, {
        fontFamily: 'NeoDunggeunmo, monospace',
        fontSize: '16px',
        color,
        align: 'center',
      }).setOrigin(0.5);
      this.pieceContainer.add(text);
    }
  }

  private updateMoveText() {
    const total = this.kifu.moves.length;
    this.moveText.setText(`수: ${this.moveIdx} / ${total}`);
  }

  private prevMove() {
    if (this.moveIdx > 0) {
      this.board.undoMove();
      this.moveIdx--;
      this.renderBoard();
      this.updateMoveText();
    }
  }

  private nextMove() {
    if (this.moveIdx < this.kifu.moves.length) {
      const move = this.kifu.moves[this.moveIdx];
      this.board.movePiece(move);
      this.moveIdx++;
      this.renderBoard();
      this.updateMoveText();
    }
  }

  private startAutoPlay() {
    this.autoPlay = true;
    this.autoPlayLoop();
  }

  private stopAutoPlay() {
    this.autoPlay = false;
  }

  private autoPlayLoop() {
    if (!this.autoPlay) return;
    if (this.moveIdx < this.kifu.moves.length) {
      this.nextMove();
      this.time.delayedCall(600, () => this.autoPlayLoop());
    } else {
      this.autoPlay = false;
    }
  }
}
