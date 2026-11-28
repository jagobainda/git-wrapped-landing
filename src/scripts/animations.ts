export function prefersReducedMotion(): boolean {
    return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function playEntrance(_root: ParentNode = document): void {}

export function bindPress(_el: HTMLElement): void {}

export function moveIndicator(_indicator: HTMLElement, _target: HTMLElement): void {}

export function swapState(_container: HTMLElement, _state: string): void {}
