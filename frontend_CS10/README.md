# SBD Mart Frontend - Module 10

Frontend ini dibuat dari baseline `Module10.zip` dan disambungkan ke backend Module 8.

## Pages included

Minimum requirement:

1. Login
2. Register
3. Items for Sale

Bonus pages:

4. Home dashboard
5. Transactions / payment page
6. Profile & balance page
7. Reports page

## Backend endpoints used

- `POST /auth/login`
- `POST /user/register`
- `GET /items`
- `POST /transaction/create`
- `POST /transaction/pay/:id`
- `DELETE /transaction/:id`
- `GET /user/history`
- `GET /user/total-spent`
- `PUT /user/update`
- `GET /reports/top-users`
- `GET /reports/items-sold`
- `GET /reports/monthly-sales`

## How to run

### 1. Run backend first

Open terminal in the backend folder:

```bash
npm install
npm run dev
```

Backend should run on:

```bash
http://localhost:3000
```

### 2. Run frontend

Open another terminal in this frontend folder:

```bash
npm install
npm run dev
```

Frontend should run on Vite, usually:

```bash
http://localhost:5173
```

The Vite proxy forwards frontend requests from `/api/...` to `http://localhost:3000/...`, so CORS will not be annoying during local development.

## Login note

Register a new account first from the Register page. The backend password rule is strict:

- minimum 10 characters
- at least one uppercase letter
- at least one lowercase letter
- at least one number
- at least one special character

Example password:

```text
Password123!
```
