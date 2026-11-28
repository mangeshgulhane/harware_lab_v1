"""
Tests for Raspberry Pi Python Validation Endpoint:
- POST /api/v1/validate/raspberry-pi
- Valid Python code, syntax errors, indentation errors, safety warnings, and empty payloads
"""

import unittest
from starlette.testclient import TestClient

from tests.sandbox_compat import apply_sandbox_asyncio_patch
apply_sandbox_asyncio_patch()

from app.main import app
from app.validator import validate_python_code


class TestValidateRaspberryPiEndpoint(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.endpoint = "/api/v1/validate/raspberry-pi"

    def test_validate_simple_valid_python(self):
        """POST /api/v1/validate/raspberry-pi with simple valid Python code"""
        payload = {
            "code": "print('Hello Raspberry Pi from Hardware Lab!')\n",
            "filename": "main.py"
        }
        response = self.client.post(self.endpoint, json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data["valid"])
        self.assertEqual(data["board"], "raspberry-pi")
        self.assertEqual(len(data["errors"]), 0)
        self.assertIn("successfully", data["message"].lower())

    def test_validate_complex_valid_python(self):
        """POST /api/v1/validate/raspberry-pi with complex multi-function / class Python script"""
        complex_code = """
import time
import math

class SensorReader:
    def __init__(self, pin: int):
        self.pin = pin
        self.readings = []

    def read_value(self) -> float:
        val = math.sin(time.time()) * 100.0
        self.readings.append(val)
        return val

def run_loop():
    sensor = SensorReader(4)
    for _ in range(5):
        v = sensor.read_value()
        print(f"Reading: {v:.2f}")

if __name__ == "__main__":
    run_loop()
"""
        payload = {"code": complex_code, "filename": "sensor_reader.py"}
        response = self.client.post(self.endpoint, json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data["valid"])
        self.assertEqual(len(data["errors"]), 0)

    def test_validate_syntax_error(self):
        """POST /api/v1/validate/raspberry-pi with invalid syntax reports line and column"""
        invalid_code = "def invalid_function(\n    print('Missing closing parenthesis')\n"
        payload = {"code": invalid_code, "filename": "bad_syntax.py"}
        response = self.client.post(self.endpoint, json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertFalse(data["valid"])
        self.assertEqual(data["board"], "raspberry-pi")
        self.assertGreaterEqual(len(data["errors"]), 1)
        
        err = data["errors"][0]
        self.assertIsNotNone(err["line"])
        self.assertEqual(err["errorType"], "SyntaxError")
        self.assertIn("Syntax error", data["message"])

    def test_validate_indentation_error(self):
        """POST /api/v1/validate/raspberry-pi with IndentationError"""
        indent_error_code = (
            "def my_func():\n"
            "print('Not indented inside function!')\n"
        )
        payload = {"code": indent_error_code}
        response = self.client.post(self.endpoint, json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertFalse(data["valid"])
        self.assertGreaterEqual(len(data["errors"]), 1)
        
        err = data["errors"][0]
        self.assertEqual(err["errorType"], "IndentationError")
        self.assertEqual(err["line"], 2)

    def test_validate_empty_string(self):
        """POST /api/v1/validate/raspberry-pi with empty string code"""
        payload = {"code": ""}
        response = self.client.post(self.endpoint, json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertFalse(data["valid"])
        self.assertEqual(len(data["errors"]), 1)
        self.assertEqual(data["errors"][0]["errorType"], "EmptyScriptError")
        self.assertEqual(data["errors"][0]["message"], "Python script is empty.")
        self.assertIn("empty", data["message"].lower())

    def test_validate_whitespace_only(self):
        """POST /api/v1/validate/raspberry-pi with whitespace-only payload"""
        payload = {"code": "   \n\t  \n  "}
        response = self.client.post(self.endpoint, json=payload)
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertFalse(data["valid"])
        self.assertEqual(data["errors"][0]["errorType"], "EmptyScriptError")

    def test_validate_infinite_loop_warning(self):
        """POST /api/v1/validate/raspberry-pi warns about while True without time.sleep"""
        code = "while True:\n    x = 1\n"
        response = self.client.post(self.endpoint, json={"code": code})
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data["valid"])
        self.assertGreaterEqual(len(data.get("warnings", [])), 1)
        self.assertTrue(any("time.sleep" in w for w in data["warnings"]))

    def test_validate_gpio_cleanup_warning(self):
        """POST /api/v1/validate/raspberry-pi warns if RPi.GPIO is used without cleanup"""
        code = "import RPi.GPIO as GPIO\nGPIO.setmode(GPIO.BCM)\nGPIO.setup(18, GPIO.OUT)\n"
        response = self.client.post(self.endpoint, json={"code": code})
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data["valid"])
        self.assertTrue(any("GPIO.cleanup" in w for w in data.get("warnings", [])))

    def test_validate_gpio_with_cleanup_no_cleanup_warning(self):
        """POST /api/v1/validate/raspberry-pi passes without cleanup warning when cleanup is called"""
        code = (
            "import RPi.GPIO as GPIO\n"
            "GPIO.setmode(GPIO.BCM)\n"
            "GPIO.setup(18, GPIO.OUT)\n"
            "try:\n"
            "    GPIO.output(18, True)\n"
            "finally:\n"
            "    GPIO.cleanup()\n"
        )
        response = self.client.post(self.endpoint, json={"code": code})
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data["valid"])
        self.assertFalse(any("GPIO.cleanup" in w for w in data.get("warnings", [])))

    def test_validate_missing_code_field(self):
        """POST /api/v1/validate/raspberry-pi without code field returns HTTP 422"""
        response = self.client.post(self.endpoint, json={"filename": "empty.py"})
        self.assertEqual(response.status_code, 422)

    def test_validate_empty_body(self):
        """POST /api/v1/validate/raspberry-pi with empty JSON body returns HTTP 422"""
        response = self.client.post(self.endpoint, json={})
        self.assertEqual(response.status_code, 422)

    def test_unit_validate_python_code_directly(self):
        """Direct unit test of validate_python_code function"""
        res_pass = validate_python_code("x = 42\ny = x * 2")
        self.assertTrue(res_pass.valid)
        self.assertEqual(len(res_pass.errors), 0)

        res_fail = validate_python_code("def broken(:\n  pass")
        self.assertFalse(res_fail.valid)
        self.assertEqual(res_fail.errors[0].errorType, "SyntaxError")


if __name__ == "__main__":
    unittest.main()
