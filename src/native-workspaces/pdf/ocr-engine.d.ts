export interface RecognizedLine {text:string;bbox:{x0:number;y0:number;x1:number;y1:number}}
export function createOcrEngine():{recognize(image:HTMLCanvasElement,options?:{signal?:AbortSignal}):Promise<{lines:RecognizedLine[]}>;terminate():Promise<void>}
