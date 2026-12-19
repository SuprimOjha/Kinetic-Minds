export default function StatsLoading() {
  return (
    <div className="min-h-dvh bg-canvas">
      <SidebarFake />
      <main>
        <section className="tile-light border-b border-hairline !py-12">
          <div className="content-narrow">
            <div className="skeleton h-10 w-64" />
            <div className="skeleton mt-4 h-6 w-96 max-w-full" />
          </div>
        </section>
        <section className="tile-parchment !py-12">
          <div className="content-narrow grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="utility-card space-y-4">
                <div className="skeleton h-3 w-24" />
                <div className="skeleton h-10 w-20" />
                <div className="skeleton h-3 w-32" />
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

function SidebarFake() {
  return <div className="h-24" />;
}
