
pages.schedule = () => {
  const nights = [...new Set(byDate().map((g) => g.date))];

  const cards = nights.map((n) =>
    sec(
      E(n),
      byDate()
        .filter((g) => g.date === n)
        .map(game)
        .join('')
    )
  );

  return `<div class="cols">${cards.join('')}</div>`;
};

pages.draft = () =>
  sec(
    season + ' Draft',
    table(
      ['Round', 'Pick', 'Team', 'Player', 'Position'],
      (D.draft || []).map((p) => [
        p.round,
        p.pick,
        E(p.team),
        E(p.player),
        E(p.position)
      ])
    )
  );

render();
