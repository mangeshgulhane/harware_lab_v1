"""
Hardware Lab Compiler Service - Automated Test Runner
Executes all unit and integration test suites and outputs a detailed summary report.
"""

import os
import sys
import time
import unittest

# Ensure the hardware-compiler-service directory is on sys.path
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

# Apply sandbox compatibility patch before any asyncio or testclient imports
from tests.sandbox_compat import apply_sandbox_asyncio_patch
apply_sandbox_asyncio_patch()


def run_all_tests():
    """Discover and execute all test suites with detailed reporting"""
    print("=" * 80)
    print("  HARDWARE COMPILER SERVICE - AUTOMATED TEST SUITE")
    print("=" * 80)
    print(f"Python: {sys.executable} ({sys.version.split()[0]})")
    print(f"Platform: {sys.platform}")
    print(f"Workspace: {BASE_DIR}")
    print("-" * 80)

    loader = unittest.TestLoader()
    start_dir = os.path.join(BASE_DIR, "tests")
    suite = loader.discover(start_dir=start_dir, pattern="test_*.py", top_level_dir=BASE_DIR)

    start_time = time.perf_counter()
    runner = unittest.TextTestRunner(verbosity=2)
    result = runner.run(suite)
    elapsed = time.perf_counter() - start_time

    print("\n" + "=" * 80)
    print("  TEST EXECUTION SUMMARY REPORT")
    print("=" * 80)
    print(f"  Total Tests Run : {result.testsRun}")
    print(f"  Passed          : {result.testsRun - len(result.failures) - len(result.errors)}")
    print(f"  Failures        : {len(result.failures)}")
    print(f"  Errors          : {len(result.errors)}")
    print(f"  Skipped         : {len(result.skipped)}")
    print(f"  Total Duration  : {elapsed:.3f} seconds")
    print("-" * 80)

    if result.wasSuccessful():
        print("  RESULT: >>> ALL TESTS PASSED SUCCESSFULLY! <<<")
        print("=" * 80)
        return 0
    else:
        print("  RESULT: >>> TEST FAILURES OR ERRORS DETECTED! <<<")
        print("=" * 80)
        return 1


if __name__ == "__main__":
    sys.exit(run_all_tests())
