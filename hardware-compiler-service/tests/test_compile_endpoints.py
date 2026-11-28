"""
Comprehensive Tests for All Hardware Compilation Endpoints:
- POST /api/v1/compile/arduino
- POST /api/v1/compile/esp8266
- POST /api/v1/compile/esp32
- POST /api/v1/compile/{board_id}
- POST /api/v1/compile

Covers:
1. Fallback behavior when arduino-cli is not installed on host.
2. Simulated/mocked arduino-cli execution for Arduino Uno (.hex / STK500),
   ESP8266 (.bin / esptool), ESP32 (.bin / esptool).
3. GCC regex error parsing and compiler syntax errors.
4. Compilation execution timeouts.
5. Missing binary detection.
6. Ephemeral directory cleanup verification.
7. Flashing metadata (protocol, offset, baud rate) in responses.
8. Checksum (SHA-256) and binary size validation.
9. Memory usage (flash and RAM) breakdown parsing.
10. Concurrency queue friendly waiting & retry message.
11. Strict board resolution rejecting unknown boards with HTTP 400.
12. Payload size limit guardrail.
"""

import os
import glob
import base64
import hashlib
import asyncio
import unittest
from unittest.mock import patch, MagicMock
from starlette.testclient import TestClient

from tests.sandbox_compat import (
    apply_sandbox_asyncio_patch,
    make_mock_compiler_success,
    make_mock_arduino_not_installed,
    make_mock_compiler_syntax_error,
    make_mock_compiler_timeout,
    make_mock_compiler_missing_binary,
)
apply_sandbox_asyncio_patch()

from app.main import app
from app.config import TMP_DIR_BASE


SAMPLE_ARDUINO_CODE = """
void setup() {
    pinMode(LED_BUILTIN, OUTPUT);
}
void loop() {
    digitalWrite(LED_BUILTIN, HIGH);
    delay(1000);
    digitalWrite(LED_BUILTIN, LOW);
    delay(1000);
}
"""

SAMPLE_ESP8266_CODE = """
#include <ESP8266WiFi.h>
void setup() {
    Serial.begin(115200);
    WiFi.mode(WIFI_STA);
}
void loop() {
    Serial.println("ESP8266 running");
    delay(2000);
}
"""

SAMPLE_ESP32_CODE = """
#include <WiFi.h>
void setup() {
    Serial.begin(115200);
}
void loop() {
    Serial.println("ESP32 heartbeat");
    delay(1000);
}
"""


class TestCompileEndpoints(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    # -------------------------------------------------------------------------
    # 1. FALLBACK BEHAVIOR WHEN ARDUINO-CLI IS NOT INSTALLED
    # -------------------------------------------------------------------------

    def test_fallback_arduino_cli_not_installed_arduino_endpoint(self):
        """POST /api/v1/compile/arduino when arduino-cli is missing from host PATH"""
        with patch("app.compiler.subprocess.run", side_effect=make_mock_arduino_not_installed()):
            response = self.client.post("/api/v1/compile/arduino", json={"code": SAMPLE_ARDUINO_CODE})
            self.assertEqual(response.status_code, 200)
            data = response.json()
            self.assertFalse(data["success"])
            self.assertEqual(data["board"], "arduino-uno")
            self.assertEqual(data["binaryType"], "hex")
            self.assertGreaterEqual(len(data["errors"]), 1)
            self.assertIn("not found", data["errors"][0]["message"].lower())
            self.assertIn("not found on system path", data["rawOutput"].lower())

    def test_fallback_arduino_cli_not_installed_esp8266_endpoint(self):
        """POST /api/v1/compile/esp8266 when arduino-cli is missing from host PATH"""
        with patch("app.compiler.subprocess.run", side_effect=make_mock_arduino_not_installed()):
            response = self.client.post("/api/v1/compile/esp8266", json={"code": SAMPLE_ESP8266_CODE})
            self.assertEqual(response.status_code, 200)
            data = response.json()
            self.assertFalse(data["success"])
            self.assertEqual(data["board"], "esp8266")
            self.assertEqual(data["binaryType"], "bin")
            self.assertIn("not found", data["errors"][0]["message"].lower())

    def test_fallback_arduino_cli_not_installed_esp32_endpoint(self):
        """POST /api/v1/compile/esp32 when arduino-cli is missing from host PATH"""
        with patch("app.compiler.subprocess.run", side_effect=make_mock_arduino_not_installed()):
            response = self.client.post("/api/v1/compile/esp32", json={"code": SAMPLE_ESP32_CODE})
            self.assertEqual(response.status_code, 200)
            data = response.json()
            self.assertFalse(data["success"])
            self.assertEqual(data["board"], "esp32")
            self.assertEqual(data["binaryType"], "bin")

    def test_fallback_arduino_cli_not_installed_dynamic_endpoint(self):
        """POST /api/v1/compile/{board_id} when arduino-cli is missing"""
        with patch("app.compiler.subprocess.run", side_effect=make_mock_arduino_not_installed()):
            response = self.client.post("/api/v1/compile/arduino-nano", json={"code": SAMPLE_ARDUINO_CODE})
            self.assertEqual(response.status_code, 200)
            data = response.json()
            self.assertFalse(data["success"])
            self.assertEqual(data["board"], "arduino-nano")

    def test_fallback_arduino_cli_not_installed_generic_endpoint(self):
        """POST /api/v1/compile when arduino-cli is missing"""
        with patch("app.compiler.subprocess.run", side_effect=make_mock_arduino_not_installed()):
            response = self.client.post("/api/v1/compile", json={"code": SAMPLE_ARDUINO_CODE, "board": "mega"})
            self.assertEqual(response.status_code, 200)
            data = response.json()
            self.assertFalse(data["success"])
            self.assertEqual(data["board"], "arduino-mega")

    # -------------------------------------------------------------------------
    # 2. SIMULATED / MOCKED SUCCESSFUL ARDUINO-CLI EXECUTION
    # -------------------------------------------------------------------------

    def test_compile_arduino_uno_success(self):
        """POST /api/v1/compile/arduino produces valid .hex binary, base64 payload, flashingConfig, checksum, and memory usage"""
        dummy_hex = b":100000000C9434000C9451000C9451000C945100CA\n:00000001FF\n"
        expected_checksum = hashlib.sha256(dummy_hex).hexdigest()
        
        with patch("app.compiler.subprocess.run", side_effect=make_mock_compiler_success(dummy_hex)):
            response = self.client.post("/api/v1/compile/arduino", json={"code": SAMPLE_ARDUINO_CODE})
            self.assertEqual(response.status_code, 200)
            data = response.json()
            
            self.assertTrue(data["success"])
            self.assertEqual(data["board"], "arduino-uno")
            self.assertEqual(data["fqbn"], "arduino:avr:uno")
            self.assertEqual(data["binaryType"], "hex")
            self.assertTrue(data["filename"].endswith(".hex"))
            self.assertEqual(len(data["errors"]), 0)
            self.assertGreater(data["compileTimeMs"], 0)
            self.assertIn("succeeded", data["message"].lower())
            
            # Checksum and size
            self.assertEqual(data["checksum"], expected_checksum)
            self.assertEqual(data["binarySize"], len(dummy_hex))

            # Flashing config
            self.assertIsNotNone(data["flashingConfig"])
            self.assertEqual(data["flashingConfig"]["protocol"], "stk500v1")
            self.assertEqual(data["flashingConfig"]["baudRate"], 115200)
            self.assertEqual(data["flashingConfig"]["pageSize"], 128)

            # Memory usage breakdown
            self.assertIsNotNone(data["memoryUsage"])
            self.assertEqual(data["memoryUsage"]["flashBytes"], 1420)
            self.assertEqual(data["memoryUsage"]["flashMaxBytes"], 32256)
            self.assertEqual(data["memoryUsage"]["ramBytes"], 9)
            self.assertEqual(data["memoryUsage"]["ramMaxBytes"], 2048)
            
            # Verify Base64 decode matches original hex payload
            decoded_bytes = base64.b64decode(data["binaryData"])
            self.assertEqual(decoded_bytes, dummy_hex)

    def test_compile_esp8266_success(self):
        """POST /api/v1/compile/esp8266 produces valid .bin binary for NodeMCU with offset 0x00000"""
        dummy_bin = b"\xe9\x04\x00\x00\x40\x10\x00\x00NodeMcuFirmwareBinaryESP8266"
        with patch("app.compiler.subprocess.run", side_effect=make_mock_compiler_success(dummy_bin)):
            response = self.client.post("/api/v1/compile/esp8266", json={"code": SAMPLE_ESP8266_CODE})
            self.assertEqual(response.status_code, 200)
            data = response.json()
            
            self.assertTrue(data["success"])
            self.assertEqual(data["board"], "esp8266")
            self.assertEqual(data["fqbn"], "esp8266:esp8266:nodemcuv2")
            self.assertEqual(data["binaryType"], "bin")
            self.assertTrue(data["filename"].endswith(".bin"))
            self.assertEqual(data["flashingConfig"]["protocol"], "esptool")
            self.assertEqual(data["flashingConfig"]["flashOffset"], "0x00000")
            
            decoded_bytes = base64.b64decode(data["binaryData"])
            self.assertEqual(decoded_bytes, dummy_bin)

    def test_compile_esp32_success(self):
        """POST /api/v1/compile/esp32 produces valid .bin binary for ESP32 Dev Module with offset 0x10000"""
        dummy_bin = b"\xe9\x07\x02\x00\x40\x08\x00\x00ESP32FirmwareBinaryPayload"
        with patch("app.compiler.subprocess.run", side_effect=make_mock_compiler_success(dummy_bin)):
            response = self.client.post("/api/v1/compile/esp32", json={"code": SAMPLE_ESP32_CODE})
            self.assertEqual(response.status_code, 200)
            data = response.json()
            
            self.assertTrue(data["success"])
            self.assertEqual(data["board"], "esp32")
            self.assertEqual(data["fqbn"], "esp32:esp32:esp32")
            self.assertEqual(data["binaryType"], "bin")
            self.assertTrue(data["filename"].endswith(".bin"))
            self.assertEqual(data["flashingConfig"]["protocol"], "esptool")
            self.assertEqual(data["flashingConfig"]["flashOffset"], "0x10000")
            self.assertEqual(data["flashingConfig"]["baudRate"], 460800)

    def test_compile_dynamic_board_arduino_nano(self):
        """POST /api/v1/compile/arduino-nano via dynamic endpoint"""
        dummy_hex = b":020000040000F6\n:00000001FF\n"
        with patch("app.compiler.subprocess.run", side_effect=make_mock_compiler_success(dummy_hex)):
            response = self.client.post("/api/v1/compile/arduino-nano", json={"code": SAMPLE_ARDUINO_CODE})
            self.assertEqual(response.status_code, 200)
            data = response.json()
            self.assertTrue(data["success"])
            self.assertEqual(data["board"], "arduino-nano")
            self.assertEqual(data["binaryType"], "hex")

    def test_compile_dynamic_board_nodemcu_alias(self):
        """POST /api/v1/compile/nodemcu resolves alias to esp8266"""
        dummy_bin = b"NODEMCU_BIN"
        with patch("app.compiler.subprocess.run", side_effect=make_mock_compiler_success(dummy_bin)):
            response = self.client.post("/api/v1/compile/nodemcu", json={"code": SAMPLE_ESP8266_CODE})
            self.assertEqual(response.status_code, 200)
            data = response.json()
            self.assertTrue(data["success"])
            self.assertEqual(data["board"], "esp8266")
            self.assertEqual(data["binaryType"], "bin")

    def test_compile_dynamic_unknown_board_rejected_with_400(self):
        """POST /api/v1/compile/{board_id} with unknown board returns HTTP 400 instead of silent fallback"""
        response = self.client.post("/api/v1/compile/unknown-chipset-9000", json={"code": SAMPLE_ARDUINO_CODE})
        self.assertEqual(response.status_code, 400)
        self.assertIn("unsupported board identifier", response.json()["detail"].lower())

    def test_compile_generic_endpoint_with_explicit_board(self):
        """POST /api/v1/compile with explicit board in request body"""
        dummy_bin = b"ESP32_CUSTOM_BIN"
        with patch("app.compiler.subprocess.run", side_effect=make_mock_compiler_success(dummy_bin)):
            response = self.client.post("/api/v1/compile", json={
                "code": SAMPLE_ESP32_CODE,
                "board": "esp32"
            })
            self.assertEqual(response.status_code, 200)
            data = response.json()
            self.assertTrue(data["success"])
            self.assertEqual(data["board"], "esp32")
            self.assertEqual(data["binaryType"], "bin")

    def test_compile_generic_endpoint_without_board_defaults_to_uno(self):
        """POST /api/v1/compile without board field defaults gracefully to arduino-uno"""
        dummy_hex = b":100000000C943400\n:00000001FF\n"
        with patch("app.compiler.subprocess.run", side_effect=make_mock_compiler_success(dummy_hex)):
            response = self.client.post("/api/v1/compile", json={"code": SAMPLE_ARDUINO_CODE})
            self.assertEqual(response.status_code, 200)
            data = response.json()
            self.assertTrue(data["success"])
            self.assertEqual(data["board"], "arduino-uno")
            self.assertEqual(data["binaryType"], "hex")

    # -------------------------------------------------------------------------
    # 3. CONCURRENCY QUEUE & FRIENDLY RETRY NOTIFICATION
    # -------------------------------------------------------------------------

    def test_compiler_concurrency_queue_busy_friendly_message(self):
        """When queue timeout expires, return friendly retry message instead of 503 error"""
        async def _mock_wait_for(fut, timeout):
            if hasattr(fut, "close"):
                fut.close()
            raise asyncio.TimeoutError()

        with patch("app.compiler.asyncio.wait_for", side_effect=_mock_wait_for):
            response = self.client.post("/api/v1/compile/arduino", json={"code": SAMPLE_ARDUINO_CODE})
            self.assertEqual(response.status_code, 200)
            data = response.json()
            self.assertFalse(data["success"])
            self.assertIn("busy", data["message"].lower())
            self.assertIn("retry", data["message"].lower())
            self.assertTrue(any("wait a few seconds" in err["message"].lower() for err in data["errors"]))

    # -------------------------------------------------------------------------
    # 4. COMPILER SYNTAX ERRORS (GCC REGEX PARSING)
    # -------------------------------------------------------------------------

    def test_compiler_syntax_error_gcc_regex_parsing(self):
        """Verify structured GCC error parsing with exact line and column numbers"""
        gcc_output = (
            "/tmp/compiler_workspace/sketch_abc/sketch_abc.ino:14:5: error: 'val' was not declared in this scope\n"
            "   14 |     val = analogRead(A0);\n"
            "      |     ^~~\n"
            "/tmp/compiler_workspace/sketch_abc/sketch_abc.ino:20:1: fatal error: Adafruit_Sensor.h: No such file or directory\n"
            "   20 | #include <Adafruit_Sensor.h>\n"
            "      | ^~~~~~~~~~~~~~~~~~~~~~~~~~~~\n"
            "compilation terminated.\n"
        )
        with patch("app.compiler.subprocess.run", side_effect=make_mock_compiler_syntax_error(gcc_output)):
            response = self.client.post("/api/v1/compile/arduino", json={"code": SAMPLE_ARDUINO_CODE})
            self.assertEqual(response.status_code, 200)
            data = response.json()

            self.assertFalse(data["success"])
            self.assertEqual(len(data["errors"]), 2)

            # Error 1: 'val' undeclared
            err1 = data["errors"][0]
            self.assertEqual(err1["line"], 14)
            self.assertEqual(err1["column"], 5)
            self.assertIn("'val' was not declared in this scope", err1["message"])
            self.assertIn("error: 'val' was not declared", err1["raw"])

            # Error 2: fatal error missing header
            err2 = data["errors"][1]
            self.assertEqual(err2["line"], 20)
            self.assertEqual(err2["column"], 1)
            self.assertIn("Fatal error: Adafruit_Sensor.h: No such file or directory", err2["message"])

            self.assertIn("compilation failed", data["message"].lower())
            self.assertIn("Adafruit_Sensor.h", data["rawOutput"])

    def test_compiler_syntax_error_fallback_parsing(self):
        """When GCC output does not match line:column regex, fall back to lines containing error:"""
        raw_error = "error: unable to find a register to spill in class 'POINTER_REGS'\nfatal: linker returned 1"
        with patch("app.compiler.subprocess.run", side_effect=make_mock_compiler_syntax_error(raw_error)):
            response = self.client.post("/api/v1/compile/arduino", json={"code": SAMPLE_ARDUINO_CODE})
            self.assertEqual(response.status_code, 200)
            data = response.json()

            self.assertFalse(data["success"])
            self.assertGreaterEqual(len(data["errors"]), 1)
            self.assertIn("unable to find a register", data["errors"][0]["message"])

    # -------------------------------------------------------------------------
    # 5. COMPILATION TIMEOUTS
    # -------------------------------------------------------------------------

    def test_compiler_timeout_handling(self):
        """POST /api/v1/compile handles execution timeout gracefully"""
        with patch("app.compiler.subprocess.run", side_effect=make_mock_compiler_timeout(20)):
            response = self.client.post("/api/v1/compile/arduino", json={"code": SAMPLE_ARDUINO_CODE})
            self.assertEqual(response.status_code, 200)
            data = response.json()

            self.assertFalse(data["success"])
            self.assertEqual(len(data["errors"]), 1)
            self.assertIn("timed out after 20s", data["errors"][0]["message"].lower())
            self.assertIn("timed out after 20s", data["rawOutput"].lower())

    # -------------------------------------------------------------------------
    # 6. MISSING COMPILED BINARY (BUILD FAILED SILENTLY)
    # -------------------------------------------------------------------------

    def test_compiler_missing_output_binary(self):
        """Compiler returns code 0 but binary file was not produced"""
        with patch("app.compiler.subprocess.run", side_effect=make_mock_compiler_missing_binary()):
            response = self.client.post("/api/v1/compile/esp32", json={"code": SAMPLE_ESP32_CODE})
            self.assertEqual(response.status_code, 200)
            data = response.json()

            self.assertFalse(data["success"])
            self.assertEqual(len(data["errors"]), 1)
            self.assertIn("output .bin file was not found", data["errors"][0]["message"].lower())

    # -------------------------------------------------------------------------
    # 7. EPHEMERAL DIRECTORY CLEANUP GUARANTEE
    # -------------------------------------------------------------------------

    def test_ephemeral_workspace_cleanup_on_success_and_failure(self):
        """Verify that ephemeral sketch_* directories in TMP_DIR_BASE are purged after compilation"""
        before_dirs = set(glob.glob(os.path.join(TMP_DIR_BASE, "sketch_*")))

        # Successful compilation
        with patch("app.compiler.subprocess.run", side_effect=make_mock_compiler_success()):
            self.client.post("/api/v1/compile/arduino", json={"code": SAMPLE_ARDUINO_CODE})

        after_success_dirs = set(glob.glob(os.path.join(TMP_DIR_BASE, "sketch_*")))
        self.assertEqual(before_dirs, after_success_dirs, "Ephemeral directory leaked on success!")

        # Failed compilation
        with patch("app.compiler.subprocess.run", side_effect=make_mock_compiler_syntax_error()):
            self.client.post("/api/v1/compile/arduino", json={"code": SAMPLE_ARDUINO_CODE})

        after_failure_dirs = set(glob.glob(os.path.join(TMP_DIR_BASE, "sketch_*")))
        self.assertEqual(before_dirs, after_failure_dirs, "Ephemeral directory leaked on failure!")

    # -------------------------------------------------------------------------
    # 8. INPUT VALIDATION & PAYLOAD SIZE LIMITS
    # -------------------------------------------------------------------------

    def test_compile_missing_code_payload(self):
        """POST /api/v1/compile without code field returns HTTP 422"""
        response = self.client.post("/api/v1/compile/arduino", json={"board": "arduino-uno"})
        self.assertEqual(response.status_code, 422)

    def test_compile_empty_body(self):
        """POST /api/v1/compile with empty JSON returns HTTP 422"""
        response = self.client.post("/api/v1/compile/arduino", json={})
        self.assertEqual(response.status_code, 422)

    def test_compile_code_size_limit_guardrail(self):
        """Code exceeding 1MB limit returns friendly payload size error"""
        with patch("app.compiler.MAX_CODE_SIZE_BYTES", 100):
            response = self.client.post("/api/v1/compile/arduino", json={"code": "x" * 200})
            self.assertEqual(response.status_code, 200)
            data = response.json()
            self.assertFalse(data["success"])
            self.assertIn("too large", data["message"].lower())


if __name__ == "__main__":
    unittest.main()
