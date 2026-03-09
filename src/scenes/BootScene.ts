import Phaser from 'phaser';
import { COLORS, COLOR_STRINGS } from '../core/types';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    // Nothing to preload: all graphics are procedural
  }

  init() {
    console.log("BOOTSCENE INIT");
  }

  create() {
    console.log("BOOTSCENE CREATE");
    // 1. Load NeoDunggeunmo font via dynamic style element
    this.loadFont().then(() => {
      // 2. Show "로딩중..." text
      const loadingText = this.add.text(
        this.cameras.main.centerX,
        this.cameras.main.centerY,
        '로딩중...',
        {
          fontFamily: 'NeoDunggeunmo, monospace',
          fontSize: '32px',
          color: COLOR_STRINGS.LIGHTEST,
          align: 'center',
        }
      ).setOrigin(0.5);

      // 3. Generate procedural graphics (board, pieces, buttons)
      this.cacheProceduralGraphics();

      // 4. Transition to TitleScene after short delay
      this.time.delayedCall(700, () => {
        this.scene.start('TitleScene');
      });
    });
  }

  /** Dynamically load NeoDunggeunmo font with timeout fallback */
  private loadFont(): Promise<void> {
    return new Promise((resolve) => {
      const fontUrl = '/fonts/neodgm_code.ttf';
      const style = document.createElement('style');
      style.innerText = `@font-face {
        font-family: 'NeoDunggeunmo';
        src: url('${fontUrl}') format('truetype');
        font-weight: normal;
        font-style: normal;
        font-display: swap;
      }`;
      document.head.appendChild(style);

      let resolved = false;
      const done = () => {
        if (resolved) return;
        resolved = true;
        resolve();
      };

      // Timeout: proceed after 3s even if font fails
      setTimeout(done, 3000);

      // Create a hidden span to trigger font loading
      const span = document.createElement('span');
      span.style.fontFamily = 'NeoDunggeunmo, monospace';
      span.style.visibility = 'hidden';
      span.innerText = '장기AI';
      document.body.appendChild(span);

      // Wait for font to load
      document.fonts.load('16px NeoDunggeunmo').then(() => {
        setTimeout(() => {
          document.body.removeChild(span);
          done();
        }, 200);
      }).catch(() => {
        document.body.removeChild(span);
        done();
      });
    });
  }

  /** Generate and cache procedural graphics as textures */
  private cacheProceduralGraphics() {
    // Board texture
    const boardKey = 'board';
    const boardWidth = 320;
    const boardHeight = 400; // grid 9 spans * 40px + padding 20px*2 = 400px
    const boardGfx = this.make.graphics({}, false);
    boardGfx.fillStyle(COLORS.DARKEST, 1);
    boardGfx.fillRect(0, 0, boardWidth, boardHeight);
    boardGfx.lineStyle(2, COLORS.BOARD_LINE, 1);
    // Draw vertical lines (9 cols, 8 spans)
    for (let c = 0; c < 9; c++) {
      boardGfx.lineBetween(
        20 + c * 35,
        20,
        20 + c * 35,
        boardHeight - 20
      );
    }
    // Draw horizontal lines (10 rows, 9 spans)
    for (let r = 0; r < 10; r++) {
      boardGfx.lineBetween(
        20,
        20 + r * 40,
        boardWidth - 20,
        20 + r * 40
      );
    }
    // Draw palace diagonals (correct spacing)
    boardGfx.lineStyle(2, COLORS.BOARD_LINE, 1);
    // Top palace
    boardGfx.lineBetween(20 + 3 * 35, 20, 20 + 5 * 35, 20 + 2 * 40);
    boardGfx.lineBetween(20 + 5 * 35, 20, 20 + 3 * 35, 20 + 2 * 40);
    // Bottom palace
    boardGfx.lineBetween(20 + 3 * 35, 20 + 9 * 40, 20 + 5 * 35, 20 + 7 * 40);
    boardGfx.lineBetween(20 + 5 * 35, 20 + 9 * 40, 20 + 3 * 35, 20 + 7 * 40);
    boardGfx.generateTexture(boardKey, boardWidth, boardHeight);

    // Piece textures (circle, border, hanja)
    // CHO: Green theme
    this.createPieceTexture('piece_cho', COLORS.DARK, COLORS.LIGHT, COLORS.CHO);
    // HAN: Red theme
    this.createPieceTexture('piece_han', COLORS.DARK, COLORS.LIGHTEST, COLORS.HAN);

    // UI button texture
    this.createButtonTexture('button', COLORS.DARK, COLORS.BOARD_LINE);
  }

  private createPieceTexture(key: string, fill: number, border: number, text: number) {
    const size = 36;
    const gfx = this.make.graphics({}, false);
    gfx.fillStyle(fill, 1);
    gfx.lineStyle(3, border, 1);
    gfx.strokeCircle(size / 2, size / 2, size / 2 - 2);
    gfx.fillCircle(size / 2, size / 2, size / 2 - 4);
    gfx.generateTexture(key, size, size);
    // Text will be drawn dynamically per piece
  }

  private createButtonTexture(key: string, fill: number, border: number) {
    const w = 120, h = 44;
    const gfx = this.make.graphics({}, false);
    gfx.fillStyle(fill, 1);
    gfx.fillRect(0, 0, w, h);
    gfx.lineStyle(3, border, 1);
    gfx.strokeRect(1.5, 1.5, w - 3, h - 3);
    gfx.generateTexture(key, w, h);
  }
}
