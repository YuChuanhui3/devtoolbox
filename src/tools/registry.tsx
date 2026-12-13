import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

/**
 * 工具组件注册表。
 * 每个工具独立分包，首屏只加载当前工具，降低初始 bundle 体积。
 */
export const TOOL_COMPONENTS: Record<string, LazyExoticComponent<ComponentType>> = {
  'hold-up-sign': lazy(() => import('./HoldUpSignTool')),
  'whiteboard': lazy(() => import('./WhiteboardTool')),
  'pdf-toolkit': lazy(() => import('./PdfTool')),
  // 数据格式
  'json-toolkit': lazy(() => import('./JsonToolkitTool')),

  // 编码加密
  'codec-toolkit': lazy(() => import('./CodecToolkitTool')),
  'hash-toolkit': lazy(() => import('./HashToolkitTool')),
  'crypto-toolkit': lazy(() => import('./CryptoToolkitTool')),
  '2fa': lazy(() => import('./TotpTool')),

  // 开发调试
  timestamp: lazy(() => import('./TimestampTool')),
  'random-toolkit': lazy(() => import('./RandomToolkitTool')),
  'dev-reference': lazy(() => import('./DevReferenceTool')),
  'url-parser': lazy(() => import('./UrlParserTool')),
  'cron-parser': lazy(() => import('./CronTool')),
  'code-format-toolkit': lazy(() => import('./CodeFormatToolkitTool')),
  'regex-toolkit': lazy(() => import('./RegexToolkitTool')),
  'link-parser-toolkit': lazy(() => import('./LinkParserToolkitTool')),
  'dev-calc-toolkit': lazy(() => import('./DevCalcToolkitTool')),
  'ssl-cert': lazy(() => import('./SslCertTool')),
  'identity-toolkit': lazy(() => import('./IdentityToolkitTool')),

  // 文本处理
  'text-toolkit': lazy(() => import('./TextToolkitTool')),

  // Markdown
  'design-toolkit': lazy(() => import('./DesignToolkitTool')),
  'latex-editor': lazy(() => import('./LatexTool')),
  'mermaid-editor': lazy(() => import('./MermaidTool')),
  'markdown-editor': lazy(() => import('./MarkdownTool')),

  // 图像处理
  'text-to-handwriting': lazy(() => import('./HandwritingTool')),
  'stamp-generator': lazy(() => import('./StampGeneratorTool')),
  'image-toolkit': lazy(() => import('./ImageToolkitTool')),
  'qr-toolkit': lazy(() => import('./QrToolkitTool')),
  'favicon-generator': lazy(() => import('./FaviconTool')),

  // 网络工具
  'nginx-config': lazy(() => import('./NginxConfigTool')),
  'ip-toolkit': lazy(() => import('./IpToolkitTool')),
  'webmaster-toolkit': lazy(() => import('./WebmasterToolkitTool')),
  'browser-toolkit': lazy(() => import('./BrowserToolkitTool')),
  'mcp-inspector': lazy(() => import('./McpInspectorTool')),
  'http-simulator': lazy(() => import('./HttpToolkitTool')),
  'site-diagnosis-toolkit': lazy(() => import('./SiteDiagnosisToolkitTool')),
  'page-refresh': lazy(() => import('./PageRefreshTool')),
  'transfer-toolkit': lazy(() => import('./TransferToolkitTool')),
};
