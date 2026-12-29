export function sprite(x: number, y: number, w: number, h: number) {
  return {
    aspectRatio: w + "/" + h,
    backgroundImage: "url(/referencia.png)",
    backgroundSize: 80000 / w + "% auto",
    backgroundPosition:
      (x * 100) / (800 - w) + "% " + (y * 100) / (1600 - h) + "%",
  };
}
export function Logo({ src }: { src: string | null }) {
  return (
    <span
      role="img"
      aria-label="Ari das Havaianas"
      className={src ? "logo custom" : "logo"}
      style={
        src ? { backgroundImage: "url(" + src + ")" } : sprite(33, 10, 491, 73)
      }
    />
  );
}
