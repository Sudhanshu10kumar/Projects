# Rock-Paper-Scissors — Full Stack (Node + Express + MySQL)

## Quick start

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create the database and tables:
   - Start MySQL and run the SQL in `sql/init.sql` (or copy/paste the commands).

3. Configure `.env`:
   ```
   DB_HOST=localhost
   DB_USER=root
   DB_PASS=your_mysql_password
   DB_NAME=rpsdb
   JWT_SECRET=some_long_secret
   PORT=3000
   ```

4. Start the server:
   ```bash
   npm start
   ```

5. Open `http://localhost:3000` in your browser.

## Features

- Register / Login (JWT)
- Play rounds vs CPU
- Stats persisted in MySQL (per user)
- Reset your stats (requires login)
