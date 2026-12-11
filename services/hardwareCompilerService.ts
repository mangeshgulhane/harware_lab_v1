/**
 * Client for the Cloud Run Hardware Compiler & Validation Service
 * Endpoint: https://hardware-compiler-service-17998072712.asia-south1.run.app
 */

export const HARDWARE_COMPILER_BASE_URL =
  'https://hardware-compiler-service-17998072712.asia-south1.run.app';

export interface FlashingConfig {
  protocol: string; // 'stk500v1' | 'stk500v2' | 'esptool' | 'python-repl'
  flashOffset?: string | null;
  baudRate: number;
  pageSize?: number | null;
  entrySequence?: string | null;
}

export interface MemoryUsage {
  flashBytes?: number | null;
  flashMaxBytes?: number | null;
  flashPercentage?: number | null;
  ramBytes?: number | null;
  ramMaxBytes?: number | null;
  ramPercentage?: number | null;
}

export interface CompileErrorDetail {
  line?: number | null;
  column?: number | null;
  message: string;
  raw?: string | null;
}

export interface CompileResponse {
  success: boolean;
  board: string;
  fqbn: string;
  binaryType: string; // 'hex' | 'bin' | 'none'
  binaryData?: string | null; // Base64 payload
  binarySize?: number | null;
  checksum?: string | null;
  filename?: string | null;
  compileTimeMs: number;
  flashingConfig?: FlashingConfig | null;
  memoryUsage?: MemoryUsage | null;
  errors?: CompileErrorDetail[];
  rawOutput?: string | null;
  message?: string | null;
}

export interface PythonValidationError {
  line?: number | null;
  column?: number | null;
  message: string;
  errorType: string;
}

export interface PythonValidateResponse {
  valid: boolean;
  board: string;
  errors: PythonValidationError[];
  warnings: string[];
  message: string;
}

export interface CompilerBoardInfo {
  id: string;
  name: string;
  fqbn: string;
  architecture: string;
  binaryType: string;
  flashingProtocol: string;
  flashingConfig?: FlashingConfig | null;
  aliases: string[];
  language?: 'C++' | 'Python';
}

export interface HealthResponse {
  status: string;
  service: string;
  version: string;
  compilerReady?: boolean;
  maxConcurrentJobs?: number;
}

/** Built-in device catalog mirroring /api/v1/boards + Raspberry Pi 4 B */
export const DEFAULT_TARGET_DEVICES: CompilerBoardInfo[] = [
  {
    id: 'arduino-uno',
    name: 'Arduino Uno R3',
    fqbn: 'arduino:avr:uno',
    architecture: 'avr',
    binaryType: 'hex',
    flashingProtocol: 'stk500v1',
    flashingConfig: {
      protocol: 'stk500v1',
      flashOffset: null,
      baudRate: 115200,
      pageSize: 128,
      entrySequence: 'dtr-pulse',
    },
    aliases: ['arduino', 'uno'],
    language: 'C++',
  },
  {
    id: 'arduino-nano',
    name: 'Arduino Nano (ATmega328P)',
    fqbn: 'arduino:avr:nano:cpu=atmega328',
    architecture: 'avr',
    binaryType: 'hex',
    flashingProtocol: 'stk500v1',
    flashingConfig: {
      protocol: 'stk500v1',
      flashOffset: null,
      baudRate: 115200,
      pageSize: 128,
      entrySequence: 'dtr-pulse',
    },
    aliases: ['nano'],
    language: 'C++',
  },
  {
    id: 'arduino-mega',
    name: 'Arduino Mega 2560',
    fqbn: 'arduino:avr:mega:cpu=atmega2560',
    architecture: 'avr',
    binaryType: 'hex',
    flashingProtocol: 'stk500v2',
    flashingConfig: {
      protocol: 'stk500v2',
      flashOffset: null,
      baudRate: 115200,
      pageSize: 256,
      entrySequence: 'dtr-pulse',
    },
    aliases: ['mega', 'mega2560'],
    language: 'C++',
  },
  {
    id: 'esp32',
    name: 'ESP32 Dev Module',
    fqbn: 'esp32:esp32:esp32',
    architecture: 'xtensa-esp32',
    binaryType: 'bin',
    flashingProtocol: 'esptool',
    flashingConfig: {
      protocol: 'esptool',
      flashOffset: '0x10000',
      baudRate: 460800,
      pageSize: null,
      entrySequence: 'dtr-rts-toggle',
    },
    aliases: ['esp32-wroom', 'esp32-devkit'],
    language: 'C++',
  },
  {
    id: 'esp8266',
    name: 'NodeMCU ESP8266 (v2)',
    fqbn: 'esp8266:esp8266:nodemcuv2',
    architecture: 'xtensa-lx106',
    binaryType: 'bin',
    flashingProtocol: 'esptool',
    flashingConfig: {
      protocol: 'esptool',
      flashOffset: '0x00000',
      baudRate: 115200,
      pageSize: null,
      entrySequence: 'dtr-rts-toggle',
    },
    aliases: ['nodemcu'],
    language: 'C++',
  },
  {
    id: 'raspberry-pi',
    name: 'Raspberry Pi 4 B (Python)',
    fqbn: 'raspberrypi:arm:linux',
    architecture: 'arm-linux',
    binaryType: 'py',
    flashingProtocol: 'python-repl',
    flashingConfig: {
      protocol: 'python-repl',
      flashOffset: null,
      baudRate: 115200,
      pageSize: null,
      entrySequence: null,
    },
    aliases: ['rpi', 'raspberry-pi-4'],
    language: 'Python',
  },
];

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs = 35000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function checkCompilerHealth(): Promise<HealthResponse | null> {
  try {
    const res = await fetchWithTimeout(
      `${HARDWARE_COMPILER_BASE_URL}/health`,
      { method: 'GET' },
      8000
    );
    if (!res.ok) return null;
    return (await res.json()) as HealthResponse;
  } catch {
    return null;
  }
}

export async function fetchSupportedDevices(): Promise<CompilerBoardInfo[]> {
  try {
    const res = await fetchWithTimeout(
      `${HARDWARE_COMPILER_BASE_URL}/api/v1/boards`,
      { method: 'GET' },
      8000
    );
    if (!res.ok) return DEFAULT_TARGET_DEVICES;
    const remoteBoards = (await res.json()) as CompilerBoardInfo[];
    if (!Array.isArray(remoteBoards) || remoteBoards.length === 0) {
      return DEFAULT_TARGET_DEVICES;
    }
    const enriched = remoteBoards.map((b) => ({ ...b, language: 'C++' as const }));
    const piBoard = DEFAULT_TARGET_DEVICES.find((b) => b.id === 'raspberry-pi');
    return piBoard ? [...enriched, piBoard] : enriched;
  } catch {
    return DEFAULT_TARGET_DEVICES;
  }
}

export async function compileCodeForBoard(
  boardId: string,
  code: string
): Promise<CompileResponse> {
  const endpointBoard = encodeURIComponent(boardId);
  const res = await fetchWithTimeout(
    `${HARDWARE_COMPILER_BASE_URL}/api/v1/compile/${endpointBoard}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, board: boardId }),
    },
    45000
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Compiler API returned HTTP ${res.status}: ${errText || res.statusText}`);
  }

  return (await res.json()) as CompileResponse;
}

export async function validateRaspberryPiCode(
  code: string,
  filename = 'main.py'
): Promise<PythonValidateResponse> {
  const res = await fetchWithTimeout(
    `${HARDWARE_COMPILER_BASE_URL}/api/v1/validate/raspberry-pi`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, filename }),
    },
    20000
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Validator API returned HTTP ${res.status}: ${errText || res.statusText}`);
  }

  return (await res.json()) as PythonValidateResponse;
}
