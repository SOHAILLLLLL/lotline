import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Button } from "@/components/Button";
import { Dialog } from "@/components/Dialog";

function renderDialog(onClose = vi.fn()) {
  const ui = (close: () => void) => (
    <>
      <button type="button">Behind</button>
      <Dialog
        title="Confirm"
        onClose={close}
        actions={
          <>
            <Button>Cancel</Button>
            <Button>OK</Button>
          </>
        }
      >
        <p>Sure?</p>
      </Dialog>
    </>
  );
  const view = render(ui(onClose));
  return {
    ...view,
    rerenderWith: (close: () => void) => {
      view.rerender(ui(close));
    },
  };
}

describe("Dialog", () => {
  it("keeps Tab inside the dialog", async () => {
    renderDialog();
    const u = userEvent.setup();
    await u.tab();
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    await u.tab();
    expect(screen.getByRole("button", { name: "OK" })).toHaveFocus();
    await u.tab();
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    await u.tab({ shift: true });
    expect(screen.getByRole("button", { name: "OK" })).toHaveFocus();
  });

  it("does not move focus when the page re-renders with a new onClose", async () => {
    const { rerenderWith } = renderDialog();
    const u = userEvent.setup();
    await u.tab();
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    rerenderWith(vi.fn());
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
  });

  it("calls the latest onClose on Escape", async () => {
    const first = vi.fn();
    const latest = vi.fn();
    const { rerenderWith } = renderDialog(first);
    rerenderWith(latest);
    await userEvent.setup().keyboard("{Escape}");
    expect(latest).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
  });
});
