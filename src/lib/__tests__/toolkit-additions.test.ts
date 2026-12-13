import {expect,it} from 'vitest'
import {convert} from '../chinese'
import {plain,readings} from '../pinyin'
import {checkDigit} from '../china-test'
import {payload} from '../qr-payload'
import {faviconFiles} from '../favicon'
import {fixContrast,ratio} from '../contrast'
import {shades,harmony,exportsFor} from '../color-harmony'
import {simulate} from '../color-blind'
import gradients from '@/data/gradients.json'
import cards from '@/data/chinese-colors.json'
import {resolveToolTarget} from '@/data/tools'
it('keeps native assets local and usable',()=>{
 expect(gradients).toHaveLength(180)
 expect(gradients.every(g=>g.gradient.length>=2&&g.gradient.every(x=>/^#[a-f0-9]{6}$/i.test(x.color)))).toBe(true)
 expect(cards).toHaveLength(161)
 expect(JSON.stringify(cards)).not.toContain('figure')
})
it('calculates WCAG and repairs foreground',()=>{
 expect(ratio('#000','#fff')).toBe(21)
 expect(ratio('#777','#fff')).toBeCloseTo(4.478,2)
 expect(ratio(fixContrast('#888','#fff'),'#fff')).toBeGreaterThanOrEqual(4.5)
 expect(simulate('#ff0000')[0]).toBe('#5e5e0d')
 expect(harmony('#ff0000','complementary')).toEqual(['#ff0000','#00ffff'])
 expect(shades('#123456')[10]).toBe('#123456')
 expect(Object.keys(exportsFor(['#fff']))).toHaveLength(5)
})
it('escapes QR payloads and redirects legacy URLs',()=>{
 expect(payload('WiFi',['a;b','x,y'])).toBe('WIFI:T:WPA;S:a\\;b;P:x\\,y;H:false;;')
 expect(payload('vCard',['A;B'])).toContain('FN:A\\;B')
 expect(payload('Geo',['91','0'])).toBe('')
 for(const key of ['qr-generator','qr-code-generator'])expect(resolveToolTarget(key)?.toolId).toBe('qr-toolkit')
})
it('includes both manifest icons and HTML links',()=>{
 const files=faviconFiles()
 expect(JSON.parse(new TextDecoder().decode(files['site.webmanifest'])).icons).toHaveLength(2)
 expect(new TextDecoder().decode(files['snippet.html'])).toContain('/favicon.ico')
})
it('reads phrases, surnames and initials',()=>{
 expect(readings('重庆重量银行行走').map(r=>plain(r.value))).toEqual('chong qing zhong liang yin hang xing zou'.split(' '))
 expect(readings('单',true)[0].value).toBe('shàn')
 expect(checkDigit('91350211M000100Y4')).toBe('6')
})
it.each('汉语:漢語 电脑:電腦 头发:頭髮 发展:發展 里面:裡面 后台:後臺 太阳:太陽 学习:學習 中国:中國 书店:書店 医院:醫院 医生:醫生 设计:設計 简体:簡體 繁体:繁體 台湾:臺灣 重庆:重慶 银行:銀行 天气:天氣 门口:門口 电话:電話 语言:語言'.split(' '))('converts %s',pair=>{
 const [a,b]=pair.split(':');expect(convert(a,'tw')).toBe(b)
})
it('supports alternate dictionaries',()=>{
 expect(convert('软件','twp')).toBe('軟體')
 expect(convert('軟體','cn')).toBe('软体')
 expect(convert('自定义','hk','自定义=ABC')).toBe('ABC')
})
