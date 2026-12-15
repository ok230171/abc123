import Phaser from 'phaser';
import { gameState } from '../GameState';
import { showTutorial } from '../utils/TutorialHelper';

export default class DismantleScene extends Phaser.Scene {
    private scoreText!: Phaser.GameObjects.Text;
    private centerContainer!: Phaser.GameObjects.Container;
    private bgImage!: Phaser.GameObjects.Image;

    constructor() {
        super('DismantleScene');
    }

    create() {
        const { width, height } = this.scale;
        
        // 背景画像
        this.bgImage = this.add.image(width / 2, height / 2, gameState.getBackgroundKey()).setDisplaySize(width, height);

        this.add.text(width / 2, 50, '今月のまとめ', {
            fontSize: '48px',
            fontFamily: 'Inter, sans-serif',
            color: '#ecf0f1',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        this.scoreText = this.add.text(width - 50, 50, `スコア: ${gameState.score}`, {
            fontSize: '32px',
            fontFamily: 'Inter, sans-serif',
            color: '#ecf0f1',
            fontStyle: 'bold'
        }).setOrigin(1, 0.5);

        this.centerContainer = this.add.container(width / 2, height / 2);

        this.buildUIBasedOnMode();

        // ターン進行（次へ）ボタン
        this.createNextTurnButton(width, height);

        // チュートリアル表示
        showTutorial(this, 'dismantle', 'すべての作業が終わったら『次のターンへ』ボタンを押して時間を進めよう！');
    }

    private buildUIBasedOnMode() {
        if (gameState.mode === '1turn') {
            this.buildSummaryUI();
        } else {
            if (gameState.currentTurn <= 2) {
                this.buildLandfillUI();
            } else {
                this.buildDismantleUI();
            }
        }
    }

    private buildSummaryUI() {
        const bg = this.add.graphics();
        bg.fillStyle(0x2c3e50, 0.85);
        bg.fillRoundedRect(-400, -200, 800, 400, 20);

        const title = this.add.text(0, -30, '今月の活動完了！', {
            fontSize: '40px',
            fontFamily: 'Inter, sans-serif',
            color: '#2ecc71',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        const desc = this.add.text(0, 50, 'ごみの分別・リサイクルお疲れ様でした！\n下の「結果発表へ」ボタンを押して結果を確認しましょう。', {
            fontSize: '26px',
            fontFamily: 'Inter, sans-serif',
            color: '#ecf0f1',
            align: 'center',
            lineSpacing: 12
        }).setOrigin(0.5);

        this.centerContainer.add([bg, title, desc]);
    }

    private buildLandfillUI() {
        const bg = this.add.graphics();
        bg.fillStyle(0x7f8c8d, 0.85);
        bg.fillRoundedRect(-400, -200, 800, 400, 20);

        const title = this.add.text(0, -120, '埋め立て・施設拡張', {
            fontSize: '36px',
            fontFamily: 'Inter, sans-serif',
            color: '#ffffff',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        const desc = this.add.text(0, -50, '「燃えないごみ」を使って埋め立て地を拡張します。', {
            fontSize: '24px',
            fontFamily: 'Inter, sans-serif',
            color: '#ecf0f1'
        }).setOrigin(0.5);

        const amount = gameState.inventory['trash_unburnable'] || 0;
        const info = this.add.text(0, 20, `燃えないごみの所持数: ${amount}`, {
            fontSize: '28px',
            fontFamily: 'Inter, sans-serif',
            color: amount > 0 ? '#2ecc71' : '#e74c3c',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        this.centerContainer.add([bg, title, desc, info]);

        if (amount > 0) {
            this.createActionButton('埋め立てる！', 0x27ae60, 0x2ecc71, () => {
                gameState.removeItem('trash_unburnable', 1);
                gameState.score += 20;
                this.showEffect('拡張進行！ スコア+20');
                this.updateScoreText();
                this.refreshCenterUI();
            });
        }
    }

    private buildDismantleUI() {
        const bg = this.add.graphics();
        bg.fillStyle(0x2980b9, 0.85);
        bg.fillRoundedRect(-400, -200, 800, 400, 20);

        const title = this.add.text(0, -120, '家電分解（レアメタル回収）', {
            fontSize: '36px',
            fontFamily: 'Inter, sans-serif',
            color: '#f1c40f',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        const desc = this.add.text(0, -50, '「家電ゴミ」を分解して「レアメタル」を取り出します。', {
            fontSize: '24px',
            fontFamily: 'Inter, sans-serif',
            color: '#ecf0f1'
        }).setOrigin(0.5);

        const amount = gameState.inventory['trash_appliance'] || 0;
        const info = this.add.text(0, 20, `家電ゴミの所持数: ${amount}`, {
            fontSize: '28px',
            fontFamily: 'Inter, sans-serif',
            color: amount > 0 ? '#2ecc71' : '#e74c3c',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        this.centerContainer.add([bg, title, desc, info]);

        if (amount > 0) {
            this.createActionButton('分解する！', 0xe67e22, 0xd35400, () => {
                gameState.removeItem('trash_appliance', 1);
                gameState.addItem('mat_rare_metal', 1);
                gameState.score += 50;
                this.showEffect('レアメタル獲得！ スコア+50');
                this.updateScoreText();
                this.refreshCenterUI();
            });
        }
    }

    private createActionButton(label: string, color: number, hoverColor: number, callback: () => void) {
        const btnContainer = this.add.container(0, 120);
        
        const btnBg = this.add.graphics();
        btnBg.fillStyle(color, 1);
        btnBg.fillRoundedRect(-150, -35, 300, 70, 35);
        
        const btnText = this.add.text(0, 0, label, {
            fontSize: '28px',
            fontFamily: 'Inter, sans-serif',
            color: '#ffffff',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        btnContainer.add([btnBg, btnText]);
        btnContainer.setSize(300, 70);
        btnContainer.setInteractive({ useHandCursor: true });

        btnContainer.on('pointerdown', callback);
        btnContainer.on('pointerover', () => {
            btnBg.clear();
            btnBg.fillStyle(hoverColor, 1);
            btnBg.fillRoundedRect(-150, -35, 300, 70, 35);
        });
        btnContainer.on('pointerout', () => {
            btnBg.clear();
            btnBg.fillStyle(color, 1);
            btnBg.fillRoundedRect(-150, -35, 300, 70, 35);
        });

        this.centerContainer.add(btnContainer);
    }

    private showEffect(text: string) {
        const effectText = this.add.text(this.scale.width / 2, this.scale.height / 2, text, {
            fontSize: '48px',
            fontFamily: 'Inter, sans-serif',
            color: '#f1c40f',
            fontStyle: 'bold',
            stroke: '#000000',
            strokeThickness: 6
        }).setOrigin(0.5).setDepth(100);

        this.tweens.add({
            targets: effectText,
            y: this.scale.height / 2 - 150,
            alpha: 0,
            duration: 1500,
            ease: 'Power2',
            onComplete: () => effectText.destroy()
        });
    }

    private refreshCenterUI() {
        this.centerContainer.removeAll(true);
        this.buildUIBasedOnMode();
    }

    private updateScoreText() {
        this.scoreText.setText(`スコア: ${gameState.score}`);
        const nextKey = gameState.getBackgroundKey();
        if (this.bgImage && this.bgImage.texture.key !== nextKey) {
            this.bgImage.setTexture(nextKey).setDisplaySize(this.scale.width, this.scale.height);
        }
    }

    private createNextTurnButton(width: number, height: number) {
        const maxTurn = gameState.mode === '1turn' ? 1 : 4;
        const isFinalTurn = gameState.currentTurn >= maxTurn;
        
        const label = isFinalTurn ? '結果発表へ' : '次の月へ進む';
        const color = isFinalTurn ? 0xe74c3c : 0x27ae60;

        const btn = this.add.container(width / 2, height - 100);
        
        const bg = this.add.graphics();
        bg.fillStyle(color, 1);
        bg.fillRoundedRect(-150, -40, 300, 80, 40);
        
        const text = this.add.text(0, 0, label, {
            fontSize: '28px',
            fontFamily: 'Inter, sans-serif',
            color: '#ffffff',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        btn.add([bg, text]);
        btn.setSize(300, 80);
        btn.setInteractive({ useHandCursor: true });

        btn.on('pointerdown', () => {
            gameState.currentTurn++;
            gameState.hasSortedThisTurn = false; // 次のターンは再度分別が必要
            if (gameState.currentTurn > maxTurn) {
                this.scene.start('ResultScene');
            } else {
                this.scene.start('MainScene');
            }
        });
    }
}
