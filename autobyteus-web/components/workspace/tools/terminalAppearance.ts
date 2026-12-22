import type { ITerminalOptions } from "@xterm/xterm";

export const terminalAppearance = (fontSize: number): ITerminalOptions => ({
  cursorBlink: true,
  cursorStyle: "bar", // 'block' | 'underline' | 'bar'
  // standard monospaced fonts for "normal" look
  fontFamily:
    'Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
  fontSize,
  lineHeight: 1.4,
  letterSpacing: 0,
  fontWeight: "normal",
  fontWeightBold: "bold",
  theme: {
    background: "#ffffff", // Pure White
    foreground: "#000000", // Pitch Black for maximum text contrast
    cursor: "#000000",
    selectionBackground: "#b4d5fe", // More visible selection

    // ANSI Colors - Ultra High Contrast for Light Mode
    // All colors significantly darkened to ensure sharp text

    black: "#000000",
    red: "#a80000", // Dark Red
    green: "#005f00", // Dark Green
    yellow: "#7f7f00", // Dark Yellow
    blue: "#0000aa", // Dark Blue (Navy)
    magenta: "#7f007f", // Dark Magenta
    cyan: "#005f5f", // Dark Cyan (Teal)
    white: "#333333", // Dark Grey (replacing white)

    // Bright variants (also dark for visibility)
    brightBlack: "#444444",
    brightRed: "#d70000",
    brightGreen: "#008700",
    brightYellow: "#afaf00",
    brightBlue: "#0000d7",
    brightMagenta: "#af00af",
    brightCyan: "#008787",
    brightWhite: "#000000", // Black
  },
});
