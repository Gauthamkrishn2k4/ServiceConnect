export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 text-sm text-slate-500 sm:px-6">
        <p>© {new Date().getFullYear()} ServiceConnect — find trusted local service professionals.</p>
        <p className="mt-1 text-xs">Payments are not processed on this platform; quoted rates are indicative.</p>
      </div>
    </footer>
  );
}
