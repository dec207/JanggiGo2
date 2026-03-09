import Phaser from 'phaser';
import BootScene from './scenes/BootScene';
import TitleScene from './scenes/TitleScene';
import ArrangementScene from './scenes/ArrangementScene';
import GameScene from './scenes/GameScene';
import SettingsScene from './scenes/SettingsScene';
import KifuListScene from './scenes/KifuListScene';
import ReplayScene from './scenes/ReplayScene';

// Design constants
const GAME_WIDTH = 360;
const GAME_HEIGHT = 640;
const BACKGROUND_COLOR = 0x0f380f; // DARKEST green

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: BACKGROUND_COLOR,
  parent: 'game-container',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [
    BootScene,
    TitleScene,
    ArrangementScene,
    GameScene,
    SettingsScene,
    KifuListScene,
    ReplayScene,
  ],
  render: {
    pixelArt: true,
    antialias: false,
  },
};

const game = new Phaser.Game(config);
(window as unknown as { game: Phaser.Game }).game = game;
