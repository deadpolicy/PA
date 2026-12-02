export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // 1. Return all distinct shows + poster_url for browse.html
    if (url.pathname === "/api/shows") {
      const { results: shows } = await env.DB.prepare(
        `SELECT 
           show_slug, 
           show_title, 
           MAX(poster_url) AS poster_url,
           COUNT(*) AS episode_count,
           MIN(season_num) AS first_season,
           MIN(episode_num) AS first_episode
         FROM episodes 
         GROUP BY show_slug, show_title 
         ORDER BY show_title ASC`
      ).all();

      return Response.json({ shows });
    }

    // 2. Return a single episode + episode list for watch.html
    if (url.pathname === "/api/episode") {
      const show = url.searchParams.get("show");
      const season = Number(url.searchParams.get("season"));
      const episode = Number(url.searchParams.get("episode"));

      if (!show || !season || !episode) {
        return Response.json({ error: "Missing show, season, or episode parameters" }, { status: 400 });
      }

      const current = await env.DB.prepare(
        "SELECT * FROM episodes WHERE show_slug = ? AND season_num = ? AND episode_num = ?"
      )
        .bind(show, season, episode)
        .first();

      if (!current) {
        return Response.json({ error: "Episode not found" }, { status: 404 });
      }

      const { results: allEpisodes } = await env.DB.prepare(
        "SELECT season_num, episode_num, episode_title FROM episodes WHERE show_slug = ? ORDER BY season_num ASC, episode_num ASC"
      )
        .bind(show)
        .all();

      return Response.json({ current, episodes: allEpisodes });
    }

    // 3. Serve static HTML, CSS, and assets
    return env.ASSETS.fetch(request);
  },
};