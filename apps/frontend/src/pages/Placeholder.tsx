export default function Placeholder({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-20">
      <h1 className="text-3xl font-bold text-navy">{title}</h1>
      <p className="mt-2 text-muted">Cette page sera disponible prochainement.</p>
    </div>
  )
}
