/** Component tests for `AuthPage` login/register flows. */
import { MantineProvider } from "@mantine/core";
import { Notifications } from "@mantine/notifications";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import AuthPage from "./AuthPage";

vi.mock("../authApi", () => ({
  login: vi.fn().mockResolvedValue({
    user: { id: "u1", name: "User", email: "user@example.com" },
    accessToken: "token"
  }),
  register: vi.fn().mockResolvedValue({
    user: { id: "u1", name: "User", email: "user@example.com" },
    accessToken: "token"
  })
}));

vi.mock("../storage/authStorage", () => ({
  setAccessToken: vi.fn(),
  getAccessToken: vi.fn()
}));

import { login, register } from "../authApi";
import { setAccessToken } from "../storage/authStorage";

function renderAuth(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } }
  });
  return render(
    <MantineProvider>
      <Notifications />
      <QueryClientProvider client={client}>{ui}</QueryClientProvider>
    </MantineProvider>
  );
}

describe("AuthPage", () => {
  it("shows validation error for invalid login email", async () => {
    renderAuth(<AuthPage />);

    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "bad" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "password123" } });
    fireEvent.click(screen.getByRole("button", { name: "Login" }));

    expect(await screen.findByText("Invalid email format.")).toBeInTheDocument();
  });

  it("calls login API and stores token on successful login", async () => {
    const onAuthenticated = vi.fn();
    renderAuth(<AuthPage onAuthenticated={onAuthenticated} />);

    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "user@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "password123" } });
    fireEvent.click(screen.getByRole("button", { name: "Login" }));

    await waitFor(() => {
      expect(login).toHaveBeenCalled();
      expect(vi.mocked(login).mock.calls[0][0]).toEqual({
        email: "user@example.com",
        password: "password123"
      });
      expect(setAccessToken).toHaveBeenCalledWith("token");
      expect(onAuthenticated).toHaveBeenCalledWith("token");
    });
  });

  it("validates register fields before calling register API", async () => {
    renderAuth(<AuthPage />);

    fireEvent.click(screen.getByRole("button", { name: "Register" }));

    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "A" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "user@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "password123" } });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByText("Name must be at least 2 characters.")).toBeInTheDocument();
    expect(register).not.toHaveBeenCalled();
  });

  it("submits register when fields are valid", async () => {
    renderAuth(<AuthPage />);

    fireEvent.click(screen.getByRole("button", { name: "Register" }));

    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Jane" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "jane@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "password123" } });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() => {
      expect(register).toHaveBeenCalled();
      expect(vi.mocked(register).mock.calls[0][0]).toEqual({
        name: "Jane",
        email: "jane@example.com",
        password: "password123"
      });
    });
  });
});
