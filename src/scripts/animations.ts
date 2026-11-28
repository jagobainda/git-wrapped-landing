import { animate, cubicBezier, spring, utils, type AnimationParams, type JSAnimation } from "animejs";

// Critically damped (ζ = 1), ω = 30 rad/s: settles without bounce.
const SPRING = spring({ stiffness: 900, damping: 60, mass: 1 });
// "blend" adds each retarget on top of the motion in flight, so an interruption keeps position and velocity.
const RETARGET: AnimationParams = { ease: SPRING, composition: "blend" };
const FADE: AnimationParams = { duration: 200, ease: cubicBezier(0.2, 0, 0, 1) };
const STAGGER = 60;

type Props = Record<string, number | string>;

const reducedQuery = matchMedia("(prefers-reduced-motion: reduce)");
const lifetime = new AbortController();
// Latest animation and resting values per element, so a switch to reduced motion can snap everything to its end.
const inFlight = new Map<HTMLElement, { animation: JSAnimation; props: Props }>();
const indicatorTargets = new WeakMap<HTMLElement, Props>();

reducedQuery.addEventListener(
    "change",
    () => {
        if (!reducedQuery.matches) return;
        // complete() alone can leave "blend" layers frozen mid-way; it is kept to resolve pending promises.
        inFlight.forEach(({ animation, props }, el) => {
            animation.complete();
            utils.remove(el);
            utils.set(el, { ...props });
        });
        inFlight.clear();
    },
    { signal: lifetime.signal },
);
addEventListener("pagehide", event => event.persisted || lifetime.abort());

export function prefersReducedMotion(): boolean {
    return reducedQuery.matches;
}

function to(el: HTMLElement, props: Props, params: AnimationParams = { ease: SPRING }): JSAnimation | undefined {
    if (prefersReducedMotion()) {
        inFlight.delete(el);
        utils.remove(el);
        utils.set(el, { ...props });
        return;
    }
    const animation = animate(el, {
        ...props,
        ...params,
        onComplete: () => inFlight.get(el)?.animation === animation && inFlight.delete(el),
    });
    inFlight.set(el, { animation, props: { ...inFlight.get(el)?.props, ...props } });
    return animation;
}

export function playEntrance(root: ParentNode = document): void {
    const html = document.documentElement;
    if (html.dataset.entered) return;
    const animated = html.dataset.motion === "on" && !prefersReducedMotion();
    const finished = [...root.querySelectorAll<HTMLElement>("[data-enter]")].map((el, index) => {
        const isLine = el.dataset.enter === "line";
        // 115 % clears the descender padding the masks add below each line.
        if (animated) utils.set(el, isLine ? { opacity: 1, y: "115%" } : { opacity: 0, y: 12 });
        return to(el, { opacity: 1, y: isLine ? "0%" : 0 }, { ease: SPRING, delay: index * STAGGER });
    });
    Promise.all(finished).then(() => (html.dataset.entered = "true"));
}

export function bindPress(el: HTMLElement): void {
    const options = { signal: lifetime.signal };
    let pressed = false;
    const press = () => {
        if (pressed || prefersReducedMotion()) return;
        pressed = true;
        to(el, { scale: 0.96 }, RETARGET);
    };
    const release = () => {
        if (!pressed) return;
        pressed = false;
        to(el, { scale: 1 }, RETARGET);
    };
    reducedQuery.addEventListener("change", () => reducedQuery.matches && release(), options);
    el.addEventListener("pointerdown", press, options);
    el.addEventListener(
        "keydown",
        event => {
            if (!event.repeat && (event.key === " " || event.key === "Enter")) press();
        },
        options,
    );
    ["pointerup", "pointercancel", "pointerleave", "keyup", "focusout"].forEach(type =>
        el.addEventListener(type, release, options),
    );
}

export function moveIndicator(indicator: HTMLElement, target: HTMLElement): void {
    const width = indicator.offsetWidth;
    if (!width) return;
    // Relative units keep the resting position valid when the control resizes.
    const props = {
        x: `${((target.offsetLeft - indicator.offsetLeft) / width) * 100}%`,
        scaleX: target.offsetWidth / width,
    };
    const previous = indicatorTargets.get(indicator);
    indicatorTargets.set(indicator, props);
    if (!previous) utils.set(indicator, { ...props });
    else if (previous.x !== props.x || previous.scaleX !== props.scaleX) to(indicator, props, RETARGET);
}

export function swapState(container: HTMLElement, state: string): void {
    if (container.dataset.state === state) return;
    container.dataset.state = state;
    container.querySelectorAll<HTMLElement>("[data-state-icon]").forEach(icon => {
        if (icon.dataset.stateIcon !== state) {
            to(icon, { opacity: 0 }, FADE);
            return;
        }
        if (Number(utils.get(icon, "opacity")) === 0) utils.set(icon, { scale: 0.6 });
        to(icon, { opacity: 1, scale: 1 });
    });
}
