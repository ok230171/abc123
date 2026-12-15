import Phaser from 'phaser';
import { gameState } from '../GameState';
import { TRASH_LIST } from '../MasterData';
import { showRankingModal } from '../utils/RankingModal';

export default class ResultScene extends Phaser.Scene {
    constructor() {
        super('ResultScene');
    }

    create() {
        const { width, height } = this.scale;
        
        // 背景画像と半透明オーバーレイ
        this.add.image(width / 2, height / 2, gameState.getBackgroundKey()).setDisplaySize(width, height);
        const overlay = this.add.graphics();
        overlay.fillStyle(0x000000, 0.6); // 半透明の黒
        overlay.fillRect(0, 0, width, height);

        this.add.text(width / 2, 70, '総合環境ランク発表', {
            fontSize: '56px',
            fontFamily: 'Inter, sans-serif',
            color: '#f1c40f',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        // キャラクター画像を追加
        this.add.image(150, height - 150, 'character_1').setScale(0.5).setOrigin(0.5);

        // ランク判定 & ランキングへの自動保存
        const { rank, color, message } = this.calculateRank(gameState.score);
        const savedResult = gameState.saveCurrentScoreToRanking(rank);
        const modeLabel = gameState.mode === '1turn' ? '短めモード' : 'じっくりモード';

        // プレイヤー名＆スコア表示
        this.add.text(width / 2, 150, `${gameState.getDisplayPlayerName()} さんの最終スコア: ${gameState.score} pt`, {
            fontSize: '38px',
            fontFamily: 'Inter, sans-serif',
            color: '#ecf0f1',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        // ランキング順位バッジ表示
        this.add.text(width / 2, 200, `（${modeLabel} ランキング 第${savedResult.position}位 に記録されました！）`, {
            fontSize: '24px',
            fontFamily: 'Inter, sans-serif',
            color: '#f1c40f',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        // ランク文字のスタンプ演出用テキスト
        const rankText = this.add.text(width / 2, 340, rank, {
            fontSize: '170px',
            fontFamily: 'Inter, sans-serif',
            color: color,
            fontStyle: 'bold',
            stroke: '#000000',
            strokeThickness: 10
        }).setOrigin(0.5);

        // 最初は大きくて透明
        rankText.setScale(3);
        rankText.setAlpha(0);

        // ドスンと落ちてくるアニメーション
        this.tweens.add({
            targets: rankText,
            scaleX: 1,
            scaleY: 1,
            alpha: 1,
            duration: 500,
            ease: 'Bounce.easeOut',
            onComplete: () => {
                // ランク決定後にメッセージとアドバイスを表示
                this.time.delayedCall(400, () => {
                    const msgTextObj = this.add.text(width / 2, 485, message, {
                        fontSize: '30px',
                        fontFamily: 'Inter, sans-serif',
                        color: '#ffffff',
                        align: 'center',
                        lineSpacing: 8
                    }).setOrigin(0.5).setAlpha(0);

                    this.tweens.add({
                        targets: msgTextObj,
                        alpha: 1,
                        duration: 400
                    });

                    // アドバイス枠を表示
                    const advice = this.generateAdvice();
                    this.createAdviceBox(width, 680, advice);

                    // 「詳細を表示」「ランキング」「タイトルへ戻る」ボタンを表示
                    this.createActionButtons(width, height, savedResult.entry.id);
                });
            }
        });
    }

    private calculateRank(score: number): { rank: string, color: string, message: string } {
        const isShortMode = gameState.mode === '1turn';
        const sThreshold = isShortMode ? 280 : 1000;
        const aThreshold = isShortMode ? 200 : 700;
        const bThreshold = isShortMode ? 120 : 400;

        if (score >= sThreshold) {
            return { rank: 'S', color: '#f1c40f', message: 'すごい！\nごみがぜんぶ生まれかわって、\nピカピカのまちになったよ！' };
        } else if (score >= aThreshold) {
            return { rank: 'A', color: '#2ecc71', message: 'やったね！\nごみが少なくて、とってもきれいなまちになったよ！' };
        } else if (score >= bThreshold) {
            return { rank: 'B', color: '#3498db', message: 'いいちょうし！\nあともうすこしで、もっときれいなまちになるよ！' };
        } else if (score >= 0) {
            return { rank: 'C', color: '#e67e22', message: 'ふつうのまちだね。\nつぎはもっと、ごみの分別をがんばろう！' };
        } else {
            return { rank: 'D', color: '#e74c3c', message: 'ざんねん...\nまちはごみでいっぱいになってしまったよ...' };
        }
    }

    private generateAdvice(): { title: string, message: string } {
        const stats = gameState.sortingStats;
        const totalAttempts = stats.correctCount + stats.mistakeCount;

        // 1. パーフェクト（1回も間違えなかった）
        if (stats.mistakeCount === 0 && totalAttempts > 0) {
            const hasViewedHints = Object.values(stats.hintsViewedByTrashId).some(c => c > 0);
            if (hasViewedHints) {
                return {
                    title: 'ヒントの使いかた名人！',
                    message: 'ヒントを上手に使って、ぜんぶ正しく分けることができたね！\nつぎはヒントを見ないで全問大正解を目指してみよう！'
                };
            }
            return {
                title: 'ごみ分別マスター認定！',
                message: 'パーフェクト！ぜんぶ大正解だよ！きみは今日から「ごみ分別マスター」だ！\nこのちょうしでおうちでも正しく分別してみてね！'
            };
        }

        // 2. 最優先：危険ゴミ（モバイルバッテリー）の間違い
        if (stats.mistakesByTrashId['trash_danger'] && stats.mistakesByTrashId['trash_danger'] > 0) {
            return {
                title: '安全のための大切なお知らせ',
                message: 'モバイルバッテリーなどの「危険ごみ」は、燃えるごみに入れると\n火事やばくはつがおきてとってもあぶないよ！かならず「危険ごみ」に出そうね。'
            };
        }

        // 3. 一番多く間違えたゴミのアドバイス
        const mistakeEntries = Object.entries(stats.mistakesByTrashId)
            .filter(([_, count]) => count > 0)
            .sort((a, b) => b[1] - a[1]);

        if (mistakeEntries.length > 0) {
            const [worstTrashId] = mistakeEntries[0];

            const trashAdviceMap: Record<string, string> = {
                trash_unburnable: 'お皿などの陶器（とうき）は、火に入れてもぜんぜん燃えないよ！\nだから「燃えないごみ」なんだ。つぎは気をつけてみよう！',
                trash_plastic: '白いトレイは、きれいに洗うとまた新しいプラスチックに生まれかわるよ！\n「プラごみ」のマークをたしかめて入れようね。',
                trash_petbottle: 'ペットボトルは、フリースや新しいボトルに生まれかわる大切な資源！\nキャップとラベルを外して「資源ごみ」に出そうね。',
                trash_can: 'ジュースの缶（かん）は、何回でも生まれかわるリサイクルの王様！\n中を水で洗ってから「資源ごみ」に出そうね。',
                trash_bottle: 'ガラスびんは、くだいて新しいびんの材料にできるよ！\n割れないように気をつけて「資源ごみ」に分けよう。',
                trash_paper: '段ボールや新聞紙は、水に溶かして新しい紙にできるよ！\n雨などでぬれないように「資源ごみ」に出そう。',
                trash_bulky: 'タンスや大きな家具は、ごみ袋に入らない特別な「粗大ごみ」だよ！\n直してリユース（再利用）すれば、また誰かが使えるよ。',
                trash_appliance: '電子レンジなどの家電には、金やめずらしい金属（レアメタル）がかくれているよ！\n大切な資源として「家電」のリサイクルに出そう。',
                trash_burnable: '野菜くずなどの生ごみは、お水をぎゅっとしぼってから「燃えるごみ」に出そうね。\n水分が少ないほうがよく燃えるよ！'
            };

            if (trashAdviceMap[worstTrashId]) {
                return {
                    title: 'つぎはここを気をつけてみよう！',
                    message: trashAdviceMap[worstTrashId]
                };
            }
        }

        // 4. ヒントを見ずにミスが多かった場合
        const totalHints = Object.values(stats.hintsViewedByTrashId).reduce((a, b) => a + b, 0);
        if (totalHints === 0 && stats.mistakeCount >= 2) {
            return {
                title: 'ヒントをつかってみよう！',
                message: 'どのごみ箱に入れるか迷ったときは、右下の「？」のところに\nごみを持っていこう！わかりやすいヒントが見られるよ。'
            };
        }

        // 5. デフォルト
        return {
            title: 'アドバイザーからのひとこと',
            message: 'ごみにはそれぞれ正しい分け方があるよ！\nマークや素材をよく見極めて、きれいなまちをつくろう！'
        };
    }

    private createAdviceBox(width: number, y: number, advice: { title: string, message: string }) {
        const container = this.add.container(width / 2, y);

        const boxWidth = 1100;
        const boxHeight = 170;

        const bg = this.add.graphics();
        bg.fillStyle(0x1e272e, 0.95);
        bg.fillRoundedRect(-boxWidth / 2, -boxHeight / 2, boxWidth, boxHeight, 20);
        bg.lineStyle(3, 0xf1c40f, 1);
        bg.strokeRoundedRect(-boxWidth / 2, -boxHeight / 2, boxWidth, boxHeight, 20);

        const titleText = this.add.text(0, -boxHeight / 2 + 35, `【 分別アドバイス：${advice.title} 】`, {
            fontSize: '24px',
            fontFamily: 'Inter, sans-serif',
            color: '#f1c40f',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        const msgText = this.add.text(0, 15, advice.message, {
            fontSize: '22px',
            fontFamily: 'Inter, sans-serif',
            color: '#ffffff',
            align: 'center',
            lineSpacing: 8
        }).setOrigin(0.5);

        container.add([bg, titleText, msgText]);
        container.setAlpha(0);

        this.tweens.add({
            targets: container,
            alpha: 1,
            y: y - 10,
            duration: 600,
            ease: 'Power2'
        });
    }

    private createActionButtons(width: number, height: number, savedEntryId: string) {
        const btnY = height - 110;
        const btnWidth = 300;
        const btnHeight = 70;

        // 1. 「詳細を表示」ボタン
        const detailsBtn = this.add.container(width / 2 - 330, btnY);
        const detailsBg = this.add.graphics();
        const drawDetailsBg = (hover: boolean) => {
            detailsBg.clear();
            detailsBg.fillStyle(hover ? 0x27ae60 : 0x2ecc71, 1);
            detailsBg.fillRoundedRect(-btnWidth / 2, -btnHeight / 2, btnWidth, btnHeight, 35);
            detailsBg.lineStyle(3, 0xffffff, 1);
            detailsBg.strokeRoundedRect(-btnWidth / 2, -btnHeight / 2, btnWidth, btnHeight, 35);
        };
        drawDetailsBg(false);

        const detailsText = this.add.text(0, 0, '詳細を表示', {
            fontSize: '26px',
            fontFamily: 'Inter, sans-serif',
            color: '#ffffff',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        detailsBtn.add([detailsBg, detailsText]);
        detailsBtn.setSize(btnWidth, btnHeight);
        detailsBtn.setInteractive({ useHandCursor: true });

        detailsBtn.on('pointerover', () => drawDetailsBg(true));
        detailsBtn.on('pointerout', () => drawDetailsBg(false));
        detailsBtn.on('pointerdown', () => this.showDetailsModal());

        // 2. 「ランキング」ボタン
        const rankBtn = this.add.container(width / 2, btnY);
        const rankBg = this.add.graphics();
        const drawRankBg = (hover: boolean) => {
            rankBg.clear();
            rankBg.fillStyle(hover ? 0xd35400 : 0xe67e22, 1);
            rankBg.fillRoundedRect(-btnWidth / 2, -btnHeight / 2, btnWidth, btnHeight, 35);
            rankBg.lineStyle(3, 0xf1c40f, 1);
            rankBg.strokeRoundedRect(-btnWidth / 2, -btnHeight / 2, btnWidth, btnHeight, 35);
        };
        drawRankBg(false);

        const rankText = this.add.text(0, 0, 'ランキング', {
            fontSize: '26px',
            fontFamily: 'Inter, sans-serif',
            color: '#ffffff',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        rankBtn.add([rankBg, rankText]);
        rankBtn.setSize(btnWidth, btnHeight);
        rankBtn.setInteractive({ useHandCursor: true });

        rankBtn.on('pointerover', () => drawRankBg(true));
        rankBtn.on('pointerout', () => drawRankBg(false));
        rankBtn.on('pointerdown', () => {
            showRankingModal(this, {
                initialMode: gameState.mode === '1turn' ? '1turn' : '4turn',
                highlightEntryId: savedEntryId
            });
        });

        // 3. 「タイトルへ戻る」ボタン
        const titleBtn = this.add.container(width / 2 + 330, btnY);
        const titleBg = this.add.graphics();
        const drawTitleBg = (hover: boolean) => {
            titleBg.clear();
            titleBg.fillStyle(hover ? 0x2c3e50 : 0x34495e, 1);
            titleBg.fillRoundedRect(-btnWidth / 2, -btnHeight / 2, btnWidth, btnHeight, 35);
            titleBg.lineStyle(3, hover ? 0xf1c40f : 0xecf0f1, 1);
            titleBg.strokeRoundedRect(-btnWidth / 2, -btnHeight / 2, btnWidth, btnHeight, 35);
        };
        drawTitleBg(false);

        const titleText = this.add.text(0, 0, 'タイトルへ戻る', {
            fontSize: '26px',
            fontFamily: 'Inter, sans-serif',
            color: '#ecf0f1',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        titleBtn.add([titleBg, titleText]);
        titleBtn.setSize(btnWidth, btnHeight);
        titleBtn.setInteractive({ useHandCursor: true });

        titleBtn.on('pointerover', () => drawTitleBg(true));
        titleBtn.on('pointerout', () => drawTitleBg(false));
        titleBtn.on('pointerdown', () => {
            gameState.reset(null);
            this.scene.start('TitleScene');
        });
    }

    private showDetailsModal() {
        const { width, height } = this.scale;
        const modal = this.add.container(0, 0).setDepth(2000).setAlpha(0);

        // 背景暗転 & クリックブロッカー
        const overlay = this.add.graphics();
        overlay.fillStyle(0x000000, 0.75);
        overlay.fillRect(0, 0, width, height);
        const blockZone = this.add.zone(width / 2, height / 2, width, height).setInteractive();
        modal.add([overlay, blockZone]);

        // 集計データ計算
        const stats = gameState.sortingStats;
        const totalAttempts = stats.correctCount + stats.mistakeCount;
        const accuracy = totalAttempts > 0 ? Math.round((stats.correctCount / totalAttempts) * 100) : 100;

        // メインパネル
        const panelWidth = 1200;
        const panelHeight = 820;
        const panel = this.add.container(width / 2, height / 2);

        const panelBg = this.add.graphics();
        panelBg.fillStyle(0x1e272e, 0.98);
        panelBg.fillRoundedRect(-panelWidth / 2, -panelHeight / 2, panelWidth, panelHeight, 24);
        panelBg.lineStyle(4, 0x34495e, 1);
        panelBg.strokeRoundedRect(-panelWidth / 2, -panelHeight / 2, panelWidth, panelHeight, 24);
        panel.add(panelBg);

        // タイトル
        const title = this.add.text(0, -panelHeight / 2 + 50, '分別レポート・詳細集計', {
            fontSize: '40px',
            fontFamily: 'Inter, sans-serif',
            color: '#f1c40f',
            fontStyle: 'bold'
        }).setOrigin(0.5);
        panel.add(title);

        // 実績サマリーバー
        const summaryCard = this.add.graphics();
        summaryCard.fillStyle(0x2c3e50, 0.9);
        summaryCard.fillRoundedRect(-540, -panelHeight / 2 + 95, 1080, 60, 16);
        panel.add(summaryCard);

        const summaryText = this.add.text(0, -panelHeight / 2 + 125, 
            `【 分別実績 】 正解: ${stats.correctCount} 個   |   間違い: ${stats.mistakeCount} 回   |   正解率: ${accuracy}%`, {
            fontSize: '24px',
            fontFamily: 'Inter, sans-serif',
            color: '#ecf0f1',
            fontStyle: 'bold'
        }).setOrigin(0.5);
        panel.add(summaryText);

        const categoryNames: Record<string, string> = {
            burnable: '燃えるごみ',
            unburnable: '燃えないごみ',
            resource: '資源ごみ',
            plastic: 'プラごみ',
            bulky: '粗大ごみ',
            danger: '危険ゴミ',
            appliance: '家電ゴミ'
        };

        // --- 左側カード：間違えたゴミ ---
        const leftX = -280;
        const cardY = 50;
        const cardWidth = 520;
        const cardHeight = 470;

        const leftCardBg = this.add.graphics();
        leftCardBg.fillStyle(0x2d3436, 0.9);
        leftCardBg.fillRoundedRect(leftX - cardWidth / 2, cardY - cardHeight / 2, cardWidth, cardHeight, 16);
        leftCardBg.lineStyle(2, 0xe74c3c, 0.8);
        leftCardBg.strokeRoundedRect(leftX - cardWidth / 2, cardY - cardHeight / 2, cardWidth, cardHeight, 16);
        panel.add(leftCardBg);

        const leftTitle = this.add.text(leftX, cardY - cardHeight / 2 + 35, '間違えたゴミと回数', {
            fontSize: '26px',
            fontFamily: 'Inter, sans-serif',
            color: '#e74c3c',
            fontStyle: 'bold'
        }).setOrigin(0.5);
        panel.add(leftTitle);

        const mistakeEntries = Object.entries(stats.mistakesByTrashId)
            .filter(([_, count]) => count > 0)
            .sort((a, b) => b[1] - a[1]);

        if (mistakeEntries.length === 0) {
            const noMistake = this.add.text(leftX, cardY, 'すばらしい！\n一度も間違えずに\n分別できました！\nパーフェクトです！', {
                fontSize: '26px',
                fontFamily: 'Inter, sans-serif',
                color: '#2ecc71',
                align: 'center',
                lineSpacing: 12
            }).setOrigin(0.5);
            panel.add(noMistake);
        } else {
            mistakeEntries.slice(0, 6).forEach(([trashId, count], i) => {
                const trashDef = TRASH_LIST.find(t => t.id === trashId);
                const name = trashDef ? trashDef.name : trashId;
                const cat = trashDef ? (categoryNames[trashDef.category] || '') : '';
                const rowY = cardY - cardHeight / 2 + 85 + i * 60;

                // 名前
                const nameText = this.add.text(leftX - cardWidth / 2 + 35, rowY - 12, name, {
                    fontSize: '22px',
                    fontFamily: 'Inter, sans-serif',
                    color: '#ffffff',
                    fontStyle: 'bold'
                });
                const catText = this.add.text(leftX - cardWidth / 2 + 35, rowY + 13, `区分: ${cat}`, {
                    fontSize: '16px',
                    fontFamily: 'Inter, sans-serif',
                    color: '#bdc3c7'
                });

                // 回数バッジ
                const countBadge = this.add.text(leftX + cardWidth / 2 - 35, rowY, `× ${count} 回`, {
                    fontSize: '22px',
                    fontFamily: 'Inter, sans-serif',
                    color: '#e74c3c',
                    fontStyle: 'bold'
                }).setOrigin(1, 0.5);

                panel.add([nameText, catText, countBadge]);
            });
        }

        // --- 右側カード：ヒントを見たゴミ ---
        const rightX = 280;

        const rightCardBg = this.add.graphics();
        rightCardBg.fillStyle(0x2d3436, 0.9);
        rightCardBg.fillRoundedRect(rightX - cardWidth / 2, cardY - cardHeight / 2, cardWidth, cardHeight, 16);
        rightCardBg.lineStyle(2, 0xf1c40f, 0.8);
        rightCardBg.strokeRoundedRect(rightX - cardWidth / 2, cardY - cardHeight / 2, cardWidth, cardHeight, 16);
        panel.add(rightCardBg);

        const rightTitle = this.add.text(rightX, cardY - cardHeight / 2 + 35, 'ヒントを見たゴミ', {
            fontSize: '26px',
            fontFamily: 'Inter, sans-serif',
            color: '#f1c40f',
            fontStyle: 'bold'
        }).setOrigin(0.5);
        panel.add(rightTitle);

        const hintEntries = Object.entries(stats.hintsViewedByTrashId)
            .filter(([_, count]) => count > 0)
            .sort((a, b) => b[1] - a[1]);

        if (hintEntries.length === 0) {
            const noHints = this.add.text(rightX, cardY, 'ヒントを見ずに挑戦！\nゴミの分別ルールを\nしっかりマスターできています！', {
                fontSize: '26px',
                fontFamily: 'Inter, sans-serif',
                color: '#f1c40f',
                align: 'center',
                lineSpacing: 12
            }).setOrigin(0.5);
            panel.add(noHints);
        } else {
            hintEntries.slice(0, 6).forEach(([trashId, count], i) => {
                const trashDef = TRASH_LIST.find(t => t.id === trashId);
                const name = trashDef ? trashDef.name : trashId;
                const cat = trashDef ? (categoryNames[trashDef.category] || '') : '';
                const rowY = cardY - cardHeight / 2 + 85 + i * 60;

                // 名前
                const nameText = this.add.text(rightX - cardWidth / 2 + 35, rowY - 12, name, {
                    fontSize: '22px',
                    fontFamily: 'Inter, sans-serif',
                    color: '#ffffff',
                    fontStyle: 'bold'
                });
                const catText = this.add.text(rightX - cardWidth / 2 + 35, rowY + 13, `区分: ${cat}`, {
                    fontSize: '16px',
                    fontFamily: 'Inter, sans-serif',
                    color: '#bdc3c7'
                });

                // 確認回数
                const countBadge = this.add.text(rightX + cardWidth / 2 - 35, rowY, `確認: ${count} 回`, {
                    fontSize: '20px',
                    fontFamily: 'Inter, sans-serif',
                    color: '#f1c40f',
                    fontStyle: 'bold'
                }).setOrigin(1, 0.5);

                panel.add([nameText, catText, countBadge]);
            });
        }

        // --- 閉じるボタン ---
        const closeBtn = this.add.container(0, panelHeight / 2 - 50);
        const closeBg = this.add.graphics();
        const drawCloseBg = (hover: boolean) => {
            closeBg.clear();
            closeBg.fillStyle(hover ? 0x2c3e50 : 0x34495e, 1);
            closeBg.fillRoundedRect(-120, -25, 240, 50, 25);
            closeBg.lineStyle(2, 0xffffff, 1);
            closeBg.strokeRoundedRect(-120, -25, 240, 50, 25);
        };
        drawCloseBg(false);

        const closeText = this.add.text(0, 0, 'とじる', {
            fontSize: '24px',
            fontFamily: 'Inter, sans-serif',
            color: '#ffffff',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        closeBtn.add([closeBg, closeText]);
        closeBtn.setSize(240, 50);
        closeBtn.setInteractive({ useHandCursor: true });

        closeBtn.on('pointerover', () => drawCloseBg(true));
        closeBtn.on('pointerout', () => drawCloseBg(false));
        closeBtn.on('pointerdown', () => {
            this.tweens.add({
                targets: modal,
                alpha: 0,
                duration: 200,
                onComplete: () => modal.destroy()
            });
        });

        panel.add(closeBtn);
        modal.add(panel);

        // 表示アニメーション
        this.tweens.add({
            targets: modal,
            alpha: 1,
            duration: 250,
            ease: 'Power2'
        });
    }
}
