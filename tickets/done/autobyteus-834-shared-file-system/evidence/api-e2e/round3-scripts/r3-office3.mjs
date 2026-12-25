import { act, must, say, until } from './vm.mjs'
const state = act('office', 'state')
say(JSON.stringify(state).replace(/[0-9a-f]{64}/g, '<sha256>').slice(0, 900))
if (state.step?.command) {
  must('office', state.step.command)
  await until('shared', () => act('office', 'state').share?.state === 'ok', 90_000, 1000)
  say('after the step', JSON.stringify(act('office', 'state').share))
}
