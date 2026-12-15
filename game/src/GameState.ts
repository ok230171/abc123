export type GameMode = '1turn' | '4turn' | null;

export interface RankingEntry {
    id: string;
    name: string;
    score: number;
    rank: string;
    mode: '1turn' | '4turn';
    accuracy: number;
    date: string;
}

const RANKING_STORAGE_KEY = 'recycling_game_rankings_v1';
const PLAYER_NAME_STORAGE_KEY = 'recycling_game_player_name_v1';

export interface RequestData {
    id: number;
    title: string;
    reqItemId: string; // 要求される「製品」のID
    reqAmount: number;
    score: number;
    delivered: boolean;
}

const REQUEST_TEMPLATES = [
    { title: 'コップが欲しい！', reqItemId: 'prod_cup', amount: 1, score: 30 },
    { title: '新品の缶が欲しい！', reqItemId: 'prod_new_can', amount: 1, score: 30 },
    { title: '新品の瓶が欲しい！', reqItemId: 'prod_new_bottle', amount: 1, score: 30 },
    { title: 'トイレットペーパーが欲しい！', reqItemId: 'prod_paper', amount: 1, score: 30 },
    { title: 'プラ製の椅子が欲しい！', reqItemId: 'prod_chair', amount: 1, score: 40 },
    { title: 'リユース家具が欲しい！', reqItemId: 'prod_reuse_furniture', amount: 1, score: 50 }
];

class GameState {
    private static instance: GameState;
    
    public mode: GameMode = null;
    public playerName: string = '';
    public lastSavedRankingId: string | null = null;
    public hasSavedCurrentResult: boolean = false;
    public currentTurn: number = 1;
    public score: number = 0;
    public energy: number = 0;
    public inventory: Record<string, number> = {};
    public hasSortedThisTurn: boolean = false;
    public hasWatchedCraftAnimation: boolean = false;
    public hasWatchedReuseAnimation: boolean = false;
    public currentRequests: RequestData[] = [];
    public requestsGeneratedTurn: number = 0;
    public npcEventTurn: number = 0;
    public currentNpcMessage: string = '';
    public tutorials: Record<string, boolean> = {
        main: false,
        minigame: false,
        factory: false,
        delivery: false,
        dismantle: false
    };

    // 分別ゲームの集計データ
    public sortingStats: {
        correctCount: number;
        mistakeCount: number;
        mistakesByTrashId: Record<string, number>;
        hintsViewedByTrashId: Record<string, number>;
    } = {
        correctCount: 0,
        mistakeCount: 0,
        mistakesByTrashId: {},
        hintsViewedByTrashId: {}
    };

    private constructor() {
        try {
            const savedName = localStorage.getItem(PLAYER_NAME_STORAGE_KEY);
            if (savedName) {
                this.playerName = savedName;
            }
        } catch {
            // ignore storage errors
        }
    }

    public static getInstance(): GameState {
        if (!GameState.instance) {
            GameState.instance = new GameState();
        }
        return GameState.instance;
    }

    public setPlayerName(name: string) {
        this.playerName = name.trim().slice(0, 12);
        try {
            localStorage.setItem(PLAYER_NAME_STORAGE_KEY, this.playerName);
        } catch {
            // ignore storage errors
        }
    }

    public getDisplayPlayerName(): string {
        const trimmed = this.playerName.trim();
        return trimmed.length > 0 ? trimmed : 'ゲスト';
    }

    public getRankings(mode?: '1turn' | '4turn'): RankingEntry[] {
        try {
            const raw = localStorage.getItem(RANKING_STORAGE_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw) as RankingEntry[];
            if (!Array.isArray(parsed)) return [];
            const filtered = mode ? parsed.filter(e => e.mode === mode) : parsed;
            return filtered.sort((a, b) => {
                if (b.score !== a.score) return b.score - a.score;
                return b.accuracy - a.accuracy;
            });
        } catch {
            return [];
        }
    }

    public saveCurrentScoreToRanking(rank: string): { entry: RankingEntry; position: number } {
        const currentMode: '1turn' | '4turn' = this.mode === '1turn' ? '1turn' : '4turn';
        const allRankings = this.getRankings();

        if (this.hasSavedCurrentResult && this.lastSavedRankingId) {
            const modeRankings = this.getRankings(currentMode);
            const existingIdx = modeRankings.findIndex(e => e.id === this.lastSavedRankingId);
            if (existingIdx !== -1) {
                return { entry: modeRankings[existingIdx], position: existingIdx + 1 };
            }
        }

        const totalAttempts = this.sortingStats.correctCount + this.sortingStats.mistakeCount;
        const accuracy = totalAttempts > 0 ? Math.round((this.sortingStats.correctCount / totalAttempts) * 100) : 100;

        const now = new Date();
        const pad = (n: number) => String(n).padStart(2, '0');
        const dateStr = `${now.getFullYear()}/${pad(now.getMonth() + 1)}/${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

        const entry: RankingEntry = {
            id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            name: this.getDisplayPlayerName(),
            score: this.score,
            rank,
            mode: currentMode,
            accuracy,
            date: dateStr
        };

        allRankings.push(entry);

        // 各モード上位50件まで保持
        const mode1 = allRankings
            .filter(e => e.mode === '1turn')
            .sort((a, b) => (b.score !== a.score ? b.score - a.score : b.accuracy - a.accuracy))
            .slice(0, 50);
        const mode4 = allRankings
            .filter(e => e.mode === '4turn')
            .sort((a, b) => (b.score !== a.score ? b.score - a.score : b.accuracy - a.accuracy))
            .slice(0, 50);

        try {
            localStorage.setItem(RANKING_STORAGE_KEY, JSON.stringify([...mode1, ...mode4]));
        } catch {
            // ignore storage errors
        }

        this.hasSavedCurrentResult = true;
        this.lastSavedRankingId = entry.id;

        const updatedModeRankings = currentMode === '1turn' ? mode1 : mode4;
        const posIndex = updatedModeRankings.findIndex(e => e.id === entry.id);
        return {
            entry,
            position: posIndex !== -1 ? posIndex + 1 : updatedModeRankings.length
        };
    }

    public clearRankings(mode?: '1turn' | '4turn') {
        try {
            if (!mode) {
                localStorage.removeItem(RANKING_STORAGE_KEY);
            } else {
                const remaining = this.getRankings().filter(e => e.mode !== mode);
                localStorage.setItem(RANKING_STORAGE_KEY, JSON.stringify(remaining));
            }
        } catch {
            // ignore storage errors
        }
    }

    public reset(mode: GameMode) {
        if (mode) this.mode = mode; // Keep current mode if null passed
        this.currentTurn = 1;
        this.score = 0;
        this.energy = 0;
        this.inventory = {};
        this.hasSortedThisTurn = false;
        this.hasWatchedCraftAnimation = false;
        this.hasWatchedReuseAnimation = false;
        this.hasSavedCurrentResult = false;
        this.lastSavedRankingId = null;
        this.currentRequests = [];
        this.requestsGeneratedTurn = 0;
        this.npcEventTurn = 0;
        this.currentNpcMessage = '';
        this.tutorials = {
            main: false,
            minigame: false,
            factory: false,
            delivery: false,
            dismantle: false
        };
        this.sortingStats = {
            correctCount: 0,
            mistakeCount: 0,
            mistakesByTrashId: {},
            hintsViewedByTrashId: {}
        };
    }

    public getRequestsForCurrentTurn(): RequestData[] {
        if (this.requestsGeneratedTurn !== this.currentTurn || this.currentRequests.length === 0) {
            const shuffled = [...REQUEST_TEMPLATES];
            for (let i = shuffled.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
            }
            this.currentRequests = shuffled.map((t, index) => ({
                id: index,
                title: t.title,
                reqItemId: t.reqItemId,
                reqAmount: t.amount,
                score: t.score,
                delivered: false
            }));
            this.requestsGeneratedTurn = this.currentTurn;
        }
        return this.currentRequests;
    }

    public isProductRequested(itemId: string): boolean {
        const reqs = this.getRequestsForCurrentTurn();
        return reqs.some(r => r.reqItemId === itemId && !r.delivered);
    }

    public recordCorrectSort() {
        this.sortingStats.correctCount++;
    }

    public recordMistake(trashId: string) {
        this.sortingStats.mistakeCount++;
        if (!this.sortingStats.mistakesByTrashId[trashId]) {
            this.sortingStats.mistakesByTrashId[trashId] = 0;
        }
        this.sortingStats.mistakesByTrashId[trashId]++;
    }

    public recordHintViewed(trashId: string) {
        if (!this.sortingStats.hintsViewedByTrashId[trashId]) {
            this.sortingStats.hintsViewedByTrashId[trashId] = 0;
        }
        this.sortingStats.hintsViewedByTrashId[trashId]++;
    }

    public getMaxTargetScore(): number {
        return this.mode === '1turn' ? 280 : 1000;
    }

    public getBackgroundKey(): string {
        const maxScore = this.getMaxTargetScore();
        const ratio = this.score / maxScore;
        if (ratio < 0.25) return 'cityscape_1';
        if (ratio < 0.5) return 'cityscape_2';
        if (ratio < 0.75) return 'cityscape_3';
        if (ratio < 1.0) return 'cityscape_4';
        return 'cityscape_5';
    }

    public addItem(itemId: string, amount: number = 1) {
        if (!this.inventory[itemId]) {
            this.inventory[itemId] = 0;
        }
        this.inventory[itemId] += amount;
    }

    public removeItem(itemId: string, amount: number = 1) {
        if (this.inventory[itemId]) {
            this.inventory[itemId] -= amount;
            if (this.inventory[itemId] < 0) {
                this.inventory[itemId] = 0;
            }
        }
    }
}

export const gameState = GameState.getInstance();
