# 🚀 Setup Guide: NestJS + Azure Functions + Azure PostgreSQL + Azure Key Vault

This guide explains how to create a **NestJS application** , convert it into an **Azure Function** , integrate it with **Azure Database for PostgreSQL** , and secure environment variables using **Azure Key Vault** .

---

## 🧩 Prerequisites

Before starting, ensure you have the following installed:

- **Node.js** (v18+)
- **Yarn** or **npm**
- **NestJS CLI**
  ```bash
  npm i -g @nestjs/cli
  ```
- **Azure Functions Core Tools**
  ```bash
  npm i -g azure-functions-core-tools@4 --unsafe-perm true
  ```
- **Azure CLI**
  ```bash
  npm install -g azure-cli
  ```
- A valid **Azure account** with permissions to create resources

---

## 🏗️ Step 1: Create a new NestJS project

```bash
nest new my-azure-app
```

Choose your preferred package manager (Yarn or npm).

Move into the project directory:

```bash
cd my-azure-app
```

---

## 🧰 Step 2: Install required packages

To enable Azure schematics support:

```bash
yarn add -D @schematics/angular
```

---

## ⚙️ Step 3: Convert your NestJS app into an Azure Function

Run:

```bash
nest add @nestjs/azure-func-http
```

✅ This command:

- Converts your NestJS app into a **serverless Azure Function** .
- Creates the **`main/index.ts`** entry point for Azure Functions.
- Adds `function.json` and configuration needed for Azure runtime.

You can still run it locally using Nest’s CLI (`nest start --watch`).

---

## ☁️ Step 4: Create the Azure Function App in Azure Portal

1. Go to the **[Azure Portal](https://portal.azure.com/)** .
2. Click **Create a resource → Function App** .
3. Choose or create a **Resource Group** .
4. Set:
   - **Runtime stack** : Node.js
   - **Operating System** : Linux (recommended)
   - **Region** : Same as your database region
   - **Hosting plan** : Consumption plan
5. Click **Create** .

Once deployed, note down the **Function App Name** .

---

## 🧪 Step 5: Test Azure Function Deployment

From your project directory, run:

```bash
func azure functionapp publish <your-azure-app-name>
```

This publishes your local NestJS Azure Function to the live Function App.

Once deployed, you can test your endpoints via:

```
https://<your-azure-app-name>.azurewebsites.net/api/<route>
```

---

## 🗄️ Step 6: Create Azure Database for PostgreSQL

1. Go to **Azure Portal → Create Resource → Databases → Azure Database for PostgreSQL** .
2. Choose **Flexible Server** .
3. Fill in:
   - Resource Group
   - Server name (e.g., `todo-db`)
   - Administrator username & password
4. Select **Public access** or configure **Private endpoint (recommended for production)** .
5. Click **Review + Create** .

---

## 🔐 Step 7: Configure PostgreSQL Networking

For development:

1. Navigate to your PostgreSQL server → **Networking** .
2. Under **Firewall rules** , choose:
   - ✅ “Allow public access from any Azure service within Azure”
   - OR add your **local IP** manually for dev testing.
3. For production, use **VNet Integration + Private Endpoint** for secure access.

---

## ⚙️ Step 8: Set local environment variables

Edit your local `local.settings.json` (used by Azure Functions Core Tools):

```json
{
  "IsEncrypted": false,
  "Values": {
    "AzureWebJobsStorage": "",
    "FUNCTIONS_WORKER_RUNTIME": "Node",
    "PGHOST": "your-server-name.postgres.database.azure.com",
    "PGPORT": "5432",
    "PGDATABASE": "postgres",
    "PGUSER": "pgadmin@your-server-name",
    "PGPASSWORD": "your-password"
  }
}
```

✅ Example DB connection URL (for TypeORM):

```
postgresql://pgadmin@your-server-name:P@ssw0rd!@your-server-name.postgres.database.azure.com:5432/postgres?sslmode=require
```

---

## 🧭 Step 9: Add environment variables in Azure Function App

In **Azure Portal → Function App → Settings → Environment variables** :

Create the same keys as above:

| Key        | Value                                        |
| ---------- | -------------------------------------------- |
| PGHOST     | your-server-name.postgres.database.azure.com |
| PGPORT     | 5432                                         |
| PGDATABASE | postgres                                     |
| PGUSER     | pgadmin@your-server-name                     |
| PGPASSWORD | your-password                                |

✅ After saving, **restart your Function App** .

---

## 🧱 Step 10: Integrate Azure Key Vault for Secrets Management

### 10.1 Create Azure Key Vault

1. Go to **Azure Portal → Create Resource → Key Vault** .
2. Set:
   - Resource Group
   - Key Vault name (e.g., `todo-app-kv`)
3. Click **Create** .

---

### 10.2 Assign Key Vault Access Roles

Go to:

> **Key Vault → Access Control (IAM)**

Click **+ Add → Add role assignment** and add:

#### 1. **Key Vault Administrator**

- Choose the **Users/Groups** radio option.
- Select your **Azure account email** .
- This grants permission to manage secrets, keys, and access policies.

#### 2. **Key Vault Secrets User (Managed Identity)**

- Enable the **Managed Identity** for your Function App first:
  1. Go to your **Azure Function App → Identity** .
  2. Turn **System Assigned Identity = On** .
  3. Save changes — Azure will create a managed identity for this Function.
- Return to the **Key Vault → IAM** page.
- Add a new role assignment → select **Key Vault Secrets User** .
- Choose the **Managed Identity** radio option and select your **Function App name** .

✅ This setup allows your Function App to securely read secrets from the Key Vault using its managed identity.

---

### 10.3 Add Secrets to Key Vault

Go to:

> **Key Vault → Objects → Secrets → + Generate/Import**

Add each variable as a secret:

| Secret Name | Value                                        |
| ----------- | -------------------------------------------- |
| PGHOST      | your-server-name.postgres.database.azure.com |
| PGPORT      | 5432                                         |
| PGDATABASE  | postgres                                     |
| PGUSER      | pgadmin@your-server-name                     |
| PGPASSWORD  | your-password                                |

---

### 10.4 Link Key Vault secrets in Azure Function App

Go back to:

> **Function App → Settings → Environment variables**

Replace each environment variable value with this syntax:

```
@Microsoft.KeyVault(VaultName=<Key Vault App Name>;SecretName=<Env Variable Name like: PGHOST>)
```

Repeat for each variable (`PGPORT`, `PGUSER`, etc.)

✅ Save and restart your Function App.

If the **Key Vault icon turns green** , the mapping is successful.

If not, verify the secret name and restart again.

---

## 🧩 Step 11: Connect NestJS + TypeORM to PostgreSQL

In your NestJS app (`app.module.ts`):

```ts
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Todo } from './todos/todo.entity';
import { TodoModule } from './todos/todo.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      useFactory: async () => ({
        type: 'postgres',
        url:
          process.env.DB_CONN ||
          `postgresql://${process.env.PGUSER}:${process.env.PGPASSWORD}@${process.env.PGHOST}:${process.env.PGPORT}/${process.env.PGDATABASE}?sslmode=require`,
        ssl: { rejectUnauthorized: false },
        autoLoadEntities: true,
        synchronize: false,
      }),
    }),
    TodoModule,
  ],
})
export class AppModule {}
```

✅ Works both locally (`local.settings.json`) and in Azure Function with Key Vault integration.

---

## 🧪 Step 12: Verify Deployment

Once published, open your Azure Function URL:

```
https://<your-function-name>.azurewebsites.net/api/todos
```

If PostgreSQL is connected and your Nest routes are configured, you’ll see responses from your CRUD APIs.

Use Azure’s **Log Stream** to monitor connection logs:

> Function App → Monitoring → Log Stream

---

## 🧠 Troubleshooting

| Issue                        | Cause                             | Fix                                          |
| ---------------------------- | --------------------------------- | -------------------------------------------- |
| `EACCES ::1:5432`            | Connection tried to use localhost | Use Azure DB hostname instead                |
| `no pg_hba.conf entry`       | Firewall blocking connection      | Enable “Allow access to Azure services”      |
| `uuid-ossp not allow-listed` | Azure extension restriction       | Generate UUIDs in code (`uuid`npm lib)       |
| DB credentials missing       | Key Vault or env var not mapped   | Verify Key Vault mapping syntax              |
| Function won’t start         | Missing packages or wrong runtime | Check Node.js version + restart Function App |

---

## 🧩 Recommended Next Steps

- Integrate **VNet + Private Endpoint** for production security.
- Use **Azure Managed Identity + AAD Authentication** for passwordless DB access.
- Set up **Azure Monitor + Application Insights** for live monitoring.

---

## ✅ Summary

| Component          | Purpose                         |
| ------------------ | ------------------------------- |
| NestJS             | Backend framework               |
| Azure Function     | Serverless runtime for Nest app |
| PostgreSQL         | Cloud database                  |
| Azure Key Vault    | Secure secret storage           |
| TypeORM            | Database ORM integration        |
| Azure CLI / Portal | Infrastructure setup            |

---

## 🎉 Done!

You’ve now deployed a full-stack **NestJS serverless application** on **Azure Functions** with:

- ✅ PostgreSQL as database
- ✅ Azure Key Vault for secrets
- ✅ Secure connection via SSL
- ✅ Ready for production scaling
