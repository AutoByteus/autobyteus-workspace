// Backend of the message-channel test application (autobyteus-49): the ways a handler's data reaches AutoByteus,
// and the ways it writes output of its own. The data is invented by the test.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

// Characters of two, three, four and three bytes, so a large answer is cut inside characters on the way.
const UNIT = "é€𝄞水";

const printFromChildProcess = (code) => spawnSync(process.execPath, ["-e", code], { stdio: "inherit" });

export default {
  definitionContractVersion: "7",
  lifecycle: {
    // Prints on both outputs with a step after each print, and records each step and the worker's exit code.
    onStop: async (context) => {
      const steps = path.join(context.storage.rootPath, "stop-steps.log");
      process.once("exit", (code) => fs.appendFileSync(steps, `exit ${code}\n`));
      for (let step = 1; step <= 5; step += 1) {
        console.log(`stop step ${step} (console)`);
        process.stdout.write(`stop step ${step} (stdout)\n`);
        process.stderr.write(`stop step ${step} (stderr)\n`);
        await new Promise((resolve) => setTimeout(resolve, 50));
        fs.appendFileSync(steps, `step ${step}\n`);
      }
    },
  },
  queries: {
    // Sends one mark as a notification and one as the input of a backend call, and answers with a third.
    send: async ({ answerMark, noticeMark, callMark }, context) => {
      await context.publishNotification("message-channel.notice", { text: noticeMark });
      await context.agentExecution.sendInput({ bindingId: "binding-1", text: callMark });
      return { text: answerMark };
    },
    print: async () => {
      console.log("printed by the application");
      printFromChildProcess("console.log('printed by a child process')");
      return null;
    },
    fail: async () => {
      throw new Error("refused by the application");
    },
    large: async ({ repeat }) => ({ text: UNIT.repeat(repeat) }),
    printThenAnswer: async () => {
      process.stdout.write("printed without a line break");
      printFromChildProcess("process.stdout.write('child printed without a line break')");
      return { text: "answered after unterminated output" };
    },
  },
  webSocketRoutes: [{
    path: "/echo",
    open: async (_request, session) => ({
      onMessage: async (frame) => {
        await session.send(frame.text);
      },
    }),
  }],
};
