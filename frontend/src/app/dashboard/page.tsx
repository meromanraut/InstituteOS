"use client";
import Link from "next/link";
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
        <Link className="btn" href="/login">
          Sign in
        </Link>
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
  const userPath = tab === "Courses" ? "/users?role=teacher" : "/students";
  const users = useQuery({
    queryKey: ["options", userPath],
    queryFn: () => api.options<Person>(userPath),
    enabled: admin && ["Courses", "Enrollments"].includes(tab),
  });
  const people = users.data ?? [];
  const scoped = ["Enrollments", "Attendance", "Payments"].includes(tab);
  const coursePath = teacher ? "/courses?teacherId=" + me.id : "/courses";
  const catalog = useQuery({
    queryKey: ["options", coursePath],
    queryFn: () => api.options<Course>(coursePath),
    enabled: scoped,
  });
  const mine = useData<{ course: Course; status: string }[]>(
    "/students/" + me.id + "/enrollments",
    student,
  );
  const courses = catalog.data ?? [];
  const active = courses.find((c) => c.id === course) ?? courses[0];
  const id = active?.id;
  const roster = useData<{ students: Person[] }>(
    "/courses/" + id + "/students",
    !!id && ["Payments", "Attendance", "Enrollments"].includes(tab),
  );
  const members = roster.data?.students ?? [];
  const balance = useData<{ outstanding_amount: number }>(
    "/payments/student/" + person + "/course/" + id + "/outStanding",
    !!id && !!person && tab === "Payments",
  );
  const error = [users, catalog, mine, roster, balance].find(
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
  return (
    <>
      <header>
        <Link className="brand" href="/">
          InstituteOS
        </Link>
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
          {tab !== "Account" &&
            (student ? (
              <section>
                <h3>My courses</h3>
                {mine.data?.map(({ course: c, status }) => (
                  <div key={c.id} className="line">
                    <span>{c.name}</span>
                    <span>{c.duration}</span>
                    <span>{money(c.fee)}</span>
                    <span>{status}</span>
                  </div>
                ))}
                {mine.data?.length === 0 && <p>No records to display.</p>}
              </section>
            ) : (
              (!scoped || id) && (
                <Records
                  key={tab + (scoped ? id : "")}
                  tab={tab}
                  courseId={scoped ? id : undefined}
                  teacherId={teacher ? me.id : undefined}
                />
              )
            ))}
        </div>
      </main>
    </>
  );
}
type Entry = {
  id?: string | number;
  payment_id?: number;
  student?: Person;
  enrollment?: { student: Person };
  user_name?: string;
  role?: string;
  email?: string;
  name?: string;
  duration?: string;
  status?: string;
  date?: string;
  payment_status?: string;
  payment_method?: string;
  fee?: string;
  amount?: string;
};
type View = {
  path: string;
  sort: string[];
  filters?: string[];
  desc?: boolean;
  row: (e: Entry) => Array<string | undefined>;
};
const views: Record<string, View> = {
  People: {
    path: "/users",
    sort: ["user_name", "email", "role", "created_at"],
    filters: ["admin", "student", "teacher", "staff"],
    row: (e) => [e.user_name, e.email, e.role],
  },
  Courses: {
    path: "/courses",
    sort: ["name", "duration", "fee"],
    row: (e) => [e.name, e.duration, money(e.fee!)],
  },
  Enrollments: {
    path: "/enrollments",
    sort: ["enrollment_date", "status"],
    desc: true,
    filters: ["ACTIVE", "DROPPED", "SUSPEND", "COMPLETED"],
    row: (e) => [e.student?.user_name, e.student?.email, e.status],
  },
  Attendance: {
    path: "/attendance",
    sort: ["date", "status"],
    desc: true,
    filters: ["PRESENT", "ABSENT", "LATE"],
    row: (e) => [e.enrollment?.student.user_name, e.date, e.status],
  },
  Payments: {
    path: "/payments",
    sort: ["payment_date", "amount", "payment_status", "payment_method"],
    desc: true,
    filters: ["PAID", "PENDING"],
    row: (e) => [
      e.student?.user_name,
      money(e.amount!),
      e.payment_method,
      e.payment_status,
    ],
  },
};
function Records({
  tab,
  courseId,
  teacherId,
}: {
  tab: string;
  courseId?: string;
  teacherId?: string;
}) {
  const view = views[tab];
  const [page, setPage] = useState(1);
  const [options, setOptions] = useState({
    search: "",
    sortBy: view.sort[0],
    order: view.desc ? "DESC" : "ASC",
    filter: "",
  });
  const { filter, ...rest } = options;
  const params = new URLSearchParams({
    ...rest,
    page: String(page),
    limit: "10",
  });
  if (courseId) params.set("courseId", courseId);
  if (teacherId && tab === "Courses") params.set("teacherId", teacherId);
  if (filter) params.set(tab === "People" ? "role" : "status", filter);
  const path = view.path + "?" + params;
  const { data, error, isLoading } = useQuery({
    queryKey: ["records", path],
    queryFn: () => api.page<Entry>(path),
  });
  const meta = data?.meta;
  return (
    <section>
      <h3>
        {tab}
        {meta && " · " + meta.total}
      </h3>
      <form
        className="record-tools"
        onSubmit={(event) => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          setOptions({
            search: String(fields.get("search")).trim(),
            sortBy: String(fields.get("sortBy")),
            order: String(fields.get("order")),
            filter: String(fields.get("filter") ?? ""),
          });
          setPage(1);
        }}
      >
        <label>
          Search
          <input
            type="search"
            name="search"
            maxLength={100}
            placeholder={tab === "Courses" ? "Course or teacher" : "Name"}
          />
        </label>
        {view.filters && (
          <label>
            {tab === "People" ? "Role" : "Status"}
            <select name="filter">
              <option value="">All</option>
              {view.filters.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        )}
        <label>
          Sort by
          <select name="sortBy">
            {view.sort.map((v) => (
              <option value={v} key={v}>
                {v.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </label>
        <label>
          Order
          <select name="order" defaultValue={options.order}>
            <option value="ASC">Ascending</option>
            <option value="DESC">Descending</option>
          </select>
        </label>
        <button>Apply</button>
      </form>
      {isLoading && <p role="status">Loading…</p>}
      {error && <p role="alert">{error.message}</p>}
      {data?.data.length === 0 && <p>No matching records.</p>}
      {data?.data.map((e) => (
        <div className="line" key={e.id ?? e.payment_id}>
          {view.row(e).map((v, i) => (
            <span key={i}>{v}</span>
          ))}
        </div>
      ))}
      {meta && (meta.totalPages > 1 || page > 1) && (
        <div className="line">
          <button
            disabled={!meta.hasPrevious}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>
          <span aria-live="polite">
            Page {page} of {meta.totalPages}
          </span>
          <button disabled={!meta.hasNext} onClick={() => setPage(page + 1)}>
            Next
          </button>
        </div>
      )}
    </section>
  );
}
