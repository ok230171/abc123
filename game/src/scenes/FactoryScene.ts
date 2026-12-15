import Phaser from 'phaser';
import { gameState } from '../GameState';
import { TRASH_LIST, ITEM_LIST } from '../MasterData';
import { showTutorial } from '../utils/TutorialHelper';

const RECIPES = [
    { id: 'prod_cup', name: 'コップ', reqItemId: 'trash_petbottle', reqAmount: 1, energy: 10, imageKey: 'recycled-products_1' },
    { id: 'prod_new_can', name: '新品の缶', reqItemId: 'trash_can', reqAmount: 1, energy: 15, imageKey: 'recycled-products_2' },
    { id: 'prod_new_bottle', name: '新品の瓶', reqItemId: 'trash_bottle', reqAmount: 1, energy: 15, imageKey: 'recycled-products_3' },
    { id: 'prod_paper', name: 'トイレットペーパー', reqItemId: 'trash_paper', reqAmount: 1, energy: 5, imageKey: 'recycled-products_4' },
    { id: 'prod_chair', name: 'プラ製の椅子', reqItemId: 'trash_plastic', reqAmount: 1, energy: 20, imageKey: 'recycled-products_5' },
    { id: 'prod_reuse_furniture', name: 'リユース家具', reqItemId: 'trash_bulky', reqAmount: 1, energy: 10, imageKey: 'Bulky-Waste_1' }
];

export default class FactoryScene extends Phaser.Scene {
    private inventoryContainer!: Phaser.GameObjects.Container;
    private energyText!: Phaser.GameObjects.Text;
    private bgImage!: Phaser.GameObjects.Image;
    
    private workbenchContainer!: Phaser.GameObjects.Container;
    private selectedRecipe: any = null;
    private currentInventoryTab: 'trash' | 'product' = 'trash';

    constructor() {
        super('FactoryScene');
    }

    create() {
        const { width, height } = this.scale;
        
        // 背景画像とオーバーレイ
        this.bgImage = this.add.image(width / 2, height / 2, gameState.getBackgroundKey()).setDisplaySize(width, height);

        this.add.text(width / 2, 50, 'リサイクル工場', {
            fontSize: '48px',
            fontFamily: 'Inter, sans-serif',
            color: '#e74c3c',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        this.energyText = this.add.text(width - 50, 50, `電力: ${gameState.energy}`, {
            fontSize: '32px',
            fontFamily: 'Inter, sans-serif',
            color: '#f1c40f',
            fontStyle: 'bold'
        }).setOrigin(1, 0.5);

        // 1. 焼却炉 (左側)
        this.createIncinerator(width / 5, height / 2 - 50);

        // 2. クラフト作業台 (右側)
        this.createWorkbench(width * 2 / 3, height / 2 - 50);

        // 3. 画面下部のインベントリ一覧（常時表示）
        this.createInventory(width, height);
        this.inventoryContainer.setVisible(true);

        // 4. メイン画面へ戻るボタン
        this.createBackButton(width, height);

        // チュートリアル表示
        showTutorial(this, 'factory', 'ここはリサイクル工場！集めた資源ゴミと電力を使って新しい製品を作れるよ。燃えるごみは左の焼却炉に入れて電力に変えよう！（※現実のゴミ発電ではこんなにたくさん電力は作れないから注意してね！）');
    }

    private createIncinerator(x: number, y: number) {
        this.add.text(x, y - 240, 'ここに燃えるごみを入れよう！', {
            fontSize: '32px',
            fontFamily: 'Inter, sans-serif',
            color: '#ffffff',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        // 焼却炉画像
        const img = this.add.image(x, y, 'Waste_incinerator');
        img.displayHeight = 400;
        img.scaleX = img.scaleY;

        const zone = this.add.zone(x, y + 50, 200, 180).setRectangleDropZone(200, 180);
        zone.setData('isIncinerator', true);
    }

    private createWorkbench(x: number, y: number) {
        this.workbenchContainer = this.add.container(x, y);

        const bg = this.add.graphics();
        bg.fillStyle(0x34495e, 0.85);
        bg.fillRoundedRect(-400, -250, 800, 550, 20);
        bg.lineStyle(8, 0x1a252f);
        bg.strokeRoundedRect(-400, -250, 800, 550, 20);
        this.workbenchContainer.add(bg);

        this.add.text(0, -280, '作業台', {
            fontSize: '32px',
            fontFamily: 'Inter, sans-serif',
            color: '#ffffff',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        // レシピ一覧（左側）
        let listY = -180;
        RECIPES.forEach((recipe) => {
            const isRequested = gameState.isProductRequested(recipe.id);

            const btnBg = this.add.graphics();
            btnBg.fillStyle(0x2c3e50, 1);
            btnBg.fillRoundedRect(-360, listY, 340, 60, 10);
            if (isRequested) {
                btnBg.lineStyle(2, 0xf39c12, 1);
                btnBg.strokeRoundedRect(-360, listY, 340, 60, 10);
            }
            
            const btnText = this.add.text(isRequested ? -145 : -190, listY + 30, recipe.name, {
                fontSize: '22px',
                fontFamily: 'Inter, sans-serif',
                color: '#ecf0f1',
                fontStyle: 'bold'
            }).setOrigin(0.5);

            const hitArea = this.add.zone(-190, listY + 30, 340, 60).setInteractive({ useHandCursor: true });
            hitArea.on('pointerdown', () => {
                this.selectedRecipe = recipe;
                this.renderWorkbenchDetails();
            });

            this.workbenchContainer.add([btnBg, btnText]);

            if (isRequested) {
                const badgeBg = this.add.graphics();
                badgeBg.fillStyle(0xe67e22, 1);
                badgeBg.fillRoundedRect(-350, listY + 14, 84, 32, 8);

                const badgeText = this.add.text(-308, listY + 30, '依頼中！', {
                    fontSize: '16px',
                    fontFamily: 'Inter, sans-serif',
                    color: '#ffffff',
                    fontStyle: 'bold'
                }).setOrigin(0.5);

                this.workbenchContainer.add([badgeBg, badgeText]);
            }

            this.workbenchContainer.add(hitArea);
            listY += 80;
        });

        this.renderWorkbenchDetails();
    }

    private renderWorkbenchDetails() {
        // 詳細部分のクリア（背景とリスト以外）
        this.workbenchContainer.getAll().forEach((child: any) => {
            if (child.getData && child.getData('isDetail')) {
                child.destroy();
            }
        });

        if (!this.selectedRecipe) {
            const t = this.add.text(150, 0, '左のリストから\n作成する製品を選んでください', {
                fontSize: '20px',
                fontFamily: 'Inter, sans-serif',
                color: '#bdc3c7',
                align: 'center'
            }).setOrigin(0.5);
            t.setData('isDetail', true);
            this.workbenchContainer.add(t);
            return;
        }

        const recipe = this.selectedRecipe;
        const trashDef = TRASH_LIST.find(t => t.id === recipe.reqItemId);
        const playerTrashAmount = gameState.inventory[recipe.reqItemId] || 0;
        const playerProductAmount = gameState.inventory[recipe.id] || 0;
        const hasTrash = playerTrashAmount >= recipe.reqAmount;
        const hasEnergy = gameState.energy >= recipe.energy;
        const canCraft = hasTrash && hasEnergy;

        const titleText = this.add.text(150, -185, `【 ${recipe.name} 】`, {
            fontSize: '32px',
            fontFamily: 'Inter, sans-serif',
            color: '#2ecc71',
            fontStyle: 'bold'
        }).setOrigin(0.5);
        titleText.setData('isDetail', true);

        const prodImg = this.add.image(150, -90, recipe.imageKey).setScale(0.14);
        prodImg.setData('isDetail', true);

        // 必要素材とエネルギーと現在の所持数
        const reqText1 = this.add.text(150, 10, `必要素材: ${trashDef?.name} (${playerTrashAmount}/${recipe.reqAmount})`, {
            fontSize: '23px',
            fontFamily: 'Inter, sans-serif',
            color: hasTrash ? '#ffffff' : '#e74c3c'
        }).setOrigin(0.5);
        reqText1.setData('isDetail', true);

        const reqText2 = this.add.text(150, 48, `消費電力: ${recipe.energy} (現在:${gameState.energy})`, {
            fontSize: '23px',
            fontFamily: 'Inter, sans-serif',
            color: hasEnergy ? '#ffffff' : '#e74c3c'
        }).setOrigin(0.5);
        reqText2.setData('isDetail', true);

        const ownedText = this.add.text(150, 88, `現在の所持数: ${playerProductAmount} 個`, {
            fontSize: '24px',
            fontFamily: 'Inter, sans-serif',
            color: '#f1c40f',
            fontStyle: 'bold'
        }).setOrigin(0.5);
        ownedText.setData('isDetail', true);

        // 作成ボタン
        const btnBg = this.add.graphics();
        btnBg.fillStyle(canCraft ? 0x27ae60 : 0x7f8c8d, 1);
        btnBg.fillRoundedRect(0, 135, 300, 60, 20);
        btnBg.setData('isDetail', true);

        const btnText = this.add.text(150, 165, canCraft ? '作成する' : '素材・電力不足', {
            fontSize: '24px',
            fontFamily: 'Inter, sans-serif',
            color: '#ffffff',
            fontStyle: 'bold'
        }).setOrigin(0.5);
        btnText.setData('isDetail', true);

        const btnZone = this.add.zone(150, 165, 300, 60);
        btnZone.setData('isDetail', true);
        
        if (canCraft) {
            btnZone.setInteractive({ useHandCursor: true });
            btnZone.on('pointerdown', () => this.handleCraft(recipe));
        }

        this.workbenchContainer.add([titleText, prodImg, reqText1, reqText2, ownedText, btnBg, btnText, btnZone]);
    }

    private handleCraft(recipe: any) {
        // ボタン連打防止のため、ここでチェックするか、もしくは直ぐにアニメーション開始
        this.playCraftAnimation(recipe);
    }

    private playCraftAnimation(recipe: any) {
        // リユース家具の場合は専用のリユース（修理・清掃）ショート演出を再生
        if (recipe.id === 'prod_reuse_furniture') {
            this.playReuseAnimation(recipe);
            return;
        }

        const { width, height } = this.scale;
        const cx = width / 2;
        const cy = height / 2;

        let isFinished = false;
        const timers: Phaser.Time.TimerEvent[] = [];

        const overlayContainer = this.add.container(0, 0).setDepth(1000);
        
        // 背景クリック防止
        const bg = this.add.graphics();
        bg.fillStyle(0x000000, 0.9);
        bg.fillRect(0, 0, width, height);
        const bgZone = this.add.zone(cx, cy, width, height).setInteractive();
        overlayContainer.add([bg, bgZone]);

        // スクロールする中身のコンテナ
        const scrollContainer = this.add.container(0, 0);
        overlayContainer.add(scrollContainer);

        const completeAnimation = () => {
            if (isFinished) return;
            isFinished = true;
            gameState.hasWatchedCraftAnimation = true;
            timers.forEach(t => t.remove(false));
            this.tweens.killTweensOf([overlayContainer, scrollContainer]);
            if (overlayContainer.active) {
                overlayContainer.destroy();
            }
            this.finishCraft(recipe);
        };

        // 2回目以降のクラフト時は右下にスキップボタンを表示
        if (gameState.hasWatchedCraftAnimation) {
            const skipBtnX = width - 170;
            const skipBtnY = height - 80;
            const skipBtnW = 240;
            const skipBtnH = 64;

            const skipContainer = this.add.container(skipBtnX, skipBtnY);
            const skipBg = this.add.graphics();
            const drawSkipBg = (hover: boolean) => {
                skipBg.clear();
                skipBg.fillStyle(hover ? 0xd35400 : 0xe67e22, 1);
                skipBg.fillRoundedRect(-skipBtnW / 2, -skipBtnH / 2, skipBtnW, skipBtnH, 32);
                skipBg.lineStyle(3, 0xffffff, 1);
                skipBg.strokeRoundedRect(-skipBtnW / 2, -skipBtnH / 2, skipBtnW, skipBtnH, 32);
            };
            drawSkipBg(false);

            const skipText = this.add.text(0, 0, 'スキップ ⏭', {
                fontSize: '26px',
                fontFamily: 'Inter, sans-serif',
                color: '#ffffff',
                fontStyle: 'bold'
            }).setOrigin(0.5);

            const skipZone = this.add.zone(0, 0, skipBtnW, skipBtnH).setInteractive({ useHandCursor: true });
            skipZone.on('pointerover', () => drawSkipBg(true));
            skipZone.on('pointerout', () => drawSkipBg(false));
            skipZone.on('pointerdown', () => completeAnimation());

            skipContainer.add([skipBg, skipText, skipZone]);
            overlayContainer.add(skipContainer);
        }

        // --- ステップ1（上部）: 破砕機 ---
        const step1Y = cy;
        // 画像指定を逆にする (molding_1 を破砕機として使用)
        const crusher = this.add.image(cx, step1Y + 100, 'molding_1').setScale(0.5);
        const trashDef = TRASH_LIST.find(t => t.id === recipe.reqItemId);
        // アイコンもしくは大きな画像
        const texKey = trashDef?.imageKey || 'trashcan_1';
        const materialImg = this.add.image(cx, step1Y - 250, texKey).setScale(0.3);
        
        const text1 = this.add.text(cx, step1Y - 350, 'ごみを細かく砕きます...', {
            fontSize: '32px', fontFamily: 'Inter, sans-serif', color: '#ffffff', fontStyle: 'bold'
        }).setOrigin(0.5);

        scrollContainer.add([crusher, materialImg, text1]);

        // --- ステップ2（中部）: 成型機 ---
        const step2Y = cy + 800; // 800px下
        // 画像指定を逆にする (crusher_1 を成型機として使用)
        const molding = this.add.image(cx, step2Y + 100, 'crusher_1').setScale(0.5);
        
        // チップ画像は複数生成
        const chips: Phaser.GameObjects.Image[] = [];
        for (let i = 0; i < 6; i++) {
            const chip = this.add.image(cx + Phaser.Math.Between(-40, 40), step2Y - 200 + Phaser.Math.Between(-30, 30), 'chip_1').setScale(0.4).setAlpha(0);
            chips.push(chip);
            scrollContainer.add(chip);
        }

        const text2 = this.add.text(cx, step2Y - 350, '熱で溶かして形を作ります...', {
            fontSize: '32px', fontFamily: 'Inter, sans-serif', color: '#ffffff', fontStyle: 'bold'
        }).setOrigin(0.5);

        scrollContainer.add([molding, text2]);

        // --- ステップ3（下部）: 製品完成 ---
        const step3Y = cy + 1600;
        const productImg = this.add.image(cx, step3Y, recipe.imageKey).setScale(0).setAlpha(0);
        
        const text3 = this.add.text(cx, step3Y - 200, '完成！', {
            fontSize: '48px', fontFamily: 'Inter, sans-serif', color: '#f1c40f', fontStyle: 'bold', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setAlpha(0).setScale(0.5);

        scrollContainer.add([productImg, text3]);

        // ========== アニメーションシーケンス ==========

        // 1. 素材が破砕機に落ちる
        this.tweens.add({
            targets: materialImg,
            y: step1Y + 50,
            duration: 1000,
            ease: 'Power2',
            onComplete: () => {
                if (isFinished) return;
                materialImg.setAlpha(0); // 吸い込まれた
                
                // 破砕機がガタガタ動く
                this.tweens.add({
                    targets: crusher,
                    x: cx + 15,
                    yoyo: true,
                    repeat: 5,
                    duration: 60,
                    onComplete: () => {
                        if (isFinished) return;
                        
                        // 2. スクロールダウンして成型機へ
                        this.tweens.add({
                            targets: scrollContainer,
                            y: -800,
                            duration: 1500,
                            ease: 'Cubic.easeInOut',
                            onComplete: () => {
                                if (isFinished) return;
                                
                                // チップが落ちてくる
                                chips.forEach((chip, index) => {
                                    timers.push(this.time.delayedCall(index * 150, () => {
                                        if (isFinished || !chip.active) return;
                                        chip.setAlpha(1);
                                        this.tweens.add({
                                            targets: chip,
                                            y: step2Y + 50,
                                            duration: 600,
                                            ease: 'Power2',
                                            onComplete: () => {
                                                if (chip.active) chip.setAlpha(0);
                                            }
                                        });
                                    }));
                                });

                                // チップ投入後、成型機が動く
                                timers.push(this.time.delayedCall(1600, () => {
                                    if (isFinished) return;
                                    this.tweens.add({
                                        targets: molding,
                                        scaleY: 0.45,
                                        yoyo: true,
                                        repeat: 3,
                                        duration: 250,
                                        onComplete: () => {
                                            if (isFinished) return;
                                            
                                            // 3. 最後の完成画面へスクロール
                                            this.tweens.add({
                                                targets: scrollContainer,
                                                y: -1600,
                                                duration: 1500,
                                                ease: 'Cubic.easeInOut',
                                                onComplete: () => {
                                                    if (isFinished) return;
                                                    
                                                    // 製品とテキストがポップアップ
                                                    this.tweens.add({
                                                        targets: productImg,
                                                        scale: 0.35,
                                                        alpha: 1,
                                                        duration: 800,
                                                        ease: 'Back.easeOut'
                                                    });
                                                    
                                                    this.tweens.add({
                                                        targets: text3,
                                                        scale: 1,
                                                        alpha: 1,
                                                        duration: 800,
                                                        ease: 'Back.easeOut',
                                                        onComplete: () => {
                                                            if (isFinished) return;
                                                            // アニメーション終了後、2秒待って消す
                                                            timers.push(this.time.delayedCall(2000, () => {
                                                                if (isFinished) return;
                                                                this.tweens.add({
                                                                    targets: overlayContainer,
                                                                    alpha: 0,
                                                                    duration: 500,
                                                                    onComplete: () => {
                                                                        completeAnimation();
                                                                    }
                                                                });
                                                            }));
                                                        }
                                                    });
                                                }
                                            });
                                        }
                                    });
                                }));
                            }
                        });
                    }
                });
            }
        });
    }

    private playReuseAnimation(recipe: any) {
        const { width, height } = this.scale;
        const cx = width / 2;
        const cy = height / 2;

        let isFinished = false;
        const timers: Phaser.Time.TimerEvent[] = [];

        const overlayContainer = this.add.container(0, 0).setDepth(1000);

        const bg = this.add.graphics();
        bg.fillStyle(0x000000, 0.9);
        bg.fillRect(0, 0, width, height);
        const bgZone = this.add.zone(cx, cy, width, height).setInteractive();
        overlayContainer.add([bg, bgZone]);

        const completeReuse = () => {
            if (isFinished) return;
            isFinished = true;
            gameState.hasWatchedReuseAnimation = true;
            timers.forEach(t => t.remove(false));
            this.tweens.killTweensOf(overlayContainer);
            if (overlayContainer.active) {
                overlayContainer.destroy();
            }
            this.finishCraft(recipe);
        };

        // 2回目以降は右下にスキップボタンを表示
        if (gameState.hasWatchedReuseAnimation) {
            const skipBtnX = width - 170;
            const skipBtnY = height - 80;
            const skipBtnW = 240;
            const skipBtnH = 64;

            const skipContainer = this.add.container(skipBtnX, skipBtnY);
            const skipBg = this.add.graphics();
            const drawSkipBg = (hover: boolean) => {
                skipBg.clear();
                skipBg.fillStyle(hover ? 0xd35400 : 0xe67e22, 1);
                skipBg.fillRoundedRect(-skipBtnW / 2, -skipBtnH / 2, skipBtnW, skipBtnH, 32);
                skipBg.lineStyle(3, 0xffffff, 1);
                skipBg.strokeRoundedRect(-skipBtnW / 2, -skipBtnH / 2, skipBtnW, skipBtnH, 32);
            };
            drawSkipBg(false);

            const skipText = this.add.text(0, 0, 'スキップ ⏭', {
                fontSize: '26px',
                fontFamily: 'Inter, sans-serif',
                color: '#ffffff',
                fontStyle: 'bold'
            }).setOrigin(0.5);

            const skipZone = this.add.zone(0, 0, skipBtnW, skipBtnH).setInteractive({ useHandCursor: true });
            skipZone.on('pointerover', () => drawSkipBg(true));
            skipZone.on('pointerout', () => drawSkipBg(false));
            skipZone.on('pointerdown', () => completeReuse());

            skipContainer.add([skipBg, skipText, skipZone]);
            overlayContainer.add(skipContainer);
        }

        const stepText = this.add.text(cx, cy - 260, '壊れたところを修理して、きれいに磨いています...', {
            fontSize: '34px',
            fontFamily: 'Inter, sans-serif',
            color: '#ffffff',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        const subText = this.add.text(cx, cy + 230, '★ リユース：砕かずにそのままもう一度使うからエコ！ ★', {
            fontSize: '28px',
            fontFamily: 'Inter, sans-serif',
            color: '#2ecc71',
            fontStyle: 'bold',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        const furnitureImg = this.add.image(cx, cy, recipe.imageKey).setScale(0.32);

        overlayContainer.add([stepText, subText, furnitureImg]);

        // 修理・磨き演出（左右に軽く揺れる）
        this.tweens.add({
            targets: furnitureImg,
            angle: { from: -6, to: 6 },
            yoyo: true,
            repeat: 5,
            duration: 140,
            ease: 'Sine.easeInOut',
            onComplete: () => {
                if (isFinished) return;
                furnitureImg.setAngle(0);

                // キラッと完成演出
                stepText.setText('リユース家具 完成！');
                stepText.setColor('#f1c40f');
                stepText.setFontSize(48);

                this.tweens.add({
                    targets: furnitureImg,
                    scale: 0.38,
                    yoyo: true,
                    duration: 300,
                    ease: 'Back.easeOut'
                });

                timers.push(this.time.delayedCall(1200, () => {
                    if (isFinished) return;
                    this.tweens.add({
                        targets: overlayContainer,
                        alpha: 0,
                        duration: 350,
                        onComplete: () => completeReuse()
                    });
                }));
            }
        });
    }

    private finishCraft(recipe: any) {
        // 素材とエネルギー消費
        gameState.removeItem(recipe.reqItemId, recipe.reqAmount);
        gameState.energy -= recipe.energy;
        
        // 製品追加
        gameState.addItem(recipe.id, 1);
        
        this.updateEnergyText();
        this.refreshInventoryItems();
        this.renderWorkbenchDetails();

        // 演出
        const effectText = this.add.text(this.workbenchContainer.x + 150, this.workbenchContainer.y, '作成成功！', {
            fontSize: '48px',
            fontFamily: 'Inter, sans-serif',
            color: '#f1c40f',
            fontStyle: 'bold',
            stroke: '#000000',
            strokeThickness: 6
        }).setOrigin(0.5).setDepth(100);

        this.tweens.add({
            targets: effectText,
            y: this.workbenchContainer.y - 100,
            alpha: 0,
            duration: 1000,
            ease: 'Power2',
            onComplete: () => effectText.destroy()
        });
    }

    private createInventory(width: number, height: number) {
        this.inventoryContainer = this.add.container(0, 0);

        const bg = this.add.graphics();
        bg.fillStyle(0xffffff, 0.9);
        bg.fillRect(0, height - 200, width, 200);
        this.inventoryContainer.add(bg);

        // --- Tabs ---
        const tabY = height - 200;
        

        const trashTabBg = this.add.graphics();
        const prodTabBg = this.add.graphics();
        
        const drawTabs = () => {
            trashTabBg.clear();
            trashTabBg.fillStyle(this.currentInventoryTab === 'trash' ? 0x27ae60 : 0x7f8c8d, 1);
            trashTabBg.fillRoundedRect(width / 2 - 200, tabY - 40, 150, 40, { tl: 10, tr: 10, bl: 0, br: 0 });
            
            prodTabBg.clear();
            prodTabBg.fillStyle(this.currentInventoryTab === 'product' ? 0x2980b9 : 0x7f8c8d, 1);
            prodTabBg.fillRoundedRect(width / 2 + 50, tabY - 40, 150, 40, { tl: 10, tr: 10, bl: 0, br: 0 });
        };
        drawTabs();
        
        // Listen to tab changes
        this.events.on('tabChanged', drawTabs);

        const trashTabText = this.add.text(width / 2 - 125, tabY - 20, 'ごみ', { fontSize: '20px', fontFamily: 'Inter', color: '#fff' }).setOrigin(0.5);
        const trashTabZone = this.add.zone(width / 2 - 125, tabY - 20, 150, 40).setInteractive({ useHandCursor: true });
        trashTabZone.on('pointerdown', () => { 
            this.currentInventoryTab = 'trash'; 
            this.events.emit('tabChanged');
            this.refreshInventoryItems(); 
        });
        
        const prodTabText = this.add.text(width / 2 + 125, tabY - 20, 'リサイクル製品', { fontSize: '20px', fontFamily: 'Inter', color: '#fff' }).setOrigin(0.5);
        const prodTabZone = this.add.zone(width / 2 + 125, tabY - 20, 150, 40).setInteractive({ useHandCursor: true });
        prodTabZone.on('pointerdown', () => { 
            this.currentInventoryTab = 'product'; 
            this.events.emit('tabChanged');
            this.refreshInventoryItems(); 
        });

        this.inventoryContainer.add([trashTabBg, trashTabText, trashTabZone, prodTabBg, prodTabText, prodTabZone]);

        this.refreshInventoryItems();

        this.input.on('dragstart', (_pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Image) => {
            this.children.bringToTop(gameObject);
            gameObject.setTint(0xffa500);
        });

        this.input.on('drag', (_pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Image, dragX: number, dragY: number) => {
            gameObject.x = dragX;
            gameObject.y = dragY;
        });

        this.input.on('drop', (_pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Image, dropZone: Phaser.GameObjects.Zone) => {
            if (dropZone.getData('isIncinerator')) {
                this.handleDropToIncinerator(gameObject);
            }
        });

        this.input.on('dragend', (_pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Image, dropped: boolean) => {
            if (!dropped) {
                gameObject.clearTint();
                this.tweens.add({
                    targets: gameObject,
                    x: gameObject.getData('startX'),
                    y: gameObject.getData('startY'),
                    duration: 300,
                    ease: 'Back.easeOut'
                });
            }
        });
    }

    private refreshInventoryItems() {
        this.inventoryContainer.getAll().forEach((child: any) => {
            if (child.getData && (child.getData('isItemIcon') || child.getData('isAmount'))) {
                child.destroy();
            }
        });

        const { width, height } = this.scale;
        const keys = Object.keys(gameState.inventory).filter(k => {
            if (gameState.inventory[k] <= 0) return false;
            if (this.currentInventoryTab === 'trash') {
                return !!TRASH_LIST.find(t => t.id === k);
            } else {
                return !!ITEM_LIST.find(i => i.id === k);
            }
        });
        
        const spacing = 150;
        const startX = width / 2 - (keys.length - 1) * spacing / 2;
        const startY = height - 80;

        let index = 0;
        keys.forEach(itemId => {
            let def: any = TRASH_LIST.find(t => t.id === itemId);
            if (!def) {
                def = ITEM_LIST.find(i => i.id === itemId);
            }
            if (!def) return; 

            const x = startX + index * spacing;
            const y = startY;

            const texKey = def.iconKey || def.imageKey;
            // 画像サイズを小さく
            const scale = def.iconKey ? 0.2 : 0.08; 
            const icon = this.add.image(x, y, texKey).setScale(scale);
            icon.setData('isItemIcon', true);
            
            // ドラッグできるのはゴミだけ
            if (this.currentInventoryTab === 'trash' && def.category) {
                icon.setInteractive({ draggable: true });
                icon.setData('category', def.category);
            }
            
            icon.setData('itemId', itemId);
            icon.setData('startX', x);
            icon.setData('startY', y);

            const amountText = this.add.text(x + 40, y + 20, `x${gameState.inventory[itemId]}`, {
                fontSize: '24px',
                fontFamily: 'Inter, sans-serif',
                color: '#ffffff',
                fontStyle: 'bold',
                backgroundColor: '#000000',
                padding: { x: 5, y: 2 }
            }).setOrigin(0, 0.5);
            amountText.setData('isAmount', true);

            const displayObjects = [icon, amountText];

            if (this.currentInventoryTab === 'trash' && def.category) {
                const categoryNames: Record<string, string> = {
                    'burnable': '燃えるごみ',
                    'unburnable': '燃えないごみ',
                    'resource': '資源ごみ',
                    'plastic': 'プラ',
                    'bulky': '粗大ごみ',
                    'danger': '危険ゴミ',
                    'appliance': '家電ゴミ'
                };
                const catTextStr = categoryNames[def.category] || def.category;
                const catText = this.add.text(x, y - 60, catTextStr, {
                    fontSize: '16px',
                    fontFamily: 'Inter, sans-serif',
                    color: '#2c3e50',
                    fontStyle: 'bold'
                }).setOrigin(0.5);
                catText.setData('isAmount', true); // destroy対象としてマーク
                displayObjects.push(catText);
            }

            this.inventoryContainer.add(displayObjects);
            index++;
        });
    }

    private handleDropToIncinerator(gameObject: Phaser.GameObjects.Image) {
        const category = gameObject.getData('category');
        const itemId = gameObject.getData('itemId');

        gameObject.clearTint();

        if (category === 'burnable') {
            gameState.removeItem(itemId, 1);
            gameState.energy += 50;
            this.updateEnergyText();

            this.showFloatingText(gameObject.x, gameObject.y, '+50 電力!', '#f1c40f');
            gameObject.destroy();
            this.refreshInventoryItems();
            this.renderWorkbenchDetails(); // エネルギーが増えたのでボタン状態更新

        } else if (category === 'danger') {
            gameState.removeItem(itemId, 1);
            gameState.energy -= 10;
            if (gameState.energy < 0) gameState.energy = 0;
            gameState.score -= 50; // ペナルティ
            this.updateEnergyText();
            const nextBgKey = gameState.getBackgroundKey();
            if (this.bgImage && this.bgImage.texture.key !== nextBgKey) {
                this.bgImage.setTexture(nextBgKey).setDisplaySize(this.scale.width, this.scale.height);
            }

            this.cameras.main.shake(500, 0.05);
            this.cameras.main.flash(500, 255, 0, 0);

            this.showFloatingText(gameObject.x, gameObject.y, '爆発!! 設備ダメージ', '#e74c3c');
            gameObject.destroy();
            this.refreshInventoryItems();
            this.renderWorkbenchDetails();

        } else {
            let rejectMsg = '燃やせません!';
            let rejectColor = '#bdc3c7';

            if (category === 'resource' || category === 'plastic') {
                rejectMsg = '大切な資源だよ！右の作業台で使おう！';
                rejectColor = '#3498db';
            } else if (category === 'bulky') {
                rejectMsg = 'リユースできるよ！右の作業台で使おう！';
                rejectColor = '#2ecc71';
            } else if (category === 'unburnable' || category === 'appliance') {
                rejectMsg = '燃えない素材だよ！焼却炉には入れられません！';
                rejectColor = '#e67e22';
            }

            this.showFloatingText(gameObject.x, gameObject.y, rejectMsg, rejectColor);
            this.tweens.add({
                targets: gameObject,
                x: gameObject.getData('startX'),
                y: gameObject.getData('startY'),
                duration: 300,
                ease: 'Back.easeOut'
            });
        }
    }

    private showFloatingText(x: number, y: number, text: string, color: string) {
        const t = this.add.text(x, y - 50, text, {
            fontSize: '32px',
            fontFamily: 'Inter, sans-serif',
            color: color,
            fontStyle: 'bold',
            stroke: '#000000',
            strokeThickness: 6
        }).setOrigin(0.5);

        this.tweens.add({
            targets: t,
            y: y - 150,
            alpha: 0,
            duration: 1000,
            ease: 'Cubic.easeOut',
            onComplete: () => t.destroy()
        });
    }

    private updateEnergyText() {
        this.energyText.setText(`電力: ${gameState.energy}`);
    }

    private createBackButton(width: number, height: number) {
        const btn = this.add.container(width - 150, height - 260); // インベントリの上
        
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
}
