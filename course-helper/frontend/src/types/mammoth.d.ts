declare module "mammoth" {
  interface ConvertResult {
    value: string;
    messages: Array<{ type: string; message: string }>;
  }
  interface Options {
    arrayBuffer?: ArrayBuffer;
    path?: string;
  }
  function convertToHtml(options: Options): Promise<ConvertResult>;
  export default { convertToHtml };
}
