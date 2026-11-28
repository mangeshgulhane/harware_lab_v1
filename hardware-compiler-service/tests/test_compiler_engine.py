"""
Direct Unit Tests for Compilation Engine, Memory Diagnostics, and GCC Parser:
- app.compiler.parse_compiler_errors
- app.compiler.parse_memory_usage
- app.compiler.compile_sketch
"""

import os
import unittest
import asyncio
from unittest.mock import patch

from tests.sandbox_compat import (
    apply_sandbox_asyncio_patch,
    make_mock_compiler_success,
    make_mock_arduino_not_installed,
    make_mock_compiler_syntax_error,
    make_mock_compiler_timeout,
)
apply_sandbox_asyncio_patch()

from app.compiler import parse_compiler_errors, parse_memory_usage, compile_sketch
from app.config import SUPPORTED_BOARDS


class TestCompilerEngine(unittest.TestCase):

    def test_parse_gcc_errors_standard_format(self):
        """Test GCC parser with standard line:col: error message"""
        raw = "C:\\tmp\\sketch_123\\sketch_123.ino:42:10: error: expected ';' before '}' token"
        errors = parse_compiler_errors(raw)
        self.assertEqual(len(errors), 1)
        self.assertEqual(errors[0].line, 42)
        self.assertEqual(errors[0].column, 10)
        self.assertIn("Error: expected ';' before '}' token", errors[0].message)

    def test_parse_gcc_errors_without_column(self):
        """Test GCC parser when column number is absent"""
        raw = "/home/user/sketch/sketch.ino:15: error: 'setup' was not declared"
        errors = parse_compiler_errors(raw)
        self.assertEqual(len(errors), 1)
        self.assertEqual(errors[0].line, 15)
        self.assertIsNone(errors[0].column)
        self.assertIn("'setup' was not declared", errors[0].message)

    def test_parse_gcc_warnings_and_fatal_errors(self):
        """Test GCC parser handles warnings and fatal errors appropriately"""
        raw = (
            "sketch.ino:5:2: warning: unused variable 'unusedVar' [-Wunused-variable]\n"
            "sketch.ino:9:1: fatal error: SPI.h: No such file or directory\n"
        )
        errors = parse_compiler_errors(raw)
        self.assertEqual(len(errors), 2)
        self.assertEqual(errors[0].line, 5)
        self.assertIn("Warning", errors[0].message)
        self.assertEqual(errors[1].line, 9)
        self.assertIn("Fatal error", errors[1].message)

    def test_parse_gcc_errors_fallback_unstructured(self):
        """Fallback to parsing lines containing error: or fatal: when regex doesn't match"""
        raw = (
            "avr-gcc: error: unrecognized command-line option '-mavr6'\n"
            "collect2: fatal: ld returned 1 exit status\n"
        )
        errors = parse_compiler_errors(raw)
        self.assertEqual(len(errors), 2)
        self.assertIsNone(errors[0].line)
        self.assertIn("unrecognized command-line option", errors[0].message)
        self.assertIn("ld returned 1 exit status", errors[1].message)

    def test_parse_gcc_errors_clean_output(self):
        """Empty or successful output returns empty list"""
        errors = parse_compiler_errors("Sketch uses 1024 bytes\n")
        self.assertEqual(len(errors), 0)

    def test_parse_memory_usage_standard_output(self):
        """Test parsing of flash and RAM usage from compiler console output"""
        output = (
            "Sketch uses 4448 bytes (13%) of program storage space. Maximum is 32256 bytes.\n"
            "Global variables use 280 bytes (13%) of dynamic memory, leaving 1768 bytes for local variables. Maximum is 2048 bytes."
        )
        mem = parse_memory_usage(output)
        self.assertIsNotNone(mem)
        self.assertEqual(mem.flashBytes, 4448)
        self.assertEqual(mem.flashMaxBytes, 32256)
        self.assertEqual(mem.flashPercentage, 13.0)
        self.assertEqual(mem.ramBytes, 280)
        self.assertEqual(mem.ramMaxBytes, 2048)
        self.assertEqual(mem.ramPercentage, 13.0)

    def test_parse_memory_usage_none_when_absent(self):
        """Returns None when compiler output has no memory size line"""
        mem = parse_memory_usage("compilation failed with error: foo.h missing")
        self.assertIsNone(mem)

    def test_compile_sketch_direct_async_success(self):
        """Direct async call to compile_sketch returns valid CompileResponse"""
        board = SUPPORTED_BOARDS["arduino-uno"]
        code = "void setup() {} void loop() {}"
        
        with patch("app.compiler.subprocess.run", side_effect=make_mock_compiler_success(b":HEX")):
            response = asyncio.run(compile_sketch(code, board))
            self.assertTrue(response.success)
            self.assertEqual(response.board, "arduino-uno")
            self.assertEqual(response.binaryType, "hex")
            self.assertIsNotNone(response.binaryData)
            self.assertIsNotNone(response.flashingConfig)
            self.assertEqual(response.flashingConfig.protocol, "stk500v1")

    def test_compile_sketch_direct_async_timeout(self):
        """Direct async call to compile_sketch with timeout returns CompileResponse with error"""
        board = SUPPORTED_BOARDS["esp8266"]
        code = "void setup() {} void loop() {}"
        
        with patch("app.compiler.subprocess.run", side_effect=make_mock_compiler_timeout(20)):
            response = asyncio.run(compile_sketch(code, board))
            self.assertFalse(response.success)
            self.assertEqual(response.board, "esp8266")
            self.assertEqual(len(response.errors), 1)
            self.assertIn("timed out", response.errors[0].message)


if __name__ == "__main__":
    unittest.main()
