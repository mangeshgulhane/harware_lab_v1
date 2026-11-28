# Hardware Compiler & Validation Service

A standalone, high-performance cloud microservice built with **Python (FastAPI)** and **`arduino-cli`** to compile embedded C++ code for physical microcontrollers (**Arduino Uno, ESP8266, ESP32**) into binary payloads (`.hex` / `.bin`) and perform syntax validation on **Raspberry Pi** Python scripts.

Designed for zero idle costs ($0) using **Google Cloud Run** and seamless flashing via the browser's **Web Serial API**.

---

## 1. Supported Boards & Architecture

| Board | Endpoint | Architecture | Target FQBN | Binary Output | Flashing Protocol |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Arduino Uno R3** | `POST /api/v1/compile/arduino` | AVR 8-bit | `arduino:avr:uno` | `.hex` (Base64) | STK500 v1 (115200 baud) |
| **NodeMCU (ESP8266)** | `POST /api/v1/compile/esp8266` | Xtensa lx106 | `esp8266:esp8266:nodemcuv2` | `.bin` (Base64) | esptool (SLIP framing) |
| **ESP32 Dev Module** | `POST /api/v1/compile/esp32` | Xtensa dual-core | `esp32:esp32:esp32` | `.bin` (Base64) | esptool (ROM bootloader) |
| **Raspberry Pi 4 B** | `POST /api/v1/validate/raspberry-pi` | ARM Linux | N/A (Python AST) | JSON status | Local execution / SSH / WebREPL |
| **Dynamic / Legacy** | `POST /api/v1/compile/{board_id}` | Any supported | Auto-resolved | `.hex` / `.bin` | Auto-detected |

---

## 2. API Endpoints Reference

### A. Compile for Arduino Uno
```bash
curl -X POST "https://<SERVICE_URL>/api/v1/compile/arduino" \
  -H "Content-Type: application/json" \
  -d '{
    "code": "void setup() { pinMode(13, OUTPUT); } void loop() { digitalWrite(13, HIGH); delay(500); digitalWrite(13, LOW); delay(500); }"
  }'
```

**Success Response (HTTP 200):**
```json
{
  "success": true,
  "board": "arduino-uno",
  "fqbn": "arduino:avr:uno",
  "binaryType": "hex",
  "binaryData": "OmswMDAwMDAwMDBERkJG...",
  "filename": "firmware.hex",
  "compileTimeMs": 920.45,
  "errors": [],
  "message": "Compilation succeeded."
}
```

**Compilation Error Response (HTTP 200 with `success: false`):**
```json
{
  "success": false,
  "board": "arduino-uno",
  "fqbn": "arduino:avr:uno",
  "binaryType": "hex",
  "binaryData": null,
  "compileTimeMs": 412.10,
  "errors": [
    {
      "line": 3,
      "column": 5,
      "message": "Error: 'digitalWrit' was not declared in this scope",
      "raw": "sketch.ino:3:5: error: 'digitalWrit' was not declared in this scope"
    }
  ],
  "message": "Compilation failed. See error details."
}
```

---

### B. Validate Raspberry Pi Python Code
```bash
curl -X POST "https://<SERVICE_URL>/api/v1/validate/raspberry-pi" \
  -H "Content-Type: application/json" \
  -d '{
    "code": "import time\nprint(\"Hello Raspberry Pi\")\n"
  }'
```

---

## 3. Local Development

### Prerequisites:
- Python 3.10+
- (Optional for full compilation) `arduino-cli` installed locally.

```bash
cd hardware-compiler-service

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run service locally
uvicorn app.main:app --reload --port 8080
```
Open interactive Swagger API documentation at: `http://localhost:8080/docs`

---

## 4. Docker Testing (Local)

```bash
# Build the multi-board Docker image
docker build -t hardware-compiler-service:latest .

# Run the container
docker run -p 8080:8080 hardware-compiler-service:latest

# Test health check
curl http://localhost:8080/health
```

---

## 5. Deployment to Google Cloud Platform

### Option A: Automated via Terraform (Recommended)
```bash
cd hardware-compiler-service/terraform

cp terraform.tfvars.example terraform.tfvars
# Edit terraform.tfvars with your GCP project_id

terraform init
terraform plan
terraform apply
```

### Option B: Google Cloud Build
```bash
gcloud builds submit --config=cloudbuild.yaml --substitutions=_REGION="asia-south1"
```

### Option C: GitHub Actions CI/CD
1. Add `GCP_PROJECT_ID` and `GCP_SA_KEY` to your GitHub Repository Secrets.
2. Push to `main` branch with changes inside `hardware-compiler-service/`. The workflow `.github/workflows/deploy.yaml` will automatically build, push to Google Artifact Registry, and deploy to Cloud Run.

---

## 6. How the Browser Flashes the Arduino (Web Serial Flow)

1. Web app calls `POST /api/v1/compile/arduino`.
2. Receives `binaryData` (base64 string) and decodes it to raw Intel HEX bytes.
3. Calls `const port = await navigator.serial.requestPort();` to open the USB COM port at `115200` baud.
4. Toggles DTR pulse (`port.setSignals({ dataTerminalReady: false }); await delay(100); port.setSignals({ dataTerminalReady: true });`) to trigger the Arduino bootloader.
5. Sends STK500 sync command `0x30 0x20` and writes memory blocks page by page.
6. The Arduino boots immediately into the new user program.
