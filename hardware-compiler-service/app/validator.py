"""
Raspberry Pi Python Code Validator & Static Analyzer
"""

import ast
from .models import PythonValidateResponse, PythonValidationError


def validate_python_code(code: str, filename: str = "main.py") -> PythonValidateResponse:
    """
    Perform syntax and static structural analysis on Python code destined for a Raspberry Pi.
    Catches SyntaxError and IndentationError with exact line and column numbers.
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
            message="Script cannot be empty."
        )

    try:
        # Parse Abstract Syntax Tree
        ast.parse(code, filename=filename)
        
        # Verify compile bytecode
        compile(code, filename, "exec")

        return PythonValidateResponse(
            valid=True,
            board="raspberry-pi",
            errors=[],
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
            message=f"Validation error: {str(e)}"
        )
