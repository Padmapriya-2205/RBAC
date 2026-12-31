export function PageState({
  loading,
  error,
}: {
  loading: boolean;
  error: string;
}) {
  return (
    <>
      {loading && <p className="notice">Loading…</p>}
      {error && <p className="notice error">{error}</p>}
    </>
  );
}
