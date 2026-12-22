type ClientMessage =
  | { type: "input"; data: string }
  | { type: "resize"; rows?: number; cols?: number };

export function parseMessage(raw: string): ClientMessage {
  let data: unknown;

  try {
    data = JSON.parse(raw);
  } catch (error) {
    throw new Error("Invalid JSON");
  }

  if (!data || typeof data !== "object" || !("type" in data)) {
    throw new Error("Message missing 'type' field");
  }

  return data as ClientMessage;
}

export function encodeOutput(data: Buffer): string {
  return JSON.stringify({
    type: "output",
    data: data.toString("base64"),
  });
}

export function encodeError(message: string): string {
  return JSON.stringify({
    type: "error",
    message,
  });
}
