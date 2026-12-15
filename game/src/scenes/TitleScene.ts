import Phaser from 'phaser';
import { gameState } from '../GameState';
import { showRankingModal } from '../utils/RankingModal';

export default class TitleScene extends Phaser.Scene {
    private nameInputEl: HTMLInputElement | null = null;
    private resizeListener: (() => void) | null = null;

    constructor() {
        super('TitleScene');
    }

    create() {
        const { width, height } = this.scale;
        
        // 背景画像
        this.add.image(width / 2, height / 2, gameState.getBackgroundKey()).setDisplaySize(width, height);

        // タイトルテキスト
        const titleText = this.add.text(width / 2, 200, '分別シミュレーションゲーム', { 
            fontSize: '64px', 
            fontFamily: 'Inter, sans-serif',
            color: '#ffffff',
            fontStyle: 'bold',
            stroke: '#2c3e50',
            strokeThickness: 8
        }).setOrigin(0.5);
        titleText.setShadow(3, 6, '#000000', 6, true, true);

        // キャラクター配置
        this.add.image(200, height - 200, 'character_1').setScale(0.5).setOrigin(0.5);
        this.add.image(width - 200, height - 200, 'character_2').setScale(0.5).setOrigin(0.5).setFlipX(true);

        // プレイヤー名入力パネル
        this.createNameInputSection(width / 2, 375);

        // モード選択ボタン
        this.createButton(width / 2, 540, '短め（1ヶ月）でスタート', 0xffffff, 0xf1c40f, '#2c3e50', '#d35400', () => {
            this.commitPlayerNameAndCleanup();
            gameState.reset('1turn');
            this.scene.start('MainScene');
        });

        this.createButton(width / 2, 650, 'じっくり（4ヶ月）でスタート', 0xffffff, 0xf1c40f, '#2c3e50', '#d35400', () => {
            this.commitPlayerNameAndCleanup();
            gameState.reset('4turn');
            this.scene.start('MainScene');
        });

        // ランキング表示ボタン
        this.createButton(width / 2, 780, 'ランキングを見る', 0x2c3e50, 0x34495e, '#f1c40f', '#ffffff', () => {
            if (this.nameInputEl) {
                gameState.setPlayerName(this.nameInputEl.value);
                this.nameInputEl.style.display = 'none';
            }
            showRankingModal(this, {
                initialMode: '1turn',
                onClose: () => {
                    if (this.nameInputEl) {
                        this.nameInputEl.style.display = 'block';
                        this.updateInputPosition();
                    }
                }
            });
        }, 420, 74);

        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            this.cleanupNameInput();
        });
        this.events.once(Phaser.Scenes.Events.DESTROY, () => {
            this.cleanupNameInput();
        });
    }

    private createNameInputSection(x: number, y: number) {
        const panelW = 560;
        const panelH = 140;

        const panel = this.add.container(x, y);
        const bg = this.add.graphics();
        bg.fillStyle(0x1e272e, 0.85);
        bg.fillRoundedRect(-panelW / 2, -panelH / 2, panelW, panelH, 20);
        bg.lineStyle(3, 0xf1c40f, 0.9);
        bg.strokeRoundedRect(-panelW / 2, -panelH / 2, panelW, panelH, 20);

        const label = this.add.text(0, -38, 'プレイヤー名を入力してね（最大12文字）', {
            fontSize: '22px',
            fontFamily: 'Inter, sans-serif',
            color: '#f1c40f',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        panel.add([bg, label]);

        // HTML input要素を生成してキャンバス上に重ねる（日本語IME入力対応）
        this.cleanupNameInput();

        const input = document.createElement('input');
        input.type = 'text';
        input.maxLength = 12;
        input.placeholder = '名前を入力（未入力で「ゲスト」）';
        input.value = gameState.playerName;
        input.style.position = 'fixed';
        input.style.zIndex = '100';
        input.style.boxSizing = 'border-box';
        input.style.textAlign = 'center';
        input.style.fontFamily = 'Inter, sans-serif';
        input.style.fontWeight = 'bold';
        input.style.color = '#2c3e50';
        input.style.backgroundColor = '#ffffff';
        input.style.border = '3px solid #bdc3c7';
        input.style.outline = 'none';
        input.style.transition = 'border-color 0.15s, box-shadow 0.15s';

        input.addEventListener('focus', () => {
            input.style.borderColor = '#f39c12';
            input.style.boxShadow = '0 0 10px rgba(241, 196, 15, 0.7)';
        });
        input.addEventListener('blur', () => {
            input.style.borderColor = '#bdc3c7';
            input.style.boxShadow = 'none';
            gameState.setPlayerName(input.value);
        });
        input.addEventListener('input', () => {
            gameState.setPlayerName(input.value);
        });

        document.body.appendChild(input);
        this.nameInputEl = input;

        this.updateInputPosition();

        this.resizeListener = () => this.updateInputPosition();
        window.addEventListener('resize', this.resizeListener);
        this.scale.on('resize', this.resizeListener);
    }

    private updateInputPosition() {
        if (!this.nameInputEl || !this.game.canvas) return;

        const rect = this.game.canvas.getBoundingClientRect();
        const scaleX = rect.width / this.scale.width;
        const scaleY = rect.height / this.scale.height;

        // ゲーム内座標での入力ボックス中心 (width / 2, 395), サイズ (480, 56)
        const gameX = this.scale.width / 2;
        const gameY = 395;
        const gameW = 480;
        const gameH = 56;

        const screenW = gameW * scaleX;
        const screenH = gameH * scaleY;
        const screenLeft = rect.left + (gameX - gameW / 2) * scaleX;
        const screenTop = rect.top + (gameY - gameH / 2) * scaleY;

        this.nameInputEl.style.left = `${screenLeft}px`;
        this.nameInputEl.style.top = `${screenTop}px`;
        this.nameInputEl.style.width = `${screenW}px`;
        this.nameInputEl.style.height = `${screenH}px`;
        this.nameInputEl.style.fontSize = `${Math.max(12, Math.round(24 * scaleY))}px`;
        this.nameInputEl.style.borderRadius = `${Math.round(12 * scaleY)}px`;
        this.nameInputEl.style.padding = `0 ${Math.round(12 * scaleX)}px`;
    }

    private commitPlayerNameAndCleanup() {
        if (this.nameInputEl) {
            gameState.setPlayerName(this.nameInputEl.value);
        }
        this.cleanupNameInput();
    }

    private cleanupNameInput() {
        if (this.resizeListener) {
            window.removeEventListener('resize', this.resizeListener);
            this.scale.off('resize', this.resizeListener);
            this.resizeListener = null;
        }
        if (this.nameInputEl) {
            this.nameInputEl.remove();
            this.nameInputEl = null;
        }
    }

    private createButton(
        x: number,
        y: number,
        text: string,
        fillColor: number,
        hoverFillColor: number,
        textColor: string,
        hoverTextColor: string,
        onClick: () => void,
        buttonWidth: number = 520,
        buttonHeight: number = 88
    ) {
        const container = this.add.container(x, y);

        // ボタンの背景（角丸）
        const bg = this.add.graphics();
        const drawBg = (isHover: boolean) => {
            bg.clear();
            bg.fillStyle(isHover ? hoverFillColor : fillColor, 1);
            bg.fillRoundedRect(-buttonWidth / 2, -buttonHeight / 2, buttonWidth, buttonHeight, 24);
            bg.lineStyle(3, isHover ? 0xf1c40f : 0xbdc3c7, 1);
            bg.strokeRoundedRect(-buttonWidth / 2, -buttonHeight / 2, buttonWidth, buttonHeight, 24);
        };
        drawBg(false);

        // ボタンテキスト
        const btnText = this.add.text(0, 0, text, {
            fontSize: '30px',
            fontFamily: 'Inter, sans-serif',
            color: textColor,
            fontStyle: 'bold'
        }).setOrigin(0.5);

        container.add([bg, btnText]);

        // インタラクティブ領域をコンテナと同じサイズに設定
        container.setSize(buttonWidth, buttonHeight);
        container.setInteractive({ useHandCursor: true });

        // ホバーエフェクト
        container.on('pointerover', () => {
            this.tweens.add({
                targets: container,
                scaleX: 1.05,
                scaleY: 1.05,
                duration: 100,
                ease: 'Power2'
            });
            drawBg(true);
            btnText.setColor(hoverTextColor);
        });

        container.on('pointerout', () => {
            this.tweens.add({
                targets: container,
                scaleX: 1,
                scaleY: 1,
                duration: 100,
                ease: 'Power2'
            });
            drawBg(false);
            btnText.setColor(textColor);
        });

        // クリックイベント
        container.on('pointerdown', () => {
            this.tweens.add({
                targets: container,
                scaleX: 0.95,
                scaleY: 0.95,
                duration: 50,
                yoyo: true,
                onComplete: onClick
            });
        });
    }
}
