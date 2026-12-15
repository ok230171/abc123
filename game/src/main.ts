import Phaser from 'phaser';
import './style.css';

import PreloadScene from './scenes/PreloadScene';
import TitleScene from './scenes/TitleScene';
import MainScene from './scenes/MainScene';
import MinigameScene from './scenes/MinigameScene';
import FactoryScene from './scenes/FactoryScene';
import DeliveryScene from './scenes/DeliveryScene';
import DismantleScene from './scenes/DismantleScene';
import ResultScene from './scenes/ResultScene';

const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    width: 1920,
    height: 1080,
    parent: 'game-container',
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { x: 0, y: 0 },
            debug: false
        }
    },
    scene: [
        PreloadScene,
        TitleScene,
        MainScene,
        MinigameScene,
        FactoryScene,
        DeliveryScene,
        DismantleScene,
        ResultScene
    ]
};

new Phaser.Game(config);
