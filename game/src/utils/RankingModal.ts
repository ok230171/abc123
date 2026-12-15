import Phaser from 'phaser';
import { gameState, type RankingEntry } from '../GameState';

export interface RankingModalOptions {
    initialMode?: '1turn' | '4turn';
    highlightEntryId?: string | null;
    onClose?: () => void;
}

export function showRankingModal(scene: Phaser.Scene, options: RankingModalOptions = {}) {
    const { width, height } = scene.scale;
    let currentTab: '1turn' | '4turn' = options.initialMode || (gameState.mode === '1turn' ? '1turn' : '4turn');
    let confirmReset = false;

    const modal = scene.add.container(0, 0).setDepth(2500).setAlpha(0);

    // 背景暗転 & クリックブロッカー
    const overlay = scene.add.graphics();
    overlay.fillStyle(0x000000, 0.78);
    overlay.fillRect(0, 0, width, height);
    const blockZone = scene.add.zone(width / 2, height / 2, width, height).setInteractive();
    modal.add([overlay, blockZone]);

    // メインパネル
    const panelWidth = 1240;
    const panelHeight = 860;
    const panel = scene.add.container(width / 2, height / 2);

    const panelBg = scene.add.graphics();
    panelBg.fillStyle(0x1e272e, 0.98);
    panelBg.fillRoundedRect(-panelWidth / 2, -panelHeight / 2, panelWidth, panelHeight, 24);
    panelBg.lineStyle(4, 0xf1c40f, 1);
    panelBg.strokeRoundedRect(-panelWidth / 2, -panelHeight / 2, panelWidth, panelHeight, 24);
    panel.add(panelBg);

    // タイトル
    const title = scene.add.text(0, -panelHeight / 2 + 48, 'ランキング一覧', {
        fontSize: '42px',
        fontFamily: 'Inter, sans-serif',
        color: '#f1c40f',
        fontStyle: 'bold'
    }).setOrigin(0.5);
    panel.add(title);

    // モード切替タブ＆リスト描画用コンテナ
    const dynamicContainer = scene.add.container(0, 0);
    panel.add(dynamicContainer);

    const rankColors: Record<string, string> = {
        S: '#f1c40f',
        A: '#2ecc71',
        B: '#3498db',
        C: '#e67e22',
        D: '#e74c3c'
    };

    const renderContent = () => {
        dynamicContainer.removeAll(true);

        // --- モード切り替えタブ ---
        const tabs: { mode: '1turn' | '4turn'; label: string; x: number }[] = [
            { mode: '1turn', label: '短めモード (1ヶ月)', x: -210 },
            { mode: '4turn', label: 'じっくりモード (4ヶ月)', x: 210 }
        ];

        tabs.forEach(tab => {
            const isSelected = currentTab === tab.mode;
            const tabContainer = scene.add.container(tab.x, -panelHeight / 2 + 115);
            const tabW = 380;
            const tabH = 54;

            const tabBg = scene.add.graphics();
            tabBg.fillStyle(isSelected ? 0xf39c12 : 0x2c3e50, 1);
            tabBg.fillRoundedRect(-tabW / 2, -tabH / 2, tabW, tabH, 16);
            tabBg.lineStyle(2, isSelected ? 0xffffff : 0x7f8c8d, 1);
            tabBg.strokeRoundedRect(-tabW / 2, -tabH / 2, tabW, tabH, 16);

            const tabText = scene.add.text(0, 0, tab.label, {
                fontSize: '24px',
                fontFamily: 'Inter, sans-serif',
                color: isSelected ? '#1e272e' : '#bdc3c7',
                fontStyle: 'bold'
            }).setOrigin(0.5);

            tabContainer.add([tabBg, tabText]);
            tabContainer.setSize(tabW, tabH);
            tabContainer.setInteractive({ useHandCursor: true });

            tabContainer.on('pointerdown', () => {
                if (currentTab !== tab.mode) {
                    currentTab = tab.mode;
                    confirmReset = false;
                    renderContent();
                }
            });

            dynamicContainer.add(tabContainer);
        });

        // --- テーブルヘッダー ---
        const headerY = -panelHeight / 2 + 178;
        const headerBg = scene.add.graphics();
        headerBg.fillStyle(0x2c3e50, 0.95);
        headerBg.fillRoundedRect(-560, headerY - 22, 1120, 44, 10);
        dynamicContainer.add(headerBg);

        const colX = {
            pos: -480,
            name: -310,
            score: 30,
            rank: 185,
            accuracy: 320,
            date: 465
        };

        const headerStyle: Phaser.Types.GameObjects.Text.TextStyle = {
            fontSize: '20px',
            fontFamily: 'Inter, sans-serif',
            color: '#bdc3c7',
            fontStyle: 'bold'
        };

        dynamicContainer.add([
            scene.add.text(colX.pos, headerY, '順位', headerStyle).setOrigin(0.5),
            scene.add.text(colX.name, headerY, 'プレイヤー名', headerStyle).setOrigin(0, 0.5),
            scene.add.text(colX.score, headerY, 'スコア', headerStyle).setOrigin(0.5),
            scene.add.text(colX.rank, headerY, 'ランク', headerStyle).setOrigin(0.5),
            scene.add.text(colX.accuracy, headerY, '分別正解率', headerStyle).setOrigin(0.5),
            scene.add.text(colX.date, headerY, '記録日時', headerStyle).setOrigin(0.5)
        ]);

        // --- ランキングデータ取得 ---
        const entries: RankingEntry[] = gameState.getRankings(currentTab).slice(0, 8);

        if (entries.length === 0) {
            const emptyText = scene.add.text(0, 30, 'まだこのモードのランキング記録がありません。\nゲームをプレイしてハイスコアを目指そう！', {
                fontSize: '28px',
                fontFamily: 'Inter, sans-serif',
                color: '#95a5a6',
                align: 'center',
                lineSpacing: 14
            }).setOrigin(0.5);
            dynamicContainer.add(emptyText);
        } else {
            const startY = -panelHeight / 2 + 240;
            const rowHeight = 64;

            entries.forEach((entry, index) => {
                const rankNum = index + 1;
                const rowY = startY + index * rowHeight;
                const isHighlighted = options.highlightEntryId && entry.id === options.highlightEntryId;

                const rowBg = scene.add.graphics();
                if (isHighlighted) {
                    rowBg.fillStyle(0xf1c40f, 0.22);
                    rowBg.fillRoundedRect(-560, rowY - 26, 1120, 54, 12);
                    rowBg.lineStyle(2, 0xf1c40f, 1);
                    rowBg.strokeRoundedRect(-560, rowY - 26, 1120, 54, 12);
                } else {
                    rowBg.fillStyle(index % 2 === 0 ? 0x2d3436 : 0x252b2d, 0.85);
                    rowBg.fillRoundedRect(-560, rowY - 26, 1120, 54, 12);
                }
                dynamicContainer.add(rowBg);

                // 順位カラー
                let posColor = '#ecf0f1';
                let posLabel = `${rankNum}位`;
                if (rankNum === 1) {
                    posColor = '#f1c40f';
                    posLabel = '1位';
                } else if (rankNum === 2) {
                    posColor = '#dfe6e9';
                    posLabel = '2位';
                } else if (rankNum === 3) {
                    posColor = '#e67e22';
                    posLabel = '3位';
                }

                const posText = scene.add.text(colX.pos, rowY, posLabel, {
                    fontSize: rankNum <= 3 ? '26px' : '22px',
                    fontFamily: 'Inter, sans-serif',
                    color: posColor,
                    fontStyle: 'bold'
                }).setOrigin(0.5);

                const nameText = scene.add.text(colX.name, rowY, entry.name, {
                    fontSize: '24px',
                    fontFamily: 'Inter, sans-serif',
                    color: isHighlighted ? '#f1c40f' : '#ffffff',
                    fontStyle: 'bold'
                }).setOrigin(0, 0.5);

                if (isHighlighted) {
                    const newBadge = scene.add.text(colX.name + nameText.width + 14, rowY, 'NEW!', {
                        fontSize: '16px',
                        fontFamily: 'Inter, sans-serif',
                        color: '#1e272e',
                        backgroundColor: '#f1c40f',
                        padding: { x: 6, y: 3 },
                        fontStyle: 'bold'
                    }).setOrigin(0, 0.5);
                    dynamicContainer.add(newBadge);
                }

                const scoreText = scene.add.text(colX.score, rowY, `${entry.score} pt`, {
                    fontSize: '26px',
                    fontFamily: 'Inter, sans-serif',
                    color: '#ffffff',
                    fontStyle: 'bold'
                }).setOrigin(0.5);

                const gradeText = scene.add.text(colX.rank, rowY, entry.rank, {
                    fontSize: '28px',
                    fontFamily: 'Inter, sans-serif',
                    color: rankColors[entry.rank] || '#ffffff',
                    fontStyle: 'bold'
                }).setOrigin(0.5);

                const accText = scene.add.text(colX.accuracy, rowY, `${entry.accuracy}%`, {
                    fontSize: '22px',
                    fontFamily: 'Inter, sans-serif',
                    color: '#dfe6e9'
                }).setOrigin(0.5);

                const dateText = scene.add.text(colX.date, rowY, entry.date, {
                    fontSize: '18px',
                    fontFamily: 'Inter, sans-serif',
                    color: '#95a5a6'
                }).setOrigin(0.5);

                dynamicContainer.add([posText, nameText, scoreText, gradeText, accText, dateText]);
            });
        }

        // --- 記録リセットボタン（右下） ---
        if (entries.length > 0) {
            const resetBtn = scene.add.container(410, panelHeight / 2 - 52);
            const resetW = 280;
            const resetH = 44;
            const resetBg = scene.add.graphics();
            const drawResetBg = (hover: boolean) => {
                resetBg.clear();
                resetBg.fillStyle(confirmReset ? 0xc0392b : (hover ? 0x4b6584 : 0x2c3e50), 1);
                resetBg.fillRoundedRect(-resetW / 2, -resetH / 2, resetW, resetH, 22);
                resetBg.lineStyle(2, confirmReset ? 0xff7675 : 0x7f8c8d, 1);
                resetBg.strokeRoundedRect(-resetW / 2, -resetH / 2, resetW, resetH, 22);
            };
            drawResetBg(false);

            const resetLabel = confirmReset ? 'もう一度押すと消去します' : 'このモードの記録を消去';
            const resetText = scene.add.text(0, 0, resetLabel, {
                fontSize: '18px',
                fontFamily: 'Inter, sans-serif',
                color: '#ffffff',
                fontStyle: 'bold'
            }).setOrigin(0.5);

            resetBtn.add([resetBg, resetText]);
            resetBtn.setSize(resetW, resetH);
            resetBtn.setInteractive({ useHandCursor: true });

            resetBtn.on('pointerover', () => drawResetBg(true));
            resetBtn.on('pointerout', () => drawResetBg(false));
            resetBtn.on('pointerdown', () => {
                if (!confirmReset) {
                    confirmReset = true;
                    renderContent();
                } else {
                    gameState.clearRankings(currentTab);
                    confirmReset = false;
                    renderContent();
                }
            });

            dynamicContainer.add(resetBtn);
        }
    };

    renderContent();

    // --- 閉じるボタン ---
    const closeBtn = scene.add.container(0, panelHeight / 2 - 52);
    const closeBg = scene.add.graphics();
    const drawCloseBg = (hover: boolean) => {
        closeBg.clear();
        closeBg.fillStyle(hover ? 0x2c3e50 : 0x34495e, 1);
        closeBg.fillRoundedRect(-130, -26, 260, 52, 26);
        closeBg.lineStyle(2, 0xffffff, 1);
        closeBg.strokeRoundedRect(-130, -26, 260, 52, 26);
    };
    drawCloseBg(false);

    const closeText = scene.add.text(0, 0, 'とじる', {
        fontSize: '24px',
        fontFamily: 'Inter, sans-serif',
        color: '#ffffff',
        fontStyle: 'bold'
    }).setOrigin(0.5);

    closeBtn.add([closeBg, closeText]);
    closeBtn.setSize(260, 52);
    closeBtn.setInteractive({ useHandCursor: true });

    closeBtn.on('pointerover', () => drawCloseBg(true));
    closeBtn.on('pointerout', () => drawCloseBg(false));
    closeBtn.on('pointerdown', () => {
        scene.tweens.add({
            targets: modal,
            alpha: 0,
            duration: 200,
            onComplete: () => {
                modal.destroy();
                if (options.onClose) options.onClose();
            }
        });
    });

    panel.add(closeBtn);
    modal.add(panel);

    scene.tweens.add({
        targets: modal,
        alpha: 1,
        duration: 250,
        ease: 'Power2'
    });
}
