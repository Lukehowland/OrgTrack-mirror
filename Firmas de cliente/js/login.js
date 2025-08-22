const loginUrl = "https://api-4g7v.onrender.com/api/auth/login";

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("loginForm");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const correo = document.getElementById("email").value.trim();
    const contrasena = document.getElementById("password").value.trim();
    const mensaje = document.getElementById("loginMensaje");

    mensaje.textContent = "";
    mensaje.className = "";

    try {
      const res = await fetch(loginUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ correo, contrasena })
      });

      const data = await res.json();

      if (res.ok) {
        const rol = data.usuario.rol;

        // Solo permitir clientes
        if (rol !== "cliente") {
          mensaje.textContent = "Solo los clientes pueden iniciar sesión aquí";
          mensaje.className = "text-red-700";
          return;
        }

        // Guardar token y usuario en localStorage
        localStorage.setItem("token", data.token);
        localStorage.setItem("usuario", JSON.stringify(data.usuario));
        localStorage.setItem("rol", rol);

        // Redirigir a la página de documentos
        window.location.href = "html/documentos_firma.html";
      } else {
        mensaje.textContent = `❌ ${data.error || "Credenciales incorrectas"}`;
        mensaje.className = "text-red-700";
      }
    } catch (err) {
      mensaje.textContent = "❌ Error al conectar con el servidor";
      mensaje.className = "text-red-700";
    }
  });
});