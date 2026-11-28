"""
Pydantic Data Models for Hardware Compiler Service
"""

from typing import List, Optional
from pydantic import BaseModel, Field


class FlashingConfig(BaseModel):
    """Web Serial and hardware bootloader flashing configuration"""
    protocol: str = Field(..., description="Flashing protocol: 'stk500v1', 'stk500v2', or 'esptool'")
    flashOffset: Optional[str] = Field(None, description="Memory flash address offset (e.g. '0x00000', '0x10000')")
    baudRate: int = Field(115200, description="Recommended serial baud rate for flashing")
    pageSize: Optional[int] = Field(None, description="Flash memory page size in bytes (e.g. 128 for AVR)")
    entrySequence: Optional[str] = Field(None, description="Reset/bootloader entry sequence: 'dtr-pulse' or 'dtr-rts-toggle'")


class MemoryUsage(BaseModel):
    """Microcontroller flash memory and RAM usage breakdown"""
    flashBytes: Optional[int] = Field(None, description="Program storage space used in bytes")
    flashMaxBytes: Optional[int] = Field(None, description="Maximum program storage space in bytes")
    flashPercentage: Optional[float] = Field(None, description="Percentage of program storage space used")
    ramBytes: Optional[int] = Field(None, description="Dynamic RAM used for global variables in bytes")
    ramMaxBytes: Optional[int] = Field(None, description="Maximum available RAM in bytes")
    ramPercentage: Optional[float] = Field(None, description="Percentage of RAM used")


class CompileRequest(BaseModel):
    """Payload for code compilation requests"""
    code: str = Field(..., max_length=1_048_576, description="Arduino/C++ source code to compile (max 1 MB)")
    board: Optional[str] = Field(
        None, 
        description="Target board ID or FQBN (e.g. 'arduino', 'arduino:avr:uno', 'esp8266', 'esp32')"
    )
    libraries: Optional[List[str]] = Field(
        default=[], 
        description="Optional list of library names to include"
    )


class CompileErrorDetail(BaseModel):
    """Structured compilation error with line/column information"""
    line: Optional[int] = Field(None, description="Line number where error occurred")
    column: Optional[int] = Field(None, description="Column number where error occurred")
    message: str = Field(..., description="Compiler error message")
    raw: Optional[str] = Field(None, description="Raw compiler line")


class CompileResponse(BaseModel):
    """Standardized response for compilation requests"""
    success: bool = Field(..., description="True if compilation succeeded, False otherwise")
    board: str = Field(..., description="Target board identifier")
    fqbn: str = Field(..., description="Fully Qualified Board Name used by arduino-cli")
    binaryType: str = Field("none", description="Binary format: 'hex' (AVR), 'bin' (ESP), or 'none'")
    binaryData: Optional[str] = Field(None, description="Base64-encoded binary payload ready for Web Serial flashing")
    binarySize: Optional[int] = Field(None, description="Binary payload size in bytes")
    checksum: Optional[str] = Field(None, description="SHA-256 integrity checksum of compiled binary")
    filename: Optional[str] = Field(None, description="Target firmware file name (e.g. firmware.hex)")
    compileTimeMs: float = Field(..., description="Elapsed compilation time in milliseconds")
    flashingConfig: Optional[FlashingConfig] = Field(None, description="Web Serial flashing parameters")
    memoryUsage: Optional[MemoryUsage] = Field(None, description="Hardware Flash/RAM utilization breakdown")
    errors: Optional[List[CompileErrorDetail]] = Field(default=[], description="List of compiler syntax/link errors")
    rawOutput: Optional[str] = Field(None, description="Raw compiler stdout/stderr output")
    message: Optional[str] = Field(None, description="Human-readable summary message")


class PythonValidateRequest(BaseModel):
    """Payload for Raspberry Pi Python validation requests"""
    code: str = Field(..., max_length=1_048_576, description="Python source code to validate (max 1 MB)")
    filename: Optional[str] = Field("main.py", description="Script filename")


class PythonValidationError(BaseModel):
    """Python syntax or structural error detail"""
    line: Optional[int] = Field(None, description="Line number of syntax error")
    column: Optional[int] = Field(None, description="Column offset")
    message: str = Field(..., description="Error description")
    errorType: str = Field("SyntaxError", description="Error category")


class PythonValidateResponse(BaseModel):
    """Response for Raspberry Pi Python validation"""
    valid: bool = Field(..., description="True if Python code passes syntax analysis")
    board: str = Field("raspberry-pi", description="Target board")
    errors: List[PythonValidationError] = Field(default=[], description="List of syntax/validation errors")
    warnings: List[str] = Field(default=[], description="Hardware safety and performance warnings (e.g. infinite loops without sleep)")
    message: str = Field(..., description="Human-readable result summary")


class BoardInfo(BaseModel):
    """Metadata for supported boards"""
    id: str
    name: str
    fqbn: str
    architecture: str
    binaryType: str
    flashingProtocol: str
    flashingConfig: Optional[FlashingConfig] = None
    aliases: List[str]
