import Phaser from 'phaser';
import { Storage } from '../utils/Storage';
import { SoundManager } from '../utils/SoundManager';
import { COLOR_STRINGS, COLORS, KifuData } from '../core/types';

export default class KifuListScene extends Phaser.Scene {
  constructor() {
    super({ key: 'KifuListScene' });
  }

  create() {
    const centerX = this.cameras.main.centerX;
    const centerY = this.cameras.main.centerY;

    // Title
    this.add.text(centerX, centerY - 120, '기보 목록', {
      fontFamily: 'NeoDunggeunmo, monospace',
      fontSize: '32px',
      color: COLOR_STRINGS.LIGHTEST,
      align: 'center',
    }).setOrigin(0.5);

    // Load kifu list
    const kifuList: KifuData[] = Storage.loadKifuList();
    if (!kifuList || kifuList.length === 0) {
      this.add.text(centerX, centerY, '저장된 기보가 없습니다', {
        fontFamily: 'NeoDunggeunmo, monospace',
        fontSize: '22px',
        color: COLOR_STRINGS.LIGHT,
        align: 'center',
      }).setOrigin(0.5);
    } else {
      const itemYStart = centerY - 40;
      const itemSpacing = 56;
      kifuList.forEach((kifu, idx) => {
        const y = itemYStart + idx * itemSpacing;
        const itemBtn = this.add.sprite(centerX, y, 'button')
          .setInteractive({ useHandCursor: true })
          .setOrigin(0.5);
        itemBtn.displayWidth = 260;
        itemBtn.displayHeight = 48;
        const info = `${kifu.date} | 난이도:${kifu.difficulty} | 결과:${this.resultText(kifu.result)}`;
        this.add.text(centerX, y, info, {
          fontFamily: 'NeoDunggeunmo, monospace',
          fontSize: '18px',
          color: COLOR_STRINGS.LIGHTEST,
          align: 'center',
        }).setOrigin(0.5);
        itemBtn.on('pointerdown', () => {
            SoundManager.getInstance().playClick();
          this.scene.start('ReplayScene', { kifuId: kifu.id });
        });
        itemBtn.on('pointerover', () => itemBtn.setTint(COLORS.LIGHTEST));
        itemBtn.on('pointerout', () => itemBtn.clearTint());
      });
    }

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
      this.scene.start('TitleScene');
    });
    backBtn.on('pointerover', () => backBtn.setTint(COLORS.LIGHTEST));
    backBtn.on('pointerout', () => backBtn.clearTint());
  }

  private resultText(result: string): string {
    switch (result) {
      case 'cho_win': return '초 승리';
      case 'han_win': return '한 승리';
      case 'draw': return '무승부';
      case 'ongoing': return '진행중';
      default: return '';
    }
  }
}
