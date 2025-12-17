// src/engine/jszm.d.ts
declare module 'jszm' {
    export default class JSZM {
      constructor(data: ArrayBuffer);
      run(): void;
      serial: number;
      ui: {
        print: (text: string) => void;
        read: (code: number) => void;
        status: (line: string) => void;
      };
    }
  }