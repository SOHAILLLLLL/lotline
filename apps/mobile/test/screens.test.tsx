/** Screen behaviour: glove flows (Law C-2), feedback text, FR-ADM-03 AC4 (switch = 2 taps + PIN). */
import { act, fireEvent, renderRouter, screen, waitFor } from "expo-router/testing-library";

import RootLayout from "@/app/_layout";
import HomeScreen from "@/app/home";
import Index from "@/app/index";
import LoginScreen from "@/app/login";
import SetupScreen from "@/app/setup";
import { deviceRepository } from "@/db";

import { luis, profile, service, useSession } from "./sessionHarness";

jest.mock("@/session", () =>
  jest.requireActual<typeof import("./sessionHarness")>("./sessionHarness"),
);
jest.mock("@/db", () => jest.requireActual<typeof import("@/db/index.web")>("@/db/index.web"));

const routes = { index: Index, login: LoginScreen, home: HomeScreen, setup: SetupScreen };

/** Render the real route tree in memory, starting at `url`. */
function renderAt(url: string) {
  return renderRouter(routes, { initialUrl: url });
}

// RNTL 14: render, fireEvent and act are async.
async function press(testID: string) {
  await fireEvent.press(screen.getByTestId(testID));
}

async function typePin(pin: string) {
  for (const digit of pin) await press(`key-${digit}`);
}

beforeEach(async () => {
  jest.clearAllMocks();
  await deviceRepository.forgetDevice();
  await act(() => {
    useSession.setState({
      status: "signedOut",
      profile,
      worker: null,
      accessToken: null,
      offline: false,
      deviceWasRevoked: false,
    });
  });
});

describe("login", () => {
  it("lets a returning worker switch in with a tap and a PIN", async () => {
    await deviceRepository.startWorkerSession(luis, new Date());
    await deviceRepository.endWorkerSession();
    service.workerLogin.mockResolvedValue({ kind: "ok", worker: luis, accessToken: "a" });

    await renderAt("/login");
    await press(`worker-${luis.phone}`); // tap 1
    expect(screen.getByText("PIN for Luis Ramos")).toBeTruthy();
    expect(screen.getByTestId("sign-in")).toBeDisabled();
    await typePin("4071");
    await press("sign-in"); // tap 2

    await waitFor(() => {
      expect(service.workerLogin).toHaveBeenCalledWith("3125550200", "4071");
    });
    expect(useSession.getState().status).toBe("signedIn");
    await waitFor(() => {
      expect(screen).toHavePathname("/home");
    });
  });

  it("starts on the phone pad when nobody signed in here before", async () => {
    await renderAt("/login");
    await screen.findByText("Enter your phone number");
    expect(screen.getByTestId("phone-next")).toBeDisabled();
    await typePin("31255502009"); // the 11th digit is ignored
    expect(screen.getByTestId("phone-display")).toHaveTextContent("(312) 555-0200");
    await press("key-delete");
    expect(screen.getByTestId("phone-display")).toHaveTextContent("(312) 555-020");
    await press("key-0");
    await press("phone-next");
    expect(screen.getByText("Enter your PIN")).toBeTruthy();
  });

  it("lets a first-time worker go back from the PIN to fix the phone number", async () => {
    await renderAt("/login");
    await screen.findByText("Enter your phone number");
    await typePin("3125550299");
    await press("phone-next");
    await typePin("40");
    await press("back");
    expect(screen.getByTestId("phone-display")).toHaveTextContent("(312) 555-0299");
    await press("key-delete");
    await typePin("0");
    await press("phone-next");
    expect(screen.getByTestId("sign-in")).toBeDisabled(); // PIN was cleared
  });

  it("caps the PIN at 6 digits and explains a lockout", async () => {
    service.workerLogin.mockResolvedValue({
      kind: "error",
      reason: "pinLocked",
      retryAfterSeconds: 200,
    });
    await renderAt("/login");
    await screen.findByText("Enter your phone number");
    await typePin("3125550200");
    await press("phone-next");
    await typePin("12345678");
    await press("sign-in");
    await waitFor(() => {
      expect(service.workerLogin).toHaveBeenCalledWith("3125550200", "123456");
    });
    expect(
      await screen.findByText(
        "Too many wrong PINs. Try again in 4 min, or ask your manager to reset it.",
      ),
    ).toBeTruthy();
  });

  it.each([
    ["invalidCredentials", "Phone number or PIN is wrong."],
    ["noConnection", "No signal. Step out of the cooler and try again."],
  ] as const)("shows %s plainly", async (reason, message) => {
    service.workerLogin.mockResolvedValue({ kind: "error", reason });
    await renderAt("/login");
    await screen.findByText("Enter your phone number");
    await typePin("3125550200");
    await press("phone-next");
    await typePin("4071");
    await press("sign-in");
    expect(await screen.findByText(message)).toBeTruthy();
  });
});

describe("home", () => {
  beforeEach(async () => {
    await act(() => {
      useSession.setState({ status: "signedIn", worker: luis, accessToken: "a" });
    });
  });

  it("greets the worker and shows the facility and phone code", async () => {
    await renderAt("/home");
    expect(screen.getByText("Hi, Luis Ramos")).toBeTruthy();
    expect(screen.getByText("South Fork Produce LLC · Phone ULY")).toBeTruthy();
  });

  it("shows receive/ship as visibly disabled until scanning ships", async () => {
    await renderAt("/home");
    const receive = screen.getByRole("button", { name: /RECEIVE/ });
    expect(receive).toBeDisabled();
    expect(screen.getAllByText("Scanning comes in the next update.")).toHaveLength(2);
  });

  it("tells the worker when the phone is offline", async () => {
    await act(() => {
      useSession.setState({ offline: true });
    });
    await renderAt("/home");
    expect(screen.getByText("Offline. Your work is saved on this phone.")).toBeTruthy();
  });

  it("switches worker in one tap", async () => {
    await renderAt("/home");
    await press("switch-worker");
    await waitFor(() => {
      expect(service.signOut).toHaveBeenCalled();
    });
    expect(useSession.getState().status).toBe("signedOut");
    await waitFor(() => {
      expect(screen).toHavePathname("/login");
    });
  });
});

describe("routing", () => {
  it.each([
    ["needsSetup", "/setup"],
    ["signedOut", "/login"],
    ["signedIn", "/home"],
  ] as const)("sends %s to %s", async (status, path) => {
    await act(() => {
      useSession.setState({ status, worker: luis });
    });
    await renderAt("/");
    await waitFor(() => {
      expect(screen).toHavePathname(path);
    });
  });

  it("keeps a signed-out worker away from home", async () => {
    await renderAt("/home");
    await waitFor(() => {
      expect(screen).toHavePathname("/login");
    });
  });
});

describe("start-up", () => {
  it("offers a retry when start-up fails, then continues", async () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
    await act(() => {
      useSession.setState({ status: "booting" });
    });
    service.boot
      .mockRejectedValueOnce(new Error("keystore unavailable"))
      .mockResolvedValueOnce({ status: "signedOut", profile });
    await renderRouter({ _layout: RootLayout, ...routes }, { initialUrl: "/" });
    expect(
      await screen.findByText(
        "LotLine could not start. Try again; if it keeps happening, call support.",
      ),
    ).toBeTruthy();
    await press("boot-retry");
    await waitFor(() => {
      expect(screen).toHavePathname("/login");
    });
    warn.mockRestore();
  });
});

describe("setup", () => {
  beforeEach(async () => {
    await act(() => {
      useSession.setState({ status: "needsSetup", profile: null });
    });
  });

  async function fillIn() {
    await fireEvent.changeText(screen.getByTestId("setup-email"), " rosa@example.com ");
    await fireEvent.changeText(screen.getByTestId("setup-password"), "dock-door-7-salmon");
  }

  it("needs email and password before connecting", async () => {
    await renderAt("/setup");
    expect(screen.getByTestId("setup-submit")).toBeDisabled();
    await fillIn();
    expect(screen.getByTestId("setup-submit")).toBeEnabled();
  });

  it("registers with the trimmed email", async () => {
    service.registerDevice.mockResolvedValue({ kind: "ok", profile });
    await renderAt("/setup");
    await fillIn();
    await fireEvent.changeText(screen.getByTestId("setup-label"), "Dock phone 1");
    await press("setup-submit");
    await waitFor(() => {
      expect(service.registerDevice).toHaveBeenCalledWith({
        email: "rosa@example.com",
        password: "dock-door-7-salmon",
        label: "Dock phone 1",
      });
    });
    expect(useSession.getState().status).toBe("signedOut");
    await waitFor(() => {
      expect(screen).toHavePathname("/login");
    });
  });

  it("lets an owner with several warehouses pick one", async () => {
    service.registerDevice
      .mockResolvedValueOnce({ kind: "chooseFacility", facilities: [{ id: "f2", name: "South" }] })
      .mockResolvedValueOnce({ kind: "error", reason: "noConnection" });
    await renderAt("/setup");
    await fillIn();
    await press("setup-submit");
    await fireEvent.press(await screen.findByText("South"));
    await waitFor(() => {
      expect(service.registerDevice).toHaveBeenLastCalledWith(
        expect.objectContaining({ facilityId: "f2" }),
      );
    });
    expect(
      await screen.findByText("No signal. Step out of the cooler and try again."),
    ).toBeTruthy();
  });

  it("recovers the button when setup throws unexpectedly", async () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
    service.registerDevice.mockRejectedValueOnce(new Error("keystore"));
    await renderAt("/setup");
    await fillIn();
    await press("setup-submit");
    expect(
      await screen.findByText("Something went wrong. Try again, or ask your manager."),
    ).toBeTruthy();
    expect(screen.getByTestId("setup-submit")).toBeEnabled();
    warn.mockRestore();
  });

  it("explains that a manager disconnected the phone", async () => {
    await act(() => {
      useSession.setState({ deviceWasRevoked: true });
    });
    await renderAt("/setup");
    expect(
      screen.getByText("This phone was disconnected. A manager needs to set it up again."),
    ).toBeTruthy();
  });
});
