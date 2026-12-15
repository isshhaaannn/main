const milestones = [
  { year: '2021', title: 'Hard Time with Tech', description: 'Struggled to get the tools and systems right — learning the ropes of e-commerce and operations.' },
  { year: '2022', title: 'First Seeds Planted', description: 'Small experiments and early orders planted the first seeds of the company.' },
  { year: '2023', title: 'A Vision Was Born', description: 'Clarified the mission and product focus — imagining how we could help more plant lovers.' },
  { year: '2025', title: 'Company Launched', description: 'We formally started operations and completed 100+ deliveries, gaining momentum.' },
  { year: '2026', title: 'Trying to Bloom', description: 'Growing carefully with the support of our customers — together we try to bloom.' }
];

/** The years so far, as rows of the ruled table. */
export default function AboutScrollyTelling() {
  return (
    <section className="quiet-years" aria-labelledby="years-title">
      <h2 id="years-title">Our Growth Journey</h2>
      <ol>
        {milestones.map((m) => (
          <li key={m.year} className="reveal">
            <span>{m.year}</span>
            <h3>{m.title}</h3>
            <p>{m.description}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
