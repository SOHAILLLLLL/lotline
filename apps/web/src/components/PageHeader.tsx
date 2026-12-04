export function PageHeader({ title, intro }: { title: string; intro?: string }) {
  return (
    <header className="mb-6">
      <h1 className="text-3xl font-bold">{title}</h1>
      {intro !== undefined && <p className="mt-2 max-w-3xl text-muted">{intro}</p>}
    </header>
  );
}
