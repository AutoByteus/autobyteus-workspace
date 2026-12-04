/**
 * The line editing of the `config set-secret` hidden prompt (autobyteus-39 CR-005). The terminal is in raw mode, so the
 * command owns the editing: only printable characters ever reach the value.
 * - Enter (CR or LF) ends the line; Ctrl-C cancels; Ctrl-D cancels on an empty line and is ignored otherwise.
 * - Backspace (DEL or BS) removes the last character; Ctrl-U clears the line.
 * - An escape sequence (arrow keys, Delete, Home, function keys, bracketed-paste markers: CSI `ESC [ … final`, SS3
 *   `ESC O x`, or `ESC x`) is ignored as a whole; a CSI or SS3 sequence is ignored whole also when it arrives split
 *   across writes.
 * - A bare Escape key (an ESC that ends its write) has no effect: it is dropped at the end of the write, so the text
 *   and the Enter after it are read as typed (CR-007). A terminal sends a key's whole sequence in one write.
 * - Every other control character (C0, DEL, C1) is ignored. Printable text, pasted text included, is kept as it is.
 */
export type HiddenLineState = 'editing' | 'done' | 'cancelled';

type EscapeState = 'none' | 'escape' | 'csi' | 'ss3';

const ESC = '\u001b';
const isFinalCsiByte = (code: number): boolean => code >= 0x40 && code <= 0x7e;
const isControl = (code: number): boolean => code < 0x20 || code === 0x7f || (code >= 0x80 && code <= 0x9f);

export class HiddenLineEditor {
  private characters: string[] = [];
  private escape: EscapeState = 'none';
  private current: HiddenLineState = 'editing';

  get state(): HiddenLineState {
    return this.current;
  }

  /** The line so far: printable characters only. */
  get value(): string {
    return this.characters.join('');
  }

  /** Feeds one write of typed text; returns the state after it. Text after Enter or a cancel is not read. */
  feed(text: string): HiddenLineState {
    for (const character of text) {
      if (this.current !== 'editing') break;
      this.take(character);
    }
    if (this.escape === 'escape') this.escape = 'none';
    return this.current;
  }

  private take(character: string): void {
    const code = character.codePointAt(0)!;
    switch (this.escape) {
      case 'escape':
        this.escape = character === '[' ? 'csi' : character === 'O' ? 'ss3' : 'none';
        return;
      case 'csi':
        // Parameter and intermediate bytes continue the sequence; a final byte ends it.
        if (isFinalCsiByte(code)) this.escape = 'none';
        return;
      case 'ss3':
        this.escape = 'none';
        return;
      case 'none':
        break;
    }
    if (character === ESC) {
      this.escape = 'escape';
    } else if (character === '\r' || character === '\n') {
      this.current = 'done';
    } else if (character === '\u0003') {
      this.current = 'cancelled';
    } else if (character === '\u0004') {
      if (this.characters.length === 0) this.current = 'cancelled';
    } else if (character === '\u007f' || character === '\b') {
      this.characters.pop();
    } else if (character === '\u0015') {
      this.characters = [];
    } else if (!isControl(code)) {
      this.characters.push(character);
    }
  }
}
