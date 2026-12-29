"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
type GoogleWindow = Window & { dataLayer?: IArguments[]; ariTag?: string };
function tag(...args: unknown[]) {
  void args;
  const queue = ((window as GoogleWindow).dataLayer ??= []);
  // Google tag expects an arguments object.
  // eslint-disable-next-line prefer-rest-params
  queue.push(arguments);
}
export default function GoogleTag({
  origin,
  measurement,
}: {
  origin: string;
  measurement: string;
}) {
  const path = usePathname();
  useEffect(() => {
    const w = window as GoogleWindow;
    const probe = window.parent !== window && location.search === "?checkGA=1";
    if (
      location.origin !== origin &&
      !(
        location.origin.replace("127.0.0.1", "localhost") ===
          origin.replace("127.0.0.1", "localhost") &&
        /^http:\/\/(localhost|127\.0\.0\.1):/.test(origin)
      )
    )
      return;
    if (!w.ariTag) {
      w.ariTag = measurement;
      tag("js", new Date());
      tag("config", measurement, { send_page_view: false });
      const script = document.createElement("script");
      script.async = true;
      script.src = "https://www.googletagmanager.com/gtag/js?id=" + measurement;
      document.head.append(script);
    }
    if (probe)
      tag("get", measurement, "client_id", (id: string) => {
        if (id)
          window.parent.postMessage({ readyGA: measurement }, location.origin);
      });
    else
      tag("event", "page_view", {
        send_to: measurement,
        page_location: location.href,
      });
  }, [origin, measurement, path]);
  return null;
}
