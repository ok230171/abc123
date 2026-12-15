import Phaser from 'phaser';
import { gameState, type RequestData } from '../GameState';
import { ITEM_LIST } from '../MasterData';
import { showTutorial } from '../utils/TutorialHelper';

export default class DeliveryScene extends Phaser.Scene {
    private requests: RequestData[] = [];
    private boardContainer!: Phaser.GameObjects.Container;
    private modalContainer!: Phaser.GameObjects.Container;
    private scoreText!: Phaser.GameObjects.Text;
    private bgImage!: Phaser.GameObjects.Image;

    constructor() {
        super('DeliveryScene');
    }

    create() {
        const { width, height } = this.scale;
        
        // 背景画像
        this.bgImage = this.add.image(width / 2, height / 2, gameState.getBackgroundKey()).setDisplaySize(width, height);

        this.add.text(width / 2, 50, '掲示板・納品', {
            fontSize: '48px',
            fontFamily: 'Inter, sans-serif',
            color: '#ffffff',
            fontStyle: 'bold',
            stroke: '#2c3e50',
            strokeThickness: 6
        }).setOrigin(0.5);

        this.scoreText = this.add.text(width - 50, 50, `スコア: ${gameState.score}`, {
            fontSize: '32px',
            fontFamily: 'Inter, sans-serif',
            color: '#ffffff',
            fontStyle: 'bold',
            stroke: '#2c3e50',
            strokeThickness: 6
        }).setOrigin(1, 0.5);

        // 今ターンのリクエスト一覧を取得（ターン中は固定、全6種）
        this.requests = gameState.getRequestsForCurrentTurn();

        // 1. 掲示板領域 (中央)
        this.createBulletinBoard(width, height);

        // 2. モーダル領域 (最初は非表示)
        this.createModal(width, height);

        // メイン画面へ戻るボタン
        this.createBackButton(width, height);

        // キャラクターを追加
        this.add.image(150, height - 150, 'character_2').setScale(0.4).setOrigin(0.5);

        // チュートリアル表示
        showTutorial(this, 'delivery', 'ここでは、作ったリサイクル製品を納品（お届け）するよ！掲示板のおねがいに応えて、街をきれいにしよう！');
    }

    private createBulletinBoard(width: number, height: number) {
        this.boardContainer = this.add.container(width / 2, height / 2 + 30);

        // 掲示板ボード（画像）
        const bg = this.add.image(0, 0, 'bulletinboard').setDisplaySize(1500, 850);
        this.boardContainer.add(bg);

        const titleText = this.add.text(0, -360, '住民からのリクエスト', {
            fontSize: '36px',
            fontFamily: 'Inter, sans-serif',
            color: '#ffffff',
            fontStyle: 'bold'
        }).setOrigin(0.5);
        this.boardContainer.add(titleText);

        // リクエストリストの描画
        this.renderRequestList();
    }

    private renderRequestList() {
        // 既存のリストアイテムをクリア
        this.boardContainer.getAll().forEach((child, index) => {
            if (index > 1) child.destroy(); // 背景とタイトル以外削除
        });

        // 6つのアイテムを3列×2段のグリッドで配置
        const cols = 3;
        const cardWidth = 360;
        const cardHeight = 270;
        const spacingX = 410;
        const startX = -spacingX;
        const rowYPositions = [-130, 175];
        
        this.requests.forEach((req, index) => {
            const col = index % cols;
            const row = Math.floor(index / cols);
            const cardX = startX + col * spacingX;
            const cardY = rowYPositions[row] ?? 175;
            
            const itemBg = this.add.graphics();
            const color = req.delivered ? 0x95a5a6 : 0xecf0f1;
            itemBg.fillStyle(color, 1);
            itemBg.fillRoundedRect(cardX - cardWidth / 2, cardY - cardHeight / 2, cardWidth, cardHeight, 15);
            itemBg.lineStyle(4, req.delivered ? 0x7f8c8d : 0xbdc3c7);
            itemBg.strokeRoundedRect(cardX - cardWidth / 2, cardY - cardHeight / 2, cardWidth, cardHeight, 15);

            // 欲しいアイテムの画像
            const prodDef = ITEM_LIST.find(i => i.id === req.reqItemId);
            let icon: Phaser.GameObjects.Image | Phaser.GameObjects.Text;
            if (prodDef && prodDef.imageKey) {
                icon = this.add.image(cardX, cardY - 48, prodDef.imageKey).setScale(0.13);
            } else {
                icon = this.add.text(cardX, cardY - 48, 'ITEM', { fontSize: '28px', fontFamily: 'Inter, sans-serif', color: '#2c3e50', fontStyle: 'bold' }).setOrigin(0.5);
            }
            if (req.delivered) {
                icon.setAlpha(0.5);
            }

            const titleText = this.add.text(cardX, cardY + 45, req.title, {
                fontSize: '22px',
                fontFamily: 'Inter, sans-serif',
                color: '#2c3e50',
                fontStyle: 'bold',
                wordWrap: { width: cardWidth - 30 },
                align: 'center'
            }).setOrigin(0.5);

            const statusText = this.add.text(cardX, cardY + 95, req.delivered ? '【納品済み】' : `報酬: スコア +${req.score}`, {
                fontSize: '22px',
                fontFamily: 'Inter, sans-serif',
                color: req.delivered ? '#2c3e50' : '#e74c3c',
                fontStyle: 'bold'
            }).setOrigin(0.5);

            // クリック判定領域
            const hitArea = this.add.zone(cardX, cardY, cardWidth, cardHeight).setInteractive({ useHandCursor: !req.delivered });
            hitArea.on('pointerdown', () => {
                if (!req.delivered) {
                    this.showModal(req);
                }
            });
            
            hitArea.on('pointerover', () => {
                if (!req.delivered) {
                    itemBg.clear();
                    itemBg.fillStyle(0xf1c40f, 1);
                    itemBg.fillRoundedRect(cardX - cardWidth / 2, cardY - cardHeight / 2, cardWidth, cardHeight, 15);
                    itemBg.lineStyle(4, 0xf39c12);
                    itemBg.strokeRoundedRect(cardX - cardWidth / 2, cardY - cardHeight / 2, cardWidth, cardHeight, 15);
                }
            });
            
            hitArea.on('pointerout', () => {
                if (!req.delivered) {
                    itemBg.clear();
                    itemBg.fillStyle(color, 1);
                    itemBg.fillRoundedRect(cardX - cardWidth / 2, cardY - cardHeight / 2, cardWidth, cardHeight, 15);
                    itemBg.lineStyle(4, 0xbdc3c7);
                    itemBg.strokeRoundedRect(cardX - cardWidth / 2, cardY - cardHeight / 2, cardWidth, cardHeight, 15);
                }
            });

            this.boardContainer.add([itemBg, icon, titleText, statusText, hitArea]);
        });
    }

    private createModal(width: number, height: number) {
        this.modalContainer = this.add.container(width / 2, height / 2).setDepth(100).setAlpha(0);
        this.modalContainer.setVisible(false);

        // 背景オーバーレイ (クリックブロック用)
        const overlay = this.add.graphics();
        overlay.fillStyle(0x000000, 0.7);
        overlay.fillRect(-width / 2, -height / 2, width, height);
        overlay.setInteractive(new Phaser.Geom.Rectangle(-width/2, -height/2, width, height), Phaser.Geom.Rectangle.Contains);

        // モーダル背景
        const bg = this.add.graphics();
        bg.fillStyle(0x34495e, 1);
        bg.fillRoundedRect(-400, -300, 800, 600, 20);
        bg.lineStyle(8, 0x2c3e50);
        bg.strokeRoundedRect(-400, -300, 800, 600, 20);

        this.modalContainer.add([overlay, bg]);
    }

    private showModal(req: RequestData) {
        // 中身を再描画（背景とオーバーレイ以外をクリア）
        this.modalContainer.getAll().forEach((child, index) => {
            if (index > 1) child.destroy();
        });

        const prodDef = ITEM_LIST.find(i => i.id === req.reqItemId);
        const name = prodDef ? prodDef.name : req.reqItemId;

        const titleText = this.add.text(0, -220, '住民からのリクエスト', {
            fontSize: '36px',
            fontFamily: 'Inter, sans-serif',
            color: '#f1c40f',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        let icon: Phaser.GameObjects.Image | Phaser.GameObjects.Text;
        if (prodDef && prodDef.imageKey) {
            icon = this.add.image(0, -100, prodDef.imageKey).setScale(0.2);
        } else {
            icon = this.add.text(0, -100, 'ITEM', { fontSize: '48px', fontFamily: 'Inter, sans-serif', color: '#ffffff', fontStyle: 'bold' }).setOrigin(0.5);
        }

        const msgText = this.add.text(0, 20, `${name} を欲しがっています！\n報酬: スコア +${req.score}`, {
            fontSize: '32px',
            fontFamily: 'Inter, sans-serif',
            color: '#ecf0f1',
            align: 'center',
            lineSpacing: 10
        }).setOrigin(0.5);

        const playerAmount = gameState.inventory[req.reqItemId] || 0;
        const hasEnough = playerAmount >= req.reqAmount;

        const infoText = this.add.text(0, 100, `所持 ${playerAmount} / 要求 ${req.reqAmount}`, {
            fontSize: '32px',
            fontFamily: 'Inter, sans-serif',
            color: hasEnough ? '#2ecc71' : '#e74c3c',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        this.modalContainer.add([titleText, icon, msgText, infoText]);

        // 「あげる」ボタン
        if (hasEnough) {
            const btnGiveBg = this.add.graphics();
            btnGiveBg.fillStyle(0x27ae60, 1);
            btnGiveBg.fillRoundedRect(-320, 180, 300, 80, 40);
            
            const btnGiveText = this.add.text(-170, 220, 'あげる', {
                fontSize: '32px', fontFamily: 'Inter', color: '#fff', fontStyle: 'bold'
            }).setOrigin(0.5);
            
            const btnGiveZone = this.add.zone(-170, 220, 300, 80).setInteractive({ useHandCursor: true });
            btnGiveZone.on('pointerdown', () => this.handleDeliver(req));
            btnGiveZone.on('pointerover', () => { btnGiveBg.clear(); btnGiveBg.fillStyle(0x2ecc71, 1); btnGiveBg.fillRoundedRect(-320, 180, 300, 80, 40); });
            btnGiveZone.on('pointerout', () => { btnGiveBg.clear(); btnGiveBg.fillStyle(0x27ae60, 1); btnGiveBg.fillRoundedRect(-320, 180, 300, 80, 40); });

            this.modalContainer.add([btnGiveBg, btnGiveText, btnGiveZone]);
        }

        // 「あげない」ボタン
        const btnNoBg = this.add.graphics();
        btnNoBg.fillStyle(0x7f8c8d, 1);
        const noBtnX = hasEnough ? 20 : -150; 
        btnNoBg.fillRoundedRect(noBtnX, 180, 300, 80, 40);
        
        const btnNoText = this.add.text(noBtnX + 150, 220, 'あげない', {
            fontSize: '32px', fontFamily: 'Inter', color: '#fff', fontStyle: 'bold'
        }).setOrigin(0.5);
        
        const btnNoZone = this.add.zone(noBtnX + 150, 220, 300, 80).setInteractive({ useHandCursor: true });
        btnNoZone.on('pointerdown', () => this.hideModal());
        btnNoZone.on('pointerover', () => { btnNoBg.clear(); btnNoBg.fillStyle(0x95a5a6, 1); btnNoBg.fillRoundedRect(noBtnX, 180, 300, 80, 40); });
        btnNoZone.on('pointerout', () => { btnNoBg.clear(); btnNoBg.fillStyle(0x7f8c8d, 1); btnNoBg.fillRoundedRect(noBtnX, 180, 300, 80, 40); });

        this.modalContainer.add([btnNoBg, btnNoText, btnNoZone]);

        // モーダル表示アニメーション
        this.modalContainer.setVisible(true);
        this.tweens.add({
            targets: this.modalContainer,
            alpha: 1,
            scaleX: { from: 0.8, to: 1 },
            scaleY: { from: 0.8, to: 1 },
            ease: 'Back.easeOut',
            duration: 300
        });
    }

    private hideModal() {
        this.tweens.add({
            targets: this.modalContainer,
            alpha: 0,
            scaleX: 0.8,
            scaleY: 0.8,
            ease: 'Power2',
            duration: 200,
            onComplete: () => {
                this.modalContainer.setVisible(false);
            }
        });
    }

    private handleDeliver(req: RequestData) {
        // 製品消費
        gameState.removeItem(req.reqItemId, req.reqAmount);
        
        // スコア加算
        gameState.score += req.score;
        this.scoreText.setText(`スコア: ${gameState.score}`);
        this.updateBackground();

        // リクエスト更新
        req.delivered = true;

        this.hideModal();

        // エフェクト演出
        const { width, height } = this.scale;
        const effectText = this.add.text(width / 2, height / 2, '納品完了！', {
            fontSize: '80px',
            fontFamily: 'Inter, sans-serif',
            color: '#f1c40f',
            fontStyle: 'bold',
            stroke: '#000000',
            strokeThickness: 10
        }).setOrigin(0.5).setDepth(200);

        this.tweens.add({
            targets: effectText,
            y: height / 2 - 150,
            alpha: 0,
            duration: 1500,
            ease: 'Power2',
            onComplete: () => effectText.destroy()
        });

        // 画面更新
        this.renderRequestList();
    }

    private createBackButton(width: number, height: number) {
        const btn = this.add.container(width - 150, height - 60);
        
        const bg = this.add.graphics();
        bg.fillStyle(0x7f8c8d, 1);
        bg.fillRoundedRect(-100, -30, 200, 60, 30);
        
        const text = this.add.text(0, 0, 'メイン画面へ', {
            fontSize: '20px',
            fontFamily: 'Inter, sans-serif',
            color: '#ffffff',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        btn.add([bg, text]);
        btn.setSize(200, 60);
        btn.setInteractive({ useHandCursor: true });

        btn.on('pointerdown', () => {
            this.scene.start('MainScene');
        });
    }

    private updateBackground() {
        const nextKey = gameState.getBackgroundKey();
        if (this.bgImage && this.bgImage.texture.key !== nextKey) {
            this.bgImage.setTexture(nextKey).setDisplaySize(this.scale.width, this.scale.height);
        }
    }
}

