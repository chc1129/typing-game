// =========================
// romaji.js — かな → ローマ字 入力判定エンジン
// =========================
//
// 【しくみ】
// 1. 単語の「よみがな」を、入力の単位（ユニット）に分解する。
//    例) 'しょうがっこう' → [しょ][う][が][っこ][う]
// 2. 各ユニットには、受け付けるローマ字の候補を全部持たせる。
//    例) [しょ] → ['sho', 'syo', 'shilyo', 'sixyo', ...]
//        [っこ] → ['kko', 'xtuko', 'ltuko', ...]
// 3. キーを1つ打つたびに「今のユニットの候補のどれかの先頭と一致するか」を調べる。
//
// 「ん」は直後の文字によって候補が変わる。
//   - 直後が子音（か、さ…）なら n / nn / xn のどれでもOK
//   - 直後が母音・や行・な行、または単語の最後なら nn / xn のみ
//     （n 1回だと「な」「にゃ」などと区別できないため。IME と同じルール）
// =========================


// =========================
// 1文字のかなの候補（先頭がガイド表示に使う標準表記）
// =========================
const SINGLE = {
    'あ': ['a'], 'い': ['i', 'yi'], 'う': ['u', 'wu', 'whu'], 'え': ['e'], 'お': ['o'],
    'か': ['ka', 'ca'], 'き': ['ki'], 'く': ['ku', 'cu', 'qu'], 'け': ['ke'], 'こ': ['ko', 'co'],
    'さ': ['sa'], 'し': ['shi', 'si', 'ci'], 'す': ['su'], 'せ': ['se', 'ce'], 'そ': ['so'],
    'た': ['ta'], 'ち': ['chi', 'ti'], 'つ': ['tsu', 'tu'], 'て': ['te'], 'と': ['to'],
    'な': ['na'], 'に': ['ni'], 'ぬ': ['nu'], 'ね': ['ne'], 'の': ['no'],
    'は': ['ha'], 'ひ': ['hi'], 'ふ': ['fu', 'hu'], 'へ': ['he'], 'ほ': ['ho'],
    'ま': ['ma'], 'み': ['mi'], 'む': ['mu'], 'め': ['me'], 'も': ['mo'],
    'や': ['ya'], 'ゆ': ['yu'], 'よ': ['yo'],
    'ら': ['ra'], 'り': ['ri'], 'る': ['ru'], 'れ': ['re'], 'ろ': ['ro'],
    'わ': ['wa'], 'ゐ': ['wyi'], 'ゑ': ['wye'], 'を': ['wo'],
    'が': ['ga'], 'ぎ': ['gi'], 'ぐ': ['gu'], 'げ': ['ge'], 'ご': ['go'],
    'ざ': ['za'], 'じ': ['ji', 'zi'], 'ず': ['zu'], 'ぜ': ['ze'], 'ぞ': ['zo'],
    'だ': ['da'], 'ぢ': ['di'], 'づ': ['du'], 'で': ['de'], 'ど': ['do'],
    'ば': ['ba'], 'び': ['bi'], 'ぶ': ['bu'], 'べ': ['be'], 'ぼ': ['bo'],
    'ぱ': ['pa'], 'ぴ': ['pi'], 'ぷ': ['pu'], 'ぺ': ['pe'], 'ぽ': ['po'],
    'ゔ': ['vu'],
    // 小さいかな
    'ぁ': ['xa', 'la'], 'ぃ': ['xi', 'li', 'xyi', 'lyi'], 'ぅ': ['xu', 'lu'],
    'ぇ': ['xe', 'le', 'xye', 'lye'], 'ぉ': ['xo', 'lo'],
    'ゃ': ['xya', 'lya'], 'ゅ': ['xyu', 'lyu'], 'ょ': ['xyo', 'lyo'],
    'ゎ': ['xwa', 'lwa'], 'ゕ': ['xka', 'lka'], 'ゖ': ['xke', 'lke'],
    'っ': ['xtu', 'ltu', 'xtsu', 'ltsu'],
    // 記号
    'ー': ['-'], '、': [','], '。': ['.'], '・': ['/'],
    '！': ['!'], '？': ['?'], '　': [' '],
};

// =========================
// 2文字のかな（拗音・外来音）の専用表記
// =========================
// ここに無い組み合わせでも「1文字目 + 小さいかな」（例: ki + xya）は常に受け付ける
const COMBO = {};

// 「き + ゃゅょ」型（子音 + y + 母音）
const YOON_ROWS = {
    'き': 'k', 'ぎ': 'g', 'に': 'n', 'ひ': 'h', 'び': 'b',
    'ぴ': 'p', 'み': 'm', 'り': 'r', 'ぢ': 'd',
};
for (const [kana, c] of Object.entries(YOON_ROWS)) {
    COMBO[kana + 'ゃ'] = [c + 'ya'];
    COMBO[kana + 'ぃ'] = [c + 'yi'];
    COMBO[kana + 'ゅ'] = [c + 'yu'];
    COMBO[kana + 'ぇ'] = [c + 'ye'];
    COMBO[kana + 'ょ'] = [c + 'yo'];
}

Object.assign(COMBO, {
    'しゃ': ['sha', 'sya'], 'しぃ': ['syi'], 'しゅ': ['shu', 'syu'], 'しぇ': ['she', 'sye'], 'しょ': ['sho', 'syo'],
    'ちゃ': ['cha', 'tya', 'cya'], 'ちぃ': ['tyi', 'cyi'], 'ちゅ': ['chu', 'tyu', 'cyu'],
    'ちぇ': ['che', 'tye', 'cye'], 'ちょ': ['cho', 'tyo', 'cyo'],
    'じゃ': ['ja', 'zya', 'jya'], 'じぃ': ['zyi', 'jyi'], 'じゅ': ['ju', 'zyu', 'jyu'],
    'じぇ': ['je', 'zye', 'jye'], 'じょ': ['jo', 'zyo', 'jyo'],
    'ふぁ': ['fa', 'fwa'], 'ふぃ': ['fi', 'fwi', 'fyi'], 'ふぅ': ['fwu'],
    'ふぇ': ['fe', 'fwe', 'fye'], 'ふぉ': ['fo', 'fwo'],
    'ふゃ': ['fya'], 'ふゅ': ['fyu'], 'ふょ': ['fyo'],
    'てぃ': ['thi'], 'てゅ': ['thu'], 'でぃ': ['dhi'], 'でゅ': ['dhu'],
    'とぅ': ['twu'], 'どぅ': ['dwu'],
    'うぃ': ['wi', 'whi'], 'うぇ': ['we', 'whe'], 'うぉ': ['who'],
    'いぇ': ['ye'],
    'ゔぁ': ['va'], 'ゔぃ': ['vi'], 'ゔぇ': ['ve'], 'ゔぉ': ['vo'], 'ゔゅ': ['vyu'],
    'つぁ': ['tsa'], 'つぃ': ['tsi'], 'つぇ': ['tse'], 'つぉ': ['tso'],
    'くぁ': ['kwa', 'qa'], 'くぃ': ['qi'], 'くぇ': ['qe'], 'くぉ': ['qo'],
    'ぐぁ': ['gwa'], 'すぃ': ['swi'],
});

// 小さいかな（2文字目として組み合わせられるもの）
const SMALL = new Set(['ぁ', 'ぃ', 'ぅ', 'ぇ', 'ぉ', 'ゃ', 'ゅ', 'ょ', 'ゎ']);

// 「ん」の候補
const N_PATTERNS_ANY  = ['n', 'nn', 'xn'];
const N_PATTERNS_SAFE = ['nn', 'xn'];

// 重ねて「っ」にできない先頭文字（母音・n・小文字用の x/l）
const NO_DOUBLE = new Set(['a', 'i', 'u', 'e', 'o', 'n', 'x', 'l']);


// =========================
// カタカナ → ひらがな
// =========================
export function toHiragana(str) {
    return str.replace(/[ァ-ヶ]/g,
        ch => String.fromCharCode(ch.charCodeAt(0) - 0x60));
}

// 重複を除いて順番を保つ
function unique(list) {
    return [...new Set(list)];
}

// 2つの候補リストの全組み合わせ
function product(a, b) {
    const out = [];
    for (const x of a) for (const y of b) out.push(x + y);
    return out;
}

// 1文字（かな以外）の候補
function literalPatterns(ch) {
    if (SINGLE[ch]) return SINGLE[ch];
    // 全角英数字 → 半角
    const code = ch.charCodeAt(0);
    if (code >= 0xff01 && code <= 0xff5e) ch = String.fromCharCode(code - 0xfee0);
    return [ch.toLowerCase()];
}


// =========================
// よみがな → ユニット配列
// =========================
// 返り値: [{ kana: 'しょ', patterns: ['sho', 'syo', ...] }, ...]
// patterns[0] がガイド表示に使う標準表記
export function buildUnits(reading) {
    const src = toHiragana(reading);
    const chars = [...src];

    // ① 1文字 or 2文字（拗音）のユニットに分ける
    const raw = [];
    for (let i = 0; i < chars.length; i++) {
        const ch   = chars[i];
        const next = chars[i + 1];

        if (ch === 'ん') {
            raw.push({ kana: 'ん', patterns: null }); // 後で決める
            continue;
        }

        if (next && SMALL.has(next) && SINGLE[ch] && !SMALL.has(ch) && ch !== 'っ') {
            const pair = ch + next;
            const patterns = unique([
                ...(COMBO[pair] || []),
                ...product(SINGLE[ch], SINGLE[next]),
            ]);
            raw.push({ kana: pair, patterns });
            i++;
            continue;
        }

        raw.push({ kana: ch, patterns: literalPatterns(ch) });
    }

    // ② 「っ」を次のユニットとくっつける（kko / xtuko の両方を受け付けるため）
    //    「ん」の候補は「っ」と合体した後の次ユニットを見て決めるので、後ろから処理する
    const units = [];
    for (let i = raw.length - 1; i >= 0; i--) {
        const u    = raw[i];
        const next = units[0]; // 1つ後ろのユニット（処理済み）

        if (u.kana === 'ん') {
            const needsSafe = !next || next.patterns.some(p => /^[aiueoyn]/.test(p));
            units.unshift({ kana: 'ん', patterns: needsSafe ? N_PATTERNS_SAFE : N_PATTERNS_ANY });
            continue;
        }

        if (u.kana === 'っ' && next && next.kana !== 'ん') {
            const doubled = next.patterns
                .filter(p => /^[a-z]/.test(p) && !NO_DOUBLE.has(p[0]))
                .flatMap(p => {
                    const list = [p[0] + p];
                    if (p.startsWith('ch')) list.push('t' + p); // っち → tchi も可
                    return list;
                });
            if (doubled.length > 0) {
                units[0] = {
                    kana: 'っ' + next.kana,
                    patterns: unique([...doubled, ...product(u.patterns, next.patterns)]),
                };
                continue;
            }
        }

        units.unshift(u);
    }

    return units;
}


// =========================
// 入力判定
// =========================
// ゲームの入力状態を持つオブジェクト
//   units:  buildUnits() の結果
//   index:  入力中のユニット番号
//   buffer: 入力中ユニットに打った文字
//   chosen: 確定したユニットごとの実際の打ち方
export function createTyping(reading) {
    return { units: buildUnits(reading), index: 0, buffer: '', chosen: [] };
}

function startsWithAny(patterns, prefix) {
    return patterns.some(p => p.startsWith(prefix));
}

// ユニットを確定して次へ進む
function commit(t) {
    t.chosen[t.index] = t.buffer;
    t.index++;
    t.buffer = '';
}

// キーを1つ処理する
// 返り値: { ok: 正しいキーか, completedUnits: 確定したユニット数, done: 単語を打ち終えたか }
export function typeKey(t, key) {
    const result = { ok: false, completedUnits: 0, done: false };
    if (t.index >= t.units.length) return result;

    const unit   = t.units[t.index];
    const newBuf = t.buffer + key;

    if (startsWithAny(unit.patterns, newBuf)) {
        t.buffer = newBuf;
        result.ok = true;

        const exact  = unit.patterns.includes(newBuf);
        const longer = unit.patterns.some(p => p.length > newBuf.length && p.startsWith(newBuf));
        const isLast = t.index === t.units.length - 1;

        // 完全一致し、これ以上伸びる候補が無ければ確定
        // （「ん」の n のように nn に伸びうる場合は次のキーを見るまで保留）
        if (exact && (!longer || isLast)) {
            commit(t);
            result.completedUnits = 1;
        }
    } else if (unit.patterns.includes(t.buffer)) {
        // 保留中だったユニット（例: ん の n）を確定し、キーを次のユニットとして判定
        const next = t.units[t.index + 1];
        if (next && startsWithAny(next.patterns, key)) {
            commit(t);
            const r = typeKey(t, key);
            result.ok = r.ok;
            result.completedUnits = 1 + r.completedUnits;
        }
    }

    result.done = t.index >= t.units.length;
    return result;
}

// ユニットごとの表示用ローマ字（確定分は実際の打ち方、入力中は打ち方に合う候補）
export function unitDisplays(t) {
    return t.units.map((u, i) => {
        if (i < t.index) return t.chosen[i];
        if (i === t.index && t.buffer) {
            return u.patterns.find(p => p.startsWith(t.buffer)) || u.patterns[0];
        }
        return u.patterns[0];
    });
}

// 画面表示用の情報
//   romaji:   全体のローマ字ガイド
//   typedLen: そのうち打ち終えた文字数
export function getDisplay(t) {
    const parts = unitDisplays(t);
    const typedLen = parts.slice(0, t.index).reduce((n, p) => n + p.length, 0) + t.buffer.length;
    return { romaji: parts.join(''), typedLen };
}

// 次に打つべきキー（ガイド表示の次の1文字）
export function expectedKey(t) {
    const { romaji, typedLen } = getDisplay(t);
    return romaji[typedLen] || '';
}
