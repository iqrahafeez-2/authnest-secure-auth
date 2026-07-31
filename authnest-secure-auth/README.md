# AuthNest — Signup, Login, Protected Pages, and Logout

AuthNest is a complete full-stack authentication project. It connects
responsive signup and login forms to a FastAPI backend with secure password
hashing, expiring JWT authentication, a protected dashboard, and logout.

## Internship Information

- **Internee:** Iqra Hafeez
- **Internee ID:** NFS-2607-0324
- **Track:** Full Stack Web Development
- **Week:** 2
- **Task:** Authentication Flow (Signup, Login, Protected Pages)

## Recommended Repository Name

```text
authnest-secure-auth
```

## Requirements Covered

### Signup and Login Forms

- Required-field validation
- Email-format validation
- Full-name validation
- Password confirmation
- Password-strength rules
- Visible loading state while submitting
- Friendly backend validation messages
- Duplicate-email handling
- Incorrect-credentials handling

### Secure Backend Authentication

- Passwords are hashed with Argon2 through `argon2-cffi`
- Password hashes are stored in SQLite
- Plain-text passwords are never saved
- FastAPI issues a signed JWT after successful login
- JWTs include issue time and expiration time
- A private signing secret is generated automatically on first run

### Secure Frontend Token Storage

The JWT is stored in an:

```text
HttpOnly + SameSite=Strict cookie
```

This is safer than storing the token in `localStorage` because frontend
JavaScript cannot read or copy the cookie.

The browser attaches the cookie automatically to same-origin authenticated
requests. The frontend also explicitly uses:

```javascript
credentials: "same-origin"
```

For an HTTPS deployment, set:

```text
AUTHNEST_COOKIE_SECURE=true
```

### Protected Page and API

Protected frontend route:

```text
/dashboard
```

Protected backend endpoints:

```text
GET /api/auth/me
GET /api/dashboard
```

An unauthenticated visitor who enters `/dashboard` is redirected to login.

### Logout

Logout calls:

```text
POST /api/auth/logout
```

The backend deletes the authentication cookie. After logout, the protected
dashboard cannot be opened until the user logs in again.

## Technology Stack

### Frontend

- HTML5
- CSS3
- Plain JavaScript
- Fetch API

### Backend

- Python
- FastAPI
- Pydantic validation
- Uvicorn
- argon2-cffi

### Authentication

- Argon2 password hashing
- JWT authentication
- HttpOnly cookie storage
- SameSite=Strict cookie policy
- JWT expiration

### Database

- SQLite

SQLite is built into Python and does not require installing a separate database
server.

## Project Structure

```text
authnest-secure-auth/
│
├── app/
│   ├── __init__.py
│   ├── database.py
│   ├── main.py
│   ├── schemas.py
│   └── security.py
│
├── frontend/
│   ├── css/
│   │   └── styles.css
│   ├── js/
│   │   ├── auth.js
│   │   └── dashboard.js
│   ├── dashboard.html
│   └── index.html
│
├── .gitignore
├── README.md
├── requirements.txt
└── run.py
```

Files created automatically on first run:

```text
authnest.db
.authnest_secret
```

Both files are excluded from Git by `.gitignore`.

## Authentication API Endpoints

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/signup` | Public | Create an account |
| POST | `/api/auth/login` | Public | Verify password and create JWT session |
| GET | `/api/auth/me` | Protected | Return current user |
| GET | `/api/dashboard` | Protected | Return protected dashboard information |
| POST | `/api/auth/logout` | Public | Delete the session cookie |
| GET | `/api/health` | Public | Confirm backend status |

FastAPI documentation:

```text
http://127.0.0.1:8000/docs
```

## Run in VS Code

### 1. Extract the ZIP

Extract the ZIP before opening it.

### 2. Open the Correct Folder

In VS Code:

1. Click **File**.
2. Click **Open Folder**.
3. Select `authnest-secure-auth`.
4. Click **Select Folder**.

### 3. Open the VS Code Terminal

Click:

```text
Terminal → New Terminal
```

The terminal path must end with:

```text
authnest-secure-auth
```

### 4. Create a Virtual Environment

```bash
python -m venv .venv
```

If `python` is not recognized:

```bash
py -m venv .venv
```

### 5. Activate the Virtual Environment

#### Windows PowerShell

```powershell
.venv\Scripts\Activate.ps1
```

If PowerShell blocks activation:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

Then run:

```powershell
.venv\Scripts\Activate.ps1
```

#### Windows Command Prompt

```cmd
.venv\Scripts\activate
```

The terminal should now begin with:

```text
(.venv)
```

### 6. Install Packages

```bash
pip install -r requirements.txt
```

### 7. Start the Project

```bash
python run.py
```

Or:

```bash
py run.py
```

### 8. Open the Website

```text
http://127.0.0.1:8000
```

Do not use Live Server. FastAPI serves both the frontend and backend.

## Test the Required Authentication Flow

### Signup

1. Open the **Create account** tab.
2. Enter a full name.
3. Enter a unique email.
4. Enter a password satisfying all rules.
5. Confirm the password.
6. Select the checkbox.
7. Click **Create secure account**.
8. The backend hashes the password and saves the account.

Example password:

```text
Secure123
```

### Login

1. Enter the registered email.
2. Enter the correct password.
3. Click **Login securely**.
4. The backend verifies the Argon2 hash.
5. It creates an expiring JWT.
6. It stores the JWT in an HttpOnly cookie.
7. The browser opens `/dashboard`.

### Protected Page

The dashboard requests protected information from:

```text
GET /api/dashboard
```

The browser automatically attaches the HttpOnly cookie.

### Logout

1. Click **Logout** or **Test logout**.
2. The backend deletes the JWT cookie.
3. The browser returns to the login page.

### Confirm the Dashboard Is Blocked

After logout, manually enter:

```text
http://127.0.0.1:8000/dashboard
```

The backend redirects you to login with this message:

```text
You must log in before opening the protected dashboard.
```

## Database Inspection

The `authnest.db` database is created in the main project folder.

The users table contains:

- User ID
- Full name
- Email
- Password hash
- Account-created time
- Last-login time

It does not contain the original password.

A stored Argon2 password hash begins with text similar to:

```text
$argon2id$
```

## Reset the Project

To remove all accounts:

1. Stop the server with `Ctrl + C`.
2. Delete:

```text
authnest.db
```

3. Start the server again.

To create a new JWT signing secret:

1. Stop the server.
2. Delete:

```text
.authnest_secret
```

3. Restart the project.

Deleting the signing secret invalidates JWTs created with the old secret.

## Push to GitHub

### Create a New Repository

Create a public GitHub repository named:

```text
authnest-secure-auth
```

Do not initialize it with another README or `.gitignore`.

### Git Commands

Run inside the project folder:

```bash
git init
git add .
git commit -m "Build secure AuthNest authentication flow"
git branch -M main
git remote add origin https://github.com/YOUR-GITHUB-USERNAME/authnest-secure-auth.git
git push -u origin main
```

Replace `YOUR-GITHUB-USERNAME` with the actual GitHub username.

Submission URL:

```text
https://github.com/YOUR-GITHUB-USERNAME/authnest-secure-auth
```

## Video Demonstration Order

Record this exact sequence:

1. Introduce AuthNest and the technology stack.
2. Open the signup tab.
3. Submit empty fields to show client-side validation.
4. Enter a weak password to show password rules.
5. Enter valid information and create the account.
6. Explain that the backend hashes the password.
7. Log in with the new account.
8. Show automatic navigation to `/dashboard`.
9. Show the protected user and security information.
10. Open `/docs` and show the auth endpoints.
11. Click logout.
12. Show that the session is cleared.
13. Manually enter `/dashboard`.
14. Show redirection back to login.
15. Resize the pages for desktop, tablet, and mobile.
16. Show the GitHub repository.

## LinkedIn Post

I completed my Week 2 authentication task at NeuroFive Solutions by building
AuthNest, a full-stack signup, login, protected-dashboard, and logout system.

The FastAPI backend validates account data, hashes passwords using Argon2,
stores users in SQLite, and issues expiring JWTs after successful login. The JWT
is stored in an HttpOnly SameSite cookie, automatically attached to protected
requests, and removed during logout.

The responsive frontend includes client-side validation, live password rules,
loading and error states, protected-route redirection, and a personalized
dashboard.

GitHub: [ADD GITHUB LINK]

#FullStackDevelopment #FastAPI #Python #JavaScript #Authentication #JWT
#Argon2 #CyberSecurity #SQLite #Internship #NeuroFiveSolutions

## Portal Submission

Submit:

```text
https://github.com/YOUR-GITHUB-USERNAME/authnest-secure-auth
```
