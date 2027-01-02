// Run only on a disposable local test database. Creates sample data.
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
loadEnvFile(fileURLToPath(new URL("../backend/.env", import.meta.url)));
const origin = "http://127.0.0.1:" + process.env.PORT;
let cookie = "";
async function call(
  path,
  data,
  expected,
  method = data ? "POST" : "GET",
  full = false,
) {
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
  assert.equal(value.success, res.ok);
  if (!res.ok) assert.equal(value.statusCode, res.status);
  return full ? value : value.data;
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
const studentId = (await call("/students", account)).id;
const teacher = {
  ...account,
  email: randomUUID() + "@example.com",
  role: "teacher",
  user_name: "Test Teacher",
};
await call("/auth/register", teacher);
const teacherId = (
  await call("/users?role=teacher&search=" + encodeURIComponent(teacher.email))
)[0].id;
const ids = [];
for (const name of ["Mathematics", "Science"]) {
  const courseId = (
    await call("/courses", {
      name,
      teacherId: ids.length ? undefined : teacherId,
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
const search = encodeURIComponent(account.email);
for (const endpoint of [
  "users",
  "students",
  "courses",
  "enrollments",
  "attendance",
  "payments",
]) {
  const result = await call(
    "/" + endpoint + "?limit=1&page=1",
    undefined,
    200,
    "GET",
    true,
  );
  assert.equal(result.data.length, 1);
  assert.ok(result.meta.total >= 1);
  assert.equal(result.meta.totalPages, result.meta.total);
  assert.equal(result.meta.hasNext, result.meta.total > 1);
  assert.doesNotMatch(
    JSON.stringify(result.data),
    /"(password|sessionVersion)":/,
  );
  await call("/" + endpoint + "?sortBy=unknown", undefined, 400);
}
for (const fields of [
  "limit=101",
  "order=invalid",
  "page=0",
  "page=1.5",
  "extra=1",
  "page=1&page=2",
])
  await call("/students?" + fields, undefined, 400);
await call("/attendance?date=2026-02-30", undefined, 400);
await call("/payments?studentId=bad", undefined, 400);
await call("/users?role=bad", undefined, 400);
assert.equal(
  (await call("/users?role=student&search=" + search))[0].id,
  studentId,
);
assert.equal(
  (await call("/students?search=" + search + "&sortBy=user_name&order=ASC"))[0]
    .id,
  studentId,
);
assert.equal((await call("/students?search=%25")).length, 0);
assert.equal(
  (await call("/courses?search=Mathematics"))[0].name,
  "Mathematics",
);
const url =
  "/enrollments?studentId=" +
  studentId +
  "&status=ACTIVE&sortBy=id&order=ASC&limit=1";
const first = await call(url, undefined, 200, "GET", true);
assert.equal(first.meta.total, 2);
assert.equal(first.data[0].student.email, account.email);
assert.ok((await call(url + "&page=2"))[0].id > first.data[0].id);
assert.deepEqual(await call(url + "&page=3"), []);
assert.equal(
  (
    await call(
      "/attendance?date=2026-12-01&status=PRESENT&studentId=" + studentId,
    )
  )[0].enrollment.student.id,
  studentId,
);
assert.equal(
  (await call("/payments?method=CASH&status=PAID&courseId=" + ids[0]))[0]
    .student.id,
  studentId,
);
await call("/auth/login", { email: teacher.email, password: teacher.password });
for (const list of ["attendance", "enrollments"]) {
  const allowed = await call(
    "/" + list + "?studentId=" + studentId,
    undefined,
    200,
    "GET",
    true,
  );
  assert.equal(allowed.meta.total, 1);
  assert.equal(
    allowed.data[0].course?.id ?? allowed.data[0].enrollment.course.id,
    ids[0],
  );
  assert.deepEqual(await call("/" + list + "?courseId=" + ids[1]), []);
}
await call("/auth/login", { email: account.email, password: account.password });
await call("/users/me");
await call("/payments", undefined, 403);
await call("/attendance", undefined, 403);
await call("/enrollments", undefined, 403);
await call("/users/" + studentId, { role: "admin" }, 403, "PATCH");
const old = cookie;
await call("/auth/logout", {});
cookie = old;
await call("/users/me", undefined, 401);
cookie = admin;
await call("/users/me");
console.log("All checks passed.");
