import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import NavDropdowns from "./NavDropdowns";
import NavAuthControls from "./NavAuthControls";

export default async function NavBar() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div
      style={{
        maxWidth: "1120px",
        margin: "0 auto",
        padding: "0 1.5rem",
        height: "3.5rem",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "1rem",
      }}
    >
      <Link href="/" style={{ textDecoration: "none", flexShrink: 0 }}>
        <span
          style={{
            fontFamily: "'Cormorant Garamond', Georgia, serif",
            fontSize: "clamp(1rem, 4vw, 1.375rem)",
            fontWeight: 600,
            color: "var(--text-primary)",
            letterSpacing: "0.01em",
            whiteSpace: "nowrap",
          }}
        >
          Fin<span style={{ color: "var(--accent)" }}>VISTA</span>
        </span>
      </Link>

      <NavDropdowns />

      <NavAuthControls user={user} />
    </div>
  );
}
