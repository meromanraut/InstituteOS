import Header from "./header";
import Link from "next/link";
export default function LandingPage() {
  return (
    <>
      <Header />
      <main className="hero">
        <div>
          <span className="label">Institute management</span>
          <h1>
            One place for
            <br />
            your <em>institute.</em>
          </h1>
          <p>
            Set up courses, enroll students, mark attendance and keep track of
            fees in one shared workspace.
          </p>
          <Link className="btn" href="/login">
            Open workspace →
          </Link>
        </div>
        <section className="cover">
          <div className="sheet">
            <span className="label">Inside InstituteOS</span>
            {[
              "People & roles",
              "Courses",
              "Enrollments",
              "Attendance",
              "Payments",
            ].map((title, i) => (
              <div className="line" key={title}>
                <b>0{i + 1}</b>
                {title}
              </div>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
