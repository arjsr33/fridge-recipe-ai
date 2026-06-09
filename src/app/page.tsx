export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-emerald-50 px-6 py-16">
      <section className="w-full max-w-3xl rounded-3xl border border-emerald-100 bg-white p-8 text-center shadow-xl shadow-emerald-950/5 sm:p-14">
        <p className="mb-4 text-sm font-semibold uppercase tracking-[0.24em] text-emerald-700">
          Fridge Recipe AI
        </p>
        <h1 className="text-4xl font-bold tracking-tight text-slate-950 sm:text-6xl">
          Turn what is in your fridge into dinner.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-600">
          Upload fridge photos, choose a cuisine, and get recipe ideas built
          from mock ingredient detection and recipe services.
        </p>
        <div className="mt-10 rounded-2xl bg-emerald-100 px-5 py-4 text-sm font-medium text-emerald-950">
          The upload and recommendation experience is coming in the next
          phases.
        </div>
      </section>
    </main>
  );
}
