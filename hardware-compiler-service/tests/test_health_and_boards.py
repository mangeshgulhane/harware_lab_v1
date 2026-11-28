"""
Tests for Health Probe and Board Metadata Endpoints:
- GET /health
- GET /api/v1/boards
- Board resolution and alias mapping logic
"""

import unittest
from starlette.testclient import TestClient

from tests.sandbox_compat import apply_sandbox_asyncio_patch
apply_sandbox_asyncio_patch()

from app.main import app
from app.config import SUPPORTED_BOARDS, resolve_board
from app.models import BoardInfo


class TestHealthAndBoardsEndpoints(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def test_health_check_status_code(self):
        """GET /health should return HTTP 200 OK"""
        response = self.client.get("/health")
        self.assertEqual(response.status_code, 200)

    def test_health_check_payload(self):
        """GET /health payload structure and values"""
        response = self.client.get("/health")
        data = response.json()
        self.assertIn("status", data)
        self.assertEqual(data["status"], "ok")
        self.assertIn("service", data)
        self.assertEqual(data["service"], "hardware-compiler-service")
        self.assertIn("version", data)
        self.assertEqual(data["version"], "1.0.0")
        self.assertIn("compilerReady", data)
        self.assertIn("maxConcurrentJobs", data)
        self.assertIsInstance(data["maxConcurrentJobs"], int)

    def test_list_boards_status_code(self):
        """GET /api/v1/boards should return HTTP 200 OK"""
        response = self.client.get("/api/v1/boards")
        self.assertEqual(response.status_code, 200)

    def test_list_boards_count(self):
        """GET /api/v1/boards should list all 5 supported hardware platforms"""
        response = self.client.get("/api/v1/boards")
        boards = response.json()
        self.assertIsInstance(boards, list)
        self.assertEqual(len(boards), len(SUPPORTED_BOARDS))
        self.assertGreaterEqual(len(boards), 5)

    def test_list_boards_schema_validation(self):
        """Verify each item in /api/v1/boards satisfies the BoardInfo schema with flashingConfig"""
        response = self.client.get("/api/v1/boards")
        boards = response.json()
        
        required_fields = [
            "id", "name", "fqbn", "architecture", 
            "binaryType", "flashingProtocol", "flashingConfig", "aliases"
        ]
        
        for board_dict in boards:
            validated = BoardInfo(**board_dict)
            self.assertIsNotNone(validated.id)
            self.assertIsNotNone(validated.fqbn)

            for field in required_fields:
                self.assertIn(field, board_dict, f"Missing field '{field}' in board {board_dict}")
            
            self.assertIn(board_dict["binaryType"], ["hex", "bin"])
            self.assertIn(board_dict["flashingProtocol"], ["stk500v1", "stk500v2", "esptool"])
            self.assertIsInstance(board_dict["aliases"], list)
            
            # Verify flashingConfig details
            cfg = board_dict["flashingConfig"]
            self.assertIsNotNone(cfg)
            self.assertIn("protocol", cfg)
            self.assertIn("baudRate", cfg)
            self.assertIsInstance(cfg["baudRate"], int)

    def test_specific_board_metadata(self):
        """Verify exact metadata and flashing offsets for Arduino Uno, Nano, Mega, ESP8266, and ESP32"""
        response = self.client.get("/api/v1/boards")
        board_map = {b["id"]: b for b in response.json()}

        # 1. Arduino Uno R3
        self.assertIn("arduino-uno", board_map)
        uno = board_map["arduino-uno"]
        self.assertEqual(uno["fqbn"], "arduino:avr:uno")
        self.assertEqual(uno["architecture"], "avr")
        self.assertEqual(uno["binaryType"], "hex")
        self.assertEqual(uno["flashingProtocol"], "stk500v1")
        self.assertEqual(uno["flashingConfig"]["baudRate"], 115200)
        self.assertEqual(uno["flashingConfig"]["pageSize"], 128)
        self.assertIn("uno", uno["aliases"])

        # 2. Arduino Nano
        self.assertIn("arduino-nano", board_map)
        nano = board_map["arduino-nano"]
        self.assertEqual(nano["fqbn"], "arduino:avr:nano:cpu=atmega328")
        self.assertEqual(nano["flashingConfig"]["pageSize"], 128)

        # 3. Arduino Mega 2560
        self.assertIn("arduino-mega", board_map)
        mega = board_map["arduino-mega"]
        self.assertEqual(mega["fqbn"], "arduino:avr:mega:cpu=atmega2560")
        self.assertEqual(mega["flashingProtocol"], "stk500v2")
        self.assertEqual(mega["flashingConfig"]["pageSize"], 256)

        # 4. NodeMCU ESP8266
        self.assertIn("esp8266", board_map)
        esp8266 = board_map["esp8266"]
        self.assertEqual(esp8266["fqbn"], "esp8266:esp8266:nodemcuv2")
        self.assertEqual(esp8266["binaryType"], "bin")
        self.assertEqual(esp8266["flashingProtocol"], "esptool")
        self.assertEqual(esp8266["flashingConfig"]["flashOffset"], "0x00000")

        # 5. ESP32 Dev Module
        self.assertIn("esp32", board_map)
        esp32 = board_map["esp32"]
        self.assertEqual(esp32["fqbn"], "esp32:esp32:esp32")
        self.assertEqual(esp32["binaryType"], "bin")
        self.assertEqual(esp32["flashingProtocol"], "esptool")
        self.assertEqual(esp32["flashingConfig"]["flashOffset"], "0x10000")
        self.assertEqual(esp32["flashingConfig"]["baudRate"], 460800)

    def test_board_alias_resolution(self):
        """Test resolve_board logic for various aliases and fallback"""
        self.assertEqual(resolve_board("uno").id, "arduino-uno")
        self.assertEqual(resolve_board("arduino").id, "arduino-uno")
        self.assertEqual(resolve_board("ARDUINO-UNO").id, "arduino-uno")
        self.assertEqual(resolve_board("arduino:avr:uno").id, "arduino-uno")

        self.assertEqual(resolve_board("nano").id, "arduino-nano")
        self.assertEqual(resolve_board("arduino-nano").id, "arduino-nano")

        self.assertEqual(resolve_board("mega").id, "arduino-mega")
        self.assertEqual(resolve_board("mega2560").id, "arduino-mega")

        self.assertEqual(resolve_board("nodemcu").id, "esp8266")
        self.assertEqual(resolve_board("esp8266").id, "esp8266")
        self.assertEqual(resolve_board("esp8266-nodemcu").id, "esp8266")

        self.assertEqual(resolve_board("esp32").id, "esp32")
        self.assertEqual(resolve_board("esp32-wroom").id, "esp32")
        self.assertEqual(resolve_board("esp32-devkit").id, "esp32")

        # Fallback behavior when allow_fallback=True
        self.assertEqual(resolve_board(None).id, "arduino-uno")
        self.assertEqual(resolve_board("").id, "arduino-uno")
        self.assertEqual(resolve_board("unknown-board", allow_fallback=True).id, "arduino-uno")

        # Strict behavior when allow_fallback=False
        self.assertIsNone(resolve_board("unknown-board", allow_fallback=False))
        self.assertIsNone(resolve_board("raspberry-pi", allow_fallback=False))


if __name__ == "__main__":
    unittest.main()
