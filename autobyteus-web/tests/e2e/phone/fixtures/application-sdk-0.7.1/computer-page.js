// An application page as one built with the published SDK 0.7.1 is (autobyteus-986 AC-009): it lists its computers,
// shows one with a View/Control switch, and knows nothing of a host's viewer.
import { startApplication } from "@autobyteus/application-frontend-sdk";
import { showComputerScreen } from "@autobyteus/application-frontend-sdk/computer-screen";

const LAYOUT = `
  <ul data-computers></ul>
  <p>
    <button type="button" data-mode="view" aria-pressed="true">View</button>
    <button type="button" data-mode="control" aria-pressed="false">Control</button>
  </p>
  <p data-screen-ended hidden></p>
  <div data-screen style="width:100%;height:260px"></div>`;

startApplication({
  rootElement: document.getElementById("app-root"),
  onBootstrapped: ({ applicationClient, rootElement }) => {
    rootElement.innerHTML = LAYOUT;
    const $ = (selector) => rootElement.querySelector(selector);
    let screen = null;
    let mode = "view";
    const show = (computerId) => {
      screen?.close();
      $("[data-screen]").replaceChildren();
      screen = showComputerScreen(applicationClient, $("[data-screen]"), computerId, { mode });
      screen.onEnded((reason) => {
        $("[data-screen-ended]").textContent = reason;
        $("[data-screen-ended]").hidden = false;
      });
    };
    for (const button of rootElement.querySelectorAll("[data-mode]")) {
      button.addEventListener("click", () => {
        mode = button.dataset.mode;
        for (const other of rootElement.querySelectorAll("[data-mode]")) other.setAttribute("aria-pressed", String(other === button));
        screen?.setMode(mode);
      });
    }
    void applicationClient.computers.list().then((computers) => {
      $("[data-computers]").replaceChildren(...computers.map((computer) => {
        const item = document.createElement("li");
        const open = Object.assign(document.createElement("button"), { type: "button", textContent: "Show" });
        open.addEventListener("click", () => show(computer.computerId));
        item.append(Object.assign(document.createElement("code"), { textContent: computer.computerId }), " ", open);
        return item;
      }));
    });
  },
});
