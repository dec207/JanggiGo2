import Phaser from 'phaser';
import { SoundManager } from '../utils/SoundManager';
import { Arrangement, COLOR_STRINGS, COLORS } from '../core/types';

const ARRANGEMENT_LABELS = {
  [Arrangement.INNER]: '내상',
  [Arrangement.OUTER]: '외상',
  [Arrangement.LEFT]: '좌상',
  [Arrangement.RIGHT]: '우상',
};

const ARRANGEMENT_ROWS = {
  [Arrangement.INNER]: '마 상 궁 상 마',
  [Arrangement.OUTER]: '상 마 궁 마 상',
  [Arrangement.LEFT]: '상 마 궁 상 마',
  [Arrangement.RIGHT]: '마 상 궁 마 상',
};

export default class ArrangementScene extends Phaser.Scene {
  constructor() {
    super({ key: 'ArrangementScene' });
  }

  create() {
    const centerX = this.cameras.main.centerX;
    const centerY = this.cameras.main.centerY;

    // Title
    this.add.text(centerX, centerY - 120, '마/상 배치 선택', {
      fontFamily: 'NeoDunggeunmo, monospace',
      fontSize: '32px',
      color: COLOR_STRINGS.LIGHTEST,
      align: 'center',
    }).setOrigin(0.5);

    // Arrangement options
    const options = [
      Arrangement.INNER,
      Arrangement.OUTER,
      Arrangement.LEFT,
      Arrangement.RIGHT,
    ];
    const optionYStart = centerY - 30;
    const optionSpacing = 60;

    options.forEach((arr, idx) => {
      const y = optionYStart + idx * optionSpacing;
      const button = this.add.sprite(centerX, y, 'button')
        .setInteractive({ useHandCursor: true })
        .setOrigin(0.5);
      button.displayWidth = 220;
      button.displayHeight = 48;

      // Arrangement label
      this.add.text(centerX, y - 18, ARRANGEMENT_LABELS[arr], {
        fontFamily: 'NeoDunggeunmo, monospace',
        fontSize: '24px',
        color: COLOR_STRINGS.LIGHTEST,
        align: 'center',
      }).setOrigin(0.5);
      // Arrangement row representation
      this.add.text(centerX, y + 10, ARRANGEMENT_ROWS[arr], {
        fontFamily: 'NeoDunggeunmo, monospace',
        fontSize: '18px',
        color: COLOR_STRINGS.LIGHT,
        align: 'center',
      }).setOrigin(0.5);

      button.on('pointerdown', () => {
         SoundManager.getInstance().playClick();
        button.setTint(COLORS.LIGHT);
        this.time.delayedCall(120, () => {
          button.clearTint();
          // AI arrangement random
          const aiArrangements = options;
          const hanArrangement = aiArrangements[Math.floor(Math.random() * aiArrangements.length)];
          // Pass arrangements to GameScene
          this.scene.start('GameScene', {
            choArrangement: arr,
            hanArrangement,
          });
        });
      });
      button.on('pointerover', () => button.setTint(COLORS.LIGHTEST));
      button.on('pointerout', () => button.clearTint());
    });

    // Back button
    const backY = centerY + 220;
    const backBtn = this.add.sprite(centerX, backY, 'button')
      .setInteractive({ useHandCursor: true })
      .setOrigin(0.5);
    backBtn.displayWidth = 120;
    backBtn.displayHeight = 44;
    this.add.text(centerX, backY, '뒤로', {
      fontFamily: 'NeoDunggeunmo, monospace',
      fontSize: '22px',
      color: COLOR_STRINGS.LIGHT,
      align: 'center',
    }).setOrigin(0.5);
    backBtn.on('pointerdown', () => {
      SoundManager.getInstance().playClick();
      backBtn.setTint(COLORS.LIGHT);
      this.time.delayedCall(120, () => {
        backBtn.clearTint();
        this.scene.start('TitleScene');
      });
    });
    backBtn.on('pointerover', () => backBtn.setTint(COLORS.LIGHTEST));
    backBtn.on('pointerout', () => backBtn.clearTint());
  }
}
