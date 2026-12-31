import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

import { ComponentNode } from '../core/models';
import { IconComponent } from '../ui/icon.component';
import { backgroundOf, mailtoHref, parseItems, parseLines, splitList, videoEmbedUrl } from './blocks';
import { BuilderStore, DropTarget } from './builder.store';
import { FONT_STACKS, PAGE_LINK_PREFIX, getDef, parseLinks, resolveHref } from './component-registry';
import { DataWidgetComponent } from './data-widget.component';

/**
 * Renders one node of the component tree and, for containers, renders its children by
 * instantiating itself again (recursion). In edit mode it is also a drag source and a drop zone.
 */
@Component({
  selector: 'app-node',
  standalone: true,
  imports: [DataWidgetComponent, IconComponent],
  templateUrl: './node.component.html',
  styleUrl: './node.component.scss',
  host: { '[class.is-footer]': "node().type === 'footer'" },
})
export class NodeComponent {
  readonly store = inject(BuilderStore);

  readonly node = input.required<ComponentNode>();
  readonly parentId = input.required<string>();
  readonly index = input.required<number>();
  readonly last = input(false);
  /** Direction the siblings are laid out in, so we know whether "before" means above or to the left. */
  readonly axis = input<'column' | 'row'>('column');

  readonly isContainer = computed(() => !!getDef(this.node().type)?.container);
  readonly known = computed(() => !!getDef(this.node().type));
  readonly typeLabel = computed(() => getDef(this.node().type)?.label ?? this.node().type);
  readonly direction = computed<'column' | 'row'>(() =>
    this.node().props['direction'] === 'row' ? 'row' : 'column',
  );
  readonly links = computed(() => parseLinks(this.str('links')));
  readonly items = computed(() => parseItems(this.str('items')));
  readonly images = computed(() => parseLines(this.str('images')));
  readonly video = computed<SafeResourceUrl | null>(() => {
    const embed = videoEmbedUrl(this.str('url'));
    // Only URLs built by videoEmbedUrl (YouTube/Vimeo with a validated id) are ever trusted
    return embed ? this.sanitizer.bypassSecurityTrustResourceUrl(embed) : null;
  });
  readonly mailto = computed(() => mailtoHref(this.str('email')));
  private readonly sanitizer = inject(DomSanitizer);

  fill(from = 'background', to = 'background2'): string {
    return backgroundOf(this.str(from), this.str(to));
  }

  font(): string {
    return FONT_STACKS[this.str('font', 'default')] ?? 'inherit';
  }

  features(item: string[]): string[] {
    // "Icon | Title | Text"; with only two parts there is no icon
    return item.length >= 3 ? item : ['', item[0] ?? '', item[1] ?? ''];
  }

  list(text: string | undefined): string[] {
    return splitList(text ?? '');
  }

  href(url: string): string {
    return resolveHref(url, this.store.siteSlug());
  }

  str(key: string, fallback = ''): string {
    const v = this.node().props[key];
    return typeof v === 'string' ? v : v == null ? fallback : String(v);
  }

  num(key: string, fallback = 0): number {
    const v = Number(this.node().props[key]);
    return Number.isFinite(v) ? v : fallback;
  }

  readonly boxW = computed(() => Math.max(0, this.num('boxW')));
  readonly boxH = computed(() => Math.max(0, this.num('boxH')));
  resizing = false;

  /** PowerPoint-style resize: dragging a handle sets boxW/boxH (px); 0 means "automatic". */
  startResize(event: PointerEvent, edge: 'e' | 's' | 'se'): void {
    event.preventDefault();
    event.stopPropagation();
    const handle = event.currentTarget as HTMLElement;
    const box = handle.parentElement!.getBoundingClientRect();
    const maxW = Math.round(handle.parentElement!.parentElement?.getBoundingClientRect().width ?? 1100);
    const startX = event.clientX;
    const startY = event.clientY;
    const id = this.node().id;
    this.resizing = true;
    handle.setPointerCapture(event.pointerId);
    const move = (e: PointerEvent): void => {
      const patch: Record<string, number> = {};
      if (edge !== 's') {
        patch['boxW'] = Math.min(Math.max(Math.round(box.width + e.clientX - startX), 40), Math.max(maxW, 40));
      }
      if (edge !== 'e') {
        patch['boxH'] = Math.min(Math.max(Math.round(box.height + e.clientY - startY), 24), 3000);
      }
      this.store.resize(id, patch);
    };
    const stop = (): void => {
      this.resizing = false;
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', stop);
      handle.removeEventListener('pointercancel', stop);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', stop);
    handle.addEventListener('pointercancel', stop);
  }

  get editing(): boolean {
    return !this.store.preview();
  }

  isSelected(): boolean {
    return this.editing && this.store.selectedId() === this.node().id;
  }

  isDragSource(): boolean {
    const d = this.store.dragging();
    return d?.kind === 'move' && d.id === this.node().id;
  }

  dropBefore(): boolean {
    return this.matches(this.parentId(), this.index());
  }

  dropAfter(): boolean {
    return this.last() && this.matches(this.parentId(), this.index() + 1);
  }

  dropInside(): boolean {
    return this.store.dropTarget()?.parentId === this.node().id;
  }

  duplicate(event: Event): void {
    event.stopPropagation();
    this.store.duplicate(this.node().id);
  }

  removeSelf(event: Event): void {
    event.stopPropagation();
    this.store.remove(this.node().id);
  }

  onClick(event: Event): void {
    const anchor = (event.target as HTMLElement).closest('a');
    if (this.store.siteSlug() === null && anchor) {
      event.preventDefault(); // links should not navigate away from the builder
      const target = anchor.getAttribute('href') ?? '';
      if (this.store.preview() && target.startsWith('#' + PAGE_LINK_PREFIX)) {
        this.store.navRequest.set({ path: target.slice(1 + PAGE_LINK_PREFIX.length) });
      }
    }
    if (this.editing) {
      event.stopPropagation();
      this.store.select(this.node().id);
    }
  }

  onDragStart(event: DragEvent): void {
    if (!this.editing) {
      return;
    }
    event.stopPropagation();
    event.dataTransfer?.setData('text/plain', this.node().id); // Firefox needs some data to start a drag
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
    }
    this.store.startDrag({ kind: 'move', id: this.node().id });
  }

  onDragEnd(): void {
    this.store.endDrag();
  }

  onDragOver(event: DragEvent): void {
    const payload = this.store.dragging();
    if (!payload || !this.editing) {
      return;
    }
    event.stopPropagation(); // innermost node wins
    const target = this.computeTarget(event);
    if (this.store.hover(target)) {
      event.preventDefault(); // tells the browser this is a valid drop zone
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = payload.kind === 'new' ? 'copy' : 'move';
      }
    }
  }

  onDrop(event: DragEvent): void {
    if (!this.store.dragging()) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.store.drop();
  }

  /** Top/bottom quarter (left/right on a row) => before/after this node; the middle of a container => inside it. */
  private computeTarget(event: DragEvent): DropTarget {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const horizontal = this.axis() === 'row';
    const size = horizontal ? rect.width : rect.height;
    const offset = horizontal ? event.clientX - rect.left : event.clientY - rect.top;
    const ratio = size > 0 ? offset / size : 0.5;

    const before: DropTarget = { parentId: this.parentId(), index: this.index() };
    const after: DropTarget = { parentId: this.parentId(), index: this.index() + 1 };

    if (this.isContainer()) {
      if (ratio < 0.25) {
        return before;
      }
      if (ratio > 0.75) {
        return after;
      }
      return { parentId: this.node().id, index: this.node().children?.length ?? 0 };
    }
    return ratio < 0.5 ? before : after;
  }

  private matches(parentId: string, index: number): boolean {
    const t = this.store.dropTarget();
    return !!t && t.parentId === parentId && t.index === index;
  }
}
