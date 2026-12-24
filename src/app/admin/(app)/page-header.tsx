export function PageHeader({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="-mx-4 mb-8 flex flex-wrap items-center gap-3 border-b border-separator px-4 py-5 md:-mx-12 md:px-12">
      <div className="mr-auto">
        <h1 className="text-2xl font-medium">{title}</h1>
        {sub && <p className="mt-1 max-w-2xl text-sm text-subtle">{sub}</p>}
      </div>
      {children}
    </header>
  );
}

export const listBox = "divide-y divide-separator overflow-hidden rounded-xl border border-separator";
