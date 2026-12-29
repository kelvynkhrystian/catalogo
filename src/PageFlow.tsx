"use client";
import { Component } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { gsap } from "gsap";

type Props = { path: string };
type Snapshot = { layer: HTMLElement; main: HTMLElement; back: boolean };
const index = () =>
  (window as Window & { navigation?: { currentEntry?: { index: number } } })
    .navigation?.currentEntry?.index;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const current = () =>
  Array.from(document.querySelectorAll<HTMLElement>("main")).find(
    (el) => el.offsetWidth,
  );
const targets =
  "main>nav:not([aria-label='Atalhos de estoque']),main>nav[aria-label='Atalhos de estoque']>a,main>div:has(>h2),main>div:has(input[type=search]),main>section>form>label,main>h2,main>div>details,main>div>form,main>div>div>article,main>div:has(>nav),main>form>button,.grid article,.hero,.benefits>div,.cats>a,.filters>*,.heading,.detail>*,.panel>*,.promo,main>h1,main>button,main>section:not(.panel,.detail):not(:has(details)),main>section>details,main>form>section,main>div>article,main>div>section,main>div:has(>strong):not(.heading),.empty";
function parts(main: HTMLElement) {
  return Array.from(
    main.querySelectorAll<HTMLElement>(
      main.hasAttribute("data-access")
        ? "section>header,section>form,section>form>*"
        : targets,
    ),
  )
    .filter((el) => {
      const r = el.getBoundingClientRect();
      return (
        r.width &&
        r.bottom > 0 &&
        r.top < innerHeight &&
        r.left < innerWidth &&
        r.right > 0
      );
    })
    .sort((a, b) => {
      const first = a.getBoundingClientRect(),
        second = b.getBoundingClientRect();
      return first.top - second.top || first.left - second.left;
    })
    .slice(0, 32);
}

class Flow extends Component<Props> {
  position?: number;
  cleanup?: () => void;
  componentDidMount() {
    this.position = index();
  }
  getSnapshotBeforeUpdate(prev: Props): Snapshot | null {
    if (
      prev.path === this.props.path ||
      (prev.path.startsWith("/produto/") &&
        this.props.path.startsWith("/produto/")) ||
      reduced()
    )
      return null;
    this.cleanup?.();
    const source = current();
    if (!source?.parentElement) return null;
    const next = index();
    const back =
      next !== undefined && this.position !== undefined
        ? next < this.position
        : this.props.path === "/";
    const rect = source.getBoundingClientRect();
    const layer = document.createElement("div");
    layer.inert = true;
    layer.dataset.flow = "outgoing";
    layer.setAttribute("aria-hidden", "true");
    layer.style.cssText =
      "position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:3";
    const shell =
      source.parentElement === document.body
        ? document.createElement("div")
        : (source.parentElement.cloneNode(false) as HTMLElement);
    shell.style.cssText =
      "background:transparent;display:block;padding:0;min-height:0";
    const main = source.cloneNode(true) as HTMLElement;
    main.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
    main.querySelectorAll("input,textarea").forEach((el) => {
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
        el.value = "";
        el.defaultValue = "";
        el.removeAttribute("value");
        el.removeAttribute("name");
        el.setAttribute("autocomplete", "off");
      }
    });
    Object.assign(main.style, {
      position: "absolute",
      top: rect.top + "px",
      left: rect.left + "px",
      width: rect.width + "px",
      margin: "0",
    });
    shell.append(main);
    layer.append(shell);
    return { layer, main, back };
  }
  componentDidUpdate(prev: Props, _state: unknown, snapshot: Snapshot | null) {
    this.position = index();
    const incoming = current();
    if (!snapshot || !incoming || reduced()) return;
    const { layer, main, back } = snapshot;
    document.body.append(layer);
    const sign = back ? -1 : 1;
    const distance = innerWidth * sign;
    const leaving = parts(main),
      arriving = parts(incoming);
    const clip = document.documentElement.style.overflowX;
    document.documentElement.style.overflowX = "clip";
    const timeline = gsap.timeline();
    const cleanup = () => {
      timeline.revert();
      layer.remove();
      document.documentElement.style.overflowX = clip;
      this.cleanup = undefined;
    };
    this.cleanup = cleanup;
    timeline.to(
      main,
      { x: -distance, duration: 0.46, ease: "power2.inOut" },
      0,
    );
    if (leaving.length)
      timeline.to(
        leaving,
        {
          x: -distance * 0.12,
          duration: 0.32,
          stagger: {
            each: Math.min(0.035, 0.16 / leaving.length),
            from: "start",
          },
          ease: "power2.in",
        },
        0,
      );
    timeline.from(
      incoming,
      { x: distance, duration: 0.54, ease: "power3.out" },
      0.19,
    );
    if (arriving.length)
      timeline.from(
        arriving,
        {
          x: distance * 0.24,
          y: -12,
          opacity: 0,
          duration: 0.46,
          stagger: {
            each: Math.min(0.072, 0.42 / Math.max(1, arriving.length - 1)),
            from: "start",
          },
          ease: "power2.out",
        },
        0.27,
      );
    timeline.eventCallback("onComplete", cleanup);
  }
  componentWillUnmount() {
    this.cleanup?.();
  }
  render() {
    return null;
  }
}
export default function PageFlow() {
  const path = usePathname();
  const query = useSearchParams();
  return (
    <Flow
      path={
        path === "/login"
          ? path +
            "?" +
            (query.get("recover") === "1"
              ? "recover"
              : query.get("tab") || "access") +
            "/" +
            (query.get("categoria") || "") +
            "/" +
            (query.get("page") || "1") +
            "/" +
            (query.get("editar") || "") +
            "/" +
            (query.get("cor") || "")
          : path
      }
    />
  );
}
