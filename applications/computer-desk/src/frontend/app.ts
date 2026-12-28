import {
  ApplicationComputersError,
  startApplication,
  type ApplicationClient,
  type ApplicationComputer,
  type ApplicationRequiredExtensionState,
} from "@autobyteus/application-frontend-sdk";
// Types only: the page's backend calls are checked against the backend's handlers.
import type backend from "../backend/index.js";
import type { DeskEvent } from "../backend/desk-store.js";
import {
  showComputerScreen,
  type ApplicationComputerScreenMode,
  type ComputerScreen,
  type ComputerScreenEndReason,
} from "@autobyteus/application-frontend-sdk/computer-screen";

const END_MESSAGES: Record<ComputerScreenEndReason, string> = {
  removed: "The computer was removed.",
  "not-available": "This computer's screen is not available (it is not ready, or it is gone).",
  "too-many-screens": "AutoByteus shows 4 screens at a time. Close another screen and try again.",
  "connection-failed": "The screen could not be reached.",
};

/** Said after an extension's name when the agent's computers cannot be had yet. */
const EXTENSION_GAPS: Record<Exclude<ApplicationRequiredExtensionState, "ready">, string> = {
  notInstalled: "is not installed (AutoByteus Settings → Extensions).",
  off: "is turned off (AutoByteus Settings → Extensions).",
  notReady: "is not ready (AutoByteus Settings → Extensions).",
  needsNewerAutoByteus: "needs a newer AutoByteus.",
  notAvailable: "is not available here.",
};

const LAYOUT = `
  <div class="desk">
    <section class="panel">
      <div class="card">
        <h2>Ask the agent</h2>
        <form data-ask>
          <textarea name="text" placeholder="Open example.com on a computer and tell me its title."></textarea>
          <div class="row end"><span class="muted" data-ask-status></span><button class="primary" type="submit">Send</button></div>
        </form>
      </div>
      <div class="card">
        <div class="row card-header"><h2>Computers</h2><button type="button" data-refresh>Refresh</button></div>
        <p class="muted notice" data-computers-notice hidden></p>
        <ul class="list" data-computers></ul>
      </div>
      <div class="card">
        <h2>Events the backend received</h2>
        <ul class="list events" data-events></ul>
      </div>
    </section>
    <section class="panel">
      <div class="card screen-card">
        <div class="row card-header">
          <h2 data-screen-title>Screen</h2>
          <div class="row" role="group" aria-label="Screen mode">
            <button type="button" data-mode="view" aria-pressed="true">View</button>
            <button type="button" data-mode="control" aria-pressed="false">Control</button>
          </div>
        </div>
        <p class="muted notice" data-screen-notice hidden></p>
        <div class="screen" data-screen><span>Choose a ready computer to see its screen.</span></div>
      </div>
    </section>
  </div>`;

const startDesk = (client: ApplicationClient<typeof backend>, root: HTMLElement): (() => void) => {
  root.innerHTML = LAYOUT;
  const $ = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const computersList = $("[data-computers]");
  const computersNotice = $("[data-computers-notice]");
  const eventsList = $("[data-events]");
  const screenHost = $("[data-screen]");
  const screenNotice = $("[data-screen-notice]");
  const screenTitle = $("[data-screen-title]");
  const askStatus = $("[data-ask-status]");

  let computers: ApplicationComputer[] = [];
  let shown: { computerId: string; screen: ComputerScreen } | null = null;
  let mode: ApplicationComputerScreenMode = "view";

  const notice = (element: HTMLElement, text: string | null): void => {
    element.textContent = text ?? "";
    element.hidden = !text;
  };

  /** The buttons say the mode the screen is in, which the user can also change on a phone by giving the computer back. */
  const pressMode = (next: ApplicationComputerScreenMode): void => {
    mode = next;
    for (const button of root.querySelectorAll<HTMLButtonElement>("[data-mode]")) {
      button.setAttribute("aria-pressed", String(button.dataset.mode === next));
    }
  };

  const closeScreen = (message: string | null): void => {
    shown?.screen.close();
    shown = null;
    screenHost.replaceChildren(Object.assign(document.createElement("span"), { textContent: "Choose a ready computer to see its screen." }));
    screenTitle.textContent = "Screen";
    notice(screenNotice, message);
  };

  const showScreen = (computerId: string): void => {
    closeScreen(null);
    screenHost.replaceChildren();
    screenTitle.replaceChildren("Screen · ", Object.assign(document.createElement("code"), { textContent: computerId }));
    const screen = showComputerScreen(client, screenHost, computerId, { mode });
    screen.onEnded((reason) => {
      if (shown?.screen === screen) closeScreen(END_MESSAGES[reason]);
      renderComputers();
    });
    screen.onModeChanged((next) => {
      if (shown?.screen === screen) pressMode(next);
    });
    shown = { computerId, screen };
    renderComputers();
  };

  const renderComputers = (): void => {
    computersList.replaceChildren(...computers.map((computer) => {
      const item = document.createElement("li");
      item.className = `computer${shown?.computerId === computer.computerId ? " selected" : ""}`;
      const label = document.createElement("div");
      label.innerHTML = `<code></code><br /><span class="badge"></span> <span class="muted"></span>`;
      label.querySelector("code")!.textContent = computer.computerId;
      const badge = label.querySelector<HTMLElement>(".badge")!;
      badge.textContent = computer.state;
      badge.classList.toggle("ready", computer.state === "ready");
      label.querySelector(".muted")!.textContent = computer.kind === "autobyteus" ? "with AutoByteus" : "desktop";
      const actions = document.createElement("div");
      actions.className = "row";
      const show = Object.assign(document.createElement("button"), { type: "button", textContent: "Show" });
      show.disabled = computer.state !== "ready" || shown?.computerId === computer.computerId;
      show.addEventListener("click", () => showScreen(computer.computerId));
      const remove = Object.assign(document.createElement("button"), { type: "button", textContent: "Remove" });
      remove.addEventListener("click", async () => {
        remove.disabled = true;
        try {
          await client.backend.command("removeComputer", { computerId: computer.computerId });
        } catch (error) {
          notice(computersNotice, error instanceof Error ? error.message : String(error));
        }
        await refresh();
      });
      actions.append(show, remove);
      item.append(label, actions);
      return item;
    }));
    if (computers.length === 0 && computersNotice.hidden) {
      computersList.innerHTML = `<li class="muted">No computers yet. Ask the agent to use one.</li>`;
    }
  };

  const renderEvents = (events: DeskEvent[]): void => {
    eventsList.replaceChildren(...events.map((event) => {
      const item = document.createElement("li");
      const time = new Date(event.publishedAt).toLocaleTimeString();
      item.textContent = `${time} · ${event.type}${event.reason ? ` (${event.reason})` : ""} · ${event.computerId}`;
      return item;
    }));
    if (events.length === 0) eventsList.innerHTML = `<li class="muted">None yet.</li>`;
  };

  const refresh = async (): Promise<void> => {
    try {
      computers = await client.computers.list();
      notice(computersNotice, null);
    } catch (error) {
      computers = [];
      notice(computersNotice, error instanceof ApplicationComputersError && error.code === "COMPUTERS_NEED_STUDIO"
        ? "Computers need AutoByteus Studio."
        : "AutoByteus's computers could not be reached.");
    }
    renderComputers();
    try {
      renderEvents(await client.backend.query("computerEvents"));
    } catch {
      renderEvents([]);
    }
  };

  // What keeps the agent from having a computer, or null. A list that cannot be read does not stop the question.
  const missingExtensions = async (): Promise<string | null> => {
    try {
      const gaps = (await client.requiredExtensions.list()).flatMap(({ name, state }) =>
        state === "ready" ? [] : [`${name} ${EXTENSION_GAPS[state]}`]);
      return gaps.join(" ") || null;
    } catch {
      return null;
    }
  };

  root.querySelector<HTMLFormElement>("[data-ask]")!.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const text = (form.elements.namedItem("text") as HTMLTextAreaElement).value.trim();
    if (!text) return;
    askStatus.textContent = "Sending…";
    // Read now, not when the page starts: the user may have installed it while the page stayed open.
    const missing = await missingExtensions();
    if (missing) {
      askStatus.textContent = missing;
      return;
    }
    try {
      await client.backend.command("ask", { text });
      form.reset();
      askStatus.textContent = "Sent.";
    } catch (error) {
      askStatus.textContent = error instanceof Error ? error.message : String(error);
    }
  });

  for (const button of root.querySelectorAll<HTMLButtonElement>("[data-mode]")) {
    button.addEventListener("click", () => {
      const next = button.dataset.mode as ApplicationComputerScreenMode;
      if (shown) shown.screen.setMode(next);
      else pressMode(next);
    });
  }

  $("[data-refresh]").addEventListener("click", () => void refresh());
  // The backend tells the page when a computer became ready or was removed; a starting computer shows on the next refresh.
  const subscription = client.notifications.subscribe((message) => {
    if (message.topic === "computers.changed") void refresh();
  });
  const poll = setInterval(() => void refresh(), 5_000);
  void refresh();
  return () => {
    clearInterval(poll);
    subscription.close();
    shown?.screen.close();
  };
};

let stopDesk: (() => void) | null = null;
const startup = startApplication<typeof backend>({
  rootElement: document.getElementById("app-root"),
  onBootstrapped: ({ applicationClient, rootElement }) => {
    stopDesk = startDesk(applicationClient, rootElement);
  },
});

window.addEventListener("pagehide", () => {
  stopDesk?.();
  startup.dispose();
}, { once: true });
