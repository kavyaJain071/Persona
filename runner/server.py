"""Compile and run one student program at a time inside a locked-down container.

The container has no network. The API reaches this server through a Unix socket
in a shared volume: it sends one JSON request and closes its side, and gets one
JSON response back. Expected outputs never come here, so code cannot read them.

The server runs as root only to drop each program to an unprivileged user.
"""
import json
import os
import resource
import shutil
import signal
import socket
import subprocess
import tempfile
import time

SOCKET_PATH = os.getenv("RUNNER_SOCKET", "/sock/runner.sock")
SANDBOX_UID = 10001
MAX_REQUEST = 4 * 1024 * 1024
MAX_OUTPUT = 64 * 1024
COMPILE_SECONDS = 30

LANGUAGES = {
    "python": {"file": "main.py", "run": ["/usr/local/bin/python3", "-I", "main.py"], "factor": 2},
    "javascript": {"file": "main.js", "run": ["/usr/bin/node", "--max-old-space-size=256", "main.js"], "factor": 2},
    "cpp": {
        "file": "main.cpp",
        "compile": ["/usr/bin/g++", "-O1", "-std=c++17", "-o", "main", "main.cpp"],
        "run": ["./main"],
        "factor": 1,
    },
    "java": {
        "file": "Main.java",
        "compile": ["/usr/bin/javac", "-J-Xmx256m", "-J-XX:+UseSerialGC", "Main.java"],
        "run": ["/usr/bin/java", "-Xmx256m", "-XX:+UseSerialGC", "-XX:TieredStopAtLevel=1", "Main"],
        "factor": 2,
    },
}


def _limits(cpu_seconds: int):
    def apply() -> None:
        os.setsid()
        # Make the program, not the server, the first thing killed on low memory.
        with open("/proc/self/oom_score_adj", "w") as handle:
            handle.write("1000")
        resource.setrlimit(resource.RLIMIT_CPU, (cpu_seconds, cpu_seconds + 1))
        resource.setrlimit(resource.RLIMIT_FSIZE, (32 * 1024 * 1024,) * 2)
        resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
        resource.setrlimit(resource.RLIMIT_NOFILE, (256, 256))
        os.setgroups([])
        os.setgid(SANDBOX_UID)
        os.setuid(SANDBOX_UID)
        resource.setrlimit(resource.RLIMIT_NPROC, (128, 128))

    return apply


def _as_sandbox_user(action) -> None:
    """Run `action` in a child that has the sandbox user's rights only."""
    child = os.fork()
    if child == 0:
        try:
            os.setgroups([])
            os.setgid(SANDBOX_UID)
            os.setuid(SANDBOX_UID)
            action()
        finally:
            os._exit(0)
    os.waitpid(child, 0)


def _remove_sandbox_files() -> None:
    for root in ("/tmp", "/dev/shm"):
        # Twice: make anything the program locked readable again, then delete.
        for current, folders, _ in os.walk(root):
            for name in folders:
                try:
                    os.chmod(os.path.join(current, name), 0o700)
                except OSError:
                    pass
        for current, folders, files in os.walk(root, topdown=False):
            for name in files + folders:
                path = os.path.join(current, name)
                try:
                    if os.path.isdir(path) and not os.path.islink(path):
                        os.rmdir(path)
                    else:
                        os.unlink(path)
                except OSError:
                    pass


def stop_processes() -> None:
    """Kill everything the program left running and collect the dead processes.

    As the container's first process, the server inherits orphans. Until it
    collects them they count against the process limit and block later runs.
    """
    _as_sandbox_user(lambda: os.kill(-1, signal.SIGKILL))
    deadline = time.monotonic() + 5
    while time.monotonic() < deadline:
        try:
            pid, _ = os.waitpid(-1, os.WNOHANG)
        except ChildProcessError:
            return
        if pid == 0:
            time.sleep(0.01)


def clean_up() -> None:
    """Stop every process the program left behind and delete its files."""
    stop_processes()
    _as_sandbox_user(_remove_sandbox_files)


def execute(command: list[str], folder: str, stdin: str, seconds: float) -> dict:
    started = time.monotonic()
    with tempfile.TemporaryFile(dir="/run/runner") as given, \
            tempfile.TemporaryFile(dir="/run/runner") as out, \
            tempfile.TemporaryFile(dir="/run/runner") as errors:
        given.write(stdin.encode())
        given.seek(0)
        process = subprocess.Popen(
            command,
            cwd=folder,
            stdin=given,
            stdout=out,
            stderr=errors,
            env={"PATH": "/usr/local/bin:/usr/bin:/bin", "HOME": folder, "LANG": "C.UTF-8"},
            preexec_fn=_limits(int(seconds) + 1),
        )
        timed_out = False
        try:
            process.wait(timeout=seconds)
        except subprocess.TimeoutExpired:
            timed_out = True
        try:
            os.killpg(process.pid, signal.SIGKILL)
        except ProcessLookupError:
            pass
        process.wait()

        def read(handle) -> str:
            handle.seek(0)
            return handle.read(MAX_OUTPUT).decode(errors="replace")

        output_size = out.seek(0, os.SEEK_END)
        result = {"stdout": read(out), "stderr": read(errors)[-4000:]}

    result["seconds"] = round(time.monotonic() - started, 3)
    if timed_out or process.returncode == -signal.SIGXCPU:
        result["status"] = "time_limit"
    elif output_size > MAX_OUTPUT or process.returncode == -signal.SIGXFSZ:
        result["status"] = "output_limit"
    elif process.returncode != 0:
        result["status"] = "runtime_error"
    else:
        result["status"] = "ok"
    return result


def run_request(request: dict) -> dict:
    language = LANGUAGES[request["language"]]
    seconds = min(float(request.get("time_limit", 2)), 5) * language["factor"]
    inputs = request["inputs"][:50]
    folder = tempfile.mkdtemp(dir="/tmp")
    try:
        source = os.path.join(folder, language["file"])
        with open(source, "w", encoding="utf-8") as handle:
            handle.write(request["code"])
        os.chmod(source, 0o644)
        # The sandbox user writes compiled files here; it is emptied after each job.
        os.chmod(folder, 0o777)

        if "compile" in language:
            compiled = execute(language["compile"], folder, "", COMPILE_SECONDS)
            if compiled["status"] != "ok":
                return {"compile_error": (compiled["stderr"] or compiled["stdout"] or compiled["status"])[-4000:]}

        results = []
        deadline = time.monotonic() + 60
        for item in inputs:
            if time.monotonic() > deadline:
                results.append({"status": "time_limit", "stdout": "", "stderr": "", "seconds": 0})
                break
            results.append(execute(language["run"], folder, item, seconds))
            stop_processes()
            if results[-1]["status"] != "ok" and request.get("stop_on_failure"):
                break
        return {"results": results}
    finally:
        clean_up()
        shutil.rmtree(folder, ignore_errors=True)


def handle(connection: socket.socket) -> None:
    connection.settimeout(10)
    data = bytearray()
    while chunk := connection.recv(65536):
        data.extend(chunk)
        if len(data) > MAX_REQUEST:
            raise ValueError("request too large")
    response = run_request(json.loads(data))
    connection.sendall(json.dumps(response).encode())


def main() -> None:
    os.umask(0o022)
    os.makedirs("/run/runner", mode=0o700, exist_ok=True)
    folder = os.path.dirname(SOCKET_PATH)
    # Only root may reach the socket, so student code cannot talk to this server.
    os.chmod(folder, 0o700)
    if os.path.exists(SOCKET_PATH):
        os.unlink(SOCKET_PATH)
    with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as server:
        server.bind(SOCKET_PATH)
        server.listen(16)
        print("runner ready", flush=True)
        while True:
            connection, _ = server.accept()
            with connection:
                try:
                    handle(connection)
                except Exception as error:  # one bad job must not stop the server
                    print(f"job failed: {type(error).__name__}: {error}", flush=True)


if __name__ == "__main__":
    main()
