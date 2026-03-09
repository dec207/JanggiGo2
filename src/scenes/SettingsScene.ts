import Phaser from 'phaser';
import { Storage } from '../utils/Storage';
import { SoundManager } from '../utils/SoundManager';
import { COLORS, COLOR_STRINGS } from '../core/types';

export default class SettingsScene extends Phaser.Scene {
  private settings = Storage.loadSettings();

  constructor() {
    super({ key: 'SettingsScene' });
  }

  create() {
    const centerX = this.cameras.main.centerX;
    const centerY = this.cameras.main.centerY;

    // Title
    this.add.text(centerX, centerY - 120, '설정', {
      fontFamily: 'NeoDunggeunmo, monospace',
      fontSize: '32px',
      color: COLOR_STRINGS.LIGHTEST,
      align: 'center',
    }).setOrigin(0.5);

    // Difficulty selector
    const diffY = centerY - 40;
    const diffBtn = this.add.sprite(centerX, diffY, 'button')
      .setInteractive({ useHandCursor: true })
      .setOrigin(0.5);
    diffBtn.displayWidth = 180;
    diffBtn.displayHeight = 48;
    const diffText = this.add.text(centerX, diffY, '', {
      fontFamily: 'NeoDunggeunmo, monospace',
      fontSize: '22px',
      color: COLOR_STRINGS.LIGHTEST,
      align: 'center',
    }).setOrigin(0.5);
    this.updateDifficultyText(diffText);
    diffBtn.on('pointerdown', () => {
      SoundManager.getInstance().playClick();
      this.settings.difficulty = this.settings.difficulty % 5 + 1;
      Storage.saveSettings(this.settings);
      this.updateDifficultyText(diffText);
    });
    diffBtn.on('pointerover', () => diffBtn.setTint(COLORS.LIGHTEST));
    diffBtn.on('pointerout', () => diffBtn.clearTint());

    // Sound toggle
    const soundY = centerY + 30;
    const soundBtn = this.add.sprite(centerX, soundY, 'button')
      .setInteractive({ useHandCursor: true })
      .setOrigin(0.5);
    soundBtn.displayWidth = 180;
    soundBtn.displayHeight = 48;
    const soundText = this.add.text(centerX, soundY, '', {
      fontFamily: 'NeoDunggeunmo, monospace',
      fontSize: '22px',
      color: COLOR_STRINGS.LIGHTEST,
      align: 'center',
    }).setOrigin(0.5);
    this.updateSoundText(soundText);
    soundBtn.on('pointerdown', () => {
      SoundManager.getInstance().playClick();
      this.settings.soundEnabled = !this.settings.soundEnabled;
      Storage.saveSettings(this.settings);
      this.updateSoundText(soundText);
    });
    soundBtn.on('pointerover', () => soundBtn.setTint(COLORS.LIGHTEST));
    soundBtn.on('pointerout', () => soundBtn.clearTint());

    // Back button
    const backY = centerY + 120;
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
      this.scene.start('TitleScene');
    });
    backBtn.on('pointerover', () => backBtn.setTint(COLORS.LIGHTEST));
    backBtn.on('pointerout', () => backBtn.clearTint());
  }

  private updateDifficultyText(textObj: Phaser.GameObjects.Text) {
    const stars = '★'.repeat(this.settings.difficulty) + '☆'.repeat(5 - this.settings.difficulty);
    textObj.setText(`난이도: ${stars}`);
  }

  private updateSoundText(textObj: Phaser.GameObjects.Text) {
    textObj.setText(`효과음: ${this.settings.soundEnabled ? 'ON' : 'OFF'}`);
  }
}
