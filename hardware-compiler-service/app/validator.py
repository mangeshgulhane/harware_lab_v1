"""
Raspberry Pi Python Code Validator & Static Analyzer
"""

import ast
from typing import List
from .models import PythonValidateResponse, PythonValidationError


class RaspberryPiSafetyVisitor(ast.NodeVisitor):
    """Inspects AST for physical computing pitfalls on Raspberry Pi."""
    def __init__(self):
        self.warnings: List[str] = []
        self.uses_rpi_gpio = False
        self.calls_gpio_cleanup = False

    def visit_Import(self, node):
        for alias in node.names:
            if "RPi.GPIO" in alias.name:
                self.uses_rpi_gpio = True
        self.generic_visit(node)

    def visit_ImportFrom(self, node):
        if node.module and "RPi.GPIO" in node.module:
            self.uses_rpi_gpio = True
        self.generic_visit(node)

    def visit_Call(self, node):
        # Detect GPIO.cleanup()
        if isinstance(node.func, ast.Attribute) and node.func.attr == "cleanup":
            self.calls_gpio_cleanup = True
        self.generic_visit(node)

    def visit_While(self, node):
        # Check for while True: without sleep call
        is_infinite = False
        if isinstance(node.test, ast.Constant) and bool(node.test.value):
            is_infinite = True
        elif isinstance(node.test, ast.NameConstant) and node.test.value is True: # Python <3.8 compat
            is_infinite = True

        if is_infinite:
            has_sleep = any(
                isinstance(sub, ast.Call) and (
                    (isinstance(sub.func, ast.Attribute) and sub.func.attr == "sleep") or
                    (isinstance(sub.func, ast.Name) and sub.func.id == "sleep")
                )
                for sub in ast.walk(node)
            )
            if not has_sleep:
                line_no = getattr(node, "lineno", "?")
                self.warnings.append(
                    f"Line {line_no}: Infinite while loop detected without time.sleep(). "
                    "This may pin the Raspberry Pi CPU at 100%."
                )

        self.generic_visit(node)


def validate_python_code(code: str, filename: str = "main.py") -> PythonValidateResponse:
    """
    Perform syntax, bytecode compilation, and static safety analysis on Python code
    destined for a Raspberry Pi.
    """
    if not code or not code.strip():
        return PythonValidateResponse(
            valid=False,
            board="raspberry-pi",
            errors=[
                PythonValidationError(
                    line=1,
                    column=1,
                    message="Python script is empty.",
                    errorType="EmptyScriptError"
                )
            ],
            warnings=[],
            message="Script cannot be empty."
        )

    try:
        # Parse Abstract Syntax Tree
        parsed_ast = ast.parse(code, filename=filename)
        
        # Verify compile bytecode
        compile(code, filename, "exec")

        # Static analysis for physical computing safety
        visitor = RaspberryPiSafetyVisitor()
        visitor.visit(parsed_ast)

        if visitor.uses_rpi_gpio and not visitor.calls_gpio_cleanup:
            visitor.warnings.append(
                "Script utilizes RPi.GPIO but does not appear to call GPIO.cleanup(). "
                "Consider calling GPIO.cleanup() at exit to safely de-energize GPIO pins."
            )

        return PythonValidateResponse(
            valid=True,
            board="raspberry-pi",
            errors=[],
            warnings=visitor.warnings,
            message="Python syntax validation passed successfully."
        )

    except SyntaxError as e:
        error_detail = PythonValidationError(
            line=e.lineno,
            column=e.offset,
            message=f"{e.msg} (line {e.lineno})",
            errorType=type(e).__name__
        )
        return PythonValidateResponse(
            valid=False,
            board="raspberry-pi",
            errors=[error_detail],
            warnings=[],
            message=f"Syntax error at line {e.lineno}: {e.msg}"
        )
    except Exception as e:
        error_detail = PythonValidationError(
            line=None,
            column=None,
            message=str(e),
            errorType=type(e).__name__
        )
        return PythonValidateResponse(
            valid=False,
            board="raspberry-pi",
            errors=[error_detail],
            warnings=[],
            message=f"Validation error: {str(e)}"
        )
