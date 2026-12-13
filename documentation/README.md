# AI Powered Interactive Hardware Lab™ - Documentation

Welcome to the official documentation for the AI Powered Interactive Hardware Lab™.

This project is a web-based educational tool designed to help students learn about electronics, microcontrollers, and single-board computers like the Raspberry Pi and Arduino. It provides an interactive, drag-and-drop sandbox environment where users can build virtual circuits and receive AI-generated code, wiring diagrams, and explanations to bring their ideas to life.

## Table of Contents

1.  [**Key Features**](./Features.md) - A detailed look at what the application can do.
2.  [**High-Level Design (HLD)**](./HLD.md) - An overview of the system architecture and its main components.
3.  [**Low-Level Design (LLD)**](./LLD.md) - A closer look at the frontend components and their interactions.
4.  [**Gemini API Integration**](./API_Integration.md) - Details on how the Google Gemini API is leveraged by the backend.
5.  [**Project Setup**](./Setup.md) - Instructions for setting up and running the application locally.
6.  [**Local Execution Guide**](./Local_Execution_Guide.md) - A step-by-step guide to run the app on your own machine.
7.  [**Cloud Run & CI/CD Deployment Guide**](./Cloud_Run_Deployment_Guide.md) - Automated GitHub Actions and Terraform deployment for the Hardware Compiler Service.
8.  [**GCP Production Deployment Guide**](./GCP_Production_Deployment_Guide.md) - End-to-end production architecture, pre-deployment readiness checklist, Terraform/Cloud Run deployment, cost optimization, and security runbook for the full stack.
9.  [**User Login, RBAC & Profile Architecture**](./User_Auth_and_Profile_Architecture.md) - Firebase Authentication, custom-claim RBAC, Firestore user/quota schema, catalog migration, and minor privacy compliance (DPDP, COPPA, FERPA, GDPR).
10. [**Google Classroom Integration Guide**](./Google_Classroom_Integration_Guide.md) - OAuth 2.0 scopes, CourseWork assignment deep-links, student turn-in PDF/project attachments, auto-grading sync, CASA Tier 2 verification, and non-Google fallbacks.
11. [**Payment Gateway Integration Guide (India + Global)**](./Payment_Gateway_Integration_Guide.md) - Dual-gateway billing (Razorpay UPI Autopay/GST for India + Stripe vs. Merchant-of-Record for Global), idempotent webhooks, compiler/AI quota enforcement, and B2B school licensing.
12. [**Go-To-Market (GTM) Strategy: India & Global Markets**](./GTM_Strategy_India_and_Global.md) - Competitive positioning, India ATL/B.Tech/kit-bundle strategy, Global Chromebook/Google Classroom/kit-partner strategy, unit economics, and 12-month execution roadmap.

## Technology Stack

-   **Frontend:** React, TypeScript, Tailwind CSS
-   **Backend Service (in /backend):** Node.js, Express.js, TypeScript, Firebase Admin
-   **Hardware Compiler Microservice (in /hardware-compiler-service):** Python, FastAPI, arduino-cli, Docker, Google Cloud Run, Terraform
-   **Code Editor:** Monaco Editor
-   **AI Engine:** Google Gemini API (`@google/genai`)
-   **Database:** Google Firestore
-   **Graphics & Exporting:** `html2canvas`, `jspdf`