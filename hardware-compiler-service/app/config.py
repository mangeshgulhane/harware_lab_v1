"""
Configuration and Board Specifications
"""

import os
import tempfile
from typing import Dict, List, Optional
from .models import BoardInfo, FlashingConfig

# Execution timeouts and limits
COMPILATION_TIMEOUT_SECONDS = int(os.getenv("COMPILATION_TIMEOUT_SECONDS", "20"))
MAX_CODE_SIZE_BYTES = int(os.getenv("MAX_CODE_SIZE_BYTES", str(1024 * 1024))) # 1 MB
DEFAULT_TMP_DIR = os.path.join(tempfile.gettempdir(), "compiler_workspace") if os.name == "nt" else "/tmp/compiler_workspace"
TMP_DIR_BASE = os.getenv("TMP_DIR_BASE", DEFAULT_TMP_DIR)

# Concurrency queue configuration
MAX_CONCURRENT_COMPILATIONS = int(os.getenv("MAX_CONCURRENT_COMPILATIONS", "3"))
QUEUE_WAIT_TIMEOUT_SECONDS = int(os.getenv("QUEUE_WAIT_TIMEOUT_SECONDS", "15"))

# Arduino-cli binary location
ARDUINO_CLI_BIN = os.getenv("ARDUINO_CLI_BIN", "arduino-cli")

# Supported hardware boards registry
SUPPORTED_BOARDS: Dict[str, BoardInfo] = {
    "arduino-uno": BoardInfo(
        id="arduino-uno",
        name="Arduino Uno R3",
        fqbn="arduino:avr:uno",
        architecture="avr",
        binaryType="hex",
        flashingProtocol="stk500v1",
        flashingConfig=FlashingConfig(
            protocol="stk500v1",
            flashOffset=None,
            baudRate=115200,
            pageSize=128,
            entrySequence="dtr-pulse"
        ),
        aliases=["arduino", "uno", "arduino-r3", "arduino-board", "arduino:avr:uno"]
    ),
    "arduino-nano": BoardInfo(
        id="arduino-nano",
        name="Arduino Nano (ATmega328P)",
        fqbn="arduino:avr:nano:cpu=atmega328",
        architecture="avr",
        binaryType="hex",
        flashingProtocol="stk500v1",
        flashingConfig=FlashingConfig(
            protocol="stk500v1",
            flashOffset=None,
            baudRate=115200,
            pageSize=128,
            entrySequence="dtr-pulse"
        ),
        aliases=["nano", "arduino-nano", "arduino:avr:nano"]
    ),
    "arduino-mega": BoardInfo(
        id="arduino-mega",
        name="Arduino Mega 2560",
        fqbn="arduino:avr:mega:cpu=atmega2560",
        architecture="avr",
        binaryType="hex",
        flashingProtocol="stk500v2",
        flashingConfig=FlashingConfig(
            protocol="stk500v2",
            flashOffset=None,
            baudRate=115200,
            pageSize=256,
            entrySequence="dtr-pulse"
        ),
        aliases=["mega", "arduino-mega", "mega2560", "arduino:avr:mega"]
    ),
    "esp8266": BoardInfo(
        id="esp8266",
        name="NodeMCU ESP8266 (v2)",
        fqbn="esp8266:esp8266:nodemcuv2",
        architecture="xtensa-lx106",
        binaryType="bin",
        flashingProtocol="esptool",
        flashingConfig=FlashingConfig(
            protocol="esptool",
            flashOffset="0x00000",
            baudRate=115200,
            pageSize=None,
            entrySequence="dtr-rts-toggle"
        ),
        aliases=["nodemcu", "nodemcu-esp8266", "esp8266-nodemcu", "nodemcuv2", "esp8266:esp8266:nodemcuv2"]
    ),
    "esp32": BoardInfo(
        id="esp32",
        name="ESP32 Dev Module",
        fqbn="esp32:esp32:esp32",
        architecture="xtensa-esp32",
        binaryType="bin",
        flashingProtocol="esptool",
        flashingConfig=FlashingConfig(
            protocol="esptool",
            flashOffset="0x10000",
            baudRate=460800,
            pageSize=None,
            entrySequence="dtr-rts-toggle"
        ),
        aliases=["esp32-wroom", "esp32-devkit", "esp32-board", "esp32:esp32:esp32"]
    ),
}

# Reverse lookup dictionary mapping all aliases to the canonical BoardInfo
BOARD_ALIAS_MAP: Dict[str, BoardInfo] = {}
for canonical_id, info in SUPPORTED_BOARDS.items():
    BOARD_ALIAS_MAP[canonical_id.lower()] = info
    BOARD_ALIAS_MAP[info.fqbn.lower()] = info
    for alias in info.aliases:
        BOARD_ALIAS_MAP[alias.lower().strip()] = info


def resolve_board(board_identifier: str | None, allow_fallback: bool = True) -> Optional[BoardInfo]:
    """
    Resolve any user-provided board name or alias into a canonical BoardInfo.
    If allow_fallback is True, defaults to Arduino Uno if None or unrecognized.
    If allow_fallback is False, returns None when unrecognized.
    """
    if not board_identifier:
        return SUPPORTED_BOARDS["arduino-uno"] if allow_fallback else None

    cleaned = board_identifier.lower().strip().replace(" ", "-").replace("_", "-")
    
    # 1. Direct alias match
    if cleaned in BOARD_ALIAS_MAP:
        return BOARD_ALIAS_MAP[cleaned]
    
    # 2. Prefix / partial match
    if "esp8266" in cleaned or "nodemcu" in cleaned:
        return SUPPORTED_BOARDS["esp8266"]
    if "esp32" in cleaned:
        return SUPPORTED_BOARDS["esp32"]
    if "nano" in cleaned:
        return SUPPORTED_BOARDS["arduino-nano"]
    if "mega" in cleaned:
        return SUPPORTED_BOARDS["arduino-mega"]
    if "uno" in cleaned or "arduino" in cleaned or "avr" in cleaned:
        return SUPPORTED_BOARDS["arduino-uno"]

    # Unrecognized board
    return SUPPORTED_BOARDS["arduino-uno"] if allow_fallback else None
