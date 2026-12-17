"""Talk to the sandboxed code runner. Code is never run anywhere else."""
import json
import os
import socket


class RunnerUnavailable(Exception):
    pass


def socket_path() -> str:
    return os.getenv("RUNNER_SOCKET", "")


def available() -> bool:
    return bool(socket_path()) and hasattr(socket, "AF_UNIX") and os.path.exists(socket_path())


def run(language: str, code: str, inputs: list[str], time_limit: float = 2,
        stop_on_failure: bool = False) -> dict:
    """Return {"compile_error": str} or {"results": [{status, stdout, stderr, seconds}]}."""
    if not available():
        raise RunnerUnavailable("The code runner is not running")
    request = json.dumps({
        "language": language,
        "code": code,
        "inputs": inputs,
        "time_limit": time_limit,
        "stop_on_failure": stop_on_failure,
    }).encode()
    try:
        with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as connection:
            connection.settimeout(150)
            connection.connect(socket_path())
            connection.sendall(request)
            connection.shutdown(socket.SHUT_WR)
            data = bytearray()
            while chunk := connection.recv(65536):
                data.extend(chunk)
        return json.loads(data)
    except (OSError, ValueError) as error:
        raise RunnerUnavailable(f"The code runner did not answer: {error}") from error
