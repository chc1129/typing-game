// =========================
// input.js — キー入力処理
// =========================
import { state, setWord }         from "./state.js";
import { render, showMissEffect } from "./ui.js";
import { typeKey, expectedKey }   from "./romaji.js";

// タイピング音（入力のたびに再生する）
const typingSound  = new Audio("sounds/typing.mp3");
typingSound.volume = 0.5;

// =========================
// コンボ管理
// =========================
function getComboBonus(combo) {
    if (combo >= 30) return 5.0;
    if (combo >= 20) return 3.0;
    if (combo >= 10) return 2.0;
    if (combo >= 5)  return 1.5;
    return 1.0;
}

// =========================
// メインのキー入力処理
// =========================
export function handleKey(key, onRestart) {

    // ゲーム終了時: Enter でリスタート
    if (state.gameState === "finished") {
        if (key === "Enter") onRestart();
        return;
    }

    // プレイ中以外は受け付けない
    if (state.gameState !== "playing" || !state.typing) return;

    // 1文字のキー入力のみ受け付ける
    if (key.length !== 1) return;

    const inputKey = key.toLowerCase();
    const expected = expectedKey(state.typing); // ミス記録用に先に取っておく
    const result   = typeKey(state.typing, inputKey);

    if (!result.ok) {
        // ミス: 入力は無視して表示はそのまま
        state.missCount++;
        if (expected) state.missKeys[expected] = (state.missKeys[expected] || 0) + 1;
        state.combo = 0;
        showMissEffect();
        render();
        return;
    }

    state.correctKeys++;

    // かな1つ打ち終えるごとにコンボ +1
    if (result.completedUnits > 0) {
        state.combo += result.completedUnits;
        if (state.combo > state.maxCombo) state.maxCombo = state.combo;
    }

    typingSound.currentTime = 0;
    typingSound.play().catch(() => {});

    if (result.done) {
        state.correctCount++;
        state.score += Math.floor(500 * getComboBonus(state.combo));
        setWord();
    }

    render();
}
