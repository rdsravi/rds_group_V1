const form = document.getElementById("loginForm");
const btn = document.getElementById("loginBtn");
const errBox = document.getElementById("loginError");

form.addEventListener("submit", login);

function setLoading(state) {
  btn.classList.toggle("loading", state);
  btn.textContent = state ? "Signing in..." : "Login";
}

async function login(e) {
  e.preventDefault();
  errBox.textContent = "";

  const u = document.getElementById("u").value.trim();
  const p = document.getElementById("p").value.trim();

  if (!u || !p) {
    errBox.textContent = "Please fill all fields";
    return;
  }

  try {
    setLoading(true);

    const r = await fetch("dashboard.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ u, p })
    });

    const text = await r.text();
    console.log("Login raw:", text);

    let res;
    try {
      res = JSON.parse(text);
    } catch {
      throw new Error("Invalid server response");
    }

    if (res.status === "ok") {
      location.href = "index.html";
    } else {
      errBox.textContent = "Invalid username or password";
    }

  } catch (e) {
    console.error(e);
    errBox.textContent = "Server error. Try again.";
  } finally {
    setLoading(false);
  }
}
