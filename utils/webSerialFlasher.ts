/**
 * Web Serial API Device Detection & Hardware Flashing Engine
 * Supports:
 * - USB VID/PID Hardware Auto-Detection
 * - Arduino Uno / Nano (STK500v1 + Intel HEX over Web Serial)
 * - ESP32 / ESP8266 (SLIP ROM Bootloader over Web Serial)
 * - Raspberry Pi Python Serial REPL / Download
 */

export interface SerialPortInfo {
  usbVendorId?: number;
  usbProductId?: number;
}

export interface SerialOptions {
  baudRate: number;
  dataBits?: 7 | 8;
  stopBits?: 1 | 2;
  parity?: 'none' | 'even' | 'odd';
  bufferSize?: number;
  flowControl?: 'none' | 'hardware';
}

export interface SerialOutputSignals {
  dataTerminalReady?: boolean;
  requestToSend?: boolean;
  break?: boolean;
}

export interface WebSerialPort {
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
  getInfo(): SerialPortInfo;
  open(options: SerialOptions): Promise<void>;
  close(): Promise<void>;
  setSignals(signals: SerialOutputSignals): Promise<void>;
}

interface WebSerialAPI {
  getPorts(): Promise<WebSerialPort[]>;
  requestPort(options?: { filters?: { usbVendorId?: number; usbProductId?: number }[] }): Promise<WebSerialPort>;
  addEventListener?(type: string, listener: EventListener): void;
  removeEventListener?(type: string, listener: EventListener): void;
}

export interface DetectedUsbDevice {
  vendorId?: number;
  productId?: number;
  vidHex?: string;
  pidHex?: string;
  chipOrBoardName: string;
  suggestedBoardIds: string[];
  confidence: 'exact' | 'probable' | 'generic';
}

export interface PortEntry {
  id: string;
  port: WebSerialPort;
  label: string;
  detected: DetectedUsbDevice;
}

export type FlashProgressCallback = (percent: number, message: string) => void;

function getSerialApi(): WebSerialAPI | undefined {
  if (typeof navigator === 'undefined') return undefined;
  return (navigator as Navigator & { serial?: WebSerialAPI }).serial;
}

export function isWebSerialSupported(): boolean {
  return Boolean(getSerialApi());
}

function toHex4(n?: number): string | undefined {
  if (typeof n !== 'number') return undefined;
  return n.toString(16).toUpperCase().padStart(4, '0');
}

/**
 * Identify hardware board or USB-to-UART bridge chip from USB Vendor ID & Product ID.
 */
export function detectDeviceFromPortInfo(info: SerialPortInfo): DetectedUsbDevice {
  const vid = info.usbVendorId;
  const pid = info.usbProductId;
  const vidHex = toHex4(vid);
  const pidHex = toHex4(pid);

  // Official Arduino SA (0x2341) & Arduino.org (0x2A03)
  if (vid === 0x2341 || vid === 0x2a03) {
    if (pid === 0x0043 || pid === 0x0001 || pid === 0x0243) {
      return {
        vendorId: vid,
        productId: pid,
        vidHex,
        pidHex,
        chipOrBoardName: 'Arduino Uno R3',
        suggestedBoardIds: ['arduino-uno'],
        confidence: 'exact',
      };
    }
    if (pid === 0x0042 || pid === 0x0010 || pid === 0x0242) {
      return {
        vendorId: vid,
        productId: pid,
        vidHex,
        pidHex,
        chipOrBoardName: 'Arduino Mega 2560',
        suggestedBoardIds: ['arduino-mega'],
        confidence: 'exact',
      };
    }
    if (pid === 0x0058) {
      return {
        vendorId: vid,
        productId: pid,
        vidHex,
        pidHex,
        chipOrBoardName: 'Arduino Nano',
        suggestedBoardIds: ['arduino-nano'],
        confidence: 'exact',
      };
    }
    return {
      vendorId: vid,
      productId: pid,
      vidHex,
      pidHex,
      chipOrBoardName: 'Official Arduino Board',
      suggestedBoardIds: ['arduino-uno', 'arduino-nano', 'arduino-mega'],
      confidence: 'probable',
    };
  }

  // Espressif Systems Native USB (ESP32-S2 / S3 / C3 / C6)
  if (vid === 0x303a) {
    return {
      vendorId: vid,
      productId: pid,
      vidHex,
      pidHex,
      chipOrBoardName: 'Espressif ESP32 (Native USB)',
      suggestedBoardIds: ['esp32'],
      confidence: 'exact',
    };
  }

  // Silicon Labs CP210x (Common on ESP32 DevKit & NodeMCU v2)
  if (vid === 0x10c4 && (pid === 0xea60 || pid === 0xea70)) {
    return {
      vendorId: vid,
      productId: pid,
      vidHex,
      pidHex,
      chipOrBoardName: 'CP210x USB-UART (ESP32 / NodeMCU)',
      suggestedBoardIds: ['esp32', 'esp8266'],
      confidence: 'probable',
    };
  }

  // WCH CH340 / CH341 / CH9102 (Common on Arduino Nano clones, ESP8266, ESP32)
  if (vid === 0x1a86) {
    if (pid === 0x55d4 || pid === 0x55d3) {
      return {
        vendorId: vid,
        productId: pid,
        vidHex,
        pidHex,
        chipOrBoardName: 'CH9102 USB-Serial (ESP32 / ESP8266)',
        suggestedBoardIds: ['esp32', 'esp8266'],
        confidence: 'probable',
      };
    }
    return {
      vendorId: vid,
      productId: pid,
      vidHex,
      pidHex,
      chipOrBoardName: 'CH340 USB-Serial (Arduino Nano / ESP)',
      suggestedBoardIds: ['arduino-nano', 'esp8266', 'esp32', 'arduino-uno'],
      confidence: 'probable',
    };
  }

  // FTDI FT232R (Arduino Nano / Pro Mini / USB-UART)
  if (vid === 0x0403) {
    return {
      vendorId: vid,
      productId: pid,
      vidHex,
      pidHex,
      chipOrBoardName: 'FTDI USB-UART (Arduino Nano / Serial)',
      suggestedBoardIds: ['arduino-nano', 'arduino-uno', 'esp32'],
      confidence: 'probable',
    };
  }

  // Raspberry Pi / RP2040 / Linux USB Serial Gadget
  if (vid === 0x2e8a || (vid === 0x0525 && pid === 0xa4a7) || vid === 0x1d6b) {
    return {
      vendorId: vid,
      productId: pid,
      vidHex,
      pidHex,
      chipOrBoardName: 'Raspberry Pi USB Serial',
      suggestedBoardIds: ['raspberry-pi'],
      confidence: 'exact',
    };
  }

  if (vidHex && pidHex) {
    return {
      vendorId: vid,
      productId: pid,
      vidHex,
      pidHex,
      chipOrBoardName: `USB Serial Device (${vidHex}:${pidHex})`,
      suggestedBoardIds: [],
      confidence: 'generic',
    };
  }

  return {
    chipOrBoardName: 'Serial COM Port',
    suggestedBoardIds: [],
    confidence: 'generic',
  };
}

export function buildPortEntry(port: WebSerialPort, index: number): PortEntry {
  const info = port.getInfo();
  const detected = detectDeviceFromPortInfo(info);
  const vidPidTag =
    detected.vidHex && detected.pidHex ? ` [${detected.vidHex}:${detected.pidHex}]` : '';
  return {
    id: `port-${index}-${detected.vidHex || 'none'}-${detected.pidHex || 'none'}`,
    port,
    label: `Port #${index + 1}: ${detected.chipOrBoardName}${vidPidTag}`,
    detected,
  };
}

/**
 * Retrieve previously authorized USB serial devices without showing a browser dialog.
 */
export async function getAuthorizedSerialPorts(): Promise<PortEntry[]> {
  const serial = getSerialApi();
  if (!serial) return [];
  const ports = await serial.getPorts();
  return ports.map((p, idx) => buildPortEntry(p, idx));
}

/**
 * Prompt the user via Chrome/Edge's native COM Port picker to select a connected USB device.
 */
export async function requestSerialPort(): Promise<WebSerialPort> {
  const serial = getSerialApi();
  if (!serial) {
    throw new Error(
      'Web Serial API is not supported in this browser. Please use Google Chrome, Microsoft Edge, or Opera on desktop.'
    );
  }
  return await serial.requestPort();
}

export function base64ToBytes(base64: string): Uint8Array {
  const binaryStr = atob(base64);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  return bytes;
}

export function base64ToText(base64: string): string {
  return atob(base64);
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Buffered serial stream helper using a single continuous reader pump.
 * Prevents concurrent reader.read() calls from dropping bootloader responses on timeout.
 */
class SerialStreamSession {
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private writer: WritableStreamDefaultWriter<Uint8Array> | null = null;
  private buffer: number[] = [];
  private waiters: Array<() => void> = [];
  private closed = false;
  private pumpPromise: Promise<void> | null = null;
  private readError: Error | null = null;

  constructor(private port: WebSerialPort) {}

  async start() {
    if (!this.port.readable || !this.port.writable) {
      throw new Error('Serial port streams are unavailable.');
    }
    this.closed = false;
    this.readError = null;
    this.buffer = [];
    this.waiters = [];
    this.reader = this.port.readable.getReader();
    this.writer = this.port.writable.getWriter();
    this.pumpPromise = this.pumpLoop();
  }

  private notifyWaiters() {
    const current = this.waiters;
    this.waiters = [];
    for (const wake of current) {
      wake();
    }
  }

  private async pumpLoop() {
    try {
      while (!this.closed && this.reader) {
        const { value, done } = await this.reader.read();
        if (done) {
          this.closed = true;
          this.notifyWaiters();
          break;
        }
        if (value && value.length > 0) {
          for (let i = 0; i < value.length; i++) {
            this.buffer.push(value[i]);
          }
          this.notifyWaiters();
        }
      }
    } catch (err) {
      if (!this.closed) {
        this.readError = err instanceof Error ? err : new Error(String(err));
        this.notifyWaiters();
      }
    }
  }

  private waitForData(timeoutMs: number): Promise<void> {
    if (this.closed || this.readError) return Promise.resolve();
    return new Promise((resolve) => {
      let finished = false;
      const onWake = () => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(() => {
        if (finished) return;
        finished = true;
        this.waiters = this.waiters.filter((w) => w !== onWake);
        resolve();
      }, timeoutMs);
      this.waiters.push(onWake);
    });
  }

  async write(data: Uint8Array) {
    if (!this.writer) throw new Error('Serial writer is not initialized.');
    await this.writer.write(data);
  }

  async flushInput(waitMs = 50) {
    if (waitMs > 0) {
      await delay(waitMs);
    }
    this.buffer = [];
  }

  async readExact(count: number, timeoutMs = 1000): Promise<Uint8Array> {
    const deadline = Date.now() + timeoutMs;
    while (this.buffer.length < count) {
      if (this.readError) throw this.readError;
      if (this.closed) throw new Error('Serial port stream closed unexpectedly.');

      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        throw new Error(`Timed out waiting for ${count} bytes from bootloader (received ${this.buffer.length}).`);
      }
      await this.waitForData(remaining);
    }
    const out = new Uint8Array(this.buffer.slice(0, count));
    this.buffer = this.buffer.slice(count);
    return out;
  }

  async readUntilByte(delimiter: number, timeoutMs = 1500): Promise<Uint8Array> {
    const deadline = Date.now() + timeoutMs;
    while (true) {
      const idx = this.buffer.indexOf(delimiter);
      if (idx !== -1) {
        const out = new Uint8Array(this.buffer.slice(0, idx));
        this.buffer = this.buffer.slice(idx + 1);
        return out;
      }
      if (this.readError) throw this.readError;
      if (this.closed) throw new Error('Serial port closed.');

      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        throw new Error(`Timed out waiting for SLIP delimiter 0x${delimiter.toString(16)}.`);
      }
      await this.waitForData(remaining);
    }
  }

  async cleanup() {
    this.closed = true;
    this.notifyWaiters();
    try {
      if (this.reader) {
        await this.reader.cancel().catch(() => {});
        if (this.pumpPromise) {
          await this.pumpPromise.catch(() => {});
        }
        this.reader.releaseLock();
        this.reader = null;
      }
    } catch {
      // ignore
    }
    try {
      if (this.writer) {
        this.writer.releaseLock();
        this.writer = null;
      }
    } catch {
      // ignore
    }
  }
}

// ============================================================================
// 1. ARDUINO STK500v1 FLASHER (Intel HEX -> ATmega328P Optiboot)
// ============================================================================

export function parseIntelHex(hexContent: string): Uint8Array {
  const lines = hexContent.split(/\r?\n/);
  let upperAddress = 0;
  let maxAddress = 0;
  const chunks: { addr: number; bytes: number[] }[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || !line.startsWith(':')) continue;

    const byteCount = parseInt(line.slice(1, 3), 16);
    const addr = parseInt(line.slice(3, 7), 16);
    const recordType = parseInt(line.slice(7, 9), 16);

    if (recordType === 0x00) {
      const fullAddr = upperAddress + addr;
      const bytes: number[] = [];
      for (let i = 0; i < byteCount; i++) {
        bytes.push(parseInt(line.slice(9 + i * 2, 11 + i * 2), 16));
      }
      chunks.push({ addr: fullAddr, bytes });
      maxAddress = Math.max(maxAddress, fullAddr + byteCount);
    } else if (recordType === 0x01) {
      break; // EOF
    } else if (recordType === 0x02) {
      upperAddress = parseInt(line.slice(9, 13), 16) << 4;
    } else if (recordType === 0x04) {
      upperAddress = parseInt(line.slice(9, 13), 16) << 16;
    }
  }

  const output = new Uint8Array(maxAddress);
  output.fill(0xff);
  for (const chunk of chunks) {
    for (let i = 0; i < chunk.bytes.length; i++) {
      output[chunk.addr + i] = chunk.bytes[i];
    }
  }
  return output;
}

const STK_INSYNC = 0x14;
const STK_OK = 0x10;
const STK_GET_SYNC = 0x30;
const STK_ENTER_PROGMODE = 0x50;
const STK_LEAVE_PROGMODE = 0x51;
const STK_LOAD_ADDRESS = 0x55;
const STK_PROG_PAGE = 0x64;
const STK_READ_SIGN = 0x75;
const CRC_EOP = 0x20;

async function openSerialPortCleanly(port: WebSerialPort, baudRate: number): Promise<void> {
  if (port.readable || port.writable) {
    await port.close().catch(() => {});
    await delay(120);
  }
  try {
    await port.open({ baudRate });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.toLowerCase().includes('already open')) {
      await port.close().catch(() => {});
      await delay(150);
      await port.open({ baudRate });
      return;
    }
    if (msg.toLowerCase().includes('failed to open')) {
      throw new Error(
        `Could not open COM port (${msg}). Make sure Arduino IDE / Serial Monitor or another tab is not using this COM port.`
      );
    }
    throw err;
  }
}

async function flashArduinoStk500v1Attempt(
  port: WebSerialPort,
  firmware: Uint8Array,
  baudRate: number,
  pageSize: number,
  onProgress?: FlashProgressCallback
): Promise<'synced' | 'no-sync'> {
  onProgress?.(5, `Opening serial port at ${baudRate} baud...`);
  await openSerialPortCleanly(port, baudRate);

  const session = new SerialStreamSession(port);
  try {
    await session.start();

    // Trigger Optiboot reset via DTR/RTS pulse (matches avrdude arduino.c)
    onProgress?.(10, `Resetting Arduino into bootloader (${baudRate} baud)...`);
    await port.setSignals({ dataTerminalReady: false, requestToSend: false });
    await delay(250);
    await port.setSignals({ dataTerminalReady: true, requestToSend: true });
    await delay(50);
    // Allow Optiboot startup LED blink (~250ms) to finish before syncing
    await session.flushInput(300);

    // Phase 1: Ping STK500 bootloader until it responds
    onProgress?.(14, `Syncing with STK500 bootloader (${baudRate} baud)...`);
    let synced = false;
    for (let attempt = 0; attempt < 8; attempt++) {
      try {
        await session.write(new Uint8Array([STK_GET_SYNC, CRC_EOP]));
        const resp = await session.readExact(2, 400);
        if (resp[0] === STK_INSYNC && resp[1] === STK_OK) {
          synced = true;
          break;
        }
      } catch {
        await session.flushInput(30);
      }
      await delay(50);
    }

    if (!synced) {
      return 'no-sync';
    }

    // Phase 2: Drain any late duplicate sync replies and confirm 1:1 lockstep sync
    await session.flushInput(80);
    await session.write(new Uint8Array([STK_GET_SYNC, CRC_EOP]));
    const lockstepResp = await session.readExact(2, 500);
    if (lockstepResp[0] !== STK_INSYNC || lockstepResp[1] !== STK_OK) {
      return 'no-sync';
    }

    // Read AVR device signature if supported (ATmega328P = 1E 95 0F)
    try {
      await session.write(new Uint8Array([STK_READ_SIGN, CRC_EOP]));
      const sigResp = await session.readExact(5, 500);
      if (sigResp[0] === STK_INSYNC && sigResp[4] === STK_OK) {
        const sigHex = Array.from(sigResp.slice(1, 4))
          .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
          .join(' ');
        onProgress?.(17, `Bootloader ready (AVR signature: ${sigHex}).`);
      }
    } catch {
      await session.flushInput(40);
    }

    // Enter programming mode
    await session.write(new Uint8Array([STK_ENTER_PROGMODE, CRC_EOP]));
    const enterResp = await session.readExact(2, 800);
    if (enterResp[0] !== STK_INSYNC || enterResp[1] !== STK_OK) {
      throw new Error('Bootloader rejected STK_ENTER_PROGMODE.');
    }

    const totalPages = Math.ceil(firmware.length / pageSize);
    for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
      const byteOffset = pageIdx * pageSize;
      const wordAddr = byteOffset >> 1;

      const pageBuf = new Uint8Array(pageSize);
      pageBuf.fill(0xff);
      const slice = firmware.slice(byteOffset, byteOffset + pageSize);
      pageBuf.set(slice, 0);

      // Load word address
      await session.write(
        new Uint8Array([STK_LOAD_ADDRESS, wordAddr & 0xff, (wordAddr >> 8) & 0xff, CRC_EOP])
      );
      let addrResp: Uint8Array;
      try {
        addrResp = await session.readExact(2, 1000);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        throw new Error(`STK_LOAD_ADDRESS failed on page ${pageIdx + 1}/${totalPages}: ${msg}`);
      }
      if (addrResp[0] !== STK_INSYNC || addrResp[1] !== STK_OK) {
        throw new Error(`STK_LOAD_ADDRESS rejected at page ${pageIdx + 1}/${totalPages}.`);
      }

      // Build STK_PROG_PAGE command (5 + pageSize bytes)
      const cmd = new Uint8Array(5 + pageSize);
      cmd[0] = STK_PROG_PAGE;
      cmd[1] = (pageSize >> 8) & 0xff;
      cmd[2] = pageSize & 0xff;
      cmd[3] = 0x46; // 'F' = Flash memory
      cmd.set(pageBuf, 4);
      cmd[4 + pageSize] = CRC_EOP;

      // Write in 32-byte chunks to avoid UART RX FIFO overrun on ATmega16U2 and CH340 bridges
      for (let i = 0; i < cmd.length; i += 32) {
        await session.write(cmd.slice(i, i + 32));
        if (i + 32 < cmd.length) {
          await delay(2);
        }
      }

      let progResp: Uint8Array;
      try {
        progResp = await session.readExact(2, 1800);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        throw new Error(`STK_PROG_PAGE failed on page ${pageIdx + 1}/${totalPages}: ${msg}`);
      }
      if (progResp[0] !== STK_INSYNC || progResp[1] !== STK_OK) {
        throw new Error(`STK_PROG_PAGE rejected at offset 0x${byteOffset.toString(16)}.`);
      }

      const pct = Math.min(95, 20 + Math.round(((pageIdx + 1) / totalPages) * 75));
      onProgress?.(pct, `Writing flash page ${pageIdx + 1}/${totalPages} (${firmware.length} bytes)...`);
    }

    // Leave programming mode
    await session.write(new Uint8Array([STK_LEAVE_PROGMODE, CRC_EOP]));
    await session.readExact(2, 800).catch(() => {});

    onProgress?.(100, `Successfully flashed ${firmware.length} bytes to Arduino!`);
    return 'synced';
  } finally {
    await session.cleanup();
    await port.close().catch(() => {});
  }
}

export async function flashArduinoStk500v1(
  port: WebSerialPort,
  hexContent: string,
  options: { baudRate?: number; pageSize?: number } = {},
  onProgress?: FlashProgressCallback
): Promise<void> {
  const primaryBaud = options.baudRate || 115200;
  const pageSize = options.pageSize || 128;
  const firmware = parseIntelHex(hexContent);

  if (firmware.length === 0) {
    throw new Error('Compiled Intel HEX file contains no flashable bytes.');
  }

  const firstResult = await flashArduinoStk500v1Attempt(
    port,
    firmware,
    primaryBaud,
    pageSize,
    onProgress
  );

  if (firstResult === 'synced') return;

  // Fallback for older ATmega328P / clone bootloaders running at 57600 baud
  if (primaryBaud === 115200) {
    onProgress?.(8, '115200 baud did not respond; retrying with 57600 baud bootloader...');
    await delay(200);
    const fallbackResult = await flashArduinoStk500v1Attempt(
      port,
      firmware,
      57600,
      pageSize,
      onProgress
    );
    if (fallbackResult === 'synced') return;
  }

  throw new Error(
    'Failed to sync with Arduino bootloader (tried 115200 and 57600 baud). Verify the USB cable supports data, select the right COM port, and close Arduino IDE Serial Monitor.'
  );
}

// ============================================================================
// 2. ESP32 / ESP8266 ROM BOOTLOADER FLASHER (SLIP + esptool protocol)
// ============================================================================

const SLIP_END = 0xc0;
const SLIP_ESC = 0xdb;
const SLIP_ESC_END = 0xdc;
const SLIP_ESC_ESC = 0xdd;

const ESP_FLASH_BEGIN = 0x02;
const ESP_FLASH_DATA = 0x03;
const ESP_FLASH_END = 0x04;
const ESP_SYNC = 0x08;
const ESP_SPI_ATTACH = 0x0d;

function slipEncode(payload: Uint8Array): Uint8Array {
  const out: number[] = [SLIP_END];
  for (let i = 0; i < payload.length; i++) {
    const b = payload[i];
    if (b === SLIP_END) {
      out.push(SLIP_ESC, SLIP_ESC_END);
    } else if (b === SLIP_ESC) {
      out.push(SLIP_ESC, SLIP_ESC_ESC);
    } else {
      out.push(b);
    }
  }
  out.push(SLIP_END);
  return new Uint8Array(out);
}

function slipDecode(raw: Uint8Array): Uint8Array {
  const out: number[] = [];
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] === SLIP_ESC && i + 1 < raw.length) {
      if (raw[i + 1] === SLIP_ESC_END) {
        out.push(SLIP_END);
        i++;
      } else if (raw[i + 1] === SLIP_ESC_ESC) {
        out.push(SLIP_ESC);
        i++;
      }
    } else {
      out.push(raw[i]);
    }
  }
  return new Uint8Array(out);
}

function buildEspPacket(cmd: number, data: Uint8Array, checksum = 0): Uint8Array {
  const pkt = new Uint8Array(8 + data.length);
  const view = new DataView(pkt.buffer);
  pkt[0] = 0x00; // direction: request
  pkt[1] = cmd;
  view.setUint16(2, data.length, true);
  view.setUint32(4, checksum, true);
  pkt.set(data, 8);
  return slipEncode(pkt);
}

function espXorChecksum(data: Uint8Array): number {
  let cs = 0xef;
  for (let i = 0; i < data.length; i++) {
    cs ^= data[i];
  }
  return cs >>> 0;
}

async function sendEspCommand(
  session: SerialStreamSession,
  cmd: number,
  data: Uint8Array,
  checksum = 0,
  timeoutMs = 2500
): Promise<Uint8Array> {
  await session.write(buildEspPacket(cmd, data, checksum));

  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const frameRaw = await session.readUntilByte(SLIP_END, Math.max(200, deadline - Date.now()));
    if (frameRaw.length === 0) continue; // skip leading SLIP_END
    const decoded = slipDecode(frameRaw);
    if (decoded.length >= 8 && decoded[0] === 0x01 && decoded[1] === cmd) {
      // Check ROM status bytes at end of response payload
      const size = decoded[2] | (decoded[3] << 8);
      if (decoded.length >= 8 + size && size >= 2) {
        const statusByte = decoded[8 + size - 2];
        const errorByte = decoded[8 + size - 1];
        if (statusByte !== 0) {
          throw new Error(`ESP ROM command 0x${cmd.toString(16)} failed with error code 0x${errorByte.toString(16)}.`);
        }
      }
      return decoded;
    }
  }
  throw new Error(`No response from ESP bootloader for command 0x${cmd.toString(16)}.`);
}

export async function flashEspRom(
  port: WebSerialPort,
  binBytes: Uint8Array,
  options: { boardId: string; flashOffset?: string | null },
  onProgress?: FlashProgressCallback
): Promise<void> {
  const isEsp32 = options.boardId.toLowerCase().includes('esp32');
  const offset = options.flashOffset ? parseInt(options.flashOffset, 16) : isEsp32 ? 0x10000 : 0x00000;
  const blockSize = 1024; // Standard ROM block size

  if (binBytes.length === 0) {
    throw new Error('Compiled binary payload is empty.');
  }

  onProgress?.(5, 'Opening serial port at 115200 baud for ROM sync...');
  await openSerialPortCleanly(port, 115200);

  const session = new SerialStreamSession(port);
  try {
    await session.start();

    // Auto-reset circuit (NodeMCU/ESP32 DTR/RTS bootloader entry)
    onProgress?.(10, 'Triggering ESP bootloader (auto-reset)...');
    await port.setSignals({ dataTerminalReady: false, requestToSend: true });
    await delay(100);
    await port.setSignals({ dataTerminalReady: true, requestToSend: false });
    await delay(80);
    await port.setSignals({ dataTerminalReady: false, requestToSend: false });
    await delay(150);
    await session.flushInput(80);

    // Sync packet payload (36 bytes)
    const syncPayload = new Uint8Array(36);
    syncPayload[0] = 0x07;
    syncPayload[1] = 0x07;
    syncPayload[2] = 0x12;
    syncPayload[3] = 0x20;
    syncPayload.fill(0x55, 4);

    onProgress?.(15, 'Syncing with ESP ROM bootloader...');
    let synced = false;
    for (let attempt = 0; attempt < 10; attempt++) {
      try {
        await sendEspCommand(session, ESP_SYNC, syncPayload, 0, 500);
        synced = true;
        break;
      } catch {
        await session.flushInput(40);
        await delay(100);
      }
    }

    if (!synced) {
      throw new Error(
        'Could not sync with ESP bootloader. Hold down the BOOT / FLASH button on your board, click Burn again, and release once flashing starts.'
      );
    }

    // Drain any extra sync responses
    await session.flushInput(100);

    if (isEsp32) {
      onProgress?.(20, 'Attaching SPI flash on ESP32...');
      await sendEspCommand(session, ESP_SPI_ATTACH, new Uint8Array(8), 0, 2000);
    }

    const totalBlocks = Math.ceil(binBytes.length / blockSize);
    const eraseSize = totalBlocks * blockSize;

    // FLASH_BEGIN (16 bytes: erase_size, num_packets, packet_size, offset)
    onProgress?.(25, `Erasing ${eraseSize} bytes at offset 0x${offset.toString(16)}...`);
    const beginBuf = new Uint8Array(16);
    const beginView = new DataView(beginBuf.buffer);
    beginView.setUint32(0, eraseSize, true);
    beginView.setUint32(4, totalBlocks, true);
    beginView.setUint32(8, blockSize, true);
    beginView.setUint32(12, offset, true);
    await sendEspCommand(session, ESP_FLASH_BEGIN, beginBuf, 0, 15000);

    // FLASH_DATA blocks
    for (let seq = 0; seq < totalBlocks; seq++) {
      const start = seq * blockSize;
      const chunk = binBytes.slice(start, start + blockSize);
      const paddedChunk = new Uint8Array(blockSize);
      paddedChunk.fill(0xff);
      paddedChunk.set(chunk, 0);

      const packetData = new Uint8Array(16 + blockSize);
      const dv = new DataView(packetData.buffer);
      dv.setUint32(0, blockSize, true);
      dv.setUint32(4, seq, true);
      dv.setUint32(8, 0, true);
      dv.setUint32(12, 0, true);
      packetData.set(paddedChunk, 16);

      const cs = espXorChecksum(paddedChunk);
      await sendEspCommand(session, ESP_FLASH_DATA, packetData, cs, 5000);

      const pct = Math.min(95, 25 + Math.round(((seq + 1) / totalBlocks) * 70));
      onProgress?.(pct, `Writing ESP flash block ${seq + 1}/${totalBlocks} (${binBytes.length} bytes)...`);
    }

    // FLASH_END (reboot flag: 0 = reboot to app, 1 = stay in bootloader)
    const endBuf = new Uint8Array(4);
    new DataView(endBuf.buffer).setUint32(0, 0, true);
    await sendEspCommand(session, ESP_FLASH_END, endBuf, 0, 2000).catch(() => {});

    onProgress?.(100, `Successfully flashed ${binBytes.length} bytes at 0x${offset.toString(16)}!`);
  } finally {
    await session.cleanup();
    await port.close().catch(() => {});
  }
}

// ============================================================================
// 3. RASPBERRY PI SERIAL REPL UPLOAD & DOWNLOAD UTILITIES
// ============================================================================

export async function uploadPythonOverSerialRepl(
  port: WebSerialPort,
  pythonCode: string,
  baudRate = 115200,
  onProgress?: FlashProgressCallback
): Promise<void> {
  onProgress?.(10, `Opening Serial REPL at ${baudRate} baud...`);
  await openSerialPortCleanly(port, baudRate);

  const encoder = new TextEncoder();
  let writer: WritableStreamDefaultWriter<Uint8Array> | null = null;
  try {
    if (!port.writable) throw new Error('Serial port is not writable.');
    writer = port.writable.getWriter();

    onProgress?.(30, 'Interrupting running script & entering paste mode...');
    // Ctrl-C twice to interrupt, Ctrl-E to enter MicroPython/REPL paste mode
    await writer.write(new Uint8Array([0x03, 0x03]));
    await delay(150);
    await writer.write(new Uint8Array([0x05]));
    await delay(150);

    onProgress?.(60, 'Streaming validated Python script...');
    const normalized = pythonCode.replace(/\r?\n/g, '\r');
    const encoded = encoder.encode(normalized);
    const chunkSize = 128;
    for (let i = 0; i < encoded.length; i += chunkSize) {
      await writer.write(encoded.slice(i, i + chunkSize));
      await delay(15);
    }

    // Ctrl-D to execute pasted code
    await delay(100);
    await writer.write(new Uint8Array([0x04]));

    onProgress?.(100, 'Python script sent over Serial REPL!');
  } finally {
    if (writer) {
      try {
        writer.releaseLock();
      } catch {
        // ignore
      }
    }
    await port.close().catch(() => {});
  }
}

export function downloadPayloadFile(data: Uint8Array | string, filename: string, mimeType = 'application/octet-stream') {
  const blobPart: BlobPart =
    typeof data === 'string'
      ? data
      : new Uint8Array(data).buffer;
  const blob = new Blob([blobPart], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
