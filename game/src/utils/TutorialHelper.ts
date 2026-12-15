import Phaser from 'phaser';
import { gameState } from '../GameState';

export function showTutorial(scene: Phaser.Scene, tutorialId: string, text: string) {
    // 既にチュートリアルを見た場合は何もしない
    if (gameState.tutorials[tutorialId]) {
        return;
    }

    const { width, height } = scene.scale;
    const container = scene.add.container(0, 0).setDepth(10000); // 最前面に表示

    // 背景の半透明黒 (イベントブロック用)
    const bg = scene.add.graphics();
    bg.fillStyle(0x000000, 0.7);
    bg.fillRect(0, 0, width, height);
    
    // 背景をクリックしても裏のイベントが発火しないようにする
    const bgZone = scene.add.zone(width / 2, height / 2, width, height).setInteractive();
    
    // テキストウィンドウ
    const windowWidth = 800;
    const windowHeight = 250;
    const windowX = width / 2;
    const windowY = height / 2;

    const winBg = scene.add.graphics();
    winBg.fillStyle(0xffffff, 1);
    winBg.fillRoundedRect(windowX - windowWidth / 2, windowY - windowHeight / 2, windowWidth, windowHeight, 20);
    winBg.lineStyle(6, 0xf1c40f);
    winBg.strokeRoundedRect(windowX - windowWidth / 2, windowY - windowHeight / 2, windowWidth, windowHeight, 20);

    // キャラクター画像 (左側に配置)
    const character = scene.add.image(windowX - windowWidth / 2 - 50, windowY, 'character_1').setScale(0.5);

    // 説明文テキスト
    const message = scene.add.text(windowX + 50, windowY - 20, text, {
        fontSize: '28px',
        fontFamily: 'Inter, sans-serif',
        color: '#2c3e50',
        align: 'left',
        wordWrap: { width: windowWidth - 250, useAdvancedWrap: true },
        lineSpacing: 10
    }).setOrigin(0.5);

    // 閉じるボタン
    const btnWidth = 200;
    const btnHeight = 60;
    const btnX = windowX;
    const btnY = windowY + windowHeight / 2 - 20;

    const btnBg = scene.add.graphics();
    btnBg.fillStyle(0x3498db, 1);
    btnBg.fillRoundedRect(btnX - btnWidth / 2, btnY - btnHeight / 2, btnWidth, btnHeight, 15);

    const btnText = scene.add.text(btnX, btnY, 'わかった！', {
        fontSize: '24px',
        fontFamily: 'Inter, sans-serif',
        color: '#ffffff',
        fontStyle: 'bold'
    }).setOrigin(0.5);

    const btnZone = scene.add.zone(btnX, btnY, btnWidth, btnHeight).setInteractive({ useHandCursor: true });

    btnZone.on('pointerover', () => {
        btnBg.clear();
        btnBg.fillStyle(0x2980b9, 1);
        btnBg.fillRoundedRect(btnX - btnWidth / 2, btnY - btnHeight / 2, btnWidth, btnHeight, 15);
    });

    btnZone.on('pointerout', () => {
        btnBg.clear();
        btnBg.fillStyle(0x3498db, 1);
        btnBg.fillRoundedRect(btnX - btnWidth / 2, btnY - btnHeight / 2, btnWidth, btnHeight, 15);
    });

    btnZone.on('pointerdown', () => {
        gameState.tutorials[tutorialId] = true;
        
        // 閉じるアニメーション
        scene.tweens.add({
            targets: container,
            alpha: 0,
            duration: 300,
            onComplete: () => {
                container.destroy();
            }
        });
    });

    container.add([bg, bgZone, winBg, character, message, btnBg, btnText, btnZone]);
    
    // 開くアニメーション
    container.setAlpha(0);
    scene.tweens.add({
        targets: container,
        alpha: 1,
        duration: 300
    });
}
