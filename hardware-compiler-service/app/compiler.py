"""
Asynchronous Compilation Engine using arduino-cli with Concurrency Queue & Memory Diagnostics
"""

import asyncio
import base64
import glob
import hashlib
import os
import re
import shutil
import subprocess
import time
import uuid
from typing import List, Optional, Tuple

from .config import (
    ARDUINO_CLI_BIN,
    COMPILATION_TIMEOUT_SECONDS,
    MAX_CODE_SIZE_BYTES,
    MAX_CONCURRENT_COMPILATIONS,
    QUEUE_WAIT_TIMEOUT_SECONDS,
    TMP_DIR_BASE,
)
from .models import (
    BoardInfo,
    CompileErrorDetail,
    CompileResponse,
    MemoryUsage,
)

# Global concurrency semaphore
_COMPILATION_SEMAPHORE: Optional[asyncio.Semaphore] = None


def get_compilation_semaphore() -> asyncio.Semaphore:
    """Lazily initialize and return the global concurrency semaphore."""
    global _COMPILATION_SEMAPHORE
    if _COMPILATION_SEMAPHORE is None:
        _COMPILATION_SEMAPHORE = asyncio.Semaphore(MAX_CONCURRENT_COMPILATIONS)
    return _COMPILATION_SEMAPHORE


# Regex to parse GCC compiler error output:
# e.g.: /tmp/sketch_123/sketch_123.ino:12:5: error: 'x' was not declared in this scope
GCC_ERROR_REGEX = re.compile(
    r"(?:.*[\/\\])?([a-zA-Z0-9_\-\.]+):(\d+):(?:(\d+):)?\s*(fatal error|error|warning):\s*(.*)",
    re.IGNORECASE
)


def parse_compiler_errors(raw_output: str) -> List[CompileErrorDetail]:
    """Parse compiler stderr/stdout into structured line/column error items."""
    errors: List[CompileErrorDetail] = []
    lines = raw_output.splitlines()

    for line in lines:
        match = GCC_ERROR_REGEX.search(line)
        if match:
            _, line_str, col_str, severity, message = match.groups()
            errors.append(
                CompileErrorDetail(
                    line=int(line_str) if line_str else None,
                    column=int(col_str) if col_str else None,
                    message=f"{severity.capitalize()}: {message.strip()}",
                    raw=line.strip()
                )
            )

    # If no regex matched but compilation failed, return the raw stderr lines
    if not errors and raw_output.strip():
        for line in lines:
            if "error:" in line.lower() or "fatal:" in line.lower() or "undefined reference" in line.lower():
                errors.append(
                    CompileErrorDetail(
                        line=None,
                        column=None,
                        message=line.strip(),
                        raw=line.strip()
                    )
                )

    return errors


def parse_memory_usage(raw_output: str) -> Optional[MemoryUsage]:
    """Parse flash and RAM storage statistics from compiler output."""
    flash_bytes = None
    flash_max = None
    flash_pct = None
    ram_bytes = None
    ram_max = None
    ram_pct = None

    flash_match = re.search(
        r"Sketch uses\s+(\d+)\s+bytes\s+\(([0-9\.]+)%\)\s+of program storage space\.\s+Maximum is\s+(\d+)\s+bytes",
        raw_output,
        re.IGNORECASE
    )
    if flash_match:
        flash_bytes = int(flash_match.group(1))
        flash_pct = float(flash_match.group(2))
        flash_max = int(flash_match.group(3))

    ram_match = re.search(
        r"Global variables use\s+(\d+)\s+bytes\s+\(([0-9\.]+)%\)\s+of dynamic memory.*?Maximum is\s+(\d+)\s+bytes",
        raw_output,
        re.IGNORECASE
    )
    if ram_match:
        ram_bytes = int(ram_match.group(1))
        ram_pct = float(ram_match.group(2))
        ram_max = int(ram_match.group(3))

    if flash_bytes is not None or ram_bytes is not None:
        return MemoryUsage(
            flashBytes=flash_bytes,
            flashMaxBytes=flash_max,
            flashPercentage=flash_pct,
            ramBytes=ram_bytes,
            ramMaxBytes=ram_max,
            ramPercentage=ram_pct
        )
    return None


async def compile_sketch(
    code: str, 
    board_info: BoardInfo, 
    libraries: Optional[List[str]] = None
) -> CompileResponse:
    """
    Queue and compile an Arduino/C++ sketch for the specified board using arduino-cli.
    Queues user requests when worker capacity is reached and notifies gracefully if saturated.
    """
    # 1. Enforce payload size limit
    code_bytes = len(code.encode("utf-8"))
    if code_bytes > MAX_CODE_SIZE_BYTES:
        return CompileResponse(
            success=False,
            board=board_info.id,
            fqbn=board_info.fqbn,
            binaryType=board_info.binaryType,
            compileTimeMs=0,
            flashingConfig=board_info.flashingConfig,
            errors=[
                CompileErrorDetail(
                    line=None,
                    column=None,
                    message=f"Source code size ({code_bytes} bytes) exceeds maximum limit of {MAX_CODE_SIZE_BYTES} bytes (1 MB)."
                )
            ],
            rawOutput=f"Payload size exceeded: {code_bytes} > {MAX_CODE_SIZE_BYTES}",
            message="Source code payload too large. Maximum size is 1 MB."
        )

    # 2. Concurrency queue management
    sem = get_compilation_semaphore()
    try:
        # Wait in queue for available compilation worker slot
        await asyncio.wait_for(sem.acquire(), timeout=QUEUE_WAIT_TIMEOUT_SECONDS)
    except asyncio.TimeoutError:
        return CompileResponse(
            success=False,
            board=board_info.id,
            fqbn=board_info.fqbn,
            binaryType=board_info.binaryType,
            compileTimeMs=0,
            flashingConfig=board_info.flashingConfig,
            errors=[
                CompileErrorDetail(
                    line=None,
                    column=None,
                    message="The compiler is currently busy processing requests in the queue. Please wait a few seconds and retry your burn request."
                )
            ],
            rawOutput="Compiler queue is full. All concurrency worker slots occupied.",
            message="Compiler queue busy. Please wait a few seconds and retry your burn request."
        )

    try:
        return await _do_compile_sketch(code, board_info, libraries)
    finally:
        sem.release()


async def _do_compile_sketch(
    code: str, 
    board_info: BoardInfo, 
    libraries: Optional[List[str]] = None
) -> CompileResponse:
    """Internal compilation executor with ephemeral workspace guarantee."""
    os.makedirs(TMP_DIR_BASE, exist_ok=True)
    session_id = f"sketch_{uuid.uuid4().hex[:10]}"
    sketch_dir = os.path.join(TMP_DIR_BASE, session_id)
    build_dir = os.path.join(sketch_dir, "build")
    
    # Arduino requires the .ino file name to match its parent directory
    ino_path = os.path.join(sketch_dir, f"{session_id}.ino")

    start_time = time.perf_counter()

    try:
        os.makedirs(sketch_dir, exist_ok=True)
        os.makedirs(build_dir, exist_ok=True)

        # Write code to the ephemeral .ino file
        with open(ino_path, "w", encoding="utf-8") as f:
            f.write(code)

        # Build arduino-cli command
        cmd = [
            ARDUINO_CLI_BIN,
            "compile",
            "--fqbn", board_info.fqbn,
            "--output-dir", build_dir,
            "--warnings", "none"
        ]

        # Add optional libraries if provided
        if libraries:
            for lib in libraries:
                if lib and lib.strip():
                    cmd.extend(["--library", lib.strip()])

        cmd.append(ino_path)

        # Execute compiler in a non-blocking background thread
        def _run_compiler():
            return subprocess.run(
                cmd,
                capture_output=True,
                text=True,
                timeout=COMPILATION_TIMEOUT_SECONDS,
                check=False
            )

        try:
            completed_process = await asyncio.to_thread(_run_compiler)
            stdout_str = completed_process.stdout or ""
            stderr_str = completed_process.stderr or ""
            returncode = completed_process.returncode
        except subprocess.TimeoutExpired:
            elapsed_ms = (time.perf_counter() - start_time) * 1000
            return CompileResponse(
                success=False,
                board=board_info.id,
                fqbn=board_info.fqbn,
                binaryType=board_info.binaryType,
                compileTimeMs=round(elapsed_ms, 2),
                flashingConfig=board_info.flashingConfig,
                errors=[
                    CompileErrorDetail(
                        line=None,
                        column=None,
                        message=f"Compilation timed out after {COMPILATION_TIMEOUT_SECONDS}s.",
                        raw=None
                    )
                ],
                rawOutput=f"Execution timed out after {COMPILATION_TIMEOUT_SECONDS}s.",
                message=f"Compilation timed out after {COMPILATION_TIMEOUT_SECONDS}s."
            )
        except FileNotFoundError:
            elapsed_ms = (time.perf_counter() - start_time) * 1000
            return CompileResponse(
                success=False,
                board=board_info.id,
                fqbn=board_info.fqbn,
                binaryType=board_info.binaryType,
                compileTimeMs=round(elapsed_ms, 2),
                flashingConfig=board_info.flashingConfig,
                errors=[
                    CompileErrorDetail(
                        line=None,
                        column=None,
                        message=f"Compiler binary '{ARDUINO_CLI_BIN}' not found. Please install arduino-cli locally or run via Docker.",
                        raw=None
                    )
                ],
                rawOutput=f"Executable '{ARDUINO_CLI_BIN}' not found on system PATH. Install arduino-cli or run in Docker.",
                message=f"Compiler binary '{ARDUINO_CLI_BIN}' not found. Please install arduino-cli locally or run via Docker."
            )

        elapsed_ms = (time.perf_counter() - start_time) * 1000
        combined_output = f"{stdout_str}\n{stderr_str}".strip()

        # Handle compilation errors
        if returncode != 0:
            parsed_errors = parse_compiler_errors(combined_output)
            return CompileResponse(
                success=False,
                board=board_info.id,
                fqbn=board_info.fqbn,
                binaryType=board_info.binaryType,
                compileTimeMs=round(elapsed_ms, 2),
                flashingConfig=board_info.flashingConfig,
                errors=parsed_errors,
                rawOutput=combined_output,
                message="Compilation failed. See error details."
            )

        # Find compiled binary file (.hex for AVR, .bin for ESP)
        ext = board_info.binaryType
        pattern = os.path.join(build_dir, f"*.{ext}")
        matched_files = glob.glob(pattern)

        if not matched_files:
            return CompileResponse(
                success=False,
                board=board_info.id,
                fqbn=board_info.fqbn,
                binaryType=board_info.binaryType,
                compileTimeMs=round(elapsed_ms, 2),
                flashingConfig=board_info.flashingConfig,
                errors=[
                    CompileErrorDetail(
                        line=None,
                        column=None,
                        message=f"Compilation completed but output .{ext} file was not found.",
                        raw=None
                    )
                ],
                rawOutput=combined_output
            )

        # Prioritize primary sketch application binary over auxiliary bootloader/partition images
        primary_app_file = os.path.join(build_dir, f"{session_id}.ino.{ext}")
        if os.path.exists(primary_app_file):
            target_file = primary_app_file
        else:
            # Filter out auxiliary binaries (e.g. bootloader, partitions, eeprom, with_bootloader)
            filtered = [
                f for f in matched_files
                if not any(k in os.path.basename(f).lower() for k in ["bootloader", "partitions", "eeprom"])
            ]
            target_file = filtered[0] if filtered else matched_files[0]

        filename = os.path.basename(target_file)

        # Read binary and encode to Base64
        with open(target_file, "rb") as bf:
            binary_bytes = bf.read()
            binary_b64 = base64.b64encode(binary_bytes).decode("ascii")

        # Calculate payload integrity checksum & size
        checksum = hashlib.sha256(binary_bytes).hexdigest()
        binary_size = len(binary_bytes)

        # Parse memory usage breakdown
        memory_usage = parse_memory_usage(combined_output)

        return CompileResponse(
            success=True,
            board=board_info.id,
            fqbn=board_info.fqbn,
            binaryType=board_info.binaryType,
            binaryData=binary_b64,
            binarySize=binary_size,
            checksum=checksum,
            filename=filename,
            compileTimeMs=round(elapsed_ms, 2),
            flashingConfig=board_info.flashingConfig,
            memoryUsage=memory_usage,
            errors=[],
            rawOutput=combined_output,
            message="Compilation succeeded."
        )

    finally:
        # Guarantee ephemeral workspace directory is always deleted
        shutil.rmtree(sketch_dir, ignore_errors=True)
