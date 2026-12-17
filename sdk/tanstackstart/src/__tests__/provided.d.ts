// What test/global-setup.ts provides to the browser tests.
declare module "vitest" {
  export interface ProvidedContext {
    productionUrl: string;
    devUrl: string;
    prerenderedHtml: string;
  }
}

export {};
