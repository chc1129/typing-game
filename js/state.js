// =========================
// state.js — ゲーム状態管理
// =========================
import { createTyping } from "./romaji.js";

// 定数
export const GAME_TIME = 30;

// =========================
// 状態オブジェクト（全体で共有）
// =========================
export const state = {
    words: {},           // 単語データ { '表示する単語': 'よみがな' }

    currentWord:    "",  // 表示する単語（漢字かな交じり）
    currentReading: "",  // よみがな
    typing:         null,// 入力判定の状態（romaji.js の createTyping）

    correctCount: 0,     // 打ち終えた単語数
    correctKeys:  0,     // 正しく打ったキー数（SPEED・正確率の計算用）
    missCount:    0,     // ミス回数
    missKeys:     {},    // ミスしたときに打つべきだったキー { 's': 3, ... }
    combo:        0,     // 現在のコンボ数
    maxCombo:     0,     // 最大コンボ数
    score:        0,     // 合計スコア

    time:      GAME_TIME,
    gameState: "ready"   // ready / playing / finished
};


// =========================
// 状態操作
// =========================

// 単語データをセットする
export function setWords(wordObj) {
    state.words = wordObj;
}

// ランダムに1単語を選んで入力状態を初期化する（直前と同じ単語は避ける）
export function setWord() {
    const words = Object.keys(state.words);
    if (words.length === 0) return;

    let word;
    do {
        word = words[Math.floor(Math.random() * words.length)];
    } while (words.length > 1 && word === state.currentWord);

    state.currentWord    = word;
    state.currentReading = state.words[word];
    state.typing         = createTyping(state.currentReading);
}

// =========================
// 初期化
// =========================
export function initState() {
    state.time         = GAME_TIME;
    state.correctCount = 0;
    state.correctKeys  = 0;
    state.missCount    = 0;
    state.missKeys     = {};
    state.combo        = 0;
    state.maxCombo     = 0;
    state.score        = 0;
    state.gameState    = "playing";
    state.currentWord  = "";

    setWord();
}

// 正確率（%）
export function getAccuracy() {
    const total = state.correctKeys + state.missCount;
    return total === 0 ? 0 : (state.correctKeys / total) * 100;
}

// 苦手キー（ミスの多い順に上位 n 個）
export function getWeakKeys(n = 3) {
    return Object.entries(state.missKeys)
        .sort((a, b) => b[1] - a[1])
        .slice(0, n);
}
