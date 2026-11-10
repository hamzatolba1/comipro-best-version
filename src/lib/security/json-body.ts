export class JsonBodyError extends Error {
  status: number;
  constructor(message: string, status: number = 400) {
    super(message);
    this.name = "JsonBodyError";
    this.status = status;
  }
}

// Count bytes while streaming: Content-Length is optional and untrusted.
export async function readRequestText(request: Request, maxBytes = 32_768): Promise<string> {
  if (Number(request.headers.get("content-length")) > maxBytes) {
    throw new JsonBodyError("Request is too large.", 413);
  }
  if (!request.body) throw new JsonBodyError("Invalid JSON request.");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new JsonBodyError("Request is too large.", 413);
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch (error) {
    if (error instanceof JsonBodyError) throw error;
    throw new JsonBodyError("Invalid JSON request.");
  } finally {
    reader.releaseLock();
  }
}

export async function readJsonBody(request: Request, maxBytes = 32_768): Promise<unknown> {
  const type = request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
  if (type !== "application/json") throw new JsonBodyError("Expected a JSON request.", 415);
  const raw = await readRequestText(request, maxBytes);
  try { return JSON.parse(raw); }
  catch { throw new JsonBodyError("Invalid JSON request."); }
}

export function jsonBodyErrorResponse(error: unknown) {
  return Response.json(
    { error: error instanceof JsonBodyError ? error.message : "Invalid request." },
    { status: error instanceof JsonBodyError ? error.status : 400 },
  );
}
