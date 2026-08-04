import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LoginForm } from "./login-form";

vi.mock("./actions", () => ({
  loginAction: vi.fn(),
}));

describe("LoginForm", () => {
  it("يسمح بإظهار وإخفاء كلمة المرور بلوحة المفاتيح", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    const input = screen.getByLabelText("كلمة المرور");
    const toggle = screen.getByRole("button", {
      name: "إظهار كلمة المرور",
    });

    expect(input).toHaveAttribute("type", "password");
    await user.click(toggle);
    expect(input).toHaveAttribute("type", "text");
    expect(toggle).toHaveAccessibleName("إخفاء كلمة المرور");
  });
});
