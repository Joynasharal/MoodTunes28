const API_URL = "http://localhost:5000/getSongs"; // backend endpoint — change if different

document.querySelectorAll(".buttons button").forEach(btn => {
  btn.addEventListener("click", () => {
    const mood = btn.getAttribute("data-mood");
    fetchSongs(mood);
  });
});

async function fetchSongs(mood) {
  const out = document.getElementById("songsList");
  out.innerHTML = "<em>Loading recommendations… 🎧</em>";

  try {
    const resp = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mood })
    });

    if (!resp.ok) {
      const err = await resp.json().catch(() => ({ error: resp.statusText }));
      out.innerHTML = `<div class="song-item">Error: ${err.error || resp.statusText}</div>`;
      return;
    }

    const data = await resp.json();
    const songs = data.songs || [];
    if (!songs.length) {
      out.innerHTML = `<div class="song-item">No recommendations returned.</div>`;
      return;
    }

    let html = "<h3>Recommended songs:</h3>";
    // Updated: Make song titles clickable links to YouTube
    songs.forEach((s, i) => {
      html += `<div class="song-item">${i + 1}. 🎵 <a href="${s.url}" target="_blank">${escapeHtml(s.title)}</a></div>`;
    });
    out.innerHTML = html;
  } catch (err) {
    out.innerHTML = `<div class="song-item">Error: ${err.message}</div>`;
  }
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}

