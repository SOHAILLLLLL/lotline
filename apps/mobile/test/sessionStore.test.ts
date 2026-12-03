import { createSessionStore } from "@/session/store";

import { luis, profile, service } from "./sessionHarness";

function freshStore() {
  return createSessionStore(service);
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("session store", () => {
  it("boots into each state", async () => {
    const store = freshStore();
    service.boot.mockResolvedValueOnce({ status: "needsSetup" });
    await store.getState().boot();
    expect(store.getState()).toMatchObject({ status: "needsSetup", profile: null });

    service.boot.mockResolvedValueOnce({ status: "signedOut", profile });
    await store.getState().boot();
    expect(store.getState()).toMatchObject({ status: "signedOut", profile, worker: null });

    service.boot.mockResolvedValueOnce({ status: "signedIn", profile, worker: luis });
    await store.getState().boot();
    expect(store.getState()).toMatchObject({ status: "signedIn", worker: luis });
    await Promise.resolve(); // background renewal
    expect(service.renewAccess).toHaveBeenCalledTimes(1);
    expect(store.getState().accessToken).toBe("renewed");
  });

  it.each([
    [{ kind: "offline" }, { status: "signedIn", offline: true }],
    [{ kind: "signedOut" }, { status: "signedOut", worker: null }],
    [{ kind: "deviceRevoked" }, { status: "needsSetup", deviceWasRevoked: true }],
  ] as const)("applies renewal result %j", async (result, expected) => {
    const store = freshStore();
    store.setState({ status: "signedIn", profile, worker: luis });
    service.renewAccess.mockResolvedValueOnce(result);
    await store.getState().renewAccess();
    expect(store.getState()).toMatchObject(expected);
  });

  it("does not renew when nobody is signed in", async () => {
    const store = freshStore();
    store.setState({ status: "signedOut" });
    await store.getState().renewAccess();
    expect(service.renewAccess).not.toHaveBeenCalled();
  });

  it("always lets the worker leave, even if storage fails", async () => {
    const store = freshStore();
    store.setState({ status: "signedIn", profile, worker: luis });
    const warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
    service.signOut.mockRejectedValueOnce(new Error("keystore"));
    await store.getState().signOut();
    expect(store.getState().status).toBe("signedOut");
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it("goes to setup when sign-out finds the device revoked", async () => {
    const store = freshStore();
    store.setState({ status: "signedIn", profile, worker: luis });
    service.signOut.mockResolvedValueOnce("deviceRevoked");
    await store.getState().signOut();
    expect(store.getState()).toMatchObject({ status: "needsSetup", deviceWasRevoked: true });
  });

  it("does not blame a manager when local setup data is missing", async () => {
    const store = freshStore();
    store.setState({ status: "signedOut", profile });
    service.workerLogin.mockResolvedValueOnce({ kind: "error", reason: "notSetUp" });
    await store.getState().workerLogin("3125550200", "4071");
    expect(store.getState()).toMatchObject({ status: "needsSetup", deviceWasRevoked: false });
  });

  it("returns to setup and flags it when the device was revoked", async () => {
    const store = freshStore();
    store.setState({ status: "signedOut", profile });
    service.workerLogin.mockResolvedValueOnce({ kind: "error", reason: "deviceNotRegistered" });
    await store.getState().workerLogin("3125550200", "4071");
    expect(store.getState()).toMatchObject({
      status: "needsSetup",
      profile: null,
      deviceWasRevoked: true,
    });
  });

  it("stays signed out on a wrong PIN", async () => {
    const store = freshStore();
    store.setState({ status: "signedOut", profile });
    service.workerLogin.mockResolvedValueOnce({ kind: "error", reason: "invalidCredentials" });
    await store.getState().workerLogin("3125550200", "0000");
    expect(store.getState().status).toBe("signedOut");
  });

  it("keeps needsSetup when registration fails", async () => {
    const store = freshStore();
    store.setState({ status: "needsSetup" });
    service.registerDevice.mockResolvedValueOnce({ kind: "error", reason: "noConnection" });
    await store.getState().registerDevice({ email: "a@b.c", password: "x", label: "" });
    expect(store.getState().status).toBe("needsSetup");
  });
});
