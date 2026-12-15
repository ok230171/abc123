import Phaser from 'phaser';
import { gameState } from '../GameState';
import { TRASH_LIST } from '../MasterData';
import { showTutorial } from '../utils/TutorialHelper';

export default class MainScene extends Phaser.Scene {
    constructor() {
        super('MainScene');
    }

    create() {
        // 1. 背景の動的描画
        this.drawDynamicBackground();

        // 2. ヘッダーUI（ターン数表示、環境度メーター）
        this.drawHeaderUI();

        // 3. NPCイベントと差し入れ
        this.handleNPCEvent();

        // 4. アクションボタン（各フェーズへの移動）
        this.createActionButtons();

        // 5. チュートリアル表示
        showTutorial(this, 'main', 'ここから『ゴミ分別』や『リサイクル工場』に移動できるよ。まずは『ゴミ分別』から始めよう！');
    }

    private drawDynamicBackground() {
        const { width, height } = this.scale;
        
        // 1. 背景画像の追加
        const bg = this.add.image(width / 2, height / 2, gameState.getBackgroundKey()).setDisplaySize(width, height);
        
        // 2. スコアによる色の計算 (モードに応じた目標最大スコアを基準)
        // 0 = 淀んだ空気 (暗く赤茶色っぽい), maxTargetScore = クリアな空気 (元の色)
        const maxScore = gameState.getMaxTargetScore();
        const score = Phaser.Math.Clamp(gameState.score, 0, maxScore);
        
        const ratio = score / maxScore;
        const r = Math.floor(150 + (105 * ratio));
        const g = Math.floor(150 + (105 * ratio));
        const b = Math.floor(150 + (105 * ratio));
        bg.setTint(Phaser.Display.Color.GetColor(r, g, b));
    }

    private drawHeaderUI() {
        const { width } = this.scale;
        
        // ヘッダー背景
        const headerBg = this.add.graphics();
        headerBg.fillStyle(0x000000, 0.5);
        headerBg.fillRect(0, 0, width, 80);

        // 月の表示（じっくりモード時のみ表示、短めモード時は非表示）とプレイヤー名表示
        if (gameState.mode === '4turn') {
            this.add.text(30, 40, `${gameState.currentTurn}月目 / 全4ヶ月`, {
                fontSize: '32px',
                fontFamily: 'Inter, sans-serif',
                color: '#ffffff',
                fontStyle: 'bold'
            }).setOrigin(0, 0.5);

            this.add.text(320, 40, `プレイヤー: ${gameState.getDisplayPlayerName()}`, {
                fontSize: '26px',
                fontFamily: 'Inter, sans-serif',
                color: '#f1c40f',
                fontStyle: 'bold'
            }).setOrigin(0, 0.5);
        } else {
            this.add.text(30, 40, `プレイヤー: ${gameState.getDisplayPlayerName()}`, {
                fontSize: '28px',
                fontFamily: 'Inter, sans-serif',
                color: '#f1c40f',
                fontStyle: 'bold'
            }).setOrigin(0, 0.5);
        }

        // スコア表示
        this.add.text(width - 450, 40, `スコア: ${gameState.score}`, {
            fontSize: '28px',
            fontFamily: 'Inter, sans-serif',
            color: '#ffffff',
            fontStyle: 'bold'
        }).setOrigin(1, 0.5);

        const barWidth = 300;
        const barHeight = 24;
        const barX = width - 420;
        const barY = 40 - barHeight / 2;

        const meterBg = this.add.graphics();
        meterBg.fillStyle(0x333333, 1);
        meterBg.fillRoundedRect(barX, barY, barWidth, barHeight, 12);
        meterBg.lineStyle(2, 0xffffff);
        meterBg.strokeRoundedRect(barX, barY, barWidth, barHeight, 12);

        const maxScore = gameState.getMaxTargetScore();
        const score = Phaser.Math.Clamp(gameState.score, 0, maxScore);
        const fillRatio = score / maxScore;
        
        const meterFill = this.add.graphics();
        if (fillRatio > 0) {
            let fillColor = 0xe74c3c; // 赤 (低)
            if (fillRatio > 0.4) fillColor = 0xf1c40f; // 黄 (中)
            if (fillRatio > 0.7) fillColor = 0x2ecc71; // 緑 (高)

            meterFill.fillStyle(fillColor, 1);
            meterFill.fillRoundedRect(barX, barY, barWidth * fillRatio, barHeight, 12);
        }
    }

    private handleNPCEvent() {
        const { width, height } = this.scale;
        
        // NPCのグラフィック（仮のアイコン）
        const npcX = width - 150;
        const npcY = height - 150;
        
        // キャラクター画像を表示
        this.add.image(npcX, npcY + 50, 'character_1').setScale(0.4).setOrigin(0.5);

        // 吹き出し
        const bubbleX = npcX - 250;
        const bubbleY = npcY - 200;
        const bubble = this.add.graphics();
        bubble.fillStyle(0xffffff, 1);
        bubble.fillRoundedRect(bubbleX - 200, bubbleY - 60, 400, 120, 16);
        // しっぽ (右下のキャラクターを向く)
        bubble.fillTriangle(bubbleX + 150, bubbleY + 60, bubbleX + 180, bubbleY + 60, bubbleX + 180, bubbleY + 120);

        // ターンの最初の1回だけ抽選・メッセージ決定を行う
        if (gameState.npcEventTurn !== gameState.currentTurn) {
            let message = '今月も分別を\n頑張りましょう！';

            if (gameState.score >= 50 && Phaser.Math.Between(0, 100) < 50) {
                const gift = TRASH_LIST.find(t => t.category === 'resource');
                if (gift) {
                    gameState.addItem(gift.id, 1);
                    message = `街が綺麗になったお礼です！\n【${gift.name}】を1つ\n持ってきました！`;
                }
            } else if (gameState.score < 20) {
                message = '最近、街にゴミが\n増えてきた気がします...';
            }

            gameState.currentNpcMessage = message;
            gameState.npcEventTurn = gameState.currentTurn;
        }

        this.add.text(bubbleX, bubbleY, gameState.currentNpcMessage, {
            fontSize: '24px',
            fontFamily: 'Inter, sans-serif',
            color: '#2c3e50',
            align: 'center',
            lineSpacing: 8
        }).setOrigin(0.5);
    }

    private createActionButtons() {
        const { width, height } = this.scale;

        const createBtn = (
            x: number,
            y: number,
            btnWidth: number,
            btnHeight: number,
            radius: number,
            label: string,
            subLabel: string | null,
            color: number,
            hoverColor: number,
            isDisabled: boolean,
            callback: () => void
        ) => {
            const container = this.add.container(x, y);
            const bgColor = isDisabled ? 0x636e72 : color;

            // ドロップシャドウ
            const shadow = this.add.graphics();
            shadow.fillStyle(0x000000, isDisabled ? 0.25 : 0.4);
            shadow.fillRoundedRect(-btnWidth / 2 + 4, -btnHeight / 2 + 8, btnWidth, btnHeight, radius);

            const bg = this.add.graphics();
            const drawBg = (fillColor: number, borderColor: number, borderAlpha: number) => {
                bg.clear();
                bg.fillStyle(fillColor, isDisabled ? 0.88 : 0.96);
                bg.fillRoundedRect(-btnWidth / 2, -btnHeight / 2, btnWidth, btnHeight, radius);
                bg.lineStyle(4, borderColor, borderAlpha);
                bg.strokeRoundedRect(-btnWidth / 2, -btnHeight / 2, btnWidth, btnHeight, radius);
            };
            drawBg(bgColor, isDisabled ? 0xb2bec3 : 0xffffff, isDisabled ? 0.6 : 0.95);

            const titleY = subLabel ? -18 : 0;
            const text = this.add.text(0, titleY, label, {
                fontSize: subLabel ? '40px' : '36px',
                fontFamily: 'Inter, sans-serif',
                color: isDisabled ? '#dfe6e9' : '#ffffff',
                fontStyle: 'bold',
                stroke: '#000000',
                strokeThickness: isDisabled ? 2 : 4
            }).setOrigin(0.5);

            const children: Phaser.GameObjects.GameObject[] = [shadow, bg, text];

            if (subLabel) {
                const subText = this.add.text(0, 32, subLabel, {
                    fontSize: '21px',
                    fontFamily: 'Inter, sans-serif',
                    color: isDisabled ? '#cfd8dc' : '#fef9e7',
                    fontStyle: 'bold'
                }).setOrigin(0.5);
                children.push(subText);
            }

            container.add(children);
            container.setSize(btnWidth, btnHeight);

            if (!isDisabled) {
                container.setInteractive({ useHandCursor: true });

                container.on('pointerover', () => {
                    drawBg(hoverColor, 0xf1c40f, 1);
                    this.tweens.add({ targets: container, scaleX: 1.05, scaleY: 1.05, duration: 100, ease: 'Power2' });
                });

                container.on('pointerout', () => {
                    drawBg(color, 0xffffff, 0.95);
                    this.tweens.add({ targets: container, scaleX: 1, scaleY: 1, duration: 100, ease: 'Power2' });
                });

                container.on('pointerdown', () => {
                    this.tweens.add({
                        targets: container,
                        scaleX: 0.96,
                        scaleY: 0.96,
                        duration: 60,
                        yoyo: true,
                        onComplete: callback
                    });
                });
            }
        };

        // 画面中央に大きく配置
        const centerX = width / 2;
        const mainBtnY = height / 2 - 60;
        const mainBtnW = 420;
        const mainBtnH = 160;
        const mainBtnGap = 460;

        const hasSorted = gameState.hasSortedThisTurn;

        createBtn(
            centerX - mainBtnGap,
            mainBtnY,
            mainBtnW,
            mainBtnH,
            28,
            '分別をする',
            hasSorted ? '今月の分別は完了！' : 'ごみを分けて資源を集めよう',
            0x27ae60,
            0x2ecc71,
            hasSorted,
            () => {
                this.scene.start('MinigameScene');
            }
        );

        createBtn(
            centerX,
            mainBtnY,
            mainBtnW,
            mainBtnH,
            28,
            'リサイクル工場',
            hasSorted ? '発電・製品づくりをする' : 'まずは分別をしよう',
            0xc0392b,
            0xe74c3c,
            !hasSorted,
            () => {
                this.scene.start('FactoryScene');
            }
        );

        createBtn(
            centerX + mainBtnGap,
            mainBtnY,
            mainBtnW,
            mainBtnH,
            28,
            '納品・掲示板',
            hasSorted ? '依頼された製品を届ける' : 'まずは分別をしよう',
            0x2980b9,
            0x3498db,
            !hasSorted,
            () => {
                this.scene.start('DeliveryScene');
            }
        );

        // ターン終了（直接次の月または結果発表へ進む）
        const maxTurn = gameState.mode === '1turn' ? 1 : 4;
        const isFinalTurn = gameState.currentTurn >= maxTurn;
        const endTurnLabel = isFinalTurn ? '結果発表へ' : '次の月へ進む';

        createBtn(
            centerX,
            mainBtnY + 185,
            500,
            100,
            50,
            endTurnLabel,
            null,
            0x8e44ad,
            0x9b59b6,
            !hasSorted,
            () => {
                gameState.currentTurn++;
                gameState.hasSortedThisTurn = false;
                if (gameState.currentTurn > maxTurn) {
                    this.scene.start('ResultScene');
                } else {
                    this.scene.start('MainScene');
                }
            }
        );
    }
}
