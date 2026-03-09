import Phaser from 'phaser';
import { SoundManager } from '../utils/SoundManager';
import { COLORS, COLOR_STRINGS } from '../core/types';

export default class TitleScene extends Phaser.Scene {
  private blinkTween?: Phaser.Tweens.Tween;

  constructor() {
    super({ key: 'TitleScene' });
  }

  create() {
    const centerX = this.cameras.main.centerX;
    const centerY = this.cameras.main.centerY;

    // Title: "장기"
    const title = this.add.text(centerX, centerY - 120, '장기', {
      fontFamily: 'NeoDunggeunmo, monospace',
      fontSize: '64px',
      color: COLOR_STRINGS.LIGHTEST,
      align: 'center',
      stroke: COLOR_STRINGS.LIGHT,
      strokeThickness: 2,
    }).setOrigin(0.5);

    // Subtitle: "AI 대국"
    const subtitle = this.add.text(centerX, centerY - 70, 'AI 대국', {
      fontFamily: 'NeoDunggeunmo, monospace',
      fontSize: '28px',
      color: COLOR_STRINGS.LIGHT,
      align: 'center',
    }).setOrigin(0.5);

    // Menu buttons
    const buttons = [
      { label: '게임 시작', scene: 'ArrangementScene' },
      { label: '기보 보기', scene: 'KifuListScene' },
      { label: '설정', scene: 'SettingsScene' },
    ];
    const buttonYStart = centerY + 10;
    const buttonSpacing = 60;

    buttons.forEach((btn, idx) => {
      const y = buttonYStart + idx * buttonSpacing;
      const button = this.add.sprite(centerX, y, 'button')
        .setInteractive({ useHandCursor: true })
        .setOrigin(0.5);
      const text = this.add.text(centerX, y, btn.label, {
        fontFamily: 'NeoDunggeunmo, monospace',
        fontSize: '28px',
        color: COLOR_STRINGS.LIGHTEST,
        align: 'center',
      }).setOrigin(0.5);

      // Touch-friendly: minimum 40px
      button.displayWidth = 180;
      button.displayHeight = 48;

      button.on('pointerdown', () => {
          SoundManager.getInstance().playClick();
        button.setTint(COLORS.LIGHT);
        this.time.delayedCall(120, () => {
          button.clearTint();
          this.scene.transition({
            target: btn.scene,
            duration: 300,
            moveBelow: false,
            onUpdate: (progress: number) => {
              button.alpha = 1 - progress;
              text.alpha = 1 - progress;
            },
          });
        });
      });
      // Retro hover effect
      button.on('pointerover', () => button.setTint(COLORS.LIGHTEST));
      button.on('pointerout', () => button.clearTint());
    });

    // Subtle animation: blinking subtitle
    this.blinkTween = this.tweens.add({
      targets: subtitle,
      alpha: { from: 1, to: 0.5 },
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }
}
