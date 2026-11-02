export interface VLibrasWidgetOptions {
  rootPath?: string;
  personalization?: string;
  avatar?: "icaro" | "hosana" | "guga" | "random";
  position?: "R" | "L";
}

export interface VLibrasWidgetInstance {
  path: string;
  personalization?: string;
  avatar?: string;
  position?: string;
  initBtn?: HTMLButtonElement;
  access?: HTMLElement;
  open: () => void;
}

export interface VLibrasWidgetConstructor {
  new (options?: VLibrasWidgetOptions): VLibrasWidgetInstance;
  new (
    rootPath?: string,
    personalization?: string,
    avatar?: string,
    position?: string,
  ): VLibrasWidgetInstance;
  (options?: VLibrasWidgetOptions): VLibrasWidgetInstance;
  (
    rootPath?: string,
    personalization?: string,
    avatar?: string,
    position?: string,
  ): VLibrasWidgetInstance;
}

export interface VLibrasNamespace {
  Widget: VLibrasWidgetConstructor;
}

export interface VLibrasGlobalApi {
  translate: (text: string) => Promise<string | void>;
  translateAndPlay: (text: string) => Promise<void>;
  changeAvatar?: (avatar: "icaro" | "hosana" | "guga") => void;
}

declare global {
  interface Window {
    VLibras?: VLibrasNamespace;
    VLibrasWidget?: VLibrasWidgetInstance;
    vlibras?: VLibrasGlobalApi;
  }
}
