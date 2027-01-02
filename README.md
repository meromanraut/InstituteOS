# InstituteOS

A full-stack Institute Management System for managing students, courses, enrollments, attendance and fee payments.

Built with a modular NestJS backend, PostgreSQL database and Next.js frontend.

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=flat&logo=nestjs&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat&logo=nextdotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat&logo=docker&logoColor=white)

## Features

- JWT authentication and role-based access control
- Student, teacher and course management
- Enrollment and attendance tracking
- Fee management and outstanding balance calculation
- eSewa sandbox integration
- Pagination, searching, sorting and filtering
- Request validation and global exception handling
- Swagger API documentation

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Backend | NestJS, TypeScript, TypeORM |
| Frontend | Next.js, React, TanStack Query, Axios |
| Database | PostgreSQL |
| Authentication | JWT, bcrypt |
| Tools | Docker, Swagger, Vitest |

## Getting Started

**Prerequisites:** Node.js 24, npm and Docker.

```bash
git clone https://github.com/meromanraut/InstituteOS.git
cd InstituteOS

npm run setup
npm run db
npm run seed
npm run dev
```

Administrator credentials are generated in `backend/.env`.

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend | http://localhost:4000 |
| Swagger | http://localhost:4000/api |

## Project Status

Under active development. This learning project focuses on backend engineering, RESTful API design, authentication and relational database management.

## Author

**Roman Raut**

[Portfolio](https://romanraut.com.np) · [GitHub](https://github.com/meromanraut) · [LinkedIn](https://www.linkedin.com/in/meromanraut/)