/** Dashboard pages end to end against the fake API (FR-ADM-01, -03, -04). */
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { createDashboardServer, errorBody, facility, tokens } from "./fakeServer";
import { renderApp } from "./renderApp";

const user = () => userEvent.setup();

describe("access", () => {
  it("sends signed-out visitors to sign-in", async () => {
    const router = renderApp(createDashboardServer(), "/team");
    await screen.findByRole("heading", { name: "Sign in to LotLine" });
    expect(router.state.location.pathname).toBe("/login");
  });

  it("shows a not-found page for unknown addresses", async () => {
    renderApp(createDashboardServer(), "/nope");
    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument();
  });
});

describe("sign in", () => {
  async function fillLogin() {
    await user().type(screen.getByLabelText(/^Email/), "rosa@example.com");
    await user().type(screen.getByLabelText(/^Password/), "dock-door-7-salmon");
    await user().click(screen.getByRole("button", { name: "Sign in" }));
  }

  it("signs in and opens the facility page", async () => {
    const server = createDashboardServer();
    server.on("POST", "/api/v1/auth/owner/login", () => ({ status: 200, body: tokens("owner") }));
    const router = renderApp(server, "/login");
    await fillLogin();
    expect(await screen.findByRole("heading", { name: "Facility profile" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/facility");
    expect(server.callsTo("GET", "/api/v1/facility")[0]?.auth).toBe("Bearer owner-access");
  });

  it("returns to the page the visitor asked for", async () => {
    const server = createDashboardServer();
    server.on("POST", "/api/v1/auth/owner/login", () => ({ status: 200, body: tokens("owner") }));
    const router = renderApp(server, "/devices");
    await screen.findByRole("heading", { name: "Sign in to LotLine" });
    await fillLogin();
    await screen.findByRole("heading", { name: "Phones" });
    expect(router.state.location.pathname).toBe("/devices");
  });

  it("explains a wrong password", async () => {
    const server = createDashboardServer();
    server.on("POST", "/api/v1/auth/owner/login", () => ({
      status: 401,
      body: errorBody("invalid_credentials"),
    }));
    renderApp(server, "/login");
    await fillLogin();
    expect(await screen.findByRole("alert")).toHaveTextContent("Email or password is wrong.");
  });

  it("asks which warehouse when the user has several", async () => {
    const server = createDashboardServer();
    server.on("POST", "/api/v1/auth/owner/login", (body) =>
      (body as { facility_id?: string }).facility_id === "f2"
        ? { status: 200, body: tokens("manager") }
        : {
            status: 400,
            body: errorBody("facility_required", {
              facilities: [{ id: "f2", name: "South Dock" }],
            }),
          },
    );
    renderApp(server, "/login");
    await fillLogin();
    await user().click(await screen.findByRole("button", { name: "South Dock" }));
    expect(await screen.findByRole("heading", { name: "Facility profile" })).toBeInTheDocument();
  });

  it("explains an account with no warehouse to open", async () => {
    const server = createDashboardServer();
    server.on("POST", "/api/v1/auth/owner/login", () => ({
      status: 400,
      body: errorBody("facility_required", {}),
    }));
    renderApp(server, "/login");
    await fillLogin();
    expect(await screen.findByRole("alert")).toHaveTextContent("no warehouse you can open");
  });

  it("says when the API can't be reached", async () => {
    const server = createDashboardServer();
    server.on("POST", "/api/v1/auth/owner/login", () => "offline");
    renderApp(server, "/login");
    await fillLogin();
    expect(await screen.findByRole("alert")).toHaveTextContent("Can't reach LotLine");
  });
});

describe("sign up", () => {
  async function fillSignup() {
    const u = user();
    await u.type(screen.getByLabelText(/^Your full name/), "Rosa Diaz");
    await u.type(screen.getByLabelText(/^Email/), "rosa@example.com");
    await u.type(screen.getByLabelText(/^Password/), "dock-door-7-salmon");
    await u.type(screen.getByLabelText(/^Company name/), "South Fork Produce");
    await u.type(screen.getByLabelText(/^Facility code/), "SFP1");
    await u.type(screen.getByLabelText(/^Legal business name/), "South Fork Produce LLC");
    await u.type(screen.getByLabelText(/^Business phone/), "312 555 0100");
    await u.type(screen.getByLabelText(/^Street address/), "100 Market St");
    await u.type(screen.getByLabelText(/^City/), "Chicago");
    await u.type(screen.getByLabelText(/^State/), "IL");
    await u.type(screen.getByLabelText(/^ZIP code/), "6060");
    await u.type(screen.getByLabelText(/^Contact name/), "Rosa Diaz");
    await u.type(screen.getByLabelText(/^Contact phone/), "312 555 0101");
    await u.click(screen.getByRole("button", { name: "Create account" }));
  }

  it("shows the API's field errors next to the right fields", async () => {
    const server = createDashboardServer();
    server.on("POST", "/api/v1/auth/owner/signup", () => ({
      status: 400,
      body: errorBody("validation_error", {
        facility: { postal_code: ["Use a 5-digit ZIP or ZIP+4."] },
      }),
    }));
    renderApp(server, "/signup");
    await fillSignup();
    const zip = await screen.findByLabelText(/^ZIP code/);
    await waitFor(() => {
      expect(zip).toHaveAttribute("aria-invalid", "true");
    });
    expect(zip).toHaveAccessibleDescription("Use a 5-digit ZIP or ZIP+4.");
    expect(screen.getByRole("alert")).toHaveTextContent("Please fix the highlighted fields.");
  });

  it("creates the account, sends the facility fields and opens the dashboard", async () => {
    const server = createDashboardServer();
    server.on("POST", "/api/v1/auth/owner/signup", () => ({ status: 201, body: tokens("owner") }));
    renderApp(server, "/signup");
    await fillSignup();
    expect(await screen.findByRole("heading", { name: "Facility profile" })).toBeInTheDocument();
    const sent = server.callsTo("POST", "/api/v1/auth/owner/signup")[0]?.body as Record<
      string,
      unknown
    >;
    expect(sent).toMatchObject({
      full_name: "Rosa Diaz",
      organization_name: "South Fork Produce",
      facility: { code: "SFP1", postal_code: "6060", timezone: "America/Chicago" },
    });
    expect(sent.facility).not.toHaveProperty("fda_contact_email"); // optional and empty
  });

  it("points an existing email to sign-in", async () => {
    const server = createDashboardServer();
    server.on("POST", "/api/v1/auth/owner/signup", () => ({
      status: 409,
      body: errorBody("email_in_use"),
    }));
    renderApp(server, "/signup");
    await fillSignup();
    expect(await screen.findByLabelText(/^Email/)).toHaveAccessibleDescription(
      "An account with this email already exists. Sign in instead.",
    );
  });
});

describe("facility", () => {
  it("lets the owner edit and save", async () => {
    const server = createDashboardServer();
    server.on("PATCH", "/api/v1/facility", (body) => ({
      status: 200,
      body: { ...facility, ...(body as object) },
    }));
    renderApp(server, "/facility", "owner");
    const name = await screen.findByLabelText(/^Legal business name/);
    expect(name).toHaveValue("South Fork Produce LLC");
    expect(screen.getByText("SFP1")).toBeInTheDocument();
    await user().clear(name);
    await user().type(name, "South Fork Produce Co");
    await user().click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Saved.");
    const sent = server.callsTo("PATCH", "/api/v1/facility")[0]?.body as Record<string, unknown>;
    expect(sent.legal_name).toBe("South Fork Produce Co");
    expect(sent).not.toHaveProperty("code"); // fixed after creation
  });

  it("is read-only for managers", async () => {
    renderApp(createDashboardServer(), "/facility", "manager");
    expect(await screen.findByLabelText(/^Legal business name/)).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Only the owner can change the facility profile.",
    );
    expect(screen.queryByRole("button", { name: "Save changes" })).not.toBeInTheDocument();
  });
});

describe("team", () => {
  it("lists members with roles and marks the signed-in user", async () => {
    renderApp(createDashboardServer(), "/team", "owner");
    const row = (await screen.findByText("Luis Ramos")).closest("tr");
    expect(row).not.toBeNull();
    expect(within(row as HTMLElement).getByText("Dock worker")).toBeInTheDocument();
    expect(screen.getByText("(you)")).toBeInTheDocument();
  });

  it("adds a dock worker and shows the generated PIN once", async () => {
    const server = createDashboardServer();
    server.on("POST", "/api/v1/users", () => ({
      status: 201,
      body: {
        id: "u-kim",
        full_name: "Kim Lee",
        phone: "+13125550300",
        email: null,
        role: "dock_worker",
        is_active: true,
        created_at: "x",
        initial_pin: "482915",
      },
    }));
    renderApp(server, "/team", "owner");
    const form = await screen.findByRole("region", { name: "Add dock worker" });
    await user().type(within(form).getByLabelText(/^Name/), "Kim Lee");
    await user().type(within(form).getByLabelText(/^Mobile number/), "312 555 0300");
    await user().click(within(form).getByRole("button", { name: "Add" }));

    const dialog = await screen.findByRole("dialog", { name: "PIN for Kim Lee" });
    expect(within(dialog).getByTestId("shown-pin")).toHaveTextContent("482915");
    expect(server.callsTo("POST", "/api/v1/users")[0]?.body).toEqual({
      role: "dock_worker",
      full_name: "Kim Lee",
      phone: "312 555 0300",
    });
    await user().click(within(dialog).getByRole("button", { name: "Close" }));
    expect(screen.queryByText("482915")).not.toBeInTheDocument();
  });

  it("shows a duplicate phone next to the phone field", async () => {
    const server = createDashboardServer();
    server.on("POST", "/api/v1/users", () => ({ status: 409, body: errorBody("phone_in_use") }));
    renderApp(server, "/team", "owner");
    const form = await screen.findByRole("region", { name: "Add dock worker" });
    await user().type(within(form).getByLabelText(/^Name/), "Dup");
    await user().type(within(form).getByLabelText(/^Mobile number/), "312 555 0200");
    await user().click(within(form).getByRole("button", { name: "Add" }));
    expect(
      await within(form).findByText("This phone number is already in use."),
    ).toBeInTheDocument();
  });

  it("deactivates only after confirmation", async () => {
    const server = createDashboardServer();
    server.on("PATCH", "/api/v1/users/u-luis", () => ({ status: 200, body: {} }));
    renderApp(server, "/team", "owner");
    await user().click(await screen.findByRole("button", { name: "Deactivate" }));
    const dialog = screen.getByRole("dialog", { name: "Deactivate" });
    expect(dialog).toHaveTextContent("Deactivate Luis Ramos?");
    expect(server.callsTo("PATCH", "/api/v1/users/u-luis")).toHaveLength(0);
    await user().click(within(dialog).getByRole("button", { name: "Deactivate" }));
    await waitFor(() => {
      expect(server.callsTo("PATCH", "/api/v1/users/u-luis")[0]?.body).toEqual({
        is_active: false,
      });
    });
  });

  it("closes a dialog with Escape", async () => {
    renderApp(createDashboardServer(), "/team", "owner");
    await user().click(await screen.findByRole("button", { name: "Deactivate" }));
    await user().keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("resets a PIN only after confirmation, then shows the new one", async () => {
    const server = createDashboardServer();
    server.on("POST", "/api/v1/users/u-luis/reset-pin", () => ({
      status: 200,
      body: { initial_pin: "730519" },
    }));
    renderApp(server, "/team", "owner");
    await user().click(await screen.findByRole("button", { name: "Reset PIN" }));
    const confirm = screen.getByRole("dialog", { name: "Reset PIN" });
    expect(confirm).toHaveTextContent("Reset Luis Ramos's PIN?");
    expect(server.callsTo("POST", "/api/v1/users/u-luis/reset-pin")).toHaveLength(0);
    await user().click(within(confirm).getByRole("button", { name: "Reset PIN" }));
    const dialog = await screen.findByRole("dialog", { name: "PIN for Luis Ramos" });
    expect(dialog).toHaveTextContent("730519");
  });

  it("shows only the latest action's error", async () => {
    const server = createDashboardServer();
    server.on("PATCH", "/api/v1/users/u-luis", () => "offline");
    server.on("POST", "/api/v1/users/u-luis/reset-pin", () => ({
      status: 403,
      body: errorBody("permission_denied"),
    }));
    renderApp(server, "/team", "owner");
    await user().click(await screen.findByRole("button", { name: "Deactivate" }));
    await user().click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Deactivate" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("Can't reach LotLine");
    await user().click(screen.getByRole("button", { name: "Reset PIN" }));
    await user().click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Reset PIN" }),
    );
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Your role doesn't allow this.");
    });
    expect(screen.getAllByRole("alert")).toHaveLength(1);
  });

  it.each([
    [
      { non_field_errors: ["This person can't be added here."] },
      "This person can't be added here.",
    ],
    [{ role: ['"owner" is not a valid choice.'] }, '"owner" is not a valid choice.'],
  ])(
    "never hides a validation error that has no field on the form (%j)",
    async (details, message) => {
      const server = createDashboardServer();
      server.on("POST", "/api/v1/users", () => ({
        status: 400,
        body: errorBody("validation_error", details),
      }));
      renderApp(server, "/team", "owner");
      const form = await screen.findByRole("region", { name: "Add dock worker" });
      await user().type(within(form).getByLabelText(/^Name/), "Kim");
      await user().type(within(form).getByLabelText(/^Mobile number/), "312 555 0300");
      await user().click(within(form).getByRole("button", { name: "Add" }));
      expect(await within(form).findByRole("alert")).toHaveTextContent(message);
    },
  );

  it("hides manager creation from managers", async () => {
    renderApp(createDashboardServer(), "/team", "manager");
    await screen.findByRole("region", { name: "Add dock worker" });
    expect(screen.queryByRole("region", { name: "Add manager" })).not.toBeInTheDocument();
  });

  it("lets the owner add a manager", async () => {
    const server = createDashboardServer();
    server.on("POST", "/api/v1/users", () => ({
      status: 201,
      body: {
        id: "u-dana",
        full_name: "Dana",
        phone: null,
        email: "dana@example.com",
        role: "manager",
        is_active: true,
        created_at: "x",
        initial_pin: null,
      },
    }));
    renderApp(server, "/team", "owner");
    const form = await screen.findByRole("region", { name: "Add manager" });
    await user().type(within(form).getByLabelText(/^Name/), "Dana");
    await user().type(within(form).getByLabelText(/^Email/), "dana@example.com");
    await user().type(within(form).getByLabelText(/^Password/), "dock-door-7-salmon");
    await user().click(within(form).getByRole("button", { name: "Add" }));
    await waitFor(() => {
      expect(server.callsTo("POST", "/api/v1/users")[0]?.body).toEqual({
        role: "manager",
        full_name: "Dana",
        email: "dana@example.com",
        password: "dock-door-7-salmon",
      });
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("phones", () => {
  it("lists phones and disconnects one after confirmation", async () => {
    const server = createDashboardServer();
    server.on("POST", "/api/v1/devices/d-1/revoke", () => ({ status: 200, body: {} }));
    renderApp(server, "/devices", "owner");
    expect(await screen.findByText("Dock phone 1")).toBeInTheDocument();
    expect(screen.getByText("QB6")).toBeInTheDocument();
    await user().click(screen.getByRole("button", { name: "Disconnect" }));
    const dialog = screen.getByRole("dialog", { name: "Disconnect" });
    await user().click(within(dialog).getByRole("button", { name: "Disconnect" }));
    await waitFor(() => {
      expect(server.callsTo("POST", "/api/v1/devices/d-1/revoke")).toHaveLength(1);
    });
  });

  it("explains how to add a phone when there are none", async () => {
    const server = createDashboardServer();
    server.on("GET", "/api/v1/devices", () => ({ status: 200, body: [] }));
    renderApp(server, "/devices", "owner");
    expect(await screen.findByText(/No phones yet/)).toBeInTheDocument();
  });
});

describe("session", () => {
  it("signs out: revokes the refresh token and returns to sign-in", async () => {
    const server = createDashboardServer();
    const router = renderApp(server, "/facility", "owner");
    await user().click(await screen.findByRole("button", { name: "Sign out" }));
    await screen.findByRole("heading", { name: "Sign in to LotLine" });
    expect(router.state.location.pathname).toBe("/login");
    expect(server.callsTo("POST", "/api/v1/auth/logout")[0]?.body).toEqual({
      refresh: "owner-refresh",
    });
  });

  it("does not send the next person back to the previous user's page", async () => {
    const server = createDashboardServer();
    server.on("POST", "/api/v1/auth/owner/login", () => ({ status: 200, body: tokens("manager") }));
    const router = renderApp(server, "/devices", "owner");
    await user().click(await screen.findByRole("button", { name: "Sign out" }));
    await screen.findByRole("heading", { name: "Sign in to LotLine" });
    await user().type(screen.getByLabelText(/^Email/), "dana@example.com");
    await user().type(screen.getByLabelText(/^Password/), "dock-door-7-salmon");
    await user().click(screen.getByRole("button", { name: "Sign in" }));
    await screen.findByRole("heading", { name: "Facility profile" });
    expect(router.state.location.pathname).toBe("/facility");
  });

  it("renews an expired access token transparently", async () => {
    const server = createDashboardServer();
    let renewed = false;
    server.on("GET", "/api/v1/facility", (_body, request) =>
      request.headers.get("Authorization") === "Bearer fresh"
        ? { status: 200, body: facility }
        : { status: 401, body: errorBody("token_not_valid") },
    );
    server.on("POST", "/api/v1/auth/refresh", () => {
      renewed = true;
      return { status: 200, body: { access: "fresh", refresh: "fresh-refresh" } };
    });
    renderApp(server, "/facility", "owner");
    expect(await screen.findByLabelText(/^Legal business name/)).toHaveValue(
      "South Fork Produce LLC",
    );
    expect(renewed).toBe(true);
  });

  it("drops the previous user's cached data when the session expires", async () => {
    const server = createDashboardServer();
    const router = renderApp(server, "/team", "owner");
    await screen.findByText("Luis Ramos");
    expect(router.queryClient.getQueryData(["members"])).toBeDefined();
    // The owner's session expires for good while the tab is open.
    server.on("GET", "/api/v1/devices", () => ({
      status: 401,
      body: errorBody("token_not_valid"),
    }));
    server.on("POST", "/api/v1/auth/refresh", () => ({
      status: 401,
      body: errorBody("token_not_valid"),
    }));
    await user().click(screen.getByRole("link", { name: "Phones" }));
    await screen.findByRole("heading", { name: "Sign in to LotLine" });
    expect(router.queryClient.getQueryData(["members"])).toBeUndefined();
    expect(router.queryClient.getQueryData(["facility"])).toBeUndefined();
  });

  it("returns to sign-in when the session has expired for good", async () => {
    const server = createDashboardServer();
    server.on("GET", "/api/v1/facility", () => ({
      status: 401,
      body: errorBody("token_not_valid"),
    }));
    server.on("POST", "/api/v1/auth/refresh", () => ({
      status: 401,
      body: errorBody("token_not_valid"),
    }));
    const router = renderApp(server, "/facility", "owner");
    await screen.findByRole("heading", { name: "Sign in to LotLine" });
    expect(router.state.location.pathname).toBe("/login");
  });
});
