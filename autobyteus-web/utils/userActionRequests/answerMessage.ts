import type { AnswerPart } from '~/types/userActionRequests'

const noAnswer = '(no answer)'
const marker = '[Answers to your request_user_action]\n'

export function withAnswers(words: string, parts: readonly AnswerPart[]): string {
  if (!parts.length) return words
  const blocks = parts.map(({ question, answer }) =>
    question.replace(/^/gm, '> ') + '\n' + (answer ?? noAnswer).replace(/^(?= *>)/gm, ' '))
  return (words ? words + '\n\n' : '') + marker + blocks.join('\n\n')
}

/** Recognise the entire suffix or none of it. Blank lines inside an answer are ordinary text. */
export function readAnswers(content: string): { text: string; answers: AnswerPart[] } {
  const plain = { text: content, answers: [] }
  const standalone = content.startsWith(marker)
  const start = standalone ? 0 : content.indexOf('\n\n' + marker)
  if (start < 0) return plain
  const suffix = content.slice(start + (standalone ? 0 : 2) + marker.length)
  const answers: AnswerPart[] = []
  for (const block of suffix.split(/\n\n(?=> )/)) {
    const lines = block.split('\n')
    let i = 0
    while (lines[i]?.startsWith('> ')) i++
    const question = lines.slice(0, i).map(line => line.slice(2)).join('\n')
    const body = lines.slice(i)
    if (!question.trim() || !body[0]?.trim() || !body.at(-1)?.trim() || body.some(line => line.startsWith('>'))) return plain
    const answer = body.join('\n').replace(/^ (?= *>)/gm, '')
    answers.push({ question, answer: answer === noAnswer ? null : answer })
  }
  return { text: content.slice(0, start), answers }
}
