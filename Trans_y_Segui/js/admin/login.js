document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("loginForm");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const mensaje = document.getElementById("loginMensaje");

  // Función para validar formato de email
  const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Validación en tiempo real para email
  emailInput.addEventListener("input", () => {
    const email = emailInput.value.trim();
    if (email && !isValidEmail(email)) {
      emailInput.classList.add("border-red-500");
      emailInput.classList.remove("border-green-500");
    } else if (email) {
      emailInput.classList.remove("border-red-500");
      emailInput.classList.add("border-green-500", "border");
    } else {
      emailInput.classList.remove("border-red-500", "border-green-500", "border");
    }
  });

  // Validación en tiempo real para contraseña
  passwordInput.addEventListener("input", () => {
    const password = passwordInput.value.trim();
    if (password && password.length < 6) {
      passwordInput.classList.add("border-red-500");
      passwordInput.classList.remove("border-green-500");
    } else if (password) {
      passwordInput.classList.remove("border-red-500");
      passwordInput.classList.add("border-green-500", "border");
    } else {
      passwordInput.classList.remove("border-red-500", "border-green-500", "border");
    }
  });

  // Referencias a elementos del spinner
  const loginButton = document.getElementById("loginButton");
  const loginSpinner = document.getElementById("loginSpinner");
  const loginButtonText = loginButton.querySelector("span");

  // Función para mostrar/ocultar el spinner
  const toggleSpinner = (loading) => {
    if (loading) {
      loginSpinner.classList.remove("hidden");
      loginButtonText.classList.add("opacity-0");
      loginButton.disabled = true;
    } else {
      loginSpinner.classList.add("hidden");
      loginButtonText.classList.remove("opacity-0");
      loginButton.disabled = false;
    }
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const correo = emailInput.value.trim();
    const contrasena = passwordInput.value.trim();

    mensaje.textContent = "";
    mensaje.className = "";

    // Mostrar spinner
    toggleSpinner(true);

    // Validaciones antes de enviar
    if (!correo) {
      mensaje.textContent = "❌ El correo electrónico es obligatorio";
      mensaje.className = "text-red-700";
      emailInput.focus();
      toggleSpinner(false);
      return;
    }

    if (!isValidEmail(correo)) {
      mensaje.textContent = "❌ Formato de correo electrónico inválido";
      mensaje.className = "text-red-700";
      emailInput.focus();
      toggleSpinner(false);
      return;
    }

    if (!contrasena) {
      mensaje.textContent = "❌ La contraseña es obligatoria";
      mensaje.className = "text-red-700";
      passwordInput.focus();
      toggleSpinner(false);
      return;
    }

    if (contrasena.length < 6) {
      mensaje.textContent = "❌ La contraseña debe tener al menos 6 caracteres";
      mensaje.className = "text-red-700";
      passwordInput.focus();
      toggleSpinner(false);
      return;
    }

    try {
      const res = await fetch(buildUrl('/auth/login'), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ correo, contrasena })
      });

      const data = await res.json();

      if (res.ok) {
        const rol = data.usuario.rol;
        localStorage.setItem("token", data.token);
        localStorage.setItem("usuario", JSON.stringify(data.usuario));
        localStorage.setItem("rol", rol);

        const loginBox = document.getElementById("contenedor-login");
        const animacion = document.getElementById("orgtrack-reveal");

        if (loginBox) loginBox.style.display = "none";
        if (animacion) animacion.classList.remove("hidden");

        setTimeout(() => {
          window.location.href = rol === "admin" ? "index.html" : "c_index.html";
        }, 4000);
      } else {
        mensaje.textContent = `❌ ${data.error || "Credenciales incorrectas"}`;
        mensaje.className = "text-red-700";
        toggleSpinner(false);
      }
    } catch (err) {
      mensaje.textContent = "❌ Error al conectar con el servidor";
      mensaje.className = "text-red-700";
      toggleSpinner(false);
    }
  });
});
