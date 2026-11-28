"""Serves the explainer page and lets it use your local Claude Code CLI as the script writer.

Run:  python3 bridge.py    then open http://localhost:8765
POST /claude {"system","user","model"} -> streamed plain text from `claude -p`.
"""
import http.server, json, os, shutil, subprocess, tempfile

PORT = 8765
HERE = os.path.dirname(os.path.abspath(__file__))
CLAUDE = shutil.which('claude')
ALLOWED = {f'http://localhost:{PORT}', f'http://127.0.0.1:{PORT}'}
WORKDIR = tempfile.mkdtemp(prefix='explainer-')  # no CLAUDE.md in the run dir


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=HERE, **k)

    def do_POST(self):
        # Any website could POST to localhost; only our own page may drive the CLI.
        if self.path != '/claude' or self.headers.get('Origin') not in ALLOWED:
            return self.send_error(403)
        body = json.loads(self.rfile.read(int(self.headers.get('Content-Length', 0))))
        model = body.get('model') if body.get('model') in ('haiku', 'sonnet', 'opus') else 'haiku'
        cmd = [CLAUDE, '-p', '--system-prompt', body['system'], '--tools', '', '--setting-sources', '',
               '--strict-mcp-config', '--no-session-persistence', '--model', model,
               '--output-format', 'stream-json', '--verbose', '--include-partial-messages', body['user']]
        p = subprocess.Popen(cmd, cwd=WORKDIR, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        self.send_response(200)
        self.send_header('Content-Type', 'text/plain; charset=utf-8')
        self.end_headers()
        try:
            for line in p.stdout:
                try: j = json.loads(line)
                except ValueError: continue
                ev = j.get('event', {})
                if j.get('type') == 'stream_event' and ev.get('type') == 'content_block_delta' and ev['delta'].get('text'):
                    self.wfile.write(ev['delta']['text'].encode()); self.wfile.flush()
                elif j.get('type') == 'result' and j.get('is_error'):
                    self.wfile.write(f"\n[claude error] {j.get('result')}".encode())
        except (BrokenPipeError, ConnectionResetError):
            pass  # student closed the tab / started a new topic
        finally:
            p.kill()


if __name__ == '__main__':
    assert CLAUDE, 'claude CLI not found on PATH'
    print(f'Explainer on http://localhost:{PORT}')
    http.server.ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
