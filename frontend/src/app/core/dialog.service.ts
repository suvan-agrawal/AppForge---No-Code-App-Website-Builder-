import { Injectable, signal } from '@angular/core';

export interface DialogRequest {
  kind: 'confirm' | 'prompt';
  title: string;
  message?: string;
  confirmLabel: string;
  danger: boolean;
  value: string;
  placeholder?: string;
  resolve: (result: boolean | string | null) => void;
}

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  danger?: boolean;
}

export interface PromptOptions {
  title: string;
  message?: string;
  value?: string;
  placeholder?: string;
  confirmLabel?: string;
}

/** Promise-based replacement for confirm()/prompt(); rendered by AppOverlaysComponent. */
@Injectable({ providedIn: 'root' })
export class DialogService {
  readonly current = signal<DialogRequest | null>(null);

  confirm(options: ConfirmOptions): Promise<boolean> {
    return new Promise((resolve) =>
      this.open({
        kind: 'confirm',
        title: options.title,
        message: options.message,
        confirmLabel: options.confirmLabel ?? 'Confirm',
        danger: options.danger ?? false,
        value: '',
        resolve: (r) => resolve(r === true),
      }),
    );
  }

  /** Resolves to the trimmed text, or null when cancelled or left empty. */
  prompt(options: PromptOptions): Promise<string | null> {
    return new Promise((resolve) =>
      this.open({
        kind: 'prompt',
        title: options.title,
        message: options.message,
        confirmLabel: options.confirmLabel ?? 'OK',
        danger: false,
        value: options.value ?? '',
        placeholder: options.placeholder,
        resolve: (r) => {
          const text = typeof r === 'string' ? r.trim() : '';
          resolve(text ? text : null);
        },
      }),
    );
  }

  private open(request: DialogRequest): void {
    this.current()?.resolve(null); // a new dialog cancels any open one
    this.current.set(request);
  }

  accept(value?: string): void {
    const c = this.current();
    this.current.set(null);
    c?.resolve(c.kind === 'prompt' ? (value ?? c.value) : true);
  }

  cancel(): void {
    const c = this.current();
    this.current.set(null);
    c?.resolve(c.kind === 'prompt' ? null : false);
  }
}
