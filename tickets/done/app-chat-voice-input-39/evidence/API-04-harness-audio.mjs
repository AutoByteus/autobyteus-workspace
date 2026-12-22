// evidence harness, autobyteus-39 API/E2E, 2026-12-22, commit a33b82c655; run from the scratch folder (node step.mjs <cdp port> <file>)
import { execFile } from 'node:child_process';
import { E } from './cdp.mjs';
const env = { PATH: '/usr/bin:/bin', XDG_RUNTIME_DIR: `${E}/rt` };
const run = (cmd, args) => new Promise((resolve, reject) => execFile(cmd, args, { env, maxBuffer: 32 * 1024 * 1024 }, (e, out) => (e ? reject(e) : resolve(out))));
/** Speaks a file into the virtual microphone and returns when it has played. */
export const speak = (file = `${E}/audio/meeting.wav`) => run('pw-play', ['--target=ab39sink', file]);
/** The capture streams the audio server has open right now: who is using a microphone, at the OS level. */
export const captureStreams = async () => JSON.parse(await run('pw-dump', []))
  .filter((o) => o.info?.props?.['media.class'] === 'Stream/Input/Audio' && !String(o.info.props['node.name']).includes('ab39mic') && !String(o.info.props['node.name']).startsWith('input.pw-loopback') && !String(o.info.props['node.name']).includes('pw-loopback'))
  .map((o) => `${o.info.props['application.name'] ?? o.info.props['node.name']}:${o.info.state}`);
