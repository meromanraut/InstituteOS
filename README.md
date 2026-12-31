# InstituteOS

A local development release for managing courses, students, attendance and fees. The backend is NestJS with PostgreSQL and TypeORM. The web app uses Next.js, React, TanStack Query and Axios. Both apps use npm.

## Start on macOS

Use Node.js 24, npm and Docker Desktop with Compose v2. Open Docker Desktop first. In Terminal, go to the extracted folder containing this README and the root package.json.

```sh
npm run setup
npm run db
npm run seed
npm run dev
```

1. Setup installs both applications from their lockfiles. It generates a private backend/.env if one does not exist. Keep this file local. Leave the example files unchanged.
2. The database command starts a separate PostgreSQL 16 container on 127.0.0.1 port 5442. A named Docker volume keeps the database between sessions.
3. Seed builds the backend, initializes local tables and creates the first administrator. Running it again leaves an existing administrator unchanged.
4. Wait for both servers. Open [InstituteOS](http://localhost:3000) and click **Sign in**. Open backend/.env locally and use ADMIN_EMAIL and ADMIN_PASSWORD. Change the password in Account. The original generated password then stops working. Do not post the .env file or share screenshots of it.

Use localhost consistently in the browser. [API documentation](http://localhost:4000/api) is available while the backend runs. The API root returns InstituteOS API.

## Try a complete workflow

1. In People, create a teacher and a student with separate email addresses. Use at least eight characters with an uppercase letter, number and symbol for each password.
2. In Courses, create a course with a positive fee and choose a teacher.
3. In Enrollments, select that course and add the student.
4. In Attendance, choose the course, student, date and status. Each enrollment can have one record per day.
5. In Payments, choose the course and student. Review the outstanding amount and record a cash or bank payment. The selected course's history appears below.
6. Sign out and use the teacher account to check assigned courses and attendance. Student accounts show their enrollments. Staff currently see the course catalog and Account. Signing out revokes all sessions for that account.

## Next time

Press Control+C to close the application servers. Run npm run stop to stop PostgreSQL. To resume, run npm run db and npm run dev. Preserve the original .env and database volume together. Do not regenerate the database password while reusing the same volume.

## Checks

- Run npm run build from the root to build both applications.
- Run npm test for the backend component and regression tests.
- Optional integration check for a disposable local database only. With both servers running and the original seed credentials still active, run node scripts/smoke.mjs. It creates persistent sample records, checks permissions, attendance, two course balances and session revocation. Do not run this against real records.

## Configuration and limits

- The frontend defaults to http://localhost:4000. To customize, copy frontend/.env.example to frontend/.env.local and adjust NEXT_PUBLIC_API_URL. Set WEB_ORIGIN and API_ORIGIN on the backend to the corresponding browser origins.
- Password recovery needs MAIL_HOST, MAIL_PORT, MAIL_SECURE, MAIL_USER, MAIL_PASSWORD and MAIL_FROM. Restart after editing. Without SMTP, normal sign-in works and the recovery API reports that mail is unavailable.
- eSewa is an optional backend integration. Its initiation and verification require gateway configuration in backend/.env. Use sandbox credentials only. Live payments, callbacks and reconciliation have not been validated. The web form records manual payments only.
- This release supports viewing and adding records in the browser. Several editing and deletion operations remain API-only. Back up data before deleting records.
- Use a fresh development database. DB_SYNC=true allows TypeORM to change tables on startup. Never point it at an existing production database. Formal migrations, production security review, payment concurrency and recovery testing are still needed before deployment.
- Original Git folders, private settings, installed dependencies, test databases and build outputs are excluded. Review staged paths before publishing. Rotate any genuine credentials shared in the old archive.
