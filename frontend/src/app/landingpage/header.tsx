import Link from "next/link";
export default function Header() {
  return (
    <header>
      <Link className="brand" href="/">
        InstituteOS
      </Link>
      <Link className="btn" href="/login">
        Sign in ↗
      </Link>
    </header>
  );
}
