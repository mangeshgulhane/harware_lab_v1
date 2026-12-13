# ==============================================================================
# Hardware Compiler & Validation Service - Multi-Board Docker Image
# ==============================================================================
FROM python:3.11-slim-bookworm

LABEL maintainer="Hardware Lab Team"
LABEL description="Cloud Run compiler for Arduino Uno, ESP8266, ESP32, and Raspberry Pi"

ENV DEBIAN_FRONTEND=noninteractive
ENV PYTHONUNBUFFERED=1
ENV ARDUINO_CLI_BIN=/usr/local/bin/arduino-cli
ENV ARDUINO_DIRECTORIES_DATA=/home/appuser/.arduino15
ENV ARDUINO_DIRECTORIES_DOWNLOADS=/home/appuser/.arduino15/staging
ENV TMP_DIR_BASE=/tmp/compiler_workspace
ENV PORT=8080
ENV PATH="/home/appuser/.local/bin:/usr/local/bin:${PATH}"

# 1. Install system utilities and cross-compiler dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    ca-certificates \
    git \
    tar \
    xz-utils \
    gcc \
    python3-dev \
    && rm -rf /var/lib/apt/lists/*

# 2. Install official arduino-cli binary globally
RUN curl -fsSL https://raw.githubusercontent.com/arduino/arduino-cli/master/install.sh | BINDIR=/usr/local/bin sh && \
    chmod +x /usr/local/bin/arduino-cli

# 3. Install Python dependencies globally as root (ensures uvicorn and all packages are in system PATH)
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# 4. Create non-root application user for secure Cloud Run execution
RUN useradd -m -u 1000 appuser && \
    mkdir -p /tmp/compiler_workspace /home/appuser/.arduino15 /app && \
    chmod 777 /tmp/compiler_workspace && \
    chown -R appuser:appuser /home/appuser /app

USER appuser

# 5. Configure Board Manager URLs for ESP8266 and ESP32
RUN arduino-cli config init && \
    arduino-cli config add board_manager.additional_urls https://arduino.esp8266.com/stable/package_esp8266com_index.json && \
    arduino-cli config add board_manager.additional_urls https://espressif.github.io/arduino-esp32/package_esp32_index.json && \
    arduino-cli core update-index

# 6. Pre-bake board cores into the image (Zero runtime downloads) and purge staging archives
RUN arduino-cli core install arduino:avr && \
    arduino-cli core install esp8266:esp8266 && \
    arduino-cli core install esp32:esp32 && \
    rm -rf /home/appuser/.arduino15/staging/* /tmp/arduino*

# 7. Pre-bake standard lab libraries into the image and purge staging archives
RUN (arduino-cli lib install "LiquidCrystal I2C" || true) && \
    (arduino-cli lib install "Keypad" || true) && \
    (arduino-cli lib install "Servo" || true) && \
    (arduino-cli lib install "DHT sensor library" || true) && \
    rm -rf /home/appuser/.arduino15/staging/* /tmp/arduino*

# 8. Copy application code
COPY --chown=appuser:appuser app/ ./app/

EXPOSE 8080

# 9. Launch FastAPI via Python module uvicorn, dynamically binding to Cloud Run's $PORT
CMD ["sh", "-c", "exec python -m uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8080} --workers 2"]
