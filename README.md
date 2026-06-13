# helthOS 🩺

helthOS is a modern, high-performance, completely open-source hospital information system and dashboard application built as a monorepo containing Fastify Node.js microservices and a React/TypeScript Vite frontend.

Live Web Dashboard URL: **[https://dashboard-seven-phi-99.vercel.app](https://dashboard-seven-phi-99.vercel.app)**

---

## 📸 Real UI Screen Showcases

### 📊 Main Dashboard
![helthOS Main Dashboard Screen](screenshots/dashboard.png)

### 👥 Patients Directory
![helthOS Patients Page](screenshots/patients.png)

### 📅 Appointments Schedule
![helthOS Appointments Page](screenshots/appointments.png)

### 🛡️ Role-Based Access Control (RBAC) Grid
![helthOS RBAC Grid](screenshots/rbac.png)

---

## 🏛️ System Architecture

helthOS is organized as a microservices architecture to ensure scalability, fault isolation, and clean boundary separation.

```
       +---------------------------------------------+
       |             Vite React Frontend             |
       |  (Hosts UI & Enforces Client-side RBAC)     |
       +--------------------+------------------------+
                            |
           HTTP API Calls   |   (Self-Pay & Insurance)
                            v
       +--------------------+------------------------+
       |             Fastify Microservices           |
       |  (Listen on dedicated Ports, read Postgres) |
       +---------------------------------------------+
```

### Microservices Ports Topology
Each backend microservice is designed as an isolated service communicating via REST:
* **Auth**: Port `3001`
* **Tenants**: Port `3002`
* **Users**: Port `3003`
* **Patients**: Port `3004`
* **Appointments**: Port `3005`
* **Clinical Records**: Port `3006`
* **Billing & Invoices**: Port `3007`
* **Pharmacy & Prescriptions**: Port `3008`
* **Laboratory Orders**: Port `3009`
* **Inventory Items**: Port `3010`
* **Reports**: Port `3011`
* **Notifications & Email Service**: Port `3012`

---

## 🛡️ Role-Based Access Control (RBAC)

The system handles access control using a state-driven client-side permission policy grid.

### Features
1. **Dynamic Customization**: Admins can customize read/write/delete permissions across different roles in real-time.
2. **Synchronized State & Persistence**: Changes to permissions or active roles instantly trigger event handlers across all tabs and components via custom window events and persist across page loads using `localStorage`.
3. **Secure Fallbacks**: Access checks automatically resolve to secure-denied (`false`) if permission arrays are missing or uninitialized.
4. **Role Definition Matrix**:
   * `platform_admin`: Superuser access across all modules.
   * `hospital_admin`: Management access with view-only clinician records.
   * `clinician`: Clinical records edit rights, billing view-only, inventory read-only.
   * `receptionist`: Scheduling and demographics edit rights.
   * `cashier`: Billing and invoice payment/generation rights.
   * `pharmacist`: Prescriptions and pharmacy logistics management.
   * `lab_technician`: Lab diagnostics and order fulfillments.
   * `inventory_officer`: Medical inventories and logs oversight.

---

## 🚀 Getting Started

### Prerequisites
* **Node.js** (v18+)
* **npm** or **pnpm**
* **PostgreSQL** (running locally or remotely)

### Local Development Setup

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Run Migrations**:
   Run database setup scripts across all microservices:
   ```bash
   npm run migrate:all
   ```

3. **Start Microservices**:
   Run the helper shell script to launch the Fastify instances concurrently:
   ```bash
   bash start-all-services.sh
   ```

4. **Start Web Dashboard**:
   ```bash
   cd packages/web/dashboard
   npm run dev
   ```
   The frontend will boot up locally at `http://localhost:5173`.

---

## 📦 Deployment

The web dashboard is configured for zero-config edge deployments on **Vercel**:
```bash
cd packages/web/dashboard
vercel --yes --prod
```
Our live URL is hosted at **https://dashboard-seven-phi-99.vercel.app**.
