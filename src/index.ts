/// <reference lib="esnext.disposable" />

export type PasteType = "image" | "file" | "html" | "text";

export interface PasteResult {
  type: PasteType;
  data: string | File;
  files: File[];
}

export interface PasteRichOptions {
  target?: HTMLElement | string;
  onPaste: (result: PasteResult) => void;
  types?: PasteType[];
  preventDefault?: boolean;
}

function resolveTarget(
  target: HTMLElement | string | undefined
): HTMLElement | Document | null {
  if (typeof window === "undefined") return null;
  if (!target) return document;
  if (typeof target === "string")
    return document.querySelector<HTMLElement>(target);
  return target;
}

function isImageType(mime: string): boolean {
  return mime.startsWith("image/");
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function classifyItems(dt: DataTransfer): {
  images: File[];
  files: File[];
  html: string;
  text: string;
} {
  const images: File[] = [];
  const files: File[] = [];

  if (dt.items) {
    for (let i = 0; i < dt.items.length; i++) {
      const item = dt.items[i];
      if (item.kind === "file") {
        const file = item.getAsFile();
        if (file) {
          if (isImageType(file.type)) {
            images.push(file);
          } else {
            files.push(file);
          }
        }
      }
    }
  } else if (dt.files && dt.files.length > 0) {
    for (let i = 0; i < dt.files.length; i++) {
      const file = dt.files[i];
      if (isImageType(file.type)) {
        images.push(file);
      } else {
        files.push(file);
      }
    }
  }

  const html = dt.getData("text/html") || "";
  const text = dt.getData("text/plain") || "";

  return { images, files, html, text };
}

export class PasteRich {
  private el: HTMLElement | Document | null = null;
  private opts: PasteRichOptions;
  private boundHandler: ((e: Event) => void) | null = null;

  constructor(options: PasteRichOptions) {
    this.opts = options;
    this.el = resolveTarget(options.target);

    if (this.el) {
      this.boundHandler = (e: Event) =>
        this.handlePaste(e as ClipboardEvent);
      this.el.addEventListener("paste", this.boundHandler);
    }
  }

  destroy(): void {
    if (this.el && this.boundHandler) {
      this.el.removeEventListener("paste", this.boundHandler);
    }
    this.el = null;
    this.boundHandler = null;
  }

  [Symbol.dispose](): void {
    this.destroy();
  }

  private allowed(type: PasteType): boolean {
    if (!this.opts.types || this.opts.types.length === 0) return true;
    return this.opts.types.includes(type);
  }

  private handlePaste(e: ClipboardEvent): void {
    const dt = e.clipboardData;
    if (!dt) return;

    const { images, files, html, text } = classifyItems(dt);
    const prevent = this.opts.preventDefault !== false;

    if (images.length > 0 && this.allowed("image")) {
      if (prevent) e.preventDefault();
      this.opts.onPaste({
        type: "image",
        data: images[0],
        files: images,
      });
      return;
    }

    if (files.length > 0 && this.allowed("file")) {
      if (prevent) e.preventDefault();
      this.opts.onPaste({
        type: "file",
        data: files[0],
        files,
      });
      return;
    }

    if (html && this.allowed("html")) {
      if (prevent) e.preventDefault();
      this.opts.onPaste({
        type: "html",
        data: html,
        files: [],
      });
      return;
    }

    if (text && this.allowed("text")) {
      if (prevent) e.preventDefault();
      this.opts.onPaste({
        type: "text",
        data: text,
        files: [],
      });
      return;
    }
  }
}

export { formatFileSize };

export default PasteRich;
