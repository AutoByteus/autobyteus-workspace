import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import {
  LOCAL_APPLICATION_INSTALL_REQUEST, NODE_LOCAL_CONTROL_SOCKET,
  type LocalApplicationInstallAnswer, type LocalApplicationInstallRequest,
} from '@autobyteus/application-sdk-contracts';

type InstallResult = Extract<LocalApplicationInstallAnswer, { state: string }>;
const noAnswer = 'AutoByteus did not answer. Look at its Applications page, then run this again.';

const readAnswer = (line: string, folder: string): InstallResult => {
  let answer: LocalApplicationInstallAnswer | { error: 'UNKNOWN_REQUEST' };
  try { answer = JSON.parse(line); } catch { throw new Error(noAnswer); }
  if (answer && typeof answer === 'object') {
    if ('error' in answer) {
      switch (answer.error) {
        case 'STARTING': throw new Error('AutoByteus is still starting. Run this again in a moment.');
        case 'UNKNOWN_REQUEST':
          throw new Error(`This AutoByteus cannot install from the terminal yet. Update AutoByteus, or install ${folder} on its Applications page (Install from file or folder).`);
        case 'REFUSED': throw new Error(`AutoByteus did not install the application: ${answer.message}`);
      }
    } else if ((answer.state === 'installed' || answer.state === 'reloaded') &&
        (answer.problem === null || typeof answer.problem === 'string')) return answer;
  }
  throw new Error(noAnswer);
};

export const installInLocalAutoByteus = async ({ packageRoot, dataFolder }: {
  packageRoot: string;
  dataFolder: string | null;
}): Promise<InstallResult> => {
  if (process.platform === 'win32') {
    throw new Error('On Windows, AutoByteus runs in its own Linux and cannot be reached from here. Run "autobyteus-app release" and install the file on the Applications page.');
  }
  const location = path.resolve(dataFolder ?? path.join(os.homedir(), '.autobyteus', 'server-data'), NODE_LOCAL_CONTROL_SOCKET);
  const request: LocalApplicationInstallRequest = { folder: path.resolve(packageRoot) };
  const line = await new Promise<string>((resolve, reject) => {
    let connected = false;
    let received = '';
    const socket = net.createConnection(location, () => {
      connected = true;
      socket.write(`${LOCAL_APPLICATION_INSTALL_REQUEST} ${JSON.stringify(request)}\n`);
    });
    socket.setEncoding('utf8');
    socket.setTimeout(120_000, () => socket.destroy(new Error(noAnswer)));
    socket.on('data', (chunk) => {
      received += chunk;
      const end = received.indexOf('\n');
      if (end !== -1) {
        resolve(received.slice(0, end));
        socket.destroy();
      }
    });
    socket.once('end', () => reject(new Error(noAnswer)));
    socket.once('error', () => reject(new Error(connected ? noAnswer :
      'AutoByteus is not running on this computer. Start it, then run this again.')));
  });
  return readAnswer(line, request.folder);
};

export const installMessage = (name: string, result: InstallResult): string => {
  if (result.problem !== null) {
    return `AutoByteus has the new build of "${name}" but cannot use it: ${result.problem}\nCorrect it, then run this again. The application's data is kept.`;
  }
  return result.state === 'installed'
    ? `Installed "${name}" in AutoByteus. Open it on the Applications page.`
    : `Reloaded "${name}" in AutoByteus. Open it again to see the new build.`;
};
