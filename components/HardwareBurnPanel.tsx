import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  DEFAULT_TARGET_DEVICES,
  fetchSupportedDevices,
  compileCodeForBoard,
  validateRaspberryPiCode,
  type CompilerBoardInfo,
  type CompileResponse,
  type PythonValidateResponse,
} from '../services/hardwareCompilerService';
import {
  isWebSerialSupported,
  getAuthorizedSerialPorts,
  requestSerialPort,
  buildPortEntry,
  base64ToBytes,
  base64ToText,
  flashArduinoStk500v1,
  flashEspRom,
  uploadPythonOverSerialRepl,
  downloadPayloadFile,
  type PortEntry,
  type WebSerialPort,
} from '../utils/webSerialFlasher';

interface HardwareBurnPanelProps {
  code: string;
  filename?: string;
  language: 'Python' | 'C++';
  boardId?: string;
}

type BurnPhase =
  | 'idle'
  | 'compiling'
  | 'validating'
  | 'flashing'
  | 'success'
  | 'error';

function getDefaultDeviceId(language: 'Python' | 'C++', boardId?: string): string {
  if (language === 'Python' || boardId === 'raspberry-pi') {
    return 'raspberry-pi';
  }
  if (boardId) {
    const lower = boardId.toLowerCase();
    if (lower.includes('esp32')) return 'esp32';
    if (lower.includes('esp8266') || lower.includes('nodemcu')) return 'esp8266';
    if (lower.includes('mega')) return 'arduino-mega';
    if (lower.includes('nano')) return 'arduino-nano';
  }
  return 'arduino-uno';
}

const HardwareBurnPanel: React.FC<HardwareBurnPanelProps> = ({
  code,
  filename = 'sketch.ino',
  language,
  boardId,
}) => {
  const [devices, setDevices] = useState<CompilerBoardInfo[]>(DEFAULT_TARGET_DEVICES);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>(() =>
    getDefaultDeviceId(language, boardId)
  );
  const [userManuallySelectedDevice, setUserManuallySelectedDevice] = useState(false);

  const [ports, setPorts] = useState<PortEntry[]>([]);
  const [selectedPortId, setSelectedPortId] = useState<string>('');
  const [isDetectingPorts, setIsDetectingPorts] = useState(false);

  const [phase, setPhase] = useState<BurnPhase>('idle');
  const [progress, setProgress] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [flashLogs, setFlashLogs] = useState<string[]>([]);
  const [compileResult, setCompileResult] = useState<CompileResponse | null>(null);
  const [piValidationResult, setPiValidationResult] = useState<PythonValidateResponse | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [sshCopied, setSshCopied] = useState(false);

  const appendLog = useCallback((msg: string) => {
    setFlashLogs((prev) => {
      if (prev[prev.length - 1] === msg) return prev;
      return [...prev, msg];
    });
  }, []);

  const webSerialSupported = useMemo(() => isWebSerialSupported(), []);

  // Sync default target device when lab board / language changes (unless user overrode it)
  useEffect(() => {
    if (!userManuallySelectedDevice) {
      setSelectedDeviceId(getDefaultDeviceId(language, boardId));
    }
  }, [language, boardId, userManuallySelectedDevice]);

  // Load supported devices from Cloud Run /api/v1/boards
  useEffect(() => {
    let mounted = true;
    fetchSupportedDevices().then((list) => {
      if (mounted && list.length > 0) {
        setDevices(list);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const applyAutoDeviceMatch = useCallback(
    (entry: PortEntry | undefined) => {
      if (!entry || entry.detected.suggestedBoardIds.length === 0) return;
      const candidateId = entry.detected.suggestedBoardIds[0];
      const candidateIsPython = candidateId === 'raspberry-pi';
      const labIsPython = language === 'Python';
      // Never auto-switch across incompatible languages (Python vs C++)
      if (candidateIsPython !== labIsPython) return;

      if (entry.detected.confidence === 'exact' || !userManuallySelectedDevice) {
        setSelectedDeviceId(candidateId);
      }
    },
    [userManuallySelectedDevice, language]
  );

  // Refresh already-authorized USB serial ports
  const refreshAuthorizedPorts = useCallback(async () => {
    if (!webSerialSupported) return;
    setIsDetectingPorts(true);
    try {
      const authorized = await getAuthorizedSerialPorts();
      setPorts(authorized);
      if (authorized.length > 0) {
        setSelectedPortId((prev) => {
          const exists = authorized.some((p) => p.id === prev);
          const chosen = exists ? authorized.find((p) => p.id === prev)! : authorized[0];
          applyAutoDeviceMatch(chosen);
          return chosen.id;
        });
      } else {
        setSelectedPortId('');
      }
    } catch (err) {
      console.warn('Could not enumerate authorized serial ports:', err);
    } finally {
      setIsDetectingPorts(false);
    }
  }, [webSerialSupported, applyAutoDeviceMatch]);

  // Auto-detect previously connected ports on mount + listen for USB plug/unplug
  useEffect(() => {
    refreshAuthorizedPorts();
    if (!webSerialSupported) return;
    const serial = (navigator as Navigator & { serial?: EventTarget }).serial;
    if (!serial?.addEventListener) return;

    const handlePortChange = () => {
      refreshAuthorizedPorts();
    };
    serial.addEventListener('connect', handlePortChange);
    serial.addEventListener('disconnect', handlePortChange);
    return () => {
      serial.removeEventListener?.('connect', handlePortChange);
      serial.removeEventListener?.('disconnect', handlePortChange);
    };
  }, [webSerialSupported, refreshAuthorizedPorts]);

  const selectedPortEntry = useMemo(
    () => ports.find((p) => p.id === selectedPortId),
    [ports, selectedPortId]
  );

  const selectedDevice = useMemo(
    () => devices.find((d) => d.id === selectedDeviceId) || devices[0],
    [devices, selectedDeviceId]
  );

  const handleSelectPortViaPicker = async (): Promise<WebSerialPort | null> => {
    try {
      setIsDetectingPorts(true);
      const pickedPort = await requestSerialPort();
      const authorized = await getAuthorizedSerialPorts();
      const matchedIndex = authorized.findIndex((entry) => entry.port === pickedPort);

      let updatedPorts = authorized;
      let targetEntry: PortEntry;
      if (matchedIndex !== -1) {
        targetEntry = authorized[matchedIndex];
      } else {
        targetEntry = buildPortEntry(pickedPort, authorized.length);
        updatedPorts = [...authorized, targetEntry];
      }

      setPorts(updatedPorts);
      setSelectedPortId(targetEntry.id);
      applyAutoDeviceMatch(targetEntry);
      setStatusMessage(`Connected to ${targetEntry.detected.chipOrBoardName}`);
      if (phase === 'error') setPhase('idle');
      return pickedPort;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'NotFoundError') {
        // User closed picker dialog without choosing a port
        return null;
      }
      setPhase('error');
      setStatusMessage(
        err instanceof Error ? err.message : 'Failed to access serial COM port.'
      );
      return null;
    } finally {
      setIsDetectingPorts(false);
    }
  };

  const handlePortDropdownChange = (portId: string) => {
    setSelectedPortId(portId);
    const entry = ports.find((p) => p.id === portId);
    applyAutoDeviceMatch(entry);
  };

  const handleDeviceChange = (deviceId: string) => {
    setUserManuallySelectedDevice(true);
    setSelectedDeviceId(deviceId);
    setCompileResult(null);
    setPiValidationResult(null);
    setPhase('idle');
    setStatusMessage('');
  };

  const handleBurnToHardware = async (compileOnly = false) => {
    if (!code || !code.trim()) {
      setPhase('error');
      setStatusMessage('No code found in the editor to burn.');
      return;
    }

    setCompileResult(null);
    setPiValidationResult(null);
    setFlashLogs([]);
    setProgress(0);

    const looksLikePython =
      /^\s*(import\s+RPi\.GPIO|from\s+RPi|def\s+\w+\s*\(|while\s+True\s*:)/m.test(code);
    const looksLikeCpp =
      /^\s*(#include\s+<|void\s+setup\s*\(|void\s+loop\s*\()/m.test(code);

    if (selectedDeviceId !== 'raspberry-pi' && looksLikePython && !looksLikeCpp) {
      setPhase('error');
      setStatusMessage(
        'Language mismatch: The editor contains Python code, but Target Device is set to a C++ board. Switch Target Device to "Raspberry Pi 4 B (Python)".'
      );
      return;
    }
    if (selectedDeviceId === 'raspberry-pi' && looksLikeCpp && !looksLikePython) {
      setPhase('error');
      setStatusMessage(
        'Language mismatch: The editor contains C++/Arduino code, but Target Device is set to Raspberry Pi (Python). Switch Target Device to Arduino / ESP.'
      );
      return;
    }

    // ------------------------------------------------------------------------
    // BRANCH A: RASPBERRY PI (Python AST Validation + Serial REPL / SSH / DL)
    // ------------------------------------------------------------------------
    if (selectedDeviceId === 'raspberry-pi') {
      try {
        setPhase('validating');
        setProgress(25);
        setStatusMessage('Validating Python script via Cloud Compiler...');

        const validation = await validateRaspberryPiCode(
          code,
          filename.endsWith('.py') ? filename : 'main.py'
        );
        setPiValidationResult(validation);

        if (!validation.valid) {
          setPhase('error');
          setProgress(0);
          setStatusMessage(validation.message || 'Python syntax validation failed.');
          setShowDetails(true);
          return;
        }

        // If user connected a serial port and didn't request validate-only, stream over Serial REPL
        if (!compileOnly && selectedPortEntry) {
          setPhase('flashing');
          await uploadPythonOverSerialRepl(
            selectedPortEntry.port,
            code,
            115200,
            (pct, msg) => {
              setProgress(pct);
              setStatusMessage(msg);
              appendLog(msg);
            }
          );
          setPhase('success');
          setStatusMessage('Validated & executed script over Serial REPL!');
        } else {
          setPhase('success');
          setProgress(100);
          setStatusMessage(
            validation.warnings.length > 0
              ? `Python validation passed with ${validation.warnings.length} safety warning(s). Ready to deploy to Raspberry Pi.`
              : 'Python validation passed! Ready to download or copy SSH command to Raspberry Pi.'
          );
        }
      } catch (err) {
        setPhase('error');
        setProgress(0);
        setStatusMessage(
          err instanceof Error ? err.message : 'Failed to validate Raspberry Pi script.'
        );
      }
      return;
    }

    // ------------------------------------------------------------------------
    // BRANCH B: ARDUINO / ESP8266 / ESP32 (Cloud Compile + Web Serial Burn)
    // ------------------------------------------------------------------------
    let activePort: WebSerialPort | null = selectedPortEntry?.port || null;

    // Prompt user for COM port upfront if burning directly and none is selected yet
    if (!compileOnly && webSerialSupported && !activePort) {
      setStatusMessage('Select your USB COM port in the browser dialog...');
      activePort = await handleSelectPortViaPicker();
      if (!activePort) {
        setPhase('idle');
        setStatusMessage('Port selection cancelled. Choose a COM port or click "Compile Only".');
        return;
      }
    }

    try {
      setPhase('compiling');
      setProgress(15);
      const compilingMsg = `Compiling for ${selectedDevice.name} on Cloud Run...`;
      setStatusMessage(compilingMsg);
      appendLog(compilingMsg);

      const compiled = await compileCodeForBoard(selectedDeviceId, code);
      setCompileResult(compiled);

      if (!compiled.success || !compiled.binaryData) {
        setPhase('error');
        setProgress(0);
        setStatusMessage(compiled.message || 'Compilation failed. Check errors below.');
        setShowDetails(true);
        return;
      }

      appendLog(
        `Compiled ${compiled.filename || selectedDevice.binaryType} (${compiled.binarySize ?? '?'} bytes) in ${compiled.compileTimeMs.toFixed(0)}ms.`
      );

      if (compileOnly) {
        setPhase('success');
        setProgress(100);
        setStatusMessage(
          `Compiled cleanly in ${compiled.compileTimeMs.toFixed(0)}ms! Ready to burn or download .${compiled.binaryType}.`
        );
        return;
      }

      if (!webSerialSupported || !activePort) {
        setPhase('success');
        setProgress(100);
        setStatusMessage(
          `Compiled cleanly! Web Serial is unavailable in this browser—download the .${compiled.binaryType} file below.`
        );
        return;
      }

      const protocol =
        compiled.flashingConfig?.protocol || selectedDevice.flashingProtocol;

      setPhase('flashing');
      if (protocol === 'stk500v1') {
        const hexText = base64ToText(compiled.binaryData);
        await flashArduinoStk500v1(
          activePort,
          hexText,
          {
            baudRate: compiled.flashingConfig?.baudRate || 115200,
            pageSize: compiled.flashingConfig?.pageSize || 128,
          },
          (pct, msg) => {
            setProgress(pct);
            setStatusMessage(msg);
            appendLog(msg);
          }
        );
        setPhase('success');
        setStatusMessage(`Burn complete! Firmware is now running on ${selectedDevice.name}.`);
      } else if (protocol === 'esptool') {
        const binBytes = base64ToBytes(compiled.binaryData);
        await flashEspRom(
          activePort,
          binBytes,
          {
            boardId: compiled.board,
            flashOffset: compiled.flashingConfig?.flashOffset,
          },
          (pct, msg) => {
            setProgress(pct);
            setStatusMessage(msg);
            appendLog(msg);
          }
        );
        setPhase('success');
        setStatusMessage(`Burn complete! Firmware flashed to ${selectedDevice.name}.`);
      } else {
        // e.g. stk500v2 (Arduino Mega 2560) - offer download
        const rawBytes = base64ToBytes(compiled.binaryData);
        downloadPayloadFile(
          rawBytes,
          compiled.filename || `firmware.${compiled.binaryType}`
        );
        setPhase('success');
        setProgress(100);
        setStatusMessage(
          `Compiled .${compiled.binaryType} downloaded! (${protocol} direct browser flashing is not supported for Mega 2560).`
        );
      }
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Hardware burn failed.';
      appendLog(`ERROR: ${errMsg}`);
      setPhase('error');
      setProgress(0);
      setStatusMessage(errMsg);
      setShowDetails(true);
    }
  };

  const handleDownloadBinary = () => {
    if (selectedDeviceId === 'raspberry-pi') {
      const targetName = filename.endsWith('.py') ? filename : 'main.py';
      downloadPayloadFile(code, targetName, 'text/x-python');
      return;
    }
    if (!compileResult?.binaryData) return;
    const bytes = base64ToBytes(compileResult.binaryData);
    downloadPayloadFile(
      bytes,
      compileResult.filename || `firmware.${compileResult.binaryType}`
    );
  };

  const handleCopyPiSshCommand = () => {
    const safeFilename = filename.endsWith('.py') ? filename : 'main.py';
    const cmd = `cat << 'EOF' > ${safeFilename}\n${code}\nEOF\npython3 ${safeFilename}`;
    navigator.clipboard.writeText(cmd);
    setSshCopied(true);
    setTimeout(() => setSshCopied(false), 2000);
  };

  const isBusy = phase === 'compiling' || phase === 'validating' || phase === 'flashing';

  // Suggest switching device if detected USB chip differs from current selection
  const detectedMismatchSuggestion = useMemo(() => {
    if (!selectedPortEntry) return null;
    const { suggestedBoardIds, chipOrBoardName } = selectedPortEntry.detected;
    if (suggestedBoardIds.length === 0) return null;
    if (suggestedBoardIds.includes(selectedDeviceId)) return null;
    const suggestedBoard = devices.find((d) => d.id === suggestedBoardIds[0]);
    if (!suggestedBoard) return null;
    return {
      chipOrBoardName,
      suggestedBoard,
    };
  }, [selectedPortEntry, selectedDeviceId, devices]);

  return (
    <div className="mt-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white/80 dark:bg-gray-900/70 p-3 shadow-sm">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-cyan-500/15 text-cyan-600 dark:text-cyan-400">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.8}
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z"
              />
            </svg>
          </span>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-gray-800 dark:text-gray-200">
              Burn to Hardware
            </h4>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">
              Direct USB flashing via Cloud Compiler
            </p>
          </div>
        </div>

        {/* Connected Hardware Badge */}
        {selectedPortEntry ? (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-300/60 dark:border-emerald-700/60">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            {selectedPortEntry.detected.chipOrBoardName}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-gray-200 text-gray-600 dark:bg-gray-800 dark:text-gray-400">
            <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
            No Port Connected
          </span>
        )}
      </div>

      {/* Device & COM Port Selectors */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2.5">
        {/* Target Device Dropdown */}
        <div>
          <label
            htmlFor="burn-target-device"
            className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1"
          >
            Target Device
          </label>
          <select
            id="burn-target-device"
            value={selectedDeviceId}
            onChange={(e) => handleDeviceChange(e.target.value)}
            disabled={isBusy}
            className="w-full px-2.5 py-1.5 text-xs rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:opacity-60"
          >
            {devices.map((dev) => (
              <option key={dev.id} value={dev.id}>
                {dev.name} ({dev.binaryType.toUpperCase()})
              </option>
            ))}
          </select>
        </div>

        {/* COM Port Selector + Detect Button */}
        <div>
          <label
            htmlFor="burn-com-port"
            className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1"
          >
            USB / COM Port
          </label>
          <div className="flex gap-1.5">
            <select
              id="burn-com-port"
              value={selectedPortId}
              onChange={(e) => handlePortDropdownChange(e.target.value)}
              disabled={isBusy || !webSerialSupported || ports.length === 0}
              className="flex-1 min-w-0 px-2 py-1.5 text-xs rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-cyan-500 disabled:opacity-60"
            >
              {!webSerialSupported ? (
                <option value="">Web Serial unsupported</option>
              ) : ports.length === 0 ? (
                <option value="">Click Detect to select COM port</option>
              ) : (
                ports.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))
              )}
            </select>
            <button
              type="button"
              onClick={handleSelectPortViaPicker}
              disabled={isBusy || !webSerialSupported}
              title="Detect and authorize connected USB / COM Port"
              className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-cyan-600/40 bg-cyan-50 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-100 dark:hover:bg-cyan-900/50 transition-colors shrink-0 disabled:opacity-50"
            >
              {isDetectingPorts ? 'Scanning...' : 'Detect Port'}
            </button>
          </div>
        </div>
      </div>

      {/* Auto-Detected Device Mismatch Helper */}
      {detectedMismatchSuggestion && (
        <div className="mb-2.5 px-2.5 py-1.5 rounded-md bg-amber-50 dark:bg-amber-900/30 border border-amber-300 dark:border-amber-700/60 flex items-center justify-between gap-2 text-[11px] text-amber-800 dark:text-amber-200">
          <span>
            Detected <strong>{detectedMismatchSuggestion.chipOrBoardName}</strong> on USB.
          </span>
          <button
            type="button"
            onClick={() => handleDeviceChange(detectedMismatchSuggestion.suggestedBoard.id)}
            className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-500 text-white font-semibold shrink-0"
          >
            Switch to {detectedMismatchSuggestion.suggestedBoard.name}
          </button>
        </div>
      )}

      {/* Browser Compatibility Hint */}
      {!webSerialSupported && (
        <p className="mb-2 text-[11px] text-amber-600 dark:text-amber-400">
          Direct USB flashing requires Chrome, Edge, or Opera on desktop. You can still compile and download the binary file below.
        </p>
      )}

      {/* Primary Action Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => handleBurnToHardware(false)}
          disabled={isBusy || !code.trim()}
          className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-500 hover:to-teal-500 text-white shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isBusy ? (
            <>
              <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              {phase === 'compiling'
                ? 'Compiling...'
                : phase === 'validating'
                ? 'Validating...'
                : `Burning ${progress}%...`}
            </>
          ) : selectedDeviceId === 'raspberry-pi' ? (
            <>Validate & Deploy to Raspberry Pi</>
          ) : (
            <>Burn Code to {selectedDevice.name}</>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleBurnToHardware(true)}
          disabled={isBusy || !code.trim()}
          title={
            selectedDeviceId === 'raspberry-pi'
              ? 'Validate Python syntax and safety checks without serial upload'
              : 'Verify & compile code in the cloud without flashing'
          }
          className="px-3 py-2 text-xs font-medium rounded-md border border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200 transition-colors disabled:opacity-50"
        >
          {selectedDeviceId === 'raspberry-pi' ? 'Verify Syntax' : 'Verify / Compile'}
        </button>

        {(compileResult?.binaryData || selectedDeviceId === 'raspberry-pi') && (
          <button
            type="button"
            onClick={handleDownloadBinary}
            title={
              selectedDeviceId === 'raspberry-pi'
                ? 'Download Python script (.py)'
                : `Download compiled .${compileResult?.binaryType}`
            }
            className="px-2.5 py-2 text-xs font-medium rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 transition-colors"
          >
            {selectedDeviceId === 'raspberry-pi'
              ? 'Download .py'
              : `Download .${compileResult?.binaryType}`}
          </button>
        )}

        {selectedDeviceId === 'raspberry-pi' && piValidationResult?.valid && (
          <button
            type="button"
            onClick={handleCopyPiSshCommand}
            className="px-2.5 py-2 text-xs font-medium rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 transition-colors"
          >
            {sshCopied ? 'Copied SSH!' : 'Copy SSH Run Cmd'}
          </button>
        )}
      </div>

      {/* Progress Bar */}
      {(isBusy || (phase === 'success' && progress === 100)) && (
        <div className="mt-2.5 w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              phase === 'success' ? 'bg-emerald-500' : 'bg-cyan-500'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {/* Status Banner */}
      {statusMessage && (
        <div
          className={`mt-2 text-xs px-2.5 py-1.5 rounded-md flex items-center justify-between gap-2 ${
            phase === 'error'
              ? 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800'
              : phase === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
              : 'bg-cyan-50 dark:bg-cyan-900/20 text-cyan-800 dark:text-cyan-200 border border-cyan-200 dark:border-cyan-800'
          }`}
        >
          <span className="break-words">{statusMessage}</span>
          {(compileResult || piValidationResult || flashLogs.length > 0) && (
            <button
              type="button"
              onClick={() => setShowDetails((v) => !v)}
              className="text-[11px] underline shrink-0 font-medium"
            >
              {showDetails ? 'Hide Logs' : 'Details'}
            </button>
          )}
        </div>
      )}

      {/* Memory Usage Stats (Arduino / ESP) */}
      {compileResult?.success && compileResult.memoryUsage && (
        <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] text-gray-600 dark:text-gray-300">
          {compileResult.memoryUsage.flashBytes != null && (
            <div className="px-2 py-1 rounded bg-gray-100 dark:bg-gray-800">
              <span className="font-semibold">Flash:</span>{' '}
              {compileResult.memoryUsage.flashBytes.toLocaleString()} /{' '}
              {compileResult.memoryUsage.flashMaxBytes?.toLocaleString() ?? '?'} B (
              {compileResult.memoryUsage.flashPercentage ?? '?'}%)
            </div>
          )}
          {compileResult.memoryUsage.ramBytes != null && (
            <div className="px-2 py-1 rounded bg-gray-100 dark:bg-gray-800">
              <span className="font-semibold">RAM:</span>{' '}
              {compileResult.memoryUsage.ramBytes.toLocaleString()} /{' '}
              {compileResult.memoryUsage.ramMaxBytes?.toLocaleString() ?? '?'} B (
              {compileResult.memoryUsage.ramPercentage ?? '?'}%)
            </div>
          )}
        </div>
      )}

      {/* Raspberry Pi Safety Warnings */}
      {piValidationResult?.warnings && piValidationResult.warnings.length > 0 && (
        <div className="mt-2 p-2 rounded bg-amber-50 dark:bg-amber-900/25 border border-amber-300 dark:border-amber-700/60 text-[11px] text-amber-800 dark:text-amber-200">
          <p className="font-semibold mb-0.5">Raspberry Pi Safety Warnings:</p>
          <ul className="list-disc list-inside space-y-0.5">
            {piValidationResult.warnings.map((w, idx) => (
              <li key={idx}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Detailed Compiler / Validator Errors & Output */}
      {showDetails && (
        <div className="mt-2 p-2.5 rounded bg-gray-900 text-gray-200 text-[11px] font-mono max-h-48 overflow-y-auto space-y-1">
          {flashLogs.length > 0 && (
            <div className="text-cyan-300 space-y-0.5 pb-1 border-b border-gray-800">
              {flashLogs.map((log, i) => (
                <div key={i}>&gt; {log}</div>
              ))}
            </div>
          )}
          {compileResult?.errors && compileResult.errors.length > 0 && (
            <div className="text-red-400 space-y-1">
              {compileResult.errors.map((err, i) => (
                <div key={i}>
                  {err.line ? `Line ${err.line}${err.column ? `:${err.column}` : ''}: ` : ''}
                  {err.message}
                </div>
              ))}
            </div>
          )}
          {piValidationResult?.errors && piValidationResult.errors.length > 0 && (
            <div className="text-red-400 space-y-1">
              {piValidationResult.errors.map((err, i) => (
                <div key={i}>
                  {err.errorType}
                  {err.line ? ` (Line ${err.line}:${err.column ?? 0})` : ''}: {err.message}
                </div>
              ))}
            </div>
          )}
          {compileResult?.rawOutput && (
            <pre className="whitespace-pre-wrap text-gray-400 pt-1 border-t border-gray-800">
              {compileResult.rawOutput}
            </pre>
          )}
        </div>
      )}
    </div>
  );
};

export default HardwareBurnPanel;
