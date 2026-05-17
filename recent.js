function loadRecentSearches() {
    const recentSearches = JSON.parse(localStorage.getItem("recentSearches")) || [];
    const list = document.getElementById("recent-list");

    list.innerHTML = "";

    if (recentSearches.length === 0) {
        list.innerHTML = "<p>No recent searches found.</p>";
        return;
    }

    recentSearches.forEach((search) => {
        const li = document.createElement("li");
        li.innerHTML = `
            <strong>Medicine:</strong> ${search.medicine} <br>
            <strong>Pharmacy:</strong> ${search.pharmacy} <br>
            <button onclick="location.href='pam.html'">🔍 Search Again</button>
            <hr>
        `;
        list.appendChild(li);
    });
}

window.onload = loadRecentSearches;
