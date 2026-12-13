import type { CategoryId, SubFeatureMeta, ToolMeta } from '@/types/tool';
import type { Locale } from '@/i18n/locale';
import { CATEGORIES } from './categories';

const RAW_TOOLS: ToolMeta[] = [
  {
    id: 'stamp-generator',
    name: '印章生成器',
    nameEn: 'Stamp Generator',
    category: 'image',
    description: '输入 1–4 个字符一键生成篆印，或自定义圆形、椭圆、方形等印章的文字、边框、颜色和做旧效果。支持实时预览和透明 PNG 下载。',
    descriptionEn: 'Make a quick seal from 1–4 characters or customize lettering, borders, color, and aging. Preview and download transparent PNGs locally.',
    tags: ['印章', '篆刻', '公章', '电子印章', 'seal', 'stamp', 'badge'],
    subFeatures: [
      { id: 'quick', name: { zh: '一键篆印', en: 'Quick seal' }, keywords: ['篆刻', '名章', '白文', 'seal'] },
      { id: 'custom', name: { zh: '自定义印章', en: 'Custom seal' }, keywords: ['公章', '合同章', '财务章', '质检章', 'stamp'] },
    ],
    icon: 'BadgeCheck',
    priority: 'P1',
    isNew: true,
  },
  { id: 'hold-up-sign', name: '小人举牌', nameEn: 'Hold Up Sign', category: 'image', description: '输入文字生成小人举牌图片，支持自动换行、随机造型和透明 PNG 下载，完全本地处理。', descriptionEn: 'Create a crowd holding your message, with random characters and local PNG export.', tags: ['举牌', '小人', '表情包', 'holdupsign'], icon: 'Image', priority: 'P1', isNew: true },
  { id: 'whiteboard', name: '白板', nameEn: 'Whiteboard', category: 'image', description: '完整白板工作区：无限画布、便签、连接线、思维导图、表格、模板、任务、评论、版本恢复与多格式导出，支持 Puter 云保存和协作。', descriptionEn: 'Full whiteboard workspace with templates, mind maps, tables, tasks, history, exports and optional Puter collaboration.', tags: ['白板', '绘图', 'whiteboard', 'canvas'], icon: 'PenTool', priority: 'P1', isNew: true, customDraft: true },
  { id: 'pdf-toolkit', name: 'PDF 工具箱', nameEn: 'PDF Toolkit', category: 'image', description: '完整 PDF 工作区：正文与图片编辑、批注、表单、签名、OCR、页面整理、脱敏、保护、比较和多格式导出。', descriptionEn: 'Full PDF workspace with text and image editing, annotations, forms, signatures, OCR, redaction and exports.', tags: ['pdf', '合并', '旋转', '页面'], icon: 'FileText', priority: 'P1', isNew: true, sensitive: true },
  // ---------------- 数据格式 ----------------
  {
    id: 'json-toolkit',
    subFeatures: [
    { id: 'code', name: { zh: '实体类生成', en: 'Code generation' }, keywords: ['json-to-code', 'json2code', 'json转代码', 'json转实体类', '实体类生成', '代码生成', 'typescript', 'java', 'go'] },
    { id: 'format', name: { zh: '格式化', en: 'Format' }, keywords: ['json格式化', '美化', '压缩', '校验', 'beautify', 'minify', 'validate'] },
    { id: 'path', name: { zh: 'JSONPath 查询', en: 'JSONPath' }, keywords: ['jsonpath', '路径查询', 'jp'] },
    { id: 'schema', name: { zh: 'Schema', en: 'Schema' }, keywords: ['json schema', 'schema校验', '生成schema'] },
    { id: 'diff', name: { zh: 'JSON 对比', en: 'JSON Diff' }, keywords: ['diff', '对比', '差异'] },
    { id: 'convert', name: { zh: '格式转换', en: 'Convert' }, keywords: ['xml', 'yaml', 'csv', 'ndjson', 'markdown', 'sql', 'properties', '互转', '转换', '文件批量转换'] },
    ],
    name: 'JSON 工具箱',
    nameEn: 'JSON Toolkit',
    category: 'data',
    description: '共享一份输入：格式化压缩校验、JSONPath 查询、Schema 校验生成、JSON 结构化对比，13 种语言实体类生成，以及 JSON/XML/YAML/CSV/NDJSON/Markdown/SQL/Properties/Query 九格式互转，支持拖入文件批量转换后打包下载。',
    descriptionEn: 'One shared input: format, minify, and validate JSON; query with JSONPath; validate or generate schemas; diff JSON structurally; generate entity classes in 13 languages; convert among JSON, XML, YAML, CSV, NDJSON, Markdown, SQL, Properties, and Query; and batch-convert dropped files for download.',
    tags: ['json', 'xml', 'yaml', 'csv', 'ndjson', 'markdown', 'sql', 'properties', 'query', '格式化', '压缩', '校验', '美化', 'jsonpath', '查询', 'schema', 'diff', '对比', '转换', '互转', '批量'],
    aliases: [
      'json2code', 'json转实体类', '实体类生成', '代码生成',
      'json',
      'json格式化',
      'json校验',
      'json美化',
      'json压缩',
      'minify',
      'beautify',
      'formatter',
      'jsonpath',
      'json path',
      'jp',
      '路径查询',
      'json schema',
      'jsonschema',
      'schema校验',
      'schema验证',
      '生成schema',
      'schema generator',
      'jsondiff',
      'json对比',
      'json差异',
      'json diff',
      '差异对比',
      '格式转换',
      '数据格式',
      '格式转换工具箱',
      '文件转换',
      '批量转换',
      'ndjson',
      'jsonl',
      'markdown表格',
      'sql insert',
      'json转yaml',
      'yaml转json',
      'json转xml',
      'xml转json',
      'json转csv',
      'csv转json',
      'json转query',
      'query转json',
      'properties转yaml',
      'yaml转properties',
      'json2yaml',
      'yaml2json',
      'json2xml',
      'xml2json',
      'json2csv',
      'csv2json',
      'json2query',
      'query2json',
      'xml',
      'yaml',
      'csv',
      'properties',
    ],
    icon: 'Braces',
    priority: 'P0',
    featured: true,
  },

  {
    id: 'codec-toolkit',
    subFeatures: [
    { id: 'base64', name: { zh: 'Base64', en: 'Base64' }, keywords: ['b64', 'base64编码', 'base64解码'] },
    { id: 'url', name: { zh: 'URL', en: 'URL' }, keywords: ['urlencode', 'urldecode', 'url编码'] },
    { id: 'unicode', name: { zh: 'Unicode', en: 'Unicode' }, keywords: ['u编码', 'unicode中文', '转义'] },
    { id: 'hex', name: { zh: 'Hex', en: 'Hex' }, keywords: ['十六进制', '16进制'] },
    { id: 'js-escape', name: { zh: 'JS 转义', en: 'JS Escape' }, keywords: ['escape', 'unescape', 'js字符串'] },
    { id: 'base-n', name: { zh: 'Base32/58/62/100', en: 'Base32/58/62/100' }, keywords: ['base32', 'base58', 'base62', 'base100'] },
    { id: 'gzip', name: { zh: 'Gzip', en: 'Gzip' }, keywords: ['压缩', '解压', 'deflate'] },
    { id: 'morse', name: { zh: '莫尔斯', en: 'Morse' }, keywords: ['摩斯密码', '莫斯电码', 'morse'] },
    ],
    name: '编码解码工具箱',
    nameEn: 'Codec Toolkit',
    category: 'encode',
    description: '共享一份输入：Base64、URL、Unicode 转义、Hex、JS 字符串转义、Base32/58/62/100、Gzip 压缩与莫斯电码，八类编解码一键切换。',
    descriptionEn: 'One shared input across eight codecs: Base64, URL, Unicode escapes, Hex, JavaScript string escapes, Base32/58/62/100, Gzip, and Morse code.',
    tags: ['base64', 'url', 'unicode', 'hex', 'escape', 'base32', 'base58', 'gzip', 'morse', '编码', '解码', '转义', '压缩', '解压'],
    aliases: ['b64', 'base64编码', 'urlencode', 'urldecode', 'url编码', 'utf8编码', 'utf8解码', '16进制编码', '网址十六进制', 'unicode编码', 'u编码', 'unicode中文互转', 'hex', '十六进制', 'escape', 'js转义', 'escape编码', 'escape加密', 'escape解密', 'base32编码', 'base32解码', 'base58编码', 'base62编码', 'base100编码', 'gzip加密', 'gzip解密', 'gzip压缩', 'gzip解压', 'deflate', '莫斯密码', '摩斯密码', '摩尔斯电码', 'morse加密', 'morse解密'],
    icon: 'Binary',
    priority: 'P0',
    featured: true,
  },
  {
    id: 'hash-toolkit',
    subFeatures: [
    { id: 'hash', name: { zh: '摘要计算', en: 'Digests' }, keywords: ['md5', 'sha', 'sha256', '文件哈希', 'gravatar'] },
    { id: 'pwdhash', name: { zh: 'Bcrypt/Scrypt', en: 'Bcrypt/Scrypt' }, keywords: ['bcrypt', 'scrypt', '口令哈希', '密码哈希'] },
    { id: 'htpasswd', name: { zh: 'htpasswd', en: 'htpasswd' }, keywords: ['apache', 'apr1', '认证文件'] },
    ],
    name: '哈希与口令工具箱',
    nameEn: 'Hash & Password Toolkit',
    category: 'encode',
    description: 'MD5/SHA 全家桶摘要（含文件与 Gravatar）、Bcrypt/Scrypt 口令哈希生成验证、htpasswd 认证行，三种哈希一键切换。',
    descriptionEn: 'Three hashing tools in one kit: MD5/SHA digests (with file and Gravatar modes), Bcrypt/Scrypt password hashing and verification, and htpasswd auth lines.',
    tags: ['md5', 'sha1', 'sha256', 'hash', '摘要', 'bcrypt', 'scrypt', 'htpasswd', '口令哈希'],
    aliases: ['md5', 'sha', 'sha256', 'md2', 'md4', 'sha3', 'keccak', 'shake', 'ripemd160', '文件哈希', 'email加密', 'gravatar', 'bcrypt加密', 'bcrypt生成', 'bcrypt验证', 'scrypt生成', 'scrypt验证', '密码哈希', 'htpasswd生成', 'apache密码文件', 'apr1加密', '{SHA}密码'],
    icon: 'Hash',
    priority: 'P0',
    featured: true,
    sensitive: true,
  },
  {
    id: 'crypto-toolkit',
    subFeatures: [
    { id: 'aes', name: { zh: 'AES', en: 'AES' }, keywords: ['aes加密', 'aes解密', 'gcm', 'cbc'] },
    { id: 'symcipher', name: { zh: '经典对称', en: 'Classic Symmetric' }, keywords: ['des', '3des', 'rc4', 'rabbit'] },
    { id: 'rsa', name: { zh: 'RSA', en: 'RSA' }, keywords: ['密钥对', '签名', '验签', 'pem'] },
    { id: 'jwt', name: { zh: 'JWT', en: 'JWT' }, keywords: ['token', 'jwt解析', 'jwt解码', '解码token'] },
    ],
    name: '加解密工具箱',
    nameEn: 'Cipher Toolkit',
    category: 'encode',
    description: 'AES-GCM/CBC、DES/3DES/Rabbit/RC4 经典对称算法、RSA 密钥对与签名验签、JWT 解析，四类加解密一键切换，全部本地处理。',
    descriptionEn: 'Four cipher tools in one kit: AES-GCM/CBC, classic symmetric DES/3DES/Rabbit/RC4, RSA key pairs with sign/verify, and JWT decoding — all processed locally.',
    tags: ['aes', 'des', 'rsa', 'jwt', '加密', '解密', 'crypto', '签名', '公私钥', 'token'],
    aliases: ['aes加密', '加密', 'des加密', 'des解密', '3des', 'tripledes', 'rabbit加密', 'rc4加密', 'rc4解密', 'rsa加密', 'rsa解密', 'rsa密钥生成', 'rsa2签名', '公私钥生成', 'pem密钥', 'jwt', 'token解析', 'jwt解析'],
    icon: 'Lock',
    priority: 'P0',
    featured: true,
    sensitive: true,
  },

  {
    id: '2fa',
    name: '2FA 验证',
    nameEn: '2FA Authenticator',
    category: 'encode',
    description: '生成动态验证码，支持自动刷新和二维码导入。',
    descriptionEn: 'Generate time-based codes from a key or otpauth link, with a live countdown and a setup QR code.',
    tags: ['2fa', 'totp', 'otp', '二步验证', '动态验证码', '身份验证器'],
    aliases: ['两步验证', '双因素认证', '双重验证', 'two-factor authentication', 'authenticator', 'f2a'],
    icon: 'ShieldCheck',
    priority: 'P1',
    isNew: true,
    sensitive: true,
  },

  // ---------------- 开发调试 ----------------
  {
    id: 'timestamp',
    name: '时间戳转换',
    nameEn: 'Timestamp Converter',
    category: 'dev',
    description: '时间戳与日期互转，自动识别秒 / 毫秒。',
    descriptionEn: 'Convert between timestamps and dates, auto-detecting seconds or milliseconds.',
    tags: ['时间戳', 'timestamp', '日期', 'unix'],
    aliases: ['timestamp', 'unix时间戳', '时间转换'],
    icon: 'Clock',
    priority: 'P0',
    featured: true,
  },
  {
    id: 'random-toolkit',
    subFeatures: [
    { id: 'uuid', name: { zh: 'UUID', en: 'UUID' }, keywords: ['uuid v4', 'guid', '生成uuid'] },
    { id: 'number', name: { zh: '随机数', en: 'Random Number' }, keywords: ['随机数', '整数', '范围', '骰子'] },
    { id: 'password', name: { zh: '密码', en: 'Password' }, keywords: ['强密码', '随机密码', '口令生成'] },
    ],
    name: '随机生成工具箱',
    nameEn: 'Random Generator Toolkit',
    category: 'dev',
    description: 'UUID v4 批量生成、指定范围的随机数、自定义字符集的高强度随机密码，三种随机数据一键切换，均基于 Web Crypto 随机源。',
    descriptionEn: 'Three random generators in one kit: batch UUID v4, ranged random numbers, and strong passwords with custom character sets, all backed by the Web Crypto random source.',
    tags: ['uuid', 'guid', '随机', '生成', '密码', 'password', '随机数', '数字'],
    aliases: ['guid', 'uuid生成', 'GUID生成', 'guid随机生成', 'GUID随机生成', 'password', '密码生成', 'mysql密码', 'postgresql密码', 'mariadb密码', '数据库密码', 'random', '随机数', '随机生成'],
    icon: 'Fingerprint',
    priority: 'P0',
    featured: true,
    sensitive: true,
  },
  {
    id: 'regex-toolkit',
    subFeatures: [
    { id: 'tester', name: { zh: '正则测试', en: 'Regex Tester' }, keywords: ['正则', 'regex', '匹配', '捕获组', '替换'] },
    { id: 'escape', name: { zh: '正则转义', en: 'Regex Escape' }, keywords: ['转义', '元字符'] },
    ],
    name: '正则表达式工具箱',
    nameEn: 'Regex Toolkit',
    category: 'dev',
    description: '实时测试正则表达式、高亮匹配与捕获组，并支持正则特殊字符转义与还原。',
    descriptionEn: 'Test regular expressions in real time with match highlighting and capture groups, plus escaping and unescaping regex special characters.',
    tags: ['正则', 'regex', '匹配', '测试', '转义'],
    aliases: ['regex', 'regexp', '正则测试', 'regex escape', '正则转义'],
    icon: 'Regex',
    priority: 'P0',
    featured: true,
    customDraft: true,
  },
  {
    id: 'dev-calc-toolkit',
    subFeatures: [
    { id: 'radix', name: { zh: '进制转换', en: 'Base Conversion' }, keywords: ['二进制', '十六进制', '八进制', '进制'] },
    { id: 'file-size', name: { zh: '文件大小', en: 'File Size' }, keywords: ['kb', 'mb', '字节', '容量换算'] },
    { id: 'crc', name: { zh: 'CRC 校验', en: 'CRC Check' }, keywords: ['crc32', '校验和', 'checksum'] },
    { id: 'ppi', name: { zh: 'PPI 计算', en: 'PPI Calc' }, keywords: ['像素密度', '屏幕', 'dpi'] },
    ],
    name: '开发换算计算工具箱',
    nameEn: 'Developer Calc Toolkit',
    category: 'dev',
    description: '进制转换、文件大小换算、CRC16/CRC32 校验与屏幕 PPI 计算，四类开发小计算器一键切换。',
    descriptionEn: 'Four developer calculators in one kit: number base conversion, file size conversion, CRC16/CRC32 checksums, and screen PPI calculation.',
    tags: ['进制', '二进制', '十六进制', '文件大小', 'byte', 'crc', 'crc32', 'crc16', '校验', 'ppi', 'dpi', '像素密度'],
    aliases: ['binary', 'hex', '进制转换', 'size', '字节换算', 'crc32计算', 'crc16计算', 'modbus校验', '循环冗余校验', 'ppi计算', '像素密度计算', '屏幕密度', 'dpi换算'],
    icon: 'Calculator',
    priority: 'P1',
    customDraft: true,
  },
  {
    id: 'dev-reference',
    subFeatures: [
    { id: 'http-status', name: { zh: '状态码', en: 'Status Codes' }, keywords: ['404', '502', 'http status'] },
    { id: 'http-headers', name: { zh: '请求头', en: 'Headers' }, keywords: ['header', '响应头字段'] },
    { id: 'http-methods', name: { zh: '方法', en: 'Methods' }, keywords: ['get', 'post', 'put', '动词'] },
    { id: 'ports', name: { zh: '端口', en: 'Ports' }, keywords: ['port', '常用端口'] },
    { id: 'mime-type', name: { zh: 'MIME', en: 'MIME' }, keywords: ['content-type', '文件类型'] },
    { id: 'linux-commands', name: { zh: 'Linux 命令', en: 'Linux Commands' }, keywords: ['shell', '命令速查', 'bash'] },
    { id: 'mqtt', name: { zh: 'MQTT', en: 'MQTT' }, keywords: ['物联网', 'topic', '订阅'] },
    ],
    name: '开发速查手册',
    nameEn: 'Developer Reference',
    category: 'dev',
    description: 'HTTP 状态码、请求头、方法、常用端口、MIME 类型、Linux 命令与 MQTT 报文七类开发速查合为一册，按分类搜索一键复制。',
    descriptionEn: 'Seven developer references in one handbook: HTTP status codes, headers, methods, common ports, MIME types, Linux commands, and MQTT packets—search by category and copy with one click.',
    tags: ['http', '状态码', 'header', '请求头', 'method', '请求方法', '端口', 'mime', 'linux', '命令', 'mqtt', '速查'],
    aliases: ['status', 'http status', '状态码', 'header', '请求头', 'method', '请求方法', 'port', '端口', 'mime', 'content-type', 'linux命令', '命令大全', 'shell命令', '运维命令', '杀死端口进程', '日志查询命令', '基础命令', '命令参数', 'mqtt报文', 'mqtt示例', 'mqtt代码', 'mosquitto', 'qos', '遗嘱消息', '物联网协议'],
    icon: 'BookOpen',
    priority: 'P0',
    featured: true,
  },
  {
    id: 'url-parser',
    name: 'URL 地址解析',
    nameEn: 'URL Parser',
    category: 'dev',
    description: '解析 URL 的协议、主机、路径、查询参数与锚点。',
    descriptionEn: 'Parse a URL into scheme, host, path, query parameters, and fragment.',
    tags: ['url', '解析', 'query', '链接'],
    aliases: ['url解析', 'url parse'],
    icon: 'Link2',
    priority: 'P0',
  },
  {
    id: 'cron-parser',
    name: 'Cron 表达式解析',
    nameEn: 'Cron Expression Parser',
    category: 'dev',
    description: '生成和解析 Cron 表达式，按时区预览运行时间。',
    descriptionEn: 'Build and parse Cron expressions with time zone previews.',
    tags: ['cron', '定时任务', '表达式'],
    aliases: ['cron', 'crontab'],
    icon: 'CalendarClock',
    priority: 'P1',
  },
  {
    id: 'code-format-toolkit',
    subFeatures: [
    { id: 'sql', name: { zh: 'SQL 格式化', en: 'SQL Format' }, keywords: ['sql', '美化sql'] },
    { id: 'web', name: { zh: 'HTML/CSS/JS 等格式化', en: 'Web & Code Format' }, keywords: ['html', 'css', 'js', 'ts', 'typescript', 'json', 'yaml', 'markdown', 'beautify', 'prettier'] },
    ],
    name: '代码格式化工具箱',
    nameEn: 'Code Formatter Toolkit',
    category: 'dev',
    description: '共享一份输入：SQL 格式化，HTML/CSS/JS/TS/JSON/YAML/Markdown 格式化与压缩，HTML 还能实体转义、反转义与标签清理。',
    descriptionEn: 'One shared input: SQL formatting, formatting and minification for HTML, CSS, JS, TS, JSON, YAML and Markdown, plus HTML entity escaping, unescaping and tag stripping.',
    tags: ['sql', 'html', 'css', 'javascript', 'typescript', 'json', 'yaml', 'markdown', '格式化', '压缩', '美化', '实体', '转义'],
    aliases: ['sql', 'sql美化', 'html格式化', 'css格式化', 'js格式化', 'ts格式化', 'typescript格式化', 'yaml格式化', 'markdown格式化', '代码压缩', 'web formatter', 'sql格式化', '代码格式化', 'html实体', 'html转义', 'html清理', 'html2text'],
    icon: 'FileCode2',
    priority: 'P1',
  },
  {
    id: 'link-parser-toolkit',
    subFeatures: [
    { id: 'proxy-link', name: { zh: '代理链接', en: 'Proxy Link' }, keywords: ['clash', 'v2ray', '订阅链接', '机场'] },
    { id: 'thunder-url', name: { zh: '迅雷链接', en: 'Thunder Link' }, keywords: ['thunder', 'xunlei', '迅雷'] },
    { id: 'torrent-magnet', name: { zh: '种子磁力', en: 'Torrent Magnet' }, keywords: ['magnet', 'bt', '磁力链', '种子'] },
    { id: 'type-7', name: { zh: 'Cisco Type7', en: 'Cisco Type-7' }, keywords: ['cisco', 'type 7', '思科'] },
    ],
    name: '链接解析工具箱',
    nameEn: 'Link Parser Toolkit',
    category: 'dev',
    description: 'VMess/SS/SSR 代理链接、迅雷/快车/旋风下载链接、种子转磁力、Cisco Type7 口令，四类链接与口令解析器合为一箱，字段全部本地编辑不上传。',
    descriptionEn: 'Four link and credential parsers in one kit: vmess/ss/ssr proxy links, thunder/flashget/qqdl download links, torrent-to-magnet, and Cisco Type 7 passphrases — fields edited locally and never uploaded.',
    tags: ['vmess', 'shadowsocks', 'ssr', '代理链接', '迅雷', '快车', '旋风', '下载链接', 'torrent', 'magnet', 'btih', '种子', 'cisco', 'type7', '思科'],
    aliases: ['vmess解析', 'ss链接解析', 'ssr解析', '节点转换', 'shadowsocks链接', '迅雷链接转换', '迅雷解密', '快车链接', '旋风链接', 'qqdl', '种子转磁力', '磁力链接生成', 'btih计算', 'torrent解析', 'type7加密', 'type7解密', '思科type7', 'type 7'],
    icon: 'Router',
    priority: 'P1',
    sensitive: true,
  },
  {
    id: 'ssl-cert',
    name: '自签名证书生成',
    nameEn: 'Self-Signed Certificate Generator',
    category: 'dev',
    description: '本地签发 RSA 2048/4096 自签名 X.509 证书，下载 private_key.pem 与 certificate.pem。',
    descriptionEn: 'Issue RSA 2048/4096 self-signed X.509 certificates locally, with private_key.pem and certificate.pem downloads.',
    tags: ['ssl', '证书', '自签名', 'pem'],
    aliases: ['自签名证书', 'ssl证书生成', 'https证书', '证书生成器'],
    icon: 'GlobeLock',
    priority: 'P2',
    sensitive: true,
  },
  {
    id: 'identity-toolkit',
    subFeatures: [
      { id: 'china', name: { zh: '中文测试数据', en: 'Chinese test data' }, keywords: ['中文测试数据', 'chinese test data'] },
    { id: 'card', name: { zh: '虚拟银行卡', en: 'Bank Card' }, keywords: ['银行卡', '信用卡', '测试卡'] },
    { id: 'address', name: { zh: '虚拟地址', en: 'Virtual Address' }, keywords: ['地址生成', '收货地址', 'identity'] },
    ],
    name: '虚拟身份生成',
    nameEn: 'Identity Generator',
    category: 'dev',
    description: '按场景生成测试用虚拟身份：银联卡号/身份证/手机号批量生成，或按国家生成完整地址资料（美英加澳日德中），校验位均合法，仅供开发测试。',
    descriptionEn: 'Generate test identities by scenario: batch UnionPay card, ID, and mobile numbers, or full country-based address profiles (US, UK, Canada, Australia, Japan, Germany, China) with valid check digits, for development testing only.',
    tags: ['银行卡', '身份证', '手机号', '地址', '身份', '测试数据', '生成器', 'fake'],
    aliases: ['中文测试数据', 'Chinese test data', '银行卡号生成', '身份证生成', '测试卡号', '借记卡', '随机身份', '假地址', '虚拟身份', '美国地址', '随机地址', '测试资料'],
    icon: 'Fingerprint',
    priority: 'P1',
  },

  // ---------------- 文本处理 ----------------
  {
    id: 'text-toolkit',
    subFeatures: [
      { id: 'chinese', name: { zh: '繁简转换', en: 'Chinese Convert' }, keywords: ['繁简转换', 'chinese convert'] },
      { id: 'pinyin', name: { zh: '拼音', en: 'Pinyin' }, keywords: ['拼音', 'pinyin'] },
    { id: 'count', name: { zh: '字数统计', en: 'Word Counter' }, keywords: ['字数', '字符数', '统计', 'word count', '段落'] },
    { id: 'occurrence', name: { zh: '出现次数', en: 'Occurrence Counter' }, keywords: ['词频', '频率', '出现次数', 'count'] },
    { id: 'sort', name: { zh: '文本排序', en: 'Text Sorter' }, keywords: ['排序', 'sort', '倒序', '随机排序'] },
    { id: 'dedupe', name: { zh: '文本去重', en: 'Text Dedupe' }, keywords: ['去重', '重复行', 'dedupe'] },
    { id: 'case', name: { zh: '大小写转换', en: 'Case Converter' }, keywords: ['大小写', '驼峰', 'camelCase', 'snake_case', '命名'] },
    { id: 'multiline', name: { zh: '多行处理', en: 'Multi-Line Processor' }, keywords: ['多行', '前缀', '后缀', '行号', '批量替换'] },
    { id: 'diff', name: { zh: '文本对比', en: 'Text Diff' }, keywords: ['diff', '对比', '差异', '代码对比'] },
    { id: 'unicode', name: { zh: 'Unicode 编解码', en: 'Unicode Codec' }, keywords: ['ascii', 'ascil', 'ascii unicode', '中文转unicode', 'unicode转中文', 'unicode escape'] },
    { id: 'ascii', name: { zh: '文字转字符画', en: 'Text to ASCII Art' }, keywords: ['文字转ascii', '文本转字符画', 'ascii art generator', 'text to ascii', 'ascii banner', 'figlet', 'taag', '艺术字'] },
    ],
    name: '文本工具箱',
    nameEn: 'Text Toolkit',
    category: 'text',
    description: '共享一份输入：字数统计、出现次数、按行排序、去重、大小写与命名风格转换、多行批量处理、文本 / 代码差异对比和 Unicode 编解码。也可使用 FIGlet 字体生成字符画并导出 TXT 或 PNG。',
    descriptionEn: 'One shared input for eight text utilities: character and word counting, occurrence ranking, line sorting, dedupe, case and naming-style conversion, multi-line batch processing, text / code diffing, and Unicode encoding and decoding. Generate FIGlet art and export it as TXT or PNG.',
    tags: ['字数', '统计', '词频', '排序', '去重', '大小写', '多行', '对比', 'diff', '文本', 'ascii art', 'figlet', 'taag', '字符画', '艺术字'],
    aliases: ['繁简转换', 'Chinese Convert', '拼音', 'Pinyin', '字数统计', '词频统计', '文本排序', '文本去重', '去重', '大小写转换', '驼峰', '多行处理', '文本对比', '代码对比', '文字对比', 'diff', 'sort', 'dedupe', 'case', '文字转字符画', '文字转ascii', '文本转字符画', 'text to ascii art', 'ascii art generator', 'ascii banner'],
    icon: 'Type',
    priority: 'P0',
    customDraft: true,
  },
  {
    id: 'design-toolkit',
    name: '前端设计工具箱',
    nameEn: 'Frontend Design Toolkit',
    category: 'dev',
    description: '可视化编辑异形圆角、CSS 渐变和裁剪、SVG 分隔线与新拟态效果，支持复制代码和分享配置。提供 HEX、RGB、HSL 颜色互转及实时预览。',
    descriptionEn: 'Live generators for border radius, CSS gradients, clip paths, SVG dividers, and neumorphism, with copyable code and shareable settings. Convert HEX, RGB, and HSL colors with live preview.',
    tags: ['css', 'svg', '前端', '设计', '颜色', 'color', 'hex', 'rgb', 'hsl'],
    aliases: ['调色板', 'Palette', '对比度', 'Contrast', '色盲模拟', 'Color Blindness', '颜色转换', 'color converter', 'color', 'rgb', 'hex颜色'],
    subFeatures: [
      { id: 'palette', name: { zh: '调色板', en: 'Palette' }, keywords: ['调色板', 'palette'] },
      { id: 'contrast', name: { zh: '对比度', en: 'Contrast' }, keywords: ['对比度', 'contrast'] },
      { id: 'blind', name: { zh: '色盲模拟', en: 'Color Blindness' }, keywords: ['色盲模拟', 'color blindness'] },
      { id: 'radius', name: { zh: '异形圆角', en: 'Border Radius' }, keywords: ['border-radius', '圆角', 'fancy border radius'] },
      { id: 'gradient', name: { zh: 'CSS 渐变', en: 'CSS Gradient' }, keywords: ['linear-gradient', '渐变', 'gradient generator'] },
      { id: 'clip', name: { zh: 'CSS 裁剪', en: 'CSS Clip Path' }, keywords: ['clip-path', 'clippy', '裁剪', 'polygon'] },
      { id: 'divider', name: { zh: 'SVG 分隔线', en: 'SVG Shape Divider' }, keywords: ['shape divider', '分隔线', '波浪'] },
      { id: 'neumorphism', name: { zh: '新拟态', en: 'Neumorphism' }, keywords: ['box-shadow', '拟态', 'soft ui'] },
      { id: 'color', name: { zh: '颜色转换', en: 'Color Converter' }, keywords: ['hex颜色', 'hex', 'rgb', 'rgba', 'hsl', 'hsla'] },
    ],
    icon: 'Palette',
    priority: 'P1',
    isNew: true,
  },
  {
    id: 'latex-editor',
    name: 'LaTeX 公式编辑器',
    nameEn: 'LaTeX Formula Editor',
    category: 'text',
    description: '实时预览和可视化编辑数学公式，导出图片、MathML 和可编辑的 Word 公式，并可按需识别图片、PDF 或使用 AI 助手。',
    descriptionEn: 'Preview and edit equations, export images, MathML and editable Word equations, or opt in to image OCR, PDF OCR and AI assistance.',
    processingNote: {
      zh: '公式编辑、预览和导出在本地完成。使用识别或 AI 助手时，提交内容会发送给 Puter。',
      en: 'Editing, preview, and exports run locally. OCR and AI requests send the submitted content to Puter.',
    },
    tags: ['latex', '数学公式', '公式编辑', 'mathjax', 'mathml', 'omml', 'typst', '公式识别'],
    aliases: ['latex公式', '数学公式编辑器', 'latexlive', 'equation editor', 'formula editor'],
    subFeatures: [
      { id: 'image', name: { zh: '图片公式识别', en: 'Image formula OCR' }, keywords: ['图片转latex', '公式ocr', 'image to latex'] },
      { id: 'pdf', name: { zh: 'PDF 公式识别', en: 'PDF formula OCR' }, keywords: ['pdf转latex', 'pdf公式识别', 'pdf to latex'] },
      { id: 'assistant', name: { zh: 'AI 公式助手', en: 'AI formula assistant' }, keywords: ['ai公式', '公式生成', 'ai latex'] },
    ],
    icon: 'Calculator',
    priority: 'P1',
    isNew: true,
  },
  {
    id: 'mermaid-editor',
    name: 'Mermaid 编辑器',
    nameEn: 'Mermaid Editor',
    category: 'text',
    description: '本地编写并实时预览 Mermaid 图表，支持模板、语法错误提示、本地草稿与 MMD、SVG、PNG 导出。',
    descriptionEn: 'Write and preview Mermaid diagrams locally with templates, syntax errors, drafts, and MMD, SVG, and PNG exports.',
    tags: ['mermaid', '流程图', '时序图', '甘特图', 'flowchart', 'diagram', 'gantt'],
    icon: 'FileCode2',
    priority: 'P1',
    isNew: true,
  },
  {
    id: 'markdown-editor',
    name: 'Markdown 实时渲染',
    nameEn: 'Markdown Live Renderer',
    category: 'text',
    description: '左右分栏实时预览，代码块语法高亮与 Mermaid 图表，支持同步滚动、自动保存与导出。',
    descriptionEn: 'Side-by-side live preview with syntax-highlighted code blocks, Mermaid diagrams, synchronized scrolling, auto-save, and export.',
    tags: ['markdown', 'md', '编辑器', '预览', 'html', '代码高亮'],
    aliases: ['md', 'markdown', 'md渲染', 'markdown代码高亮'],
    icon: 'FileText',
    priority: 'P0',
    featured: true,
    customDraft: true,
  },

  // ---------------- 图像处理 ----------------
  {
    id: 'text-to-handwriting',
    subFeatures: [
      {id:'quick',name:{zh:'快速转换',en:'Quick'},keywords:['手写']},
      {id:'overlay',name:{zh:'照片叠加',en:'Photo overlay'},keywords:['照片叠加','photo overlay']},
      {id:'replace',name:{zh:'字体替换',en:'Replace lettering'},keywords:['OCR','字体替换']},
      {id:'advanced',name:{zh:'高级排版',en:'Advanced'},keywords:['高级排版','排版']},
    ],
    name: '手写文稿生成',
    nameEn: 'Text to Handwriting',
    category: 'image',
    description: '将中英文文字排成手写文稿，自定义字体、纸张与墨色，自动分页并导出 PNG 或 PDF。',
    descriptionEn: 'Turn text into handwritten pages with custom fonts, paper, and ink, then export PNG or a multipage PDF.',
    tags: ['手写体', '文本转图片', '信纸', '手写字体', 'Word', 'docx', '打印', 'DPI', 'handwriting', 'png', 'pdf'],
    aliases: ['照片叠加','photo overlay','字体替换','高级排版','文字转手写', '手写体文稿生成器', '手写模拟器', 'text to handwriting'],
    icon: 'NotebookPen',
    priority: 'P1',
    isNew: true,
  },
  {
    id: 'image-toolkit',
    name: '图片工作台',
    nameEn: 'Image Workbench',
    category: 'image',
    description: '本地批量压缩、目标大小优化、JPG/PNG/WebP/ICO/GIF/AVIF 互转、图片 Base64 编解码及字符画，切换页签保留文件和结果。',
    descriptionEn: 'Local batch compression, target-size optimization, JPG/PNG/WebP/ICO/GIF/AVIF conversion, image Base64 encoding and decoding, and ASCII art. Tabs retain files and results.',
    tags: ['图片', '压缩', 'image', 'jpg', 'png', 'webp', 'base64', 'data url', '目标大小', '格式转换'],
    aliases: ['ico', 'gif', 'avif', 'compress', '图片压缩', '压缩到', 'target size', 'convert', '图片转换', '图片base64', 'base64图片', 'dataurl', 'image base64'],
    subFeatures: [
      { id: 'compress', name: { zh: '图片压缩', en: 'Compress' }, keywords: ['compress', '压缩到', 'target size'] },
      { id: 'convert', name: { zh: '图片格式转换', en: 'Convert' }, keywords: ['convert', 'jpg', 'png', 'webp', 'ico', 'gif', 'avif'] },
      { id: 'base64', name: { zh: '图片 Base64', en: 'Image Base64' }, keywords: ['图片base64', 'base64图片', 'dataurl'] },
      { id: 'ascii', name: { zh: '图片转字符画', en: 'Image to ASCII' }, keywords: ['img2txt', 'ascii art', '彩色字符画', '图片转ascii'] },
    ],
    icon: 'ImageDown',
    priority: 'P0',
    featured: true,
  },
  {
    id:'favicon-generator',
    name:'Favicon 生成器',
    nameEn:'Favicon Generator',
    category:'image',
    description:'从图片、文字或图标生成多尺寸网站图标与清单，打包下载。',
    descriptionEn:'Create favicon sets from images, text or icons and download a ZIP with a manifest.',
    tags:['favicon','ico','网站图标'],aliases:['网站图标','apple touch icon'],icon:'Image',priority:'P1',
  },
  {
    id: 'qr-toolkit',
    subFeatures: [
      { id: 'generate', name: { zh: '二维码生成', en: 'QR Code Generator' }, keywords: ['二维码生成', 'qr code generator'] },
      { id: 'decode', name: { zh: '二维码解码', en: 'QR Decode' }, keywords: ['二维码解码', 'qr decode'] },
      { id: 'batch', name: { zh: '批量二维码', en: 'Batch QR' }, keywords: ['批量二维码', 'batch qr'] },
      { id: 'templates', name: { zh: '二维码模板', en: 'QR Templates' }, keywords: ['二维码模板', 'qr templates'] },],
    name: '二维码工具箱',
    nameEn: 'QR Toolkit',
    category: 'image',
    description: '生成、识别与批量打包二维码，支持相机扫描、WiFi 和名片模板。',
    descriptionEn: 'Generate, scan and batch export QR codes with WiFi and contact templates.',
    tags: ['二维码', 'qrcode', 'qr', 'url', '生成', '下载'],
    aliases: ['二维码生成', 'QR Code Generator', '二维码解码', 'QR Decode', '批量二维码', 'Batch QR', '二维码模板', 'QR Templates', '二维码生成', '生成二维码', 'qrcode生成器', 'qr code'],
    icon: 'QrCode',
    priority: 'P1',
  },

  // ---------------- 网络工具 ----------------
  {
    id: 'nginx-config',
    name: 'Nginx 配置生成器',
    nameEn: 'Nginx Config Generator',
    category: 'network',
    description: '为多个站点生成 Nginx 配置，支持 HTTPS、反向代理、PHP、Django、Docker 和静态站点，实时预览并打包下载。',
    descriptionEn: 'Generate multi-site Nginx configurations for HTTPS, reverse proxies, PHP, Django, Docker, and static sites. Preview and download the files as a ZIP.',
    tags: ['nginx', 'nginx.conf', '反向代理', 'https', 'certbot', 'docker'],
    aliases: ['nginxconfig', 'nginx配置', 'nginx配置生成', 'reverse proxy'],
    icon: 'Server',
    priority: 'P1',
    isNew: true,
  },
  {
    id: 'ip-toolkit',
    subFeatures: [
    { id: 'query', name: { zh: '归属查询', en: 'IP Lookup' }, keywords: ['ip查询', '归属地', 'ipwho'] },
    { id: 'number', name: { zh: 'IP ↔ 整数', en: 'IP ↔ Number' }, keywords: ['整数转换', 'long', '无符号'] },
    { id: 'subnet', name: { zh: '子网计算', en: 'Subnet' }, keywords: ['cidr', '掩码', '网段', '子网'] },
    { id: 'my', name: { zh: '我的 IP', en: 'My IP' }, keywords: ['出口ip', '公网ip', '本机ip'] },
    { id: 'nearby', name: { zh: '就近查询', en: 'Nearby' }, keywords: ['定位', '地图', '周边'] },
    { id: 'generators', name: { zh: '随机生成', en: 'Generators' }, keywords: ['随机ip', 'mac地址', '生成mac'] },
    ],
    name: 'IP 与网络地址工具箱',
    nameEn: 'IP Toolkit',
    category: 'network',
    description: '共享一个 IP 输入：归属地查询、IP↔数字转换、子网掩码计算；另有出口 IP、IP 定位地图、随机 IP 与 MAC 地址生成，六个面板一键切换。',
    descriptionEn: 'One shared IP input across geolocation lookup, IP↔number conversion, and subnet-mask calculation, plus egress IP, map locating, and random IP / MAC generators — six panels in one kit.',
    tags: ['ip', 'ipv4', 'ipv6', '子网', '掩码', 'cidr', '归属地', '定位', 'mac', '公网', '转换'],
    aliases: ['ip随机生成', '随机ip', '生成ip地址', 'ipv6生成', 'ip转数字', '数字转ip', 'ip地址转换数字', '子网掩码', '掩码换算', 'cidr计算', '子网计算', '获取ip', '我的ip', '查ip', '公网ip查询', 'ip查询', 'ip归属地', '查询ip信息', 'ip定位', 'ip查周边', 'ip地图', 'mac地址生成', '生成mac', '物理地址生成'],
    icon: 'Network',
    priority: 'P0',
    featured: true,
  },
  {
    id: 'webmaster-toolkit',
    subFeatures: [
    { id: 'robots', name: { zh: 'robots.txt', en: 'robots.txt' }, keywords: ['爬虫', 'seo', 'robots'] },
    { id: 'badge', name: { zh: '徽章', en: 'Badge' }, keywords: ['shields', 'svg徽章', 'skill badge'] },
    ],
    name: '站长工具',
    nameEn: 'Webmaster Toolkit',
    category: 'network',
    description: 'robots.txt 规则配置（分组 Allow/Disallow、Sitemap、抓取延迟）与 shields.io 风格徽章生成（SVG 预览与引用代码），两个站长生成器合为一箱。',
    descriptionEn: 'Two webmaster generators in one kit: a robots.txt builder with grouped Allow/Disallow, Sitemap and crawl delay, and a shields.io-style badge maker with SVG preview and embed code.',
    tags: ['robots', 'txt', '爬虫', 'seo', 'sitemap', 'badge', '徽章', 'shields', 'svg', 'markdown', 'readme'],
    aliases: ['robots生成', 'robots文件', '爬虫协议文件', '徽章生成', 'shields badge', 'README徽章'],
    icon: 'Bot',
    priority: 'P1',
  },
  {
    id: 'browser-toolkit',
    subFeatures: [
      { id: 'info', name: { zh: '浏览器信息', en: 'Browser Info' }, keywords: ['navigator', '指纹', '屏幕'] },
      { id: 'cookie', name: { zh: 'Cookie', en: 'Cookie' }, keywords: ['cookie查看', 'cookie编辑'] },
      { id: 'random', name: { zh: '随机 UA', en: 'Random UA' }, keywords: ['ua随机生成', '随机ua', '随机useragent', 'ua生成器', '伪造ua', 'random user-agent'] },
      { id: 'collection', name: { zh: 'UA 大全', en: 'UA Library' }, keywords: ['常用ua', 'ua大全', 'ua列表', 'useragent大全', '常用user-agent', 'user-agent 示例'] },
      { id: 'parser', name: { zh: 'UA 解析', en: 'UA Parser' }, keywords: ['ua解析', '解析ua', '识别浏览器', 'user-agent解析', 'user-agent parser'] },
      { id: 'risk', name: { zh: '环境自检', en: 'Risk Score' }, keywords: ['风险自检', '环境评分', 'WebRTC', 'DNS 连通性', '字体检测', 'environment check'] },
    ],
    name: '浏览器检测工具箱',
    nameEn: 'Browser Toolkit',
    category: 'network',
    description: '自检浏览器环境信号，查看屏幕、时区及 WebGL 等信息，查看本站可读 Cookie 和解析 Cookie 头，并支持随机生成、查阅和解析 User-Agent。',
    descriptionEn: 'Check environment signals and inspect screen, time zone, and WebGL, view readable site cookies and parse Cookie headers, or generate, browse, and parse User-Agent strings.',
    tags: ['浏览器', '信息', 'navigator', '屏幕', 'webgl', 'ua', 'cookie', '会话', '解析', 'useragent', '随机', '设备', '伪造', '爬虫', '大全'],
    aliases: ['环境自检', 'Risk Score', '风险自检', '环境评分', 'WebRTC', 'DNS 连通性', '字体检测', 'environment check', '浏览器信息', '我的浏览器', '浏览器检测', 'cookie查询', '查看cookie', 'cookie解析', 'UA 工具箱', 'User-Agent Toolkit', 'ua', 'useragent', 'ua随机生成', '随机ua', '随机useragent', 'ua生成器', '常用ua', 'ua大全', 'useragent大全', '常用user-agent', 'ua解析', '解析ua', 'user-agent解析'],
    icon: 'MonitorSmartphone',
    priority: 'P1',
    sensitive: true,
  },
  {
    id: 'mcp-inspector',
    name: 'MCP 调试工具',
    nameEn: 'MCP Inspector',
    category: 'network',
    description: '通过 Streamable HTTP 或 SSE 连接 MCP 服务，查看服务能力、调用工具、读取资源和获取提示词。',
    descriptionEn: 'Connect to MCP servers over Streamable HTTP or SSE to inspect capabilities, call tools, read resources, and get prompts.',
    tags: ['mcp', 'model context protocol', 'streamable http', 'sse', 'json-rpc', '调试'],
    aliases: ['MCP 调试', 'MCP Inspector', 'MCP 客户端', 'MCP 测试'],
    icon: 'Network',
    priority: 'P1',
    sensitive: true,
    connectsToServer: true,
  },
  {
    id: 'http-simulator',
    name: 'API 工作台',
    nameEn: 'API Workbench',
    category: 'network',
    description: '本地 API 工作台：REST、GraphQL、WebSocket / SSE / Socket.IO / MQTT、集合运行器、脚本与测试、curl 导入和代码生成；集合与环境保存在浏览器，无需账号或数据库。',
    descriptionEn: 'Local API workspace: REST, GraphQL, WebSocket / SSE / Socket.IO / MQTT, collection runner, scripts and tests, curl imports and code generation. Collections and environments stay in your browser; no accounts or database.',
    tags: ['http', '请求', '调试', 'api', 'post', 'get', 'swagger', 'openapi', 'mock', '压测', 'postman', 'jmeter', 'websocket', 'ws', 'wss', '长连接', 'graphql', 'sse', 'oauth', 'socket.io', 'mqtt', '集合运行器', 'har', '脚本', '断言', '代码生成', 'multipart'],
    aliases: ['curl转python', 'curl转php', 'curl转java', 'curl转go', 'curl转nodejs', 'curl命令转换', 'http请求', '模拟请求', '在线请求', 'api调试', 'api工作台', '在线postman', 'postman替代', '接口测试', '接口调试', 'swagger', 'openapi', 'mock接口', '假接口', '挡板', 'jmeter', '压测工具', 'http压测', '接口压测', '模拟websocket', 'websocket测试', 'websocket客户端', 'ws在线', 'ws测试', 'wss', '长连接测试', 'graphql客户端', 'graphql调试', '接口脚本', '接口自动化', '断言测试', 'har查看', 'har导入', '请求转代码', '代码生成'],
    sensitive: true,
    subFeatures: [
      { id: 'request', name: { zh: '请求', en: 'Request' }, keywords: ['http', 'get', 'post', '请求头', 'curl', '集合', 'collection', '环境变量', 'history', '参数表格', 'multipart', 'oauth', 'sse', '事件流'] },
      { id: 'websocket', name: { zh: '实时 · WebSocket', en: 'Realtime · WebSocket' }, keywords: ['websocket', 'ws', 'wss', '长连接', '子协议', 'subprotocol', '实时', '推送', '消息'] },
      { id: 'mqtt', name: { zh: '实时 · MQTT', en: 'Realtime · MQTT' }, keywords: ['mqtt', 'broker', '订阅', '发布', '物联网'] },
      { id: 'socketio', name: { zh: '实时 · Socket.IO', en: 'Realtime · Socket.IO' }, keywords: ['socket.io', 'socketio', '事件', '实时'] },
      { id: 'sse', name: { zh: '实时 · SSE', en: 'Realtime · SSE' }, keywords: ['sse', 'server sent events', '事件流'] },
      { id: 'openapi', name: { zh: 'OpenAPI', en: 'OpenAPI' }, keywords: ['swagger', '接口文档', 'yaml', 'rest', 'open api'] },
      { id: 'mock', name: { zh: 'Mock', en: 'Mock' }, keywords: ['模拟数据', '假接口', '挡板', 'mockserver', 'mock 服务'] },
      { id: 'stress', name: { zh: '压测', en: 'Stress' }, keywords: ['jmeter', '负载', '并发', 'rps', 'benchmark', '压测'] },
      { id: 'graphql', name: { zh: 'GraphQL', en: 'GraphQL' }, keywords: ['graphql', 'gql', 'query', 'variables', 'operationname', '接口查询'] },
      { id: 'scripts', name: { zh: '脚本与断言', en: 'Scripts & Tests' }, keywords: ['脚本', 'pre-request', 'prerequest', 'tests', '断言', 'pm.test', 'pm.expect', '自动化'] },
      { id: 'codegen', name: { zh: '代码生成', en: 'Code Generation' }, keywords: ['代码生成', '生成代码', '转代码', 'fetch', 'axios', 'requests', 'okhttp', 'python', 'go', 'php'] },
    ],
    icon: 'Send',
    priority: 'P1',
  },
  {
    id: 'site-diagnosis-toolkit',
    subFeatures: [
    { id: 'dns', name: { zh: 'DNS 记录', en: 'DNS' }, keywords: ['a记录', 'cname', '解析记录'] },
    { id: 'ns', name: { zh: 'NS 查询', en: 'NS' }, keywords: ['nameserver', '域名服务器'] },
    { id: 'links', name: { zh: '链接抓取', en: 'Links' }, keywords: ['抓取', '站内链接', '爬取'] },
    { id: 'seo', name: { zh: 'SEO 检查', en: 'SEO' }, keywords: ['meta', 'tdk', '关键词'] },
    { id: 'headers', name: { zh: '响应头', en: 'Headers' }, keywords: ['cache', '跨域', 'cors'] },
    { id: 'webcheck', name: { zh: '综合体检', en: 'Checkup' }, keywords: ['检测', '可用性'] },
    ],
    name: '网站诊断工具箱',
    nameEn: 'Site Diagnosis Toolkit',
    category: 'network',
    description: '共享一个 URL 输入：DNS 解析记录、域名服务器与注册信息、内外链分析、SEO 检测、响应头查看与网络一键体检，六个面板即查即得。',
    descriptionEn: 'One shared URL across six diagnostics: DNS records, nameservers and registration, link audit, SEO check, response headers, and a one-click network health test.',
    tags: ['dns', 'ns', '域名', 'seo', '响应头', '链接', '网络', '诊断', '检测', '延迟', '代理'],
    aliases: ['dns查询', '域名解析', 'dns记录', '解析记录', 'ns查询', '域名服务器', '查询ns记录', '内外链查询', '网站链接查询', '外链查询', 'seo查询', 'seo检测', '网站seo', '网站头信息', '响应头查看', 'http头查询', '网络检查', 'webcheck', '网络诊断'],
    icon: 'Radar',
    priority: 'P1',
  },
  {
    id: 'page-refresh',
    name: '网页自动刷新',
    nameEn: 'Page Auto Refresh',
    category: 'network',
    description: '在预览窗口中按固定间隔自动刷新任意网页，支持绕过缓存强刷。',
    descriptionEn: 'Auto-refresh any web page in a preview window at a fixed interval, with cache-bypass forced reload.',
    tags: ['刷新', '自动', '网页', '监控', 'iframe'],
    aliases: ['网页刷新', '自动刷新网页', '页面定时刷新'],
    icon: 'RefreshCw',
    priority: 'P2',
  },
  {
    id: 'transfer-toolkit',
    subFeatures: [
    { id: 'drop', name: { zh: '局域网互传 / 手机扫码', en: 'LAN Drop / Scan' }, keywords: ['文件互传', '局域网', 'webrtc', '手机传电脑', '手机当扫码器', '扫码回传', '摄像头', '文件夹传输', '目录同步', '增量同步', '传输测速'] },
    { id: 'qr', name: { zh: '二维码传输', en: 'QR Transfer' }, keywords: ['二维码发送', '二维码接收', '生成二维码', '播放二维码', '扫码', '摄像头'] },
    { id: 'salvage', name: { zh: '截图/录屏回收', en: 'Salvage' }, keywords: ['录屏', '批量解码', '回收'] },
    ],
    name: '文件传输工具箱',
    nameEn: 'File Transfer Toolkit',
    category: 'network',
    description: '同一 Wi-Fi 下一次扫码配对，WebRTC 点对点互传文本、文件与整个文件夹：接收端流式落盘、逐文件 MD5 校验、实时测速与剩余时间；目录同步只传差异。手机还能当电脑的扫码器实时回传；二维码发送与接收合并在同一页签，DQX 帧自动还原原文；物理隔离时支持逐帧发送、连续接收或录屏回收。',
    descriptionEn: 'Pair with one scan on the same Wi-Fi for peer-to-peer WebRTC transfer of text, files and whole folders: streaming disk writes, per-file MD5 verification, live speed and ETA, and folder sync that only ships the differences. Live phone scan forwarding is built in; QR send and receive share one tab and restore original content automatically; physical isolation is supported by QR frames and screen-recording salvage.',
    tags: ['文件', '互传', '局域网', 'webrtc', '手机', '传输', '跨网传输', '隔空传输', 'airgap', 'qr transfer', '分块', '扫码', '文件夹', '目录同步', '测速'],
    aliases: ['文件互传', '局域网传输', '传文件', '手机传电脑', 'airdrop', 'filedrop', '文件传输', '手机当扫码器', '扫码回传', '二维码传文件', '二维码传json', 'airgap传输', '内网外网传输', '扫码传文件', 'dqx'],
    icon: 'SendHorizontal',
    priority: 'P0',
    featured: true,
    sensitive: true,
  },
];

/** 展示顺序：先按分类（拼音序），分类内工具名同样按拼音首字母排序。 */
const CATEGORY_INDEX = new Map(CATEGORIES.map((category, index) => [category.id, index]));

/** 首字为汉字时的拼音读音，用于与英文工具名按字母混排；新增汉字首字未命中时排在末尾。 */
const CJK_INITIAL_PINYIN: Record<string, string> = {
  印: 'yin',
  前: 'qian',
  小: 'xiao',
  白: 'bai',
  编: 'bian',
  哈: 'ha',
  加: 'jia',
  开: 'kai',
  链: 'lian',
  二: 'er',
  出: 'chu',
  代: 'dai',
  多: 'duo',
  大: 'da',
  子: 'zi',
  常: 'chang',
  图: 'tu',
  域: 'yu',
  模: 'mo',
  正: 'zheng',
  浏: 'liu',
  获: 'huo',
  莫: 'mo',
  颜: 'yan',
  种: 'zhong',
  屏: 'ping',
  手: 'shou',
  文: 'wen',
  数: 'shu',
  时: 'shi',
  字: 'zi',
  局: 'ju',
  站: 'zhan',
  网: 'wang',
  自: 'zi',
  进: 'jin',
  随: 'sui',
  迅: 'xun',
  虚: 'xu',
};

const LATIN_OR_DIGIT = /^[a-z0-9]/i;

const pinyinSortKey = (name: string): string => {
  const first = name.charAt(0);
  if (LATIN_OR_DIGIT.test(first)) return name.toLowerCase();
  const pinyin = CJK_INITIAL_PINYIN[first];
  return pinyin ? `${pinyin}\u0000${name}` : `\uffff${name}`;
};

/** 新增工具的汉字首字若不在拼音表中，排序会退到末尾，用测试提醒补表。 */
export const hasSortPinyin = (name: string): boolean =>
  LATIN_OR_DIGIT.test(name) || name.charAt(0) in CJK_INITIAL_PINYIN;

export const compareToolName = (a: { name: string }, b: { name: string }): number => {
  const keyA = pinyinSortKey(a.name);
  const keyB = pinyinSortKey(b.name);
  return keyA < keyB ? -1 : keyA > keyB ? 1 : 0;
};

export const toolName = (tool: ToolMeta, locale: Locale): string =>
  locale === 'en' ? (tool.nameEn ?? tool.name) : tool.name;

export const toolDescription = (tool: ToolMeta, locale: Locale): string =>
  locale === 'en' ? (tool.descriptionEn ?? tool.description) : tool.description;

export const compareToolNameLocale = (locale: Locale) => (a: ToolMeta, b: ToolMeta): number =>
  compareToolName({ name: toolName(a, locale) }, { name: toolName(b, locale) });

/** en 界面按英文名（nameEn）字母排序，同时保持分类分组不变。 */
export const sortToolsForLocale = (tools: ToolMeta[], locale: Locale): ToolMeta[] => {
  if (locale !== 'en') return tools;
  return [...tools].sort(
    (a, b) =>
      (CATEGORY_INDEX.get(a.category) ?? 0) - (CATEGORY_INDEX.get(b.category) ?? 0) ||
      compareToolNameLocale(locale)(a, b),
  );
};

export const TOOLS: ToolMeta[] = [...RAW_TOOLS].sort((a, b) => {
  const byCategory = (CATEGORY_INDEX.get(a.category) ?? 0) - (CATEGORY_INDEX.get(b.category) ?? 0);
  if (byCategory !== 0) return byCategory;
  return compareToolName(a, b);
});

export const TOOL_MAP = new Map<string, ToolMeta>(TOOLS.map((tool) => [tool.id, tool]));

/** 同类工具陆续合并为工具箱，保留旧链接、收藏与最近使用的兼容映射。 */
export const LEGACY_TOOL_IDS: Record<string, string> = {
  'text-to-ascii': 'text-toolkit',
  'json-to-code': 'json-toolkit',
  'image-compress': 'image-toolkit',
  'image-convert': 'image-toolkit',
  'qr-generator': 'qr-toolkit',
  'qr-code-generator': 'qr-toolkit',
  'image-base64': 'image-toolkit',
  'yaml-to-json': 'json-toolkit',
  'xml-to-json': 'json-toolkit',
  'csv-to-json': 'json-toolkit',
  'json-to-yaml': 'json-toolkit',
  'json-to-xml': 'json-toolkit',
  'json-to-csv': 'json-toolkit',
  'json-query': 'json-toolkit',
  'yaml-properties': 'json-toolkit',
  'format-converter': 'json-toolkit',
  'json-formatter': 'json-toolkit',
  jsonpath: 'json-toolkit',
  'json-schema': 'json-toolkit',
  'json-diff': 'json-toolkit',
  base64: 'codec-toolkit',
  'url-codec': 'codec-toolkit',
  unicode: 'codec-toolkit',
  'hex-text': 'codec-toolkit',
  'js-escape': 'codec-toolkit',
  'base-codec': 'codec-toolkit',
  'gzip-codec': 'codec-toolkit',
  'morse-codec': 'codec-toolkit',
  hash: 'hash-toolkit',
  pwdhash: 'hash-toolkit',
  htpasswd: 'hash-toolkit',
  aes: 'crypto-toolkit',
  symcipher: 'crypto-toolkit',
  'rsa-codec': 'crypto-toolkit',
  'jwt-decoder': 'crypto-toolkit',
  'http-status': 'dev-reference',
  'http-headers': 'dev-reference',
  'http-methods': 'dev-reference',
  ports: 'dev-reference',
  'mime-type': 'dev-reference',
  'linux-commands': 'dev-reference',
  'mqtt-cheatsheet': 'dev-reference',
  'virtual-card': 'identity-toolkit',
  'virtual-address': 'identity-toolkit',
  'color-converter': 'design-toolkit',
  'ua-toolkit': 'browser-toolkit',
  'random-ua': 'browser-toolkit',
  'ua-collection': 'browser-toolkit',
  'ua-parser': 'browser-toolkit',
  'sql-formatter': 'code-format-toolkit',
  'web-formatter': 'code-format-toolkit',
  'html-entities': 'code-format-toolkit',
  'word-count': 'text-toolkit',
  'occurrence-count': 'text-toolkit',
  'text-sort': 'text-toolkit',
  'text-dedupe': 'text-toolkit',
  'case-converter': 'text-toolkit',
  'multi-line': 'text-toolkit',
  'text-diff': 'text-toolkit',
  'file-drop': 'transfer-toolkit',
  'qr-transfer': 'transfer-toolkit',
  'html-cleaner': 'code-format-toolkit',
  'regex-tester': 'regex-toolkit',
  'regex-escape': 'regex-toolkit',
  radix: 'dev-calc-toolkit',
  'file-size': 'dev-calc-toolkit',
  'crc-calc': 'dev-calc-toolkit',
  'ppi-calc': 'dev-calc-toolkit',
  'my-ip': 'ip-toolkit',
  'ip-info': 'ip-toolkit',
  'ip-nearby': 'ip-toolkit',
  'ip-number': 'ip-toolkit',
  'subnet-mask': 'ip-toolkit',
  'random-ip': 'ip-toolkit',
  'mac-address': 'ip-toolkit',
  'dns-records': 'site-diagnosis-toolkit',
  'ns-lookup': 'site-diagnosis-toolkit',
  'site-links': 'site-diagnosis-toolkit',
  'seo-check': 'site-diagnosis-toolkit',
  'resp-headers': 'site-diagnosis-toolkit',
  webcheck: 'site-diagnosis-toolkit',
  uuid: 'random-toolkit',
  'random-number': 'random-toolkit',
  'password-generator': 'random-toolkit',
  'proxy-link': 'link-parser-toolkit',
  'thunder-url': 'link-parser-toolkit',
  'torrent-magnet': 'link-parser-toolkit',
  'type7-cisco': 'link-parser-toolkit',
  'shield-badge': 'webmaster-toolkit',
  'robots-generator': 'webmaster-toolkit',
  'browser-info': 'browser-toolkit',
  'cookie-viewer': 'browser-toolkit',
  'curl-code': 'http-simulator',
  'websocket-client': 'http-simulator',
};

export const resolveToolId = (id: string): string => LEGACY_TOOL_IDS[id] ?? id;

/** 旧工具 ID → 合并后工具箱内的页签 mode，保证 /tools/jwt-decoder 直达 JWT 页签。 */
export const LEGACY_TOOL_MODES: Record<string, string> = {
  'text-to-ascii': 'ascii',
  'json-to-code': 'code',
  'image-compress': 'compress',
  'image-convert': 'convert',
  'image-base64': 'base64',
  'json-formatter': 'format',
  'json-query': 'path',
  jsonpath: 'path',
  'json-schema': 'schema',
  'json-diff': 'diff',
  'yaml-to-json': 'convert',
  'xml-to-json': 'convert',
  'csv-to-json': 'convert',
  'json-to-yaml': 'convert',
  'json-to-xml': 'convert',
  'json-to-csv': 'convert',
  'yaml-properties': 'convert',
  'format-converter': 'convert',
  base64: 'base64',
  'url-codec': 'url',
  unicode: 'unicode',
  'hex-text': 'hex',
  'js-escape': 'js-escape',
  'base-codec': 'base-n',
  'gzip-codec': 'gzip',
  'morse-codec': 'morse',
  hash: 'hash',
  pwdhash: 'pwdhash',
  htpasswd: 'htpasswd',
  aes: 'aes',
  symcipher: 'symcipher',
  'rsa-codec': 'rsa',
  'jwt-decoder': 'jwt',
  'virtual-card': 'card',
  'virtual-address': 'address',
  'color-converter': 'color',
  'ua-toolkit': 'random',
  'random-ua': 'random',
  'ua-collection': 'collection',
  'ua-parser': 'parser',
  'sql-formatter': 'sql',
  'web-formatter': 'web',
  'html-entities': 'web',
  'word-count': 'count',
  'occurrence-count': 'occurrence',
  'text-sort': 'sort',
  'text-dedupe': 'dedupe',
  'case-converter': 'case',
  'multi-line': 'multiline',
  'text-diff': 'diff',
  'html-cleaner': 'web',
  'http-status': 'http-status',
  'http-headers': 'http-headers',
  'http-methods': 'http-methods',
  ports: 'ports',
  'mime-type': 'mime-type',
  'regex-tester': 'tester',
  'regex-escape': 'escape',
  radix: 'radix',
  'file-size': 'file-size',
  'crc-calc': 'crc',
  'ppi-calc': 'ppi',
  'my-ip': 'my',
  'ip-info': 'query',
  'ip-nearby': 'nearby',
  'ip-number': 'number',
  'subnet-mask': 'subnet',
  'random-ip': 'generators',
  'mac-address': 'generators',
  'linux-commands': 'linux-commands',
  'mqtt-cheatsheet': 'mqtt',
  'dns-records': 'dns',
  'ns-lookup': 'ns',
  'site-links': 'links',
  'seo-check': 'seo',
  'resp-headers': 'headers',
  webcheck: 'webcheck',
  uuid: 'uuid',
  'random-number': 'number',
  'password-generator': 'password',
  'proxy-link': 'proxy-link',
  'thunder-url': 'thunder-url',
  'torrent-magnet': 'torrent-magnet',
  'type7-cisco': 'type-7',
  'shield-badge': 'badge',
  'robots-generator': 'robots',
  'browser-info': 'info',
  'cookie-viewer': 'cookie',
  'file-drop': 'drop',
  'qr-transfer': 'send',
  'websocket-client': 'websocket',
};

/** 旧工具 ID → 工具箱页签内的子功能（`?sub=`），如 /tools/html-entities 直达 HTML 实体转义。 */
export const LEGACY_TOOL_SUBS: Record<string, string> = {
  'html-entities': 'entities',
  'html-cleaner': 'cleaner',
};

/** 旧链接解析：目标工具箱 + 应激活的页签与页签内子功能。 */
export const resolveToolTarget = (id: string): { toolId: string; mode?: string; sub?: string } => {
  const toolId = resolveToolId(id);
  const mode = LEGACY_TOOL_MODES[id];
  const sub = LEGACY_TOOL_SUBS[id];
  return mode || sub ? { toolId, mode, sub } : { toolId };
};

export const getTool = (id: string): ToolMeta | undefined => TOOL_MAP.get(resolveToolId(id));

export const getToolsByIds = (ids: readonly string[], limit = Number.POSITIVE_INFINITY): ToolMeta[] => {
  const seen = new Set<string>();
  const tools: ToolMeta[] = [];
  for (const id of ids) {
    const tool = getTool(id);
    if (!tool || seen.has(tool.id)) continue;
    seen.add(tool.id);
    tools.push(tool);
    if (tools.length >= limit) break;
  }
  return tools;
};

export const toolPath = (id: string): string => `/tools/${resolveToolId(id)}`;

export const getToolsByCategory = (category: CategoryId): ToolMeta[] =>
  TOOLS.filter((tool) => tool.category === category);

export const FEATURED_TOOLS = TOOLS.filter((tool) => tool.featured);

export const searchTools = (query: string, locale: Locale = 'zh'): ToolMeta[] => {
  const keyword = query.trim().toLowerCase();
  if (!keyword) return TOOLS;

  const terms = keyword.split(/\s+/).filter(Boolean);

  return TOOLS.map((tool) => {
    const name = tool.name.toLowerCase();
    const nameEn = (tool.nameEn ?? '').toLowerCase();
    const aliases = (tool.aliases ?? []).join(' ').toLowerCase();
    const tags = tool.tags.join(' ').toLowerCase();
    const description = [tool.description, tool.descriptionEn ?? ''].join(' ').toLowerCase();

    let score = 0;
    for (const term of terms) {
      if (name === term || (nameEn && nameEn === term)) score += 40;
      if ((tool.aliases ?? []).some((alias) => alias.toLowerCase() === term)) score += 30;

      if (name.startsWith(term) || (nameEn && nameEn.startsWith(term))) score += 15;
      else if (name.includes(term) || nameEn.includes(term)) score += 10;

      if (aliases.includes(term)) score += 6;
      if (tool.tags.some((tag) => tag.toLowerCase() === term)) score += 8;
      else if (tags.includes(term)) score += 4;
      if (description.includes(term)) score += 1;
    }

    return { tool, score };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || compareToolName(
      { name: toolName(a.tool, locale) },
      { name: toolName(b.tool, locale) },
    ))
    .map((item) => item.tool);
};

/** 搜索命中项：工具箱本身，或其中可直达的子页签（?mode=）。 */
export interface ToolTargetHit {
  tool: ToolMeta;
  sub?: SubFeatureMeta;
}

export const subFeatureName = (sub: SubFeatureMeta, locale: Locale): string =>
  locale === 'zh' ? sub.name.zh : sub.name.en;

export const searchToolTargets = (query: string, locale: Locale = 'zh', limit = 12): ToolTargetHit[] => {
  const phrase = query.trim().toLowerCase();
  const terms = phrase.split(/\s+/).filter(Boolean);
  const hits: ToolTargetHit[] = [];
  for (const tool of searchTools(query, locale)) {
    const matched = terms.length === 0 ? [] : (tool.subFeatures ?? [])
      .map((sub) => {
        const labels = [sub.name.zh, sub.name.en, ...(sub.keywords ?? [])].map((label) => label.toLowerCase());
        const score = labels.some((label) => label.includes(phrase)) ? 2
          : Number(terms.some((term) => labels.some((label) => label.includes(term))));
        return { sub, score };
      })
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score);
    hits.push({ tool });
    for (const { sub } of matched.slice(0, 2)) hits.push({ tool, sub });
    if (hits.length >= limit) break;
  }
  return hits.slice(0, limit);
};
