"""Prototype of the AutoByteus Transcription Server's `serve-http` command (data contract C-2, C-3).

Throwaway validation code for autobyteus-853, not the implementation. It imports the real 0.3.2 worker
(`voice_input_worker.py` from the prepared runtime) for loading the backend, the no-speech check and the
language rule, and serves the standard transcription API's common subset over HTTP:

  POST /v1/audio/transcriptions  multipart: file (WAV), model (ignored), language (en|zh, else auto), response_format
  GET  /v1/models

Run with the runtime's own Python:
  <runtime>/.venv/bin/python serve_http.py --runtime <runtime> --backend mlx --model-path <models/whisper-small-mlx> \
      --host 127.0.0.1 --port 0
  environment AUTOBYTEUS_TRANSCRIPTION_API_KEY=<key> to require a key.
"""
import argparse
import email.parser
import email.policy
import io
import json
import os
import sys
import tempfile
import threading
import time
import wave
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

MAX_BODY_BYTES = 25 * 1024 * 1024
MAX_WAITING = 4


def parse_args():
    parser = argparse.ArgumentParser()
    parser.add_argument("--runtime", required=True)
    parser.add_argument("--backend", required=True)
    parser.add_argument("--model-path", required=True)
    parser.add_argument("--host", required=True)
    parser.add_argument("--port", type=int, required=True)
    return parser.parse_args()


def read_multipart(content_type, body):
    """The form fields of a multipart body: {name: (filename or None, bytes)}."""
    message = email.parser.BytesParser(policy=email.policy.HTTP).parsebytes(
        b"Content-Type: " + content_type.encode() + b"\r\n\r\n" + body)
    fields = {}
    for part in message.iter_parts():
        name = part.get_param("name", header="content-disposition")
        fields[name] = (part.get_filename(), part.get_payload(decode=True))
    return fields


def is_sixteen_kilohertz_wav(data):
    """C-3: the one format Voice Input sends. Anything else is refused with 400 instead of failing in the model."""
    try:
        with wave.open(io.BytesIO(data), "rb") as source:
            return source.getnchannels() == 1 and source.getsampwidth() == 2 and source.getframerate() == 16000
    except (wave.Error, EOFError):
        return False


def main():
    args = parse_args()
    sys.path.insert(0, args.runtime)
    import voice_input_worker as worker  # the real 0.3.2 worker module

    if args.backend == "mlx":
        # Finding F-1: mlx_whisper decodes a file path with the `ffmpeg` command, which the runtime does not ship.
        # The contract fixes the WAV the server receives (C-3: 16 kHz mono PCM16), so the server decodes it itself.
        import wave
        import numpy as np
        import mlx.core as mx
        import mlx_whisper.audio

        def load_wav(file, sr=16000, from_stdin=False):
            with wave.open(file, "rb") as source:
                if source.getnchannels() != 1 or source.getsampwidth() != 2 or source.getframerate() != sr:
                    raise ValueError("The recording must be 16 kHz mono PCM16 WAV.")
                samples = np.frombuffer(source.readframes(source.getnframes()), np.int16)
                return mx.array(samples).astype(mx.float32) / 32768.0

        mlx_whisper.audio.load_audio = load_wav

    backend = worker.start_backend(args.backend, args.model_path)  # loads the model and warms it up (raises on failure)
    model_id = os.path.basename(os.path.normpath(args.model_path))
    api_key = os.environ.get("AUTOBYTEUS_TRANSCRIPTION_API_KEY") or None
    transcribing = threading.Lock()
    waiting = [0]
    waiting_lock = threading.Lock()

    def log_request(handler, seconds, outcome):
        # REQ-009: metadata only, never audio or text. Only requests from another computer are recorded.
        if handler.client_address[0] in ("127.0.0.1", "::1"):
            return
        sys.stderr.write(json.dumps({"type": "request", "at": time.strftime("%Y-%m-%dT%H:%M:%S"),
                                     "from": handler.client_address[0], "seconds": round(seconds, 2),
                                     "outcome": outcome}) + "\n")
        sys.stderr.flush()

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *_):  # the default access log is off: the request line is all it would add
            pass

        def answer(self, status, payload):
            data = json.dumps(payload).encode()
            self.send_response(status)
            self.send_header("content-type", "application/json")
            self.send_header("content-length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def refuse(self, status, message, code):
            self.answer(status, {"error": {"message": message, "type": "invalid_request_error", "code": code}})

        def authorized(self):
            if api_key is None:
                return True
            return self.headers.get("authorization", "") == f"Bearer {api_key}"

        def do_GET(self):
            if not self.authorized():
                return self.refuse(401, "The key is missing or wrong.", "invalid_api_key")
            if self.path.rstrip("/") == "/v1/models":
                return self.answer(200, {"object": "list", "data": [{"id": model_id, "object": "model"}]})
            return self.refuse(404, "Not found.", "not_found")

        def do_POST(self):
            started = time.monotonic()
            if self.path.rstrip("/") != "/v1/audio/transcriptions":
                return self.refuse(404, "Not found.", "not_found")
            if not self.authorized():
                log_request(self, time.monotonic() - started, "refused-key")
                return self.refuse(401, "The key is missing or wrong.", "invalid_api_key")
            length = int(self.headers.get("content-length") or 0)
            if length > MAX_BODY_BYTES:
                log_request(self, time.monotonic() - started, "too-large")
                self.close_connection = True
                return self.refuse(413, "The recording is larger than 25 MB.", "file_too_large")
            fields = read_multipart(self.headers.get("content-type", ""), self.rfile.read(length))
            if "file" not in fields:
                return self.refuse(400, "The form has no file.", "missing_file")
            if not is_sixteen_kilohertz_wav(fields["file"][1]):
                return self.refuse(400, "The recording must be a 16 kHz mono PCM16 WAV.", "unsupported_audio")
            language = worker.normalize_language_mode((fields.get("language") or (None, b""))[1].decode() or None)
            with waiting_lock:
                if waiting[0] >= MAX_WAITING:
                    log_request(self, time.monotonic() - started, "busy")
                    return self.refuse(503, "The transcription server is busy.", "server_busy")
                waiting[0] += 1
            handle, audio_path = tempfile.mkstemp(suffix=".wav")
            try:
                os.write(handle, fields["file"][1])
                os.close(handle)
                with transcribing:  # the backend transcribes one recording at a time
                    with waiting_lock:
                        waiting[0] -= 1
                    if worker.is_probable_no_speech(audio_path):
                        payload = {"text": ""}
                    else:
                        result = backend.transcribe_file(audio_path, language)
                        payload = {"text": result.text}
                        if result.detected_language:
                            payload["language"] = result.detected_language
                log_request(self, time.monotonic() - started, "ok")
                return self.answer(200, payload)
            except Exception as error:  # noqa: BLE001 - one failed request answers 500 and the server goes on
                log_request(self, time.monotonic() - started, "failed")
                return self.refuse(500, f"{error.__class__.__name__}: {error}", "transcription_failed")
            finally:
                if os.path.exists(audio_path):
                    os.remove(audio_path)  # REQ-009: the recording never outlives its request

    server = ThreadingHTTPServer((args.host, args.port), Handler)

    def end_with_caller():
        # C-2: Voice Input keeps stdin open; when it closes (the node ended, even killed), the server ends too, so no
        # orphan keeps the port and the key.
        for _ in sys.stdin:
            pass
        server.shutdown()

    threading.Thread(target=end_with_caller, daemon=True).start()
    print(json.dumps({"type": "listening", "port": server.server_address[1]}), flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
