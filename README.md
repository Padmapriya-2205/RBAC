# RBAC Control Room

A full-stack app for managing users, roles, modules, and permissions in an existing PostgreSQL database. The React UI lets you manage access and make real requests to protected API endpoints.

The app does not seed, reset, or automatically synchronize your data. Manual verification is done through the UI and Postman; no application test suite is included.

## What you can do

- Create, edit, view, and delete users and roles.
- Assign multiple roles to a user without replacing existing assignments.
- Create, rename, and delete modules. A new module receives no permissions automatically.
- Grant or revoke a module for a role in a dynamic permission matrix.
- View a user’s effective modules, combined from all assigned roles.
- Test access by selecting a user and module in the Authorization tester. The UI sends a real request and displays its HTTP status and response.
- Call protected Users, Products, Orders, Payments, and Reports endpoints.

## Run locally

Requirements: Node.js 20+, npm, and an existing PostgreSQL database containing the RBAC tables.

1. If the integrity migration has not already been applied, back up the database and run it once against the correct database:

   ```powershell
   psql -d your_database_name -v ON_ERROR_STOP=1 -f "C:\Users\kavan\OneDrive\Desktop\code\RBAC\database\migrations\001_rbac_integrity.sql"
   ```

   It adds constraints and cascading behavior for mapping rows. It does not create tables or seed data. It stops and rolls back if existing data conflicts with the new constraints.

2. Set the database connection values in `backend/.env`, using `backend/.env.example` as a reference. The backend also loads the project-root `.env` as a fallback; `backend/.env` takes precedence when both exist. Set `DB_DATABASE` to the exact name of your existing database and use your actual password.
3. From the project root, run:

   ```powershell
   npm install
   npm run dev
   ```

The API runs at `http://localhost:3000`; the UI runs at `http://localhost:5173`. The UI uses `http://localhost:3000` by default. If the API uses another address, set `VITE_API_URL` in an optional `frontend/.env`.

## Authorization behavior

For the fixed protected routes, the backend checks the user’s current role-to-module grants on every request. Access is additive across the user’s roles.

The Authorization tester selects a user and a module, then calls:

```http
GET /protected/modules/:moduleName
x-user-id: <selected-user-id>
```

For example, select a Moderator and Orders. If no assigned role grants Orders, the API returns **403 Forbidden**. If a role grants it, the API returns **200**. The UI does not decide access.

To check the specific Orders response:

```http
GET http://localhost:3000/protected/orders
x-user-id: <existing-user-id>
```

With an Orders grant, the response is **200** with `"admin can only access this"`. Without one, it is **403**. For Admin-only behavior, grant Orders to Admin and not Moderator in the Permissions page.

`x-user-id` is a development-only identity simulation, not authentication. It works only when the backend has `NODE_ENV=development`; do not use it as production authentication.

## Useful API routes

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/dashboard/summary` | Dashboard record counts |
| `GET`, `POST` | `/users` | List or create users |
| `GET`, `PATCH`, `DELETE` | `/users/:id` | View, edit, or delete a user |
| `GET` | `/users/:id/roles` | List a user’s roles |
| `POST` | `/users/:userId/roles` | Add roles |
| `DELETE` | `/users/:userId/roles/:roleId` | Remove one role assignment |
| `GET` | `/users/:id/permissions` | Read effective module access |
| `GET`, `POST` | `/roles` | List or create roles |
| `GET`, `PATCH`, `DELETE` | `/roles/:id` | View, edit, or delete a role |
| `GET`, `POST` | `/modules` | List or create modules |
| `GET`, `PATCH`, `DELETE` | `/modules/:id` | View, edit, or delete a module |
| `GET` | `/permissions` | List role-module grants |
| `POST`, `GET` | `/roles/:roleId/permissions` | Add grants or list a role’s grants |
| `DELETE` | `/roles/:roleId/permissions/:moduleId` | Revoke one grant |
| `GET` | `/protected/modules/:moduleName` | Test access to any existing module |

Example user creation in Postman:

```http
POST http://localhost:3000/users
Content-Type: application/json

{"name":"Priya","roleIds":[1]}
```

Role assignment adds to existing roles. Module permission grants also add mappings; revocation removes only the selected role-module mapping.

## Git ignore and environment files

Only the backend environment example is kept because the API needs PostgreSQL connection settings. The frontend has a built-in local API URL, so its example file was removed. Actual `.env` files, dependencies, build output, and logs are ignored by [.gitignore](C:/Users/kavan/OneDrive/Desktop/code/RBAC/.gitignore).
