import fs from 'node:fs/promises';
import path from 'node:path';

// Complete list of 46 Hiragana + 46 Katakana + 105 Core N5 Kanji
const HIRAGANA = [
  'あ','い','う','え','お',
  'か','き','く','け','こ',
  'さ','し','す','せ','そ',
  'た','ち','つ','て','と',
  'な','に','ぬ','ね','の',
  'は','ひ','ふ','へ','ほ',
  'ま','み','む','め','も',
  'や','ゆ','よ',
  'ら','り','る','れ','ろ',
  'わ','を','ん',
];

const KATAKANA = [
  'ア','イ','ウ','エ','オ',
  'カ','キ','ク','ケ','コ',
  'サ','シ','ス','セ','ソ',
  'タ','チ','ツ','テ','ト',
  'ナ','ニ','ヌ','ネ','ノ',
  'ハ','ヒ','フ','ヘ','ホ',
  'マ','ミ','ム','メ','モ',
  'ヤ','ユ','ヨ',
  'ラ','リ','ル','レ','ロ',
  'ワ','ヲ','ン',
];

const KANJI_N5 = [
  // Numbers & Quantity (13)
  '一','二','三','四','五','六','七','八','九','十','百','千','万',
  // Time & Calendar (15)
  '日','月','火','水','木','金','土','年','今','週','時','分','半','毎','先',
  // People & Body (15)
  '人','男','女','子','父','母','友','名','私','目','口','耳','手','足','力',
  // Nature & Place (15)
  '山','川','田','天','気','雨','花','空','電','車','駅','道','国','校','店',
  // Direction & Position (12)
  '上','下','中','外','右','左','前','後','北','南','東','西',
  // Adjectives & Sizes (13)
  '大','小','長','高','安','新','古','多','少','白','赤','青','明',
  // Verbs & Actions (22)
  '行','来','帰','食','飲','見','聞','読','書','話','言','買','休','立','入','出','会','作','生','学','語','円',
];

const ALL_CHARS = [...new Set([...HIRAGANA, ...KATAKANA, ...KANJI_N5])];

function charToHex5(ch) {
  return ch.codePointAt(0).toString(16).padStart(5, '0');
}

function parseKanjiVG(svgText) {
  const paths = [];
  const pathRegex = /<path\b[^>]*\bd="([^"]+)"[^>]*>/g;
  let match;
  while ((match = pathRegex.exec(svgText)) !== null) {
    paths.push(match[1].trim());
  }

  const numbers = [];
  const numRegex = /<text\b[^>]*transform="matrix\(\s*1\s+0\s+0\s+1\s+([0-9.+-]+)\s+([0-9.+-]+)\s*\)"[^>]*>(\d+)<\/text>/g;
  while ((match = numRegex.exec(svgText)) !== null) {
    numbers.push({
      x: Math.round(parseFloat(match[1]) * 10) / 10,
      y: Math.round(parseFloat(match[2]) * 10) / 10,
      n: parseInt(match[3], 10),
    });
  }

  return { strokes: paths, numbers };
}

async function fetchChar(ch, retries = 3) {
  const hex = charToHex5(ch);
  const url = `https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/${hex}.svg`;
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${ch} (${hex})`);
      const text = await res.text();
      const parsed = parseKanjiVG(text);
      if (parsed.strokes.length === 0) throw new Error(`No strokes found for ${ch}`);
      return { ch, ...parsed };
    } catch (err) {
      if (i === retries - 1) throw err;
      await new Promise((r) => setTimeout(r, 400 * (i + 1)));
    }
  }
}

async function main() {
  console.log(`Fetching KanjiVG SVG stroke data for ${ALL_CHARS.length} characters...`);
  const results = {};
  const failed = [];
  const CONCURRENCY = 16;

  for (let i = 0; i < ALL_CHARS.length; i += CONCURRENCY) {
    const batch = ALL_CHARS.slice(i, i + CONCURRENCY);
    const settled = await Promise.allSettled(batch.map((ch) => fetchChar(ch)));
    for (let j = 0; j < settled.length; j++) {
      const item = settled[j];
      const ch = batch[j];
      if (item.status === 'fulfilled') {
        results[ch] = {
          s: item.value.strokes,
          n: item.value.numbers.map((p) => [p.x, p.y]),
        };
      } else {
        failed.push({ ch, reason: String(item.reason) });
      }
    }
    process.stdout.write(`\rProgress: ${Math.min(i + CONCURRENCY, ALL_CHARS.length)}/${ALL_CHARS.length}`);
  }
  console.log('');

  if (failed.length > 0) {
    console.error('Failed characters:', failed);
    process.exitCode = 1;
  }

  const outPath = path.resolve('src/data/kanjivg-strokes.json');
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, JSON.stringify(results), 'utf8');
  console.log(`Saved ${Object.keys(results).length} characters to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
