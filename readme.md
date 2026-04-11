# SkillSpire Server

![Build](https://img.shields.io/badge/Build-Node%20%2B%20Express-339933?logo=node.js&logoColor=white)
![Deploy](https://img.shields.io/website?url=https%3A%2F%2Fskillspire-server-2-0.vercel.app&label=Deploy&logo=vercel)
![License](https://img.shields.io/badge/License-Not%20specified-lightgrey)

Production backend API for the SkillSpire contest platform.

This service provides authentication, role-based authorization, contest management, submissions, payments, and leaderboard data.

## Live URL

- Production: https://skillspire-server-2-0.vercel.app

## Tech Stack

- Node.js
- Express 5
- MongoDB (native driver)
- JSON Web Token (JWT)
- cookie-parser
- CORS
- dotenv

## Architecture Diagram

```mermaid
flowchart TD
	Client[Client App]
	API[Express API on Vercel]
	Auth[JWT Middleware]
	Ctrl[Route Controllers]
	DB[(MongoDB Atlas)]

	Client --> API
	API --> Auth
	Auth --> Ctrl
	Ctrl --> DB
	Ctrl --> API
```

## API Overview

### Health

- `GET /` - API health response

### Authentication

- `POST /jwt` - Create JWT and synchronize user

### Users

- `POST /users` - Create or upsert user
- `GET /users/me` - Authenticated user profile
- `GET /users` - Admin only
- `PATCH /users/role/:email` - Admin only

### Contests

- `GET /contests` - Public contest list
- `GET /contests/:id` - Contest details
- `POST /contests` - Auth required
- `PUT /contests/:id` - Auth required (owner flow)
- `DELETE /contests/:id` - Auth required (owner flow)

### Admin Contest Management

- `GET /admin/contests` - Admin only
- `PATCH /admin/contests/:id/status` - Admin only
- `DELETE /admin/contests/:id` - Admin only

### Submissions

- `POST /submissions` - Auth required
- `GET /submissions` - Auth required
- `PATCH /submissions/:id/winner` - Auth required

### Payments

- `POST /payments` - Auth required

### Public Insights

- `GET /leaderboard`
- `GET /winners`

### Creator Request Workflow

- `POST /creator-requests` - Auth required
- `GET /creator-requests/me` - Auth required
- `GET /admin/creator-requests` - Admin only
- `PATCH /admin/creator-requests/:id` - Admin only

## Environment Variables

Create `.env` in the server root:

```env
PORT=3000
MONGODB_URI=your_mongodb_connection_string
ACCESS_TOKEN_SECRET=your_secure_jwt_secret
FRONTEND_URL=https://skillspire-client-2-0.vercel.app
```

## Local Development

Install dependencies:

```bash
npm install
```

Start server:

```bash
npm start
```

## Deployment (Vercel)

This repository includes a serverless deployment setup:

- `app.js` for Express app composition
- `api/index.js` as Vercel function entry
- `vercel.json` routing all requests to the API function

Required Vercel Production Environment Variables:

- `MONGODB_URI`
- `ACCESS_TOKEN_SECRET`
- `FRONTEND_URL`

## API Request and Response Examples

### 1. Create JWT Session

Request:

```bash
curl -X POST https://skillspire-server-2-0.vercel.app/jwt \
	-H "Content-Type: application/json" \
	-d '{
		"email": "user@example.com",
		"name": "Demo User",
		"photo": ""
	}'
```

Response (200):

```json
{
	"token": "<jwt_token>",
	"role": "user"
}
```

### 2. Get Public Contests

Request:

```bash
curl "https://skillspire-server-2-0.vercel.app/contests?sort=participants&limit=5"
```

Response (200):

```json
[
	{
		"_id": "69da2fba7de589680b8e66d9",
		"name": "UI Motion Sprint",
		"status": "confirmed",
		"creatorEmail": "creator@example.com",
		"participants": 12
	}
]
```

### 3. Create Contest (Authenticated)

Request:

```bash
curl -X POST https://skillspire-server-2-0.vercel.app/contests \
	-H "Authorization: Bearer <jwt_token>" \
	-H "Content-Type: application/json" \
	-d '{
		"name": "API Design Challenge",
		"image": "https://example.com/banner.png",
		"description": "Design a production-ready REST API.",
		"taskInstruction": "Submit repo and docs",
		"type": "Coding",
		"price": 10,
		"prize": 500,
		"deadline": "2026-05-01T00:00:00.000Z"
	}'
```

Response (200):

```json
{
	"acknowledged": true,
	"insertedId": "69da31ec7de589680b8e66f1"
}
```

### 4. Approve Contest (Admin)

Request:

```bash
curl -X PATCH https://skillspire-server-2-0.vercel.app/admin/contests/69da31ec7de589680b8e66f1/status \
	-H "Authorization: Bearer <admin_jwt_token>" \
	-H "Content-Type: application/json" \
	-d '{ "status": "confirmed" }'
```

Response (200):

```json
{
	"acknowledged": true,
	"modifiedCount": 1,
	"matchedCount": 1
}
```

## Notes

- CORS is configured with credentials support.
- JWT is accepted via bearer token and cookie flows.
- The API is designed to support role-based access for User, Creator, and Admin experiences.

