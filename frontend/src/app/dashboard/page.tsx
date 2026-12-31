"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { fetchWrapper as api } from "@/lib/api-client";
type Person = {
  id: string;
  user_name: string;
  role: string;
  email: string;
  enrollment_status?: string;
};
type Course = { id: string; name: string; duration: string; fee: string };
type RecordRow = {
  id: string;
  studentName: string;
  date: string;
  status: string;
};
type Payment = {
  payment_id: number;
  student_id: string;
  course_id: string;
  amount: string;
  payment_status: string;
  payment_method: string;
};
function useData<T>(path: string, enabled = true) {
  return useQuery({
    queryKey: [path],
    queryFn: () => api.get<T>(path),
    enabled,
  });
}
function money(value: number | string) {
  return (
    "Rs. " + Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 })
  );
}
function Field({
  label,
  name,
  type = "text",
}: {
  label: string;
  name: string;
  type?: string;
}) {
  return (
    <label>
      {label}
      <input
        name={name}
        type={type}
        required
        min={type === "number" ? 0.01 : undefined}
        step={type === "number" ? ".01" : undefined}
      />
    </label>
  );
}
export default function Page() {
  const me = useData<{ userList: Person }>("/users/me");
  if (me.isLoading) return <main>Opening InstituteOS…</main>;
  if (!me.data || me.error)
    return (
      <main>
        <h2>Sign in to continue</h2>
        <p>{me.error?.message}</p>
        <a className="btn" href="/login">
          Sign in
        </a>
      </main>
    );
  return <Workspace key={me.data.userList.id} me={me.data.userList} />;
}
function Workspace({ me }: { me: Person }) {
  const admin = me.role === "admin",
    teacher = me.role === "teacher",
    student = me.role === "student";
  const items = admin
    ? ["People", "Courses", "Enrollments", "Attendance", "Payments", "Account"]
    : teacher
      ? ["Courses", "Attendance", "Account"]
      : ["Courses", "Account"];
  const [tab, change] = useState(items[0]),
    [course, setCourse] = useState(""),
    [person, setPerson] = useState(""),
    [notice, notify] = useState(""),
    [busy, setBusy] = useState(false);
  const client = useQueryClient();
  const users = useData<{ userList: Person[] }>("/users", admin);
  const people = users.data?.userList ?? [];
  const catalog = useData<Course[]>(
    teacher ? "/courses/teacher/" + me.id : "/courses",
    !student,
  );
  const mine = useData<{ data: { course: Course; status: string }[] }>(
    "/students/" + me.id + "/enrollments",
    student,
  );
  const courses = student
    ? (mine.data?.data.map((e) => e.course) ?? [])
    : (catalog.data ?? []);
  const active = courses.find((c) => c.id === course) ?? courses[0];
  const id = active?.id;
  const roster = useData<{ data: { students: Person[] } }>(
    "/courses/" + id + "/students",
    !!id && ["Payments", "Attendance", "Enrollments"].includes(tab),
  );
  const members = roster.data?.data.students ?? [];
  const records = useData<RecordRow[]>(
    "/attendance/courses/" + id,
    !!id && tab === "Attendance",
  );
  const payments = useData<Payment[]>("/payments", tab === "Payments");
  const balance = useData<{ outstanding_amount: number }>(
    "/payments/student/" + person + "/course/" + id + "/outStanding",
    !!id && !!person && tab === "Payments",
  );
  const error = [users, catalog, mine, roster, records, payments, balance].find(
    (q) => q.isEnabled && q.error,
  )?.error;
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const v = Object.fromEntries(new FormData(form));
    setBusy(true);
    notify("");
    try {
      if (tab === "People") await api.post("/auth/register", v);
      if (tab === "Courses")
        await api.post("/courses", {
          ...v,
          fee: Number(v.fee),
          teacherId: v.teacherId || undefined,
        });
      if (tab === "Enrollments")
        await api.post("/enrollments", {
          studentId: v.studentId,
          courseId: id,
        });
      if (tab === "Attendance")
        await api.post("/attendance", { ...v, courseId: id });
      if (tab === "Payments")
        await api.post("/payments", {
          student_id: person,
          course_id: id,
          payment_method: v.method,
          payment_status: "PAID",
          description: "Course fee",
          amount: Number(v.amount),
        });
      if (tab === "Account") {
        await api.post("/auth/changepassword", v);
        location.replace("/login");
        return;
      }
      form.reset();
      setPerson("");
      notify("Saved successfully.");
      await client.invalidateQueries();
    } catch (err) {
      notify((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const picker = (
    <label>
      Course
      <select
        value={id ?? ""}
        onChange={(e) => {
          setCourse(e.target.value);
          setPerson("");
          notify("");
        }}
      >
        {courses.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    </label>
  );
  const list =
    tab === "Enrollments"
      ? people.filter(
          (p) => p.role === "student" && !members.some((m) => m.id === p.id),
        )
      : members.filter((p) => p.enrollment_status === "ACTIVE");
  const rows: string[][] =
    tab === "People"
      ? people.map((p) => [p.user_name, p.email, p.role])
      : tab === "Courses"
        ? courses.map((c, i) => [
            c.name,
            c.duration,
            money(c.fee),
            mine.data?.data[i]?.status ?? "",
          ])
        : tab === "Enrollments"
          ? members.map((p) => [
              p.user_name,
              p.email,
              p.enrollment_status ?? "",
            ])
          : tab === "Attendance"
            ? (records.data ?? []).map((r) => [r.studentName, r.date, r.status])
            : tab === "Payments"
              ? (payments.data ?? [])
                  .filter((p) => p.course_id === id)
                  .map((p) => [
                    people.find((u) => u.id === p.student_id)?.user_name ??
                      p.student_id,
                    money(p.amount),
                    p.payment_method,
                    p.payment_status,
                  ])
              : [];
  const scoped = ["Enrollments", "Attendance", "Payments"].includes(tab);
  return (
    <>
      <header>
        <a className="brand" href="/">
          InstituteOS
        </a>
        <button
          className="text"
          onClick={async () => {
            try {
              await api.post("/auth/logout", {});
              client.clear();
              location.replace("/login");
            } catch {
              notify("Could not sign out. Try again.");
            }
          }}
        >
          Sign out ↗
        </button>
      </header>
      <main className="work">
        <aside>
          <div className="label">{me.role}</div>
          <h3>{me.user_name}</h3>
          <nav>
            {items.map((t) => (
              <button
                disabled={busy}
                aria-pressed={tab === t}
                key={t}
                onClick={() => {
                  change(t);
                  notify("");
                  setPerson("");
                }}
              >
                {t}
              </button>
            ))}
          </nav>
        </aside>
        <div className="content">
          <h2>{tab}</h2>
          {scoped &&
            (id ? (
              picker
            ) : (
              <p>
                {catalog.isLoading
                  ? "Loading courses…"
                  : "No courses available yet."}
              </p>
            ))}
          {(notice || error) && <p role="status">{notice || error?.message}</p>}
          {(!scoped || id) &&
            (admin || tab === "Attendance" || tab === "Account") && (
              <section>
                <h3>
                  {
                    {
                      People: "Create account",
                      Courses: "Add course",
                      Enrollments: "Enroll student",
                      Attendance: "Mark attendance",
                      Payments: "Record payment",
                      Account: "Change password",
                    }[tab]
                  }
                </h3>
                <form className="gridform" key={tab + id} onSubmit={save}>
                  {tab === "People" && (
                    <>
                      <Field label="Full name" name="user_name" />
                      <Field label="Email" name="email" type="email" />
                      <Field label="Phone" name="phone" type="tel" />
                      <label>
                        Role
                        <select name="role">
                          {["student", "teacher", "staff", "admin"].map((r) => (
                            <option key={r}>{r}</option>
                          ))}
                        </select>
                      </label>
                      <Field
                        label="Initial password"
                        type="password"
                        name="password"
                      />
                      <small>
                        Use at least 8 characters, including a capital letter,
                        number and symbol.
                      </small>
                    </>
                  )}
                  {tab === "Courses" && (
                    <>
                      <Field name="name" label="Course name" />
                      <Field name="duration" label="Duration" />
                      <Field name="description" label="Description" />
                      <Field name="fee" type="number" label="Fee (NPR)" />
                      <label>
                        Teacher
                        <select name="teacherId">
                          <option value="">Unassigned</option>
                          {people
                            .filter((p) => p.role === "teacher")
                            .map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.user_name}
                              </option>
                            ))}
                        </select>
                      </label>
                    </>
                  )}
                  {scoped && (
                    <label>
                      Student
                      <select
                        required
                        name="studentId"
                        value={person}
                        onChange={(e) => setPerson(e.target.value)}
                      >
                        <option value="">
                          {list.length
                            ? "Choose student"
                            : "No eligible students"}
                        </option>
                        {list.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.user_name} · {p.email}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {tab === "Attendance" && (
                    <>
                      <Field type="date" label="Class date" name="date" />
                      <label>
                        Status
                        <select name="status">
                          <option>PRESENT</option>
                          <option>ABSENT</option>
                          <option>LATE</option>
                        </select>
                      </label>
                    </>
                  )}
                  {tab === "Payments" && (
                    <>
                      <Field name="amount" type="number" label="Amount (NPR)" />
                      <label>
                        Payment method
                        <select name="method">
                          <option>CASH</option>
                          <option>BANK</option>
                        </select>
                      </label>
                      {person && balance.data && (
                        <p>
                          Outstanding {money(balance.data.outstanding_amount)}
                        </p>
                      )}
                    </>
                  )}
                  {tab === "Account" && (
                    <>
                      <Field
                        name="oldPassword"
                        label="Current password"
                        type="password"
                      />
                      <Field
                        name="newPassword"
                        label="New password"
                        type="password"
                      />
                      <Field
                        name="confirmNewPassword"
                        label="Confirm password"
                        type="password"
                      />
                    </>
                  )}
                  <button disabled={busy}>{busy ? "Saving…" : "Save"}</button>
                </form>
              </section>
            )}
          {tab !== "Account" && (
            <section>
              <h3>
                {tab} · {rows.length}
              </h3>
              {!rows.length && <p>No records to display.</p>}
              {rows.map((row, i) => (
                <div className="line" key={i}>
                  {row.filter(Boolean).map((t, j) => (
                    <span key={j}>{t}</span>
                  ))}
                </div>
              ))}
            </section>
          )}
        </div>
      </main>
    </>
  );
}
