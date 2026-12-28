import Link from "next/link";

export default function Home() {
  return (
    <main className="landing">
      <nav className="nav">
        <span className="brand">hello<span>stranger</span></span>
        <span className="nav-note">Anonymous · Text only</span>
      </nav>

      <section className="hero">
        <div className="eyebrow">A little less alone</div>
        <h1>Somewhere out there,<br />
          <em>someone’s</em> awake too.
        </h1>
        <p className="intro">
          No profiles. No pressure. Just a real conversation with a random stranger.
        </p>
        <Link className="start" href="/chat">
          Start chatting ↗
        </Link>
        <p className="fine">Text-only conversations · Be kind · Stay anonymous</p>
      </section>

      <footer>
        <span>hellostranger</span>
        <span>Talk to someone new.</span>
      </footer>
    </main>
  );
}
