# Visitor Pass Management System 

A full-stack digital visitor management system built with MongoDB, Express, React, and Node.js.

## Setup Guide
### 1. Backend setup

cd backend
npm install
npm run seed
npm run dev

This creates the following accounts:

| Role     | Email                  | Password     |
|----------|------------------------|--------------|
| Admin    | admin@test.com         | admin123     |
| Security | security@test.com      | security123  |
| Employee | employee@test.com      | employee123  |

It also creates 3 visitors, 1 appointment, 1 pass, and 1 check log.
Backend runs on http://localhost:5000

### 2. Frontend setup

cd ../frontend
npm install
npm start

Frontend runs on http://localhost:3000


### Demo Data
### (role -> mail id -> password)
Admin -> admin@test.com  -> admin123   
Security -> security@test.com  -> security123  
Employee -> employee@test.com  -> employee123