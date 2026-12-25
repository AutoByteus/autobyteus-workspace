import { gshell, until, sleep, deskClick, deskShot } from './env.mjs'
export const PROMPT = { title: [640, 189], cancel: [360, 189], share: [922, 189], interaction: [896, 323] }
export const promptUp = () => gshell("global.get_window_actors().some(a => a.meta_window.get_wm_class() === 'xdg-desktop-portal-gnome' && a.meta_window.get_frame_rect().width > 0)").includes("'true'")
export const answer = async (shot, ...names) => {
  await until('prompt window', promptUp, 30_000)
  await sleep(1500)
  deskClick(...['title', ...names.slice(0, -1)].map((n) => PROMPT[n]))
  if (shot) deskShot(shot)
  deskClick(PROMPT[names.at(-1)])
}
