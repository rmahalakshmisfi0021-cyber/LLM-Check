export default function LogoutPage({ onLogin }) {
  return (
    <main className="logout-page">
      <section className="logout-card" aria-labelledby="logout-heading">
        <h1 id="logout-heading">You have been logged out</h1>
        <p>Your session has ended safely. Thank you for using Employee Grid.</p>
        <button type="button" onClick={onLogin}>
          Log back in
        </button>
      </section>
    </main>
  );
}
