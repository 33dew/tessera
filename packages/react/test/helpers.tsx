import { type RenderResult, render } from "@testing-library/react";
import type { ReactNode } from "react";

export interface FormRenderResult extends RenderResult {
  form: HTMLFormElement;
  data: () => FormData;
  reset: () => void;
}

/** Renders `children` in a form and returns helpers to read its data and reset it. */
export function renderInForm(children: ReactNode): FormRenderResult {
  const result = render(<form aria-label="Test form">{children}</form>);
  const form = result.container.querySelector("form") as HTMLFormElement;
  return {
    ...result,
    form,
    data: () => new FormData(form),
    reset: () => form.reset(),
  };
}
