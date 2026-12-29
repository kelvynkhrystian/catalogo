"use client";
import { useFormStatus } from "react-dom";
import type { ComponentProps } from "react";

export default function Submit({
  confirmation,
  ...props
}: ComponentProps<"button"> & { confirmation?: string }) {
  const { pending, data } = useFormStatus();
  const active =
    pending &&
    (props.name
      ? data.has(props.name)
      : !data.has("nextColor") && !data.has("remove"));
  return (
    <button
      {...props}
      onClick={(event) => {
        if (confirmation && !confirm(confirmation)) event.preventDefault();
        else props.onClick?.(event);
      }}
      disabled={pending || props.disabled}
      aria-busy={active}
    />
  );
}
