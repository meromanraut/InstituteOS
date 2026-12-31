// Run only on a disposable local test database. Creates sample data.
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
loadEnvFile(fileURLToPath(new URL("../backend/.env", import.meta.url)));
const origin = "http://127.0.0.1:" + process.env.PORT;
let cookie = "";
async function call(path, data, expected, method = data ? "POST" : "GET") {
  const res = await fetch(origin + path, {
    method,
    headers: { "Content-Type": "application/json", cookie },
    body: JSON.stringify(data),
  });
  const value = await res.json();
  if (expected ? res.status !== expected : !res.ok)
    throw Error(path + " " + res.status + " " + value.message);
  if (res.headers.has("set-cookie"))
    cookie = res.headers.get("set-cookie").split(";")[0];
  console.log(method, path, res.status);
  return value;
}
await call("/payments", undefined, 401);
await call("/auth/login", {
  email: process.env.ADMIN_EMAIL,
  password: process.env.ADMIN_PASSWORD,
});
const admin = cookie;
const account = {
  user_name: "Test Student",
  email: randomUUID() + "@example.com",
  phone: "9800000000",
  password: "Test9!" + randomUUID(),
};
const studentId = (await call("/students", account)).data.id;
const ids = [];
for (const name of ["Mathematics", "Science"]) {
  const courseId = (
    await call("/courses", {
      name,
      description: "Sample",
      duration: "2 months",
      fee: 5000,
    })
  ).id;
  ids.push(courseId);
  await call("/enrollments", { studentId, courseId });
}
await call("/attendance", {
  studentId,
  courseId: ids[0],
  date: "2026-12-01",
  status: "PRESENT",
});
await call("/payments", {
  student_id: studentId,
  course_id: ids[0],
  amount: 3000,
  payment_status: "PAID",
  payment_method: "CASH",
});
for (const [i, id] of ids.entries()) {
  const balance = await call(
    "/payments/student/" + studentId + "/course/" + id + "/outStanding",
  );
  assert.equal(balance.outstanding_amount, i ? 5000 : 2000);
}
await call("/auth/login", { email: account.email, password: account.password });
await call("/users/me");
await call("/payments", undefined, 403);
await call("/users/" + studentId, { role: "admin" }, 403, "PATCH");
const old = cookie;
await call("/auth/logout", {});
cookie = old;
await call("/users/me", undefined, 401);
cookie = admin;
await call("/users/me");
console.log("All checks passed.");
