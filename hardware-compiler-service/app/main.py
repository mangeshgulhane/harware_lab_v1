"""
FastAPI Entrypoint for Hardware Compilation & Validation Service
"""

import os
import sys
import asyncio
from typing import Dict, List

# Ensure Windows ProactorEventLoop is used on Windows
if sys.platform == "win32":
    try:
        asyncio.set_event_loop_policy(asyncio.WindowsProactorEventLoopPolicy())
    except Exception:
        pass
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware

from .config import SUPPORTED_BOARDS, resolve_board
from .compiler import compile_sketch
from .validator import validate_python_code
from .models import (
    BoardInfo,
    CompileRequest,
    CompileResponse,
    PythonValidateRequest,
    PythonValidateResponse,
)

app = FastAPI(
    title="Hardware Lab Compiler Service",
    description="Asynchronous cloud compiler for Arduino (AVR), ESP8266, ESP32, and Raspberry Pi Python validator",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Enable CORS for browser Web Serial interaction
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["Health"])
async def health_check() -> Dict[str, str]:
    """Cloud Run health check and readiness probe"""
    return {"status": "ok", "service": "hardware-compiler-service", "version": "1.0.0"}


@app.get("/api/v1/boards", response_model=List[BoardInfo], tags=["Metadata"])
async def list_boards() -> List[BoardInfo]:
    """Retrieve all supported hardware boards and their architectures"""
    return list(SUPPORTED_BOARDS.values())


# ==============================================================================
# DEDICATED BOARD ENDPOINTS
# ==============================================================================

@app.post("/api/v1/compile/arduino", response_model=CompileResponse, tags=["Compilation"])
async def compile_arduino(request: CompileRequest) -> CompileResponse:
    """Compile C++ code for Arduino Uno (ATmega328P) returning .hex binary"""
    board_info = SUPPORTED_BOARDS["arduino-uno"]
    return await compile_sketch(request.code, board_info)


@app.post("/api/v1/compile/esp8266", response_model=CompileResponse, tags=["Compilation"])
async def compile_esp8266(request: CompileRequest) -> CompileResponse:
    """Compile C++ code for NodeMCU ESP8266 returning .bin binary"""
    board_info = SUPPORTED_BOARDS["esp8266"]
    return await compile_sketch(request.code, board_info)


@app.post("/api/v1/compile/esp32", response_model=CompileResponse, tags=["Compilation"])
async def compile_esp32(request: CompileRequest) -> CompileResponse:
    """Compile C++ code for ESP32 Dev Module returning .bin binary"""
    board_info = SUPPORTED_BOARDS["esp32"]
    return await compile_sketch(request.code, board_info)


@app.post("/api/v1/validate/raspberry-pi", response_model=PythonValidateResponse, tags=["Validation"])
async def validate_raspberry_pi(request: PythonValidateRequest) -> PythonValidateResponse:
    """Validate syntax and structure of Python code for Raspberry Pi 4 B"""
    return validate_python_code(request.code, request.filename or "main.py")


# ==============================================================================
# PARAMETERIZED & BACKWARD-COMPATIBLE ENDPOINTS
# ==============================================================================

@app.post("/api/v1/compile/{board_id}", response_model=CompileResponse, tags=["Compilation"])
async def compile_for_board(board_id: str, request: CompileRequest) -> CompileResponse:
    """
    Dynamic endpoint: compiles code for any recognized board identifier or alias
    (e.g., 'arduino', 'uno', 'nodemcu', 'esp8266', 'esp32', 'arduino-nano').
    """
    board_info = resolve_board(board_id)
    return await compile_sketch(request.code, board_info)


@app.post("/api/v1/compile", response_model=CompileResponse, tags=["Compilation"])
async def compile_generic(request: CompileRequest) -> CompileResponse:
    """
    Backward-compatible legacy endpoint. Uses request.board if provided,
    otherwise defaults gracefully to Arduino Uno.
    """
    board_info = resolve_board(request.board)
    return await compile_sketch(request.code, board_info)
