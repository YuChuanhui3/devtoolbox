const alphabet = '0123456789ABCDEFGHJKLMNPQRTUWXY';
const weights = [1, 3, 9, 27, 19, 26, 16, 17, 20, 29, 25, 13, 8, 24, 10, 30, 28];
export function checkDigit(body: string) {
  if (body.length !== 17 || [...body].some((c) => !alphabet.includes(c))) throw Error('Invalid credit code');
  return alphabet[(31 - ([...body].reduce((s, c, i) => s + alphabet.indexOf(c) * weights[i], 0) % 31)) % 31];
}
const pick = (s: string) => {
  const list = s.split(' ');
  return list[Math.floor(Math.random() * list.length)];
};
const random = (n: number, chars: string) =>
  Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
export function chinaSample() {
  const body = '91' + pick('110101 310101 440106 510104') + random(9, alphabet);
  return [
    pick('赵 钱 孙 李 周 吴 郑 王 冯 陈 褚 卫 张 欧阳') + pick('云舒 梓涵 安 佳宁 晓航 宇 青 岚 远 明轩'),
    pick('138 139 186 189 158 177') + random(8, '0123456789'),
    body + checkDigit(body),
    Array.from(
      { length: 5 },
      () =>
        pick('清晨 午后 周末 傍晚') +
        '，' +
        pick('我们 大家 同事们 朋友们') +
        pick('在公园 在街角 在院子里 在河边') +
        pick('散步 读书 聊天 画画') +
        '。',
    ).join(''),
  ].join('\n');
}
