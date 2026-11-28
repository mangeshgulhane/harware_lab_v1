"""
Sandbox Compatibility and Test Mock Utilities for Hardware Compiler Service
"""

import sys
import os
import subprocess
import base64
from unittest.mock import MagicMock


def apply_sandbox_asyncio_patch():
    """
    Applies an in-memory compatibility patch for asyncio on Windows when
    running inside restricted environments where TCP loopback connect is blocked.
    Replaces socketpair with IOCP completion status notifications.
    """
    if sys.platform != "win32":
        return

    import asyncio
    import asyncio.proactor_events
    import signal
    import _overlapped

    try:
        signal.set_wakeup_fd = lambda fd, *args, **kwargs: -1
    except Exception:
        pass

    cls = asyncio.proactor_events.BaseProactorEventLoop
    if not getattr(cls, "_sandbox_patched", False):
        def _dummy_make_self_pipe(self):
            self._ssock = MagicMock()
            self._csock = MagicMock()
            self._internal_fds = getattr(self, "_internal_fds", 0) + 1
            self._wake_ov = _overlapped.Overlapped()

        def _dummy_write_to_self(self):
            try:
                _overlapped.PostQueuedCompletionStatus(
                    self._proactor._iocp, 0, 0, self._wake_ov.address
                )
            except Exception:
                pass

        cls._make_self_pipe = _dummy_make_self_pipe
        cls._close_self_pipe = lambda self: None
        cls._loop_self_reading = lambda self, f=None: None
        cls._write_to_self = _dummy_write_to_self
        cls._sandbox_patched = True


# Automatically apply patch upon module import
apply_sandbox_asyncio_patch()


def make_mock_compiler_success(binary_bytes: bytes = b"\x00\x01\x02\x03FirmwareBinary"):
    """
    Returns a side-effect function for subprocess.run simulating successful arduino-cli build.
    It writes the appropriate binary (.hex for AVR, .bin for ESP) into the --output-dir.
    """
    def _mock_run(cmd, *args, **kwargs):
        # Extract --output-dir and --fqbn
        out_dir = None
        fqbn = "arduino:avr:uno"
        for i, token in enumerate(cmd):
            if token == "--output-dir" and i + 1 < len(cmd):
                out_dir = cmd[i + 1]
            elif token == "--fqbn" and i + 1 < len(cmd):
                fqbn = cmd[i + 1]

        ext = "hex" if ("avr" in fqbn or "mega" in fqbn or "nano" in fqbn or "uno" in fqbn) else "bin"
        if out_dir:
            os.makedirs(out_dir, exist_ok=True)
            output_file = os.path.join(out_dir, f"firmware.{ext}")
            with open(output_file, "wb") as bf:
                bf.write(binary_bytes)

        return subprocess.CompletedProcess(
            args=cmd,
            returncode=0,
            stdout=(
                "Sketch uses 1420 bytes (4%) of program storage space. Maximum is 32256 bytes.\n"
                "Global variables use 9 bytes (0%) of dynamic memory, leaving 2039 bytes for local variables. Maximum is 2048 bytes."
            ),
            stderr=""
        )

    return _mock_run


def make_mock_compiler_syntax_error(stderr_output: str | None = None):
    """
    Returns a side-effect function for subprocess.run simulating compiler syntax/linking errors.
    """
    default_stderr = (
        "/tmp/sketch_123/sketch_123.ino:12:5: error: 'sensorPin' was not declared in this scope\n"
        "   12 |     sensorPin = 5;\n"
        "      |     ^~~~~~~~~\n"
        "/tmp/sketch_123/sketch_123.ino:15:10: fatal error: MissingLib.h: No such file or directory\n"
        "   15 | #include <MissingLib.h>\n"
        "      |          ^~~~~~~~~~~~~~\n"
        "compilation terminated."
    )
    msg = stderr_output or default_stderr

    def _mock_run(cmd, *args, **kwargs):
        return subprocess.CompletedProcess(
            args=cmd,
            returncode=1,
            stdout="",
            stderr=msg
        )

    return _mock_run


def make_mock_compiler_timeout(timeout_seconds: int = 20):
    """
    Returns a side-effect function simulating subprocess.TimeoutExpired.
    """
    def _mock_run(cmd, *args, **kwargs):
        raise subprocess.TimeoutExpired(cmd=cmd, timeout=timeout_seconds)

    return _mock_run


def make_mock_arduino_not_installed():
    """
    Returns a side-effect function simulating FileNotFoundError when arduino-cli binary is missing.
    """
    def _mock_run(cmd, *args, **kwargs):
        raise FileNotFoundError(2, "No such file or directory", cmd[0])

    return _mock_run


def make_mock_compiler_missing_binary():
    """
    Returns a side-effect function where compiler succeeds (returncode 0)
    but fails to generate the output binary file in the build directory.
    """
    def _mock_run(cmd, *args, **kwargs):
        return subprocess.CompletedProcess(
            args=cmd,
            returncode=0,
            stdout="Compile returned ok but no files output.",
            stderr=""
        )

    return _mock_run
