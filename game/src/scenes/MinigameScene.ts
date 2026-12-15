import Phaser from 'phaser';
import { TRASH_LIST } from '../MasterData';
import { gameState } from '../GameState';
import { showTutorial } from '../utils/TutorialHelper';

export default class MinigameScene extends Phaser.Scene {
    private remainingTrash: number = 0;
    private trashcans: Map<number, { body: Phaser.GameObjects.Image, lid: Phaser.GameObjects.Image }> = new Map();
    private hintWindow!: Phaser.GameObjects.Container;
    private hintWindowText!: Phaser.GameObjects.Text;
    private dragLabelContainer!: Phaser.GameObjects.Container;
    private dragLabelText!: Phaser.GameObjects.Text;
    private trashItems: Phaser.GameObjects.Image[] = [];
    private trashcanData: Map<string, { id: number, x: number, y: number }> = new Map();
    private isAutoSorting: boolean = false;
    private isCompleted: boolean = false;
    private tipsImg!: Phaser.GameObjects.Image;
    private hintGuideContainer?: Phaser.GameObjects.Container;
    private bgImage!: Phaser.GameObjects.Image;

    constructor() {
        super('MinigameScene');
    }

    create() {
        const { width, height } = this.scale;
        
        // 状態のリセット
        this.remainingTrash = 0;
        this.trashcans.clear();
        this.trashItems = [];
        this.trashcanData.clear();
        this.isAutoSorting = false;
        this.isCompleted = false;

        // 背景画像と半透明オーバーレイ
        this.bgImage = this.add.image(width / 2, height / 2, gameState.getBackgroundKey()).setDisplaySize(width, height);
        const overlay = this.add.graphics();
        overlay.fillStyle(0x000000, 0.5); // 半透明の黒
        overlay.fillRect(0, 0, width, height);
        this.add.text(width / 2, 80, 'ゴミを対応する箱にドラッグ＆ドロップで仕分けてください！', { 
            fontSize: '36px', 
            fontFamily: 'Inter, sans-serif',
            color: '#ffffff',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        // ゴミ箱とヒントの生成
        this.createTrashcans();
        this.createHintWindow();
        this.createDragLabel();

        // 中央にゴミを生成
        this.generateTrash();

        // デバッグ用自動分別ボタン（既存UI位置は変更せず右上隅に配置）
        this.createDebugButton();

        // チュートリアル表示
        showTutorial(this, 'minigame', 'ゴミの分別ゲームだよ！上から降ってくるゴミをドラッグして、正しい箱に入れてね。右下の『？』にゴミを持っていくとヒントが見られるよ！');
    }

    private createTrashcans() {
        const { width, height } = this.scale;
        
        const categories = [
            { id: 1, category: 'burnable', name: '燃えるごみ' },
            { id: 2, category: 'unburnable', name: '燃えないごみ' },
            { id: 3, category: 'resource', name: '資源ごみ' },
            { id: 4, category: 'plastic', name: 'プラスチック' },
            { id: 5, category: 'bulky', name: '粗大ごみ' },
            { id: 6, category: 'danger', name: '危険ゴミ' },
            { id: 7, category: 'appliance', name: '家電ゴミ' }
        ];

        const topY = 200;
        const bottomY = height - 180;
        const spacingX = width / 5;

        // 上段4枠
        for (let i = 0; i < 4; i++) {
            const x = spacingX * (i + 1);
            this.setupTrashcan(categories[i], x, topY);
        }
        
        // 下段4枠 (3枠はゴミ箱、1枠はヒント)
        for (let i = 4; i < 7; i++) {
            const x = spacingX * (i - 3);
            this.setupTrashcan(categories[i], x, bottomY);
        }

        // 8枠目のヒントグリッド
        const hintX = spacingX * 4;
        this.setupHintGrid(hintX, bottomY);
    }

    private setupTrashcan(data: { id: number, category: string, name: string }, x: number, y: number) {
        // デバッグ用および逆引き用データ保存
        this.trashcanData.set(data.category, { id: data.id, x, y });

        // DropZone作成 (少し大きく)
        const zone = this.add.zone(x, y, 300, 350).setRectangleDropZone(300, 350);
        zone.setData('trashcanId', data.id);
        zone.setData('category', data.category);

        const scale = 0.28;

        // 蓋（奥）- 高さを統一
        const lid = this.add.image(x, y, `trashcan_lid_${data.id}`);
        lid.setScale(scale);
        lid.setData('startY', y);
        
        // 本体（手前）
        const body = this.add.image(x, y, `trashcan_${data.id}`);
        body.setScale(scale);

        this.trashcans.set(data.id, { body, lid });

        // ヒントUI（半透明パネル＋テキスト）
        // ゴミ箱にかぶせて表示し、常にゴミより手前に来るようにDepthを設定
        const labelBg = this.add.graphics();
        labelBg.fillStyle(0x000000, 0.7);
        labelBg.fillRoundedRect(x - 90, y + 40, 180, 45, 10);
        labelBg.setDepth(50);

        this.add.text(x, y + 63, data.name, {
            fontSize: '24px',
            fontFamily: 'Inter, sans-serif',
            color: '#ffffff',
            fontStyle: 'bold'
        }).setOrigin(0.5).setDepth(50);
    }

    private setupHintGrid(x: number, y: number) {
        const zone = this.add.zone(x, y, 300, 350).setRectangleDropZone(300, 350);
        zone.setData('isHintGrid', true);

        // ヒント用のUI画像を表示
        this.tipsImg = this.add.image(x, y, 'tips');
        this.tipsImg.setScale(0.28); // 他のゴミ箱と同じくらいのスケールに調整（必要に応じて変更）
    }

    private highlightHintGrid() {
        if (!this.tipsImg || !this.tipsImg.active) return;

        // 「？」アイコンを跳ねさせて強調
        this.tweens.killTweensOf(this.tipsImg);
        this.tipsImg.setScale(0.28);
        this.tweens.add({
            targets: this.tipsImg,
            scaleX: 0.35,
            scaleY: 0.35,
            yoyo: true,
            repeat: 3,
            duration: 180,
            ease: 'Sine.easeInOut'
        });

        // 既存の吹き出しがあれば削除
        if (this.hintGuideContainer && this.hintGuideContainer.active) {
            this.hintGuideContainer.destroy();
        }

        const bx = this.tipsImg.x;
        const by = this.tipsImg.y - 160;
        const guide = this.add.container(bx, by).setDepth(150);

        const bg = this.add.graphics();
        bg.fillStyle(0xf1c40f, 1);
        bg.fillRoundedRect(-190, -40, 380, 70, 16);
        bg.fillTriangle(-15, 30, 15, 30, 0, 50);
        bg.lineStyle(3, 0xffffff, 1);
        bg.strokeRoundedRect(-190, -40, 380, 70, 16);

        const txt = this.add.text(0, -5, '迷ったらココへ重ねてね！', {
            fontSize: '24px',
            fontFamily: 'Inter, sans-serif',
            color: '#2c3e50',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        guide.add([bg, txt]);
        this.hintGuideContainer = guide;

        this.tweens.add({
            targets: guide,
            y: by - 12,
            yoyo: true,
            repeat: 3,
            duration: 350,
            ease: 'Sine.easeInOut',
            onComplete: () => {
                if (!guide.active) return;
                this.tweens.add({
                    targets: guide,
                    alpha: 0,
                    duration: 400,
                    onComplete: () => {
                        if (guide.active) guide.destroy();
                    }
                });
            }
        });
    }

    private createHintWindow() {
        const { width, height } = this.scale;
        this.hintWindow = this.add.container(width / 2, height / 2).setAlpha(0).setDepth(100);

        const bg = this.add.graphics();
        bg.fillStyle(0x000000, 0.9);
        bg.fillRoundedRect(-350, -150, 700, 300, 16);
        bg.lineStyle(4, 0xf1c40f);
        bg.strokeRoundedRect(-350, -150, 700, 300, 16);

        this.hintWindowText = this.add.text(0, 0, 'これは仮文章です、ここにヒントと説明が表示されます', {
            fontSize: '32px',
            fontFamily: 'Inter, sans-serif',
            color: '#ffffff',
            align: 'center',
            wordWrap: { width: 600, useAdvancedWrap: true },
            lineSpacing: 10
        }).setOrigin(0.5);

        this.hintWindow.add([bg, this.hintWindowText]);
    }

    private createDragLabel() {
        // ドロップ時に他のオブジェクトの背面に回らないよう、最も高いDepthを指定
        this.dragLabelContainer = this.add.container(0, 0).setAlpha(0).setDepth(9999);

        const bg = this.add.graphics();
        bg.fillStyle(0x000000, 0.7);
        bg.fillRoundedRect(-150, -25, 300, 50, 10);

        this.dragLabelText = this.add.text(0, 0, '', {
            fontSize: '20px',
            fontFamily: 'Inter, sans-serif',
            color: '#ffffff',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        this.dragLabelContainer.add([bg, this.dragLabelText]);
    }

    private generateTrash() {
        const { width, height } = this.scale;
        const minCount = Math.max(10, TRASH_LIST.length); // 少なくとも全種類が出るようにする
        const count = Phaser.Math.Between(minCount, minCount + 3);
        this.remainingTrash = count;

        // 必ず全種類を1つずつ入れる
        let trashPool = [...TRASH_LIST];

        // 残りをランダムに追加
        while (trashPool.length < count) {
            trashPool.push(Phaser.Math.RND.pick(TRASH_LIST));
        }

        // 生成順をシャッフル
        Phaser.Utils.Array.Shuffle(trashPool);

        const placedPositions: {x: number, y: number}[] = [];
        const minDistance = 120; // 最小の距離(ピクセル)

        for (let i = 0; i < count; i++) {
            const trashDef = trashPool[i];
            
            // ゴミが重なりすぎないよう、配置候補を何度か探し、一番マシな場所に置く
            let bestX = width / 2;
            let bestY = height / 2;
            let maxMinDist = -1;

            for (let attempt = 0; attempt < 50; attempt++) {
                const x = Phaser.Math.Between(width / 2 - 700, width / 2 + 700);
                const y = Phaser.Math.Between(height / 2 - 120, height / 2 + 120);
                
                let currentMinDist = Infinity;
                for (const pos of placedPositions) {
                    const dist = Phaser.Math.Distance.Between(x, y, pos.x, pos.y);
                    if (dist < currentMinDist) {
                        currentMinDist = dist;
                    }
                }
                
                // 他のオブジェクトがない場合、もしくは十分に離れている場合は即採用
                if (placedPositions.length === 0 || currentMinDist >= minDistance) {
                    bestX = x;
                    bestY = y;
                    break;
                }
                
                // 条件を満たせなかった場合でも、一番マシ（距離が遠い）場所を記録しておく
                if (currentMinDist > maxMinDist) {
                    maxMinDist = currentMinDist;
                    bestX = x;
                    bestY = y;
                }
            }

            placedPositions.push({ x: bestX, y: bestY });

            const trashImg = this.add.image(bestX, bestY, trashDef.imageKey);
            
            // ゴミのサイズを調整
            if (trashDef.imageKey === 'Non-burnable-waste_1') {
                trashImg.setScale(0.35); // 元画像が小さいためさらに大きく
            } else {
                trashImg.setScale(0.16); // 全体的にさらに大きく
            }

            trashImg.setInteractive({ draggable: true });
            
            trashImg.setData('category', trashDef.category);
            trashImg.setData('id', trashDef.id);
            trashImg.setData('imageName', trashDef.name); // ドラッグ時表示用
            trashImg.setData('hint', trashDef.hint || 'ヒントがありません');
            trashImg.setData('originalX', bestX);
            trashImg.setData('originalY', bestY);

            this.input.setDraggable(trashImg);
            this.trashItems.push(trashImg);
        }

        this.input.on('dragstart', (_pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Image) => {
            this.children.bringToTop(gameObject);
            gameObject.setTint(0xdddddd);
            gameObject.setData('hintLoggedThisDrag', false);
            
            this.dragLabelText.setText(gameObject.getData('imageName'));
            this.dragLabelContainer.setPosition(gameObject.x, gameObject.y - 100);
            this.dragLabelContainer.setAlpha(1);
        });

        this.input.on('drag', (_pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Image, dragX: number, dragY: number) => {
            gameObject.x = dragX;
            gameObject.y = dragY;
            this.dragLabelContainer.setPosition(dragX, dragY - 100);
        });

        this.input.on('dragenter', (_pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Image, dropZone: Phaser.GameObjects.Zone) => {
            if (dropZone.getData('isHintGrid')) {
                this.hintWindowText.setText(gameObject.getData('hint') || 'ヒントがありません');
                this.hintWindow.setDepth(9999);
                this.children.bringToTop(this.hintWindow);
                this.hintWindow.setAlpha(1);

                if (!gameObject.getData('hintLoggedThisDrag')) {
                    gameObject.setData('hintLoggedThisDrag', true);
                    const trashId = gameObject.getData('id');
                    if (trashId) {
                        gameState.recordHintViewed(trashId);
                    }
                }
                return;
            }

            const tId = dropZone.getData('trashcanId');
            const can = this.trashcans.get(tId);
            if (can) {
                this.tweens.add({
                    targets: can.lid,
                    y: can.lid.y - 80, // スケールが大きくなったので開く幅も広げる
                    rotation: -0.2,
                    duration: 150,
                    ease: 'Power2'
                });
            }
        });

        this.input.on('dragleave', (_pointer: Phaser.Input.Pointer, _gameObject: Phaser.GameObjects.Image, dropZone: Phaser.GameObjects.Zone) => {
            if (dropZone.getData('isHintGrid')) {
                this.hintWindow.setAlpha(0);
                return;
            }

            const tId = dropZone.getData('trashcanId');
            const can = this.trashcans.get(tId);
            if (can) {
                this.tweens.add({
                    targets: can.lid,
                    y: can.lid.getData('startY') || can.lid.y + 80, // 初期位置へ
                    rotation: 0,
                    duration: 150,
                    ease: 'Power2'
                });
            }
        });

        this.input.on('drop', (_pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Image, dropZone: Phaser.GameObjects.Zone) => {
            this.dragLabelContainer.setAlpha(0);
            if (dropZone.getData('isHintGrid')) {
                // ヒントゾーンにドロップされた場合は元の位置に戻す
                gameObject.clearTint();
                this.tweens.add({
                    targets: gameObject,
                    x: gameObject.getData('originalX'),
                    y: gameObject.getData('originalY'),
                    duration: 300,
                    ease: 'Back.easeOut'
                });
                
                this.hintWindow.setAlpha(0);
                return;
            }

            const targetCategory = dropZone.getData('category');
            const itemCategory = gameObject.getData('category');
            const tId = dropZone.getData('trashcanId');
            const can = this.trashcans.get(tId);
            
            if (can) {
                this.tweens.add({
                    targets: can.lid,
                    y: can.lid.getData('startY') || can.lid.y + 80,
                    rotation: 0,
                    duration: 150,
                    ease: 'Power2'
                });
            }

            gameObject.clearTint();

            if (targetCategory === itemCategory) {
                gameState.recordCorrectSort();
                gameState.addItem(gameObject.getData('id'), 5);
                gameState.score += 10;
                this.updateBackground();
                
                this.tweens.add({
                    targets: gameObject,
                    x: dropZone.x,
                    y: dropZone.y,
                    scaleX: 0,
                    scaleY: 0,
                    alpha: 0,
                    duration: 200,
                    ease: 'Power2',
                    onComplete: () => {
                        const idx = this.trashItems.indexOf(gameObject);
                        if (idx !== -1) {
                            this.trashItems.splice(idx, 1);
                        }
                        gameObject.destroy();
                        this.remainingTrash--;
                        this.checkCompletion();
                    }
                });

                const trashId = gameObject.getData('id');
                const trashDef = TRASH_LIST.find(t => t.id === trashId);
                const itemName = trashDef ? trashDef.name : 'アイテム';

                const circle = this.add.text(dropZone.x, dropZone.y - 150, `${itemName} +5`, { 
                    fontSize: '48px', 
                    fontFamily: 'Inter, sans-serif',
                    color: '#f1c40f',
                    stroke: '#000000',
                    strokeThickness: 8,
                    fontStyle: 'bold',
                    align: 'center'
                }).setOrigin(0.5);
                this.tweens.add({ targets: circle, y: circle.y - 60, alpha: 0, duration: 1000, onComplete: () => circle.destroy() });

            } else {
                gameState.score -= 5;
                this.updateBackground();
                const mistakeId = gameObject.getData('id');
                if (mistakeId) {
                    gameState.recordMistake(mistakeId);
                }
                const itemMistakes = (gameObject.getData('mistakeCount') || 0) + 1;
                gameObject.setData('mistakeCount', itemMistakes);
                const totalIdMistakes = mistakeId ? (gameState.sortingStats.mistakesByTrashId[mistakeId] || 0) : 0;

                if (itemMistakes >= 2 || totalIdMistakes >= 2) {
                    this.highlightHintGrid();
                }
                
                this.tweens.add({
                    targets: gameObject,
                    x: gameObject.getData('originalX'),
                    y: gameObject.getData('originalY'),
                    duration: 300,
                    ease: 'Back.easeOut'
                });

                const cross = this.add.text(dropZone.x, dropZone.y - 150, '×', { fontSize: '110px', color: '#ff0000', fontStyle: 'bold' }).setOrigin(0.5);
                this.tweens.add({ targets: cross, y: cross.y - 60, alpha: 0, duration: 600, onComplete: () => cross.destroy() });
            }
        });

        this.input.on('dragend', (_pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Image, dropped: boolean) => {
            this.dragLabelContainer.setAlpha(0);
            if (!dropped) {
                gameObject.clearTint();
                this.tweens.add({
                    targets: gameObject,
                    x: gameObject.getData('originalX'),
                    y: gameObject.getData('originalY'),
                    duration: 300,
                    ease: 'Back.easeOut'
                });
            }
        });
    }

    private checkCompletion() {
        if (this.remainingTrash <= 0 && !this.isCompleted) {
            this.isCompleted = true;
            const { width, height } = this.scale;
            const clearText = this.add.text(width / 2, height / 2, '分別完了！', { 
                fontSize: '96px', 
                fontFamily: 'Inter, sans-serif',
                color: '#f1c40f',
                stroke: '#000000',
                strokeThickness: 8
            }).setOrigin(0.5).setAlpha(0).setScale(0.5);
            
            this.tweens.add({
                targets: clearText,
                alpha: 1,
                scaleX: 1,
                scaleY: 1,
                duration: 500,
                ease: 'Back.easeOut',
                onComplete: () => {
                    this.time.delayedCall(1500, () => {
                        gameState.hasSortedThisTurn = true;
                        this.scene.start('MainScene');
                    });
                }
            });
        }
    }

    private createDebugButton() {
        const { width } = this.scale;
        const btnX = width - 150;
        const btnY = 55;
        const btnWidth = 200;
        const btnHeight = 44;

        const container = this.add.container(btnX, btnY).setDepth(200);

        const bg = this.add.graphics();
        const drawBtnBg = (hover: boolean) => {
            bg.clear();
            bg.fillStyle(hover ? 0x9b59b6 : 0x8e44ad, 0.9);
            bg.fillRoundedRect(-btnWidth / 2, -btnHeight / 2, btnWidth, btnHeight, 8);
            bg.lineStyle(2, hover ? 0xffffff : 0xf1c40f, 1);
            bg.strokeRoundedRect(-btnWidth / 2, -btnHeight / 2, btnWidth, btnHeight, 8);
        };
        drawBtnBg(false);

        const text = this.add.text(0, 0, '自動分別 [DEBUG]', {
            fontSize: '18px',
            fontFamily: 'Inter, sans-serif',
            color: '#ffffff',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        const hitZone = this.add.zone(0, 0, btnWidth, btnHeight).setInteractive({ useHandCursor: true });
        
        hitZone.on('pointerover', () => drawBtnBg(true));
        hitZone.on('pointerout', () => drawBtnBg(false));

        hitZone.on('pointerdown', () => {
            if (this.isAutoSorting || this.remainingTrash <= 0 || this.isCompleted) return;
            this.handleAutoSort();
        });

        container.add([bg, text, hitZone]);
    }

    private handleAutoSort() {
        if (this.isAutoSorting) return;
        this.isAutoSorting = true;

        this.dragLabelContainer.setAlpha(0);
        this.hintWindow.setAlpha(0);

        const activeTrash = this.trashItems.filter(item => item && item.active);
        if (activeTrash.length === 0) {
            this.checkCompletion();
            return;
        }

        // 全アイテムのドラッグ操作を無効化
        activeTrash.forEach(item => {
            item.disableInteractive();
        });

        activeTrash.forEach((item, index) => {
            const category = item.getData('category');
            const targetCan = this.trashcanData.get(category);
            if (!targetCan) return;

            const can = this.trashcans.get(targetCan.id);

            this.time.delayedCall(index * 70, () => {
                if (!item.active) return;

                // 蓋を開ける演出
                if (can) {
                    this.tweens.add({
                        targets: can.lid,
                        y: can.lid.getData('startY') - 80,
                        rotation: -0.2,
                        duration: 120,
                        ease: 'Power2'
                    });
                }

                // アイテムをゴミ箱へ移動＆縮小
                this.tweens.add({
                    targets: item,
                    x: targetCan.x,
                    y: targetCan.y,
                    scaleX: 0,
                    scaleY: 0,
                    alpha: 0,
                    duration: 250,
                    ease: 'Power2',
                    onComplete: () => {
                        // 蓋を戻す
                        if (can) {
                            this.tweens.add({
                                targets: can.lid,
                                y: can.lid.getData('startY'),
                                rotation: 0,
                                duration: 120,
                                ease: 'Power2'
                            });
                        }

                        // スコアとアイテム付与
                        const itemId = item.getData('id');
                        gameState.recordCorrectSort();
                        gameState.addItem(itemId, 5);
                        gameState.score += 10;
                        this.updateBackground();

                        const trashDef = TRASH_LIST.find(t => t.id === itemId);
                        const itemName = trashDef ? trashDef.name : 'アイテム';

                        const circle = this.add.text(targetCan.x, targetCan.y - 150, `${itemName} +5`, { 
                            fontSize: '44px', 
                            fontFamily: 'Inter, sans-serif',
                            color: '#f1c40f',
                            stroke: '#000000',
                            strokeThickness: 8,
                            fontStyle: 'bold',
                            align: 'center'
                        }).setOrigin(0.5);
                        this.tweens.add({ targets: circle, y: circle.y - 60, alpha: 0, duration: 800, onComplete: () => circle.destroy() });

                        item.destroy();
                        this.remainingTrash--;
                        this.checkCompletion();
                    }
                });
            });
        });
    }

    private updateBackground() {
        const nextKey = gameState.getBackgroundKey();
        if (this.bgImage && this.bgImage.texture.key !== nextKey) {
            this.bgImage.setTexture(nextKey).setDisplaySize(this.scale.width, this.scale.height);
        }
    }
}
