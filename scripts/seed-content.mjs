// Seed the M0 built-in question pack (24 reviewed questions: 20 arithmetic within 10, 2 language, 2 life wisdom).
// Writes JSON into the content pack so runtime is data-driven. Edit the generated JSON in the parent/teacher flow or re-run this seed.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(__dirname, '..', 'src', 'content', 'packs', 'rongrong-meadow', 'questions');
fs.mkdirSync(OUT, { recursive: true });
const CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
function word(n) { return n <= 10 ? CN[n] : String(n); }
function reading(a, op, b) { return `${word(a)}${op === '+' ? '加' : '减'}${word(b)}等于几？`; }
function hintFor(a, op, b) {
  if (op === '+') return `从 ${a} 开始，接着往后数 ${b} 个：${Array.from({ length: b }, (_, i) => a + i + 1).join('、')}。`;
  return `从 ${a} 开始，往回数 ${b} 格：${Array.from({ length: b }, (_, i) => a - i - 1).join('、')}。`;
}
function explainFor(a, op, b, ans) {
  return op === '+' ? `${a} 和 ${b} 合起来是 ${ans}。` : `${a} 去掉 ${b}，还剩 ${ans}。`;
}
const math = [
  [1, '+', 2, 3, 1], [2, '+', 2, 4, 1], [1, '+', 3, 4, 1], [3, '-', 1, 2, 1], [4, '-', 2, 2, 1], [5, '-', 3, 2, 1],
  [4, '+', 1, 5, 1], [5, '-', 1, 4, 1], [6, '+', 2, 8, 2], [3, '+', 4, 7, 2], [5, '+', 4, 9, 2], [8, '-', 3, 5, 2],
  [7, '-', 2, 5, 2], [9, '-', 4, 5, 2], [10, '-', 3, 7, 2], [6, '+', 3, 9, 2], [4, '+', 5, 9, 2], [7, '+', 3, 10, 3],
  [10, '-', 4, 6, 3], [9, '+', 1, 10, 3]
];
const mathQs = math.map(([a, op, b, ans, diff], i) => {
  const wrongSets = [
    [ans - 1, ans + 1, ans + 2], [ans - 1, ans + 1, ans - 2], [ans + 1, ans + 2, ans - 1]
  ];
  const set = wrongSets[i % wrongSets.length].filter(n => n >= 1 && n !== ans);
  const values = Array.from(new Set([ans, ...set])).slice(0, 4).sort((x, y) => x - y);
  while (values.length < 3) values.push(Math.max(...values) + 1);
  const options = values.map(String); const answer = options.indexOf(String(ans));
  const visual = diff === 1 ? { kind: 'dots', a, b, op } : undefined;
  return {
    id: `math.builtin.${String(i + 1).padStart(2, '0')}`,
    type: 'choice', category: 'math', skill: op === '+' ? '10以内加法' : '10以内减法', difficulty: diff,
    prompt: `${a} ${op === '+' ? '+' : '−'} ${b} = ?`,
    readAloud: reading(a, op, b),
    options, answer,
    hint: hintFor(a, op, b), explain: explainFor(a, op, b, ans),
    ...(visual ? { media: { visual } } : {}),
    constraints: { maxNumber: 10, operators: [op] },
    tags: ['M0', '默认10以内', diff === 1 ? '实物起步' : diff === 2 ? '图画过渡' : '数字符号'],
    enabled: true, source: 'builtin'
  };
});
const fixed = [
  { id: 'lang.builtin.01', category: 'language', skill: '组词', difficulty: 1, prompt: '「花」和「园」合在一起，是哪个词？', readAloud: '花和园合在一起，是哪个词？', options: ['花园', '果园', '花园里'], answer: 0, hint: '花和园，手拉手就是花园。', explain: '花园就是开满花的地方。' },
  { id: 'lang.builtin.02', category: 'language', skill: '听音选图', difficulty: 1, prompt: '哪个小伙伴飞起来时，尾羽上的小铃铛会「叮铃」响？', readAloud: '哪个小伙伴飞起来时，尾羽上的小铃铛会叮铃响？', options: ['风铃雀', '露露蜗', '云朵羊'], answer: 0, hint: '风铃雀的尾羽上挂着一颗黄铜小铃铛。', explain: '风铃雀飞起来的时候，尾铃就会叮铃叮铃地唱歌。' },
  { id: 'life.builtin.01', category: 'life', skill: '安全常识', difficulty: 1, prompt: '看到红灯亮了，我们应该怎么做？', readAloud: '看到红灯亮了，我们应该怎么做？', options: ['停下来等一等', '快快跑过去', '闭上眼睛'], answer: 0, hint: '红灯是提醒大家先停下来的信号。', explain: '红灯停，绿灯行，安全最重要。' },
  { id: 'life.builtin.02', category: 'life', skill: '自然常识', difficulty: 1, prompt: '小树苗长大，最需要下面哪一组？', readAloud: '小树苗长大，最需要下面哪一组？', options: ['阳光和水', '糖果和玩具', '枕头和棉被'], answer: 0, hint: '叶子爱晒太阳，根儿爱喝水。', explain: '阳光、水和空气帮助小树苗慢慢长大。' }
];
const all = [...mathQs, ...fixed.map(q => ({ ...q, type: 'choice', media: {}, constraints: {}, tags: ['M0', '固定题'], enabled: true, source: 'builtin' }))];
fs.writeFileSync(path.join(OUT, 'builtin.json'), JSON.stringify(all, null, 2));
console.log('wrote', all.length, 'builtin questions to', OUT);
