import Phaser from 'phaser';
import { TRASH_LIST, ITEM_LIST } from '../MasterData';

export default class PreloadScene extends Phaser.Scene {
    constructor() {
        super('PreloadScene');
    }

    preload() {
        const { width, height } = this.scale;
        
        // ロード画面UI
        this.add.text(width / 2, height / 2, 'Loading Assets...', { fontSize: '32px', color: '#ffffff' }).setOrigin(0.5);

        // プログレスバー（簡易）
        const progressBar = this.add.graphics();
        const progressBox = this.add.graphics();
        progressBox.fillStyle(0x222222, 0.8);
        progressBox.fillRect(width / 2 - 160, height / 2 + 50, 320, 50);
        
        this.load.on('progress', (value: number) => {
            progressBar.clear();
            progressBar.fillStyle(0xffffff, 1);
            progressBar.fillRect(width / 2 - 150, height / 2 + 60, 300 * value, 30);
        });
        
        this.load.on('complete', () => {
            progressBar.destroy();
            progressBox.destroy();
        });

        // =======================
        // アセットの読み込み
        // =======================
        
        // ゴミ画像の読み込み
        TRASH_LIST.forEach(trash => {
            this.load.image(trash.imageKey, `assets/${trash.imageKey}.png`);
            if (trash.iconKey) {
                this.load.image(trash.iconKey, `assets/${trash.iconKey}.png`);
            }
        });

        // アイテム画像の読み込み
        ITEM_LIST.forEach(item => {
            if (item.imageKey) {
                this.load.image(item.imageKey, `assets/${item.imageKey}.png`);
            }
        });
        
        // UI画像
        this.load.image('tips', 'assets/tips.png');

        // 背景
        this.load.image('town_01', 'assets/town_01.png');
        this.load.image('cityscape_1', 'assets/cityscape_1.jpg');
        this.load.image('cityscape_2', 'assets/cityscape_2.jpg');
        this.load.image('cityscape_3', 'assets/cityscape_3.jpg');
        this.load.image('cityscape_4', 'assets/cityscape_4.jpeg');
        this.load.image('cityscape_5', 'assets/cityscape_5.jpeg');

        // キャラクター
        this.load.image('character_1', 'assets/character_1.png');
        this.load.image('character_2', 'assets/character_2.png');

        // その他オブジェクト
        this.load.image('bulletinboard', 'assets/bulletinboard.png');
        this.load.image('Waste_incinerator', 'assets/Waste_incinerator.png');
        
        // アニメーション用機材
        this.load.image('crusher_1', 'assets/crusher_1.png');
        this.load.image('chip_1', 'assets/chip_1.png');
        this.load.image('molding_1', 'assets/molding_1.png');

        // ゴミ箱の本体と蓋（1〜7）
        for (let i = 1; i <= 7; i++) {
            this.load.image(`trashcan_${i}`, `assets/trashcan_${i}.png`);
            this.load.image(`trashcan_lid_${i}`, `assets/trashcan_lid_${i}.png`);
        }
    }

    create() {
        this.scene.start('TitleScene');
    }
}
